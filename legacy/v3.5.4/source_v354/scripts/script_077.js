
/* Dockline v2.3.5 — shared tile traffic and supplier dock traffic control.
   Works on native state.agents / state.jobs. No phantom forklifts or item creation.
   All reservations are tile-local and resolved deterministically every simulation step. */
(()=>{'use strict';
const Q=()=>window.DocklineQA;
const key=p=>Array.isArray(p)?`${Math.round(p[0])},${Math.round(p[1])}`:'';
const point=a=>[Math.round(a.x),Math.round(a.y)];
const same=(a,b)=>key(a)===key(b);
const inside=(s,p)=>p[0]>=0&&p[1]>=0&&p[0]<s.w&&p[1]<s.h;
const neighbors=(s,p)=>[[p[0]-1,p[1]],[p[0]+1,p[1]],[p[0],p[1]-1],[p[0],p[1]+1]].filter(n=>inside(s,n));
const valid=(s,p,kind)=>inside(s,p)&&!!Q()?.supplierRoute?.(p,p,kind);
const stateData=s=>{s.traffic235 ||= {version:1,waits:0,reroutes:0,yields:0,deadlocks:0,bayQueueMax:0,appointments:{}};
 const t=s.traffic235;t.appointments ||= {};for(const k of ['waits','reroutes','yields','deadlocks','bayQueueMax'])if(!Number.isFinite(t[k]))t[k]=0;return t;};
const agentJob=(s,a)=>(s.jobs||[]).find(j=>j.id===a.work);
const moving=a=>!!a&&['forklift','agv','lift'].includes(a.kind);
const carrier=(s,a)=>moving(a)||!!(a?.kind==='worker'&&agentJob(s,a)?.kind==='supplierPallet');
function physicalConflict(s,a,dest){const dst=key(dest);return (s.agents||[]).find(o=>o.id!==a.id&&carrier(s,o)&&(
  key(point(o))===dst||key(o.trafficTile)===dst||key(o.traffic235Yield?.route?.[0])===dst&&o.traffic235Yield?.inTransit));}
function routesConflict(s,a,route){const blocked=new Set((s.agents||[]).filter(o=>o.id!==a.id&&carrier(s,o)).flatMap(o=>[key(point(o)),key(o.trafficTile)].filter(Boolean)));
 return (route||[]).some(p=>blocked.has(key(p)));}
// A weighted grid route that prefers real existing road/passing-lane geometry,
// avoids occupied tiles and intersection contention, and never crosses walls/racks.
function detour(s,a,destination,avoidAgents=true){const start=point(a),end=destination?.map(Math.round),kind=a.kind;
 if(!end||!valid(s,start,kind)||!valid(s,end,kind))return null;
 const blocked=new Set(avoidAgents?(s.agents||[]).filter(o=>o.id!==a.id&&carrier(s,o)).flatMap(o=>[key(point(o)),key(o.trafficTile)].filter(Boolean)):[]);
 const j=agentJob(s,a),cargo=window.DocklineSupplier234?.data?.(s)?.pallets||[],depots=window.DocklineParts231?.db?.(s)?.depots||[];
 for(const p of cargo)if(p.status==='staged'&&!depots.some(d=>same(d.pos,p.pos))&&!(j?.kind==='supplierPallet'&&j.stage==='putaway'&&j.palletId===p.id))blocked.add(key(p.pos));
 if(blocked.has(key(end)))return null;
 const dist=new Map([[key(start),0]]),prev=new Map(),queue=[{p:start,cost:0}],validCache=new Map();
 const pass=p=>{const k=key(p);if(!validCache.has(k))validCache.set(k,valid(s,p,kind));return validCache.get(k);};
 while(queue.length){queue.sort((a,b)=>a.cost-b.cost||key(a.p).localeCompare(key(b.p)));const {p,cost}=queue.shift(),k=key(p);
  if(cost>dist.get(k)+1e-7)continue;
  if(k===key(end)){const out=[p];for(let t=k;prev.has(t);){t=prev.get(t);out.push(t.split(',').map(Number));}return out.reverse();}
  for(const n of neighbors(s,p)){const nk=key(n);if(!pass(n)||blocked.has(nk))continue;
   const tile=s.grid?.[n[1]]?.[n[0]],junction=neighbors(s,n).filter(p=>pass(p)).length>=3;
   // Road and forklift drop-off are signed preferred passing lanes, not new fake tiles.
   const laneBonus=['road','forkdrop'].includes(tile)?-.17:0;
   const contested=(s.agents||[]).some(o=>o.id!==a.id&&carrier(s,o)&&same(o.route?.[0],n));
   const candidate=cost+1+laneBonus+(junction?.1:0)+(contested?.65:0);
   if(candidate<(dist.get(nk)??Infinity)-1e-7){dist.set(nk,candidate);prev.set(nk,k);queue.push({p:n,cost:candidate});}
  }
 }
 return null;
}
function syncRoute(s,a){const j=agentJob(s,a);if(j?.kind==='supplierPallet')j.route=(a.route||[]).map(p=>[...p]);}
function assignRoute(s,a,route){a.route=(route||[]).map(p=>[...p]);syncRoute(s,a);}
function priority(s,a){const j=agentJob(s,a),o=j?.kind==='supplierPallet'?window.DocklineParts231?.db?.(s)?.orders?.find(x=>x.id===j.orderId):null;
 return (o?.express?70:0)+(a.carrying?35:0)+((a.traffic235Wait||0)>=6?45:0)+(a.kind==='forklift'?10:0);
}
function sortAgents(s,agents){return [...agents].sort((a,b)=>priority(s,b)-priority(s,a)||a.id-b.id);}
function yieldRequest(s,requester,blocker){if(!blocker||blocker.manual250||blocker.traffic235Yield||!['forklift','worker'].includes(blocker.kind)||!carrier(s,blocker)||
 Math.abs(blocker.x-Math.round(blocker.x))>.04||Math.abs(blocker.y-Math.round(blocker.y))>.04)return false;
 const origin=point(blocker),roadOfRequester=new Set((requester.route||[]).map(key));roadOfRequester.add(key(point(requester)));
 const claimed=new Set((s.agents||[]).filter(o=>o.id!==blocker.id&&carrier(s,o)).flatMap(o=>[key(point(o)),key(o.trafficTile)].filter(Boolean)));
 // Back up along a real corridor to find a side spur. If no physical spur
 // exists, wait rather than teleport a blocked vehicle through a wall.
 const queue=[origin],prev=new Map([[key(origin),null]]),depth=new Map([[key(origin),0]]),options=[];
 for(let i=0;i<queue.length;i++){
  const p=queue[i],k=key(p),steps=depth.get(k);
  if(k!==key(origin)&&!roadOfRequester.has(k)&&!claimed.has(k)){
   const tile=s.grid[p[1]][p[0]],available=neighbors(s,p).filter(n=>valid(s,n,blocker.kind)).length;
   if(['floor','road','forkdrop','charge'].includes(tile)){
    const score=steps*9+(tile==='road'?0:tile==='forkdrop'?2:5)+(available<2?1:0)+
     ((p[0]===origin[0]||p[1]===origin[1])?8:0);
    options.push({p,score});
   }
  }
  if(steps>=14)continue;
  for(const n of neighbors(s,p)){const nk=key(n);if(prev.has(nk)||claimed.has(nk)||!valid(s,n,blocker.kind))continue;
   prev.set(nk,k);depth.set(nk,steps+1);queue.push(n);
  }
 }
 if(!options.length)return false;
 options.sort((a,b)=>a.score-b.score||key(a.p).localeCompare(key(b.p)));
 const best=options[0];const route=[];for(let k=key(best.p);k!==key(origin);k=prev.get(k))route.push(k.split(',').map(Number));route.reverse();
 blocker.trafficTile=null;
 blocker.traffic235Yield={requesterId:requester.id,origin,route,parking:best.p,
  originalRoute:(blocker.route||[]).map(p=>[...p]),heldGoal:agentJob(s,blocker)?.kind==='supplierPallet'?(agentJob(s,blocker)?.phase==='toPickup'?agentJob(s,blocker)?.from:agentJob(s,blocker)?.to):blocker.phase==='toStart'?blocker.from:blocker.to,
  stage:'moving',wait:0};
 // Original job stays assigned; physical movement to the passing tile is performed in preAdvance.
 stateData(s).yields++;return true;
}
function permit(s,a,dest,dt,skipRecovery=false){if(!carrier(s,a))return true;
 const t=stateData(s),j=agentJob(s,a),pallets=window.DocklineSupplier234?.data?.(s)?.pallets||[];
 const depots=window.DocklineParts231?.db?.(s)?.depots||[];
 const staged=pallets.find(p=>p.status==='staged'&&!depots.some(d=>same(d.pos,p.pos))&&same(p.pos,dest)&&!(j?.kind==='supplierPallet'&&j.stage==='putaway'&&j.palletId===p.id));
 const block=staged?{id:'PALLET-'+staged.id,kind:'pallet'}:physicalConflict(s,a,dest);
 // Existing AGV-versus-AGV passing-bay protocol remains authoritative.
 if(block&&['agv','lift'].includes(a.kind)&&['agv','lift'].includes(block.kind))return true;
 if(!block){a.traffic235Wait=0;a.traffic235Blocker=null;
  if(a.kind==='forklift'||a.kind==='worker')a.trafficTile=[...dest];return true;}
 t.waits+=dt;a.traffic235Wait=(a.traffic235Wait||0)+dt;a.traffic235Blocker=block.id;
 if(skipRecovery||Math.abs(a.x-Math.round(a.x))>.03||Math.abs(a.y-Math.round(a.y))>.03)return false;
 // Alternate geometry must exist; do not ghost through an occupied tile.
 const goal=j?.kind==='supplierPallet'?(j.phase==='toPickup'?j.from:j.to):a.phase==='toStart'?a.from:a.to;
 if(a.traffic235Wait>=1.5&&goal){const route=detour(s,a,goal,true);
  if(route?.length>1&&key(route[1])!==key(dest)){
   assignRoute(s,a,route.slice(1));a.traffic235Wait=0;a.traffic235Blocker=null;t.reroutes++;return false;
  }
 }
 if(a.traffic235Wait>=5.5){
  // Forklifts move out of each other's way on actual adjacent passing lanes.
  if(yieldRequest(s,a,block)||(['agv','lift'].includes(block.kind)&&Q()?.requestTrafficYield?.(a,block))){a.traffic235Wait=0;return false;}
  if(a.traffic235Wait>=12){t.deadlocks++;a.traffic235Wait=5.5;}
 }
 return false;
}
function preAdvance(s,a,dt){if(a.manual250)return false;const y=a.traffic235Yield;if(!y)return false;
 if(y.stage==='moving'){
  const dest=y.route[0];if(!dest){y.stage='parked';y.wait=0;a.trafficTile=null;return true;}
  if(!permit(s,a,dest,dt,true))return true;
  const dx=dest[0]-a.x,dy=dest[1]-a.y,d=Math.hypot(dx,dy),step=dt*(a.kind==='forklift'?1.25:1);
  if(d<=step+.001){a.x=dest[0];a.y=dest[1];y.route.shift();a.trafficTile=null;}else{a.x+=dx/d*step;a.y+=dy/d*step;}
  const z=window.DocklineSupplier234?.data?.(s);if(z){for(const p of z.pallets)if(p.carrierId===a.id)p.pos=[a.x,a.y];}
  return true;
 }
 const requester=(s.agents||[]).find(o=>o.id===y.requesterId),old=key(y.origin);
 if(requester&&[key(point(requester)),key(requester.trafficTile),...(requester.route||[]).map(key)].includes(old)&&y.wait<28){y.wait+=dt;return true;}
 const goal=y.heldGoal;
 if(goal){const route=detour(s,a,goal,true);if(!route)return true;assignRoute(s,a,route.slice(1));}
 else assignRoute(s,a,y.originalRoute||[]);
 a.traffic235Yield=null;a.trafficTile=null;a.traffic235Wait=0;a.traffic235Blocker=null;return true;
}
// Multiple pallets may be in a receiving bay, but no two staged pallets may
// claim a single storage tile. This is also checked against in-flight reservations.
function stageTile(s,bay,palletId,jobId){if(!bay)return null;const c=window.DocklineSupplier234,existing=c?.data?.(s)?.pallets||[],claimed=new Set();
 for(const p of existing)if(p.id!==palletId&&p.status==='staged'&&Array.isArray(p.pos))claimed.add(key(p.pos));
 for(const j of s.jobs||[])if(j.id!==jobId&&j.kind==='supplierPallet'&&j.stage==='unload'&&j.to)claimed.add(key(j.to));
 const depots=window.DocklineParts231?.db?.(s)?.depots||[],options=[];for(let dx=-3;dx<=3;dx++)for(let dy=-3;dy<=3;dy++){
  const p=[bay[0]+dx,bay[1]+dy],md=Math.abs(dx)+Math.abs(dy);if(md===0||md>4||!inside(s,p)||claimed.has(key(p))||depots.some(d=>same(d.pos,p)))continue;
  const tile=s.grid?.[p[1]]?.[p[0]];
  if(!['floor','road','forkdrop'].includes(tile))continue;
  if(!Q()?.supplierRoute?.(bay,p,'worker')?.length)continue;
  // Avoid a parked vehicle, machinery position, or critical inbound door.
  if((s.agents||[]).some(a=>moving(a)&&same(point(a),p)))continue;
  options.push({p,score:md*10+(tile==='road'?6:0)+(tile==='forkdrop'?8:0)});
 }
 options.sort((a,b)=>a.score-b.score||key(a.p).localeCompare(key(b.p)));return options[0]?.p||null;
}
function dockQueue(s,order){const d=window.DocklineParts231?.db?.(s),c=d?.supplier234;
 const q=(d?.orders||[]).filter(o=>o.supplier&&o.state==='bay-queue');
 stateData(s).bayQueueMax=Math.max(stateData(s).bayQueueMax,q.length);
 return q.sort((a,b)=>((b.express?24:0)+Math.min(120,(Number(b.bayWait)||0)*.22))-((a.express?24:0)+Math.min(120,(Number(a.bayWait)||0)*.22))||a.id-b.id)[0]?.id===order.id;
}
function chooseBay(s,o,occupied){const docks=[];for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++)if(s.grid[y][x]==='inbound')docks.push([x,y]);
 const t=stateData(s),d=window.DocklineParts231?.db?.(s),pallets=d?.supplier234?.pallets||[],dp=d?.depots?.find(x=>x.id===o.depotId);
 const options=docks.filter(b=>!occupied.has(key(b))&&!(s.vehicles||[]).some(v=>v.dock===key(b)&&v.phase!=='gone')&&
  pallets.filter(p=>p.status==='staged'&&same((d.orders||[]).find(x=>x.id===p.orderId)?.bay,b)).length<4)
  .map(b=>({b,score:(pallets.filter(p=>p.status==='staged'&&same((d.orders||[]).find(x=>x.id===p.orderId)?.bay,b)).length*12)+
    (dp?Math.abs(dp.pos[0]-b[0])+Math.abs(dp.pos[1]-b[1]):0)+
    ((s.jobs||[]).filter(j=>j.kind==='dockUnload'&&s.deliveries?.some(v=>v.id===j.deliveryId&&v.dock===key(b))).length*8)}))
  .sort((a,b)=>a.score-b.score||key(a.b).localeCompare(key(b.b)));
 const best=options[0]?.b||null;
 t.appointments[o.id]={bay:best?key(best):null,waitingSince:Math.max(0,Number(o.bayWait)||0),priority:o.express?'express':'standard',status:best?'assigned':'waiting'};
 if(Object.keys(t.appointments).length>140){for(const id of Object.keys(t.appointments))if(['delivered','failed','cancelled'].includes(d?.orders?.find(o=>String(o.id)===id)?.state)||!d?.orders?.some(o=>String(o.id)===id)){delete t.appointments[id];if(Object.keys(t.appointments).length<=100)break;}}
 return best;
}
const TXT={en:['Dock traffic','Forklift waits','Reroutes','Passing-bay yields','Bay queue','No available unloading bay'],de:['Rampenverkehr','Staplerwartezeit','Umleitungen','Ausweichmanöver','Rampenwarteschlange','Keine freie Entladerampe'],pl:['Ruch przy rampach','Oczekiwanie wózków','Objazdy','Ustępowanie miejsca','Kolejka ramp','Brak wolnej rampy'],az:['Rampa hərəkəti','Yükləyici gözləməsi','Alternativ yollar','Yol vermə','Rampa növbəsi','Boş boşaltma rampası yoxdur'],ru:['Движение у рамп','Ожидание погрузчиков','Объезды','Уступили дорогу','Очередь рамп','Нет свободной рампы']};
const STATUS={
 en:['Arriving at dock','Departing','Queued for dock','Unloading','Putting away','Awaiting stockroom','In transit','Delivered','Dock schedule'],
 de:['Anfahrt zur Rampe','Abfahrt','Wartet auf Rampe','Entladen','Einlagern','Wartet auf Lagerplatz','Unterwegs','Geliefert','Rampenplan'],
 pl:['Podjazd do rampy','Odjazd','Czeka na rampę','Rozładunek','Rozmieszczanie','Czeka na magazyn','W drodze','Dostarczono','Harmonogram ramp'],
 az:['Rampaya yaxınlaşır','Ayrılır','Rampa növbəsində','Boşaltma','Yerləşdirmə','Anbar yeri gözləyir','Yoldadır','Çatdırılıb','Rampa cədvəli'],
 ru:['Подъезжает к рампе','Выезд','Ожидает рампу','Разгрузка','Размещение','Ожидает склад','В пути','Доставлено','График рамп']};
function phaseName(o,lang){const z=STATUS[lang]||STATUS.en;return ({'approaching-bay':z[0],'bay-queue':z[2],unloading:z[3],putaway:z[4],'needs-stockroom':z[5],'supplier-transit':z[6],delivered:z[7]})[o.state]||o.state;}
function drawMap({ctx,proj,state:s,camera}){
 if(!ctx||!s||!proj)return;
 const orders=window.DocklineParts231?.db?.(s)?.orders||[],sc=camera?.scale||1;
 const lang=window.DocklineI18n?.getLanguage?.()||'en',labels=STATUS[lang]||STATUS.en;
 for(const o of orders.filter(o=>o.supplier&&o.bay&&(['approaching-bay','unloading','putaway','needs-stockroom'].includes(o.state)||o.departing&&o.bayDeparture<12))){
  const bay=o.bay,side=bay[0]===0?[-1,0]:bay[0]===s.w-1?[1,0]:bay[1]===0?[0,-1]:[0,1];
  const app=o.state==='approaching-bay',depart=!!o.departing&&o.bayDeparture<12;
  const progress=app?Math.min(1,(Number(o.dockApproach)||0)/12):depart?Math.min(1,(Number(o.bayDeparture)||0)/12):1;
  const distance=app?1.45+(1-progress)*4.3:depart?1.45+progress*4.3:1.45;
  const bx=bay[0]+.5+side[0]*distance,by=bay[1]+.5+side[1]*distance;
  const [x,y]=proj(bx,by,12),w=17*sc,h=10*sc;
  ctx.save();ctx.globalAlpha=.95;
  ctx.fillStyle='#0b202f';ctx.beginPath();ctx.ellipse(x,y+5*sc,w*1.2,h*.8,0,0,2*Math.PI);ctx.fill();
  ctx.fillStyle=o.express?'#f0b34f':'#409abb';ctx.strokeStyle='#c5edfa';ctx.lineWidth=1.1*sc;
  ctx.beginPath();ctx.moveTo(x-w,y-h*.25);ctx.lineTo(x-w*.2,y-h*.85);ctx.lineTo(x+w,y-h*.1);ctx.lineTo(x+w*.2,y+h*.55);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#e3f3ed';ctx.fillRect(x+w*.1,y-h*.42,w*.34,h*.32);
  ctx.font=`bold ${Math.max(8,10*sc)}px sans-serif`;ctx.fillStyle='#f6f2d3';ctx.textAlign='center';ctx.fillText(`#${o.id} ${app?Math.ceil(12-(o.dockApproach||0))+'s':depart?labels[1]:o.unloaded+'/'+o.count}`,x,y-h*1.45);
  ctx.restore();
 }
 // Subtle staging position markings: only existing floor tiles, not extra slots.
 const pallets=window.DocklineSupplier234?.data?.(s)?.pallets||[];
 for(const p of pallets.filter(p=>p.status==='staged')){if(!p.pos)continue;const [x,y]=proj(p.pos[0]+.5,p.pos[1]+.5,5);
  ctx.save();ctx.strokeStyle='#f3b84b88';ctx.lineWidth=Math.max(1,sc);ctx.setLineDash([3*sc,3*sc]);ctx.strokeRect(x-9*sc,y-5*sc,18*sc,10*sc);ctx.restore();
 }
}
function render(){const s=Q()?.state?.(),node=document.getElementById('dl235Traffic');if(!s||!node)return;const t=stateData(s),l=TXT[window.DocklineI18n?.getLanguage?.()]||TXT.en,orders=window.DocklineParts231?.db?.(s)?.orders||[];
 const waiting=orders.filter(o=>o.supplier&&o.state==='bay-queue').length;
 node.textContent=`${l[0]} · ${l[1]} ${Math.floor(t.waits)}s · ${l[2]} ${t.reroutes} · ${l[3]} ${t.yields} · ${l[4]} ${waiting}`;
 const lang=window.DocklineI18n?.getLanguage?.()||'en',active=orders.filter(o=>o.supplier&&!['delivered','failed','cancelled'].includes(o.state));
 const progress=document.getElementById('dl232Progress');if(progress)progress.textContent=active.slice(0,5).map(o=>`#${o.id} ${o.supplier}: ${o.type} · ${phaseName(o,lang)} ${o.state==='approaching-bay'?Math.ceil(12-(o.dockApproach||0))+'s':o.state==='supplier-transit'?Math.ceil(o.remaining)+'s':o.stored+'/'+o.count}`).join(' | ')||'—';
 const details=document.getElementById('dl235Schedule');if(details){const sum=details.querySelector('summary');if(sum)sum.textContent=(STATUS[lang]||STATUS.en)[8];
  const entry=details.querySelector('.dl235-entries');if(entry)entry.textContent=active.slice(0,8).map(o=>`#${o.id} ${o.supplier} · ${phaseName(o,lang)} · ${o.bay?o.bay.join(', '):'—'} · ${o.stored}/${o.count}`).join('  |  ')||'—';}

}
function bind(){const p=document.getElementById('dl234Cargo');if(!p||document.getElementById('dl235Traffic'))return;const n=document.createElement('p');n.className='subtext';n.id='dl235Traffic';n.setAttribute('role','status');p.after(n);const d=document.createElement('details');d.id='dl235Schedule';d.className='dl235-schedule';const sum=document.createElement('summary');sum.textContent='Dock schedule';const entry=document.createElement('p');entry.className='dl235-entries subtext';d.append(sum,entry);n.after(d);render();}
window.DocklineTraffic235={stateData,sortAgents,permit,preAdvance,detour,stageTile,chooseBay,dockQueue,render,drawMap,version:'2.3.5'};
if(window.DocklineParts231?.drawMap){const oldDraw=window.DocklineParts231.drawMap;window.DocklineParts231.drawMap=function(args){oldDraw.apply(this,arguments);drawMap(args);};}
if(window.DocklineParts231?.render){const oldRender=window.DocklineParts231.render;window.DocklineParts231.render=function(){const value=oldRender.apply(this,arguments);render();return value;};}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
})();

