# Dockline v3.5.4 — Offline Game and Editable Source

## Play
1. Download **Dockline_v3.5.4_Play_Offline.zip**.
2. Windows: right-click → **Extract All**. Open the extracted `Dockline_v3.5.4_Playable.html` with current Chrome or Edge.
3. Press F11 for fullscreen. No installation or network access is required to run the HTML.
4. Export existing v3.5.3 company save before importing it in v3.5.4.

The ChatGPT preview often blocks executable HTML; the recommended **play ZIP** bypasses that preview by extracting locally. Actual local `file://` storage behavior was not verified in the testing sandbox.

## Gameplay
- Continue playing on the main warehouse map.
- The bottom-left **Traffic / stations** button shows a compact list of verified physical traffic blockers and occupied service stations.
- Cyan arrows/links indicate an actual blocked traffic relationship; amber boxes show occupied stations; red shows native station contention.
- Click a marker to inspect the actual agent and original job. **Select related agent** opens the game's existing contextual controls; **Inspect original job** opens the native blockage inspector.
- The evidence list remains complete even when nearby map pins are clustered. Hide visual highlights if needed.
- Controls are localized in English, German, Polish, Azerbaijani and Russian.

## Editable source
- `source_v354/skeleton.html` and `source_v354/block_manifest.json`: document structure and exact insertion order.
- `source_v354/scripts/script_001.js` … `script_128.js`: editable JavaScript blocks.
- `source_v354/styles/style_001.css` … `style_058.css`: editable CSS blocks.
- `contention_v354.js` and `.css`: focused new module for review.
- `build_v354.py`: deterministic parent-pinned patch.
- `create_source_v354.py`, `rebuild_from_parts_v354.py`, `verify_syntax_v354.py`: extraction, reconstruction and Node syntax checks.
- `test_contention_v354.py`, `regression_test_*_v354.py`, historical fixture helpers and QA status report.

## Rebuild and test
Requires Python 3.11+, Node 18+; Chromium/Playwright only for browser QA.

```bash
python rebuild_from_parts_v354.py --verify
python verify_syntax_v354.py
python test_contention_v354.py
```

To edit and rebuild: change the appropriate file under `source_v354/scripts/` or `source_v354/styles/`, then:

```bash
python rebuild_from_parts_v354.py --output edited.html
```

A modified build naturally will not match the canonical release SHA-256 unless reverted. Running `python build_v354.py` reproduces the unmodified v3.5.4 HTML from the pinned v3.5.3 parent.

The archive includes only the required historical HTML test fixtures rather than unrelated project history. Full source code for the **current** version is losslessly present.
