#!/usr/bin/env python3
"""Lossless, independently editable block extraction for canonical v3.5.4 HTML."""
from pathlib import Path
import re,json,hashlib
R=Path(__file__).resolve().parent
raw=(R/'Dockline_v3.5.4_Playable.html').read_text('utf8')
rx=re.compile(r'(<(script|style)\b[^>]*>)(.*?)(</\2>)',re.I|re.S)
parts=list(rx.finditer(raw));counts={'script':0,'style':0};skeleton=[];manifest=[];last=0;base=R/'source_v354'
for i,m in enumerate(parts,1):
 kind=m.group(2).lower();counts[kind]+=1;filename=f'{kind}_{counts[kind]:03d}.{"js" if kind=="script" else "css"}'
 f=base/('scripts' if kind=='script' else 'styles')/filename;f.parent.mkdir(parents=True,exist_ok=True)
 f.write_text(m.group(3),'utf8');token=f'__DOCKLINE_354_EDITABLE_{i:04d}__';skeleton.extend([raw[last:m.start(3)],token]);last=m.end(3)
 manifest.append({'token':token,'file':f.relative_to(R).as_posix(),'type':kind})
skeleton.append(raw[last:]);(base/'skeleton.html').write_text(''.join(skeleton),'utf8');(base/'block_manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
verify=(base/'skeleton.html').read_text('utf8')
for m in manifest:assert verify.count(m['token'])==1;verify=verify.replace(m['token'],(R/m['file']).read_text('utf8'))
assert verify==raw
assert counts=={'script':128,'style':58},counts
print('SOURCE',counts,'exact',hashlib.sha256(verify.encode()).hexdigest())
