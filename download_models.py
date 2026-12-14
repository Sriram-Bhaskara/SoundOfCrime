import sys
from pathlib import Path
from huggingface_hub import snapshot_download

ROOT = Path(__file__).parent / "models"

CANDIDATES = {
    "whisper": ["OpenVINO/whisper-base-fp16-ov", "OpenVINO/whisper-base-int8-ov", "OpenVINO/whisper-tiny-fp16-ov", "OpenVINO/whisper-tiny-int8-ov"],
    "embed": ["OpenVINO/bge-base-en-v1.5-fp16-ov"],
}


def fetch(kind):
    target = ROOT / kind
    if (target / "openvino_model.xml").exists() or (target / "openvino_encoder_model.xml").exists():
        print(f"{kind}: already present")
        return True
    for repo in CANDIDATES[kind]:
        try:
            print(f"{kind}: trying {repo}")
            snapshot_download(repo, local_dir=str(target))
            (target / "SOURCE.txt").write_text(repo)
            print(f"{kind}: ok ({repo})")
            return True
        except Exception as e:
            print(f"{kind}: {repo} failed: {str(e).splitlines()[0][:160]}")
    return False


if __name__ == "__main__":
    ROOT.mkdir(exist_ok=True)
    ok = all([fetch("whisper"), fetch("embed")])
    sys.exit(0 if ok else 1)
