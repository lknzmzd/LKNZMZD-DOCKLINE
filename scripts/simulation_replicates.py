#!/usr/bin/env python3
"""Repeated paired experiments; descriptive statistics and exploratory t intervals."""
import argparse
import json
import math
import statistics
from pathlib import Path
from simulation_lab import boot, experiment, sync_playwright, digest
# Two-sided 95% Student t critical values, df 1..29; normal approximation beyond 30 not used.
T=[None,12.706,4.303,3.182,2.776,2.571,2.447,2.365,2.306,2.262,2.228,2.201,2.179,2.160,2.145,2.131,2.120,2.110,2.101,2.093,2.086,2.080,2.074,2.069,2.064,2.060,2.056,2.052,2.048,2.045]
def summarize(values):
    x=[v for v in values if isinstance(v,(int,float)) and not isinstance(v,bool) and math.isfinite(v)]
    n=len(x)
    if not n:return {"n":0,"mean":None,"median":None,"sd":None,"ci95":None}
    mean=statistics.mean(x)
    sd=statistics.stdev(x) if n>1 else None
    ci=None
    if n>=2 and n<=30:
        h=T[n-1]*sd/math.sqrt(n)
        ci=[mean-h,mean+h]
    return {"n":n,"mean":mean,"median":statistics.median(x),"sd":sd,"ci95":ci,"min":min(x),"max":max(x)}
def aggregate(pairs):
    keys=("ordersPerHour","unitsPerHour","distance","empty","claimed","charging","wait")
    return {k:summarize([p["optimized_minus_native"].get(k) for p in pairs]) for k in keys}
def seeds(base,n):
    if not 1<=base<=4294967295 or not 1<=n<=30:raise ValueError("Invalid seed or replication count")
    return [((base-1+i*2654435761)%4294967295)+1 for i in range(n)]
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--save",type=Path)
    p.add_argument("--seconds",type=float,default=300)
    p.add_argument("--replications",type=int,default=5)
    p.add_argument("--seed",type=int,default=20261217)
    p.add_argument("--output",type=Path,default=Path("replication-report.json"))
    a=p.parse_args()
    if not math.isfinite(a.seconds) or not 0<a.seconds<=3600:p.error("seconds must be >0 and <=3600")
    try: schedule=seeds(a.seed,a.replications)
    except ValueError as exc:p.error(str(exc))
    if a.output.exists() or (a.save and a.output.resolve()==a.save.resolve()):p.error("Use a new report path")
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True)
        try:
            if a.save:baseline=json.loads(a.save.read_text(encoding="utf-8"))
            else:
                ctx,page,errors=boot(browser)
                try:
                    baseline=page.evaluate("DocklineQA.exportCompany()")
                    if errors:raise RuntimeError(str(errors))
                finally:ctx.close()
            pairs=[]
            for seed in schedule:
                pairs.append(experiment(browser,baseline,a.seconds,seed))
                print(f"Completed pair {len(pairs)}/{len(schedule)}",flush=True)
        finally:browser.close()
    report={"schema":1,"baseline_sha256":digest(baseline),"seed_schedule":schedule,"seconds":a.seconds,"pairs":pairs,"paired_delta_summary":aggregate(pairs),"limitations":["Active-site native RNG seed only; external clocks, other site RNG and policy-dependent draw order are not controlled","Exploratory paired t intervals assume independent approximately normal differences; not a validated inference or regression gate","One baseline layout; no population generalization","Undefined ratios excluded per metric"]}
    with a.output.open("x",encoding="utf-8") as f:json.dump(report,f,indent=2,allow_nan=False)
    print(json.dumps(report["paired_delta_summary"],indent=2))
if __name__=="__main__":main()
