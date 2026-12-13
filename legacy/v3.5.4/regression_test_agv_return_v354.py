#!/usr/bin/env python3
"""Connected AGV lane, original carton picking, blocked return-route custody test."""
from pathlib import Path
import ast,hashlib,json
from playwright.sync_api import sync_playwright
R=Path(__file__).resolve().parent
SHIM=next(ast.literal_eval(n.value) for n in ast.parse((R/'test_receiving_legacy_v329.py').read_text()).body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='SHIM' for t in n.targets))
checks=[];evidence={};errors=[]
def check(x,label):
 if not x:raise AssertionError(label+' '+json.dumps(evidence,default=str)[-3200:])
 checks.append(label)
SETUP='''()=>{const Q=DocklineQA,S=Q.state();for(let x=7;x<=17;x++)S.grid[11][x]='road';for(let y=6;y<=10;y++)S.grid[y][7]='road';
 const b={id:991300,sku:'HOM',qty:3,status:'lowered',location:{rack:'7,5',level:1,column:2},orderId:991302};S.boxes.push(b);
 const j={id:991301,kind:'retrieve',flow:4,step:1,boxId:b.id,orderId:991302,pickStation:'18,11',packStation:'21,11',agentId:991304,activeRole:'agv',activeStage:'picking'};S.jobs.push(j);
 const actual={id:991304,kind:'agv',x:18,y:11,battery:100,work:j.id,phase:'service',route:[],human:{shift:'flex'}};S.agents.push(actual,{...actual,id:991305});
 return {roles:Q.jobLegs(j)[j.step].roles,site:Q.currentSiteId(),finance:[S.cash,S.earned,S.expenses]};}'''
SNAP='''()=>{const Q=DocklineQA,S=Q.state(),j=S.jobs.find(j=>j.id===991301),b=S.boxes.find(b=>b.id===991300),real=S.agents.find(a=>a.id===991304),ghost=S.agents.find(a=>a.id===991305);return {step:j.step,owner:j.agentId,waiting:j.waitingCarrierId,waitingBox:j.waitingCartonId,carton:{id:b.id,status:b.status,qty:b.qty},real:{work:real.work,phase:real.phase,route:real.route?.length},ghost:{work:ghost.work,phase:ghost.phase},finance:[S.cash,S.earned,S.expenses],v:Q.exportCompany().v}}'''
with sync_playwright() as pw:
 br=pw.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for version in ('3.4.5','3.5.3'):
  p=br.new_page();p.on('pageerror',lambda e:errors.append(str(e)));p.evaluate(SHIM,{});p.set_content((R/f'Dockline_v{version}_Playable.html').read_text(),wait_until='domcontentloaded',timeout=90000)
  setup=p.evaluate(SETUP);before=p.evaluate(SNAP)
  check('agv' in setup['roles'] and setup['site']==1,version+' physically connected pickup lane supports AGV transport')
  check(before['owner']==991304 and before['v']==5,version+' original AGV is job owner on v:5')
  p.evaluate('''()=>{const Q=DocklineQA,S=Q.state();Q.finishLeg(S.agents.find(a=>a.id===991305))}''');after=p.evaluate(SNAP)
  evidence[version]={'before':before,'after':after,'setup':setup}
  check(after['finance']==before['finance'],version+' ghost request cannot trigger finances')
  if version=='3.4.5':
   check(after['waiting']==991305 and after['step']==2,version+' reproduces ghost AGV hijacking waitingCarrierId')
  else:
   check(after['waiting'] is None and after['step']==1 and after['owner']==991304,version+' ghost AGV cannot steal original carton')
   check(after['ghost']['work'] is None and after['carton']==before['carton'],version+' ghost released without moving original cargo')
   p.evaluate('''()=>{const Q=DocklineQA,S=Q.state();Q.finishLeg(S.agents.find(a=>a.id===991304))}''');held=p.evaluate(SNAP)
   evidence['legitimate_agv_park']=held
   check(held['waiting']==991304 and held['real']['phase']=='waitingPick',version+' AGV remains under native waitingPick reservation')
   check(held['carton']['status']=='atPick' and held['waitingBox']==991300,version+' original carton delivered to picker exactly once')
   # Remove the AGV-only ramp access to rack: worker return still may be physically possible.
   result=p.evaluate('''()=>{const Q=DocklineQA,S=Q.state(),j=S.jobs.find(j=>j.id===991301);S.grid[6][7]='floor';const picker={id:991306,kind:'picker',x:18,y:11,stationKey:'18,11',work:j.id,phase:'service',route:[],human:{shift:'flex'}};S.agents.push(picker);j.agentId=picker.id;j.activeRole='picker';j.activeStage='picking';j.activeStation='18,11';Q.finishLeg(picker);const b=S.boxes.find(b=>b.id===991300),ret=S.jobs.filter(x=>x.kind==='return'&&x.boxId===b.id),orig=S.agents.find(a=>a.id===991304);return {original:{id:b.id,qty:b.qty,status:b.status},packages:S.boxes.filter(b=>b.isPickPackage&&b.sourceBoxId===991300).map(b=>b.id),returnJobs:ret.map(x=>({id:x.id,agent:x.agentId,roles:Q.jobLegs(x)[x.step]?.roles||[]})),carrier:{work:orig.work,phase:orig.phase},finance:[S.cash,S.earned,S.expenses],v:Q.exportCompany().v}}''')
   evidence['blocked_route']=result
   check(result['original']=={'id':991300,'qty':2,'status':'returning'},'blocked AGV-only route preserves original partially picked carton')
   check(len(result['packages'])==1 and len(result['returnJobs'])==1,'blocked route creates exactly one original package and return task')
   check(result['returnJobs'][0]['agent'] is None,'inaccessible AGV cannot falsely claim original return job')
   check(result['carrier']['work'] is None,'original AGV safely releases only after picking is completed')
   check(result['finance']==before['finance'] and result['v']==5,'blocked return keeps v:5 and same financial balances')
   p.evaluate('''()=>{const Q=DocklineQA,S=Q.state();S.grid[6][7]='road';Q.assignTasks();Q.persist()}''')
   restored=p.evaluate('''()=>{const Q=DocklineQA,S=Q.state(),b=S.boxes.find(b=>b.id===991300),ret=S.jobs.filter(j=>j.kind==='return'&&j.boxId===b.id);return {qty:b.qty,stage:b.status,ret:ret.length,packages:S.boxes.filter(b=>b.isPickPackage&&b.sourceBoxId===991300).length,money:[S.cash,S.earned,S.expenses],v:Q.exportCompany().v}}''')
   evidence['unblocked']=restored
   check(restored['qty']==2 and restored['packages']==1 and restored['ret']==1,'route restoration resumes original return task without duplicating cartons')
   check(restored['money']==before['finance'],'route repair creates no new payment')
  p.close()
 check(not errors,'no JavaScript page exceptions in AGV pickup and route-blockage scenario')
 br.close()
report={'status':'passed','count':len(checks),'checks':checks,'evidence':evidence,'errors':errors}
(R/'AGV_RETURN_RESULTS_v354.json').write_text(json.dumps(report,indent=2)+'\n')
print('PASS',len(checks),'AGV original-carrier/blocked-return assertions')
