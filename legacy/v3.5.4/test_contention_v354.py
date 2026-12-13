#!/usr/bin/env python3
"""Dockline 3.5.4: native evidence / map clicks / negative paths / v:5 direct import."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
R=Path(__file__).resolve().parent
checks=[]
def ck(v,msg):
 if not v:raise AssertionError(msg)
 checks.append(msg)
HTML=(R/'Dockline_v3.5.4_Playable.html').read_text('utf8')
PARENT=(R/'Dockline_v3.5.3_Playable.html').read_text('utf8')
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':1440,'height':900});errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(HTML,wait_until='domcontentloaded',timeout=90000)
 page.wait_for_timeout(250)
 ck(page.title().startswith('Dockline v3.5.4'),'release version in document title')
 ck(page.locator('#dl354Toggle').count()==1,'map shortcut present')
 ck(page.locator('#dl354Panel').is_hidden(),'no obstruction panel until click')
 ck(page.evaluate('DocklineV354.state().items')==0,'no synthetic initial holds')
 ck(page.evaluate('DocklineQA.exportCompany().v')==5,'v:5 format')
 page.locator('#dl354Toggle').click();ck(page.locator('#dl354List').is_visible(),'map list opens')
 ck('No verified' in page.locator('#dl354List').inner_text(),'honest no-evidence message')
 page.locator('#dl354Toggle').click();ck(page.locator('#dl354List').is_hidden(),'map list collapses')
 page.evaluate("""()=>{
 const s=DocklineQA.state(),a=s.agents.find(a=>a.id===1),b=s.agents.find(a=>a.id===2),c=s.agents.find(a=>a.id===3);
 s.jobs.push({id:95401,kind:'liftPark',agentId:1,from:[4,11],to:[9,11],step:0});
 a.work=95401;a.phase='toStart';a.route=[[5,11],[6,11],[7,11]];a.trafficBlocker=2;a.trafficWait=8;b.x=5;b.y=11;
 s.jobs.push({id:95402,kind:'liftPark',from:[21,11],to:[21,11],step:0,agentId:3,activeStage:'packing',activeStation:'21,11'});
 c.work=95402;c.phase='service';
 s.jobs.push({id:95403,kind:'crossPackage',fromDock:'0,11',packStation:'21,11',agentId:null,step:1});
 DocklineV354.update(true);
 }""")
 st=page.evaluate('DocklineV354.state()')
 ck(st['traffic']==1,'confirmed traffic blocker')
 ck(st['stations']==1,'reciprocal original station occupancy')
 ck(st['contended']==1,'station contention diagnosed')
 ck(page.evaluate("DocklineV353.inspect(95403).reasonCode")=='stationBusy','native reason is stationBusy')
 ck(page.locator('#dl354Markers button').count()==2,'two clickable map highlights')
 traffic=page.evaluate("DocklineV354.inspect('traffic:1:2')")
 station=page.evaluate("DocklineV354.inspect('station:21,11')")
 ck(traffic['waitingAgentId']==1 and traffic['blockerId']==2,'real waiting and blocking agent IDs')
 ck(traffic['jobId']==95401,'original held job ID')
 ck(station['occupyingJobIds']==[95402] and station['occupyingAgentIds']==[3],'original station owners')
 ck(station['affectedJobIds']==[95403],'actual queued job linked to station')
 snap=page.evaluate("""()=>{const s=DocklineQA.state();return JSON.stringify({cash:s.cash,earned:s.earned,expenses:s.expenses,boxes:s.boxes.map(b=>[b.id,b.qty,b.status]),jobs:s.jobs.map(j=>[j.id,j.agentId,j.activeStation]),agents:s.agents.map(a=>[a.id,a.x,a.y,a.work,a.phase,a.trafficWait])})}""")
 page.locator('#dl354Markers [data-id="traffic:1:2"]').click()
 ck(page.locator('#dl354Panel').is_visible(),'traffic click opens inspector')
 ck('#95401' in page.locator('#dl354Panel').inner_text(),'traffic inspector shows actual job')
 page.locator('#dl354Panel [data-dl354=focus]').click()
 ck(page.evaluate('DocklineQA.cameraState().scale')>=1.2,'camera uses native focus')
 after=page.evaluate("""()=>{const s=DocklineQA.state();return JSON.stringify({cash:s.cash,earned:s.earned,expenses:s.expenses,boxes:s.boxes.map(b=>[b.id,b.qty,b.status]),jobs:s.jobs.map(j=>[j.id,j.agentId,j.activeStation]),agents:s.agents.map(a=>[a.id,a.x,a.y,a.work,a.phase,a.trafficWait])})}""")
 ck(snap==after,'inspector leaves finance cargo jobs agents untouched')
 page.locator('#dl354Panel [data-id="2"]').click()
 ck(str(page.evaluate('DocklineV349.current().id'))=='2','real blocking agent selected')
 page.locator('#dl354Markers [data-id="station:21,11"]').click()
 ck('95403' in page.locator('#dl354Panel').inner_text(),'affected queued job shown in station popup')
 page.locator('#dl354Panel [data-dl354=job]').click()
 ck(page.locator('#dl353Panel').is_visible(),'linked job opens existing blockage inspector')
 ck('95403' in page.locator('#dl353Panel').inner_text(),'original job remains matched')
 page.locator('#dl354Toggle').click();page.locator('#dl354List .dl354-visibility').click()
 ck(page.evaluate('DocklineV354.state().shown') is False,'visibility toggle disabled')
 ck(page.locator('#dl354Markers button').count()==0,'off hides markers')
 page.locator('#dl354List .dl354-visibility').click()
 ck(page.evaluate('DocklineV354.state().shown') is True,'visibility toggle restored')
 page.locator('#dl354Toggle').click()
 for lang in ('de','pl','az','ru','en'):
  page.evaluate('(v)=>{DocklineI18n.setLanguage(v);DocklineV354.update(true)}',lang)
  ck(page.locator('#dl354Toggle').is_visible(),'locale '+lang+' usable')
  ck(len(page.locator('#dl354Toggle').inner_text())>4,'locale '+lang+' text')
 page.evaluate('DocklineI18n.setLanguage("en")')
 page.evaluate('''()=>{DocklineQA.state().agents.find(a=>a.id===3).work=null;DocklineV354.update(true)}''')
 ck(page.evaluate('DocklineV354.state().stations')==0,'orphaned station claim is not physical occupancy')
 page.evaluate('''()=>{let a=DocklineQA.state().agents.find(a=>a.id===2);a.x=10;a.y=10;DocklineV354.update(true)}''')
 ck(page.evaluate('DocklineV354.state().traffic')==0,'old blocker ID at wrong tile is not physical obstruction')
 page.evaluate('''()=>{let a=DocklineQA.state().agents.find(a=>a.id===2);a.work=null;a.trafficYield={forId:1,stage:'moving'};DocklineV354.update(true)}''')
 ck('yield:2:1' in page.evaluate('DocklineV354.snapshot()'),'idle native giving-way agent can be inspected')
 ck(not errors,'no browser runtime errors desktop')
 mobile=browser.new_page(viewport={'width':390,'height':844});mobile_errors=[]
 mobile.on('pageerror',lambda e:mobile_errors.append(str(e)))
 mobile.set_content(HTML,wait_until='domcontentloaded',timeout=90000)
 mobile.evaluate('''()=>{let s=DocklineQA.state(),a=s.agents.find(x=>x.id===1),b=s.agents.find(x=>x.id===2);s.jobs.push({id:95501,kind:'liftPark',agentId:1,from:[4,11],to:[9,11],step:0});a.work=95501;a.route=[[5,11]];a.trafficWait=8;a.trafficBlocker=2;b.x=5;b.y=11;DocklineV354.update(true)}''')
 ck(mobile.locator('#dl354Toggle').is_visible(),'mobile map control')
 ck(mobile.locator('#dl354Markers button').count()==1,'mobile physical blocker marker')
 mobile.locator('#dl354Markers button').click()
 ck(mobile.locator('#dl354Panel').is_visible(),'mobile inspector opens')
 ck(not mobile_errors,'no mobile JS errors')
 # Direct v3.5.3 company save -> new v3.5.4 clean page
 old=browser.new_page();old.set_content(PARENT,wait_until='domcontentloaded',timeout=90000)
 old.evaluate('DocklineQA.buyForklift()')
 prior=old.evaluate("""()=>{const q=DocklineQA,s=q.state();return {v:q.exportCompany().v,cash:s.cash,earned:s.earned,expenses:s.expenses,boxes:s.boxes.map(b=>[b.id,b.qty,b.status]),jobs:s.jobs.map(j=>[j.id,j.kind,j.agentId]),agents:s.agents.map(a=>[a.id,a.kind,a.work]),site:q.currentSiteId()}}""")
 exported=old.evaluate('JSON.stringify(DocklineQA.exportCompany())')
 fresh=browser.new_page();fresh_errors=[]
 fresh.on('pageerror',lambda e:fresh_errors.append(str(e)))
 fresh.set_content(HTML,wait_until='domcontentloaded',timeout=90000)
 fresh.locator('#saveFile').set_input_files({'name':'company_from_v353.json','mimeType':'application/json','buffer':exported.encode()})
 fresh.wait_for_timeout(300)
 newer=fresh.evaluate("""()=>{const q=DocklineQA,s=q.state();return {v:q.exportCompany().v,cash:s.cash,earned:s.earned,expenses:s.expenses,boxes:s.boxes.map(b=>[b.id,b.qty,b.status]),jobs:s.jobs.map(j=>[j.id,j.kind,j.agentId]),agents:s.agents.map(a=>[a.id,a.kind,a.work]),site:q.currentSiteId()}}""")
 for k in prior:ck(prior[k]==newer[k],'direct v353 import preserves '+k)
 ck(fresh.evaluate('DocklineV354.state().items')==0,'new inspector creates no saved synthetic obstruction')
 ck(not fresh_errors,'no browser errors on direct import')
 mobile.close();page.close();old.close();fresh.close();browser.close()
(R/'CONTENTIONS_RESULTS_v354.json').write_text(json.dumps({'version':'3.5.4','passed':len(checks),'checks':checks,'parent_company':{'before':prior,'after':newer}},indent=2,ensure_ascii=False)+'\n')
print('PASS',len(checks),'native contention, click-through, five languages, mobile, direct v3.5.3 company import')