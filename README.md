# LKNZMZD-DOCKLINE

Dockline is an offline browser-based warehouse simulation game developed by LKNZMZD, covering logistics, automation, AGVs, forklifts and operational management.

## Development baseline

The intended initial baseline is Dockline v3.5.7 — Exterior Truck Selection & Mobile Tap Precision. The supplied v3.5.4 development archive is retained as a historical test reference, not as the current game version.

## Play and develop

After the source import, open `index.html` in a modern browser. Editable JavaScript and CSS blocks are under `src/`. Run `python scripts/build.py --verify` to verify the reconstructed HTML against the supplied playable release, or `python scripts/build.py` to generate it after edits. Run `python scripts/check_syntax.py` with Node.js installed for JavaScript syntax validation.

Historical tests under `legacy/v3.5.4/` target that older release; their results do not establish v3.5.7 gameplay correctness.

## Repository policy

Keep private credentials, personal save files and machine-specific configuration out of Git. No open-source license has been granted by this repository initialization.

## Status

Initial source import is pending until the game files are committed. The v3.5.7 playable artifact is the canonical import reference.
