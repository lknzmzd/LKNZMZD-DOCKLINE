# LKNZMZD-DOCKLINE

Dockline is an offline browser-based warehouse simulation game developed by LKNZMZD, covering logistics, automation, AGVs, forklifts and operational management.

## Current development baseline

**v4.0.0 — Freight Routes**

### Play your first shift

Open `index.html` in a recent Chrome or Edge browser. The game runs offline. On a new company, choose **Book truck** to pay €1,100 for a scheduled delivery. Two handlers, a picker and a packer start on the floor. Use **Play / Pause**, change speed, or advance twelve game minutes at a time. The crew unloads cartons, weighs and repacks them when needed, then stocks the racks. Hiring a handler costs €950 plus wages.

When enough units reach storage, accept a shipment. Pick a standard order for a longer window or a priority order for a higher fee and tighter deadlines. Watch the five stages and follow the crew with the camera. The truck has to load the actual packages before the game pays the dispatch fee. The simulation also pays inbound contracts separately, settles payroll and applies late penalties.

**World map** shows the twelve export destinations from the Hamburg hub. Pick a marker or use the destination list. Rotterdam and Warsaw are available from the start. Loading a shipment for a new city opens another route until all twelve are available. Each dispatch earns one medal, plus one for on-time service and one more for on-time priority service. Repeat orders can earn medals. Only distinct cities increase coverage. **Region** opens the original land, roads, deliveries and supermarket simulation.

**Manage** opens warehouse operations. The floor tools show the level selector and blockage diagnostics. Tap a person, truck or carton to inspect it. Use the settings button to change warehouses, change the weather, export a backup or import a company. The original interface retains its language selector. The new career guidance is in English.

### Simulation boundaries

The freight campaign runs per warehouse and permits one active freight order at a time. Existing customer orders and contracts still work independently. Quotes use known, unreserved ground-floor units. The game uses estimated distances, including a detour factor for road routes, and fictional rates. A priority quote increases the gross fee by 32% before the carrier allowance. The fee displayed is payable at loading, before any late penalties. The map shows schematic links on [Natural Earth land polygons](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/) in the public domain. The game does not simulate international transit after handoff or use live road data. Passing traffic and surrounding buildings are scenery. Dock vehicles, stations, staff, cargo and inventory use the warehouse simulation.

Career history is derived from completed orders in each v5 company save. Existing saves do not require conversion. Back up your game with Export before switching browsers or replacing a local file.

### Development and regression tests

- Freight rules and unlocks — `node src/test_freight.cjs`
- Offline desktop and mobile journey — `python src/test_terminal.py` with Playwright and Chromium
- The v4 release adds `src/terminal.js`, `src/terminal.css`, `src/freight.js`, `src/campus.js` and `src/geography.js` as ordered blocks. Warehouse integration stays in `src/scripts/script_002.js`.

- Play: open `index.html` in Chrome or Edge. No installation required.
- Edit: JavaScript and CSS blocks in `src/`, with original insertion order in `src/block_manifest.json`.
- Build: `python scripts/build.py`
- Verify: `python scripts/build.py --verify`
- Syntax check: `python scripts/check_syntax.py` (requires Node.js).
- Selection regression: `node tests/selection.cjs src/scripts/script_131.js`.
- Congestion regression: `node tests/congestion.cjs src/scripts/script_132.js`.
- Routing regression: `node tests/route_optimization.cjs src/scripts/script_133.js`.
- Analytics regression: `node tests/operational_analytics.cjs src/scripts/script_134.js`.
- Maintenance regression: `node tests/maintenance_intelligence.cjs src/scripts/script_135.js`.
- Workforce regression: `node tests/workforce_intelligence.cjs src/scripts/script_136.js`.
- Digital twin regression: `node tests/digital_twin.cjs src/scripts/script_137.js`.
- Inventory regression: `node tests/inventory_intelligence.cjs src/scripts/script_138.js`.
- Resource planning regression: `node tests/resource_planning.cjs src/scripts/script_139.js`.
- Performance regression: `node tests/performance_benchmark.cjs src/scripts/script_140.js`.
- Paired analysis regression: `python -m unittest discover -s tests -p test_compare_benchmarks.py`.
- Browser integration: install `playwright==1.51.0` and Chromium, then `python tests/browser_benchmark.py` and `python tests/browser_stabilization.py` after rebuilding.
- Stabilization: see [risk register and validation scope](docs/STABILIZATION_369.md). Native simulation ticks, save validation, operation serialization and backup write diagnostics were hardened; the v:5 save format remains unchanged.
- WMS: Orders → Warehouse management. Preview and release stock-feasible waves into the native order engine, aggregate repeated SKU lines, enable native automatic receiving and request native putaway. Waves are sequential and may partially succeed. No independent stock ledger, pick-face replenishment or persistent wave history.
- Performance benchmarking: Tasks → Performance benchmarking. Set game-time window, optional warm-up and routing A/B policy, then run or fast-forward the simulation. Native physical counts and sampled exposure are reported separately, with bounded session history and JSON export. See [experiment protocol and metric definitions](docs/BENCHMARK_PROTOCOL.md). No performance gain has been demonstrated.
- Resource planning: Tasks → Resource planning → Analyze now. Review prioritized capacity, accessibility, inventory, workforce, maintenance, queue and persistent traffic constraints with shortcuts to native controls. Findings are a manually refreshed site-specific snapshot, not an ROI or demand forecast. No automated purchases, hiring or dispatch changes.
- Inventory intelligence: Storage → Inventory intelligence. Search SKU-level available, held, inbound and package units, review native base-rack capacity and individual offer shortfalls, and inspect data-quality flags. Held quantities represent carton contents rather than exact reservations; unknown cartons are excluded from SKU totals. No automatic purchases or inventory changes.
- Digital twin: Tasks → Warehouse digital twin. Interactive native base-grid map with independent agent, maintenance and congestion layers, physical shelf carton counts and inventory flow totals. Select cells by pointer or coordinates, inspect native records and focus the main warehouse map. The twin is read-only and does not reconstruct upper floors or external truck positions.
- Workforce intelligence: Workers → Workforce intelligence. Inspect roster coverage by game hour, current duty and readiness, verified job assignments, trained available employees and fatigue priorities. Roster gaps are advisory, not a demand forecast; recorded active share excludes untracked idle/training time. Native employee assignment, shift and purchase rules remain unchanged.
- Maintenance intelligence: expand the panel immediately above Warehouse Equipment Reliability. Inspect installed equipment and robots, native wear and condition, incidents, technician jobs and preventive plans. Advisory robot thresholds are 65% (due) and 80% (watch). Missing records remain unknown. Downtime counters for different native systems are separate. Service requests require native confirmation; existing budgets, scheduling and repair rules remain authoritative.
- In-game: Tasks → Operational analytics. Selected-site job custody, physical storage occupancy, AGV assignments, verified traffic and station contention, and observed assignment share. Company-wide shipped count and observed counter rate are separate; the native counter mixes cargo units and is not an order count. Sampling is session-only and excludes paused intervals and large gaps.
- AGV routing: new job legs and native recovery paths prefer equally short routes with lower nearby robot traffic pressure. Native movement, reservations and give-way rules remain authoritative. No extra-length detours or save-schema changes.
- In-game: open Traffic / stations for ranked verified bottlenecks, observed running-time duration and session peak. The summary uses native obstruction/station evidence; it does not change routing, jobs or save data.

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

## Automated builds and releases

GitHub Actions rebuilds the offline game, checks source equality and JavaScript syntax, and runs regression and targeted Chromium integration on pull requests, main and validation branches. Successful main builds synchronize `index.html` using a normal fast-forward push, then publish the HTML and SHA-256 checksum under a version tag. Releases are not overwritten; increment VERSION and the game title before changing released HTML. The selection module retains its own v3.5.8 API version. If publishing is blocked by repository permissions, download the validated workflow artifact or rebuild locally. Each new run must succeed before the generated game is considered synchronized.

## Repository policy

Keep private credentials, personal save files and machine-specific configuration out of Git. No open-source license has been granted by this repository initialization. See `docs/IMPORT.md` for the scope of validation.

### Slotting
Storage → Forward stock · replenishment policy. Per-site SKU min/max controls prefer L01–L02 in balanced putaway and forward-first order allocation. Existing native jobs, route validation and capacity remain authoritative. No reserve-carton relocation. See [scope](docs/SLOTTING_371.md).

### Physical relocation
Storage → Physical reserve replenishment. Request one whole reserve carton from a different base rack into a forward slot. Native three-leg handling, conservative dual address/cache reservation, no automatic dispatch. See [scope](docs/RELOCATION_372.md).

### Replenishment orchestration
Storage → Automatic replenishment & history. Opt-in min-max or largest-alternative-offer demand mode, site-specific bounded history, pre-assignment cancellation and conservative custody recovery holds. See [scope](docs/REPLENISHMENT_373.md).

### Tracked waves
Orders → Tracked waves & fulfillment exceptions. Release a persistent wave, monitor native order stages and late deadlines. Up to 100 site-local records, pruning completed or failed waves only. Existing untracked release remains available. No cancellation or inventory rollback.

### Order recovery
Orders → Order exception & recovery. Pause and cancel only newly released, never-assigned base-rack customer orders with provable intact reservations, before deadlines. No refund or penalty changes; no automatic recovery of in-flight cargo. History bounded to 100 cancellations.

### Task recovery
Tasks → Intelligent task recovery. Opt-in bounded requeue of verified untouched first retrieval legs after sustained route/equipment blockage, with reachable replacement and prior-owner cooldown. Native dispatcher chooses the replacement. No active cargo rollback or deadlock clearance.

### WCS
Tasks → Warehouse control system. Native, deadline and deadline-plus-age policies; optional native retrieval queue reordering, equipment ownership counts and sustained traffic wait cycle diagnostics. Native role, route, custody and dock priorities remain authoritative.

### Fleet dispatch
Tasks → Fleet dispatch optimization. Optional within-role scoring for native eligible AGV, lift and packbot candidates using route-time proxy, battery, known condition, recent assignment and nearby traffic. No role preference override or charging change. Counts are assignment and planned approach distance, not measured utilization.

### Battery management
Tasks → Intelligent battery management. Opt-in native AGV task reserve, exclusive charger targets and idle opportunity charging; requires native automation. Recorded percentage-point drain/charge counters, not kWh. No emergency tow or energy guarantee.

### Traffic control
Tasks → Traffic control & deadlock diagnostics. Verified physical blocker edges, five-second samples, persistent circular waits and hotspot counts. Charging movement participates in native traffic permission and does not compete with native yield movement. No automatic deadlock clearance.

### Intersection lookahead
Tasks → Intersection lookahead control. Optional two-tile entry gate for single road junctions, integrated with native task and charging movement. Ten-second native fallback does not bypass occupancy. No global reservation protocol.

### Warehouse performance observations
Tasks → Warehouse performance observations. Start/finish while paused. Measures native AGV movement distance, carrying flag, charging travel, claimed and reported waiting exposure, local item-order loading. Compare separate runs from identical exported saves; no automated replay or established performance gain.

### Simulation laboratory
Run `python scripts/simulation_lab.py --save company.json --seconds 300 --output lab-report.json` after building HTML and installing Playwright/Chromium. Isolated browser contexts, baseline equality check, paired policy observations and JSON delta output. No live save mutation.

### Repeated experiments
`python scripts/simulation_replicates.py --save company.json --seconds 300 --replications 5 --output replication-report.json` runs isolated paired experiments with deterministic active-site seed schedules and exploratory paired statistics. No fully deterministic replay or statistical regression guarantee.
