#!/usr/bin/env python3
"""Native picking/packing station collision coverage and manual-custody preservation."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import ast,json
R=Path(__file__).resolve().parent
SHIM=next(ast.literal_eval(n.value) for n in ast.parse((R/'test_receiving_legacy_v329.py').read_text()).body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='SHIM' for t in n.targets))
checks=[];evidence={}
def check(ok,msg):
 if not ok:raise AssertionError(msg+' '+str(evidence)[-3000:])
 checks.append(msg)
CASES='''(kind)=>{
 const Q=DocklineQA,S=Q.state(),w=S.world;
 const lot={id:2,name:'Second',type:'warehouse',constructed:true,x:19,y:19,w:3,h:3,area:900,capacity:1000,stock:{},facility:{yard:0,office:0,storage:0,automation:0,floors:1}};
 w.sites.push(lot);Q.registerNewSite(lot);
 const L=kind==='pick'?S:Q.siteState(2),pick='18,11',pack='21,11',station=kind==='pick'?pick:pack;
 const base=kind==='pick'?{kind:'retrieve',flow:4,step:2,orderId:970001,location:{rack:'7,5',level:1,column:2},pickStation:pick,packStation:pack,activeStage:'picking'}:{kind:'crossPackage',fromDock:'0,11',step:1,packStation:pack,activeStage:'packing'};
 for(let i=0;i<2;i++){
  const id=981010+i,jobId=991010+i,agentId=992010+i;
  L.boxes.push({id,sku:'HOM',qty:1,gross:8,status:kind==='pick'?'atPick':'atPack',orderId:970001+i,location:{rack:'7,5',level:1,column:2}});
  const job={...base,id:jobId,boxId:id,orderId:970001+i,agentId,activeStation:station,activeRole:kind==='pick'?'picker':'packer'};
  L.jobs.push(job);
  L.agents.push({id:agentId,kind:kind==='pick'?'picker':'packer',x:kind==='pick'?18:21,y:11,stationKey:station,work:jobId,phase:kind==='manual'&&i===1?'manualPacking257':'service',route:[],service:2,wait:1,human:{shift:'flex',breakRemaining:0}});
 }
 if(kind==='manual'){
  const second=L.jobs[L.jobs.length-1],secondBox=L.boxes[L.boxes.length-1];
  second.manualPack257={boxId:secondBox.id,step:second.step,sku:secondBox.sku,barcode:'DL-'+secondBox.id+'-'+secondBox.sku,scanned:true,verified:true,sealed:false,inspected:false,attempts:0};
 }
 return {site:Q.currentSiteId(),jobs:L.jobs.slice(-2).map(j=>({id:j.id,leg:(kind==='pick'?Q.jobLegs(j)[j.step]?.stationKey:Q.withSite(2,()=>Q.jobLegs(j)[j.step]?.stationKey))||null,manual:!!j.manualPack257})),boxes:L.boxes.map(b=>b.id),finance:[S.cash,S.earned,S.expenses]};
}'''
STATE='''kind=>{const Q=DocklineQA,S=Q.state(),L=Q.siteState(kind==='pick'?1:2);return {jobs:L.jobs.filter(j=>j.id>=991010).map(j=>({id:j.id,worker:j.agentId,station:j.activeStation,stage:j.activeStage,manual:!!j.manualPack257,scan:j.manualPack257?.scanned||false})),agents:L.agents.filter(a=>a.id>=992010).map(a=>({id:a.id,work:a.work,phase:a.phase})),boxes:L.boxes.map(b=>b.id),finance:[S.cash,S.earned,S.expenses],site:Q.currentSiteId()}}'''
with sync_playwright() as pw:
 browser=pw.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for kind in ['pick','pack','manual']:
  p=browser.new_page();p.evaluate(SHIM,{});p.set_content((R/'Dockline_v3.5.4_Playable.html').read_text(),wait_until='domcontentloaded',timeout=90000)
  initial=p.evaluate(CASES,kind);a=p.evaluate(STATE,kind)
  evidence[kind]={'initial':initial,'before':a}
  check(initial['site']==1,kind+' setup leaves active company warehouse selected')
  check(all(j['leg']==('18,11' if kind=='pick' else '21,11') for j in initial['jobs']),kind+' claims point to actual native station leg')
  check(len([j for j in a['jobs'] if j['worker'] is not None])==2,kind+' authentic worker/job references exist')
  repair=p.evaluate('kind=>kind==="pick"?DocklineQA.reconcileWorkerJobs():DocklineQA.withSite(2,()=>DocklineQA.reconcileWorkerJobs())',kind);z=p.evaluate(STATE,kind)
  evidence[kind]['repair']=repair;evidence[kind]['after']=z
  check(repair['released']==1 and repair['unreserved']==1 and repair['orphaned']==0,kind+' one collision released without deleting jobs')
  check(sum(j['worker'] is not None for j in z['jobs'])==1,kind+' at most one station claimant remains')
  check(z['boxes']==a['boxes'] and z['finance']==a['finance'],kind+' original cartons and finances unchanged')
  check(z['site']==1,kind+' cross-site recovery returns to original selected site')
  if kind=='manual':
   check(z['jobs'][1]['manual'] and z['jobs'][1]['scan'],kind+' legitimate manually scanned progress retained')
   check(z['jobs'][1]['worker']==992011 and z['jobs'][0]['worker'] is None,kind+' active manual station claim preferred to automated claim')
  else:
   check(z['jobs'][0]['worker']==992010 and z['jobs'][1]['worker'] is None,kind+' deterministic original first claim retained')
  p.evaluate('kind=>kind==="pick"?DocklineQA.assignTasks():DocklineQA.withSite(2,()=>DocklineQA.assignTasks())',kind);q=p.evaluate(STATE,kind)
  check(sum(j['worker'] is not None for j in q['jobs'])==1,kind+' next native dispatch still respects station exclusivity')
  check(q['boxes']==a['boxes'] and q['finance']==a['finance'],kind+' dispatch cannot duplicate original cartons or settlement')
  p.close()
 browser.close()
report={'status':'passed','count':len(checks),'checks':checks,'evidence':evidence}
(R/'STATION_SCOPE_RESULTS_v354.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
print('PASS',len(checks),'picking/packing/manual-custody checks')
