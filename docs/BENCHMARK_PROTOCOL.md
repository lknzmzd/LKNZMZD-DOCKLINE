# Dockline performance experiment protocol (v3.6.8)

## Scope and evidence

This release measures the actual offline simulation, not an external physical warehouse.
The benchmark is a terminating observation window measured in native simulation seconds
(300 seconds = one game hour), including native fast-forward. Optional warm-up is excluded.
A window ends at a native tick boundary; actual exposure can exceed the requested exposure
by at most one 0.15-second tick. The report retains actual exposure, counts, denominators,
sampling coverage, selected site, initial seeds, and diagnostic starting-state/configuration
fingerprints. No save schema additions. The last 20 completed reports are held in memory;
export each completed run as JSON before closing the page.

### KPI dictionary

| Metric | Measurement and boundary |
|---|---|
| Inbound cartons/hour | Native successful dock unload batch count; not supplier arrivals |
| Base-rack putaway cartons/hour | Native first putaway completion; excludes return-to-shelf and upstairs freight |
| Outbound loads/hour | Native physical loading of cartons/packages, including transfers |
| Non-transfer item units/hour | Item-order units from native outbound commit, excluding cross-site source transfers |
| Non-transfer legacy carton units/hour | Legacy carton-order units, reported separately |
| Non-transfer orders loaded/hour | Order counter crosses required quantity at native load; not final customer delivery |
| Mean accepted-to-loaded cycle | Only loaded orders accepted during the observation window; sample size reported, excludes left-censored and incomplete orders |
| Open/unclaimed jobs | Time-weighted native job snapshots |
| AGV/human assignment share | Reciprocal native job ownership / observed fleet time; not productive motion |
| AGV traffic-wait share | Native positive trafficWait / observed AGV time; not independently verified deadlock or causal loss |
| Known asset unavailable share | Failed or repairing native assets / known-health asset time; unknown health excluded |
| Base-rack slot occupancy | Native occupied slot-time / total slot-time, not upper-floor capacity |

Counts are captured at successful native physical commit points; no inferred count from
the company shipped counter. The snapshot metrics are approximations using 5 simulated-second
left-held samples weighted by elapsed native tick duration. Missing coverage or zero
denominator produces null rather than a fabricated zero. No direct labor cost KPI, end-to-end
delivery KPI, historical inventory accuracy or real-world calibration is claimed.

## Controlled routing experiment

1. Define the question and one primary KPI before running (for example non-transfer item
   units loaded per game hour). Keep queue, traffic-wait, resource and quality indicators
   as guardrails, not interchangeable productivity metrics.
2. Save an identical initialized scenario before each matched pair. Use the same version,
   warehouse, starting clock, staff, equipment, demand schedule and observation horizon.
   Preserve the actual save separately. Select a warm-up from pilot observations if startup
   is not representative; zero warm-up is valid for a deliberately transient comparison.
3. In Tasks > Performance benchmarking, enter a label and a unique replication ID, choose
   durations, and select Native shortest path for A. Start the benchmark and advance the
   existing game. Export JSON on completion. The native baseline disables only the v3.6.1
   equal-length congestion tie-break while this site's benchmark is active; other game
   changes remain. It does not reroute agents already travelling.
4. Restore the exact initial save, run B with Current congestion-aware and the same
   replication ID, same workload and observation window. Do not edit the layout, hire,
   change policies or manually handle cargo during a run. Reapply demand actions identically
   if they are part of the planned experiment. Out-of-tick native cargo commits invalidate
   the run; other interventions are not comprehensively detected.
5. Repeat with independently initialized seeds/scenarios, retaining matched A/B initial
   states within each pair. The game does not yet expose a controlled seed/workload generator.
   Do not relabel the same seed as a new independent replication. Shared initial seeds do
   not guarantee common random streams once policies diverge. The selected-site diagnostic
   fingerprint is a non-cryptographic checksum, not full proof of identical company inputs.
6. Compare finished runs in the session UI for descriptive differences. Export separately
   and run the paired analysis script for a single preselected KPI:

   `python scripts/compare_benchmarks.py A1.json B1.json A2.json B2.json A3.json B3.json --metric customerItemsPerHour`

   The script checks matching run provenance, distinct primary seeds and consistent design.
   At least three pairs are needed for its exploratory t interval; three is not a universal
   sufficient sample size. Use pilot variability and a predefined precision target to choose
   replication count. Above 30 degrees of freedom the interval uses a conservative t critical
   value at 30 df. An interval crossing zero is inconclusive, not proof of equivalence.
   Multiple KPI comparisons require an appropriate multiplicity strategy.

## Verification and release

- Node regression checks cover warm-up, exact event-unit separation, time weighting,
  site isolation, A/B policy restoration, missing data and invalid windows.
- CI pins Ubuntu 24.04 with Playwright 1.51.0 to avoid floating runner OS incompatibility.
- Chromium integration checks exercise the actual generated offline HTML, desktop/mobile
  panel, v:5 export, a controlled native dock-load fixture, fast-forward, JSON export and
  rejection of manual outside-tick cargo. These are targeted smoke checks, not complete
  gameplay coverage or proof of performance gain.
- Full independent workload replications, an external physical calibration dataset and
  measured improvement results are not supplied by this release.

## Research basis

- WERC, Benchmarking Overview: https://werc.org/general/custom.asp?page=ASSESS-Benchmarking_Overview
- APQC, How Do You Measure Warehouse Productivity?: https://www.apqc.org/How-Do-You-Measure-Warehouse-Productivity
- Sargent, Verification and Validation of Simulation Models: An Advanced Tutorial (2020), https://doi.org/10.1109/WSC48552.2020.9384052
- Nakayama, Analysis of Simulation Output (2003), https://researchwith.njit.edu/en/publications/analysis-of-simulation-output/
- NIST/SEMATECH, Analysis of paired observations: https://www.itl.nist.gov/div898/handbook/prc/section3/prc311.htm
