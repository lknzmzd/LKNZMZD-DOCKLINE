#!/usr/bin/env python3
"""Node parse validation of every fully editable script block."""
from pathlib import Path
import json,subprocess
R=Path(__file__).resolve().parent
scripts=sorted((R/'source_v354/scripts').glob('script_*.js'))
assert len(scripts)==128,len(scripts)
for f in scripts:
 r=subprocess.run(['node','--check',str(f)],capture_output=True,text=True)
 if r.returncode:raise RuntimeError(f'{f.name}: {r.stderr}')
print('PASS',len(scripts),'JavaScript source blocks parsed by Node')
