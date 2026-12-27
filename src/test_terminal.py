"""Offline regression for the playable freight loop. Run python src/test_terminal.py."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os

ROOT = Path(__file__).resolve().parents[1]
def check(page, mobile):
    errors=[]
    def report(e):
        print(e.stack,flush=True)
        errors.append(str(e))
    page.on("pageerror", report)
    page.goto((ROOT/"index.html").as_uri(),wait_until="domcontentloaded",timeout=300000)
    page.set_default_timeout(120000)
    page.locator("#ftPanel").wait_for(state="visible")
    page.locator("#docklineIntro").wait_for(state="detached")
    def shot(name):
        if os.getenv("DOCKLINE_SCREENSHOTS"):
            page.screenshot(path=str(Path(os.environ["DOCKLINE_SCREENSHOTS"])/(name+".png")))
    def click(selector):
        page.locator(selector).click()
    tag="phone" if mobile else "computer"
    shot(tag)
    click("#ftMap")
    page.locator("#ftDest").select_option("GYD")
    assert page.locator("#ftTask").inner_text()=="Unlock Baku"
    shot(tag+"Route")
    click("[data-ft=resetZoom]")
    shot(tag+"Atlas")
    click("[data-ft=other]")
    click("[data-ft=gf-mode-Sea]")
    assert page.locator("#gfTime").inner_text().find("Port queue")>=0
    click("#gfFleetTab")
    assert page.locator("#gfBody").inner_text().find("Northstar Freight")>=0
    click("[data-ft=gf-depots]")
    assert page.locator("[data-ft=gf-build-7800]").is_visible()
    if mobile:
        click("[data-ft=gf-build-7800]")
        click("#ftTop [data-ft=run]")
        assert page.evaluate("DocklineExportNetwork.read(DocklineQA.state()).depots.RTM.until>0")
        click("[data-ft=gf-skip]")
        page.wait_for_function("!DocklineQA.operationBusy()",timeout=240000)
        assert page.evaluate("DocklineExportNetwork.read(DocklineQA.state()).depots.RTM.level===1")
        shot("phoneHub")
    click("[data-ft=gf-route]")
    click("[data-ft=warehouse]")
    click("#dl348Ops")
    click('.tabs [data-tab="tasks"]')
    click("#dl348CloseDrawer")
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    click("[data-ft=priority]")
    click("[data-ft=receive]")
    assert page.evaluate("DocklineQA.state().deliveries.length===1 && DocklineQA.state().running")
    click("#ftTop [data-ft=run]")
    assert not page.evaluate("DocklineQA.state().running")
    print("PASS:",tag,"map, route locks, management drawer, truck, pause",flush=True)
    if not mobile:
        page.evaluate("DocklineQA.advanceSeconds(220)")
        page.locator("[data-ft=book]").wait_for()
        shot("ready")
        click("[data-ft=book]")
        click("#ftTop [data-ft=run]")
        assert page.evaluate("""()=>{
            const s=DocklineQA.state(),o=s.orders[0];
            return o.freight400.route==='RTM' && o.freight400.priority &&
              !DocklineQA.bookFreight400('RTM',true) &&
              s.orders.length===1 && s.jobs.some(j=>j.kind==='retrieve') && o.shipped===0;
        }""")
        page.evaluate("DocklineQA.advanceSeconds(380)")
        page.locator("[data-ft=next]").wait_for()
        shot("complete")
        assert page.evaluate("""()=>{
            const q=DocklineQA,s=q.state(),o=s.orders[0],p=DocklineFreight.progress(s);
            return o.shipped===o.qty && o.loadedAt400>=o.acceptedAt && p.completed.length===1 &&
              s.earned>=o.fee && q.validateSave(q.exportCompany()) && p.open.length===3 &&
              o.line500.mode==='Sea' && o.departed500===1 && DocklineExportNetwork.read(s).next===2;
        }""")
        click("[data-ft=next]")
        assert page.locator("#ftDest").input_value()=="WAW"
        page.reload(wait_until='domcontentloaded',timeout=300000)
        page.wait_for_function("window.DocklineFreight && DocklineFreight.progress(DocklineQA.state()).visited.size===1")
        page.evaluate("DocklineQA.advanceSeconds(320)")
        assert page.evaluate("""()=>{
            const s=DocklineQA.state(),g=DocklineExportNetwork.read(s);
            return g.delivered===1 && g.jobs.length===0 && g.units===1 && g.margin===g.recent[0].payout &&
              DocklineQA.validateSave(DocklineQA.exportCompany()) && typeof DocklineGlobal.state==='function';
        }""")
        print("PASS: sea delivery, transport account and original trade system",flush=True)
        print("PASS: actual receive, store, reserve, pick, pack, loading, unlock and reload",flush=True)
    assert not errors,errors

if __name__=="__main__":
    with sync_playwright() as pw:
        for mobile in [True,False]:
            browser=pw.chromium.launch(headless=True)
            ctx=browser.new_context(offline=True,viewport={"width":390 if mobile else 1440,"height":844 if mobile else 900},is_mobile=mobile,has_touch=mobile)
            check(ctx.new_page(),mobile)
            browser.close()
