# LKNZMZD-DOCKLINE

Dockline is an offline browser-based warehouse simulation game developed by LKNZMZD, covering logistics, automation, AGVs, forklifts and operational management.

## Current development baseline

**v6.0.0 — Owner Operator**

[Cloudflare setup and site checks](CLOUDFLARE.md) · [Release history](CHANGELOG.md)

### Own a fleet and operate overseas

- Open **My fleet** (the gold truck button on a phone). Compare two trucks, two ships and two cargo planes. The Swift 75 costs €9,800 and can carry five units. Starting cash is €68,000. Keep money for suppliers, payroll and maintenance.
- Choose **Use on RTM route** or select your vehicle beside **Contract carrier** in the route planner. Purchase and dispatch are separate. A booked vehicle stays reserved until loading or cancellation. The fleet is shared by the company. You can own up to 50 vehicles.
- Each trip includes an empty leg to or from Hamburg. The map shows the truck, ship or plane moving in both directions. Capacity, speed, fuel, stops and crew affect its trip. Compare carriers before accepting. A long route can cost more to deliver than the customer pays for transport.
- The initial tank is full. Refill at the current fuel price, service a worn vehicle or sell it while idle. Service takes 12 game minutes. A vehicle below 35% condition requires service. Operating net tracks settled freight income after transport costs, workshop charges and refills. It excludes capital investment, warehouse pay and handling fees.
- Open **World map → Warehouses** and build in any unlocked city. Choose **Enter warehouse** after construction. Every destination has its own floor, inventory, receiving docks, local supply trucks, stations and staff. Use **Build**, **Receive**, **Orders** and **Manage** at that location. Each site keeps working and paying wages while you visit another.
- A delivery to an owned facility must be unloaded, weighed and put away there before you collect the transport payment. You can send the received stock back to Hamburg. The guided network uses Hamburg as the hub. Use the warehouse label on the floor, the Warehouses tab or Settings to switch sites.

### Play your first shift

Download [index.html](https://github.com/lknzmzd/LKNZMZD-DOCKLINE/releases/download/v6.0.0/index.html) and open it in a recent Chrome or Edge browser. The game runs offline. To continue a company from a different browser or local file, use Settings → Export save in the original game and Settings → Import save here.

1. Open **World map** and pick Rotterdam. Compare **Truck** with **Ship**. The first map view previews traffic until you start the clock. Drag, pinch or scroll to zoom, and tap the route icon to fit your selected corridor.
2. Select **Book truck** to pay €1,100 for a scheduled inbound delivery. The choice of outbound transport is separate. Two handlers, a picker and a packer start on the warehouse floor. Watch the crew unload, weigh and stock cartons. Change simulation speed or advance twelve game minutes.
3. Accept an order once enough stock is available. Standard gives the crew more time. Priority increases the handling fee by 32% and tightens the deadlines. Hiring an extra handler costs €950 plus wages.
4. The crew picks, packs and loads the physical order. This earns the handling payment and launches one international shipment. Choose **Track shipment**, or use **World map → Fleet**. Several consignments can travel while you prepare another order.
5. The remaining transport income arrives after port and customs delays, travel and local distribution. Deliver faster than the rival's quoted time to earn a bonus of 14% of base transport revenue. Missing that target only costs the bonus. Warehouse late penalties still apply.

### Run a global network

**Routes** cover 12 destinations from Hamburg with 22 transport options. Rotterdam and Warsaw are open immediately. Loading for each new city unlocks another route, including Baku after two distinct cities. Earn a medal per shipment, one more for on-time handling and a third for on-time priority service. Career progress remains per warehouse. Shipment tracking and the international balance are company-wide.

**Price breakdown** shows the current costs and income. Fuel prices, customer demand, regional competitor pricing and congestion affect new quotes. A quote locks when you accept the order. The displayed total combines the handling fee and net transport income before any time bonus or warehouse penalties. International customs pre-filing costs €95 extra and shortens the inspection. Rival vehicles move on scheduled routes and compete through simulated rates and delivery targets.

**Fleet** shows active orders, locations, rival time limits and the latest twelve deliveries. Tap a vehicle to inspect it. Use **Advance to event** to move toward the next departure, arrival, clearance, warehouse opening or delivery in steps of up to six game hours. Payroll, other orders and the regional simulation advance too.

**Warehouses** lets you build a destination warehouse in any unlocked city. A €7,800 facility opens in 18 game minutes with capacity for 35 units. A €14,000 expansion takes 36 game minutes and raises capacity to 100. New orders earn €92 per unit per completed level, and ships spend less time queueing. These capacities govern the inbound buffer. The floor layout determines permanent rack space. Full docks hold arrivals until space is available. If receiving is manual, complete the work at that warehouse or turn automatic receiving back on.

**Region** retains the original parcel and construction simulation, including warehouses with playable floors, local roads, trade infrastructure and separately managed imports and exports. **Manage** opens warehouse operations. Settings include weather controls, warehouse selection and save backups. The new route and fleet controls are in English.

### Map, timing and saves

The map uses [Natural Earth](https://www.naturalearthdata.com/) public-domain data. The embedded layers include Natural Earth II shaded relief, land and borders at 1:50m, plus generalized 1:10m rivers and major roads with additional European road detail. Vehicle routes use estimated road and maritime corridors and spherical flight paths. Distances, port traffic, prices and customs times are game estimates. Transport runs at 24× warehouse time to keep long journeys playable. Local distribution and construction use the ordinary game clock.

The fleet chart tracks the guided campaign and its simulated competitors. Regional trade contracts keep their original management screens. Completed v5 overseas facilities gain a staffed floor when you load the save. Existing v4 and v5 orders retain their original settlement terms. New saves include fleet details, warehouse interiors, reservations and in-progress receipts. Export a backup before moving between versions or websites.

### Development and regression tests

- Run vehicle economics and transaction tests with `node src/test_owner.cjs`. Run the offline owned-ship round trip and all twelve warehouse checks with `python src/test_owner.py` using Playwright and Chromium.
- Build the website with `node cloudflare-build.mjs`. See [Cloudflare setup](CLOUDFLARE.md) to preview the game and diagnostics locally.
- Run freight rules and unlock checks with `node src/test_freight.cjs`.
- Check all corridors, customs, costs, delivery timing, construction and save integrity with `node src/test_network.cjs`.
- Run the offline phone and desktop journey with `python src/test_terminal.py` using Playwright and Chromium.
- The global campaign uses `src/network.js`, `src/atlas.js`, `src/geography.js` and the terminal UI. The native clock, loading and save integration is in `src/scripts/script_002.js`.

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
