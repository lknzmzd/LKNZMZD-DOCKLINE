#!/usr/bin/env python3
"""Isolated paired warehouse experiments. Never opens a player's browser profile."""
import argparse
import hashlib
import json
import math
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
POLICIES={"native":{"wcs":"native","fleet":False,"energy":False,"intersection":False,"recovery":False},
          "optimized":{"wcs":"balanced","fleet":True,"energy":True,"intersection":True,"recovery":True}}
def digest(value):
    return hashlib.sha256(json.dumps(value,sort_keys=True,separators=(",",":"),allow_nan=False).encode()).hexdigest()
def boot(browser):
    context=browser.new_context()
    context.route("http://**/*",lambda r:r.abort())
    context.route("https://**/*",lambda r:r.abort())
    page=context.new_page()
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto((ROOT/"index.html").as_uri(),wait_until="domcontentloaded",timeout=90000)
    page.wait_for_function("Boolean(window.DocklineQA?.state?.() && window.DocklineMetrics385)",timeout=20000)
    return context,page,errors
def import_save(page,baseline):
    page.locator("#saveFile").set_input_files({"name":"baseline.json","mimeType":"application/json","buffer":json.dumps(baseline).encode()})
    page.wait_for_function("!DocklineQA.operationBusy()")
    page.wait_for_timeout(150)
    if page.evaluate("DocklineQA.state().running"):
        raise RuntimeError("Imported warehouse is running")
def run(browser,baseline,policy,seconds,seed=None):
    context,page,errors=boot(browser)
    try:
        if not page.evaluate("(s)=>DocklineQA.validateSave(s)",baseline):
            raise ValueError("Invalid baseline save")
        import_save(page,baseline)
        # Compare actual post-import state, not just the input file hash.
        initial=page.evaluate("DocklineQA.exportCompany()")
        result=page.evaluate("""async ({policy,seconds,seed})=>{
          const q=DocklineQA,s=q.state(),m=DocklineMetrics385;
          if(s.metrics385?.active)throw Error('Baseline contains active observation');
          if(!DocklineWCS.configure(s,policy.wcs)||!DocklineFleet381.configure(s,policy.fleet)||!DocklineEnergy382.configure(s,policy.energy)||!DocklineTraffic384.configure(s,policy.intersection))throw Error('Policy configuration rejected');
          s.taskRecovery376={...(s.taskRecovery376||{}),enabled:policy.recovery,next:0};
          if(seed!==null)s.seed=seed;
          const start=q.gameTimeAbsolute();
          if(!m.start(s,start,'laboratory'))throw Error('Observation rejected');
          if(!await q.advanceSeconds(seconds))throw Error('Advance rejected');
          if(q.state()!==s||!m.stop(s,q.gameTimeAbsolute()))throw Error('Observation interrupted');
          const r=s.metrics385.history.at(-1);
          return {record:r,metrics:m.report(r),site:q.currentSiteId(),elapsed:q.gameTimeAbsolute()-start};
        }""",{"policy":policy,"seconds":seconds,"seed":seed})
        if errors: raise RuntimeError(str(errors))
        if result["record"]["mixed"] or abs(result["elapsed"]-seconds)>1e-5 or abs(result["metrics"]["seconds"]-seconds)>1e-5:
            raise RuntimeError("Invalid observation duration or mixed policy")
        result["initial_sha256"]=digest(initial)
        return result
    finally:
        context.close()
def compare(a,b):
    if a["initial_sha256"]!=b["initial_sha256"] or a["site"]!=b["site"]:
        raise RuntimeError("Post-import baseline mismatch; comparison withheld")
    return {k: b["metrics"][k]-a["metrics"][k] if isinstance(a["metrics"].get(k),(int,float)) and isinstance(b["metrics"].get(k),(int,float)) else None for k in ("ordersPerHour","unitsPerHour","distance","empty","claimed","charging","wait")}
def experiment(browser,baseline,seconds,seed=None):
    a=run(browser,baseline,POLICIES["native"],seconds,seed)
    b=run(browser,baseline,POLICIES["optimized"],seconds,seed)
    return {"schema":1,"version":(ROOT/"VERSION").read_text().strip(),"input_sha256":digest(baseline),"duration_sim_seconds":seconds,"active_site_seed":seed,"native":a,"optimized":b,"optimized_minus_native":compare(a,b),"limitations":["One paired run, no statistical inference","Native RNG and external time sources not independently controlled","Automation preserved from baseline; battery policy requires automation","Only observed active site and native movement/local shipment metrics"]}
def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--save",type=Path,help="Existing exported company JSON; omitted uses fresh offline warehouse")
    parser.add_argument("--seconds",type=float,default=300)
    parser.add_argument("--output",type=Path,default=Path("lab-report.json"))
    args=parser.parse_args()
    if not math.isfinite(args.seconds) or not 0<args.seconds<=3600: parser.error("seconds must be >0 and <=3600")
    if args.save and args.save.resolve()==args.output.resolve(): parser.error("output must not overwrite input save")
    if args.output.exists(): parser.error("output already exists; choose a new path")
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True)
        try:
            if args.save: baseline=json.loads(args.save.read_text(encoding="utf-8"))
            else:
                ctx,p,errors=boot(browser)
                try:
                    baseline=p.evaluate("DocklineQA.exportCompany()")
                    if errors: raise RuntimeError(str(errors))
                finally: ctx.close()
            report=experiment(browser,baseline,args.seconds)
        finally: browser.close()
    with args.output.open("x",encoding="utf-8") as f: json.dump(report,f,indent=2,allow_nan=False)
    print(json.dumps(report["optimized_minus_native"],indent=2))
if __name__=="__main__": main()
