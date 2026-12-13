#!/usr/bin/env python3
"""Rebuild the standalone game from ordered editable blocks."""
import argparse
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--verify", action="store_true", help="Compare with the checked-in playable HTML without changing it")
    args = parser.parse_args()
    html = (ROOT / "src/skeleton.html").read_bytes().decode("utf-8")
    manifest = json.loads((ROOT / "src/block_manifest.json").read_bytes())
    for block in manifest:
        token = block["token"]
        if html.count(token) != 1:
            raise ValueError(f"Expected exactly one placeholder: {token}")
        path = (ROOT / block["file"]).resolve()
        if not path.is_relative_to(ROOT / "src"):
            raise ValueError(f"Invalid source path: {path}")
        html = html.replace(token, path.read_bytes().decode("utf-8"), 1)
    data = html.encode("utf-8")
    target = ROOT / "index.html"
    if args.verify:
        if data != target.read_bytes():
            raise SystemExit("FAIL: index.html differs from editable source. Run python scripts/build.py and review the diff.")
        print("PASS: byte-exact reconstruction")
    else:
        target.write_bytes(data)
        print("Built index.html")
    print("SHA-256:", hashlib.sha256(data).hexdigest())
if __name__ == "__main__":
    main()
