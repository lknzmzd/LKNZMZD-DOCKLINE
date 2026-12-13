# Dockline v3.5.4 — Save Compatibility

- **Save schema remains `v:5`**. No new persistent keys introduced by the overlay.
- The native job state, cartons, original IDs, site, finance, personnel assignments and existing import/export code remain unchanged.
- A real v3.5.3-origin saved company was exported and imported into a clean v3.5.4 Chromium page. Before/after comparison passed for `v`, balances (`cash`, `earned`, `expenses`), all carton identity/quantity/status tuples, jobs and assigned-agent IDs, agents and work references, and active site (see `CONTENTIONS_RESULTS_v354.json`).
- The original earlier v3.4.8-origin upgrade fixture also passed its inherited 11 assertions in v3.5.4.
- Overlay selections and visibility are **session-only**, not added to serialized company data. Switching warehouse or importing a save clears the pinned inspection context.
- This is bounded fixture compatibility, **not** a guarantee for arbitrary edited/corrupt saves or persistence of `file://` localStorage on your computer.
- **Export a v3.5.3 backup before switching**.
