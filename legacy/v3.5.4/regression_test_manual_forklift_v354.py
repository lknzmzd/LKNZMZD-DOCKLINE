#!/usr/bin/env python3
"""Native original-carton manual forklift block/reposition/handback and v:5 reimport."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
from probe_v347 import SHIM
R=Path(__file__).resolve().parent
checks=[]; errors=[]; evidence={}
def ck(v, msg):
    if not v: raise AssertionError(msg+': '+json.dumps(evidence,default=str)[-2800:])
    checks.append(msg)
with sync_playwright() as pw:
    b=pw.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
    ctx=b.new_context();p=ctx.new_page();p.on('pageerror',lambda e:errors.append(str(e)));p.evaluate(SHIM,{})
    p.set_content((R/'Dockline_v3.5.4_Playable.html').read_text(),wait_until='domcontentloaded',timeout=90000)
    run=p.evaluate('''()=>{const Q=DocklineQA,S=Q.state();S.cash=500000;
     for(const [x,y,t] of [[1,11,'forkdrop'],[2,11,'conveyor'],[3,11,'conveyor']])S.grid[y][x]=t;
     Q.buyForklift();const ship={id:800031,from:3,to:1,method:'truck',sku:'APP',qty:8,manifest:[{sku:'APP',qty:8}]};
     const receipt=Q.receiveRegionalShipment(1,ship),d=S.deliveries.find(d=>d.regionalShipmentId===ship.id),v=S.vehicles.find(v=>v.deliveryId===d.id);v.phase='parked';Q.unload(d.id,true);
     const N=DocklineForkliftNative250,j=S.jobs.find(j=>j.kind==='dockUnload'&&j.deliveryId===d.id),first={ids:[...d.boxIds],qty:S.boxes.filter(b=>b.deliveryId===d.id).reduce((n,b)=>n+b.qty,0),job:j.id,fin:[S.cash,S.earned,S.expenses],work:j.agentId};
     const claim=N.claim(j.id),empty=N.release(),reclaim=N.claim(j.id),picked=N.pickup(),carrying=N.active();const old=S.grid[11][1];S.grid[11][1]='rack';
     const blocked=N.release(),still=N.active();S.grid[11][1]=old;const handback=N.release(),current=N.active();
     const second={ids:[...d.boxIds],qty:S.boxes.filter(b=>b.deliveryId===d.id).reduce((n,b)=>n+b.qty,0),job:j.id,kind:j.kind,step:j.step,owner:j.agentId,work:S.agents.find(a=>a.id===j.agentId)?.work,fin:[S.cash,S.earned,S.expenses]};
     Q.persist();return {receipt,first,claim,empty,reclaim,picked,carrying,blocked,still,handback,current,second,store:{...window.__dockTestStore}};}''')
    store=run.pop('store'); evidence['manual']=run
    ck(run['receipt']['ok'] and len(run['first']['ids'])==2, 'original inbound manifest creates exactly two original cartons')
    ck(run['claim']['ok'] and run['empty']=={'ok':True,'handback':'queued'}, 'empty manual forklift handback restores original queued job')
    ck(run['reclaim']['ok'] and run['picked']['ok'] and run['carrying']['carrying'], 'forklift reclaims and picks original job payload')
    ck(run['blocked']=={'ok':False,'reason':'No safe automation route; keep control and reposition'},'blocked route refuses unsafe carried-cargo handback')
    ck(run['still']['carrying'] and run['still']['jobId']==run['first']['job'],'original manual job remains in custody during blockage')
    ck(run['handback']=={'ok':True,'handback':'carried'} and run['current'] is None,'restored route returns carried cargo to native auto job')
    ck(run['second']['ids']==run['first']['ids'] and run['second']['qty']==run['first']['qty'] and run['second']['step']==0,'manual/automation handback preserves original carton identities and stage')
    ck(run['second']['owner'] and run['second']['work']==run['second']['job'],'native forklift retains original work ownership after carried handback')
    ck(run['first']['fin']==run['second']['fin'],'handback and blockage do not settle or duplicate money')
    p.close();p=ctx.new_page();p.on('pageerror',lambda e:errors.append(str(e)));p.evaluate(SHIM,store)
    p.set_content((R/'Dockline_v3.5.4_Playable.html').read_text(),wait_until='domcontentloaded',timeout=90000)
    restored=p.evaluate('''()=>{const Q=DocklineQA,S=Q.state(),d=S.deliveries.find(d=>d.regionalShipmentId===800031),j=S.jobs.find(j=>j.kind==='dockUnload'&&j.deliveryId===d.id);return {v:Q.exportCompany().v,site:Q.currentSiteId(),ids:[...d.boxIds],qty:S.boxes.filter(b=>b.deliveryId===d.id).reduce((n,b)=>n+b.qty,0),job:j&&{id:j.id,step:j.step,owner:j.agentId},fin:[S.cash,S.earned,S.expenses]};}''')
    evidence['reimport']=restored
    ck(restored['v']==5 and restored['site']==1 and restored['ids']==run['first']['ids'] and restored['qty']==run['first']['qty'],'interrupted carried handback reimports original two cartons with v:5')
    ck(restored['job']['id']==run['first']['job'] and restored['job']['step']==0 and restored['fin']==run['first']['fin'],'reimport does not clone job or money')
    ck(not errors,'no browser JavaScript exceptions during manual forklift interrupted handback')
    p.close();ctx.close();b.close()
result={'status':'passed','count':len(checks),'checks':checks,'evidence':evidence,'errors':errors}
(R/'MANUAL_FORKLIFT_RESULTS_v354.json').write_text(json.dumps(result,indent=2)+'\n')
print('PASS',len(checks))
