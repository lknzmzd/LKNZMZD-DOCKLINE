#!/usr/bin/env python3
"""Build native scenario variants in isolated browsers; run paired policy experiments."""
import argparse
import json
import math
from pathlib import Path
from simulation_lab import boot, import_save, experiment, digest, sync_playwright
from simulation_replicates import seeds, aggregate
def matrix(additions,orders):
    if not additions or not orders or any(type(x) is not int or not 0<=x<=5 for x in additions) or any(type(x) is not int or not 0<=x<=12 for x in orders):
        raise ValueError("AGV additions must be 0..5 and order counts 0..12")
    return [(a,o) for a in sorted(set(additions)) for o in sorted(set(orders))]
def prepare(browser,baseline,additions,orders,seed):
    ctx,p,errors=boot(browser)
    try:
        if not p.evaluate("(s)=>DocklineQA.validateSave(s)",baseline):raise ValueError("Invalid input save")
        import_save(p,baseline)
        result=p.evaluate("""({additions,orders,seed})=>{
          const q=DocklineQA,s=q.state();
          if(s.metrics385?.active)throw Error('Active observation in baseline');
          const initial=q.exportCompany(),count=()=>s.agents.filter(a=>a.kind==='agv').length;
          const before=count(),cash=s.cash;
          for(let i=0;i<additions;i++){
            const n=count();q.buyRobot('agv');
            if(count()!==n+1)throw Error('Native AGV purchase rejected: check funds, chargers and free tiles');
          }
          const capex=cash-s.cash;
          s.seed=seed;
          let accepted=0,units=0;
          for(let i=0;i<orders;i++){
            if(!q.requestPickingOffer(10,1,true))break;
            const offer=s.outOffers.at(-1),id=offer.id;
            q.takeOrder(id);
            if(!s.orders.some(o=>o.id===id))break;
            accepted++;units+=offer.qty;
          }
          if(accepted!==orders)throw Error('Insufficient native stock or capacity for requested demand');
          const save=q.exportCompany();
          if(!q.validateSave(save))throw Error('Scenario save rejected');
          return {save,initial,configuration:{agvsBefore:before,agvsAfter:count(),capex,accepted,units}};
        }""",{"additions":additions,"orders":orders,"seed":seed})
        if errors:raise RuntimeError(str(errors))
        return result
    finally:ctx.close()
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--save",type=Path)
    p.add_argument("--agv-additions",type=int,nargs="+",default=[0,1])
    p.add_argument("--orders",type=int,nargs="+",default=[0])
    p.add_argument("--seconds",type=float,default=300)
    p.add_argument("--replications",type=int,default=2)
    p.add_argument("--seed",type=int,default=20261217)
    p.add_argument("--output",type=Path,default=Path("scenario-report.json"))
    a=p.parse_args()
    try:cases=matrix(a.agv_additions,a.orders);schedule=seeds(a.seed,a.replications)
    except ValueError as exc:p.error(str(exc))
    if len(cases)*len(schedule)>30:p.error("Maximum 30 paired runs per matrix")
    if not math.isfinite(a.seconds) or not 0<a.seconds<=3600:p.error("seconds must be >0 and <=3600")
    if a.output.exists() or (a.save and a.output.resolve()==a.save.resolve()):p.error("Use a new report path")
    results=[];initial_hash=None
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
            for additions,orders in cases:
                scenario=prepare(browser,baseline,additions,orders,a.seed)
                h=digest(scenario["initial"])
                if initial_hash is None:initial_hash=h
                if h!=initial_hash:raise RuntimeError("Scenario base imports differ")
                pairs=[experiment(browser,scenario["save"],a.seconds,seed) for seed in schedule]
                results.append({"additions":additions,"orders":orders,"configuration":scenario["configuration"],"scenario_sha256":digest(scenario["save"]),"pairs":pairs,"paired_delta_summary":aggregate(pairs)})
                print(f"Completed scenario AGV +{additions}, orders +{orders}",flush=True)
        finally:browser.close()
    report={"schema":1,"baseline_sha256":digest(baseline),"seed_schedule":schedule,"seconds":a.seconds,"scenarios":results,"limitations":["Demand is a one-time native release of 10-unit orders, not an arrival process","Native AGV purchases deduct capital from each isolated scenario; insufficient funds or stock abort the matrix","No automatic optimum or ROI claim; compare raw throughput and cost together","Active-site seed only; no full deterministic replay"]}
    with a.output.open("x",encoding="utf-8") as f:json.dump(report,f,indent=2,allow_nan=False)
if __name__=="__main__":main()
