import json
import platform
import re
import threading
import time
from pathlib import Path

import numpy as np
import openvino as ov
import openvino_genai as og

HALLUCINATIONS = {"", "you", "thank you", "thanks for watching", "thank you for watching", "bye", "okay", "so"}


def cpu_name():
    try:
        return ov.Core().get_property("CPU", "FULL_DEVICE_NAME")
    except Exception:
        return platform.processor()


class AIEngine:
    def __init__(self, models_dir, case_path, device="CPU"):
        self.models = Path(models_dir)
        self.case_path = Path(case_path)
        self.core = ov.Core()
        self.device = device
        self.lock = threading.Lock()
        self.whisper = None
        self.embed = None
        self.bank = {}
        self.state = "loading"
        self.error = ""
        self.last = {"stt_ms": None, "match_ms": None, "embed_ms": None}
        self.counts = {"stt": 0, "match": 0}
        self.bench = {"running": False, "progress": "", "results": None, "error": ""}
        threading.Thread(target=self.load, args=(device,), daemon=True).start()

    def devices(self):
        out = []
        for d in self.core.available_devices:
            try:
                name = self.core.get_property(d, "FULL_DEVICE_NAME")
            except Exception:
                name = d
            out.append({"id": d, "name": name})
        return out

    def load(self, device):
        self.state = "loading"
        try:
            t = time.perf_counter()
            whisper = og.WhisperPipeline(str(self.models / "whisper"), device)
            embed = og.TextEmbeddingPipeline(str(self.models / "embed"), device)
            bank = self.build_bank(embed)
            with self.lock:
                self.whisper, self.embed, self.bank, self.device = whisper, embed, bank, device
            self.load_ms = round((time.perf_counter() - t) * 1000)
            self.state = "ready"
            self.error = ""
        except Exception as e:
            lines = [l for l in str(e).splitlines() if l.strip() and not l.startswith("Exception from")]
            self.error = (lines[-1] if lines else str(e))[:300]
            self.state = "ready" if self.whisper else "error"
        return self.state == "ready" and self.device == device

    def load_cases(self):
        index = self.case_path.parent / "cases.json"
        files = json.loads(index.read_text(encoding="utf-8")) if index.exists() else [self.case_path.name]
        cases = [json.loads((self.case_path.parent / f).read_text(encoding="utf-8")) for f in files]
        talk = cases[0].get("smalltalk", [])
        for c in cases:
            extra = c.get("smalltalkExtra", {})
            c["smalltalk"] = [{"id": t["id"], "q": t["q"] + extra.get(t["id"], [])} for t in talk]
        return cases

    def build_bank(self, embed):
        bank = {}
        for case in self.load_cases():
            for s in case["suspects"] + case.get("witnesses", []):
                texts, ids = [], []
                for it in s["intents"]:
                    for q in [it["label"]] + it["q"]:
                        texts.append(q.lower())
                        ids.append(it["id"])
                for t in case["smalltalk"]:
                    if t["id"] not in s.get("personal", {}):
                        continue
                    for q in t["q"]:
                        texts.append(q.lower())
                        ids.append("p:" + t["id"])
                vec = self.normed(embed.embed_documents(texts))
                bank[s["id"]] = (vec, ids)
        return bank

    @staticmethod
    def normed(v):
        v = np.asarray(v, dtype=np.float32)
        return v / np.linalg.norm(v, axis=1, keepdims=True)

    def status(self):
        return {
            "state": self.state, "error": self.error, "device": self.device,
            "deviceName": next((d["name"] for d in self.devices() if d["id"] == self.device), self.device),
            "devices": self.devices(), "openvino": ov.__version__, "genai": og.__version__,
            "models": {"stt": self.model_name("whisper"), "match": self.model_name("embed")},
            "last": self.last, "counts": self.counts,
        }

    def model_name(self, kind):
        f = self.models / kind / "SOURCE.txt"
        return f.read_text().strip() if f.exists() else kind

    def transcribe(self, pcm, lang="en"):
        if self.state != "ready":
            return {"ok": False, "error": "AI is still loading"}
        audio = np.frombuffer(pcm, dtype=np.float32)
        if audio.size < 16000 * 0.3:
            return {"ok": True, "text": "", "reason": "too short"}
        rms = float(np.sqrt(np.mean(audio ** 2)))
        if rms < 0.004:
            return {"ok": True, "text": "", "reason": "silence", "rms": rms}
        peak = float(np.max(np.abs(audio))) or 1.0
        audio = audio * min(0.9 / peak, 8.0)
        t = time.perf_counter()
        with self.lock:
            r = self.whisper.generate(audio.tolist(), language=f"<|{lang}|>", task="translate" if lang != "en" else "transcribe", return_timestamps=False)
        ms = (time.perf_counter() - t) * 1000
        text = str(r).strip()
        if re.sub(r"[^a-z ]", "", text.lower()).strip() in HALLUCINATIONS:
            text = ""
        self.last["stt_ms"] = round(ms, 1)
        self.counts["stt"] += 1
        return {"ok": True, "text": text, "ms": round(ms, 1), "seconds": round(audio.size / 16000, 2)}

    def match(self, suspect, text):
        if self.state != "ready":
            return {"ok": False, "error": "AI is still loading"}
        if suspect not in self.bank or not text.strip():
            return {"ok": False, "error": "nothing to match"}
        t = time.perf_counter()
        with self.lock:
            q = self.normed(self.embed.embed_documents([text.lower().strip()]))[0]
            vec, ids = self.bank[suspect]
        sims = vec @ q
        best = {}
        for i, s in zip(ids, sims):
            best[i] = max(best.get(i, -1.0), float(s))
        ranked = sorted(best.items(), key=lambda kv: -kv[1])
        ms = (time.perf_counter() - t) * 1000
        self.last["match_ms"] = round(ms, 1)
        self.counts["match"] += 1
        top, score = ranked[0]
        second = ranked[1][1] if len(ranked) > 1 else 0.0
        confident = score >= 0.72 or (score >= 0.64 and score - second >= 0.04)
        return {"ok": True, "intent": top if confident else None, "score": round(score, 3), "second": round(second, 3),
                "ranked": [[k, round(v, 3)] for k, v in ranked[:3]], "ms": round(ms, 1)}

    def switch(self, device):
        if device not in self.core.available_devices:
            return False, f"Unknown device {device}"
        old = self.device
        ok = self.load(device)
        if not ok:
            self.device = old
            return False, self.error or "Could not load on " + device
        return True, ""

    def start_benchmark(self, iters=10):
        if self.bench["running"] or self.state != "ready":
            return False
        self.bench = {"running": True, "progress": "Starting", "results": None, "error": ""}
        threading.Thread(target=self.run_benchmark, args=(iters,), daemon=True).start()
        return True

    def run_benchmark(self, iters):
        try:
            rng = np.random.default_rng(1)
            audio = (np.sin(np.linspace(0, 3000, 16000 * 3)) * 0.05 + rng.normal(0, 0.01, 16000 * 3)).astype(np.float32).tolist()
            sentence = ["where were you at ten o'clock last night"]
            results = []
            for d in self.core.available_devices:
                self.bench["progress"] = f"Compiling on {d}"
                row = {"device": d, "name": next((x["name"] for x in self.devices() if x["id"] == d), d)}
                try:
                    t = time.perf_counter()
                    w = og.WhisperPipeline(str(self.models / "whisper"), d)
                    e = og.TextEmbeddingPipeline(str(self.models / "embed"), d)
                    row["compileMs"] = round((time.perf_counter() - t) * 1000)
                    w.generate(audio, language="<|en|>", task="transcribe", return_timestamps=False)
                    e.embed_documents(sentence)
                    st, em = [], []
                    for k in range(iters):
                        self.bench["progress"] = f"{d}: run {k + 1} of {iters}"
                        t = time.perf_counter()
                        w.generate(audio, language="<|en|>", task="transcribe", return_timestamps=False)
                        st.append((time.perf_counter() - t) * 1000)
                        t = time.perf_counter()
                        e.embed_documents(sentence)
                        em.append((time.perf_counter() - t) * 1000)
                    row["stt"] = {"avg": round(float(np.mean(st)), 1), "p95": round(float(np.percentile(st, 95)), 1)}
                    row["match"] = {"avg": round(float(np.mean(em)), 1), "p95": round(float(np.percentile(em, 95)), 1)}
                    del w, e
                except Exception as ex:
                    lines = [l for l in str(ex).splitlines() if l.strip() and not l.startswith("Exception from")]
                    row["error"] = (lines[-1] if lines else str(ex))[:200]
                results.append(row)
            out = {"timestamp": time.strftime("%Y-%m-%d %H:%M:%S"), "host": {"cpu": cpu_name(), "openvino": ov.__version__},
                   "audioSeconds": 3, "iters": iters, "results": results}
            rd = self.models.parent / "results"
            rd.mkdir(exist_ok=True)
            fp = rd / f"benchmark_{time.strftime('%Y%m%d_%H%M%S')}.json"
            fp.write_text(json.dumps(out, indent=1))
            out["savedTo"] = str(fp.relative_to(self.models.parent))
            self.bench = {"running": False, "progress": "done", "results": out, "error": ""}
        except Exception as ex:
            self.bench = {"running": False, "progress": "", "results": None, "error": str(ex)[:300]}
