"""Offline owner-operator integration tests. Run python src/test_owner.py."""
from pathlib import Path
from playwright.sync_api import sync_playwright

GAME = Path(__file__).resolve().parents[1] / 'index.html'


def run(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(120000)

    def visit():
        page.goto(GAME.as_uri(), wait_until='domcontentloaded', timeout=240000)
        page.locator('#ftPanel').wait_for()
        page.locator('#docklineIntro').wait_for(state='detached')

    def test(js):
        return page.evaluate("""async () => {
          const Q=DocklineQA,E=DocklineOwnership,G=DocklineExportNetwork,F=DocklineFreight;
          const s=Q.state(),v=E.byId(s,1),n=G.read(s);
        """ + js + "}")

    def click(selector):
        page.locator(selector).click()

    def garage():
        click('#ftTop [data-ft=garage]')

    def advance(seconds):
        assert test(f"await Q.advanceSeconds({seconds});return Q.validateSave(Q.exportCompany())")

    visit()
    garage()
    assert page.locator('#ogList article').count() == 6
    click('[data-act=buy][data-key=coaster]')
    click('[data-act=confirm]')
    assert test("return v.model==='coaster'&&s.cash===31500")
    click('[data-act=assign]')
    assert page.locator('#ogCarrier').input_value() == "1"
    click('[data-ft=gf-depots]')
    click('[data-ft=gf-build-7800]')
    click('#ftTop [data-ft=run]')
    click('[data-ft=gf-route]')
    click('[data-ft=warehouse]')
    click('[data-ft=receive]')
    click('#ftTop [data-ft=run]')
    advance(220)
    click('[data-ft=book]')
    click('#ftTop [data-ft=run]')
    assert test("return E.stateOf(s,v)==='Reserved'&&!E.transact(s,'sell',1,E.price(s,v,'sell'))")
    advance(195)
    assert test("Q.persist();return n.jobs.length===1&&n.jobs[0].q.vehicle===1&&v.trips===1")
    visit()
    assert test("return n.jobs.length===1&&v.trips===1&&E.lots(s).length===1")
    advance(510)
    assert test("""const remote=Q.siteState(600001);
        return n.delivered===1&&remote.deliveries[0].stored600&&remote.boxes[0].qty===1&&
        F.stock(remote)[0][1]===1&&v.condition<100&&v.fuel<100""")
    click('[data-ft=locations]')
    click('#gfBody [data-ft=gf-enter-600001]')
    assert test("return s.overseas600==='RTM'&&Q.facilityLot().overseas600==='RTM'")
    assert page.locator('#ftCity').inner_text() == 'Hamburg'
    garage()
    click('[data-act=assign]')
    click('[data-ft=book]')
    click('#ftTop [data-ft=run]')
    assert test("return s.orders[0].line500.reverse&&v.reserved.site===600001")
    advance(820)
    assert test("""Q.persist();return n.delivered===2&&!n.jobs.length&&v.trips===2&&
        Q.siteState(1).deliveries.some(d=>d.regionalShipmentId==='DL6-2'&&d.stored600)""")
    visit()
    assert test("return Q.currentSiteId()===600001&&v.trips===2&&n.delivered===2")
    garage()
    for action in ['fuel', 'repair']:
        click('[data-act='+action+']')
        click('[data-act=confirm]')
    assert test("return E.stateOf(s,v)==='In service'&&v.condition===100&&v.fuel===100")
    click('[data-act=close]')
    advance(61)
    garage()
    click('[data-act=sell]')
    click('[data-act=confirm]')
    click('[data-act=close]')
    assert test("return !v&&n.delivered===2&&Q.validateSave(Q.exportCompany())")
    print('PASS: buy, assign, reserve, sail, reload, receive, return to Hamburg, refuel, service, sell', flush=True)
    # Construct the equivalent of a legacy company with all destinations open.
    assert test("""Q.switchSite(1);
      const h=Q.state();
      for(const r of F.routes){
        n.depots[r.code]??={level:1,until:0,since:0,units:0,handled:0};
      }
      E.hydrate(h,Q.registerNewSite);
      if(E.lots(h).length!==12)return false;
      for(const r of F.routes){
        if(!Q.switchSite(E.codeId(r.code)))return false;
        const a=Q.state(),q=F.quote(a,r.code,false);
        if(!q.stations||!q.crew||q.locked||!a.trucks.length||!G.quote(a,r.code,false).reverse)return false;
      }
      Q.persist();return Q.validateSave(Q.exportCompany())""")
    visit()
    assert test("""return E.lots(s).length===12&&s.overseas600==='SYD'&&
        F.routes.every(r=>Q.siteState(E.codeId(r.code))?.overseas600===r.code)""")
    assert not errors, errors
    print('PASS: all twelve overseas sites open with staff, docks, stations and return routes after reload')


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True)
        run(browser.new_page(offline=True, viewport={'width': 1440, 'height': 900}))
        browser.close()
