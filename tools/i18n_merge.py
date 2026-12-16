import json
import re
import sys
from pathlib import Path


def read(p):
    out = {}
    for line in Path(p).read_text(encoding="utf-8").splitlines():
        if "\t" in line:
            n, t = line.split("\t", 1)
            if n.strip().isdigit() and t.strip():
                out[int(n)] = t.strip()
    return out


def main(todo, hindi, target):
    en, hi = read(todo), read(hindi)
    path = Path(target)
    cur = {}
    if path.exists():
        m = re.search(r"SOCI18n\.add\((\{.*\})\);", path.read_text(encoding="utf-8"), re.S)
        cur = json.loads(m.group(1)) if m else {}
    bad = [n for n in hi if n not in en]
    if bad:
        sys.exit(f"Hindi lines with no English line: {bad[:10]}")
    for n, t in hi.items():
        cur[en[n]] = t
    path.write_text("SOCI18n.add(" + json.dumps(cur, ensure_ascii=False, indent=0) + ");\n", encoding="utf-8", newline="\n")
    print(f"{path.name}: {len(cur)} entries (+{len(hi)})")


if __name__ == "__main__":
    main(*sys.argv[1:4])
