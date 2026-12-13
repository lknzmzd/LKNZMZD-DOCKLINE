#!/usr/bin/env python3
"""Direct unmodified v3.4.8 export imported by native v3.5.4 UI without schema changes."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
R=Path(__file__).resolve().parent
checks=[]
def ck(ok,msg):
 if not ok:raise AssertionError(msg)
 checks.append(msg)
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 old=browser.new_page(viewport={'width':1320,'height':850});old.set_content((R/'Dockline_v3.4.8_Playable.html').read_text(),wait_until='domcontentloaded',timeout=85000);old.wait_for_timeout(250)
 old.evaluate('DocklineQA.buyForklift()');old.evaluate('DocklineQA.acceptTruck(DocklineQA.state().trucks[0].id)')
 initial=old.evaluate('''()=>{let Q=DocklineQA,s=Q.state();return {v:Q.exportCompany().v,cash:s.cash,expenses:s.expenses,earned:s.earned,site:Q.currentSiteId(),boxes:s.boxes.map(b=>[b.id,b.status,b.qty,b.deliveryId]),agents:s.agents.map(a=>[a.id,a.kind]),jobs:s.jobs.map(j=>[j.id,j.kind,j.boxId]),days:s.day}}''')
 exported=old.evaluate('JSON.stringify(DocklineQA.exportCompany())');old.close()
 fresh=browser.new_page(viewport={'width':1320,'height':850});errors=[];fresh.on('pageerror',lambda e:errors.append(str(e)))
 fresh.set_content((R/'Dockline_v3.5.4_Playable.html').read_text(),wait_until='domcontentloaded',timeout=85000)
 fresh.locator('#saveFile').set_input_files({'name':'company_v348.json','mimeType':'application/json','buffer':exported.encode('utf8')});fresh.wait_for_timeout(350)
 result=fresh.evaluate('''()=>{let Q=DocklineQA,s=Q.state();return {v:Q.exportCompany().v,cash:s.cash,expenses:s.expenses,earned:s.earned,site:Q.currentSiteId(),boxes:s.boxes.map(b=>[b.id,b.status,b.qty,b.deliveryId]),agents:s.agents.map(a=>[a.id,a.kind]),jobs:s.jobs.map(j=>[j.id,j.kind,j.boxId]),days:s.day}}''')
 for key in initial:ck(result[key]==initial[key],'direct 3.4.8 -> 3.5.0 '+key+' preserved')
 ck(fresh.evaluate("typeof DocklineV349.tap === 'function'"),'context input active after import')
 ck(not errors,'no JS errors after import')
 fresh.close();browser.close()
report={'version':'3.5.3','source':'3.4.8 original native exportCompany -> v3.5.4 native file import','checks':checks,'total':len(checks),'passed':len(checks),'source_snapshot':initial,'target_snapshot':result,'errors':errors}
(R/'DIRECT_348_TO_350_RESULTS.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
print('PASS',len(checks),'direct v3.4.8 export / v3.5.4 native import checks')
