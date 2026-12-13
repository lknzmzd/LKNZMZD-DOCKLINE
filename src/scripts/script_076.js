
/* Dockline v2.3.4 — physical supplier cargo in the warehouse's native jobs queue.
   Pallet records represent cargo; normal warehouse worker/forklift agents handle jobs.
   Supplier goods intentionally never enter customer merchandise box inventory. */
(()=>{'use strict';
const Q=()=>window.DocklineQA,P=()=>window.DocklineParts231;
const finalStates=new Set(['delivered','failed','cancelled']);
const point=p=>Array.isArray(p)&&p.length===2?p.map(x=>Math.round(Number(x)||0)):null;
const at=a=>[Math.round(a.x),Math.round(a.y)];
const tag=p=>(p||[]).join(',');
const path=(a,b,kind)=>a&&b?Q()?.supplierRoute?.(point(a),point(b),kind):null;
const same=(a,b)=>tag(a)===tag(b);
const agentFree=a=>a&&!a.work&&!a.trafficYield&&['worker','forklift'].includes(a.kind)&&Q()?.staffAvailable?.(a)&&!window.DocklineArchitecture?.isVisiting?.(a.id)&&!window.DocklineUpperLabor211?.assignmentFor?.(a.id)&&!Q()?.employeeDefaults?.(a)?.maintenance226&&!Q()?.employeeDefaults?.(a)?.maintenance230;
function depot(s,o){return P().db(s).depots.find(d=>d.id===o.depotId);}
function usage(d){return Object.values(d?.stock||{}).reduce((n,v)=>n+Math.max(0,Number(v)||0),0);}
function capacity(d){return Number.isFinite(d?.capacity)?d.capacity:24;}
function bays(s){const out=[];for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++)if(s.grid?.[y]?.[x]==='inbound')out.push([x,y]);return out;}
function data(s=Q()?.state?.()){
 if(!s)return {pallets:[],jobs:[],next:1,completed:0,recovered:0};
 const d=P().db(s);d.supplier234 ||= {pallets:[],next:1,completed:0,recovered:0,congestion:0};const z=d.supplier234;
 z.pallets ||= [];z.next=Math.max(1,Number(z.next)||1);z.completed ||= 0;z.recovered ||= 0;
 // Jobs are owned by the same native warehouse scheduling/persistence array as normal cargo jobs.
 Object.defineProperty(z,'jobs',{configurable:true,enumerable:false,get:()=>(s.jobs||[]).filter(j=>j.kind==='supplierPallet')});return z;
}
function jobFor(s,p){return (s.jobs||[]).find(j=>j.kind==='supplierPallet'&&j.palletId===p.id);}
function orderFor(s,p){return P().db(s).orders.find(o=>o.id===p.orderId&&o.supplier);}
function stagingTile(s,bay){for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[2,0],[-2,0],[0,2],[0,-2]]){
 const p=[bay[0]+dx,bay[1]+dy];if(p[0]<0||p[1]<0||p[0]>=s.w||p[1]>=s.h)continue;
 if(path(bay,p,'worker')?.length)return p;
 }return point(bay);}
function createPallets(s,o){const z=data(s);if(z.pallets.some(p=>p.orderId===o.id))return;
 const oldStored=Math.min(o.count,Math.max(0,Math.floor(Number(o.stored)||0)));
 const oldUnloaded=Math.min(o.count,Math.max(oldStored,Math.floor(Number(o.unloaded)||0)));
 for(let i=0;i<o.count;i++){
  const status=i<oldStored?'stored':i<oldUnloaded?'staged':'truck';
  const pos=status==='stored'?point(depot(s,o)?.pos):point(o.bay);
  z.pallets.push({id:z.next++,orderId:o.id,type:o.type,depotId:o.depotId,serial:i+1,status,pos,carrierId:null,createdAt:Q()?.gameTimeAbsolute?.()||0});
 }
 // Existing v2.3.3 worker jobs become native jobs, not duplicate parallel tasks.
 const old=P().db(s).supplier233;if(old?.jobs){for(const j of old.jobs){const a=(s.agents||[]).find(a=>a.id===j.agentId);if(a&&a.work===-j.id){a.work=null;a.route=[];a.carrying=false;a.phase='idle';}}old.jobs=[];}
}
function makeJob(s,p,stage){let j=jobFor(s,p);if(j)return j;
 j={id:s.nextId++,kind:'supplierPallet',palletId:p.id,orderId:p.orderId,stage,step:0,phase:'queued',agentId:null,route:[],blocked:0,elapsed:0};s.jobs.push(j);return j;}
function abandon(s,j,a){const z=data(s);a ||= (s.agents||[]).find(a=>a.id===j.agentId);
 const p=z.pallets.find(p=>p.id===j.palletId);
 if(a){a.trafficTile=null;a.traffic235Yield=null;}
 if(p&&p.carrierId!==null){p.carrierId=null;p.pos=a?at(a):p.pos;p.status=j.stage==='putaway'?'staged':'truck';}
 if(a&&a.work===j.id){a.work=null;a.phase='idle';a.route=[];a.carrying=false;a.from=null;a.to=null;a.wait=0;a.trafficTile=null;a.traffic235Wait=0;}
 j.agentId=null;j.phase='queued';j.route=[];j.elapsed=0;j.blocked=0;z.recovered++;
}
function finish(s,o){if(o.state==='delivered'||o.stored<o.count)return;const z=data(s),sup=P().supplierDb(s);
 const stats=sup.stats[o.supplier] ||= {placed:0,delivered:0,late:0,failed:0,spent:0,penalties:0};
 o.state='delivered';o.deliveredAt=Q()?.gameTimeAbsolute?.()||0;stats.delivered++;z.completed++;o.bayReleased=true;
 if(o.late||o.bayWait>10||o.deliveredAt-o.createdAt>o.planned+10){stats.late++;
  if(sup.contracts[o.supplier]&&!o.penaltyPaid){const credit=Math.round(o.cost*.12);o.penaltyPaid=credit;s.cash+=credit;s.earned=(s.earned||0)+credit;window.DocklineFinance?.tagRevenue?.(credit,o.siteId,'warehouse.spares.penalty','Late contract compensation');stats.penalties+=credit;}}
}
function tick(dt){const s=Q()?.state?.();if(!s?.running||!(dt>0))return;
 const d=P().db(s),z=data(s);
 // Supplier-network v2.3.2 timer cannot generate supplier parts while 2.3.4 owns their physical delivery.
 const selected=d.orders.filter(o=>o.supplier);const suppliers=selected.map(o=>o.supplier);selected.forEach(o=>o.supplier=null);
 try{baseTick(dt);}finally{selected.forEach((o,i)=>o.supplier=suppliers[i]);}
 // Physical docking/departure consumes bay capacity until the supplier truck clears.
 for(const o of selected){if(o.departing&&Number(o.bayDeparture)<12)o.bayDeparture=Math.min(12,(Number(o.bayDeparture)||0)+dt);}
 const occupied=new Set(d.orders.filter(o=>o.supplier&&o.bay&&((!o.bayReleased&&['approaching-bay','unloading','putaway','needs-stockroom','staging'].includes(o.state))||(o.departing&&Number(o.bayDeparture)<12))).map(o=>tag(o.bay)));
 const stagedAt=bay=>z.pallets.filter(p=>p.status==='staged'&&same(orderFor(s,p)?.bay,bay)).length;
 for(const o of selected.sort((a,b)=>Number(!!b.express)-Number(!!a.express)||(Number(b.bayWait)||0)-(Number(a.bayWait)||0)||a.id-b.id)){if(finalStates.has(o.state))continue;
  if(o.state==='supplier-transit'){
   o.remaining=Math.max(0,(Number(o.remaining)||0)-dt);
   if(o.remaining===0){if(o.willFail){o.state='failed';const stat=P().supplierDb(s).stats[o.supplier];if(stat)stat.failed++;
    if(!o.refunded){o.refunded=o.cost;s.cash+=o.cost;s.earned=(s.earned||0)+o.cost;window.DocklineFinance?.tagRevenue?.(o.cost,o.siteId,'warehouse.spares.refund','Supplier failed delivery refund');}}
    else{o.state='bay-queue';o.bayWait ||=0;}}
  }
  if(o.state==='bay-queue'){
   const bay=window.DocklineTraffic235?.dockQueue?.(s,o)!==false?(window.DocklineTraffic235?.chooseBay?.(s,o,occupied)||bays(s).find(b=>!occupied.has(tag(b))&&stagedAt(b)<4&&!(s.vehicles||[]).some(v=>v.dock===tag(b)&&v.phase!=='gone'))):null;
   if(bay){o.bay=bay;o.bayReleased=false;o.state='approaching-bay';o.dockApproach=0;occupied.add(tag(bay));}
   else o.bayWait=(o.bayWait||0)+dt;
  }
  if(o.state==='approaching-bay'){o.dockApproach=Math.min(12,(Number(o.dockApproach)||0)+dt);if(o.dockApproach>=12){o.state='unloading';createPallets(s,o);}}
  if(['unloading','putaway','staging','needs-stockroom'].includes(o.state)){
   if(o.bay&&!z.pallets.some(p=>p.orderId===o.id))createPallets(s,o);
   const pallets=z.pallets.filter(p=>p.orderId===o.id);
   o.unloaded=Math.max(Number(o.unloaded)||0,pallets.filter(p=>!['truck'].includes(p.status)).length);
   o.stored=Math.max(Number(o.stored)||0,pallets.filter(p=>p.status==='stored').length);
   const dp=depot(s,o);
   if(!dp)o.state='needs-stockroom';
   else if(o.state==='needs-stockroom'&&usage(dp)<capacity(dp))o.state='putaway';
   if(pallets.every(p=>p.status!=='truck')&&o.state==='unloading'){o.state='putaway';o.bayReleased=true;o.departing=true;o.bayDeparture=0;}
   if(o.stored>=o.count){finish(s,o);continue;}
   // A physically full dock doesn't absorb more goods; existing staged pallets clear first.
   if(o.state==='unloading'){const staged=stagedAt(o.bay),inflight=(s.jobs||[]).filter(j=>j.kind==='supplierPallet'&&j.stage==='unload'&&j.orderId===o.id).length; if(staged+inflight<4){const p=pallets.find(p=>p.status==='truck'&&!jobFor(s,p));if(p)makeJob(s,p,'unload');}}
   for(const p of pallets){if(p.status==='staged'&&!jobFor(s,p))makeJob(s,p,'putaway');}
   if(o.state==='unloading'&&!pallets.some(p=>p.status==='truck')){o.state='putaway';o.bayReleased=true;o.departing=true;o.bayDeparture=0;}
   // Keep a truck from monopolizing a bay while worker/stockroom resources are unavailable.
   if(o.state==='unloading'){
    o.bayWait=(o.bayWait||0)+dt;
    if(o.bayWait>180&&!pallets.some(p=>p.carrierId!==null)){
     for(const j of (s.jobs||[]).filter(j=>j.kind==='supplierPallet'&&j.orderId===o.id&&j.stage==='unload')){
      if(j.agentId!==null)abandon(s,j);s.jobs=s.jobs.filter(x=>x!==j);
     }
     o.state='bay-queue';o.bayReleased=true;o.bay=null;o.bayWait=0;o.departing=false;o.bayDeparture=0;
     for(const p of pallets.filter(p=>p.status==='truck'))p.pos=null;
    }
   }
  }
 }
 for(const j of [...(s.jobs||[])].filter(j=>j.kind==='supplierPallet'&&j.agentId!==null)){
  const a=(s.agents||[]).find(a=>a.id===j.agentId);
  if(!a||a.work!==j.id||!Q()?.staffAvailable?.(a)){abandon(s,j,a);}
 }
 P().syncLegacy(s);
}
function dispatch(s=Q()?.state?.()){
 if(!s)return;const z=data(s),d=P().db(s);
 for(const j of z.jobs.sort((a,b)=>a.id-b.id)){
  if(j.agentId!==null)continue;
  const p=z.pallets.find(p=>p.id===j.palletId),o=p&&orderFor(s,p),dp=o&&depot(s,o);
  if(!p||!o||finalStates.has(o.state)){s.jobs=s.jobs.filter(x=>x!==j);continue;}
  if(j.stage==='unload'&&p.status!=='truck'){s.jobs=s.jobs.filter(x=>x!==j);continue;}
  if(j.stage==='putaway'&&p.status!=='staged'){s.jobs=s.jobs.filter(x=>x!==j);continue;}
  if(j.stage==='putaway'&&(!dp||usage(dp)+(s.jobs||[]).filter(x=>x!==j&&x.kind==='supplierPallet'&&x.stage==='putaway'&&x.agentId!==null&&orderFor(s,z.pallets.find(p=>p.id===x.palletId)||{})?.depotId===o.depotId).length>=capacity(dp))){o.state='needs-stockroom';continue;}
  if(j.stage==='unload'&&z.pallets.filter(x=>x.status==='staged'&&same(orderFor(s,x)?.bay,o.bay)).length>=4)continue;
  const from=point(p.pos||o.bay),to=j.stage==='unload'?(j.to||window.DocklineTraffic235?.stageTile?.(s,point(o.bay),p.id,j.id)||stagingTile(s,point(o.bay))):point(dp?.pos);
  if(!to)continue;
  if(j.stage==='unload'&&window.DocklineTraffic235){const spot=window.DocklineTraffic235.stageTile(s,point(o.bay),p.id,j.id);if(!spot)continue;j.to=spot;}
  const choices=(s.agents||[]).filter(agentFree).map(a=>{
   const kind=a.kind==='forklift'?'forklift':'worker',r1=path(at(a),from,kind),r2=path(from,to,kind);
   return {a,kind,r1,r2,score:(r1?.length||10000)+(r2?.length||10000)-(kind==='forklift'?2:0)};
  }).filter(x=>x.r1?.length&&x.r2?.length).sort((a,b)=>a.score-b.score||a.a.id-b.a.id);
  const choice=choices[0];if(!choice)continue;
  const {a,kind,r1}=choice;
  j.agentId=a.id;j.phase='toPickup';j.from=from;j.to=to;j.kindAgent=kind;j.route=r1.slice(1);j.blocked=0;j.elapsed=0;
  a.work=j.id;a.phase='supplier';a.from=from;a.to=to;a.route=j.route.map(v=>[...v]);a.carrying=false;a.wait=0;
 }
}
function advanceAgent(a,dt){const s=Q()?.state?.();if(!s||!a.work)return false;
 if(a.manual250)return true;
 const j=(s.jobs||[]).find(j=>j.kind==='supplierPallet'&&j.id===a.work);if(!j)return false;
 const z=data(s),p=z.pallets.find(p=>p.id===j.palletId),o=p&&orderFor(s,p),dp=o&&depot(s,o);
 if(!p||!o||finalStates.has(o.state)){abandon(s,j,a);s.jobs=s.jobs.filter(x=>x!==j);return true;}
 if(!Q()?.staffAvailable?.(a)){abandon(s,j,a);return true;}
 if(j.phase==='toPickup'||j.phase==='toStorage'){
  const n=j.route[0];if(n){const target=point(n);
   // Shared warehouse traffic: forklifts and carriers cannot occupy the same reserved tile.
   const managed=window.DocklineTraffic235;const occupied=managed?!managed.permit(s,a,target,dt):
    (s.agents||[]).some(other=>other!==a&&['forklift','agv','lift'].includes(other.kind)&&
    (Math.hypot(other.x-target[0],other.y-target[1])<.54||same(other.trafficTile,target)));
   if(occupied){j.blocked=(j.blocked||0)+dt;z.congestion+=dt;
    if(!managed&&j.blocked>=6){const goal=j.phase==='toPickup'?j.from:j.to;const r=path(at(a),goal,j.kindAgent);if(r?.length){j.route=r.slice(1);a.route=j.route.map(p=>[...p]);}j.blocked=0;j.reroutes=(j.reroutes||0)+1;
     if(j.reroutes>5){abandon(s,j,a);j.reroutes=0;}}
    return true;
   }
   const dx=target[0]-a.x,dy=target[1]-a.y,dist=Math.hypot(dx,dy),move=dt*(a.kind==='forklift'?1.3:1);
   if(dist<=move+.001){a.x=target[0];a.y=target[1];j.route.shift();a.trafficTile=null;}else{a.x+=dx/dist*move;a.y+=dy/dist*move;}
   if(p.carrierId===a.id){p.pos=[a.x,a.y];}
   a.route=j.route.map(v=>[...v]);j.blocked=0;return true;
  }
  j.phase=j.phase==='toPickup'?'loading':'dropping';j.elapsed=0;
 }
 if(j.phase==='loading'){
  j.elapsed+=dt;if(j.elapsed<(a.kind==='forklift'?3.5:7))return true;
  if(j.stage==='putaway'&&(!dp||usage(dp)>=capacity(dp))){o.state='needs-stockroom';abandon(s,j,a);return true;}
  p.status='carried';p.carrierId=a.id;p.pos=[a.x,a.y];a.carrying=true;
  j.phase='toStorage';j.elapsed=0;const r=path(at(a),j.to,j.kindAgent);
  if(!r?.length){abandon(s,j,a);return true;}
  j.route=r.slice(1);a.route=j.route.map(v=>[...v]);return true;
 }
 if(j.phase==='dropping'){
  j.elapsed+=dt;if(j.elapsed<(a.kind==='forklift'?2.5:5))return true;
  if(j.stage==='unload'){
   if(window.DocklineTraffic235){const taken=z.pallets.some(other=>other!==p&&other.status==='staged'&&same(other.pos,j.to));if(taken){const next=window.DocklineTraffic235.stageTile(s,point(o.bay),p.id,j.id);if(!next){j.elapsed=0;return true;}j.to=next;const r=path(at(a),next,j.kindAgent);if(r?.length>1){j.phase='toStorage';j.route=r.slice(1);a.route=j.route.map(v=>[...v]);j.elapsed=0;return true;}}}
   p.status='staged';p.pos=point(j.to);p.carrierId=null;o.unloaded=Math.min(o.count,(Number(o.unloaded)||0)+1);
   if(o.unloaded>=o.count){o.state='putaway';o.bayReleased=true;o.departing=true;o.bayDeparture=0;}
  }else{
   if(!dp||usage(dp)>=capacity(dp)){o.state='needs-stockroom';abandon(s,j,a);return true;}
   if(p.status!=='stored'){p.status='stored';p.pos=point(dp.pos);p.carrierId=null;
    dp.stock[o.type]=(dp.stock[o.type]||0)+1;o.stored=Math.min(o.count,(Number(o.stored)||0)+1);}
   if(o.stored>=o.count)finish(s,o);
  }
  a.work=null;a.phase='idle';a.route=[];a.carrying=false;a.from=null;a.to=null;a.wait=0;a.trafficTile=null;a.traffic235Wait=0;
  s.jobs=s.jobs.filter(x=>x!==j);P().syncLegacy(s);return true;
 }
 return true;
}
function drawMap({ctx,proj,state:s,camera}){if(!ctx||!s||!proj)return;
 const z=data(s),scale=camera?.scale||1;
 for(const p of z.pallets){if(!['truck','staged','carried'].includes(p.status))continue;
  const o=orderFor(s,p);const pos=p.status==='truck'?o?.bay:p.pos;if(!pos)continue;
  const [sx,sy]=proj(pos[0]+.5+(p.serial%3-1)*.15,pos[1]+.5+(Math.floor(p.serial/3)%3-1)*.15,26);
  ctx.save();const sz=Math.max(4,7*scale);ctx.fillStyle=p.status==='carried'?'#f5c65d':'#ba834e';ctx.fillRect(sx-sz*.5,sy-sz*.55,sz,sz*.75);ctx.strokeStyle='#ffe8ad';ctx.lineWidth=1;ctx.strokeRect(sx-sz*.5,sy-sz*.55,sz,sz*.75);ctx.restore();
 }
}
const TXT={en:['Physical supplier pallets','Pallet jobs','Staged','Bay queue','Blocked routes','Real spare-part pallets share the warehouse job queue. Stock appears only after putaway.'],de:['Physische Lieferpaletten','Palettenaufträge','Bereitgestellt','Rampenwarteschlange','Blockierte Routen','Ersatzteilpaletten nutzen die Lagerauftragsliste. Bestand erst nach Einlagerung.'],pl:['Fizyczne palety dostawców','Zadania palet','W strefie odbioru','Kolejka ramp','Zablokowane trasy','Palety części korzystają z kolejki prac magazynu. Stan po odłożeniu.'],az:['Fiziki təchizatçı paletləri','Palet tapşırıqları','Gözləmədə','Rampa növbəsi','Bağlı yollar','Hissə paletləri anbar tapşırıq növbəsindədir. Ehtiyat yalnız yerləşdirildikdən sonra artır.'],ru:['Физические паллеты поставщиков','Задания паллет','В зоне приёмки','Очередь рамп','Заблокированные пути','Паллеты деталей используют очередь складских задач. Склад пополняется только после размещения.']};
function render(){const root=document.getElementById('dl234Cargo'),s=Q()?.state?.();if(!root||!s)return;const t=TXT[window.DocklineI18n?.getLanguage?.()]||TXT.en,z=data(s),d=P().db(s);
 root.textContent=`${t[0]} · ${t[1]} ${z.jobs.length} · ${t[2]} ${z.pallets.filter(p=>p.status==='staged').length} · ${t[3]} ${d.orders.filter(o=>o.supplier&&o.state==='bay-queue').length} · ${t[4]} ${Math.floor(z.congestion||0)}s. ${t[5]}`;
}
function bind(){const parent=document.getElementById('dl232Network');if(!parent||document.getElementById('dl234Cargo'))return;const p=document.createElement('p');p.id='dl234Cargo';p.className='subtext';p.setAttribute('role','status');parent.append(p);render();}
// Previous hook is supplier v2.3.2; physical v2.3.3 is intentionally replaced, not nested.
const baseTick=P().tick,baseDraw=P().drawMap,baseRender=P().render;
P().tick=tick;P().drawMap=args=>{baseDraw(args);drawMap(args);};P().render=()=>{baseRender();render();};
P().version234=true;
window.DocklineSupplier233={tick,advanceAgent,dispatch,data,version:'2.3.4'};
function manualComplete(agentId,jobId){
 const s=Q()?.state?.(),a=s?.agents?.find(a=>a.id===agentId),j=s?.jobs?.find(j=>j.id===jobId);
 if(!a||!j||j.kind!=='supplierPallet'||j.agentId!==a.id||!a.manual250?.carrying)return {ok:false,reason:'Supplier task ownership changed'};
 // The native supplier transaction must independently validate physical arrival,
 // even when called outside the driver UI. Never settle on pickup or with lifted forks.
 if(!Array.isArray(j.to)||Math.hypot(a.x-j.to[0],a.y-j.to[1])>.15||a.manual250.forkHeight!==0)
  return {ok:false,reason:'Pallet not physically lowered at the assigned destination'};
 const z=data(s),p=z.pallets.find(p=>p.id===j.palletId),o=p&&orderFor(s,p),dp=o&&depot(s,o);
 if(!p||p.status!=='carried'||p.carrierId!==a.id||!o)return {ok:false,reason:'Pallet ownership changed'};
 if(j.stage==='putaway'&&(!dp||usage(dp)>=capacity(dp)))return {ok:false,reason:'Stockroom full'};
 if(j.stage==='unload'&&z.pallets.some(other=>other!==p&&other.status==='staged'&&same(other.pos,j.to)))return {ok:false,reason:'Staging position occupied'};
 j.phase='dropping';j.elapsed=100;j.route=[];a.route=[];
 // Reuse the existing authoritative supplier completion, stock and payment logic.
 const hold=a.manual250;a.manual250=null;try{advanceAgent(a,0.01);}finally{a.manual250=hold;}return {ok:!s.jobs.includes(j)};
}
function manualRelease(agentId,jobId){const s=Q()?.state?.(),j=s?.jobs?.find(j=>j.id===jobId),a=s?.agents?.find(a=>a.id===agentId);
 if(a?.manual250?.carrying)return {ok:false,reason:'Carried pallets must use physical automation handback'};
 if(j&&a)abandon(s,j,a);return {ok:true};}

window.DocklineSupplier234={tick,advanceAgent,dispatch,data,manualComplete,manualRelease,version:'2.5.0'};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
})();

