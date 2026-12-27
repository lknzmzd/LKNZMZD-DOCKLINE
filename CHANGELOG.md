## v6.0.0 — Owner Operator

- Operate staffed warehouses at all 12 destinations. Receive freight into real storage, manage local orders and load return cargo for Hamburg.
- Buy six vehicle models, assign them to compatible routes, track their trips on the map, refuel, service and resell them.
- Model empty legs, range, vehicle wear, crew costs and refueling stops. Keep existing charter options and preserve older bookings.
- Bring completed v5 facilities into the warehouse selector and save in-progress receipts, reservations and vehicle histories.
- Package a static Cloudflare site with game integrity, simulation, fleet and browser storage checks. See [CLOUDFLARE.md](CLOUDFLARE.md).

## v5.0.0 — Global Fleet

- Follow road, sea and air consignments on a zoomable offline terrain map with traffic, roads, rivers and borders.
- Compare 22 transport options across twelve cities. Track three competing carriers, beat their quoted times for bonuses and manage fuel prices, demand, port queues and customs pre-filing.
- Build and expand destination warehouses. Monitor occupied storage and distribution while working on another order.
- Split handling and delivery payments with a single saved company clock and ledger. Existing v4 orders keep their original settlement terms.
- Added network regression tests and expanded the desktop and phone browser journey.

## v4.0.0 — Freight Routes

- New guided receiving and dispatch loop using real warehouse jobs, with responsive controls, a mission panel, route medals and scan-to-load progress.
- Twelve destination choices, priority dispatch, deadline feedback and a zoomable offline world map. Retained the local region and original operations tools.
- Added an isometric industrial district, terminal markings, roadway traffic, lower-clutter station labels, floor focus and weather controls.
- Preserved v5 company saves. Added optional route metadata and a loading timestamp to campaign orders, with no second payment ledger.
- Added focused rule and offline browser tests. See the README for gameplay scope.

## v3.9.1 — Statistical simulation laboratory

- Repeated paired experiments with active-site native RNG seed control, descriptive statistics and exploratory paired t intervals.
- Unit tests and two-pair CI smoke test. No performance claim.

## v3.9.0 — Simulation laboratory

- Isolated offline paired simulation runner, equal duration, post-import baseline verification and JSON comparison.
- CI smoke experiment; no statistical or performance improvement claim.

## v3.8.5 — Warehouse performance observations

- Opt-in observation windows with native movement, local shipment and robot exposure counters.
- Persistent policy snapshots and mixed-policy flag, recent observation history, isolated and browser clock tests.

## v3.8.4 — Intersection lookahead control

- Opt-in junction entry gate for task and charging robots; exit occupancy and reservation check, bounded delay and native fallback.
- Persistent policy and hold diagnostics; isolated and save/import tests.

## v3.8.3 — Advanced traffic control

- Integrate charger movement with native traffic permission and protect charger/yield ownership.
- Persistent verified wait graph, next-tile conflict preview and bounded hotspot/history sampling.
- Isolated and save/import tests; no new intersection reservation protocol.

## v3.8.2 — Intelligent battery management

- Opt-in AGV route-energy eligibility, healthy charger reachability, exclusive seeking targets and idle opportunity charging.
- Native task battery drain and charge restored counters; isolated and save/import tests.

## v3.8.1 — Fleet dispatch optimization

- Opt-in native within-role robot candidate scoring and persistent assignment/approach-distance counters.
- Regression checks for score inputs and configuration persistence. No measured throughput claim.

## v3.8.0 — Intelligent warehouse control system

- Site-local WCS policy with native retrieval priority integration, equipment registry and circular wait diagnostics.
- Native default, deadline and bounded age-adjusted deadline modes. Save/import and isolated tests.

## v3.7.6 — Intelligent task recovery

- Opt-in first-leg pre-pick recovery, physical custody guard, retry ceiling, prior-owner cooldown and bounded history.
- Native assignment provenance and isolated/browser regression checks. No in-flight cargo reassignment.

## v3.7.5 — Order exception and recovery

- Correct release metadata mismatch that blocked v3.7.4 browser validation.
- Conservative cancellation of untouched base-rack reservations, persisted wave outcomes and task exception visibility.
- Add regression tests; no automatic reassignment or in-flight rollback.

## v3.7.4 — Tracked waves and fulfillment exceptions

- Persistent site-local wave membership with native order acceptance, stage tracking, deadline exceptions and bounded history.
- Added isolated and browser export/import regression checks. No cargo cancellation or automated recovery.

## v3.7.3 — Automated replenishment

- Opt-in simulation-clock min-max and offer-demand scheduling, bounded history, safe queued cancellation and custody hold.
- Native route integration regression with save/import. Single relocation per warehouse retained.

## v3.7.2 — Physical reserve replenishment

- Native three-leg relocation with conservative source/destination capacity reservations and exclusive caches.
- Manual per-SKU whole carton requests and in-flight accounting. One relocation per site; full route/recovery verification remains outstanding.

## v3.7.1 — Inbound slotting and replenishment policy

- Native SKU forward-zone slotting and forward-first picking; min/max and pending putaway accounting.
- Release title synchronization and regression checks. Reserve relocation remains unimplemented.

## v3.7.0 — Advanced WMS (initial operational increment)

- Native wave release, cumulative stock feasibility and repeated SKU allocation fix.
- Receiving and putaway controls; WMS regression tests. Dedicated replenishment and persistent wave lifecycle remain future work.

# Changelog

## 3.6.9 — System Integration & Production Stabilization

- Use identical bounded native simulation steps for warehouse and world clocks at high speed.
- Serialize native fast-forward and file-import operations; reject overlapping commands and pause after failed fast-forward rather than automatically resuming.
- Share native cargo validation across HQ and regional save records, including forkdrop and upper-floor statuses. Reject non-record entries and inherited product names. Restore core company references if migration throws.
- Preserve the prior valid backup on no-op saves and report failed backup refreshes without suppressing a successful primary write. Fall back if a structurally valid primary fails native migration; prevent that rejected primary from replacing the good backup.
- Include actual game-release provenance in benchmark reports and reject mixed-release comparisons.
- Extend release-gated real Chromium tests for clock alignment, replay, forkdrop import, regional validation, quota failure, corrupt-primary recovery and legacy native exports. No new save schema.

## 3.6.8 — Warehouse Performance Benchmarking

- Add fixed game-time observation windows, optional warm-up, explicit site/clock provenance, bounded session report history and JSON export.
- Instrument native physical unload, base-rack putaway and outbound load commits; separate transfer loads, item-order units, legacy carton units and completed loading rather than using the mixed company counter.
- Integrate sampled job, assignment, native traffic wait, known asset availability and base-rack occupancy exposure; absent denominators remain unknown.
- Add explicit benchmark-only native routing baseline versus current v3.6.1 tie-break, with automatic restoration when the window ends or is invalidated.
- Add descriptive comparisons, matched-pair analysis CLI, documented experimental protocol and regression coverage. No measured improvement or real-world calibration claim.
- Add pinned Chromium desktop/mobile integration as a release gate; validate on a separate branch before publishing. No save-schema changes. Benchmark interface is English for this initial release.

## 3.6.7 — Intelligent Warehouse Resource Planning

- Add a manually refreshed, selected-site resource planning panel in Tasks with five-language labels.
- Prioritize inventory data problems, equipment faults, capacity gaps, native storage accessibility, fatigue, roster gaps, outstanding offer shortages and job queues.
- Distinguish lack of storage capacity from missing lift/handler access or disconnected routes; only assess storage pressure when scanned cartons await assignment.
- Reject stale or wrong-site congestion observations and highlight persistent holds; mark missing inputs explicitly.
- Link to native controls without executing purchases, hiring, repairs or dispatch changes. No save-schema mutation.
- Add isolated resource planning regression coverage to CI. Browser gameplay validation remains pending.

## 3.6.6 — Advanced Inventory Intelligence

- Add a searchable inventory panel in Storage, with five-language labels.
- Separate available stock (including upper-floor stored cartons), held carton contents, inbound stock, pick packages and shipped records.
- Display native physical shelf occupancy, inbound and return slot reservations, and assignable capacity.
- Calculate the maximum SKU shortfall across individual outstanding offers; do not aggregate alternative offers as committed demand.
- Flag duplicate/missing carton IDs, invalid quantities, unclassified records and unidentified cartons; exclude unidentified quantities from SKU totals.
- Add isolated inventory regression tests to CI. No native inventory mutations, purchases or save-schema changes. Full browser validation remains pending.

## 3.6.5 — Warehouse Digital Twin

- Add a collapsible interactive top-down native base-grid view in Tasks, with five-language labels.
- Map live base-coordinate agents, rack carton density, installed equipment and verified native maintenance/congestion markers.
- Integrate inventory flow totals and selectable agent, maintenance and congestion layers.
- Inspect cells by pointer or coordinates and focus the existing main map, guarded by current warehouse identity.
- Add isolated digital twin regression coverage to CI. No simulation or save-schema mutations; upper floors and exterior truck positions are not reconstructed. Full browser validation remains pending.

## 3.6.4 — Intelligent Workforce Management

- Add a collapsible workforce intelligence panel in Workers, with five-language labels.
- Show a 24-hour roster coverage matrix by human role, including enabled overtime, and highlight uncovered hours.
- Report on-duty, ready, verified assigned and trained-ready staffing, recorded active/rest share, and fatigue priorities.
- Distinguish stale/non-owned jobs, maintenance, breaks, training and other native availability restrictions. Provide map focus for fatigue cases.
- Add isolated workforce regression tests to CI; native dispatch, staffing transactions and save schema remain unchanged. Browser gameplay validation remains pending.

## 3.6.3 — Equipment Failures & Preventive Maintenance

- Consolidate existing equipment wear, robot condition, open incidents, technician jobs and preventive maintenance plans in a prioritized panel.
- Filter installed assets and ignore stale equipment serials; combine overlapping conveyor fault indicators without summing downtime from distinct native systems.
- Add priority filtering, map focus, native equipment/planner shortcuts and explicitly confirmed preventive service requests.
- Provide five-language labels; robot condition thresholds are advisory, not new failure rules.
- Add isolated maintenance regression tests to CI. Native failure rates, repair transactions, technician movement and save schema remain unchanged; full browser validation remains pending.

## 3.6.2 — Warehouse Operational Analytics

- Add a collapsible operational analytics panel under Tasks, in five interface languages.
- Report active job custody, conveyor activity, unclaimed jobs, AGV assignment, lift fleet, physical storage occupancy and assignable capacity.
- Show verified traffic holds and station contention from the existing congestion monitor.
- Estimate time-weighted AGV assignment share and observed native company shipped-counter rate per game hour, with explicit scope and limitations.
- Reset transient observations on site changes, save imports, counter rollback, hidden tabs or explicit reset; exclude pauses and large sampling gaps.
- Add isolated analytics regression tests to CI. No simulation or save-schema mutations; browser validation remains pending.

## 3.6.1 — Advanced AGV Route Optimization

- Prefer lower-pressure equal-length AGV routes on new job legs and native route recovery.
- Score other AGVs/lifts' current tiles, reserved tiles and next four route tiles.
- Retain native traversability, recovery exclusions, movement arbitration and give-way rules.
- Keep the original route when no strictly lower-pressure equal-length route exists; bound extra search work and fall back on errors.
- Add isolated routing regression tests to CI. Actual throughput improvement and full browser gameplay remain unverified.

## 3.6.0 — Warehouse Traffic & Congestion Intelligence

- Add a ranked congestion summary inside the existing Traffic / stations list.
- Group verified traffic holds by blocking agent and rank alongside confirmed station queues by affected count and observed duration.
- Track session peak and observed running-time persistence; exclude pauses and sampling gaps, reset on site change/import/hidden tab.
- Link ranked cases to the existing native inspector. No dispatch, routing or save-schema changes.
- Add congestion regression to CI. Browser gameplay validation remains pending.

## 3.5.9 — Automated Build & Release Pipeline

- Add GitHub Actions validation for main and pull requests.
- Rebuild standalone HTML and run syntax and selection checks before publishing.
- Synchronize generated HTML on main with a non-forced push; publish offline HTML and SHA-256 checksum as versioned release assets.
- Prevent replacing an existing release with different HTML under the same version.
- No gameplay or save-schema changes. Full browser validation remains pending.

## 3.5.8 — Faster Object Selection & Keyboard Access

- Avoid repeated entity-list lookups during contextual hit testing.
- Navigate chooser results with Up/Down; Enter in search selects only a unique visible result.
- Refresh the chooser if a clicked object is no longer available.
- Preserve dispatch logic, save schema and existing selection thresholds.
- Add targeted mocked selection regression tests. Full browser validation remains pending.

## 3.5.7 — Initial GitHub baseline

- Imported the supplied Exterior Truck Selection & Mobile Tap Precision playable build without modifying it.
- Reconstructed editable JavaScript and CSS blocks and added a reproducible build.
- Preserved v3.5.4 source and historical tests in `legacy/v3.5.4/`.

This entry describes the repository import; it is not a complete historical changelog for v3.5.5–v3.5.7.
