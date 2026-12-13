
/* Dockline v6.30 — per-site physical cargo on navigable upper floors.
 * A single source carton keeps its identity throughout relocation. Orders consume
 * its units once, at the pick station; only outbound packages enter truck loading.
 */
(()=>{'use strict';
const Q=()=>window.DocklineQA,A=()=>window.DocklineArchitecture;
const PRICE=24800,CAP=16,POWER_RATE=.025;
const KEY=(p)=>p.join(','),money=n=>'€'+Math.round(n).toLocaleString('en-US');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function state(){return Q()?.state?.()||null;}
function data(s=state()){
 if(!s)return null;
 if(!s.vertical||typeof s.vertical!=='object'||Array.isArray(s.vertical))s.vertical={version:1,carriers:[],jobs:[],done:0,up:0,picked:0,energy:0,history:[]};
 const d=s.vertical;
 for(const p of ['carriers','jobs','history'])if(!Array.isArray(d[p]))d[p]=[];
 d.nextId=Math.max(1,Number(d.nextId)||1);d.version=1;d.elapsed=Number(d.elapsed)||0;d.liftReservations||={};
 return d;
}
function objects(z,type){return A()?.floor(z)?.objects.filter(o=>!type||o.type===type)||[];}
function boxes(){return state()?.boxes||[];}
function boxFor(id){return boxes().find(b=>b.id===id);}
function verticalConnector(o){return ['freightLift','verticalConveyor'].includes(o?.type);}
function floorConnectors(z){return objects(z).filter(verticalConnector);}
function pointNear(o,z){const opts=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[o.x+dx,o.y+dy,z]).filter(p=>A().passable(...p));return opts;}
function candidatePoints(b){const rack=String(b.location?.rack||'').split(',').map(Number);
 if(rack.length!==2||!Number.isInteger(rack[0])||!Number.isInteger(rack[1]))return [];
 return [[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[rack[0]+dx,rack[1]+dy,1]).filter(p=>A().passable(...p));
}
function cargoNeighbors(p){const [x,y,z]=p,ns=[];
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const v=[x+dx,y+dy,z];if(A().passable(...v))ns.push(v);}
 for(const target of [z-1,z+1]){
  if(target<1||target>A().allowedFloors())continue;
  const upper=Math.max(z,target),connector=objects(upper).find(o=>o.x===x&&o.y===y&&verticalConnector(o));
  if(connector&&A().passable(x,y,target))ns.push([x,y,target]);
 }return ns;
}
function cargoRoute(from,to){if(!from||!to||!A()?.passable(...from)||!A()?.passable(...to))return null;
 const queue=[from],prev=new Map([[KEY(from),null]]),last=KEY(to);
 for(let i=0;i<queue.length;i++){
  const cur=queue[i],k=KEY(cur);if(k===last){const path=[];for(let u=k;u!=null;u=prev.get(u))path.push(u.split(',').map(Number));return path.reverse();}
  for(const n of cargoNeighbors(cur)){const nk=KEY(n);if(prev.has(nk))continue;prev.set(nk,k);queue.push(n);}
 }return null;
}
function closest(from,candidates){let best=null;for(const pt of candidates){const path=cargoRoute(from,pt);if(path&&(!best||path.length<best.path.length))best={pt,path};}return best;}
function rackById(id){for(let z=2;z<=A().allowedFloors();z++){const o=objects(z,'cargoRack').find(o=>o.id===id);if(o)return {...o,z};}return null;}
function busyRack(id){return boxes().filter(b=>b.upperLocation?.rackId===id&&['upperStored','upperReserved'].includes(b.status)).length+data().jobs.filter(j=>j.kind==='up'&&j.targetRackId===id).length;}
function freeRack(z){return objects(z,'cargoRack').map(o=>({...o,z,available:CAP-busyRack(o.id)})).filter(o=>o.available>0);}
function firstGroundSource(){return boxes().filter(b=>b.status==='stored'&&!b.unknown&&b.qty>0&&!b.isPickPackage&&candidatePoints(b).length);}
function stations(z,type){return objects(z,type).filter(o=>A().passable(o.x,o.y,z));}
function canDispatch(){return state()?.grid?.some(row=>row.includes('outbound'));}
function groundDocks(){const s=state();const pts=[];for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++)if(s.grid[y][x]==='outbound')for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const p=[x+dx,y+dy,1];if(A().passable(...p))pts.push(p);}return pts;}
function suitableCarrier(stops){const d=data();for(const c of d.carriers.filter(c=>!c.jobId&&c.battery>=8)){
  const initial=closest(c.pos,stops[0]);if(!initial)continue;let cur=initial.pt,good=true;
  for(const ps of stops.slice(1)){const leg=closest(cur,ps);if(!leg){good=false;break;}cur=leg.pt;}
  if(good)return c;
 }return null;
}
function validateUp(b,z,rackId){
 if(!b||b.status!=='stored'||b.unknown||b.qty<1||b.isPickPackage)return {ok:false,error:'Only known, available cartons in ground racks can be transferred.'};
 const rack=rackById(rackId);
 if(!rack||rack.z!==z||busyRack(rack.id)>=CAP)return {ok:false,error:'Destination upper rack is missing or full.'};
 const from=candidatePoints(b),to=pointNear(rack,z);
 if(!from.length||!to.length||!from.some(p=>to.some(q=>cargoRoute(p,q))))return {ok:false,error:'No freight elevator or conveyor path connects this ground rack to the upper rack.'};
 if(!data().carriers.length)return {ok:false,error:'Buy a freight AGV first.'};
 return {ok:true,from,to,rack};
}
function queueUp(boxId,z,rackId){const b=boxFor(+boxId),check=validateUp(b,+z,+rackId);if(!check.ok)return check;
 const d=data(),job={id:d.nextId++,kind:'up',boxId:b.id,targetFloor:+z,targetRackId:+rackId,stage:0,from:check.from,to:check.to,carrierId:null,route:[],createdDay:state().day};
 // One carton remains in its ground-floor shelf until its carrier picks it up.
 b.status='verticalQueuedUp';d.jobs.push(job);Q()?.persist?.();renderPanel();return {ok:true,jobId:job.id};
}

function relocateUpper(boxId,z,rackId){
 const b=boxFor(+boxId),target=rackById(+rackId);
 if(!b||b.status!=='upperStored'||!b.upperLocation)return {ok:false,error:'Select an available upstairs carton'};
 if(!target||target.z!==+z||target.id===b.upperLocation.rackId||busyRack(target.id)>=CAP)return {ok:false,error:'Choose a different upper rack with capacity'};
 const origin=rackById(b.upperLocation.rackId),from=origin&&pointNear(origin,origin.z),to=pointNear(target,target.z);
 if(!from?.length||!to?.length||!from.some(p=>to.some(q=>cargoRoute(p,q))))return {ok:false,error:'A connected freight lift or conveyor route is required'};
 if(!data().carriers.length)return {ok:false,error:'Buy a freight AGV first'};
 const d=data(),job={id:d.nextId++,kind:'relocate',boxId:b.id,targetFloor:+z,targetRackId:target.id,stage:0,from,to,carrierId:null,route:[]};
 b.status='upperReserved';d.jobs.push(job);Q()?.persist?.();renderPanel();return {ok:true,jobId:job.id};
}

function preparePick(b,qty){if(!b||b.status!=='upperStored'||!b.upperLocation||b.unknown||qty<1||qty>b.qty)return {ok:false,error:'Insufficient upstairs unreserved stock'};
 const rack=rackById(b.upperLocation.rackId),z=b.upperLocation.floor;
 if(!rack||!stations(z,'upperPick').length||!stations(z,'upperPack').length||!groundDocks().length)return {ok:false,error:'Install upstairs pick and pack stations and a ground outbound dock.'};
 const pickup=pointNear(rack,z),pick=stations(z,'upperPick').map(o=>[o.x,o.y,z]),pack=stations(z,'upperPack').map(o=>[o.x,o.y,z]),out=groundDocks();
 if(!pickup.length||!pick.length||!pack.length||!out.length)return {ok:false,error:'Incomplete cargo corridor.'};
 let found=null;
 for(const start of pickup){const one=closest(start,pick);if(!one)continue;const two=closest(one.pt,pack);if(!two)continue;const three=closest(two.pt,out);if(!three)continue;const score=one.path.length+two.path.length+three.path.length;if(!found||score<found.score)found={stops:[[start],[one.pt],[two.pt],[three.pt]],score};}
 if(!found)return {ok:false,error:'No continuous freight route from upstairs storage through picking, packing, and ground dispatch.'};
 if(!data().carriers.length)return {ok:false,error:'Buy a freight AGV first.'};
 return {ok:true,stops:found.stops,qty};
}
function reservePick(b,qty,orderId){const ready=preparePick(b,qty);if(!ready.ok)return ready;
 b.status='upperReserved';b.orderId=orderId;
 const d=data(),j={id:d.nextId++,kind:'pick',boxId:b.id,pickQty:qty,orderId,stage:0,stops:ready.stops,carrierId:null,route:[],packageId:null,createdDay:state().day};d.jobs.push(j);
 Q()?.persist?.();renderPanel();return {ok:true,jobId:j.id};
}
function buyCarrier(){const s=state(),d=data(),z=2;
 if(A().allowedFloors()<2||!floorConnectors(2).length)return {ok:false,error:'Build level 2 and a freight elevator/conveyor first.'};
 if(window.DocklineFinance?.canInvest?.()===false)return {ok:false,error:'Finance restricts new capital spending.'};
 if(s.cash<PRICE)return {ok:false,error:'Need '+money(PRICE)};
 if(d.carriers.length>=12)return {ok:false,error:'Maximum 12 freight AGVs per warehouse'};
 const connector=floorConnectors(2).find(o=>A().passable(o.x,o.y,1));if(!connector)return {ok:false,error:'Freight connector must align with accessible ground floor.'};
 s.cash-=PRICE;s.expenses+=PRICE;window.DocklineFinance?.tagCapex?.(PRICE,Q().currentSiteId(),'warehouse.freightAGV','Multi-floor freight AGV acquired');
 const c={id:d.nextId++,pos:[connector.x,connector.y,1],battery:100,jobId:null,route:[],serviceRemaining:0};d.carriers.push(c);Q()?.persist?.();renderPanel();return {ok:true,id:c.id};
}
function assign(j,c){const targets=['up','relocate'].includes(j.kind)?[j.from,j.to]:j.stops;
 const first=closest(c.pos,targets[0]);if(!first)return false;
 j.carrierId=c.id;c.jobId=j.id;j.stage=0;c.route=first.path.slice(1);c.serviceRemaining=0;c.travelProgress=0;return true;
}
function afterStage(j,c){const d=data(),s=state(),b=boxFor(j.boxId),oldStatus=b?.status,oldStage=j.stage;if(!b){d.jobs=d.jobs.filter(x=>x!==j);c.jobId=null;return;}
 if(j.kind==='up'||j.kind==='relocate'){
  if(j.stage===0){b.status='verticalTransit';j.stage=1;}
  else if(j.stage===1){b.status='upperStored';b.location=null;b.target=null;b.upperLocation={floor:j.targetFloor,rackId:j.targetRackId};b.orderId=null;d.up++;window.DocklineCoop218?.commit?.({id:b.id,status:b.status,previous:oldStatus,kind:j.kind,x:c.pos[0],y:c.pos[1],floor:c.pos[2],jobId:j.id});finish(j,c,'Carton #'+b.id+' moved to level '+j.targetFloor);return;}
 }else{
  if(j.stage===0){j.stage=1;}
  else if(j.stage===1){
   const taken=Math.min(j.pickQty,b.qty);if(taken<=0){finish(j,c,'Carton exhausted');return;}
   const unit=(b.gross-.6)/Math.max(1,b.qty);b.qty-=taken;b.gross=Math.max(.6,Math.round((b.qty*unit+.6)*10)/10);
   if(b.qty>0){b.status='upperStored';b.orderId=null;}else{b.status='depleted';b.upperLocation=null;b.orderId=null;}
   const pkg={id:s.nextId++,sku:b.sku,qty:taken,gross:Math.round((taken*unit+.6)*10)/10,status:'verticalTransit',location:null,target:null,orderId:j.orderId,deliveryId:null,isPickPackage:true,sourceBoxId:b.id,upperTransit:true};s.boxes.push(pkg);
   j.packageId=pkg.id;d.picked+=taken;Q()?.progressOrderStage?.(j.orderId,'pick');j.stage=2;
  }else if(j.stage===2){Q()?.progressOrderStage?.(j.orderId,'pack');j.stage=3;}
  else if(j.stage===3){const pkg=boxFor(j.packageId);if(pkg){pkg.status='atOutbound';pkg.upperTransit=false;Q()?.scheduleOutboundTruck?.(j.orderId);}window.DocklineCoop218?.commit?.({id:pkg?.id||j.boxId,status:pkg?.status||'atOutbound',previous:oldStatus,kind:j.kind,x:c.pos[0],y:c.pos[1],floor:c.pos[2],jobId:j.id});finish(j,c,'Upper order #'+j.orderId+' package staged at outbound dock');return;}
 }
 window.DocklineCoop218?.commit?.({id:j.packageId||j.boxId,status:boxFor(j.packageId)?.status||b.status,previous:oldStatus,kind:j.kind,x:c.pos[0],y:c.pos[1],floor:c.pos[2],jobId:j.id,stage:oldStage});
 const target=(['up','relocate'].includes(j.kind)?[j.from,j.to]:j.stops)[j.stage];
 const next=closest(c.pos,target||[]);
 if(!next){j.blocked='Route obstructed after stage '+j.stage;c.jobId=null;j.carrierId=null;return;}
 c.route=next.path.slice(1);c.serviceRemaining=18;
}
function finish(j,c,detail){const d=data();d.jobs=d.jobs.filter(k=>k!==j);d.done++;c.jobId=null;c.route=[];c.serviceRemaining=0;d.history.unshift({day:state().day,detail});d.history=d.history.slice(0,16);Q()?.persist?.();}
function tick(dt){const s=state(),d=data();if(!s?.running)return;window.DocklineIndustrial?.beforeVertical?.(dt);
 d.elapsed+=dt;const rate=d.carriers.length*POWER_RATE*dt/60*(window.DocklineIndustrial?.powerFactor?.()||1);
 d.energy=(d.energy||0)+rate;
 if(d.energy>=1){const paid=Math.floor(d.energy*100)/100;d.energy-=paid;s.cash-=paid;s.expenses+=paid;window.DocklineFinance?.tagExpense?.(paid,Q()?.currentSiteId?.(),'warehouse.freight.energy','Multi-floor freight electricity');}
 window.DocklineIndustrial?.orderJobs?.(d.jobs);for(const j of d.jobs){if(j.carrierId!=null)continue;
  const stops=['up','relocate'].includes(j.kind)?[j.from,j.to]:j.stops;
  const c=suitableCarrier(stops);if(c)assign(j,c);
 }
 for(const c of d.carriers){const j=d.jobs.find(j=>j.id===c.jobId);
  if(!j){c.jobId=null;const charge=objects(c.pos[2],'cargoCharge').map(o=>[o.x,o.y,c.pos[2]]);
   const onCharger=charge.some(p=>KEY(p)===KEY(c.pos));
   if(onCharger)c.battery=Math.min(100,c.battery+dt*.45);
   else if(c.battery<40&&charge.length){const p=closest(c.pos,charge);if(p?.path)c.route=p.path.slice(1);}
   if(c.route?.length){const n=c.route.shift();c.pos=n;c.battery=Math.max(0,c.battery-.06);}
   continue;
  }
  if(c.chargeMode){
   const charger=objects(c.pos[2],'cargoCharge').some(o=>o.x===c.pos[0]&&o.y===c.pos[1]);
   if(charger&&c.route.length===0){c.battery=Math.min(100,c.battery+dt*.65);j.blocked='Charging · '+Math.round(c.battery)+'%';
    if(c.battery>=80){c.chargeMode=false;j.blocked=null;const resume=c.resumeRoute||[];delete c.resumeRoute;
     const reconnect=resume.length?cargoRoute(c.pos,resume[0]):[c.pos];c.route=reconnect?reconnect.slice(1).concat(resume.slice(1)):resume;
    }continue;
   }
  }else if(c.battery<12){
   const charging=[];for(let z=1;z<=A().allowedFloors();z++)for(const o of objects(z,'cargoCharge'))charging.push([o.x,o.y,z]);
   const destination=closest(c.pos,charging);
   if(destination){c.resumeRoute=[...c.route];c.route=destination.path.slice(1);c.chargeMode=true;j.blocked='Travelling to freight charging dock';}
   else if(s.cash>=850){s.cash-=850;s.expenses+=850;window.DocklineFinance?.tagExpense?.(850,Q()?.currentSiteId?.(),'warehouse.freight.recovery','Emergency freight AGV battery recovery');c.battery=65;j.blocked='Emergency battery serviced';}
   else{j.blocked='AGV battery empty: install charger or fund emergency recovery';continue;}
  }
  if(c.serviceRemaining>0){c.serviceRemaining-=dt;continue;}
  let budget=Math.min((c.travelProgress||0)+dt*1.3*(window.DocklineIndustrial?.travelFactor?.()||1)*(window.DocklineHQ?.speedMultiplier?.()||1),80),guard=70;
  while(c.route.length&&budget>0&&guard-->0){const next=c.route[0],vertical=next[2]!==c.pos[2],at=vertical?3:1,belt=objects(c.pos[2],'cargoBelt').some(o=>o.x===next[0]&&o.y===next[1]);
   const spent=at/(belt?1.8:1);if(budget<spent)break;
   if(!window.DocklineIndustrial?.beforeMove?.(c,next,d.elapsed) && window.DocklineIndustrial) {
    window.DocklineIndustrial?.detour?.(c,next,cargoNeighbors,cargoRoute,d.elapsed);j.blocked='Industrial traffic control / elevator downtime';break;}
   if(vertical){const upper=Math.max(next[2],c.pos[2]);const slot=upper+':'+next[0]+','+next[1],res=d.liftReservations[slot];if(res&&res.carrierId!==c.id&&res.until>d.elapsed)break;d.liftReservations[slot]={carrierId:c.id,until:d.elapsed+4.5};}
   c.pos=[...next];c.route.shift();budget-=spent;c.battery=Math.max(0,c.battery-(vertical?.3:.045));
  }
  c.travelProgress=Math.min(3,budget);if(!c.route.length){const labor=window.DocklineUpperLabor211?.gate?.(j,c);if(labor?.waiting){j.blocked=labor.reason;continue;}j.blocked=null;afterStage(j,c);}
 }
}
function validateLayout(){const d=data();if(!d)return true;
 for(const b of boxes())if(['upperStored','upperReserved'].includes(b.status)){
  const rack=rackById(b.upperLocation?.rackId);if(!rack||rack.z!==b.upperLocation.floor||busyRack(rack.id)>CAP)return false;
 }
 for(const j of d.jobs){const b=boxFor(j.boxId);if(!b)return false;
  const points=['up','relocate'].includes(j.kind)?[j.from,j.to]:j.stops;
  for(let i=1;i<points.length;i++)if(!points[i-1].some(a=>points[i].some(c=>cargoRoute(a,c))))return false;
 }
 return true;
}
function objectBusy(id){if(boxes().some(b=>b.upperLocation?.rackId===id&&['upperStored','upperReserved'].includes(b.status)))return true;
 const d=data();if(d.jobs.length){const all=[2,3].flatMap(z=>objects(z));const o=all.find(o=>o.id===id);if(o&&['freightLift','verticalConveyor','cargoRack','upperPick','upperPack'].includes(o.type))return true;}
 return false;
}
function drawCarriers({ctx,camera,proj},z){const d=data();for(const c of d.carriers.filter(c=>c.pos[2]===z)){
  const [x,y]=proj(c.pos[0]+.5,c.pos[1]+.5,18),radius=Math.max(5,10*camera.scale);
  ctx.save();ctx.fillStyle='#c1f782';ctx.shadowColor='#b7ef7b';ctx.shadowBlur=12;ctx.beginPath();ctx.ellipse(x,y,radius,radius*.63,0,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#223a39';ctx.font=`bold ${Math.max(9,10*camera.scale)}px system-ui`;ctx.fillText('F'+c.id,x-radius*.5,y+3);ctx.fillStyle='#e2f5cf';ctx.font=`${Math.max(9,10*camera.scale)}px system-ui`;ctx.fillText(c.jobId?'📦':'⚡',x+radius,y-5);ctx.restore();
 }
 for(const b of boxes().filter(b=>b.upperLocation?.floor===z&&['upperStored','upperReserved'].includes(b.status))){const rack=rackById(b.upperLocation.rackId);if(!rack)continue;const [x,y]=proj(rack.x+.5,rack.y+.5,30);ctx.save();ctx.fillStyle='#f6df99';ctx.fillRect(x-5*camera.scale,y-10*camera.scale,10*camera.scale,7*camera.scale);ctx.restore();}
}
function drawUpper(args){drawCarriers(args,args.level);}
function drawGround(args){drawCarriers(args,1);}
function renderPanel(){const node=document.getElementById('verticalLogistics');if(!node)return;const s=state(),d=data(),z=A().activeFloor(),racks=[2,3].flatMap(f=>objects(f,'cargoRack').map(o=>({...o,z:f}))),source=firstGroundSource(),up=boxes().filter(b=>b.status==='upperStored'),active=d.jobs;
 node.innerHTML=`<div class="vertical-panel"><h3>📦 Multi-Floor Logistics · v6.32</h3><p class="hint">Physical stock transfers, upstairs racks, picking and packing, freight AGVs and industrial lift routing. Existing truck loading is still required for dispatch.</p>
 <div class="architecture-compact"><div><strong>${up.reduce((n,b)=>n+b.qty,0)}</strong><span>Upper items</span></div><div><strong>${racks.reduce((n,r)=>n+CAP-busyRack(r.id),0)}</strong><span>Free rack slots</span></div><div><strong>${active.length}</strong><span>Active jobs</span></div><div><strong>${d.done}</strong><span>Completed</span></div></div>
 <div class="split"><span>Freight AGVs</span><strong>${d.carriers.length}</strong></div><button type="button" class="small" id="verticalBuy">+ Freight AGV · ${money(PRICE)}</button>
 <p class="hint">Build tools on an upper floor: ▥ cargo rack, ⬍ freight elevator or ⇵ vertical conveyor, ◇ picking station, ▣ packing station, ═ powered conveyor, and ϟ charging dock. Freight connections must align with accessible lower-floor cells.</p>
 <div class="vertical-control"><strong>Store real cartons upstairs</strong><select id="verticalSource"><option value="">Choose ground-rack carton</option>${source.slice(0,65).map(b=>`<option value="${b.id}">#${b.id} ${esc(b.sku)} · ${b.qty} items</option>`).join('')}</select>
 <select id="verticalDestination"><option value="">Choose available upper rack</option>${racks.filter(r=>busyRack(r.id)<CAP).map(r=>`<option value="${r.z}:${r.id}">L${r.z} Rack #${r.id} · ${CAP-busyRack(r.id)}/${CAP} free</option>`).join('')}</select><button type="button" class="small" id="verticalStore">Queue floor transfer</button></div>
 <div class="vertical-control"><strong>Upper storage & outbound picking</strong>${up.slice(0,18).map(b=>`<div class="item"><span>#${b.id} ${esc(b.sku)} · ${b.qty} items · L${b.upperLocation?.floor}</span><button class="small" data-vertical-pick="${b.id}">Pick 1</button><button class="small" data-vertical-move="${b.id}">Move rack</button></div>`).join('')||'<p class="hint">No upstairs cartons yet.</p>'}</div>
 <div class="vertical-control"><strong>AGV status</strong>${d.carriers.map(c=>`<div class="split"><span>AGV #${c.id} · L${c.pos[2]} · ${c.jobId?'Carrying #'+c.jobId:'Available / charging'}</span><strong>${Math.round(c.battery)}%</strong></div>`).join('')||'<p class="hint">No freight AGVs purchased.</p>'}</div>
 <div class="vertical-control"><strong>Transfer and order queue</strong>${active.slice(0,12).map(j=>`<div class="split"><span>#${j.id} · ${j.kind==='up'?'Store upstairs':j.kind==='relocate'?'Move between floors':'Upper pick & pack'} · Carton ${j.boxId} · Step ${j.stage+1}</span><span>${esc(j.blocked||'Processing')}</span></div>`).join('')||'<p class="hint">No cargo jobs in queue.</p>'}</div>
 </div>`;
 const respond=r=>{if(!r?.ok)window.alert?.(r?.error||'Operation could not be completed');renderPanel();};
 node.querySelector('#verticalBuy')?.addEventListener('click',()=>respond(buyCarrier()));
 node.querySelector('#verticalStore')?.addEventListener('click',()=>{const id=+node.querySelector('#verticalSource').value,[z,r]=node.querySelector('#verticalDestination').value.split(':').map(Number);respond(queueUp(id,z,r));});
 node.querySelectorAll('[data-vertical-pick]').forEach(btn=>btn.addEventListener('click',()=>{Q()?.pickAddressBox?.(+btn.dataset.verticalPick);renderPanel();}));
 window.DocklineIndustrial?.render?.();
 node.querySelectorAll('[data-vertical-move]').forEach(btn=>btn.addEventListener('click',()=>{const options=racks.filter(r=>r.id!==boxFor(+btn.dataset.verticalMove)?.upperLocation?.rackId&&busyRack(r.id)<CAP);if(!options.length)return respond({ok:false,error:'Build another available rack first'});const choice=window.prompt?.('Move carton to upper rack ID: '+options.map(r=>'L'+r.z+' #'+r.id).join(', '),String(options[0].id));if(choice===null)return;const selected=options.find(r=>r.id===+choice);respond(selected?relocateUpper(+btn.dataset.verticalMove,selected.z,selected.id):{ok:false,error:'Enter a rack ID from the list'}); }));
}
window.DocklineVertical={data,objects,cargoRoute,validateUp,queueUp,relocateUpper,reservePick,preparePick,buyCarrier,tick,validateLayout,objectBusy,drawUpper,drawGround,renderPanel,rackById,busyRack,freeRack};
A()?.renderPanel?.();
})();

