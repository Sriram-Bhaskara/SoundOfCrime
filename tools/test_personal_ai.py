import json
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from ai import AIEngine


def main():
    eng = AIEngine(ROOT / "models", ROOT / "web" / "case.json")
    while eng.state == "loading":
        time.sleep(0.5)
    if eng.state != "ready":
        print("AI did not load:", eng.error)
        return 2
    q = json.loads((ROOT / "tools" / "personal_questions.json").read_text(encoding="utf-8"))
    verbose = "-v" in sys.argv
    cases = eng.load_cases()
    want = [[c["id"], s["id"], t] for c in cases for s in c["suspects"] for rows in q["sets"].values() for t, _ in rows]
    want += [[cid, sid, t] for cid, sid, t, _ in q["case"]] + [[c["id"], s["id"], t] for c in cases for s in c["suspects"] for t in q["offTopic"]]
    out = subprocess.run(["node", str(ROOT / "tools" / "spell.mjs")], input=json.dumps(want), capture_output=True, text=True, encoding="utf-8", check=True).stdout
    fixed = {(a, b, t): f for (a, b, t), f in zip(want, json.loads(out))}
    all_ok = True
    for name, rows in q["sets"].items():
        n = ok = 0
        fails, gaps = {}, set()
        for case in cases:
            topics = {t["id"] for t in case["smalltalk"]}
            for s in case["suspects"]:
                for text, want in rows:
                    wants = want.split("|")
                    if not any(w in topics and w in s.get("personal", {}) or any(i["id"] == w for i in s["intents"]) for w in wants):
                        gaps.add(want)
                        continue
                    n += 1
                    r = eng.match(s["id"], fixed[(case["id"], s["id"], text)])
                    if r.get("intent") in ["p:" + w for w in wants] + wants:
                        ok += 1
                    else:
                        fails.setdefault(f'"{text}" -> {r.get("intent")} {r.get("score")} (want {want})', []).append(s["id"])
        print(f"Personal questions, {name} set (OpenVINO BGE matcher): {ok}/{n}")
        if gaps:
            print("  No answer written for:", ", ".join(sorted(gaps)))
        for k, v in fails.items():
            print("  " + k + ("  [" + " ".join(v) + "]" if verbose else f"  x{len(v)}"))
        all_ok = all_ok and ok == n and not gaps
    cn = cok = 0
    for cid, sid, text, want in q["case"]:
        cn += 1
        r = eng.match(sid, fixed[(cid, sid, text)])
        if r.get("intent") == want:
            cok += 1
        else:
            print(f'  {cid}/{sid}: "{text}" -> {r.get("intent")} {r.get("score")} (want {want})')
    print(f"Case questions next to personal topics (OpenVINO BGE matcher): {cok}/{cn}")
    all_ok = all_ok and cok == cn
    on = ook = 0
    for case in cases:
        for s in case["suspects"]:
            for text in q["offTopic"]:
                on += 1
                r = eng.match(s["id"], fixed[(case["id"], s["id"], text)])
                if not r.get("intent"):
                    ook += 1
                elif verbose:
                    print(f'  off-topic {s["id"]}: "{text}" -> {r.get("intent")} {r.get("score")}')
    print(f"Off-topic questions left unanswered (for information): {ook}/{on}")
    return 0 if all_ok else 1


if __name__ == "__main__":
    sys.exit(main())
