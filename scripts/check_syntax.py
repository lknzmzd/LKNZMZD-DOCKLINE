#!/usr/bin/env python3
"""Check each JavaScript source block using Node.js."""
import json
import subprocess
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
def main():
    blocks = json.loads((ROOT / "src/block_manifest.json").read_bytes())
    scripts = [ROOT / block["file"] for block in blocks if block["type"] == "script"]
    for script in scripts:
        subprocess.run(["node", "--check", str(script)], check=True)
    print(f"PASS: {len(scripts)} JavaScript blocks parsed by Node")
if __name__ == "__main__":
    main()
