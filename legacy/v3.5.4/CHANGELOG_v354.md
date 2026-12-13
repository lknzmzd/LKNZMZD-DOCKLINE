# Dockline v3.5.4 — Traffic & Station Contention Highlights

**Type:** Focused game-first visual interface patch on exact v3.5.3 playable parent.

## Added
- Draw live cyan connection lines and small clickable pins for **verified physical traffic blockers** only when the original agent records a `trafficBlocker` and its linked agent occupies the next route tile while traffic waiting is active.
- Surface a native `trafficYield.forId` right-of-way relationship, including an idle robot moving into a passing position.
- Draw yellow service-station occupancy outlines from reciprocal original `job.activeStation` / `job.activeStage` + `agent.work` claims.
- Elevate such stations to red contention markers only when the original queued-job diagnostic returns `stationBusy` for that same station/stage.
- Clicking pins opens a compact on-map panel: original job IDs, occupied station, affected queued jobs, related agent buttons, native camera focus and original v3.5.3 job inspection.
- Toggle all overlay highlights without altering the game engine; review the full evidence list even when markers are visually clustered.
- Five language labels: English, German, Polish, Azerbaijani and Russian.

## Explicitly not added
- No alternative router, automatic unblock, forced station release, dispatch policy, cargo teleport, service reservation or financial adjustment.
- No interpretation of a stale `trafficBlocker` alone as a physical obstruction; the blocker must occupy the agent's next native route tile.
- No fabricated station claims when the original job and agent do not reciprocally own one another.

## Preserved
`v:5` company saves, Junior/Classic/Tycoon, all existing worker/AGV/lift/forklift jobs, five languages, original carton IDs, warehouse selection, stations, packing/QC, contracts, and settlement.
