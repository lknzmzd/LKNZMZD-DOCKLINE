#!/usr/bin/env python3
"""Package the verified standalone HTML and its SHA-256 checksum."""
import hashlib
import re
from pathlib import Path
from html.parser import HTMLParser

ROOT = Path(__file__).resolve().parents[1]

class TitleParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.in_title = False
        self.title = ""
    def handle_starttag(self, tag, attrs):
        if tag == "title":
            self.in_title = True
    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False
    def handle_data(self, data):
        if self.in_title:
            self.title += data

def main():
    version = (ROOT / "VERSION").read_text(encoding="utf-8").strip()
    if not re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", version):
        raise SystemExit("Invalid VERSION")
    data = (ROOT / "index.html").read_bytes()
    parser = TitleParser()
    parser.feed(data.decode("utf-8"))
    if not parser.title.startswith(f"Dockline v{version} — "):
        raise SystemExit(f"HTML title does not match VERSION: {parser.title!r}")
    output = ROOT / "release-output"
    output.mkdir(exist_ok=True)
    (output / "index.html").write_bytes(data)
    digest = hashlib.sha256(data).hexdigest()
    (output / "SHA256SUMS.txt").write_bytes(f"{digest}  index.html\n".encode("ascii"))
    print(f"Packaged Dockline v{version}: {digest}")

if __name__ == "__main__":
    main()
