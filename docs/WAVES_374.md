# Tracked waves

Native orders remain the source of truth. Only tracked release creates wave membership. The save format stays v5 with optional site-local metadata. The wave is sequential, not atomic; exceptions reflect native deadlines and missing or invalid order records, not inferred physical blockage. Up to 100 records; completed/failed records may be pruned; active history is not silently discarded. No cancellation, rollback, automatic repair or throughput claim. English UI. CI must pass before playable release.
