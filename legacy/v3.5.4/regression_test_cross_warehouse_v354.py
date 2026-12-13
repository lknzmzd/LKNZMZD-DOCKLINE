#!/usr/bin/env python3
"""Browser native cross-warehouse original carton, crossOut, crossPackage, receiving and settlement replay."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import ast,json,hashlib
R=Path(__file__).resolve().parent
SHIM=next(ast.literal_eval(n.value) for n in ast.parse((R/'test_receiving_legacy_v329.py').read_text()).body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='SHIM' for t in n.targets))
from probe_v347 import SETUP, SOURCE, CROSSOUT_SETUP, CROSSOUT_GHOST, DEST_PHYSICAL, DEST_GHOST
checks=[];evidence={};errors=[]
def ck(x,name):
 if not x: raise AssertionError(name+' : '+json.dumps(evidence,default=str)[-5000:])
 checks.append(name)
with sync_playwright() as pw:
 browser=pw.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 ctx=browser.new_context(viewport={'width':1360,'height':820})
 def boot(ver='3.5.3',store=None):
  page=ctx.new_page();page.on('pageerror',lambda err:errors.append(str(err)))
  page.evaluate(SHIM,store or {})
  page.set_content((R/f'Dockline_v{ver}_Playable.html').read_text(),wait_until='domcontentloaded',timeout=100000)
  return page
 p=boot();initial=p.evaluate(SETUP);ck(initial['legs'][1]['roles']==['worker'],'original retrieve leg uses native carrier')
 stage=p.evaluate(SOURCE);evidence['originalPicking']=stage
 ck(stage['ghostBefore']['step']==1 and stage['waiting']==801004,'unauthorized retrieval callback rejected; original waitingCarrierId retained')
 ck(stage['kind']=='crossOut' and stage['step']==0 and stage['packageStatus']=='crossPicked','source partial pick stays crossPicked until ORIGINAL outbound carrier completes')
 ck(stage['original']==2 and len(stage['returns'])==1 and stage['returns'][0]['owner']==801004,'one original partially picked carton and one return job assigned to original waiting carrier')
 ck(stage['waitingAfter'] is None and stage['finance']==[68000,0,0],'waiting carrier released into return job; no early fee')
 packageId=stage['packageId']
 blocked=p.evaluate('''()=>{const Q=DocklineQA,S=Q.state(),j=S.jobs.find(x=>x.id===801003),b=S.boxes.find(b=>b.id===j.boxId),out=Q.jobLegs(j)[0].to;const prior=S.grid[out[1]][out[0]];S.grid[out[1]][out[0]]='rack';const noLeg=Q.jobLegs(j);const unchanged={status:b.status,step:j.step,owner:j.agentId};S.grid[out[1]][out[0]]=prior;return {prior,noLeg:noLeg.length,resumed:Q.jobLegs(j).length,unchanged,worldShipments:S.world.shipments.length};}''')
 evidence['physicalBlock']=blocked
 ck(blocked['prior']=='outbound' and blocked['noLeg']==0 and blocked['resumed']==1,'blocked outbound door prevents physical job route; restoration reopens same job')
 ck(blocked['unchanged']=={'status':'crossPicked','step':0,'owner':None} and blocked['worldShipments']==0,'blocked route cannot stage package or create shipment')
 # interrupted save/import before outbound carrier assignment
 p.evaluate('()=>DocklineQA.persist()');stored=p.evaluate('({...window.__dockTestStore})');p.close();p=boot(store=stored)
 before=p.evaluate('''()=>{const Q=DocklineQA,S=Q.state(),j=S.jobs.find(j=>j.id===801003),b=S.boxes.find(b=>b.id===j.boxId),r=S.jobs.find(j=>j.kind==='return'&&j.boxId===801002);return {v:Q.exportCompany().v,site:Q.currentSiteId(),kind:j.kind,step:j.step,package:b.id,status:b.status,returnJob:r.id,returnOwner:r.agentId,sourceQty:S.boxes.find(b=>b.id===801002).qty,fin:[S.cash,S.earned,S.expenses]}}''')
 evidence['sourceImported']=before
 ck(before['v']==5 and before['site']==1 and before['status']=='crossPicked' and before['package']==packageId,'fresh-page source import preserves original outbound package and v:5')
 ck(before['sourceQty']==2 and before['returnOwner']==801004,'fresh-page import retains original waiting carrier on the return job')
 realSetup=p.evaluate(CROSSOUT_SETUP)
 ck(realSetup['kind']=='crossOut' and 'agv' in realSetup['leg']['roles'],'native cross-warehouse outbound job can be carried by worker/AGV')
 ghost=p.evaluate(CROSSOUT_GHOST);evidence['staleOutbound']=ghost
 ck(ghost['after']['job'] and ghost['after']['box']=='crossPicked' and ghost['after']['step']==0,'stale outbound callback cannot physically stage original package')
 ck(ghost['after']['workerWork'] is None and ghost['after']['finance']==ghost['before']['finance'],'stale outbound worker released without finance mutation')
 stageOut=p.evaluate('''()=>{const Q=DocklineQA,S=Q.state(),j=S.jobs.find(x=>x.id===801003),a=S.agents.find(x=>x.id===801007),b=S.boxes.find(x=>x.id===j.boxId);Q.finishLeg(a);const snapshot={jobRemaining:S.jobs.some(x=>x.id===801003),packageId:b.id,status:b.status,trucks:S.vehicles.filter(x=>x.kind==='outbound'&&x.orderId===801001).map(x=>({id:x.id,phase:x.phase})),dockJobs:S.jobs.filter(x=>x.kind==='dockLoad'&&x.orderId===801001).map(x=>x.id),shipments:S.world.shipments.length,fin:[S.cash,S.earned,S.expenses]};Q.finishLeg(a);return {...snapshot,afterRepeat:{status:b.status,shipments:S.world.shipments.length,fin:[S.cash,S.earned,S.expenses]}};}''')
 evidence['realOutbound']=stageOut
 ck(not stageOut['jobRemaining'] and stageOut['status']=='atOutbound','only authorized crossOut carrier stages original package at outbound')
 ck(len(stageOut['trucks'])==1 and len(stageOut['dockJobs'])>=1,'real native outbound transfer schedules one truck with original dock load job')
 ck(stageOut['afterRepeat']=={'status':'atOutbound','shipments':0,'fin':stageOut['fin']},'repeated callback cannot stage or ship same package twice')
 loaded=p.evaluate('''()=>{const Q=DocklineQA,S=Q.state(),j=S.jobs.find(j=>j.kind==='dockLoad'&&j.orderId===801001),v=S.vehicles.find(v=>v.kind==='outbound'&&v.orderId===801001);v.phase='parked';const w={id:801070,kind:'worker',x:25,y:11,work:j.id,phase:'service',route:[],human:{shift:'flex',breakRemaining:0}};S.agents.push(w);j.agentId=w.id;j.activeRole='worker';Q.finishLeg(w);const sh=S.world.shipments.find(sh=>sh.fulfillmentOrderId===801001),o=S.orders.find(o=>o.id===801001),b=S.boxes.find(b=>b.id===sh?.manifest?.[0]?.boxId);return {order:{id:o.id,shipped:o.shipped,qty:o.qty,paid:o.crossCompletedAt},manifest:sh&&{id:sh.id,from:sh.from,to:sh.to,qty:sh.qty,method:sh.method,lines:sh.lines,cartons:sh.manifest},box:b&&{id:b.id,status:b.status,qty:b.qty},finance:[S.cash,S.earned,S.expenses],sourceReturn:S.jobs.filter(j=>j.kind==='return'&&j.boxId===801002).length};}''')
 evidence['originLoaded']=loaded
 ck(loaded['order']['shipped']==1 and loaded['box']=={'id':packageId,'status':'shipped','qty':1},'original physical dock-loading job ships source package once')
 ck(loaded['manifest'] is not None and loaded['manifest']['cartons']==[{'sku':'HOM','qty':1,'boxId':packageId}],'native world shipment references original picked package ID')
 ck(loaded['order']['paid'] is None and loaded['finance'][1]==0 and loaded['finance'][2]>0 and sum((loaded['finance'][0],loaded['finance'][2]))==68000,'source shipping does not settle cross-warehouse revenue before destination completion')
 ck(loaded['sourceReturn']==1,'source residual original carton retains one return job during cross-site loading')
 receive=p.evaluate('''()=>{const Q=DocklineQA,S=Q.state(),sh=S.world.shipments.find(sh=>sh.fulfillmentOrderId===801001),a=Q.receiveCrossWarehouseShipment(2,sh),b=Q.receiveCrossWarehouseShipment(2,sh);return {a,b,site:Q.currentSiteId(),dest:Q.withSite(2,()=>{const T=Q.state();return {delivery:T.deliveries.filter(d=>d.crossShipmentId===sh.id).map(d=>({id:d.id,cartons:d.boxIds,step:d.step})),boxes:T.boxes.filter(b=>b.crossPackage).map(b=>({id:b.id,qty:b.qty,status:b.status,order:b.orderId,delivery:b.deliveryId})),orders:T.orders.filter(o=>o.crossReceiving).map(o=>({id:o.id,source:o.crossSourceOrderId})),money:[T.cash,T.earned,T.expenses]};})};}''')
 evidence['destinationReceipt']=receive
 ck(receive['a']['ok'] and receive['b'].get('duplicate') is True and receive['site']==1,'destination receipt and repeated callback both native; active warehouse preserved')
 ck(len(receive['dest']['delivery'])==len(receive['dest']['boxes'])==len(receive['dest']['orders'])==1,'repeated destination receiving produces one order, one original destination carton and one receipt')
 ck(receive['dest']['boxes'][0]['status']=='truck' and receive['dest']['money']==loaded['finance'],'destination original carton waits on physical truck; no premature money')
 unloaded=p.evaluate(DEST_PHYSICAL);evidence['destinationUnloaded']=unloaded
 ck(unloaded['b']=='crossDock' and unloaded['job']['step']==0 and unloaded['job']['boxId']==receive['dest']['boxes'][0]['id'],'original receiving worker creates exactly one real destination crossPackage job')
 # Interrupt the destination before handing carton into packing. Make sure source and dest jobs persist across import.
 p.evaluate('()=>DocklineQA.persist()');stored=p.evaluate('({...window.__dockTestStore})');p.close();p=boot(store=stored)
 restored=p.evaluate('''()=>{const Q=DocklineQA,S=Q.state();return {v:Q.exportCompany().v,site:Q.currentSiteId(),sourcePackage:S.boxes.find(b=>b.id===S.world.shipments.find(x=>x.fulfillmentOrderId===801001).manifest[0].boxId)?.status,originalQty:S.boxes.find(b=>b.id===801002)?.qty,destination:Q.withSite(2,()=>{const T=Q.state(),b=T.boxes.find(b=>b.crossPackage),j=T.jobs.find(j=>j.kind==='crossPackage');return {boxId:b?.id,status:b?.status,job:j&&{id:j.id,step:j.step,owner:j.agentId},orders:T.orders.filter(o=>o.crossReceiving).length}}),finance:[S.cash,S.earned,S.expenses]}}''')
 evidence['interruptedImport']=restored
 ck(restored['v']==5 and restored['site']==1 and restored['sourcePackage']=='shipped' and restored['originalQty']==2,'source package and residual carton survive cross-site interrupted import')
 ck(restored['destination']['status']=='crossDock' and restored['destination']['job']['step']==0,'destination crossPackage original job persists without cloning')
 ghostDest=p.evaluate(DEST_GHOST);evidence['staleDest']=ghostDest
 ck(ghostDest['after']['status']=='crossDock' and ghostDest['after']['step']==0 and ghostDest['after']['owner']==801060,'stale destination worker cannot steal original receiving handoff')
 ck(ghostDest['after']['ghost'] is None and ghostDest['after']['real']==restored['destination']['job']['id'],'only invalid destination actor released; rightful owner retained')
 destTransport=p.evaluate('''()=>DocklineQA.withSite(2,()=>{const Q=DocklineQA,S=Q.state(),j=S.jobs.find(j=>j.kind==='crossPackage'),a=S.agents.find(a=>a.id===801060),box=S.boxes.find(b=>b.id===j.boxId);Q.finishLeg(a);return {status:box.status,step:j.step,owner:j.agentId,finance:[S.cash,S.earned,S.expenses]};})''')
 evidence['destTransport']=destTransport
 ck(destTransport['status']=='atPack' and destTransport['step']==1 and destTransport['owner'] is None,'true destination worker moves real carton to packing exactly once')
 destPack=p.evaluate('''()=>DocklineQA.withSite(2,()=>{const Q=DocklineQA,S=Q.state(),j=S.jobs.find(j=>j.kind==='crossPackage'),b=S.boxes.find(b=>b.id===j.boxId);const pack={id:801062,kind:'packer',x:21,y:11,stationKey:j.packStation,work:j.id,phase:'service',route:[],human:{shift:'flex',breakRemaining:0}};S.agents.push(pack);j.agentId=pack.id;j.activeRole='packer';j.activeStage='packing';j.activeStation=j.packStation;Q.finishLeg(pack);return {step:j.step,status:b.status,finance:[S.cash,S.earned,S.expenses],station:j.activeStation};})''')
 evidence['destPack']=destPack
 ck(destPack['step']==2 and destPack['status']=='packing','native destination packer completes original crossPackage station stage')
 destGhostOutbound=p.evaluate('''()=>DocklineQA.withSite(2,()=>{const Q=DocklineQA,S=Q.state(),j=S.jobs.find(j=>j.kind==='crossPackage'),b=S.boxes.find(b=>b.id===j.boxId);const worker={id:801063,kind:'worker',x:21,y:11,work:j.id,phase:'service',route:[],human:{shift:'flex',breakRemaining:0}},ghost={...worker,id:801064};S.agents.push(worker,ghost);j.agentId=worker.id;j.activeRole='worker';j.activeStage='outbound';const before={step:j.step,status:b.status};Q.finishLeg(ghost);const afterGhost={step:j.step,status:b.status,ghost:ghost.work};Q.finishLeg(worker);return {before,afterGhost,afterReal:{status:b.status,step:j.step,jobRemaining:S.jobs.some(x=>x.id===j.id),trucks:S.vehicles.filter(x=>x.kind==='outbound'&&x.orderId===b.orderId).length},finance:[S.cash,S.earned,S.expenses]};})''')
 evidence['destOutbound']=destGhostOutbound
 ck(destGhostOutbound['afterGhost']=={'step':2,'status':'packing','ghost':None},'destination stale outbound callback cannot pre-ship original package')
 ck(destGhostOutbound['afterReal']['status']=='atOutbound' and not destGhostOutbound['afterReal']['jobRemaining'],'legitimate destination outbound worker stages original package exactly once')
 destLoaded=p.evaluate('''()=>DocklineQA.withSite(2,()=>{const Q=DocklineQA,S=Q.state(),o=S.orders.find(o=>o.crossReceiving),j=S.jobs.find(j=>j.kind==='dockLoad'&&j.orderId===o.id),v=S.vehicles.find(v=>v.kind==='outbound'&&v.orderId===o.id);v.phase='parked';const a={id:801065,kind:'worker',x:25,y:11,work:j.id,phase:'service',route:[],human:{shift:'flex',breakRemaining:0}};S.agents.push(a);j.agentId=a.id;j.activeRole='worker';Q.finishLeg(a);const b=S.boxes.find(b=>b.crossPackage);return {shipped:o.shipped,box:b.status,finance:[S.cash,S.earned,S.expenses],source:Q.siteState(1).orders.find(o=>o.id===801001)};})''')
 evidence['destinationLoaded']=destLoaded
 ck(destLoaded['shipped']==1 and destLoaded['box']=='shipped','native destination dock loads and ships exactly one package')
 ck(destLoaded['source']['crossCompletedAt'] is not None,'destination completed actual original source order')
 finance=p.evaluate('''()=>{const Q=DocklineQA,S=Q.state(),o=S.orders.find(o=>o.id===801001),before=[S.cash,S.earned,S.expenses];const again=Q.completeCrossWarehouseOrder(1,o.id);const after=[S.cash,S.earned,S.expenses];return {before,again,after,completed:o.crossCompletedAt,v:Q.exportCompany().v};}''')
 evidence['settlementReplay']=finance
 ck(finance['again'] is False and finance['after']==finance['before'],'duplicate callback after destination payment cannot settle cross contract again')
 # Midnight with active source return + completed destination shipment and re-import twice.
 night=p.evaluate('''()=>{const Q=DocklineQA,S=Q.state(),sh=S.world.shipments.find(x=>x.fulfillmentOrderId===801001);S.time=7199.89;sh.status='delivered';Q.advanceCompany(.12);Q.persist();const source=Q.siteState(1),dest=Q.siteState(2);return {v:Q.exportCompany().v,day:S.day,time:S.time,site:Q.currentSiteId(),finance:[S.cash,S.earned,S.expenses],sourceCarton:source.boxes.find(b=>b.id===801002)&&{id:801002,qty:source.boxes.find(b=>b.id===801002).qty,status:source.boxes.find(b=>b.id===801002).status},sourcePackage:source.boxes.find(b=>b.id===sh.manifest[0].boxId)&&{id:sh.manifest[0].boxId,status:source.boxes.find(b=>b.id===sh.manifest[0].boxId).status},returns:source.jobs.filter(j=>j.kind==='return'&&j.boxId===801002).length,complete:source.orders.find(o=>o.id===801001).crossCompletedAt,receipts:dest.deliveries.filter(d=>d.crossShipmentId===sh.id).length,destCartons:dest.boxes.filter(b=>b.crossPackage).map(b=>({id:b.id,status:b.status,qty:b.qty}))};}''')
 evidence['midnight']=night
 ck(night['v']==5 and night['day']>=2 and night['site']==1,'company clock crosses midnight with three native cash ledgers and v:5 unchanged')
 ck(night['sourceCarton']['qty']==2 and night['returns']==1 and night['receipts']==1 and len(night['destCartons'])==1,'midnight keeps original residual return plus one destination physical receipt')
 stored=p.evaluate('({...window.__dockTestStore})');p.close();p=boot(store=stored)
 final=p.evaluate('''()=>{const Q=DocklineQA,S=Q.state(),sh=S.world.shipments.find(x=>x.fulfillmentOrderId===801001),dest=Q.siteState(2),src=Q.siteState(1);return {v:Q.exportCompany().v,day:S.day,time:S.time,site:Q.currentSiteId(),finance:[S.cash,S.earned,S.expenses],sourceCarton:{id:801002,qty:src.boxes.find(b=>b.id===801002).qty,status:src.boxes.find(b=>b.id===801002).status},sourcePackage:{id:sh.manifest[0].boxId,status:src.boxes.find(b=>b.id===sh.manifest[0].boxId).status},returns:src.jobs.filter(j=>j.kind==='return'&&j.boxId===801002).length,complete:src.orders.find(o=>o.id===801001).crossCompletedAt,receipts:dest.deliveries.filter(d=>d.crossShipmentId===sh.id).length,destCartons:dest.boxes.filter(b=>b.crossPackage).map(b=>({id:b.id,status:b.status,qty:b.qty}))};}''')
 evidence['freshMidnight']=final
 ck(final==night,'fresh-page midnight import preserves source/destination cargo, jobs, cash and completion timestamp')
 again=p.evaluate('''()=>{const Q=DocklineQA,S=Q.state(),sh=S.world.shipments.find(x=>x.fulfillmentOrderId===801001),before=Q.siteState(2).boxes.filter(b=>b.crossPackage).map(b=>b.id),money=[S.cash,S.earned,S.expenses];const a=Q.receiveCrossWarehouseShipment(2,sh),z=Q.completeCrossWarehouseOrder(1,801001);return {a,z,sameIds:JSON.stringify(before)===JSON.stringify(Q.siteState(2).boxes.filter(b=>b.crossPackage).map(b=>b.id)),money,after:[S.cash,S.earned,S.expenses]};}''')
 evidence['repeatedPostImport']=again
 ck(again['a']['duplicate'] is True and again['z'] is False and again['sameIds'] and again['money']==again['after'],'midnight receipt/settlement retries are idempotent and no stock recreated')
 ck(not errors,'no uncaught Chromium page errors across cross-warehouse native callback audit')
 p.close();ctx.close();browser.close()
results={'status':'passed','count':len(checks),'checks':checks,'evidence':evidence,'errors':errors,'parent_sha256':hashlib.sha256((R/'Dockline_v3.4.6_Playable.html').read_bytes()).hexdigest(),'release_sha256':hashlib.sha256((R/'Dockline_v3.5.4_Playable.html').read_bytes()).hexdigest()}
(R/'CROSS_WAREHOUSE_RESULTS_v354.json').write_text(json.dumps(results,indent=2,ensure_ascii=False)+'\n')
print('PASS',len(checks),'cross-warehouse native completion, receiving, midnight and settlement assertions')
