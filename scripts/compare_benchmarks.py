#!/usr/bin/env python3
"""Exploratory paired analysis of independently replicated Dockline reports."""
import argparse
import json
import math
import statistics
from pathlib import Path

T95 = [None, 12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306,
       2.262, 2.228, 2.201, 2.179, 2.160, 2.145, 2.131, 2.120, 2.110,
       2.101, 2.093, 2.086, 2.080, 2.074, 2.069, 2.064, 2.060, 2.056,
       2.052, 2.048, 2.045, 2.042]

def number(x):
    return not isinstance(x, bool) and isinstance(x, (int, float)) and math.isfinite(x)

def load_report(path):
    value = json.loads(Path(path).read_text(encoding="utf-8"))
    return value.get("report", value)

def analyze(reports, metric, baseline="native", candidate="optimized"):
    if baseline == candidate:
        raise ValueError("Distinct routing policies required")
    grouped = {baseline: {}, candidate: {}}
    for r in reports:
        if r.get("routing") not in grouped:
            raise ValueError("Unexpected routing policy")
        if r.get("status") != "complete" or r.get("schema") != 1 or r.get("version") != "3.6.8":
            raise ValueError("Only completed v3.6.8 schema-1 reports are accepted")
        if r.get("configEndpointMatch") is not True:
            raise ValueError("Configuration fingerprints differ across run endpoints")
        if not number(r.get("initialSeed")) or not r.get("initialScenario"):
            raise ValueError("Missing starting-state provenance")
        if not all(number(r.get(k)) for k in ("elapsed", "requestedHours", "warmupHours", "initialClock", "startClock", "endClock")):
            raise ValueError("Missing observation-window provenance")
        expected = r["requestedHours"] * 300
        if expected < 1 or not expected-1e-4 <= r["elapsed"] <= expected+.1501:
            raise ValueError("Invalid measured window")
        if abs(r["endClock"]-r["startClock"]-r["elapsed"]) > 1e-4:
            raise ValueError("Inconsistent elapsed game time")
        if not number(r.get("metrics", {}).get(metric)):
            raise ValueError(f"Missing/nonfinite metric: {metric}")
        key = r.get("replication")
        if not isinstance(key, str) or not key.strip():
            raise ValueError("A nonempty replication ID is required")
        g = grouped[r["routing"]]
        if key in g:
            raise ValueError(f"Duplicate policy/replication: {r['routing']}/{key}")
        g[key] = r
    a, b = grouped[baseline], grouped[candidate]
    if not a or set(a) != set(b):
        raise ValueError("Each replication needs exactly one report from each policy")
    seeds = set()
    pairs = []
    design = None
    for key in sorted(a):
        left, right = a[key], b[key]
        fields = ("gameRelease", "site", "requestedHours", "warmupHours", "initialClock",
                  "initialSeed", "maintenanceSeed", "initialScenario", "initialConfig")
        if any(left.get(k) != right.get(k) for k in fields):
            raise ValueError(f"Starting-state or design mismatch: {key}")
        if abs(left["elapsed"]-right["elapsed"]) > .1501:
            raise ValueError(f"Measured duration mismatch: {key}")
        signature = tuple(left.get(k) for k in ("gameRelease", "site", "requestedHours", "warmupHours", "initialClock", "initialConfig"))
        if design is not None and signature != design:
            raise ValueError("Replications use different experimental designs")
        design = signature
        seed = (left["initialSeed"], left.get("maintenanceSeed"))
        if seed in seeds or any(x[0] == seed[0] for x in seeds):
            raise ValueError("Repeated primary seed across replication IDs")
        seeds.add(seed)
        x, y = left["metrics"][metric], right["metrics"][metric]
        pairs.append({"replication": key, "baseline": x, "candidate": y, "difference": y-x})
    ds = [p["difference"] for p in pairs]
    n = len(ds)
    mean = statistics.mean(ds)
    result = {"metric": metric, "baseline": baseline, "candidate": candidate,
              "pairs": pairs, "n": n, "mean_difference": mean,
              "interval_95": None, "standard_error": None,
              "warning": "Exploratory only: independent replications, matched input paths and fixed workloads must be established by the experimenter; fingerprints and seeds alone cannot prove them."}
    if n >= 3:
        se = statistics.stdev(ds) / math.sqrt(n)
        half = T95[min(n-1, 30)] * se
        result.update(standard_error=se, interval_95=[mean-half, mean+half])
    else:
        result["warning"] += " Fewer than three pairs: no interval."
    return result

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("reports", nargs="+")
    parser.add_argument("--metric", default="customerItemsPerHour")
    args = parser.parse_args()
    try:
        result = analyze([load_report(p) for p in args.reports], args.metric)
    except (ValueError, KeyError, TypeError, OSError) as exc:
        parser.error(str(exc))
    print(json.dumps(result, indent=2, allow_nan=False))

if __name__ == "__main__":
    main()
