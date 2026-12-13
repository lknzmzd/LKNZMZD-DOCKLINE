# Dockline v3.5.4 — Comprehensive QA Report

## Summary
- **New contention evidence and v3.5.3 direct save test:** 56 / 56 browser assertions passed.
- **Inherited focused regressions:** 383 / 383 browser assertions passed, across 11 independent Chromium scripts.
- **Total completed passing assertions:** 439 / 439.
- **JS syntax:** 128 / 128 extracted script blocks pass Node.
- **CSS extraction:** 58 / 58 blocks retained.
- **Source reconstruction:** identical playable HTML bytes.
- **ZIP CRC/integrity:** see `Dockline_v3.5.4_BUILD_VERIFICATION.json`.

## Inherited suite matrix
| Test | Result |
|---|---|
| `regression_test_direct_save_v354.py` | 11/11 passed |
| `regression_test_contextual_v354.py` | 67/67 passed |
| `regression_test_game_first_v354.py` | 84/84 passed |
| `regression_test_cross_warehouse_v354.py` | 39/39 passed |
| `regression_test_manual_forklift_v354.py` | 12/12 passed |
| `regression_test_station_release_v354.py` | 58/58 passed |
| `regression_test_agv_return_v354.py` | 19/19 passed |
| `regression_test_qc_shift_v354.py` | 15/15 passed |
| `regression_test_station_scope_v354.py` | 31/31 passed |
| `regression_test_upgrade_v354.py` | 30/30 passed |
| `regression_test_game_flow_v354.py` | 17/17 passed |

## New v3.5.4 browser scenarios
A Chromium desktop + 390px mobile suite verified true physical traffic blocker occupancy, a queued job blocked by a native station claim, original owner/affected job IDs, pin click-through to worker and native blockage inspector, camera focus, visibility toggle, no mutation of boxes/jobs/agents/finance, five localized controls, orphan claims rejected, stale physical blockers rejected after moving away, native give-way with idle agent, responsive mobile controls, and a clean v3.5.3 company import. Test fixture snapshots and individual assertions are in `CONTENTIONS_RESULTS_v354.json`.

## Explicitly incomplete legacy interactive suite
`regression_test_interactive_v354.py` is **not counted as passed**: two selections of an exterior truck/carton fail, then its Playwright assertion times out waiting for `#dl349Panel [data-dl349="truckControls"]`. The **identical** `regression_test_interactive_v353.py` executed on unmodified v3.5.3 fails in the same way, showing the same unresolved baseline behavior. These tests were not edited to hide failures.

## Existing locale-label findings
The functional gameplay smoke test passes 17 checks but logs older translated `Receive` button text mismatches for de/pl/az/ru. The new contention UI labels in all five languages pass.

## Scope, limitations
Native browser fixtures and imports exercise real original APIs and job states, not real-time multi-hour traffic. `page.set_content()` under Chromium is verified, but physical browser `file://` storage persistence on a user's machine was not available in this sandbox. External/unstructured corrupted saves were not exhaustively tested.
