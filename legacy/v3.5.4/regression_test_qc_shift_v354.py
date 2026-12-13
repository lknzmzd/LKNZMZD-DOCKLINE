#!/usr/bin/env python3
"""QC holds, explicit manual handback, overlapping shifts, midnight company replay."""
from pathlib import Path
import ast,json
from playwright.sync_api import sync_playwright
R=Path(__file__).resolve().parent
SHIM=next(ast.literal_eval(n.value) for n in ast.parse((R/'test_receiving_legacy_v329.py').read_text()).body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='SHIM' for t in n.targets))
CASES=next(ast.literal_eval(n.value) for n in ast.parse((R/'test_station_scope_v344.py').read_text()).body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='CASES' for t in n.targets))
checks=[];evidence={};errors=[]
def check(ok,msg):
 if not ok:raise AssertionError(msg+' '+str(evidence)[-3500:])
 checks.append(msg)
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage']); ctx=b.new_context()
 def boot(store=None):
  p=ctx.new_page();p.on('pageerror',lambda e:errors.append(str(e)));p.evaluate(SHIM,store or {});p.set_content((R/'Dockline_v3.5.4_Playable.html').read_text(),wait_until='domcontentloaded',timeout=90000);return p
 p=boot();fixture=p.evaluate(CASES,'manual')
 initial=p.evaluate('''()=>DocklineQA.withSite(2,()=>{const Q=DocklineQA,S=Q.state();Q.reconcileWorkerJobs();const j=S.jobs.find(j=>j.manualPack257);return {id:j.id,owner:j.agentId,box:j.boxId,step:j.step,site:Q.currentSiteId(),manual:j.manualPack257};})''');evidence['initial']=initial
 check(initial['id']==991011 and initial['manual']['scanned'],'original manually scanned job retains its station after conflict repair')
 before=p.evaluate('''()=>{const Q=DocklineQA,S=Q.state();return {boxIDs:Q.siteState(2).boxes.map(b=>b.id),jobs:Q.siteState(2).jobs.map(j=>({id:j.id,step:j.step})),finance:[S.cash,S.earned,S.expenses]}}''')
 p.evaluate('''()=>DocklineQA.withSite(2,()=>{const S=DocklineQA.state(),j=S.jobs.find(j=>j.manualPack257),b=S.boxes.find(b=>b.id===j.boxId),a=S.agents.find(a=>a.id===j.agentId);b.qualityHold259={status:'held',jobId:j.id,step:j.step,boxId:b.id};a.human.shift='night';a.human.breakRemaining=900;})''')
 blocked=p.evaluate('''()=>DocklineQA.withSite(2,()=>{const Q=DocklineQA,S=Q.state(),j=S.jobs.find(j=>j.manualPack257),a=S.agents.find(a=>a.id===j.agentId);return {available:Q.staffAvailable(a),handback:DocklinePackingNative257.release(),complete:DocklinePackingNative257.action('complete')};})''');evidence['holdBlocked']=blocked
 check(blocked['available'] is False,'off-shift worker on break is unavailable to new native dispatch')
 check(blocked['handback']=={'ok':False,'reason':'damaged-cargo'},'manual handback blocked by original carton QC hold')
 check(blocked['complete']['ok'] is False,'manual completion blocked by original quality hold')
 held=p.evaluate('''()=>DocklineQA.withSite(2,()=>{const S=DocklineQA.state(),j=S.jobs.find(j=>j.id===991011);return {step:j.step,manual:!!j.manualPack257,agent:j.agentId,box:S.boxes.find(b=>b.id===j.boxId)?.status};})''')
 check(held['manual'] and held['agent']==992011 and held['step']==1,'QC hold leaves original manual station claim and job step intact')
 # Explicitly clear controlled test hold without altering original native QC implementation.
 released=p.evaluate('''()=>DocklineQA.withSite(2,()=>{const S=DocklineQA.state(),j=S.jobs.find(j=>j.id===991011),b=S.boxes.find(b=>b.id===j.boxId);delete b.qualityHold259;return DocklinePackingNative257.release();})''');evidence['released']=released
 check(released['ok'] and released['handback']=='native','clear QC test hold permits explicit native manual handback')
 queued=p.evaluate('''()=>DocklineQA.withSite(2,()=>{const S=DocklineQA.state(),j=S.jobs.find(j=>j.id===991011),a=S.agents.find(a=>a.id===992011);return {step:j.step,agent:j.agentId,station:j.activeStation,auto:j.packing257AutoRequested,worker:a.work,phase:a.phase};})''')
 check(queued['step']==1 and queued['agent'] is None and queued['station'] is None,'handback requeues same original packing stage without station occupancy')
 check(queued['auto'] is True and queued['worker'] is None and queued['phase']=='idle','native worker released and auto handback marker retained')
 # Other staff may be available; should never force assigned QC or duplicate cartons.
 p.evaluate('()=>DocklineQA.withSite(2,()=>DocklineQA.assignTasks())')
 current=p.evaluate('''()=>{const Q=DocklineQA,S=Q.state(),L=Q.siteState(2);return {boxIDs:L.boxes.map(b=>b.id),steps:L.jobs.filter(j=>j.id>=991010).map(j=>({id:j.id,step:j.step,agent:j.agentId})),finance:[S.cash,S.earned,S.expenses],site:Q.currentSiteId(),v:Q.exportCompany().v}}''');evidence['redispatch']=current
 check(current['boxIDs']==before['boxIDs'],'no original cargo duplicated or lost during QC release and native redispatch')
 check(current['finance']==before['finance'],'QC hold and manual handback did not post finances')
 check(current['site']==1 and current['v']==5,'remote QC handback preserved original site and v:5 format')
 p.evaluate('''()=>{const Q=DocklineQA,S=Q.state();S.time=7199.9;Q.advanceCompany(.11);Q.persist()}''')
 mid=p.evaluate('''()=>{const Q=DocklineQA,S=Q.state(),L=Q.siteState(2);return {site:Q.currentSiteId(),v:Q.exportCompany().v,day:S.day,boxes:L.boxes.map(b=>({id:b.id,status:b.status})),jobs:L.jobs.filter(j=>j.id>=991010).map(j=>({id:j.id,step:j.step,agent:j.agentId})),finance:[S.cash,S.earned,S.expenses]}}''');evidence['midnight']=mid
 check(mid['v']==5 and mid['site']==1,'midnight preserves active company site and v:5 schema')
 check({b['id'] for b in mid['boxes']}==set(before['boxIDs']),'midnight leaves original carton IDs unchanged')
 p.evaluate('DocklineQA.persist()');store=p.evaluate('({...window.__dockTestStore})');p.close();p=boot(store)
 restored=p.evaluate('''()=>{const Q=DocklineQA,S=Q.state(),L=Q.siteState(2);return {site:Q.currentSiteId(),v:Q.exportCompany().v,day:S.day,boxes:L.boxes.map(b=>({id:b.id,status:b.status})),jobs:L.jobs.filter(j=>j.id>=991010).map(j=>({id:j.id,step:j.step,agent:j.agentId})),finance:[S.cash,S.earned,S.expenses]}}''')
 check(restored==mid,'fresh-page midnight import preserves jobs, cartons and financial values exactly')
 check(not errors,'no browser runtime exceptions')
 p.close();b.close()
report={'status':'passed','count':len(checks),'checks':checks,'evidence':evidence,'errors':errors}
(R/'QC_SHIFT_RESULTS_v354.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
print('PASS',len(checks),'QC, two-shift and midnight assertions')
