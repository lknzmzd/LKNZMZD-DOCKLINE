#!/usr/bin/env python3
"""Byte-exact rebuild from the canonical v3.5.4 editable source."""
from pathlib import Path
import argparse,hashlib,json
R=Path(__file__).resolve().parent
parser=argparse.ArgumentParser();parser.add_argument('--output',type=Path);parser.add_argument('--verify',action='store_true');arg=parser.parse_args()
s=(R/'source_v354/skeleton.html').read_text('utf8');manifest=json.loads((R/'source_v354/block_manifest.json').read_text('utf8'))
for block in manifest:
 assert s.count(block['token'])==1,block['token']
 s=s.replace(block['token'],(R/block['file']).read_text('utf8'))
b=s.encode();expected=(R/'Dockline_v3.5.4_Playable.html').read_bytes()
if arg.verify or not arg.output:assert b==expected,'Source mismatch'
if arg.output:(R/arg.output).write_bytes(b)
print('EXACT',b==expected,hashlib.sha256(b).hexdigest(),len(b))
