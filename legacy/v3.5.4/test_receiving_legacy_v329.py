#!/usr/bin/env python3
"""Differential original-carton receipt replay, cross order, real blocked dock, repeated imports."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import hashlib,json,traceback
R=Path(__file__).resolve().parent
OLD=(R/'Dockline_v3.2.7_Playable.html').read_text();NEW=(R/'Dockline_v3.2.9_Playable.html').read_text()
assert hashlib.sha256(OLD.encode()).hexdigest()=='70b55c24f5d19615e4b2645247a18cfde5e686166b82c24d1717fc2bf79cf7b3'
SHIM='''data=>{let d={...(data||{})};window.__dockTestStore=d;Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>d[k]??null,setItem:(k,v)=>d[k]=String(v),removeItem:k=>delete d[k],clear:()=>Object.keys(d).forEach(k=>delete d[k]),key:i=>Object.keys(d)[i],get length(){return Object.keys(d).length}}})}'''
SETUP='''()=>{const Q=DocklineQA,W=DocklineWorld,T=W.test,H=Q.state(),base=W.read().sites[0];H.cash=2000000;
 for(const id of [2,3]){const site={...base,id,x:id*10,headquarters:false,name:'Original Dock '+id};W.read().sites.push(site);Q.registerNewSite(site);}
 const cross=T.launch(T.site(1),T.site(2),'HOM',2,'truck',{fulfillmentOrderId:3328,lines:[{sku:'HOM',qty:2}],manifest:[{sku:'HOM',qty:2,boxId:9281}]}),r=Q.receiveCrossWarehouseShipment(2,cross);
 const regional=T.launch(T.site(1),T.site(3),'APP',2,'truck',{manifest:[{sku:'APP',qty:2}]}),rr=Q.receiveRegionalShipment(3,regional);
 if(!r.ok||!rr.ok)throw Error('Native baseline deliveries failed '+JSON.stringify([r,rr]));
 const dst=Q.siteState(2),d=dst.deliveries.find(d=>d.crossShipmentId===cross.id),o=dst.orders.find(o=>o.id===r.orderId),site3=Q.siteState(3),d3=site3.deliveries.find(d=>d.regionalShipmentId===regional.id);
 const result={crossId:cross.id,regionId:regional.id,did:d.id,oid:o.id,cartons:d.boxIds.slice(),regionCartons:d3.boxIds.slice(),originalOrder:o.sourceManifestId,origBox:dst.boxes.find(b=>b.deliveryId===d.id)?.id,site3Box:site3.boxes.find(b=>b.deliveryId===d3.id)?.id};
 d.boxIds=[];o.sourceManifestId=null;d3.boxIds=[];
 for(const sh of [cross,regional]){sh.status='waiting_dock';sh.duration=0;sh.time=0;const v=W.read().fleet?.vehicles?.find(v=>v.id===sh.vehicleId);if(v){v.status='at_dock';v.remaining=0;v.siteId=sh.to;v.road280=null;}}
 Q.switchSite(2,{background:true});Q.persist();return {...result,v:Q.exportCompany().v,site:Q.currentSiteId(),save:{...window.__dockTestStore}};}'''
INSPECT='''m=>{const Q=DocklineQA,W=DocklineWorld,Q2=Q.siteState(2),Q3=Q.siteState(3),C=W.read().shipments.find(s=>s.id===m.crossId),R=W.read().shipments.find(s=>s.id===m.regionId),dc=Q2.deliveries.filter(d=>d.crossShipmentId===m.crossId),dr=Q3.deliveries.filter(d=>d.regionalShipmentId===m.regionId),o=Q2.orders.find(o=>o.id===m.oid);return {v:Q.exportCompany().v,site:Q.currentSiteId(),cross:{status:C.status,time:C.time,duration:C.duration,wait:C.waitReason,vehicleId:C.vehicleId,destination:C.destinationDelivery,deliveryCount:dc.length,boxIds:dc[0]?.boxIds,orderId:o?.id,manifestId:o?.sourceManifestId,physical:Q2.boxes.filter(b=>b.deliveryId===m.did).map(b=>b.id)},regional:{status:R.status,deliveryCount:dr.length,boxIds:dr[0]?.boxIds,physical:Q3.boxes.filter(b=>b.id===m.site3Box).map(b=>b.id)},financial:{cash:Q.state().cash,earned:Q.state().earned,expenses:Q.state().expenses,journal:JSON.stringify(Q.state().world.finance?.journal||[])}};}'''
CASES={};CHECKS=[];ERRORS=[]
def check(pred,label):
 if not pred: raise AssertionError(label+' CASES='+json.dumps(CASES,default=str)[-2200:])
 CHECKS.append(label)
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage']);ctx=b.new_context()
 def page(src,store=None):
  p=ctx.new_page();p.on('pageerror',lambda e:ERRORS.append(str(e)));p.evaluate(SHIM,store or {});p.set_content(src,wait_until='domcontentloaded',timeout=110000);return p
 for tag,html,expected in [('baseline',OLD,False),('patched',NEW,True)]:
  p=page(html);m=p.evaluate(SETUP);check(m['v']==5 and m['site']==2,tag+' native two-site/three-site v:5 save created');store=m.pop('save');p.close()
  p=page(html,store);before=p.evaluate(INSPECT,m);check(before['cross']['boxIds']==[] and before['regional']['boxIds']==[],tag+' original interrupted blank receipt arrays recovered from save');check(before['cross']['manifestId'] is None,tag+' interrupted source manifest correlation lost');
  p.evaluate('()=>{DocklineWorld.tick(.2);DocklineQA.persist()}');after=p.evaluate(INSPECT,m);CASES[tag]={'before':before,'after':after,'id':m}
  if not expected:
   check(after['cross']['status']=='delivered' and after['cross']['destination'] is None, 'v3.2.7 reproduces acknowledged cross arrival without original order link')
   check(after['cross']['boxIds']==[] and after['regional']['boxIds']==[],'v3.2.7 reproduces delivered shipments with missing original carton references')
   lost=p.evaluate('''m=>{const Q=DocklineQA,W=DocklineWorld,S=Q.siteState(2),sh=W.read().shipments.find(s=>s.id===m.crossId);S.orders=S.orders.filter(o=>o.id!==m.oid);sh.status='waiting_dock';sh.time=0;sh.duration=0;W.tick(.1);return {status:sh.status,orders:S.orders.filter(o=>o.crossReceiving).length,deliveryCount:S.deliveries.filter(d=>d.crossShipmentId===m.crossId).length};}''',m)
   CASES['baseline_missing_order']=lost
   check(lost['status']=='delivered' and lost['orders']==0 and lost['deliveryCount']==1,'v3.2.7 reproduces false completion when original receiving order is entirely absent')
  else:
   check(after['cross']['status']=='delivered' and after['cross']['destination']==m['oid'],'Patch preserves proven original destination order on replay')
   check(after['cross']['boxIds']==m['cartons'] and after['regional']['boxIds']==m['regionCartons'],'Patch restores exactly original destination box IDs without creating cartons')
   check(after['cross']['physical']==m['cartons'] and after['regional']['physical']==m['regionCartons'],'Patch retains physical original carton IDs')
   check(after['cross']['manifestId']==m['crossId'],'Patch safely re-links the existing receiving order to original shipment')
   check(after['cross']['deliveryCount']==1 and after['regional']['deliveryCount']==1,'Only one receiving delivery per shipment')
   check(after['financial']==before['financial'],'Receipt repair does not change cash, earnings, expenses, or journal')
   p.evaluate('''m=>{let W=DocklineWorld.read();for(let id of [m.crossId,m.regionId]){let sh=W.shipments.find(s=>s.id===id);sh.status='waiting_dock';sh.time=0;sh.duration=0;}DocklineWorld.tick(.2);DocklineQA.persist()}''',m)
   repeat=p.evaluate(INSPECT,m)
   check(repeat['cross']==after['cross'] and repeat['regional']==after['regional'],'Repeated arrival replay preserves identical original receipts')
   store=p.evaluate('({...window.__dockTestStore})');p.close();p=page(html,store)
   again=p.evaluate(INSPECT,m)
   check(again['cross']==repeat['cross'] and again['regional']==repeat['regional'] and again['site']==2,'Fresh-page reload preserves original multi-site carton and order correlation')
   # A genuinely full dock blocks a new distinct shipment; removal permits original arrival.
   dock=p.evaluate('''()=>{const Q=DocklineQA,W=DocklineWorld,T=W.test,sh=T.launch(T.site(1),T.site(3),'HOM',1,'truck',{manifest:[{sku:'HOM',qty:1}]}),S=Q.siteState(3),pos=[];for(let y=0;y<S.h;y++)for(let x=0;x<S.w;x++)if(S.grid[y][x]==='inbound')pos.push(x+','+y);const k=pos[0];if(!k)throw Error('no native inbound dock');for(let i=0;i<100;i++)S.boxes.push({id:700000+i,inboundDock:k,dockBuffered:true,status:'truck',sku:'HOM',qty:1});sh.status='waiting_dock';sh.time=0;sh.duration=0;W.tick(.1);const blocked={status:sh.status,reason:sh.waitReason,count:S.deliveries.filter(d=>d.regionalShipmentId===sh.id).length};S.boxes=S.boxes.filter(b=>b.id<700000||b.id>=700100);W.tick(.1);return {id:sh.id,blocked,after:{status:sh.status,ids:S.deliveries.find(d=>d.regionalShipmentId===sh.id)?.boxIds||[]}};}''')
   CASES['real_dock']=dock
   check(dock['blocked']['status']=='waiting_dock' and dock['blocked']['count']==0,'Real native full inbound dock holds new shipment, no premature carton')
   check(dock['after']['status']=='delivered' and len(dock['after']['ids'])>0,'Freed original dock accepts the waiting shipment once')
   # A missing receiving order cannot be inferred from a delivery alone.
   missing=p.evaluate('''m=>{const Q=DocklineQA,W=DocklineWorld,S=Q.siteState(2),sh=W.read().shipments.find(s=>s.id===m.crossId);S.orders=S.orders.filter(o=>o.id!==m.oid);sh.status='waiting_dock';sh.time=0;sh.duration=0;W.tick(.1);return {status:sh.status,reason:sh.waitReason,crossOrders:S.orders.filter(o=>o.crossReceiving).length,deliveries:S.deliveries.filter(d=>d.crossShipmentId===m.crossId).length};}''',m)
   CASES['missing_order']=missing
   check(missing['status']=='waiting_dock' and missing['crossOrders']==0,'Unproven missing original order cannot be falsely marked delivered')
   check(missing['deliveries']==1,'Ambiguous damaged save does not generate replacement delivery/cartons')
   p.evaluate('''()=>{const Q=DocklineQA,H=Q.state(),world=H.world;H.time=7199.86;world.hours=23;world.elapsed=299.86;Q.advanceCompany(.15);Q.advanceCompany(.15);Q.persist()}''')
   midnight=p.evaluate('''()=>({day:DocklineQA.state().day,hours:DocklineWorld.read().hours,site:DocklineQA.currentSiteId(),v:DocklineQA.exportCompany().v,store:{...window.__dockTestStore}})''');check(midnight['day']==2 and midnight['hours']==24 and midnight['v']==5 and midnight['site']==2,'Native midnight rollover retains selected warehouse and v:5')
   p.close();p=page(html,midnight['store']);late=p.evaluate('''m=>{const Q=DocklineQA,W=DocklineWorld,S=Q.siteState(2),sh=W.read().shipments.find(s=>s.id===m.crossId),D=S.deliveries.find(d=>d.crossShipmentId===m.crossId);return {v:Q.exportCompany().v,status:sh.status,boxIds:D.boxIds,boxes:S.boxes.filter(b=>b.deliveryId===D.id).map(b=>b.id)}}''',m)
   check(late['v']==5 and late['boxIds']==m['cartons'] and late['boxes']==m['cartons'],'Midnight import keeps original cross carton IDs')
  p.close()
 check(not ERRORS,'No JavaScript page exceptions in differential/midnight flows')
 ctx.close();b.close()
result={'status':'pass','checks':CHECKS,'count':len(CHECKS),'cases':CASES,'errors':ERRORS,'limitations':'Damaged interrupted-save fixtures are intentionally adversarial; full truck/rail spatial journeys are not simulated here.'}
(R/'RECEIVING_REPLAY_RESULTS_v329.json').write_text(json.dumps(result,indent=2,default=str)+'\n')
print('PASS',len(CHECKS));print('\n'.join('✓ '+x for x in CHECKS))
