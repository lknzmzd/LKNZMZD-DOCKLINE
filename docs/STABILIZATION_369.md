# v3.6.9 stabilization risk register

## Evidence and corrective changes

| Source finding | Corrective change | Targeted regression |
|---|---|---|
| Frame time at 2x/4x could exceed simulate's .15-second clamp while world ticks received the original dt | Split shared company elapsed time into <=.15-second substeps | Real clock and world callback sums; multi-site synchronized clock and finances |
| Native forklift drop-off creates forkdrop cartons, but direct import excluded that status | Single native cargo allowlist for load, save and manual import across sites | Native forklift batch commit followed by real JSON file import |
| Regional arrays could contain null or malformed carton records that passed structural checks | Validate record shape, own SKU, gross weight and status in every site | Reject corrupted regional imports without replacing live state |
| Async fast-forward yields while another command can change running state or import/reset | Serialize fast-forward and import, guard conflicting controls | Overlapping calls and run command while first operation is active |
| Backup write errors were silently ignored; unchanged saves could rotate the last good backup | Keep backup on unchanged save, skip primary candidates rejected during recovery, expose backup refresh errors | Inject quota errors; recover from malformed JSON and a structurally valid but migration-failing primary |
| Benchmark protocol version did not distinguish later game releases | Record actual game release; refuse mixed-release pairs | Paired analysis negative test |

## Scope

Validation is targeted, not exhaustive. The native v:5 format and prior migration path are retained. The stricter structural cargo checks cover the currently supported statuses and previous valid exports, not every hypothetical historical or modified save. Startup attempts native migration before accepting each recovery candidate and skips a primary rejected during recovery when rotating the backup. Migration rollback restores core references if migration itself throws; this is not a full transactional rollback of all later UI/plugin callbacks. No automatic repair of ambiguous inventory or finance records. No guarantee against browser-origin eviction, physical disk loss, concurrent tabs, or every nested malformed field. Keep exported JSON backups.

Clock correction changes high-speed behavior and may increase CPU work per frame. No frame-rate or long-duration memory improvement is claimed. Long-duration saturated multi-warehouse tests, complete custody/finance invariants, fuzzing of nested optional save records, cross-browser testing and player-save recovery remain future work.

## References

- OWASP Input Validation Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html
- MDN Storage.setItem: https://developer.mozilla.org/en-US/docs/Web/API/Storage/setItem
- MDN Storage quotas: https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria
- Playwright test isolation: https://playwright.dev/docs/browser-contexts

## Release gate

Run source reconstruction, all module and statistical regression tests, then actual offline Chromium benchmark and stabilization tests. Use isolated browser profiles and fixture-only company states; never overwrite user data. Promote validation branch only after all checks pass.