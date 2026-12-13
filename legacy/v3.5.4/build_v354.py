#!/usr/bin/env python3
"""Deterministic Dockline v3.5.3 → v3.5.4 presentation-only patch."""
from pathlib import Path
import hashlib
R=Path(__file__).resolve().parent
P=R/'Dockline_v3.5.3_Playable.html'
raw=P.read_bytes()
assert hashlib.sha256(raw).hexdigest()=='c61a0f937eba6d64542d2996743252e1c04fe7dd6787a6078d8d8833a1bb9171', 'incorrect parent'
s=raw.decode('utf-8')
def one(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a))
 s=s.replace(a,b,1)
one('<title>Dockline v3.5.3 — Map-Based Blockage Inspection</title>','<title>Dockline v3.5.4 — Traffic & Station Contention Highlights</title>')
assert s.count("document.title='Dockline v3.5.3 — Map-Based Blockage Inspection';")==2
s=s.replace("document.title='Dockline v3.5.3 — Map-Based Blockage Inspection';","document.title='Dockline v3.5.4 — Traffic & Station Contention Highlights';")
one('V3.5.3','V3.5.4')
# The overlay is rendered for both selected and unselected warehouse states.
one('if(!selected){window.DocklineV353?.drawMap?.(ctx,project,camera);return;}','if(!selected){window.DocklineV353?.drawMap?.(ctx,project,camera);window.DocklineV354?.drawMap?.(ctx,project,camera);return;}')
one('window.DocklineV353?.drawMap?.(ctx,project,camera);\n}', 'window.DocklineV353?.drawMap?.(ctx,project,camera);window.DocklineV354?.drawMap?.(ctx,project,camera);\n}')
one('drawOverlay();window.DocklineV353?.update?.();', 'drawOverlay();window.DocklineV353?.update?.();window.DocklineV354?.update?.();')
one('</head>','<style id="dockline-v354-contention-style">\n'+(R/'contention_v354.css').read_text('utf8')+'\n</style></head>')
one('</body>','<script id="dockline-v354-contention-highlights">\n'+(R/'contention_v354.js').read_text('utf8')+'\n</script></body>')
out=R/'Dockline_v3.5.4_Playable.html';out.write_text(s,'utf8')
print('Built',out,len(out.read_bytes()),hashlib.sha256(out.read_bytes()).hexdigest())
