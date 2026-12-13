# LKNZMZD-DOCKLINE

Dockline is an offline browser-based warehouse simulation game developed by LKNZMZD, covering logistics, automation, AGVs, forklifts and operational management.

## Current development baseline

**v3.5.8 — Faster Object Selection & Keyboard Access**

- Play: open `index.html` in Chrome or Edge. No installation required.
- Edit: JavaScript and CSS blocks in `src/`, with original insertion order in `src/block_manifest.json`.
- Build: `python scripts/build.py`
- Verify: `python scripts/build.py --verify`
- Syntax check: `python scripts/check_syntax.py` (requires Node.js).
- Selection regression: `node tests/selection.cjs src/scripts/script_131.js`.

Python 3.11+ and Node.js 18+ are recommended for development. The game itself is a standalone HTML file.

## Source layout

| Path | Purpose |
| --- | --- |
| `index.html` | Standalone playable build |
| `src/` | Editable source derived from the v3.5.7 import |
| `scripts/` | Build and syntax verification |
| `legacy/v3.5.4/` | Historical editable source, fixtures and regression tests |
| `docs/` | Import provenance and validation notes |

## Development workflow

Edit source blocks, rebuild the HTML, verify byte equality, check JavaScript syntax, then run gameplay tests before release. Older regression tests target v3.5.4 and do not establish current gameplay correctness. The selection regression uses mocked browser APIs; real browser keyboard and mobile testing remain necessary.

## Repository policy

Keep private credentials, personal save files and machine-specific configuration out of Git. No open-source license has been granted by this repository initialization. See `docs/IMPORT.md` for the scope of validation.
