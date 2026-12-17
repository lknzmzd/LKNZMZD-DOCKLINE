#!/usr/bin/env python3
"""Offline integration regression: native commits, clock, saves, recovery and legacy import."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_benchmark import FIXTURE

ROOT=Path(__file__).resolve().parents[1]
CURRENT="dockline-storage-v6-15-supply"
BACKUP="dockline-storage-v3-backup"

def boot(browser,path="index.html"):
    ctx=browser.new_context(viewport={"width":1440,"height":900})
    ctx.route("http://**/*",lambda r:r.abort())
    ctx.route("https://**/*",lambda r:r.abort())
    page=ctx.new_page()
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto((ROOT/path).as_uri(),wait_until="domcontentloaded",timeout=90000)
    page.wait_for_function("Boolean(window.DocklineQA?.state?.())",timeout=20000)
    return ctx,page,errors

def upload(page,data):
    page.locator("#saveFile").set_input_files({"name":"company.json","mimeType":"application/json","buffer":json.dumps(data).encode()})
    page.wait_for_function("!DocklineQA.operationBusy()")
    page.wait_for_timeout(150)

def clock(page):
    v=page.evaluate("""()=>{
      const q=DocklineQA,s=q.state(),w=DocklineWorld,old=w.tick,start=q.gameTimeAbsolute();
      let sum=0,steps=[];
      w.tick=function(dt){sum+=dt;steps.push(dt);return old.call(this,dt);};
      try{q.advanceElapsed(.32);}finally{w.tick=old;}
      return {elapsed:q.gameTimeAbsolute()-start,sum,steps,site:q.currentSiteId(),paused:!s.running};
    }""")
    assert abs(v["elapsed"]-.32)<1e-6 and abs(v["sum"]-.32)<1e-6 and max(v["steps"])<=.15 and v["paused"],v
    v=page.evaluate("""async ()=>{
      const q=DocklineQA,start=q.gameTimeAbsolute();
      const a=q.advanceSeconds(67.65),busy=q.operationBusy();
      const b=await q.advanceSeconds(.15);
      document.getElementById('run').click();
      q.advanceElapsed(.5);
      const done=await a;
      return {busy,b,done,elapsed:q.gameTimeAbsolute()-start,paused:!q.state().running,unlocked:!q.operationBusy()};
    }""")
    assert v["busy"] and v["b"] is False and v["done"] and v["paused"] and v["unlocked"] and abs(v["elapsed"]-67.65)<1e-5,v
    print("PASS: bounded warehouse/world clock and overlapping command rejection",flush=True)

def native_cargo(page):
    fixture=page.evaluate(FIXTURE)
    v=page.evaluate("""({jobId,orderId,boxId})=>{
      const q=DocklineQA,s=q.state(),j=s.jobs.find(x=>x.id===jobId),earned=s.earned;
      const first=q.dockActionDone(j,'worker'),second=q.dockActionDone(j,'worker');
      return {first,second,earned:s.earned-earned,shipped:s.orders.find(o=>o.id===orderId).shipped,
        status:s.boxes.find(b=>b.id===boxId).status,count:s.boxes.filter(b=>b.id===boxId).length};
    }""",fixture)
    assert v["first"] and not v["second"] and v["earned"]==100 and v["shipped"]==3 and v["status"]=="shipped" and v["count"]==1,v
    v=page.evaluate("""()=>{
      const q=DocklineQA,s=q.state();
      s.cash=500000;
      for(const [x,y,t] of [[1,11,'forkdrop'],[2,11,'conveyor'],[3,11,'conveyor']])s.grid[y][x]=t;
      q.buyForklift();
      const receipt=q.receiveRegionalShipment(1,{id:800031,from:3,to:1,method:'truck',sku:'APP',qty:8,manifest:[{sku:'APP',qty:8}]});
      const d=s.deliveries.find(d=>d.regionalShipmentId===800031),truck=s.vehicles.find(v=>v.deliveryId===d.id);
      truck.phase='parked';q.unload(d.id,true);
      const j=s.jobs.find(j=>j.kind==='dockUnload'&&j.deliveryId===d.id);
      j.dropPoint='1,11';j.dropReserved=10;
      const moved=q.dockActionDone(j,'forklift');
      const boxes=s.boxes.filter(b=>b.deliveryId===d.id);
      return {receipt,moved,ids:boxes.map(b=>b.id),qty:boxes.reduce((n,b)=>n+b.qty,0),statuses:boxes.map(b=>b.status),save:q.exportCompany()};
    }""")
    assert v["receipt"]["ok"] and v["moved"] and v["qty"]==8 and len(v["ids"])==2 and v["statuses"]==["forkdrop","forkdrop"],v
    before=v["ids"]
    upload(page,v["save"])
    got=page.evaluate("""ids=>DocklineQA.state().boxes.filter(b=>ids.includes(b.id)).map(b=>[b.id,b.status,b.qty])""",before)
    assert len(got)==2 and sum(x[2] for x in got)==8 and all(x[1]=="forkdrop" for x in got),got
    assert page.evaluate("DocklineQA.validateSave(DocklineQA.exportCompany())")
    print("PASS: native outbound replay cannot double-settle; forklift drop-off export/import preserves cargo",flush=True)
    return before

def multi_site(page):
    v=page.evaluate("""()=>{
      const q=DocklineQA,s=q.state(),w=DocklineWorld.read();
      const lot={id:w.nextId++,name:'Stabilization fixture',type:'warehouse',x:30,y:30,w:2,h:2,constructed:true,stock:{},capacity:120};
      w.sites.push(lot);const made=q.registerNewSite(lot),local=q.siteState(lot.id);
      s.autoReceiving=false;local.autoReceiving=false;
      const before=q.gameTimeAbsolute();q.advanceElapsed(.32);
      const good=JSON.parse(JSON.stringify(q.exportCompany()));
      const bad=JSON.parse(JSON.stringify(good));bad.multiSiteSaves[lot.id].boxes.push(null);
      const badSku=JSON.parse(JSON.stringify(good));badSku.multiSiteSaves[lot.id].boxes.push({sku:'constructor',gross:1,status:'stored'});
      const badState=JSON.parse(JSON.stringify(good));badState.multiSiteSaves[lot.id].boxes.push({sku:'APP',gross:1,status:'invented'});
      const flags=[q.validateSave(good),q.validateSave(bad),q.validateSave(badSku),q.validateSave(badState)];
      return {made,id:lot.id,elapsed:q.gameTimeAbsolute()-before,clockMatch:local.time===s.time&&local.day===s.day,
        financeMatch:local.cash===s.cash&&local.earned===s.earned&&local.expenses===s.expenses,flags,good,bad};
    }""")
    assert v["made"] and v["clockMatch"] and v["financeMatch"] and abs(v["elapsed"]-.32)<1e-6 and v["flags"]==[True,False,False,False],v
    identity=page.evaluate("window.__originalCompany=DocklineQA.state(); true")
    upload(page,v["bad"])
    assert page.evaluate("DocklineQA.state()===window.__originalCompany")
    assert page.evaluate("DocklineQA.siteState("+str(v["id"])+")!==null")
    print("PASS: two warehouses share clock/finance; invalid regional cargo rejected without replacing live state",flush=True)

def storage(page,ids):
    v=page.evaluate("""({current,backup})=>{
      const q=DocklineQA,s=q.state(),proto=Storage.prototype,write=proto.setItem;
      q.persist();
      const previous=localStorage.getItem(current),priorBackup=localStorage.getItem(backup);
      s.cash+=17;
      proto.setItem=function(k,v){if(k===backup)throw new DOMException('fixture backup quota','QuotaExceededError');return write.call(this,k,v);};
      try{q.persist();}finally{proto.setItem=write;}
      const good=localStorage.getItem(current),warning=DocklineSaveHealth300.reason,backupPreserved=localStorage.getItem(backup)===priorBackup;
      s.cash+=19;
      proto.setItem=function(k,v){if(k===current)throw new DOMException('fixture current quota','QuotaExceededError');return write.call(this,k,v);};
      try{q.persist();}finally{proto.setItem=write;}
      const failed=DocklineSaveHealth300.source,stillGood=localStorage.getItem(current)===good;
      localStorage.setItem(backup,good);
      localStorage.setItem(current,'{corrupt');
      return {changed:good!==previous,warning,backupPreserved,failed,stillGood};
    }""",{"current":CURRENT,"backup":BACKUP})
    assert v["changed"] and "Backup not refreshed" in v["warning"] and v["backupPreserved"] and v["failed"]=="error" and v["stillGood"],v
    page.reload(wait_until="domcontentloaded",timeout=90000)
    page.wait_for_function("Boolean(window.DocklineQA?.state?.())",timeout=20000)
    result=page.evaluate("""ids=>({ids:DocklineQA.state().boxes.filter(b=>ids.includes(b.id)).map(b=>b.id),v:DocklineQA.exportCompany().v,regional:Object.keys(DocklineQA.exportCompany().multiSiteSaves).length})""",ids)
    assert sorted(result["ids"])==sorted(ids) and result["v"]==5 and result["regional"]==1,result
    print("PASS: quota failure preserves current/backup; corrupt primary reload restores valid regional company",flush=True)
    # A primary may satisfy structural validation but fail in native migration.
    # A failed primary must not replace the proven backup on the next save.
    v=page.evaluate("""({current,backup})=>{
      const q=DocklineQA;
      q.persist();
      const good=localStorage.getItem(current),bad=JSON.parse(good);
      bad.auditVersion=1;bad.auditJobs=[null];
      const structurallyValid=q.validateSave(bad);
      localStorage.setItem(backup,good);
      localStorage.setItem(current,JSON.stringify(bad));
      return {structurallyValid,good};
    }""",{"current":CURRENT,"backup":BACKUP})
    assert v["structurallyValid"],v
    page.reload(wait_until="domcontentloaded",timeout=90000)
    page.wait_for_function("Boolean(window.DocklineQA?.state?.())",timeout=20000)
    recovered=page.evaluate("""({current,backup,ids})=>{
      const q=DocklineQA,s=q.state(),before=localStorage.getItem(backup);
      q.persist();
      const saved=JSON.parse(localStorage.getItem(current)),b=JSON.parse(localStorage.getItem(backup));
      return {ids:s.boxes.filter(x=>ids.includes(x.id)).map(x=>x.id),backupSafe:!b.auditJobs?.includes(null),primarySafe:!saved.auditJobs?.includes(null),priorSafe:!JSON.parse(before).auditJobs?.includes(null)};
    }""",{"current":CURRENT,"backup":BACKUP,"ids":ids})
    assert sorted(recovered["ids"])==sorted(ids) and recovered["backupSafe"] and recovered["primarySafe"] and recovered["priorSafe"],recovered
    print("PASS: migration-failing primary falls back and cannot poison the good backup",flush=True)

def legacy(browser):
    old,p,errors=boot(browser,"legacy/v3.5.4/Dockline_v3.4.8_Playable.html")
    data=p.evaluate("""()=>{
      const q=DocklineQA,s=q.state();q.buyForklift();q.acceptTruck(s.trucks[0].id);
      return q.exportCompany();
    }""")
    assert not errors,errors
    old.close()
    ctx,p,errors=boot(browser)
    upload(p,data)
    result=p.evaluate("""()=>{const q=DocklineQA,s=q.state();return {v:q.exportCompany().v,boxes:s.boxes.map(b=>[b.id,b.status,b.qty]),agents:s.agents.map(a=>[a.id,a.kind]),cash:s.cash};}""")
    expected={"v":5,"boxes":[[b["id"],b["status"],b["qty"]] for b in data["boxes"]],"agents":[[a["id"],a["kind"]] for a in data["agents"]],"cash":data["cash"]}
    assert result==expected,(result,expected)
    assert not errors,errors
    ctx.close()
    print("PASS: original v3.4.8 native export imported into current v5 schema",flush=True)

def auto_replenishment(browser):
    ctx,p,errors=boot(browser)
    v=p.evaluate("""()=>{
      const q=DocklineQA,s=q.state(),w=DocklineReplenishment,racks=Object.keys(s.racks);
      s.boxes=[];s.jobs=[];s.outOffers=[];s.autoReceiving=false;
      for(const a of s.agents){if(a.kind==='worker'){q.setStaffShift(a.id,'flex');q.setStaffAutoBreak(a.id,false);}}
      s.robotTarget.inbound=0;
      const id=s.nextId++,b={id,sku:'APP',qty:4,gross:10,status:'stored',location:{rack:racks[0],level:3,column:2},target:null,unknown:false,orderId:null};s.boxes.push(b);
      DocklineSlotting.configure(s,'APP',3,8);w.configure(s,'minmax');
      q.advanceElapsed(.15);
      const j=s.jobs.find(j=>j.kind==='relocate372');
      if(!j)return {scheduled:false};
      const cancelled=q.cancelRelocation373(j.id);
      if(!cancelled)return {scheduled:true,cancelled};
      w.configure(s,'minmax');q.advanceElapsed(.15);
      const active=s.jobs.find(j=>j.kind==='relocate372');
      if(!active)return {scheduled:true,cancelled,rescheduled:false};
      return {scheduled:true,cancelled,rescheduled:true,id,job:active.id,save:q.exportCompany()};
    }""")
    assert v["scheduled"] and v["cancelled"] and v["rescheduled"],v
    upload(p,v["save"])
    got=p.evaluate("""({id,job})=>{
      const q=DocklineQA,s=q.state(),w=DocklineReplenishment;
      const restored=s.jobs.some(j=>j.id===job&&j.kind==='relocate372');
      // Advance the actual native simulation rather than invoking finishLeg.
      for(let n=0;n<1800&&s.jobs.some(j=>j.id===job);n++)q.advanceElapsed(.15);
      const b=s.boxes.find(x=>x.id===id),r=w.inspect(s,q.gameTimeAbsolute());
      return {restored,status:b?.status,level:b?.location?.level,qty:b?.qty,retired:!s.jobs.some(j=>j.id===job),completed:r.history.some(h=>h.jobId===job&&h.event==='completed'),valid:q.validateSave(q.exportCompany())};
    }""",{"id":v["id"],"job":v["job"]})
    assert got["restored"] and got["status"]=="stored" and got["level"] in (1,2) and got["qty"]==4 and got["retired"] and got["completed"] and got["valid"],got
    assert not errors,errors
    ctx.close()
    print("PASS: auto trigger, queued cancellation, save/import and native worker route completion",flush=True)

def relocation(browser):
    ctx,p,errors=boot(browser)
    v=p.evaluate("""()=>{
      const q=DocklineQA,s=q.state(),racks=Object.keys(s.racks);
      if(racks.length<2)throw Error('Missing fixture racks');
      s.boxes=[];s.jobs=[];const id=s.nextId++;
      const b={id,sku:'APP',qty:4,gross:10,status:'stored',location:{rack:racks[0],level:3,column:2},target:null,unknown:false,orderId:null};s.boxes.push(b);
      DocklineSlotting.configure(s,'APP',5,20);
      const old=q.storageSummary(),r=DocklineRelocation.request(q,'APP');
      if(!r.ok)return {r};
      const j=s.jobs.find(x=>x.kind==='relocate372'),target={...b.target},after=q.storageSummary(),duplicate=DocklineRelocation.request(q,'APP').ok;
      const agent=s.agents.find(a=>a.kind==='worker'),cash=s.cash,qty=b.qty;
      // Explicit native service handoffs, including a stale unauthorized callback.
      const ghost=s.agents.find(a=>a!==agent);
      if(ghost){ghost.work=j.id;ghost.phase='service';q.finishLeg(ghost);}
      const untouched=j.step===0;
      for(let n=0;n<3;n++){const leg=q.jobLegs(j)[j.step];if(!leg)throw Error('Missing native leg');Object.assign(agent,{work:j.id,phase:'service',to:leg.to.slice(),x:leg.to[0],y:leg.to[1]});j.agentId=agent.id;j.activeRole=agent.kind;q.finishLeg(agent);}
      return {r,untouched,duplicate,planned:after.planned-old.planned,available:after.assignable-old.assignable,stored:b.status==='stored',target:b.location,expected:target,qty:b.qty===qty,cash:s.cash===cash,retired:!s.jobs.includes(j),valid:q.validateSave(q.exportCompany())};
    }""")
    assert v["r"]["ok"] and v["untouched"] and not v["duplicate"] and v["planned"]==1 and v["available"]==-1 and v["stored"] and v["target"]==v["expected"] and v["qty"] and v["cash"] and v["retired"] and v["valid"],v
    assert not errors,errors
    ctx.close()
    print("PASS: native relocation reservations, three handoffs, stale callback and cargo conservation",flush=True)

def slotting(browser):
    ctx,p,errors=boot(browser)
    v=p.evaluate("""()=>{
      const q=DocklineQA,s=q.state(),w=DocklineSlotting;
      const sku='APP',rack=Object.keys(s.racks)[0];
      if(!rack)throw Error('Missing rack');
      const boxId=s.nextId++;
      const b={id:boxId,sku,qty:4,gross:10,status:'sorted',target:null,location:null,unknown:false};
      s.boxes=[b];s.jobs=[];
      s.putawayMode='balanced';
      w.configure(s,sku,5,20);
      q.autoAssign();
      return {status:b.status,target:b.target,jobs:s.jobs.filter(j=>j.boxId===boxId).map(j=>j.kind),rule:q.exportCompany().wmsSlotting.rules.APP,panel:!!document.getElementById('dl371Slotting')};
    }""")
    assert v["status"]=="assigned" and v["target"]["level"] in (1,2) and v["jobs"]==["putaway"] and v["rule"]["min"]==5 and v["panel"],v
    assert not errors,errors
    ctx.close()
    print("PASS: SKU policy drives native physical putaway reservation and persists",flush=True)

def wms(browser):
    ctx,p,errors=boot(browser)
    v=p.evaluate("""()=>{
      const q=DocklineQA,s=q.state(),w=DocklineWMS;
      const rack=Object.keys(s.racks)[0];
      if(!rack)throw Error('No rack');
      const boxId=s.nextId++,orderId=s.nextId++;
      s.boxes=s.boxes.filter(b=>b.sku!=='APP');
      s.boxes.push({id:boxId,sku:'APP',qty:5,gross:10,status:'stored',location:{rack,level:1,column:2},target:null,unknown:false});
      s.outOffers=[{id:orderId,lines:[{sku:'APP',qty:2},{sku:'APP',qty:3}],qty:5,fee:1000,pickHours:8,packHours:16}];
      const r=w.release(q,1),jobs=s.jobs.filter(j=>j.boxId===boxId&&j.kind==='retrieve');
      return {r,jobs:jobs.map(j=>j.pickQty),status:s.boxes.find(b=>b.id===boxId).status,lines:s.orders.find(o=>o.id===orderId)?.lines,panel:!!document.getElementById('dl370WMS')};
    }""")
    assert len(v["r"]["released"])==1 and v["jobs"]==[5] and v["status"]=="reserved" and v["lines"]==[{"sku":"APP","qty":5}] and v["panel"],v
    assert not errors,errors
    ctx.close()
    print("PASS: WMS wave creates one native carton reservation for repeated SKU lines",flush=True)

def tracked_waves(browser):
    ctx,p,errors=boot(browser)
    v=p.evaluate("""()=>{
      const q=DocklineQA,s=q.state(),rack=Object.keys(s.racks)[0];
      const id=s.nextId++,boxId=s.nextId++;
      s.boxes=s.boxes.filter(b=>b.sku!=='APP');
      s.boxes.push({id:boxId,sku:'APP',qty:5,gross:10,status:'stored',location:{rack,level:1,column:2},target:null,unknown:false});
      s.outOffers=[{id,lines:[{sku:'APP',qty:5}],qty:5,fee:1000,pickHours:8,packHours:16}];
      const r=DocklineWaves.release(q,1);
      return {r,id,save:q.exportCompany(),panel:!!document.getElementById('dl374Waves')};
    }""")
    assert v["r"]["released"]==[v["id"]] and v["panel"],v
    upload(p,v["save"])
    got=p.evaluate("DocklineWaves.inspect(DocklineQA.state(),DocklineQA.gameTimeAbsolute())")
    assert got[0]["orders"][0]["id"]==v["id"] and got[0]["status"]=="active",got
    assert not errors,errors
    ctx.close()
    print("PASS: native tracked wave survives export/import",flush=True)

def recovery(browser):
    ctx,p,errors=boot(browser)
    v=p.evaluate("""()=>{
      const q=DocklineQA,s=q.state(),rack=Object.keys(s.racks)[0];
      const id=s.nextId++,boxId=s.nextId++;
      s.boxes=s.boxes.filter(b=>b.sku!=='APP');
      s.boxes.push({id:boxId,sku:'APP',qty:4,gross:10,status:'stored',location:{rack,level:1,column:2},target:null,unknown:false});
      s.outOffers=[{id,lines:[{sku:'APP',qty:2}],qty:2,fee:1000,pickHours:8,packHours:16}];
      const wave=DocklineWaves.release(q,1),cash=s.cash;
      const result=DocklineRecovery.cancel(q,id),again=DocklineRecovery.cancel(q,id);
      return {wave,result,again,qty:s.boxes.find(b=>b.id===boxId).qty,status:s.boxes.find(b=>b.id===boxId).status,cash:s.cash===cash,save:q.exportCompany()};
    }""")
    assert v["result"]["ok"] and not v["again"]["ok"] and v["qty"]==4 and v["status"]=="stored" and v["cash"],v
    upload(p,v["save"])
    got=p.evaluate("DocklineWaves.inspect(DocklineQA.state(),DocklineQA.gameTimeAbsolute())")
    assert got[0]["orders"][0]["stage"]=="cancelled",got
    assert not errors,errors
    ctx.close()
    print("PASS: native untouched cancellation and persisted wave outcome",flush=True)

def task_recovery(browser):
    ctx,p,errors=boot(browser)
    v=p.evaluate("""()=>{
      const q=DocklineQA,s=q.state(),api=DocklineTaskRecovery,rack=Object.keys(s.racks)[0];
      const id=s.nextId++,boxId=s.nextId++;
      s.boxes=s.boxes.filter(b=>b.sku!=='APP');
      const b={id:boxId,sku:'APP',qty:4,gross:10,status:'stored',location:{rack,level:1,column:2},target:null,unknown:false};
      s.boxes.push(b);s.outOffers=[{id,lines:[{sku:'APP',qty:2}],qty:2,fee:1000,pickHours:8,packHours:16}];
      q.takeOrder(id);const j=s.jobs.find(j=>j.boxId===boxId);
      q.assignTasks();const a=s.agents.find(a=>a.id===j.agentId);
      return {assigned:!!a,marked:j.prePick376?.agent===a?.id,stock:b.qty,step:j.step,panel:!!document.getElementById('dl376TaskRecovery')};
    }""")
    assert v["assigned"] and v["marked"] and v["stock"]==4 and v["step"]==0 and v["panel"],v
    assert not errors,errors
    ctx.close()
    print("PASS: native first-leg assignment records recovery provenance",flush=True)

def wcs(browser):
    ctx,p,errors=boot(browser)
    v=p.evaluate("""()=>{
      const q=DocklineQA,s=q.state(),w=DocklineWCS;
      w.configure(s,'deadline');q.persist();
      return {mode:w.mode(s),panel:!!document.getElementById('dl380WCS'),save:q.exportCompany()};
    }""")
    assert v["mode"]=="deadline" and v["panel"],v
    upload(p,v["save"])
    assert p.evaluate("DocklineWCS.mode(DocklineQA.state())")=="deadline"
    assert not errors,errors
    ctx.close()
    print("PASS: WCS policy persists through native save/import",flush=True)

def fleet_dispatch(browser):
    ctx,p,errors=boot(browser)
    v=p.evaluate("""()=>{
      const q=DocklineQA,s=q.state(),f=DocklineFleet381;
      f.configure(s,true);q.persist();
      return {enabled:f.enabled(s),panel:!!document.getElementById('dl381Fleet'),save:q.exportCompany()};
    }""")
    assert v["enabled"] and v["panel"],v
    upload(p,v["save"])
    assert p.evaluate("DocklineFleet381.enabled(DocklineQA.state())")
    assert not errors,errors
    ctx.close()
    print("PASS: fleet optimization configuration survives native export/import",flush=True)

def energy_management(browser):
    ctx,p,errors=boot(browser)
    v=p.evaluate("""()=>{
      const q=DocklineQA,s=q.state(),e=DocklineEnergy382;
      e.configure(s,true);q.persist();
      return {enabled:e.enabled(s),panel:!!document.getElementById('dl382Energy'),save:q.exportCompany()};
    }""")
    assert v["enabled"] and v["panel"],v
    upload(p,v["save"])
    assert p.evaluate("DocklineEnergy382.enabled(DocklineQA.state())")
    assert not errors,errors
    ctx.close()
    print("PASS: native energy policy persists through save/import",flush=True)

def traffic_control(browser):
    ctx,p,errors=boot(browser)
    v=p.evaluate("""()=>{
      const q=DocklineQA,s=q.state(),t=DocklineTraffic383;
      t.observe(s,q.gameTimeAbsolute());q.persist();
      return {panel:!!document.getElementById('dl383Traffic'),last:s.traffic383.last,save:q.exportCompany()};
    }""")
    assert v["panel"] and v["last"]>=0,v
    upload(p,v["save"])
    assert p.evaluate("Number.isFinite(DocklineQA.state().traffic383.last)")
    assert not errors,errors
    ctx.close()
    print("PASS: traffic diagnostics metadata persists through native import",flush=True)

def intersection_control(browser):
    ctx,p,errors=boot(browser)
    v=p.evaluate("""()=>{
      const q=DocklineQA,s=q.state(),t=DocklineTraffic384;
      t.configure(s,true);q.persist();
      return {panel:!!document.getElementById('dl384Traffic'),enabled:t.enabled(s),save:q.exportCompany()};
    }""")
    assert v["panel"] and v["enabled"],v
    upload(p,v["save"])
    assert p.evaluate("DocklineTraffic384.enabled(DocklineQA.state())")
    assert not errors,errors
    ctx.close()
    print("PASS: intersection policy persists through native import",flush=True)

def metrics(browser):
    ctx,p,errors=boot(browser)
    v=p.evaluate("""()=>{
      const q=DocklineQA,s=q.state(),m=DocklineMetrics385;
      m.start(s,q.gameTimeAbsolute(),'test');q.advanceElapsed(.6);
      m.stop(s,q.gameTimeAbsolute());q.persist();
      return {panel:!!document.getElementById('dl385Metrics'),report:m.report(s.metrics385.history[0]),save:q.exportCompany()};
    }""")
    assert v["panel"] and abs(v["report"]["seconds"]-.6)<1e-6,v
    upload(p,v["save"])
    assert p.evaluate("DocklineQA.state().metrics385.history.length")==1
    assert not errors,errors
    ctx.close()
    print("PASS: native simulation observation clock and persistence",flush=True)

if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True)
        ctx,page,errors=boot(browser)
        clock(page)
        ids=native_cargo(page)
        multi_site(page)
        storage(page,ids)
        assert not errors,errors
        ctx.close()
        legacy(browser)
        wms(browser)
        slotting(browser)
        relocation(browser)
        auto_replenishment(browser)
        tracked_waves(browser)
        recovery(browser)
        task_recovery(browser)
        wcs(browser)
        fleet_dispatch(browser)
        energy_management(browser)
        traffic_control(browser)
        intersection_control(browser)
        metrics(browser)
        browser.close()
