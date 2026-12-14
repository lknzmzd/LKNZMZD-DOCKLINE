#!/usr/bin/env python3
"""Real offline Chromium integration checks; isolated browser profiles, no player saves."""
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = (ROOT / "index.html").as_uri()

FIXTURE = """() => {
 const q=DocklineQA,s=q.state(),a=s.agents.find(a=>a.kind==='worker'&&!a.work);
 if(!a)throw Error('Missing fixture handler');
 let dock=null;for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++)if(s.grid[y][x]==='outbound')dock=[x,y];
 if(!dock)throw Error('Missing outbound dock');
 const orderId=s.nextId++,boxId=s.nextId++,jobId=s.nextId++,vehicleId=s.nextId++;
 const o={id:orderId,sku:'APP',qty:3,shipped:0,fee:100,due:s.day+2,lines:[{sku:'APP',qty:3}],itemPicking:true,acceptedAt:q.gameTimeAbsolute()};
 s.orders.push(o);
 s.boxes.push({id:boxId,sku:'APP',qty:3,gross:6,status:'atOutbound',location:null,target:null,orderId,deliveryId:null,isPickPackage:true});
 s.vehicles.push({id:vehicleId,kind:'outbound',orderId,dock:dock.join(','),phase:'parked',progress:1,load:0});
 s.jobs.push({id:jobId,kind:'dockLoad',orderId,step:0,agentId:a.id,activeRole:'worker'});
 Object.assign(a,{work:jobId,phase:'service',wait:.01,route:[],from:dock.slice(),to:dock.slice(),x:dock[0],y:dock[1],trafficYield:null});
 return {orderId,boxId,jobId};
}"""

def check_page(page, errors):
    page.goto(URL, wait_until="domcontentloaded", timeout=90000)
    page.wait_for_function("Boolean(window.DocklineQA?.state?.() && window.DocklineV368)", timeout=20000)
    page.locator("#docklineIntro").wait_for(state="detached", timeout=20000)
    assert page.title().startswith("Dockline v"+(ROOT/"VERSION").read_text().strip()), page.title()
    assert page.evaluate("DocklineQA.exportCompany().v") == 5
    page.locator("#dl348Ops").click(timeout=10000)
    page.locator('.tabs [data-tab="tasks"]').first.click(timeout=10000)
    panel = page.locator("#dl368Benchmark")
    panel.locator("summary").click(timeout=10000)
    assert panel.get_by_role("button", name="Start benchmark").is_visible()
    panel.get_by_role("button", name="Start benchmark").click()
    assert page.evaluate("DocklineV368.report().status") == "measuring"
    panel.get_by_role("button", name="Cancel", exact=True).click()
    assert page.evaluate("DocklineV368.report().reason") == "cancelled"
    assert not errors, errors

def main():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True)
        for tag, viewport in [("desktop", {"width": 1440, "height": 900}), ("mobile", {"width": 390, "height": 844})]:
            context = browser.new_context(viewport=viewport, has_touch=tag == "mobile", is_mobile=tag == "mobile", accept_downloads=True)
            # Offline release must not depend on network calls.
            context.route("http://**/*", lambda route: route.abort())
            context.route("https://**/*", lambda route: route.abort())
            page = context.new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            check_page(page, errors)
            if tag == "desktop":
                fixture = page.evaluate(FIXTURE)
                result = page.evaluate("""async ({orderId,boxId})=>{
                    const q=DocklineQA,V=DocklineV368,s=q.state();
                    const started=V.start({hours:1.2/300,label:'native integration',replication:'fixture',routing:'native'});
                    if(!started)throw Error('Benchmark not started');
                    const baseline=!V.allowOptimizedRouting(q.currentSiteId(),s);
                    await q.advanceSeconds(1.5);
                    return {report:V.report(),baseline,restored:V.allowOptimizedRouting(q.currentSiteId(),s),
                        order:s.orders.find(o=>o.id===orderId)?.shipped,box:s.boxes.find(b=>b.id===boxId)?.status,history:V.history().length};
                }""", fixture)
                r = result["report"]
                assert r["status"] == "complete", result
                assert 1.2-1e-6 <= r["elapsed"] <= 1.35+1e-6, r
                assert result["baseline"] and result["restored"], result
                assert result["order"] == 3 and result["box"] == "shipped", result
                assert r["counts"]["outboundLoads"] == 1 and r["counts"]["customerItemUnits"] == 3, r
                assert r["counts"]["customerLegacyCartons"] == 0 and r["counts"]["customerOrdersLoaded"] == 1, r
                assert result["history"] == 1, result
                page.wait_for_function("!document.querySelector('#dl368Benchmark button:last-of-type')?.disabled", timeout=10000)
                with page.expect_download(timeout=10000) as downloaded:
                    page.locator("#dl368Benchmark").get_by_role("button", name="Export JSON").click()
                import json
                report = json.loads(Path(downloaded.value.path()).read_text())
                assert report["report"]["counts"]["customerItemUnits"] == 3
                fixture2 = page.evaluate(FIXTURE)
                manual = page.evaluate("""({jobId})=>{
                    const q=DocklineQA,V=DocklineV368;
                    V.start({hours:1,label:'manual rejection'});
                    const moved=q.dockActionDone(q.state().jobs.find(j=>j.id===jobId),'worker');
                    return {moved,report:V.report()};
                }""", fixture2)
                assert manual["moved"] and manual["report"]["reason"] == "out-of-tick-cargo-event", manual
            assert not errors, (tag, errors)
            print("PASS:", tag, "offline boot, native UI, save schema" + (", physical dock event, fixed clock, routing A/B, export, manual-event rejection" if tag == "desktop" else ""))
            context.close()
        browser.close()

if __name__ == "__main__":
    main()
