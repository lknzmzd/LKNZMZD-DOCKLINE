

(()=>{'use strict';
const $=id=>document.getElementById(id), MONEY=n=>new Intl.NumberFormat('en-IE',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(n),K=(x,y)=>x+','+y,cap=(n,a,b)=>Math.max(a,Math.min(b,n));
const SAVE='dockline-storage-v6-15-supply',PREVIOUS_SAVE='dockline-storage-v6-14-supermarket',FORKLIFT_PRICE=26000,PACK_MACHINE_PRICE=23000,HOUR=300,SHIFT=24*HOUR,SCALE_CAP=100,STAFF_HOURLY=25,LEVEL_CAP=8,WEIGHT_CAP=30,TRUCKS_PER_DOCK=2,EXTRA_DISPATCH_FEE=1500,TRUCK_CARTONS=25,DOCK_CAP=75,COL_CAP={2:3,3:3,4:2},ROBOT_COST={agv:19000,lift:49000,packbot:35000},STAFF_COST={worker:950,picker:1050,packer:1100},PRODUCTS={APP:{name:'Apparel',unit:1.8},ELE:{name:'Electronics',unit:4.6},TOO:{name:'Tools',unit:6.8},HOM:{name:'Homeware',unit:3.2},PAR:{name:'Spare parts',unit:2.2},KIT:{name:'Kitchen units',unit:12.4},COS:{name:'Cosmetics',unit:1.1},MED:{name:'Medical supplies',unit:2.8},OFF:{name:'Office supplies',unit:3.4}};
const TILE={inspect:['Inspect',0,'◎'],road:['AGV route',120,'⇢'],conveyor:['Industrial conveyor',2800,'═'],forkdrop:['Forklift drop-off',4800,'▤'],rack:['Storage rack',3800,'▥'],pick:['Picking station',1900,'◇'],pack:['Packing station',2300,'▣'],sort:['Weigh & sort',1600,'⚖'],inbound:['Inbound dock',2500,'⇣'],outbound:['Outbound dock',2300,'⇡'],charge:['AGV charger',1000,'ϟ'],tally:['Tally station',16000,'⊞'],inventory:['Inventory station',19500,'◉'],erase:['Bulldozer',0,'✕']};
const STAGES=['inbound','picking','packing','outbound'],DEFAULT_ROBOT_TARGET={inbound:25,picking:25,packing:25,outbound:25};
const suppliers=['Northwind Supply','Atlas Imports','Metro Distribution','Rhein Freight','CargoSource','Bluebay Components'];
let multiSiteStates=new Map(),activeSiteId=1,simulatingBackground=false,sharedRun=false;
let state,selected=null,selectedLevel=1,selectedColumn=2,selectedBoxId=null,last=performance.now(),lastUI=0,lastAutoSave=0,lastFleetUI=0,lastStorageUI=0,lastTaskUI=0,camera={ox:0,oy:0,scale:1,mode:'iso',W:1000,H:630,dpr:1},viewInit=false;
const cv=$('floor'),ctx=cv.getContext('2d'),mini=$('minimap'),mc=mini.getContext('2d');
function rand(){let x=state.seed|0;if(!x)x=712341;x^=x<<13;x^=x>>>17;x^=x<<5;state.seed=x>>>0;return state.seed/4294967296;}
function ri(a,b){return a+Math.floor(rand()*(b-a+1));}function one(a){return a[ri(0,a.length-1)];}
function toast(t,bad=false){const e=document.createElement('div');e.className='toast'+(bad?' bad':'');e.textContent=t;$('toasts').append(e);setTimeout(()=>e.remove(),3500);}
function log(title,msg){state.events.unshift({day:state.day,title,msg});state.events=state.events.slice(0,40);}
function inside(x,y){return x>=0&&y>=0&&x<state.w&&y<state.h;}
// Truck docks are door tiles on the physical exterior boundary, not parking spaces.
function wallTile(x,y,w=state.w,h=state.h){return x===0||y===0||x===w-1||y===h-1;}
function wallSide(x,y,w=state.w,h=state.h){if(x===0)return 'west';if(x===w-1)return 'east';if(y===0)return 'north';return 'south';}
function outwardNormal(side){return side==='west'?[-1,0]:side==='east'?[1,0]:side==='north'?[0,-1]:[0,1];}
function vehiclePosition(v){const [x,y]=v.dock.split(',').map(Number),side=wallSide(x,y),[nx,ny]=outwardNormal(side),[lx,ly]=[-ny,nx];
 // A parked truck's center remains beyond the building edge. Moving trucks curve toward the bay so arrivals look like real reversing maneuvers.
 const t=cap(v.progress||0,0,1),eased=t*t*(3-2*t),sign=((Number(v.id)||0)%2===0?1:-1)*(v.kind==='inbound'?1:-1);
 const approach=v.phase==='queued'?4.9:v.phase==='parked'?1.58:1.58+(1-eased)*3.45;
 const curve=v.phase==='queued'?1.05*sign:(v.phase==='arriving'||v.phase==='departing')?(1-eased)*1.08*sign:0;
 return [x+.5+nx*approach+lx*curve,y+.5+ny*approach+ly*curve];
}
function dockDoorOpenFactor(x,y){
 const here=K(x,y),truck=state.vehicles.find(v=>v.dock===here&&['arriving','parked','departing'].includes(v.phase));
 if(!truck)return 0;
 const t=cap(truck.progress||0,0,1);
 const active=state.jobs.some(j=>(truck.kind==='inbound'&&j.kind==='dockUnload'&&j.deliveryId===truck.deliveryId)||(truck.kind==='outbound'&&j.kind==='dockLoad'&&j.orderId===truck.orderId));
 if(truck.phase==='parked')return active?1:.88;
 return active?Math.max(.82,t):t;
}
function movingFacing(a,ax,ay){
 let tx=null,ty=null;
 if(a.route?.length){[tx,ty]=a.route[0];}
 else if(Array.isArray(a.to)){[tx,ty]=a.to;}
 else if(Array.isArray(a.from)){[tx,ty]=a.from;}
 if(tx==null||ty==null)return [1,0];
 const dx=tx-ax,dy=ty-ay,m=Math.hypot(dx,dy)||1;
 return [dx/m,dy/m];
}
function screenFacing(dx,dy){const sx=dx-dy,sy=(dx+dy)*.58,m=Math.hypot(sx,sy)||1;return [sx/m,sy/m];}

function all(type){let arr=[];for(let y=0;y<state.h;y++)for(let x=0;x<state.w;x++)if(state.grid[y][x]===type)arr.push([x,y]);return arr;}
function tile(x,y){return inside(x,y)?state.grid[y][x]:null;}
function nbr(x,y){return [[x-1,y],[x+1,y],[x,y-1],[x,y+1]].filter(p=>inside(...p));}
function traversable(t,kind,x,y){if(Number.isInteger(x)&&Number.isInteger(y)&&interiorSolid(x,y))return false;return kind==='agv'?['road','charge','sort','inbound','pick','pack','outbound','tally','inventory'].includes(t):!['rack'].includes(t);}
// v3.0.7: Same four-neighbour BFS and traversability as the original, using
// bounded integer cell IDs instead of repeatedly allocating coordinate keys.
// Rebuild each route on demand: never cache across construction or closures.
function path(a,b,kind){
 if(!a||!b)return null;
 const sx=Math.round(a[0]),sy=Math.round(a[1]),ex=Math.round(b[0]),ey=Math.round(b[1]);
 if(!inside(sx,sy)||!inside(ex,ey)||!traversable(tile(sx,sy),kind,sx,sy)||!traversable(tile(ex,ey),kind,ex,ey))return null;
 const w=state.w,h=state.h,total=w*h,from=sy*w+sx,target=ey*w+ex;
 const visited=new Uint8Array(total),parent=new Int32Array(total),queue=new Int32Array(total);
 visited[from]=1;parent[from]=-1;queue[0]=from;
 let head=0,tail=1;
 while(head<tail){
  const pos=queue[head++];
  if(pos===target){
   const result=[];
   for(let k=pos;k!==-1;k=parent[k])result.push([k%w,Math.floor(k/w)]);
   return result.reverse();
  }
  const x=pos%w,y=(pos-x)/w;
  // The original route tie-break is left, right, up, down. Preserve it.
  for(let side=0;side<4;side++){
   const nx=x+(side===0?-1:side===1?1:0),ny=y+(side===2?-1:side===3?1:0);
   if(nx<0||ny<0||nx>=w||ny>=h)continue;
   const id=ny*w+nx;
   if(visited[id]||!traversable(state.grid[ny][nx],kind,nx,ny))continue;
   visited[id]=1;parent[id]=pos;queue[tail++]=id;
  }
 }
 return null;
}
function scaleOccupancy(k){
 // Trust the physical location, not a historical boolean. Older saves and
 // completed jobs may retain `scaleBuffered=true` despite the box being on a
 // rack; those boxes cannot occupy the weighing buffer again.
 const onScale=new Set(['atScale','overweight','sorted','assigned','moving']);
 return state.boxes.filter(b=>b.scaleBuffered && onScale.has(b.status) &&
   b.scaleLocation && K(...b.scaleLocation)===k).length;
}
function scaleIncoming(k){
 return state.boxes.filter(b=>b.status==='toScale' && b.scaleTarget===k).length;
}
function scaleFree(k){return Math.max(0,SCALE_CAP-scaleOccupancy(k)-scaleIncoming(k));}
function nearestScale(dock){
 const scales=all('sort');if(!scales.length)return null;
 const candidates=scales.map(p=>({p,r:path(dock,p,'worker'),free:scaleFree(K(...p))})).filter(x=>x.r&&x.free>0);
 candidates.sort((a,b)=>a.r.length-b.r.length||b.free-a.free);
 return candidates[0]?.p||null;
}
// Conveyors are physically connected chains. One or more belt tiles are mandatory.
function beltPath(from,to){
 if(!from||!to||!inside(...from)||!inside(...to))return null;
 const a=tile(...from),b=tile(...to);
 if(!['inbound','forkdrop','pick','pack'].includes(a)||!['sort','pack','outbound'].includes(b))return null;
 const goal=K(...to),q=[from],prev=new Map([[K(...from),null]]);
 for(let i=0;i<q.length;i++){
  const at=q[i],key=K(...at);
  if(key===goal){const result=[];for(let k=key;k!==null;k=prev.get(k))result.push(k.split(',').map(Number));if(result.length<3)return null;
   const shortest=result.reverse();
   return window.DocklineBalancer222?.selectRoute?.(from,to,shortest,state,activeSiteId) || window.DocklineRouter221?.selectRoute?.(from,to,shortest,state,activeSiteId) || shortest;}
  for(const pos of nbr(...at)){
   const k=K(...pos);if(prev.has(k))continue;
   if(tile(...pos)!=='conveyor'&&k!==goal)continue;
   prev.set(k,key);q.push(pos);
  }
 }
 return null;
}
// A forklift may unload ONLY onto a designated drop point immediately inside
// its inbound wall door. The drop point must connect to a weighing station by
// one or more actual conveyor tiles. Ordinary inbound->scale belts remain
// compatible with human unloading and historical saves.
const FORKDROP_CAP=20,FORKDROP_BATCH=10;
function forkliftDrops(dock){
 if(!dock||tile(...dock)!=='inbound')return [];
 return nbr(...dock).filter(p=>tile(...p)==='forkdrop');
}
function dropRoute(drop){
 if(!drop||tile(...drop)!=='forkdrop')return null;
 return all('sort').map(p=>beltPath(drop,p)).filter(Boolean).sort((a,b)=>a.length-b.length)[0]||null;
}
// v3.3.9: conveyor scheduling is not physical clearance. The original
// carton remains at the forklift drop until its conveyor has actually moved.
// In interrupted saves with missing progress evidence, reserve rather than
// silently letting another forklift occupy the same 20-carton footprint.
function dropLoad(key){
 const receiving=new Map(state.jobs.filter(j=>j.kind==='receive').map(j=>[j.boxId,j]));
 return state.boxes.filter(b=>{
  if(b.dropPoint!==key)return false;
  if(b.status==='forkdrop')return true;
  if(b.status!=='toScale')return false;
  const j=receiving.get(b.id);
  return !j||!j.conveyorActive||j.conveyorSource!==key||!(Number(j.conveyorProgress)>0);
 }).length;
}
// v3.3.9: an interrupted save may contain two job claims referencing one
// forklift. The real agent owns only the job recorded in a.work; the other
// cannot reserve the conveyor's physical 20-carton handoff capacity.
// Read-only check: preserve real manual/automatic jobs until native handback.
function dropReserved(key,excludeJob=null){
 const forkliftJobs=new Map(state.agents.filter(a=>a.kind==='forklift'&&a.work!=null).map(a=>[a.id,a.work]));
 return state.jobs.filter(j=>j!==excludeJob&&j.kind==='dockUnload'&&j.activeRole==='forklift'&&j.dropPoint===key&&j.agentId!=null&&forkliftJobs.get(j.agentId)===j.id)
  .reduce((s,j)=>s+Math.min(10,j.dropReserved||10),0);
}
function selectForkliftDrop(dock,excludeJob=null){
 const options=forkliftDrops(dock).filter(p=>dropRoute(p)).map(p=>{
  const key=K(...p),free=FORKDROP_CAP-dropLoad(key)-dropReserved(key,excludeJob);
  return {point:p,key,free};
 }).filter(d=>d.free>0).sort((a,b)=>b.free-a.free);
 return options[0]||null;
}
function receivingRouteFor(b){
 return b.dropPoint&&b.status==='forkdrop'?dropRoute(b.dropPoint.split(',').map(Number)):
  b.inboundDock?conveyorPath(b.inboundDock.split(',').map(Number)):null;
}
function conveyorSourceForBox(b,j=null){return j?.conveyorSource||b?.dropPoint||b?.inboundDock||null;}
function conveyorPath(dock){
 if(!dock||tile(...dock)!=='inbound')return null;
 const options=all('sort').map(s=>beltPath(dock,s)).filter(Boolean);
 return options.sort((a,b)=>a.length-b.length)[0]||null;
}

// v2.2.1: transaction-safe belt bypass building. These functions are the sole mutation gateway
// for approved plans; the route-search assistant is otherwise read-only.
function conveyorBypassAssess(plan){
 const fail=(reason,extra={})=>({ok:false,reason,...extra});
 if(!plan||!Array.isArray(plan.from)||!Array.isArray(plan.to)||!Array.isArray(plan.route)||!Array.isArray(plan.cells))return fail('invalid');
 if(plan.site!==activeSiteId)return fail('site');
 const from=plan.from,to=plan.to,route=plan.route,cells=plan.cells;
 if(from.length!==2||to.length!==2||route.length<3||route.length>state.w*state.h||cells.length>12)return fail('invalid');
 if([from,to,...route].some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isInteger)||!inside(...p)))return fail('outside');
 if(!['inbound','forkdrop','pick','pack'].includes(tile(...from))||!['sort','pack','outbound'].includes(tile(...to)))return fail('endpoints');
 if(K(...route[0])!==K(...from)||K(...route.at(-1))!==K(...to))return fail('endpoints');
 const visited=new Set(),built=new Set(),original=[];
 for(let i=0;i<route.length;i++){
  const p=route[i],k=K(...p);if(visited.has(k))return fail('loop');visited.add(k);
  if(i && Math.abs(p[0]-route[i-1][0])+Math.abs(p[1]-route[i-1][1])!==1)return fail('gap');
  if(i>0&&i<route.length-1){const t=tile(...p);if(t!=='conveyor'&&t!=='floor')return fail('blocked');
   if(t==='floor')built.add(k);}
 }
 const checked=new Set();
 for(const c of cells){if(!c||!Number.isInteger(c.x)||!Number.isInteger(c.y)||!inside(c.x,c.y))return fail('outside');const k=K(c.x,c.y);
  if(checked.has(k)||!built.has(k))return fail('invalid');checked.add(k);
  if(wallTile(c.x,c.y)||tile(c.x,c.y)!=='floor')return fail('occupied');
  if(interiorOccupied(c.x,c.y)||interiorSolid(c.x,c.y))return fail('interior');
  if(constructionBlocked(c.x,c.y))return fail('busy');
 }
 if(checked.size!==built.size)return fail('invalid');
 const cost=cells.length*TILE.conveyor[1];
 let reason=null,routeOk=false;
 try{
  for(const c of cells){original.push(tile(c.x,c.y));state.grid[c.y][c.x]='conveyor';}
  routeOk=routeIntegrity();
  if(!routeOk)reason='jobs';
  const blocked=window.DocklineIncidents?.blockedConveyor?.(activeSiteId,route);
  if(!reason&&blocked)reason='incident';
  // Verify the exact path rather than simply checking that some other route exists.
  if(!reason&&route.some((p,i)=>i>0&&i<route.length-1&&tile(...p)!=='conveyor'))reason='gap';
 }catch(e){reason='invalid';}
 finally{for(let i=0;i<original.length;i++){const c=cells[i];state.grid[c.y][c.x]=original[i];}}
 return reason?fail(reason,{cost}):{ok:true,cost,remaining:state.cash-cost,affordable:state.cash>=cost,routeOk,cells:cells.length};
}
function conveyorBypassCommit(plan){
 const verify=conveyorBypassAssess(plan);
 if(!verify.ok)return verify;
 if(!verify.affordable||window.DocklineFinance?.canInvest?.()===false)return {ok:false,reason:'cash',cost:verify.cost};
 const prior=state.conveyorRouting?JSON.parse(JSON.stringify(state.conveyorRouting)):null,
       cash=state.cash,expenses=state.expenses,tiles=plan.cells.map(c=>tile(c.x,c.y));
 try{
  for(const c of plan.cells)state.grid[c.y][c.x]='conveyor';
  if(!routeIntegrity()||window.DocklineIncidents?.blockedConveyor?.(activeSiteId,plan.route))throw Error('jobs');
  state.conveyorRouting=state.conveyorRouting||{paths:{}};
  if(!state.conveyorRouting.paths||typeof state.conveyorRouting.paths!=='object')state.conveyorRouting.paths={};
  state.conveyorRouting.paths[`${K(...plan.from)}>${K(...plan.to)}`]=plan.route.map(p=>[...p]);
  state.cash-=verify.cost;state.expenses+=verify.cost;
  window.DocklineFinance?.tagCapex?.(verify.cost,activeSiteId,'warehouse.conveyor','Approved conveyor bypass');
  log('Conveyor bypass constructed',`${plan.cells.length} conveyor tiles for ${MONEY(verify.cost)}. Existing moving cartons retain their original paths.`);
  save();render();
  return {ok:true,cost:verify.cost,remaining:state.cash,items:plan.cells.length};
 }catch(e){
  plan.cells.forEach((c,i)=>state.grid[c.y][c.x]=tiles[i]);state.cash=cash;state.expenses=expenses;
  if(prior)state.conveyorRouting=prior;else delete state.conveyorRouting;
  return {ok:false,reason:'jobs',cost:verify.cost};
 }
}
// Truck cartons occupy dock capacity on acceptance (reserved until they leave the dock).
// v3.3.9: a persisted buffer flag is only physical evidence while the carton
// remains aboard, at the receiving dock, or in a stage not proven to have left.
// All stages below are native downstream stages, not synthetic stock movements.
// v3.3.9: toScale begins at scheduling, BEFORE physical collection. Keep
// that original carton reserved until the native worker actually picks it up.
const DL332_LEFT_DOCK=new Set(['atScale','sorted','overweight','forkdrop','stored','atPack','packing','atOutbound','shipped']);
function dl332InBuffer(b){return !!b.dockBuffered&&!DL332_LEFT_DOCK.has(b.status);}
function dockOccupancy(key){return state.boxes.filter(b=>b.inboundDock===key&&dl332InBuffer(b)).length;}
function dl332ReleaseStaleFlags(){let count=0;for(const b of state.boxes){if(b.dockBuffered&&DL332_LEFT_DOCK.has(b.status)){b.dockBuffered=false;count++;}}return count;}
// Read-only evidence for the UI. Cartons are never inserted, removed or settled.
function dl332DockMovement(key){const receipts=new Set(state.deliveries.filter(d=>d.dock===key).map(d=>d.id));
 const dockBoxes=state.boxes.filter(b=>b.inboundDock===key||(receipts.has(b.deliveryId)&&DL332_LEFT_DOCK.has(b.status)));
 const waiting=dockBoxes.filter(b=>dl332InBuffer(b)&&b.status==='truck').length;
 const staged=dockBoxes.filter(b=>dl332InBuffer(b)&&['dock','crossDock'].includes(b.status)).length;
 const other=dockBoxes.filter(b=>dl332InBuffer(b)&&!['truck','dock','crossDock'].includes(b.status)).length;
 const moved=dockBoxes.filter(b=>!dl332InBuffer(b)&&DL332_LEFT_DOCK.has(b.status)).length;
 return {aboard:waiting,staged,unclassified:other,moved,used:waiting+staged+other,free:Math.max(0,DOCK_CAP-(waiting+staged+other))};
}
function dockFree(key){return Math.max(0,DOCK_CAP-dockOccupancy(key));}
function ensureDockOperations(s){
 if(!Array.isArray(s.vehicles))s.vehicles=[];
 if(s.dockOperationsVersion!==1){
  // Backward compatibility: already-unloaded trucks/previous orders retain their progress.
  for(const d of s.deliveries){
   if(d.step==='truck')s.vehicles.push({id:d.id,kind:'inbound',dock:d.dock,phase:'parked',progress:1,load:0,deliveryId:d.id});
  }
  for(const o of s.orders){if(o.shipped>=o.qty)continue;
   const eligible=s.boxes.filter(b=>b.orderId===o.id&&b.status==='shipped');
   // Previous builds shipped these cartons immediately; keep that historical accounting intact.
   if(eligible.length)continue;
  }
  s.dockOperationsVersion=1;
 }
 return s;
}
function vehicleFor(kind,id){return state.vehicles.find(v=>v.kind===kind&&(kind==='inbound'?v.deliveryId===id:v.orderId===id)&&v.phase!=='gone');}
function vehicleDockBusy(kind,dock){return state.vehicles.some(v=>v.dock===dock&&['arriving','parked','departing'].includes(v.phase))||
 !!(window.DocklineParts231?.db?.(state)?.orders||[]).some(o=>o.supplier&&o.bay?.join(',')===dock&&
 ((!o.bayReleased&&['approaching-bay','unloading','putaway','needs-stockroom','staging'].includes(o.state))||(o.departing&&Number(o.bayDeparture)<12)));}
function advanceVehicles(dt){
 for(const v of state.vehicles){
  // A player driving / handling this physical vehicle owns the native lifecycle.
  if(['driving','cargo'].includes(v.manual241?.mode))continue;
  if(v.phase==='queued'){
   if(!vehicleDockBusy(v.kind,v.dock)){v.phase='arriving';v.progress=0;}
  }else if(v.phase==='arriving'){
   v.progress=Math.min(1,v.progress+dt/4);
   if(v.progress>=1){v.phase='parked';log('Truck docked',`${v.kind==='inbound'?'Inbound':'Outbound'} truck #${v.id} at ${rackName(v.dock)} is ready.`);}
  }else if(v.phase==='departing'){
   v.progress=Math.max(0,v.progress-dt/4);
   if(v.progress<=0){v.phase='gone';log('Truck departed',`${v.kind==='inbound'?'Inbound':'Outbound'} truck #${v.id} left ${rackName(v.dock)}.`);}
  }
 }
 // Keep a short history of departed trucks, without filling large saves.
 if(state.vehicles.length>150)state.vehicles=state.vehicles.filter(v=>v.phase!=='gone').concat(state.vehicles.filter(v=>v.phase==='gone').slice(-15));
}
function scheduleOutboundTruck(orderId){
 const o=state.orders.find(o=>o.id===orderId),dock=all('outbound')[0];if(!o||!dock)return;
 const key=K(...dock);
 if(!vehicleFor('outbound',orderId)){
  const phase=vehicleDockBusy('outbound',key)?'queued':'arriving';
  state.vehicles.push({id:state.nextId++,kind:'outbound',orderId,dock:key,phase,progress:0,load:o.itemPicking?state.boxes.filter(b=>b.orderId===o.id&&b.status==='shipped').length:(o.shipped||0)});
  log('Outbound truck called',`Order #${orderId}: truck scheduled to ${rackName(key)} for ${o.qty} cartons.`);
 }
 if(!state.jobs.some(j=>j.kind==='dockLoad'&&j.orderId===orderId)){
  const loaders=state.agents.filter(a=>a.kind==='worker').length;
  for(let i=0;i<Math.max(1,Math.min(4,loaders));i++)state.jobs.push({id:state.nextId++,kind:'dockLoad',orderId,step:0,agentId:null});
 }
}
function makeDockAction(j,role){
 if(j.kind==='dockUnload') {
  const locked=vehicleFor('inbound',j.deliveryId);if(['driving','cargo'].includes(locked?.manual241?.mode))return null;
 }
 if(j.kind==='dockLoad') {
  const locked=vehicleFor('outbound',j.orderId);if(['driving','cargo'].includes(locked?.manual241?.mode))return null;
 }
 if(j.kind==='dockUnload'){
  const d=state.deliveries.find(x=>x.id===j.deliveryId),v=vehicleFor('inbound',j.deliveryId);
  if(!d||!v||v.phase!=='parked'||d.step!=='unloading'||!deliveryBoxes(d).some(b=>b.status==='truck'))return null;
  const dock=d.dock.split(',').map(Number);
  if(role==='forklift'){
   if(d.crossFulfillment)return null; // unfinished customer orders bypass weighing; humans unload to packing queue
   const drop=selectForkliftDrop(dock,j);
   if(!drop)return null;
   // One physical forklift run: dock pickup -> dedicated conveyor handoff.
   return {role,roles:['forklift'],stage:'inbound',from:dock,to:drop.point,dropPoint:drop.key,
      dropReserve:Math.min(10,drop.free),service:5};
  }
  return {role,roles:['worker'],stage:'inbound',from:dock,to:dock,service:2.2};
 }
 if(j.kind==='dockLoad'){
  const o=state.orders.find(o=>o.id===j.orderId),v=vehicleFor('outbound',j.orderId);
  if(!o||!v||v.phase!=='parked'||o.shipped>=o.qty||!state.boxes.some(b=>b.orderId===o.id&&b.status==='atOutbound'&&!cargoQualityHeld259(b)&&!qc2610Quarantined(b)))return null;
  const dock=v.dock.split(',').map(Number);
  if(role!=='worker')return null; // Forklifts never load outbound trucks.
  return {role,roles:['worker'],stage:'outbound',from:dock,to:dock,service:2.2};
 }
 return null;
}
function dockActionDone(j,role){
 if(!qc268GateDock(j,role))return false;
 const qty=role==='forklift'?10:1;
 if(j.kind==='dockUnload'){
  const d=state.deliveries.find(x=>x.id===j.deliveryId),v=vehicleFor('inbound',j.deliveryId);if(!d)return false;
  const isFork=role==='forklift';
  const dest=j.dropPoint;
  const free=isFork&&dest ? Math.max(0,FORKDROP_CAP-dropLoad(dest)) : qty;
  // A forklift must finish at a real connected drop point. Never fall back to
  // depositing a batch directly onto an outbound or ordinary floor tile.
  const amount=isFork?Math.min(qty,free,j.dropReserved||qty):qty;
  const batch=isFork&&(!dest||tile(...dest.split(',').map(Number))!=='forkdrop'||!dropRoute(dest.split(',').map(Number)))?[]:
    deliveryBoxes(d).filter(b=>b.status==='truck').slice(0,amount);
  if(!batch.length){
   // Entire manifest may have been transferred by another native handler while we travelled.
   if(!deliveryBoxes(d).some(b=>b.status==='truck')){d.step='dock';if(v)v.phase='departing';state.jobs=state.jobs.filter(x=>!(x.kind==='dockUnload'&&x.deliveryId===j.deliveryId));}
   return false;
  }
  if(isFork){qc269CommitUnload(j,batch);qc270OnDockUnload(j,batch);}
  for(const b of batch){
   qc267Trace(b,'inbound',{stage:'dock',role,from:'truck',to:'warehouse'});
   if(d.crossFulfillment){
    b.status='crossDock';b.dropPoint=null;b.dockBuffered=true;b.scaleBuffered=false;
    state.jobs.push({id:state.nextId++,kind:'crossPackage',boxId:b.id,step:0,
      agentId:null,fromDock:d.dock,packStation:leastBusyStation('pack')||K(...all('pack')[0])});
   }else{
    b.status=isFork?'forkdrop':'dock';b.dropPoint=isFork?dest:null;
    b.dockBuffered=!isFork;b.scaleBuffered=false;b.scaleTarget=null;
    state.jobs.push({id:state.nextId++,kind:'receive',boxId:b.id,step:0,agentId:null,flow:3});
   }
  }
  qc268DockCommitted(j,role,batch);
  window.DocklineV368?.event?.(activeSiteId,state,'inbound',{cartons:batch.length});
  j.processed=(j.processed||0)+batch.length;j.agentId=null;j.activeRole=null;j.dropPoint=null;j.dropReserved=0;
  if(v)v.load=Math.max(0,(v.load||0)-batch.length);
  log('Truck unloading',`${role==='forklift'?'Forklift to conveyor drop-off':'Worker to inbound buffer'} moved ${batch.length} carton(s) at ${rackName(d.dock)}${isFork&&dest?' via '+rackName(dest):''}; ${deliveryBoxes(d).filter(b=>b.status==='truck').length} still aboard.${isFork&&dest&&batch.length?` Conveyor batch released toward scale.`:''}`);
  if(!deliveryBoxes(d).some(b=>b.status==='truck')){
   d.step='dock';if(v)v.phase='departing';state.jobs=state.jobs.filter(x=>!(x.kind==='dockUnload'&&x.deliveryId===j.deliveryId));
  }
 }else{
  const o=state.orders.find(o=>o.id===j.orderId),v=vehicleFor('outbound',j.orderId);if(!o)return false;
  if(role==='forklift')return false; // Outbound operation is explicitly human-only.
  const batch=state.boxes.filter(b=>b.orderId===o.id&&b.status==='atOutbound'&&!cargoQualityHeld259(b)&&!qc2610Quarantined(b)).slice(0,1);
  if(!batch.length)return false;
  const dl368ShippedBefore=o.shipped;
  for(const b of batch){qc267Trace(b,'loaded',{stage:'outbound',role:'worker',from:'atOutbound',to:'shipped'});b.status='shipped';const items=o.itemPicking?(b.qty||1):1;o.shipped+=items;
   if(!o.crossPackSiteId)state.shipped+=items;
  }
  qc268DockCommitted(j,role,batch);
  window.DocklineMetrics385?.shipment(state,o,dl368ShippedBefore);
  window.DocklineV368?.event?.(activeSiteId,state,'outbound',{loads:batch.length,units:o.shipped-dl368ShippedBefore,itemPicking:!!o.itemPicking,transfer:!!o.crossPackSiteId,completed:dl368ShippedBefore<o.qty&&o.shipped>=o.qty,acceptedAt:o.acceptedAt});
  j.agentId=null;if(v)v.load=(v.load||0)+batch.length;
  log('Outbound truck loading',`Worker loaded ${batch.length} package(s) for order #${o.id} · ${o.shipped}/${o.qty}.`);
  if(o.shipped>=o.qty){
   if(o.freight400 && dl368ShippedBefore<o.qty){
    o.loadedAt400=gameTimeAbsolute();
    if(o.line500)window.DocklineExportNetwork.launch(state,o,activeSiteId);
   }
   if(o.crossReceiving){
    window.DocklineQA?.completeCrossWarehouseOrder(o.crossSourceSiteId,o.crossSourceOrderId);
   }else if(o.contractDeliverySiteId){window.DocklineWorld?.contractDispatch(o);}else if(o.worldDestination){window.DocklineWorld?.onHQDispatched(o);}else{state.cash+=o.fee;state.earned+=o.fee;window.DocklineFinance?.tagRevenue(o.fee,activeSiteId,'warehouse.contract','Warehouse dispatch completed');state.rep=cap(state.rep+1,0,100);}
   log('Outbound shipped',`${o.qty} ${o.itemPicking?'items':'cartons'} / ${offerLines(o).length} product types loaded. ${o.contractDeliverySiteId?'Customer payment pending fleet delivery.':'Earned '+MONEY(o.fee)+'.'} Truck departing.`);
   if(v)v.phase='departing';state.jobs=state.jobs.filter(x=>!(x.kind==='dockLoad'&&x.orderId===j.orderId));
  }
 }
 return true;
}
// v2.4.1 — native manual truck ownership gateway. The only way for the player
// to mutate cargo is the SAME dockActionDone() used by automated warehouse jobs.
// This prevents parallel handlers, phantom boxes, duplicate payouts, and
// save/import desynchronization. Practice mode never calls these gateways.
function truck241Progress(){
 if(!state.truckDriving241||typeof state.truckDriving241!=='object')state.truckDriving241={xp:0,completed:0,bonuses:0,manuallyHandled:0};
 return state.truckDriving241;
}
function truck241Jobs(v){return state.jobs.filter(j=>v.kind==='inbound'?j.kind==='dockUnload'&&j.deliveryId===v.deliveryId:j.kind==='dockLoad'&&j.orderId===v.orderId);}
/* 3.0.10 — Only original cartons moved through dockActionDone earn a partial
   player-effort bonus. The existing trip ID/vehicle is the single payout key.
   Optional nested fields are compatible with all historical v:5 saves. */
function dl3010ManualLedger(v){
 if(!v.manual241Contribution||typeof v.manual241Contribution!=='object'||Array.isArray(v.manual241Contribution))
  v.manual241Contribution={handled:0,paid:0};
 const r=v.manual241Contribution;
 r.handled=Math.max(0,Math.min(100000,Math.floor(Number(r.handled)||0)));
 r.paid=Math.max(0,Math.min(18,Number(r.paid)||0));
 // Snapshot the original manifest size once: later shipped/depleted cartons
 // must never shrink the denominator and inflate the pro-rata entitlement.
 if(!Number.isInteger(r.total)||r.total<1){
  const n=v.kind==='inbound'?(state.deliveries.find(d=>d.id===v.deliveryId)?.boxIds||[]).length:
    Number(state.orders.find(o=>o.id===v.orderId)?.qty)||0;
  r.total=Math.max(1,Math.min(100000,Math.floor(n)||1));
 }
 return r;
}
function dl3010ManifestCount(v){return dl3010ManualLedger(v).total;}
function dl3010PayManual(v,entitled,reason){
 const ledger=dl3010ManualLedger(v),owed=Math.max(0,Math.min(18,Math.round(entitled))-ledger.paid);
 if(owed<=0)return 0;
 ledger.paid+=owed;state.cash+=owed;state.earned+=owed;
 const stats=truck241Progress();stats.bonuses+=owed;
 window.DocklineFinance?.tagRevenue?.(owed,activeSiteId,'warehouse.manual_labor',reason);
 return owed;
}
function truck241Remaining(v){
 return v.kind==='inbound'?(state.deliveries.find(d=>d.id===v.deliveryId)?.boxIds||[]).filter(id=>state.boxes.some(b=>b.id===id&&b.status==='truck')).length:
 state.boxes.filter(b=>b.orderId===v.orderId&&b.status==='atOutbound').length;
}
function truck241ReleaseAgent(j){
 if(j.agentId!==null){const a=state.agents.find(a=>a.id===j.agentId);if(a?.work===j.id)idleAgent(a);}
 j.agentId=null;j.activeRole=null;j.dropPoint=null;j.dropReserved=0;
}
function truck241Claim(kind,id){
 const v=vehicleFor(kind,id);
 if(!v||!['inbound','outbound'].includes(kind)||['departing','gone'].includes(v.phase))return {ok:false,reason:'Truck is not available'};
 if(v.manual241?.mode==='complete')return {ok:false,reason:'This trip has finished'};
 if(v.phase==='queued'&&vehicleDockBusy(kind,v.dock))return {ok:false,reason:'Dock is occupied. Wait for the previous truck to leave.'};
 if(!v.manual241||!['driving','cargo'].includes(v.manual241.mode)){
  const mode=v.phase==='parked'?'cargo':'driving';
  v.manual241={mode,handled:0,drive:{x:.75,y:4.7,angle:.16,speed:0,hits:0,elapsed243:0},site:activeSiteId,
   // Snapshot the selected live yard layout so export/import and other sites
   // cannot silently change the obstacle layout during the same trip.
   yard243:window.DocklineTruckYard243?.forVehicle(v)||null};
  if(v.phase==='queued'){v.phase='arriving';v.progress=0;}
  // Take back assigned dock tasks only. No cargo has yet changed status; 
  // a worker commits cargo only through dockActionDone after service.
  for(const j of truck241Jobs(v))truck241ReleaseAgent(j);
 }
 save();return {ok:true,mode:v.manual241.mode};
}
function truck241Park(kind,id){
 const v=vehicleFor(kind,id);if(!v||v.manual241?.mode!=='driving')return {ok:false,reason:'Truck not under manual control'};
 const d=v.manual241.drive;
 // The trailer rear axle, cab and hitch must ALL fit; legacy v2.4.1 saves
 // without trailerAngle are normalized with the previous straight posture.
 const gate=window.DocklineTruckPhysics242?.sensors(d,v.manual241.yard243);
 // The native check uses the same footprint and obstacles as the driving game.
 // Missing yard243 on historical saves intentionally means the legacy clear yard.
 if(!d||!(gate?gate.parked:(d.y<=1.08&&Math.abs(d.x)<.43&&Math.abs(d.angle)<.30&&Math.abs(d.speed)<1.05)))
  return {ok:false,reason:'Straighten the trailer, check clearance and brake inside the marked dock bay'}; 
 if(state.vehicles.some(o=>o!==v&&o.dock===v.dock&&['arriving','parked','departing'].includes(o.phase)))return {ok:false,reason:'Dock is busy'};
 v.phase='parked';v.progress=1;v.manual241.mode='cargo';
 if(!v.manual241.parkResult243){
  const r=window.DocklineTruckYard243?.grade(d,v.manual241.yard243,truck241Progress().assist242!==false);
  if(r)v.manual241.parkResult243=r; // Score once; no bonus added here.
 }
 if(kind==='inbound')unload(v.deliveryId,true);
 else scheduleOutboundTruck(v.orderId);
 for(const j of truck241Jobs(v))truck241ReleaseAgent(j);
 log('Manual truck parked',`${kind} truck #${v.id} parked safely at ${rackName(v.dock)} by the player.`);
 save();return {ok:true};
}
function truck241Transfer(kind,id){
 if(qc270Data().policy.truck&&!QC270_AUTH)return {ok:false,reason:'Certified cargo operation required while strict handling is enabled'};
 const v=vehicleFor(kind,id);if(!v||v.manual241?.mode!=='cargo'||v.phase!=='parked')return {ok:false,reason:'Park the truck first'};
 if(kind==='inbound')unload(v.deliveryId,true);else scheduleOutboundTruck(v.orderId);
 let j=truck241Jobs(v)[0];if(!j){return {ok:false,reason:'No cargo handling job is currently ready'};}
 // Never unassign a native worker unless a real carton is ready to move.
 const before=truck241Remaining(v);
 if(before<1)return {ok:false,reason:'No prepared cartons at the dock'};
 if(kind==='outbound'&&!state.boxes.some(b=>b.orderId===v.orderId&&b.status==='atOutbound'&&!cargoQualityHeld259(b)&&!qc2610Quarantined(b)))
  return {ok:false,reason:'Cargo is held for quality inspection; keep the original dock assignment'};
 for(const job of truck241Jobs(v))truck241ReleaseAgent(job);
 dockActionDone(j,'worker');
 const after=truck241Remaining(v),handled=before-after;
 if(handled!==1)return {ok:false,reason:'Cargo has not moved; verify dock and inventory'};
 const stats=truck241Progress();stats.manuallyHandled++;stats.xp+=2;
 v.manual241.handled++;
 dl3010ManualLedger(v).handled++;
 const finished=kind==='inbound'?!state.boxes.some(b=>b.deliveryId===v.deliveryId&&b.status==='truck'):
 (state.orders.find(o=>o.id===v.orderId)?.shipped||0)>=(state.orders.find(o=>o.id===v.orderId)?.qty||Infinity);
 if(finished){
  // One small labor-efficiency bonus per FULL real manifest, never per click
  // or practice attempt. Native order fee is credited only by dockActionDone.
  const bonus=dl3010PayManual(v,Math.min(18,8+Math.floor(dl3010ManualLedger(v).handled/5)*2),'Player completed physical truck handling');
  stats.completed++;stats.xp+=15;
  v.manual241.mode='complete';v.manual241.reward=dl3010ManualLedger(v).paid;
  log('Hands-on truck completed',`Truck #${v.id}: ${v.manual241.handled} cartons physically handled, +${bonus} efficiency bonus, +${15+v.manual241.handled*2} XP.`);
 }
 save();return {ok:true,handled,remaining:after,finished,bonus:finished?v.manual241.reward:0};
}
// v2.4.6 authoritative cargo-workstation gateway. A visual placement is not a
// cargo movement until this checked path calls the existing truck241Transfer.
// A carton can only be committed when its box ID, status, native job and safe
// slot still match the live simulation. Export/import carries the per-truck
// occupied-slot ledger alongside the same vehicle; no second inventory store.
function truck246Next(kind,id){
 const v=vehicleFor(kind,id);if(!v||v.manual241?.mode!=='cargo'||v.phase!=='parked')return null;
 let b=null;
 if(kind==='inbound'){
  const d=state.deliveries.find(d=>d.id===id);
  b=d&&(d.boxIds||[]).map(bid=>state.boxes.find(x=>x.id===bid&&x.status==='truck')).find(Boolean);
 }else if(kind==='outbound')b=state.boxes.find(x=>x.orderId===id&&x.status==='atOutbound'&&!cargoQualityHeld259(x));
 if(!b)return null;
 const d=kind==='inbound'?state.deliveries.find(d=>d.id===id):null;
 const o=kind==='outbound'?state.orders.find(o=>o.id===id):null;
 return {boxId:b.id,sku:b.sku||'?',qty:Number(b.qty)||1,weight:Math.max(.1,Number(b.gross)||1),
  kind,id,remaining:truck241Remaining(v),total:kind==='inbound'?(d?.boxIds||[]).length:Math.max(0,Number(o?.qty)||0),
  manifest:kind==='inbound'?(d?.boxIds||[]).map(k=>state.boxes.find(x=>x.id===k)).filter(Boolean).reduce((a,x)=>(a[x.sku]=(a[x.sku]||0)+1,a),{}):
   (Array.isArray(o?.lines)&&o.lines.length?o.lines:[{sku:o?.sku,qty:o?.qty}]).reduce((a,x)=>(a[x.sku]=(a[x.sku]||0)+Number(x.qty||0),a),{})};
}
function truck246Loading(kind,id){
 const v=vehicleFor(kind,id);if(!v||v.manual241?.mode!=='cargo')return null;
 const m=v.manual241;
 if(!m.loading246||typeof m.loading246!=='object')m.loading246={page:0,placed:[],history:[],mistakes:0,handled:0,safe:0};
 const l=m.loading246;
 if(!Array.isArray(l.placed))l.placed=[];
 if(!Array.isArray(l.history))l.history=[];
 l.placed=l.placed.slice(0,25).filter(x=>x&&Number.isInteger(x.slot)&&x.slot>=0&&x.slot<25&&Number.isInteger(x.boxId));
 l.history=l.history.slice(-120);
 for(const k of ['page','mistakes','handled','safe'])if(!Number.isFinite(l[k])||l[k]<0)l[k]=0;
 return l;
}
function truck246Reject(kind,id){const l=truck246Loading(kind,id);if(l){l.mistakes=Math.min(999,l.mistakes+1);save();}return {ok:false,reason:'Manifest, location or cargo safety check failed'};}
/* Dockline v2.7.0 — native cargo-handling station.
   No secondary inventory/currency/jobs. All ownership transitions call the
   original truck246Commit / fork250Pickup / fork250Drop / dockActionDone.
   Every certification is scoped to a live job, carton, ledger and handling phase.
*/
const QC270_EVENTS=180;let QC270_AUTH=false;
function qc270Data(){
 const d=qc260Dept();if(!d.cargo270||typeof d.cargo270!=='object'||Array.isArray(d.cargo270))
  d.cargo270={version:1,policy:{forklift:false,truck:false},events:[],stats:{checks:0,secured:0,truckHandled:0,forkPicked:0,forkDropped:0,blocked:0,recoveries:0,observedUnsafe:0,incidentCartons:0},seen:[]};
 const p=d.cargo270;if(!p.policy||typeof p.policy!=='object')p.policy={};for(const k of ['forklift','truck'])p.policy[k]=p.policy[k]===true;
 if(!Array.isArray(p.events))p.events=[];p.events=p.events.slice(-QC270_EVENTS);
 if(!Array.isArray(p.seen))p.seen=[];p.seen=p.seen.slice(-160);
 if(!p.stats||typeof p.stats!=='object')p.stats={};for(const k of ['checks','secured','truckHandled','forkPicked','forkDropped','blocked','recoveries','observedUnsafe','incidentCartons'])if(!Number.isFinite(p.stats[k])||p.stats[k]<0)p.stats[k]=0;
 return p;
}
function qc270Event(kind,detail={}){
 const p=qc270Data(),e={at:gameTimeAbsolute(),kind,jobId:Number.isFinite(detail.jobId)?detail.jobId:null,boxId:Number.isFinite(detail.boxId)?detail.boxId:null,stage:detail.stage||'',reason:detail.reason||''};
 p.events.push(e);if(p.events.length>QC270_EVENTS)p.events.shift();return e;
}
function qc270Policy(key,value){const p=qc270Data();if(!['truck','forklift'].includes(key))return {ok:false,reason:'Unknown policy'};
 if(value!==undefined){if(typeof value!=='boolean')return {ok:false,reason:'Invalid policy'};p.policy[key]=value;save();}return {ok:true,policy:{...p.policy}};
}
function qc270ForkContext(stage){const x=fork250Active();if(!x||!['pickup','drop'].includes(stage))return null;
 const m=x.manual,speed=Math.abs(Number(m.drive251?.speed)||0),center=Number(m.loadCenter254??100),stability=Number(m.lastStability251??100);
 return {x,stage,jobId:x.job.id,agentId:x.agent.id,type:m.type,carrying:!!m.carrying,
  speed,center,stability,height:m.forkHeight,at:[x.agent.x,x.agent.y],
  target:stage==='pickup'?m.from:m.to,quarantineRisk:!!x.job.qc269Pending,
  ready:stage==='pickup'?!m.carrying:!!m.carrying};
}
function qc270ForkKey(c){return `${c.jobId}:${c.agentId}:${c.stage}:${Math.round(c.at[0]*100)/100},${Math.round(c.at[1]*100)/100}:${c.carrying?'1':'0'}`;}
function qc270ForkAssessment(stage){const c=qc270ForkContext(stage);if(!c)return {ok:false,reason:'Claim a real forklift job first'};
 const reasons=[];if(!c.ready)reasons.push('wrong-load-phase');
 if(c.speed>.12)reasons.push('moving');if(c.height!==0)reasons.push('raised-forks');
 if(c.center<55)reasons.push('poor-load-center');if(c.stability<40)reasons.push('critical-stability');
 if(Math.hypot(c.at[0]-c.target[0],c.at[1]-c.target[1])>.15)reasons.push('not-at-checkpoint');
 // Supplier pallet custody and original dock capacity still checked by native handlers.
 return {ok:!reasons.length,reasons,jobId:c.jobId,agentId:c.agentId,type:c.type,
  stage,center:c.center,stability:c.stability,speed:c.speed,height:c.height,
  position:[...c.at],target:[...c.target],carrying:c.carrying,
  straps:{...(c.x.manual.cargo270Straps?.[stage]||{left:false,right:false})},
  certified:!!(c.x.manual.cargo270Cert?.[stage]===qc270ForkKey(c)),
  note:c.quarantineRisk?'A recorded impact on this job will enter native QC during actual unloading.':''};
}
function qc270ForkAction(stage,operation){const c=qc270ForkContext(stage);if(!c)return {ok:false,reason:'No active forklift job'};
 const m=c.x.manual,p=qc270Data();
 if(!['inspect','left','right','certify','recover'].includes(operation))return {ok:false,reason:'Unsupported handling action'};
 if(operation==='recover'){
  // Physical brake and fork lowering only. No stock, repair, clearance or settlement.
  if(m.drive251){m.drive251.speed=0;m.drive251.steer=0;}
  m.forkHeight=0;delete m.cargo270Cert;
  p.stats.recoveries++;qc270Event('forklift-corrective-stop',{jobId:c.jobId,stage});save();
  return {ok:true,assessment:qc270ForkAssessment(stage)};
 }
 if(operation==='inspect'){
  const check=qc270ForkAssessment(stage);p.stats.checks++;qc270Event('forklift-inspected',{jobId:c.jobId,stage,reason:check.reasons.join(',')});save();return {ok:true,assessment:check};
 }
 if(!m.cargo270Straps||typeof m.cargo270Straps!=='object')m.cargo270Straps={};
 if(!m.cargo270Straps[stage])m.cargo270Straps[stage]={left:false,right:false};
 if(operation==='left'||operation==='right'){
  m.cargo270Straps[stage][operation]=!m.cargo270Straps[stage][operation];
  if(m.cargo270Cert)delete m.cargo270Cert[stage];save();return {ok:true,assessment:qc270ForkAssessment(stage)};
 }
 const check=qc270ForkAssessment(stage);
 if(!check.ok)return {ok:false,reason:check.reasons.join(', '),assessment:check};
 if(!check.straps.left||!check.straps.right)return {ok:false,reason:'Secure both load restraints',assessment:check};
 if(!m.cargo270Cert||typeof m.cargo270Cert!=='object')m.cargo270Cert={};
 m.cargo270Cert[stage]=qc270ForkKey(c);p.stats.secured++;
 qc270Event('forklift-load-secured',{jobId:c.jobId,stage});save();return {ok:true,assessment:qc270ForkAssessment(stage)};
}
function qc270GateFork(x,stage){const p=qc270Data();if(!p.policy.forklift)return true;
 const c=qc270ForkContext(stage);const check=qc270ForkAssessment(stage);
 if(!c||c.jobId!==x?.job?.id||c.agentId!==x?.agent?.id||!check?.ok||!check.certified){p.stats.blocked++;qc270Event('forklift-blocked',{jobId:x?.job?.id??null,stage,reason:check?.reasons?.join(',')||'certification-missing'});return false;}
 return true;
}
function qc270OnForkPickup(x){const p=qc270Data();p.stats.forkPicked++;qc270Event('native-forklift-pickup',{jobId:x.job.id,stage:'pickup'});
 if(x.manual.cargo270Cert)delete x.manual.cargo270Cert.pickup;
}
function qc270OnForkDrop(x){const p=qc270Data();p.stats.forkDropped++;qc270Event('native-forklift-drop',{jobId:x.job.id,stage:'drop'});
}
function qc270ForkTelemetry(x,r){if(!x?.manual?.carrying)return;
 const m=x.manual,issue=r?.warning||'',before=m.cargo270LastHazard||'';
 if(issue==='obstacle'||issue==='protective-stop'||(Number(r?.stability)<45&&Number.isFinite(r?.stability))){
  const k=issue||'low-stability';if(before!==k){qc270Data().stats.observedUnsafe++;qc270Event('unsafe-handling-observed',{jobId:x.job.id,stage:'transit',reason:k});}
  m.cargo270LastHazard=k;
 }else m.cargo270LastHazard='';
}
function qc270OnDockUnload(j,batch){const p=qc270Data();for(const b of batch){if(!b?.handlingDamage269)continue;
  const key=`${b.id}:${b.handlingDamage269.incidentId}`;if(p.seen.includes(key))continue;
  p.seen.push(key);p.seen=p.seen.slice(-160);p.stats.incidentCartons++;
  qc270Event('original-carton-QC-required',{boxId:b.id,jobId:j.id,stage:'unloaded',reason:b.handlingDamage269.category});
 }}
function qc270TruckContext(kind,id){if(!['inbound','outbound'].includes(kind))return null;
 const v=vehicleFor(kind,id),item=truck246Next(kind,id),ledger=truck246Loading(kind,id);
 if(!v||!item||!ledger||v.manual241?.mode!=='cargo')return null;
 return {kind,id,v,item,ledger};
}
function qc270TruckKey(c){return `${c.kind}:${c.id}:${c.item.boxId}:${c.ledger.page}:${c.ledger.handled}`;}
function qc270TruckInspect(kind,id){const c=qc270TruckContext(kind,id);if(!c)return {ok:false,reason:'Park and claim an original manual truck manifest'};
 const proposal=c.v.manual241.cargo270Work||{},slot=Number.isInteger(proposal.slot)?proposal.slot:-1;
 const geometry=slot>=0?window.DocklineCargoStability247?.inspect?.(c.ledger,c.item,slot,kind):null;
 const accepted=qc270TruckKey(c),certified=proposal.key===accepted&&proposal.certified===true&&geometry?.ok;
 const b=state.boxes.find(b=>b.id===c.item.boxId),held=!!(b&&(cargoQualityHeld259(b)||qc2610Quarantined(b)));
 return {ok:true,kind,id,boxId:c.item.boxId,sku:c.item.sku,weight:c.item.weight,remaining:c.item.remaining,
  page:c.ledger.page,handled:c.ledger.handled,slot,spreaderRequired:!!geometry?.requiredSpreader,
  geometryOK:!!geometry?.ok,problem:geometry&&!geometry.ok?geometry.key:'',
  left:proposal.key===accepted&&proposal.left===true,right:proposal.key===accepted&&proposal.right===true,
  spreader:proposal.key===accepted&&proposal.spreader===true,certified:!!certified,held,
  placementCount:c.ledger.placed.length};
}
function qc270TruckAction(kind,id,operation,slot){const c=qc270TruckContext(kind,id);if(!c)return {ok:false,reason:'No live original manual truck cargo'};
 const w=c.v.manual241,p=qc270Data(),key=qc270TruckKey(c);
 if(operation==='inspect'){
  p.stats.checks++;qc270Event('truck-original-carton-inspected',{jobId:id,boxId:c.item.boxId,stage:kind});save();return {ok:true,assessment:qc270TruckInspect(kind,id)};
 }
 if(operation==='reset'){w.cargo270Work=null;save();return {ok:true,assessment:qc270TruckInspect(kind,id)};}
 if(operation==='slot'){
  if(!Number.isInteger(slot)||slot<0||slot>=25)return {ok:false,reason:'Invalid loading position'};
  const geometry=window.DocklineCargoStability247?.inspect?.(c.ledger,c.item,slot,kind);
  if(!geometry?.ok)return {ok:false,reason:geometry?.key||'Unsafe placement'};
  w.cargo270Work={key,slot,left:false,right:false,spreader:false,certified:false};save();return {ok:true,assessment:qc270TruckInspect(kind,id)};
 }
 const proof=w.cargo270Work;
 if(!proof||proof.key!==key||!Number.isInteger(proof.slot))return {ok:false,reason:'Select and inspect an actual safe loading slot'};
 if(['left','right','spreader'].includes(operation)){
  proof[operation]=!proof[operation];proof.certified=false;save();return {ok:true,assessment:qc270TruckInspect(kind,id)};
 }
 if(operation!=='certify')return {ok:false,reason:'Unsupported loading action'};
 const safety=window.DocklineCargoStability247?.validate?.(c.ledger,c.item,proof.slot,kind,
  {boxId:c.item.boxId,slot:proof.slot,page:c.ledger.page,handled:c.ledger.handled,left:proof.left,right:proof.right,spreader:proof.spreader});
 if(!safety?.ok)return {ok:false,reason:safety?.key||'Unsafe cargo restraint'};
 const b=state.boxes.find(b=>b.id===c.item.boxId);
 if(!b||cargoQualityHeld259(b)||qc2610Quarantined(b))return {ok:false,reason:'Original carton is quality-held or quarantined'};
 proof.certified=true;p.stats.secured++;qc270Event('truck-load-certified',{jobId:id,boxId:b.id,stage:kind});save();return {ok:true,assessment:qc270TruckInspect(kind,id)};
}
function qc270GateTruck(kind,id,item,slot){if(!qc270Data().policy.truck)return {ok:true};
 const c=qc270TruckContext(kind,id),w=c?.v?.manual241?.cargo270Work;
 if(!c||c.item.boxId!==item.boxId||w?.key!==qc270TruckKey(c)||!w.certified||w.slot!==slot){
  qc270Data().stats.blocked++;qc270Event('truck-safety-certification-required',{jobId:id,boxId:item?.boxId,stage:kind});
  return {ok:false,reason:'Use Cargo Operations to inspect, secure and certify this original carton'};
 }
 return {ok:true};
}
function qc270ScopedTruckTransfer(kind,id){QC270_AUTH=true;try{return truck241Transfer(kind,id);}finally{QC270_AUTH=false;}}
function qc270OnTruckCommit(kind,id,item,slot,result){if(!result?.ok)return;
 const p=qc270Data(),key=`${kind}:${id}:${item.boxId}:${slot}`;
 if(!p.seen.includes(key)){p.seen.push(key);p.seen=p.seen.slice(-160);p.stats.truckHandled++;qc270Event('native-truck-cargo-placed',{jobId:id,boxId:item.boxId,stage:kind});}
 const v=vehicleFor(kind,id);if(v?.manual241)delete v.manual241.cargo270Work;
}
function qc270CommitTruck(kind,id){const c=qc270TruckContext(kind,id);if(!c)return {ok:false,reason:'No live carton'};
 const w=c.v.manual241.cargo270Work;if(!w||w.key!==qc270TruckKey(c)||w.certified!==true)return {ok:false,reason:'Certify both straps and the safe placement first'};
 const proof={boxId:c.item.boxId,slot:w.slot,page:c.ledger.page,handled:c.ledger.handled,left:w.left,right:w.right,spreader:w.spreader};
 return truck246Commit(kind,id,c.item.boxId,w.slot,proof);
}
function qc270Snapshot(){const p=qc270Data(),f=fork250Active(),trucks=truck241List().filter(t=>t.mode==='cargo');
 return {version:'2.7.0',siteId:activeSiteId,policy:{...p.policy},stats:{...p.stats},
  forklift:f?{...qc270ForkAssessment(f.manual.carrying?'drop':'pickup'),active:true}:null,
  trucks:trucks.slice(0,16).map(t=>({...t,handling:qc270TruckInspect(t.kind,t.id)})),
  incidents:(window.DocklineSafetyDispatch2611?.snapshot?.().cases||[]).filter(c=>c.nativeQuarantined).slice(0,12),
  events:p.events.slice(-30).reverse(),interpretation:'Counts are actual native work, checked handling and documented incidents; no synthetic stock or savings.'};
}
window.DocklineCargo270={snapshot:qc270Snapshot,policy:qc270Policy,forkInspect:qc270ForkAssessment,forkAction:qc270ForkAction,
 truckInspect:qc270TruckInspect,truckAction:qc270TruckAction,truckCommit:qc270CommitTruck,version:'2.7.0'};

function truck246Commit(kind,id,boxId,slot,safetyProof247){
 const item=truck246Next(kind,id),l=truck246Loading(kind,id);
 if(!item||!l||!Number.isInteger(slot)||slot<0||slot>=25||Number(boxId)!==item.boxId)return truck246Reject(kind,id);
 const validator=window.DocklineCargoRules246?.validate;
 if(typeof validator!=='function')return {ok:false,reason:'Cargo safety validator unavailable'};
 const check=validator(l,item,slot,kind);
 if(!check.ok)return truck246Reject(kind,id);
 // New hands-on sessions submit a one-time restraint / stacking proof. Native
 // state verifies the proof before its single authoritative carton transfer.
 // Optional argument preserves older v2.4.6 saves and automated clients.
 if(safetyProof247!==undefined){
  const verify=window.DocklineCargoStability247?.validate?.(l,item,slot,kind,safetyProof247);
  if(!verify?.ok)return {ok:false,reason:'Unsafe pallet, missing restraint or outdated cargo proof',safety:verify?.key||'unavailable'};
 }
 const handlingPermit=qc270GateTruck(kind,id,item,slot);if(!handlingPermit.ok)return handlingPermit;
 // Recheck immediately before commit. No asynchronous window between physical
 // validation and the existing native dockActionDone; one status transition.
 const next=truck246Next(kind,id);
 if(!next||next.boxId!==item.boxId)return {ok:false,reason:'Cargo changed during handling'};
 const result=qc270ScopedTruckTransfer(kind,id);
 if(!result.ok||result.handled!==1)return result;
 l.placed.push({slot,boxId:item.boxId,sku:item.sku,weight:item.weight});
 l.history.push({slot,boxId:item.boxId,sku:item.sku,weight:item.weight,page:l.page,secured247:safetyProof247!==undefined,spreader247:!!safetyProof247?.spreader});
 l.handled++;l.safe++;
 if(l.placed.length===25&&result.remaining>0){l.placed=[];l.page++;}
 if(result.finished){
  l.finished=true;
  l.score=Math.max(0,Math.min(100,100-l.mistakes*7));
  // Existing single manifest bonus remains the ONLY manual cash payment:
  // full-manifest ceiling remains €18, no second transaction.
  if(result.bonus>0){const stats=truck241Progress();const extra=Math.max(0,Math.min(18-dl3010ManualLedger(vehicleFor(kind,id)).paid,l.mistakes===0?2:0));
   if(extra>0){const vehicle=vehicleFor(kind,id);
    const granted=dl3010PayManual(vehicle,dl3010ManualLedger(vehicle).paid+extra,'Safe loading quality within capped manifest bonus');
    if(vehicle?.manual241)vehicle.manual241.reward=dl3010ManualLedger(vehicle).paid;
    result.bonus+=granted;}
  }
 }
 qc270OnTruckCommit(kind,id,item,slot,result);
 save();return {...result,score:Math.max(0,100-l.mistakes*7),slot,boxId:item.boxId};
}
function truck241Release(kind,id){
 const v=vehicleFor(kind,id);if(!v||!v.manual241)return {ok:false,reason:'No manual control'};
 if(['driving','cargo'].includes(v.manual241.mode)){
  // Reward the original work already completed, at most €17 until final full
  // manifest completion. Repeated claims/releases pay only the unpaid delta.
  // No bonus for parking, empty handback or practice-only controls.
  let granted=0;
  const ledger=dl3010ManualLedger(v);
  if(v.manual241.mode==='cargo'&&ledger.handled>0){
   const total=dl3010ManifestCount(v);
   granted=dl3010PayManual(v,Math.min(17,Math.round(18*Math.min(total,ledger.handled)/total)),'Partial native truck handling before automation handback');
  }
  v.manual241=null;save();return {ok:true,partialBonus:granted};
 }
 return {ok:true};
}
function truck241List(){return state.vehicles.filter(v=>['inbound','outbound'].includes(v.kind)&&!['gone','departing'].includes(v.phase)).map(v=>({id:v.kind==='inbound'?v.deliveryId:v.orderId,vehicleId:v.id,kind:v.kind,dock:v.dock,phase:v.phase,mode:v.manual241?.mode||'auto',remaining:truck241Remaining(v),handled:v.manual241?.handled||0,drive:v.manual241?.drive||null,yard243:v.manual241?.yard243||null,parkResult243:v.manual241?.parkResult243||null}));}
function truck241Drive(kind,id,drive){const v=vehicleFor(kind,id);if(!v||v.manual241?.mode!=='driving')return false;
 for(const k of ['x','y','angle','trailerAngle','steer','speed','hits','elapsed243','cooldown243'])if(Number.isFinite(drive[k]))v.manual241.drive[k]=Math.max(k==='speed'?-2:-1000,Math.min(k==='speed'?2:1000,drive[k]));
 if(drive.jackknife!==undefined)v.manual241.drive.jackknife=!!drive.jackknife;
 window.DocklineTruckPhysics242?.hydrate(v.manual241.drive);
 v.progress=Math.max(0,Math.min(.98,(4.7-v.manual241.drive.y)/3.85));return true;
}
function migrateDockPolicy(s){
 if(s.dockPolicyVersion===1)return s;
 // Preserve previously accepted trucks, even if they exceed new dock capacity.
 for(const b of s.boxes){if(b.dockBuffered===undefined)b.dockBuffered=['truck','dock'].includes(b.status);}
 // Replace only old, unaccepted 32-carton offers; no accepted delivery is lost.
 s.trucks=[];s.truckScheduleDay=null;s.dockPolicyVersion=1;
 return s;
}
function deliveryDockBusy(dock){
 if((window.DocklineParts231?.db?.(state)?.orders||[]).some(o=>o.supplier&&o.bay?.join(',')===dock&&((!o.bayReleased&&['approaching-bay','unloading','putaway','needs-stockroom','staging'].includes(o.state))||(o.departing&&Number(o.bayDeparture)<12))))return true;
 if(state.vehicles?.some(v=>v.kind==='inbound'&&v.dock===dock&&v.phase!=='gone'))return true;
 return state.deliveries.some(d=>d.dock===dock&&deliveryBoxes(d).some(b=>['truck','dock','toScale'].includes(b.status))) ||
  state.jobs.some(j=>j.kind==='receive'&&state.boxes.find(b=>b.id===j.boxId)?.inboundDock===dock) ||
  state.jobs.some(j=>j.kind==='putaway'&&j.flow===2&&j.step===0&&state.boxes.find(b=>b.id===j.boxId)?.inboundDock===dock);
}
function migrateReceiving(s){
 if(s.receivingVersion===1)return s;
 // Earlier versions treated unloaded, unweighed cartons as already standing at the scale.
 // Preserve their progress instead of inventing new pickup tasks retroactively.
 for(const b of s.boxes){if(b.status==='dock')b.status='atScale';}
 s.receivingVersion=1;
 return s;
}
function boxColor(q,unknown=false){return unknown?'#15191f':['','#ff7775','#ffdb72','#71c5ff','#8de8a4'][Math.max(1,Math.min(4,q||1))];}
function qtyPill(b){if(b.unknown)return '<span class="qty-pill qty-unknown" title="Quantity unknown. Send to inventory station or manually count.">BLACK · ? items</span>';const q=Math.max(0,Number(b.qty)||0);return `<span class="qty-pill qty-${Math.max(0,Math.min(4,q))}" title="${q} individual items inside box">${q} / 4 items</span>`;}
function storedUnits(){return state.boxes.filter(b=>['stored','upperStored'].includes(b.status)&&!b.unknown&&!b.isPickPackage).reduce((n,b)=>n+(b.qty||0),0);}
function rackAt(k){return state.racks[k];}
function levelBoxes(k,l){return state.boxes.filter(b=>(b.relocation372&&b.target?.rack===k&&b.target.level===l)||((b.location?.rack===k&&b.location.level===l&&['stored','reserved','retrieving','lowered','atPick','returning','returnCached','tallying','counting','verticalQueuedUp'].includes(b.status))||(b.target?.rack===k&&b.target.level===l&&['assigned','moving','cached'].includes(b.status))));}
function columnBoxes(k,l,c){return levelBoxes(k,l).filter(b=>(b.location?.rack===k?b.location.column:b.target?.column)===c);}
function freeAt(k,l,c=null){return c===null?LEVEL_CAP-levelBoxes(k,l).length:(COL_CAP[c]||0)-columnBoxes(k,l,c).length;}
function firstFreeColumn(k,l){return [2,3,4].find(c=>freeAt(k,l,c)>0)||null;}
function cacheOwner(k){return state.boxes.find(b=>b.relocation372&&(b.location?.rack===k||b.target?.rack===k)||b.cacheRack===k&&(['moving','cached','retrieving','lowered','returnCached'].includes(b.status)||['tallying','counting'].includes(b.status)));}
function addr(loc){return `${rackName(loc.rack)}-L${String(loc.level).padStart(2,'0')}-C${String(loc.column||2).padStart(2,'0')}`;}
// v5.8: physical shelf occupancy is not the same as capacity already reserved
// for cartons still on a truck, at a scale or travelling to the C01 cache.
// 'reserved' below means reserved for an outbound order: that box STILL sits on a shelf.
// The shelf becomes physically empty only when retrieval finishes into C01 ('lowered').
// Distinguish shelf-occupied cartons from addresses RESERVED for a future arrival
// or a partially picked carton returning from its station.  The old renderer
// drew all three as solid cartons, making almost-empty racks appear full.
function validRackLocation(loc){
 return !!(loc&&state.racks[loc.rack]&&loc.level>=1&&loc.level<=state.racks[loc.rack].levels);
}
function shelfBox(b){
 if(!validRackLocation(b.location)||b.isPickPackage)return false;
 if(['stored','reserved','retrieving','verticalQueuedUp'].includes(b.status))return true;
 // Audit cartons remain physically on the shelf until a carrier picks them up.
 return ['tallying','counting'].includes(b.status)&&(!b.auditPosition||b.auditPosition==='rack');
}
function heldReturnBox(b){
 if(!validRackLocation(b.location)||b.isPickPackage||shelfBox(b))return false;
 return ['lowered','atPick','returning','returnCached','tallying','counting'].includes(b.status);
}
function plannedBox(b){
 return validRackLocation(b.target)&&['assigned','moving','cached'].includes(b.status);
}
function storageSummary(){
 const total=Object.values(state.racks).reduce((n,r)=>n+r.levels*LEVEL_CAP,0);
 let occupied=0,planned=0,returnHeld=0;
 for(const b of state.boxes){
  if(shelfBox(b))occupied++;
  else if(heldReturnBox(b))returnHeld++;
  else if(plannedBox(b))planned++;
  if(b.relocation372&&validRackLocation(b.target))planned++;
 }
 const empty=Math.max(0,total-occupied);
 const assignable=Math.max(0,empty-planned-returnHeld);
 return {total,occupied,planned,returnHeld,empty,assignable};
}
// A slot can be empty and *reserved* at the same time.  Do not confuse
// 'physically empty' with 'available to assign'.  Physical carton counts
// change ONLY when a carton actually arrives or leaves the shelf.
function stored(){return storageSummary().occupied;}
function flowSnapshot(){
 const byStatus={};for(const b of state.boxes)byStatus[b.status]=(byStatus[b.status]||0)+1;
 const summary=storageSummary();
 const pending=state.jobs.filter(j=>j.kind==='putaway');
 const atScale=(byStatus.atScale||0)+(byStatus.sorted||0)+(byStatus.overweight||0);
 const inbound=state.boxes.filter(b=>['truck','dock','toScale'].includes(b.status)).length;
 const stranded=pending.filter(j=>j.agentId===null&&j.step===0).length;
 return {...summary,inbound,atScale,putaway:pending.length,waiting: stranded,active:pending.length-stranded,
  transit:byStatus.moving||0,atCache:byStatus.cached||0,availableWorkers:state.agents.filter(a=>a.kind==='worker'&&!a.work).length,
  workers:state.agents.filter(a=>a.kind==='worker').length};
}
function avail(){let total=0;for(const [k,r] of Object.entries(state.racks))for(let l=1;l<=r.levels;l++)total+=freeAt(k,l);return total;}
function rackAccess(k,kind='worker'){const [x,y]=k.split(',').map(Number);let list=nbr(x,y).filter(p=>traversable(tile(...p),kind,...p));if(!list.length)return null;const origin=(all('sort')[0]||[2,11]);return list.sort((a,b)=>(Math.abs(a[0]-origin[0])+Math.abs(a[1]-origin[1]))-(Math.abs(b[0]-origin[0])+Math.abs(b[1]-origin[1])))[0];}
function accessPath(k,kind,from){const [x,y]=k.split(',').map(Number);let list=nbr(x,y).filter(p=>traversable(tile(...p),kind,...p)).map(p=>({p,r:path(from,p,kind)})).filter(a=>a.r);list.sort((a,b)=>a.r.length-b.r.length);return list[0]?.p||null;}
function agent(kind,x,y){return{id:state.nextId++,kind,x,y,battery:100,work:null,route:[],phase:'idle',from:null,to:null,wait:0,carrying:false,homeDock:null,speedLevel:1,trafficTile:null,trafficWait:0};}
function makeBox(delId,sku,qty){return {id:state.nextId++,deliveryId:delId,sku,qty,unknown:rand()<.14,gross:Math.round((qty*PRODUCTS[sku].unit+0.6)*10)/10,status:'truck',scan:null,target:null,location:null,orderId:null};}
// Upgrade older saves with interior docks to wall-mounted dock doors.
// All in-progress shipments keep their IDs and are rebound to the relocated door.
function migrateExteriorDocks(s){
 if(s.exteriorDockVersion===1&&[...s.grid.flatMap((row,y)=>row.map((t,x)=>({t,x,y})))].filter(p=>['inbound','outbound'].includes(p.t)).every(p=>wallTile(p.x,p.y,s.w,s.h)))return s;
 let moved=0;const docks=[];
 for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++)if(['inbound','outbound'].includes(s.grid[y][x])&&!wallTile(x,y,s.w,s.h))docks.push({x,y,type:s.grid[y][x]});
 for(const d of docks){
  const candidates=[];
  for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++){
   if(!wallTile(x,y,s.w,s.h)||!['floor','road'].includes(s.grid[y][x]))continue;
   const side=wallSide(x,y,s.w,s.h),prefer=d.type==='inbound'?'west':'east';
   const [nx,ny]=outwardNormal(side),inner=[x-nx,y-ny];
   if(!inner.every(Number.isInteger)||inner[0]<0||inner[1]<0||inner[0]>=s.w||inner[1]>=s.h)continue;
   // Keep existing structures intact: do not place a door behind a rack or machine.
   if(!['floor','road'].includes(s.grid[inner[1]][inner[0]])&&!(inner[0]===d.x&&inner[1]===d.y))continue;
   const score=Math.abs(d.x-x)+Math.abs(d.y-y)+(side!==prefer?20:0)+(s.grid[y][x]==='road'?3:0);
   candidates.push({x,y,score});
  }
  candidates.sort((a,b)=>a.score-b.score);
  if(!candidates.length)continue;
  const p=candidates[0],old=K(d.x,d.y),to=K(p.x,p.y),oldWas=d.type;
  const oldConveyorConnected=[[d.x-1,d.y],[d.x+1,d.y],[d.x,d.y-1],[d.x,d.y+1]].some(([x,y])=>x>=0&&y>=0&&x<s.w&&y<s.h&&s.grid[y][x]==='conveyor');
  s.grid[d.y][d.x]=oldConveyorConnected?'conveyor':'road';s.grid[p.y][p.x]=oldWas;
  // Connect the new loading door to the old internal transport network using
  // floor / road tiles only. Existing machinery and storage racks are never deleted.
  const q=[[p.x,p.y]],seen=new Set([to]),from=new Map();let reached=false;
  for(let i=0;i<q.length&&!reached;i++){
   const [cx,cy]=q[i],ck=K(cx,cy);
   if(ck===old){reached=true;break;}
   for(const [nx,ny] of [[cx-1,cy],[cx+1,cy],[cx,cy-1],[cx,cy+1]]){
    const nk=K(nx,ny);if(nx<0||ny<0||nx>=s.w||ny>=s.h||seen.has(nk))continue;
    if(nk!==old&&!['floor','road'].includes(s.grid[ny][nx]))continue;
    seen.add(nk);from.set(nk,ck);q.push([nx,ny]);
   }
  }
  if(reached){for(let k=old;k&&k!==to;k=from.get(k)){
   const [x,y]=k.split(',').map(Number);
   if(s.grid[y][x]==='floor')s.grid[y][x]=oldConveyorConnected?'conveyor':'road';
  }}
  for(const t of s.trucks||[])if(t.dock===old)t.dock=to;
  for(const e of s.deliveries||[])if(e.dock===old)e.dock=to;
  for(const v of s.vehicles||[])if(v.dock===old)v.dock=to;
  for(const b of s.boxes||[])if(b.inboundDock===old)b.inboundDock=to;
  for(const a of s.agents||[])if(a.homeDock===old)a.homeDock=to;
  if(s.extraTruckLast&&s.extraTruckLast[old]!==undefined){s.extraTruckLast[to]=s.extraTruckLast[old];delete s.extraTruckLast[old];}
  moved++;
 }
 s.exteriorDockVersion=1;
 if(moved){s.events=s.events||[];s.events.unshift({day:s.day,title:'Exterior dock conversion',msg:`${moved} legacy interior dock(s) moved to the outside walls. Truck IDs, deliveries, cartons and jobs retained. Check outdoor apron and connecting routes.`});}
 return s;
}
function fresh(){let g=Array.from({length:18},()=>Array(26).fill('floor'));
let s={v:5,auditVersion:1,auditJobs:[],itemVersion:2,clockVersion:2,receivingVersion:1,dockPolicyVersion:1,dockOperationsVersion:1,vehicles:[],extraTruckLast:{},seed:20261028,day:1,time:0,running:false,speed:1,cash:68000,rep:65,w:26,h:18,grid:g,racks:{},boxes:[],deliveries:[],trucks:[],truckScheduleDay:null,outOffers:[],orders:[],jobs:[],agents:[],events:[],nextId:1,tool:'inspect',putawayMode:'balanced',assignmentCounter:0,autoReceiving:true,autoFlowTick:0,payrollAccrued:0,payrollPaid:0,robotTarget:{...DEFAULT_ROBOT_TARGET},robotStats:Object.fromEntries(STAGES.map(s=>[s,{robot:0,human:0}])),robotPolicyCursor:Object.fromEntries(STAGES.map(s=>[s,0])),shiftLength:SHIFT,requestSize:25,requestSkus:2,requestPickHours:8,requestPackHours:16,shipped:0,failed:0,earned:0,expenses:0};
state=s;function put(type,coords){for(const [x,y]of coords){g[y][x]=type;if(type==='rack')s.racks[K(x,y)]={levels:4};}}
put('rack',[[7,5],[9,5],[11,5],[13,5],[7,7],[9,7],[11,7],[13,7]]);
put('inbound',[[0,11]]);put('sort',[[4,11]]);put('pick',[[18,11]]);put('pack',[[21,11]]);put('outbound',[[25,11]]);put('charge',[[16,10]]);
let roads=[];for(let x=5;x<=20;x++)if(![18].includes(x))roads.push([x,11]);for(let x of [6,8,10,12,14])for(let y=5;y<=10;y++)roads.push([x,y]);for(let x=5;x<=16;x++)roads.push([x,9]);for(let x=1;x<=24;x++)if(![4,18,21].includes(x))roads.push([x,12]);roads.push([1,11],[2,11],[3,11],[22,11],[23,11],[24,11]);roads.push([16,10],[17,10],[18,10],[19,10],[20,10]);
for(const [x,y]of roads)if(g[y][x]==='floor')g[y][x]='road';
s.exteriorDockVersion=1;s.agents.push(agent('worker',4,11),agent('worker',5,11),agent('packer',21,11));
rebalanceDockStaff();refreshTrucks();log('Warehouse opened','Auto Receive starts enabled. Hire workers first. Racks begin with 4 levels and 4 columns: C01 is transfer cache; C02–04 share 8 permanent carton spaces per level. High levels need a big lift.');return s;}
function stationPosition(key){return key.split(',').map(Number);}
function stationType(role){return role==='picker'?'pick':'pack';}
function stationCode(type,key){return `${type==='pick'?'PICK':'PACK'}-${String(state.stationNumbers?.[type]?.[key]||'?').padStart(2,'0')}`;}
function stationWorkers(type,key){const role=type==='pick'?'picker':'packer';return state.agents.filter(a=>a.kind===role&&a.stationKey===key);}
function stationJobs(type,key){return state.jobs.filter(j=>j.kind==='retrieve'&&(type==='pick'?j.pickStation:j.packStation)===key);}
function ensureStationControl(s){
 s.stationNumbers ||= {pick:{},pack:{}};
 s.nextStationNumber ||= {pick:1,pack:1};
 for(const type of ['pick','pack']){
  s.stationNumbers[type] ||= {};
  const current=[];
  for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++)if(s.grid[y][x]===type)current.push(K(x,y));
  for(const key of current)if(!s.stationNumbers[type][key])s.stationNumbers[type][key]=s.nextStationNumber[type]++;
 }
 // Legacy packers belong to a single packing station; they can no longer wander
 // between stations or perform transportation jobs.
 const packs=Object.keys(s.stationNumbers.pack).filter(k=>s.grid[+k.split(',')[1]]?.[+k.split(',')[0]]==='pack');
 const picks=Object.keys(s.stationNumbers.pick).filter(k=>s.grid[+k.split(',')[1]]?.[+k.split(',')[0]]==='pick');
 for(const a of s.agents){
  if(a.kind==='picker'||a.kind==='packer'||a.kind==='packMachine'||a.kind==='packbot'||a.kind==='pickArm'){
   const list=['picker','pickArm'].includes(a.kind)?picks:packs;
   if(!list.includes(a.stationKey))a.stationKey=list[0]||null;
   if(a.stationKey&&!a.work){const [x,y]=stationPosition(a.stationKey);a.x=x;a.y=y;}
  }
 }
 // Existing warehouses are granted a picker at their first station, to preserve
 // active saves created before station-bound picking operators existed.
 if(!s.stationOperatorsVersion){
  if(picks.length&&!s.agents.some(a=>a.kind==='picker')){
   const [x,y]=stationPosition(picks[0]);const a=agent('picker',x,y);a.stationKey=picks[0];s.agents.push(a);
  }
  s.stationOperatorsVersion=1;
 }
 for(const j of s.jobs){
  if(j.kind!=='retrieve')continue;
  if(!picks.includes(j.pickStation))j.pickStation=picks[0]||null;
  if(!packs.includes(j.packStation))j.packStation=packs[0]||null;
 }
 return s;
}
function stationAvailable(type){return all(type).map(p=>K(...p)).filter(k=>state.stationNumbers[type]?.[k]).sort((a,b)=>state.stationNumbers[type][a]-state.stationNumbers[type][b]);}
function leastBusyStation(type){
 const keys=stationAvailable(type);
 return keys.sort((a,b)=>stationJobs(type,a).length-stationJobs(type,b).length||state.stationNumbers[type][a]-state.stationNumbers[type][b])[0]||null;
}
function assignOrderStation(j){
 j.pickStation=leastBusyStation('pick');
 j.packStation=leastBusyStation('pack');
}
function redistributeNewJobs(type){
 // Construction of a new workstation immediately shares unstarted orders, but
 // never teleports a task already in motion to a different workstation.
 const waiting=state.jobs.filter(j=>j.kind==='retrieve'&&j.step===0&&j.agentId===null&& !j.waitingCarrierId);
 const keys=stationAvailable(type);if(!keys.length)return;
 for(let i=0;i<waiting.length;i++){
  const j=waiting[i],target=keys[i%keys.length];
  if(type==='pick')j.pickStation=target;else j.packStation=target;
 }
}
function hireStationOperator(type,key){
 if(!['pick','pack'].includes(type)||tile(...stationPosition(key))!==type)return toast('Choose a valid station.',true);
 const role=type==='pick'?'picker':'packer',price=STAFF_COST[role];
 if(state.cash<price)return toast('Need '+MONEY(price),true);
 const [x,y]=stationPosition(key),a=agent(role,x,y);a.stationKey=key;
 state.agents.push(a);employeeDefaults(a);state.cash-=price;state.expenses+=price;window.DocklineFinance?.tagExpense(price,activeSiteId,'warehouse.recruitment','New station operator');
 log('Station operator hired',`${stationCode(type,key)}: operator #${a.id} hired for ${MONEY(price)}. Operator stays at the assigned station.`);
 save();render();
}
function releaseStationOperator(type,key){
 const person=stationWorkers(type,key).find(a=>!a.work);
 if(!person)return toast('No idle operator at this station to release.',true);
 state.agents=state.agents.filter(a=>a!==person);log('Operator released',`${stationCode(type,key)}: employee #${person.id} released.`);save();render();
}
function rebalanceDockStaff(){
 const docks=all('inbound').map(dockKey).sort((a,b)=>{const [ax,ay]=a.split(',').map(Number),[bx,by]=b.split(',').map(Number);return ay-by||ax-bx;});
 const handlers=state.agents.filter(a=>a.kind==='worker').sort((a,b)=>a.id-b.id);
 handlers.forEach((a,i)=>{if(a.work&&docks.includes(a.homeDock))return; a.homeDock=docks.length?(docks.includes(a.manualDock330)?a.manualDock330:docks[i%docks.length]):null;});
 return docks;
}
function dockStaff(){const docks=all('inbound').map(dockKey).sort((a,b)=>{const [ax,ay]=a.split(',').map(Number),[bx,by]=b.split(',').map(Number);return ay-by||ax-bx;});return docks.map(k=>({dock:k,handlers:state.agents.filter(a=>a.kind==='worker'&&a.homeDock===k),pending:state.jobs.filter(j=>j.kind==='putaway'&&state.boxes.find(b=>b.id===j.boxId)?.inboundDock===k).length}));}
function ensureOperations(s){
 // Clear stale scale occupancy flags from historical saves, leaving cartons
 // still physically waiting at the scale intact.
 for(const box of s.boxes||[]){
  if(box.scaleBuffered&&!['atScale','overweight','sorted','assigned','moving'].includes(box.status))box.scaleBuffered=false;
 }
 s.robotTarget=s.robotTarget||{...DEFAULT_ROBOT_TARGET};
 for(const stage of STAGES)if(![0,25,50,75,100].includes(s.robotTarget[stage]))s.robotTarget[stage]=25;
 s.robotStats=s.robotStats||{};s.robotPolicyCursor=s.robotPolicyCursor||Object.fromEntries(STAGES.map(stage=>[stage,0]));
 for(const stage of STAGES)if(!s.robotStats[stage])s.robotStats[stage]={robot:0,human:0};
 if(typeof s.autoReceiving!=='boolean')s.autoReceiving=true;
 if(!Number.isFinite(s.autoFlowTick))s.autoFlowTick=0;
 if(!s.extraTruckLast||typeof s.extraTruckLast!=='object'||Array.isArray(s.extraTruckLast))s.extraTruckLast={};
 if(!s.rd||typeof s.rd!=='object')s.rd={lab:false,levels:{},project:null,completed:0};
 for(const a of s.agents){if(a.homeDock===undefined)a.homeDock=null;if(![1,2,3].includes(a.speedLevel))a.speedLevel=1;if(a.trafficTile===undefined)a.trafficTile=null;if(!Number.isFinite(a.trafficWait))a.trafficWait=0;if(a.trafficYield===undefined)a.trafficYield=null;if(a.trafficBlocker===undefined)a.trafficBlocker=null;}
 // Jobs already in motion keep their v5.4 leg sequence. Unstarted jobs use the new actual inbound-dock pickup.
 for(const j of s.jobs){if(j.flow===undefined&&j.kind==='putaway'&&j.step===0&&j.agentId===null&&s.boxes.find(b=>b.id===j.boxId)?.status==='assigned')j.flow=2;}
 ensureWorkers(s);rebalanceDockStaff();return s;
}
function setRobotTarget(stage,value){if(!STAGES.includes(stage)||![0,25,50,75,100].includes(+value))return;state.robotTarget[stage]=+value;log('Robot utilization updated',`${stage}: ${value}% robot target. At 100%, eligible work waits for a robot; mandatory shelf retrieval still uses handlers/lifts.`);save();renderFleet();}
function exportCompany(){
 if(!simulatingBackground)for(const local of multiSiteStates.values())synchronizeCompany(state,local);
 const hq=multiSiteStates.get(1)||state;
 const regional=state.world||hq.world;
 const extra={};
 for(const [id,local] of multiSiteStates)if(id!==1){
  const {world,multiSiteSaves,activeSiteId,...interior}=local;
  extra[id]={...interior,running:false};
 }
 const {multiSiteSaves,activeSiteId:oldId,...hqClean}=hq;
 return {...hqClean,world:regional,cash:state.cash,rep:state.rep,day:state.day,time:state.time,
  running:false,earningsSharedVersion:1,multiSiteVersion:1,multiSiteSaves:extra,activeSiteId};
}
function save(){if(simulatingBackground)return;window.DocklineFinance?.reconcile();try{
 const exported=exportCompany(),next=JSON.stringify(exported);
 if(!validate(exported))throw Error('Save validation failed; the current company remains in memory');
 const previous=localStorage.getItem(SAVE);
 let backupWarning='';
 if(previous&&previous!==next&&previous!==dl369RejectedPrimary){
  let validPrevious=false;
  try{validPrevious=validate(JSON.parse(previous));}catch(_){}
  if(validPrevious){try{localStorage.setItem('dockline-storage-v3-backup',previous);}catch(e){backupWarning='Backup not refreshed: '+String(e?.message||e);}}
 }
 if(previous!==next)localStorage.setItem(SAVE,next);
 dl369RejectedPrimary=null;
 window.DocklineSaveHealth300={source:'current',key:SAVE,reason:backupWarning};
 if(backupWarning)console.warn('Dockline: '+backupWarning);
 }catch(e){window.DocklineSaveHealth300={source:'error',reason:String(e?.message||e)};console.warn('Dockline: autosave unavailable; export your company JSON.',e);}}
function currentSiteId(){return activeSiteId;}
function siteState(id){return multiSiteStates.get(Number(id))||null;}
function synchronizeCompany(from=state,to=state){
 const keys=['cash','rep','day','time','speed','running','earned','expenses','shipped','failed'];
 for(const key of keys)to[key]=from[key];
 to.world=from.world;to.rd=from.rd;
}
function switchSite(id,{background=false}={}){
 id=Number(id);
 if(id===activeSiteId)return true;
 if(!background&&typeof fork250Active==='function'&&fork250Active()){
  const returned=fork250Release();if(!returned.ok){toast(returned.reason||'Forklift handback blocked',true);return false;}
 }
 const dest=multiSiteStates.get(id),lot=state.world?.sites?.find(x=>x.id===id)||window.DocklineOwnership.lot(state,id);
 if(!dest||!lot?.constructed||!['warehouse','packing'].includes(lot.type))return false;
 const previous=state;
 synchronizeCompany(previous,dest);
 activeSiteId=id;state=dest;
 if(!background){window.DocklineArchitecture?.resetView();selected=null;selectedBoxId=null;state.tool='inspect';fitCamera();render();save();}
 return true;
}
function withSite(id,fn){
 const original=activeSiteId;
 if(!switchSite(id,{background:true}))return null;
 try{return fn();}finally{if(original!==activeSiteId)switchSite(original,{background:true});}
}
// v6.17: parcel-bound construction with backward-compatible site metadata.
const FACILITY_COST={yard:4200,office:3600,storage:5200,automation:11000,floor:24000};
function facilityLot(){return state.world?.sites?.find(l=>l.id===activeSiteId)||window.DocklineOwnership.lot(state,activeSiteId);}
function facilityLimits(lot=facilityLot()){
 if(!lot)return {w:42,h:30,floors:1};
 // Preserve the original HQ dimensions and all existing tile coordinates.
 const w=Math.min(64,Math.max(26,Math.round(lot.w*12+6)));
 const h=Math.min(48,Math.max(18,Math.round(lot.h*10+4)));
 return {w,h,floors:lot.w*lot.h>=9?3:lot.w*lot.h>=4?2:1};
}
function ensureFacility(lot=facilityLot()){
 if(!lot)return null;
 if(!lot.facility)lot.facility={yard:0,office:0,storage:0,automation:0,floors:1};
 const f=lot.facility;for(const k of ['yard','office','storage','automation'])f[k]=Math.max(0,Number(f[k])||0);
 f.floors=Math.max(1,Number(f.floors)||1);return f;
}
function facilityBuild(kind){
 if(window.DocklineFinance?.canInvest?.()===false)return toast('Major construction suspended during receivership.',true);
 const lot=facilityLot();if(!lot||!lot.constructed)return toast('Choose an operating warehouse first',true);
 const f=ensureFacility(lot),limits=facilityLimits(lot);
 if(kind==='expand'){
  if(state.w>=limits.w&&state.h>=limits.h)return toast('This building already fills its purchased parcel. Buy a larger plot for another warehouse.',true);
  if(state.vehicles.some(v=>v.phase!=='gone'&&v.kind==='outbound')||state.jobs.some(j=>j.kind==='dockLoad'))return toast('Finish outbound loading before changing the building footprint.',true);
  const nw=Math.min(limits.w,state.w+4),nh=Math.min(limits.h,state.h+3);
  const cost=1500+(nw-state.w+nh-state.h)*750;if(state.cash<cost)return toast('Need '+MONEY(cost),true);
  state.cash-=cost;state.expenses+=cost;window.DocklineFinance?.tagCapex(cost,activeSiteId,'warehouse.expansion','Warehouse building extension');
  for(const row of state.grid)while(row.length<nw)row.push('floor');
  while(state.grid.length<nh)state.grid.push(Array(nw).fill('floor'));
  state.w=nw;state.h=nh;state.exteriorDockVersion=0;migrateExteriorDocks(state);
  rebalanceDockStaff();refreshTrucks();fitCamera();log('Real warehouse extension',`${nw}×${nh} tiles · permitted by ${lot.w*lot.h*100} m² parcel`);
 }else{
  if(!(kind in FACILITY_COST))return;
  const total=f.yard+f.office+f.storage+f.automation;
  const available=Math.max(1,lot.w*lot.h*2);
  if(kind==='floor'){
   if(f.floors>=limits.floors)return toast('Extra floors require a larger land parcel (at least 2×2 for two levels and 3×3 for three).',true);
  }else if(total>=available)return toast('No remaining site development slots on this plot. Buy larger land.',true);
  const cost=FACILITY_COST[kind]*(kind==='floor'?f.floors:1);
  if(state.cash<cost)return toast('Need '+MONEY(cost),true);
  state.cash-=cost;state.expenses+=cost;window.DocklineFinance?.tagCapex(cost,activeSiteId,'warehouse.facility','Warehouse '+kind+' development');
  if(kind==='floor')f.floors++;else f[kind]++;
  if(kind==='storage')lot.capacity+=120;
  if(kind==='automation')lot.capacity+=40;
  log('Facility construction',`${kind} development commissioned at ${lot.name} for ${MONEY(cost)}.`);
 }
 save();render();
}
function renderFacility(){
 const el=document.getElementById('facilityControls');if(!el)return;
 const lot=facilityLot(),f=ensureFacility(lot),lim=facilityLimits(lot);
 if(!lot||!f){el.textContent='No warehouse parcel selected';return;}
 const slots=Math.max(1,lot.w*lot.h*2),used=f.yard+f.office+f.storage+f.automation;
 const btn=(k,label,disabled=false)=>`<button class="small" data-facility="${k}" ${disabled?'disabled':''}>${label}</button>`;
 el.innerHTML=`<div class="hint"><b>${lot.area||lot.w*lot.h*100} m² land</b> · Interior ${state.w}×${state.h} / permitted ${lim.w}×${lim.h} tiles · Levels ${f.floors}/${lim.floors} · Site slots ${used}/${slots}</div><div class="facility-grid">
 ${btn('expand','🧱 Extend building · from €1,500',state.w>=lim.w&&state.h>=lim.h)}
 ${btn('yard','🚚 Loading yard · €4,200',used>=slots)}
 ${btn('office','🏢 Office area · €3,600',used>=slots)}
 ${btn('storage','📦 Storage wing · €5,200',used>=slots)}
 ${btn('automation','🤖 Automated zone · €11,000',used>=slots)}
 ${btn('floor',`🏗️ Extra floor · ${MONEY(FACILITY_COST.floor*f.floors)}`,f.floors>=lim.floors)}
 </div><div class="hint">Yards: ${f.yard} · Offices: ${f.office} · Storage wings: ${f.storage} · Automated zones: ${f.automation}. Storage wings add 120 regional stock capacity; automated zones add 40. Upper floors are capacity/development levels, not independently navigable floors. Existing ground-floor machinery remains unchanged.</div>`;
 el.querySelectorAll('[data-facility]').forEach(b=>b.onclick=()=>facilityBuild(b.dataset.facility));
}
function sizeNewFacility(lot,local){
 const lim=facilityLimits(lot),oldW=local.w,oldH=local.h;
 // New sites are created at their maximum parcel-bound footprint; HQ remains unchanged.
 for(const row of local.grid)while(row.length<lim.w)row.push('floor');
 while(local.grid.length<lim.h)local.grid.push(Array(lim.w).fill('floor'));
 local.w=lim.w;local.h=lim.h;
 // Move initial outbound door to the external east wall without touching equipment.
 if(lim.w>oldW){const doorY=11;local.grid[doorY][oldW-1]='road';local.grid[doorY][lim.w-1]='outbound';
  for(let x=oldW;x<lim.w-1;x++)local.grid[doorY][x]='road';}
 local.exteriorDockVersion=1;
}
function registerNewSite(lot){
 if(!lot||!['warehouse','packing'].includes(lot.type)||!lot.constructed)return false;
 if(multiSiteStates.has(lot.id))return true;
 const originalState=state;
 const originalId=activeSiteId;
 try{
  const local=fresh();
  sizeNewFacility(lot,local);ensureFacility(lot);
  local.events=[];local.trucks=[];local.truckScheduleDay=null;
  // Overseas contracts include a starter crew on the normal hourly payroll.
  if(lot.overseas600){local.overseas600=lot.overseas600;local.seed+=lot.id;}
  else{local.agents=[];local.stationOperatorsVersion=1;}
  ensureStationControl(local);
  local.siteLabel=lot.name;local.siteId=lot.id;
  synchronizeCompany(originalState,local);
  if(lot.overseas600){activeSiteId=lot.id;ensureOperations(local);sanitizeInterior(local);refreshTrucks();}
  multiSiteStates.set(lot.id,local);
  return true;
 }finally{state=originalState;activeSiteId=originalId;}
}
function importCompany(data){
 if(!validate(data))throw Error('Invalid v5 save file');
 const original={state,activeSiteId,multiSiteStates,sharedRun};
 try{return dl369ImportCompany(data);}
 catch(e){state=original.state;activeSiteId=original.activeSiteId;multiSiteStates=original.multiSiteStates;sharedRun=original.sharedRun;throw e;}
}
function dl369ImportCompany(data){
 // All historical v6.8/v6.9 saves automatically become a one-site company.
 const cleaned=migrateExteriorDocks(ensureAudit(ensureDockOperations(migrateItemQuantities(migrateDockPolicy(migrateReceiving(migrateColumns(migrateTiming(data))))))));
 state=cleaned;activeSiteId=1;sanitizeInterior(state);ensureOperations(state);ensureStationControl(state);state.running=false;
 multiSiteStates=new Map([[1,state]]);
 const saved=data.multiSiteSaves||{};
 for(const [id,snapshot] of Object.entries(saved)){
  if(!validate(snapshot,true))continue;
  snapshot.world=state.world;
  snapshot.running=false;
  snapshot.siteId=+id;
  // Do not apply the legacy migration repeatedly to already migrated site snapshots.
  sanitizeInterior(snapshot);ensureStationControl(snapshot);ensureOperations(snapshot);multiSiteStates.set(+id,snapshot);
 }
 window.DocklineOwnership.hydrate(state,registerNewSite);
 // v3.1.9: reconcile each independent site on import, without running cargo/jobs.
 for(const [id,local] of multiSiteStates){
  state=local;activeSiteId=id;dl314ReconcileWorkerJobs();
 }
 state=multiSiteStates.get(1);activeSiteId=1;
 // v3.1.9: one company clock and balance across imported sites, including idle sites.
 for(const local of multiSiteStates.values())synchronizeCompany(state,local);
 const desired=Number(data.activeSiteId)||1;
 if(desired!==1&&multiSiteStates.has(desired))switchSite(desired,{background:true});
 state.running=false;sharedRun=false;return state;
}
// Keep warehouse, world and contract clocks on identical bounded native steps.
function advanceCompany(dt){
 if(!Number.isFinite(dt)||dt<=0)return;
 let remaining=dt;
 while(remaining>1e-9){
  const step=Math.min(.15,remaining);
  advanceCompanyStep(step);
  remaining-=step;
 }
}
function advanceCompanyStep(dt){
 const original=activeSiteId;
 const companyWorld=state.world;
 const baseDay=state.day,baseTime=state.time;
 let finishedClock=null;
 // Advance the world and city economy once, irrespective of site count.
 let finance={cash:state.cash,rep:state.rep,earned:state.earned,expenses:state.expenses,
  shipped:state.shipped,failed:state.failed,day:state.day,time:state.time,speed:state.speed};
 for(const [id,site] of multiSiteStates){
  state=site;activeSiteId=id;
  for(const [key,val] of Object.entries(finance))state[key]=val;
  // All locations simulate the SAME elapsed time, not sequentially advanced clocks.
  state.day=baseDay;state.time=baseTime;
  state.world=companyWorld;state.running=true;
  simulatingBackground=true;
  simulate(dt);
  if(!finishedClock)finishedClock={day:state.day,time:state.time};
  finance={cash:state.cash,rep:state.rep,earned:state.earned,expenses:state.expenses,
   shipped:state.shipped,failed:state.failed,day:state.day,time:state.time,speed:state.speed};
 }
 simulatingBackground=false;
 state=multiSiteStates.get(original);activeSiteId=original;
 if(finishedClock){finance.day=finishedClock.day;finance.time=finishedClock.time;}
 for(const [key,val] of Object.entries(finance))state[key]=val;
 state.world=companyWorld;state.running=sharedRun;
 // Propagate common financials to idle sites without overwriting their work queues.
 for(const local of multiSiteStates.values())synchronizeCompany(state,local);
 window.DocklineWorld?.tick(dt);
 window.DocklineExportNetwork.tick(state);
 window.DocklineContracts?.tick();
 window.DocklineFinance?.reconcile();
 // Company-wide callbacks above can change the authoritative cash/earnings.
 // Sync after all of them, not only before them, so inactive sites never
 // retain stale cash or expense totals at the end of the same simulation tick.
 for(const local of multiSiteStates.values())synchronizeCompany(state,local);
}
function receiveRegionalShipment(id,shipment){
 return withSite(id,()=>{
  // v3.2.0: an interrupted arrival may be retried while its original cartons
  // already exist. Never issue new carton IDs for the same world shipment.
  const prior=shipment?.id!=null?state.deliveries.find(d=>d.regionalShipmentId===shipment.id):null;
  if(prior){
   // v3.2.8: An interrupted save can retain the original receiving record
   // but lose its boxIds array. A blank receipt is NOT evidence of delivery.
   // Recover only existing original cartons with exact delivery/manifest proof.
   if(!Array.isArray(prior.boxIds)||!prior.boxIds.length){
    const lines=Array.isArray(shipment?.manifest)&&shipment.manifest.length?shipment.manifest:[{sku:shipment?.sku,qty:shipment?.qty}];
    const owned=state.boxes.filter(b=>b.deliveryId===prior.id);
    const wanted=new Map(),actual=new Map();
    for(const l of lines)wanted.set(l.sku,(wanted.get(l.sku)||0)+l.qty);
    // v3.3.9: An originally scanned carton may have been picked or depleted.
    // Its scan.qty is the original measured receipt quantity; b.qty is only
    // the remaining stock. Use scan history only if it is integral, positive,
    // matches a surviving original carton, and never falls below remaining qty.
    for(const b of owned){
     const measured=b.scan&&b.scan.qty;
     const qty=measured==null?b.qty:measured;
     if(!Number.isInteger(qty)||qty<1||!Number.isInteger(b.qty)||b.qty<0||b.qty>qty)
      return {ok:false,reason:'Original regional carton quantities are ambiguous'};
     actual.set(b.sku,(actual.get(b.sku)||0)+qty);
    }
    const proven=owned.length>0&&wanted.size===actual.size&&[...wanted].every(([sku,qty])=>Number.isInteger(qty)&&qty>0&&actual.get(sku)===qty)&&
     owned.every(b=>Number.isInteger(b.id))&&new Set(owned.map(b=>b.id)).size===owned.length;
    if(!proven)return {ok:false,reason:'Original regional receiving cartons cannot be verified'};
    prior.boxIds=owned.map(b=>b.id); // never allocate new carton IDs
   }
   // Nonempty historical receipts may outlive picked/disposed cartons. Do not
   // require them to exist, but reject explicit cross-delivery identity conflicts.
   const ids=prior.boxIds;
   if(!Array.isArray(ids)||new Set(ids).size!==ids.length||ids.some(id=>{
    const b=state.boxes.find(x=>x.id===id);return b&&b.deliveryId!==prior.id;
   }))return {ok:false,reason:'Conflicting original regional receipt IDs'};
   return {ok:true,cartons:ids.length,duplicate:true};
  }
  const inbound=all('inbound').map(p=>K(...p)),scales=all('sort');
  const lines=(Array.isArray(shipment?.manifest)&&shipment.manifest.length?shipment.manifest:[{sku:shipment?.sku,qty:shipment?.qty}]);
  if(!Array.isArray(lines)||!lines.length||lines.some(l=>!l||!PRODUCTS[l.sku]||!Number.isInteger(l.qty)||l.qty<1))return {ok:false,reason:'Invalid shipment manifest'};
  const counts=lines.map(l=>({sku:l.sku,qty:l.qty,capacity:Math.max(1,Math.min(4,Math.floor((WEIGHT_CAP-.6)/PRODUCTS[l.sku].unit)))}));
  if(counts.some(x=>!PRODUCTS[x.sku]||x.qty<1||!Number.isInteger(x.qty)))return {ok:false,reason:'Invalid shipment manifest'};
  const cartons=counts.reduce((n,l)=>n+Math.ceil(l.qty/l.capacity),0),conveyor=shipment.method==='conveyor';
  const scale=conveyor?scales.find(p=>scaleFree(K(...p))>=cartons):null;
  const preferred=shipment?.receivingDock330;
  const dock=conveyor?null:preferred&&inbound.includes(preferred)
   ?(dockFree(preferred)>=cartons?preferred:null)
   :inbound.find(k=>dockFree(k)>=cartons);
  if(conveyor&&!scale)return {ok:false,reason:'No scale capacity for regional conveyor delivery'};
  if(!conveyor&&!dock)return {ok:false,reason:'No inbound dock with enough receiving buffer capacity'};
  const deliveryId=state.nextId++;
  const del={id:deliveryId,supplier:'Regional '+(shipment.from||'company'),dock,
    arrivalDay:state.day,regional:true,regionalShipmentId:shipment.id,boxIds:[],step:conveyor?'scan':'truck',paid:true};
  for(const line of counts){let remaining=line.qty;
   while(remaining>0){
    const count=Math.min(line.capacity,remaining);remaining-=count;
    const box=makeBox(del.id,line.sku,count);
    if(conveyor){box.status='atScale';box.scaleLocation=[...scale];box.scaleBuffered=true;
     box.inboundDock=null;box.dockBuffered=false;
    }else{box.inboundDock=dock;box.dockBuffered=true;}
    state.boxes.push(box);del.boxIds.push(box.id);
   }
  }
  state.deliveries.push(del);
  if(!conveyor){state.vehicles.push({id:deliveryId,kind:'inbound',deliveryId,dock,
   phase:vehicleDockBusy('inbound',dock)?'queued':'arriving',progress:0,load:cartons,transportMode330:shipment.method});}
  log(conveyor?'Regional conveyor handoff':'Regional truck arriving',conveyor?
   `${cartons} cartons (${shipment.qty} units) transferred through the shared conveyor into the weighing station; putaway remains physical.`:
   `${cartons} cartons (${shipment.qty} units) arriving from regional site #${shipment.from}. Workers must unload, weigh and store the cartons.`);
  return {ok:true,cartons};
 });
}
function createRegionalOrder(from,to,sku,qty){
 if(!multiSiteStates.has(+from))return {ok:false,error:'Warehouse floor is not available.'};
 return withSite(from,()=>worldCreateOrder(to,sku,qty,from));
}
function createCrossWarehouseOrder(from,to,sku,qty){
 if(+from===+to||!multiSiteStates.has(+from)||!multiSiteStates.has(+to))return {ok:false,error:'Choose two different playable warehouses.'};
 return withSite(from,()=>worldCreateOrder(to,sku,qty,from,true));
}
function notifyCrossPacking(sourceSiteId,sourceOrderId){
 // The source order owns deadlines and penalties. Destination packing is never
 // allowed to invent a second customer contract or award revenue early.
 return withSite(sourceSiteId,()=>{
  const o=state.orders.find(x=>x.id===sourceOrderId&&x.crossPackSiteId);
  if(!o)return false;
  progressOrderStage(o.id,'pack');return true;
 });
}
function completeCrossWarehouseOrder(sourceSiteId,sourceOrderId){
 return withSite(sourceSiteId,()=>{
  const o=state.orders.find(x=>x.id===sourceOrderId&&x.crossPackSiteId);
  if(!o||o.crossCompletedAt!==undefined&&o.crossCompletedAt!==null)return false;
  if(o.packedAt===null || o.packedAt===undefined)return false;
  o.crossCompletedAt=gameTimeAbsolute();
  state.cash+=o.fee;state.earned+=o.fee;window.DocklineFinance?.tagRevenue(o.fee,activeSiteId,'warehouse.contract','Cross-site contract paid');
  state.rep=cap(state.rep+1,0,100);
  log('Cross-warehouse order fulfilled',`Order #${o.id}: packed and shipped at Warehouse #${o.crossPackSiteId}; revenue ${MONEY(o.fee)} received once.`);
  return true;
 });
}
function receiveCrossWarehouseShipment(siteId,shipment){
 return withSite(siteId,()=>{
  const items=shipment.manifest||[];
  const existing=state.deliveries.find(d=>d.crossShipmentId===shipment.id);
  if(existing){
   // v3.2.8: Only an evidenced existing order/carton handoff may be replayed.
   // A receipt alone with no original order could falsely settle a shipment
   // while leaving its cartons forever outside the packing queue.
   const owned=state.boxes.filter(b=>b.deliveryId===existing.id&&b.crossPackage===true);
   let originalOrder=state.orders.find(o=>o.crossReceiving&&o.sourceManifestId===shipment.id);
   // v3.3.9: A historical manifest link is not sufficient if it names a
   // different source owner. Never acknowledge another company's order.
   if(originalOrder&&(originalOrder.crossSourceSiteId!==shipment.from||
       originalOrder.crossSourceOrderId!==shipment.fulfillmentOrderId))
    return {ok:false,reason:'Conflicting original cross-site order provenance'};
   if(!originalOrder){
    // Recover an old order's missing correlation field ONLY when every
    // original delivery carton points at one matching source-custody order.
    const ids=new Set(owned.map(b=>b.orderId));
    const candidates=state.orders.filter(o=>o.crossReceiving&&ids.size===1&&ids.has(o.id)&&
      o.crossSourceSiteId===shipment.from&&o.crossSourceOrderId===shipment.fulfillmentOrderId&&
      (o.sourceManifestId==null||o.sourceManifestId===shipment.id));
    if(candidates.length!==1)return {ok:false,reason:'Original cross-site receiving order cannot be verified'};
    originalOrder=candidates[0];
    // Defer restoring the original shipment link until carton evidence passes.
    // A rejected replay must not partially mutate a historical order.
   }
   if(!Array.isArray(existing.boxIds)||!existing.boxIds.length){
    const expected=Array.isArray(items)?items:[];
    const hasOriginal=expected.length>0&&owned.length===expected.length&&
      owned.every(b=>b.orderId===originalOrder.id&&Number.isInteger(b.id))&&
      new Set(owned.map(b=>b.id)).size===owned.length&&
      expected.map(x=>x.sku+':'+x.qty).sort().join('|')===owned.map(b=>b.sku+':'+b.qty).sort().join('|');
    // Completed original orders can have consumed or archived cartons. Their
    // saved shipped count is independent evidence of a completed destination
    // operation, provided the original receipt/order/source IDs all agree.
    const finished=originalOrder.shipped>=originalOrder.qty&&originalOrder.qty>0&&
      originalOrder.qty===shipment.qty&&originalOrder.crossReceiving===true&&
      originalOrder.crossSourceSiteId===shipment.from&&
      originalOrder.crossSourceOrderId===shipment.fulfillmentOrderId;
    if(!hasOriginal&&!finished)return {ok:false,reason:'Original cross-site receiving cartons cannot be verified'};
    if(hasOriginal)existing.boxIds=owned.map(b=>b.id); // no invented cartons
   }
   // A saved nonempty receipt remains valid when old cartons have already
   // been consumed/archived, but not if they belong to a DIFFERENT delivery.
   const ids=existing.boxIds;
   if(!Array.isArray(ids)||new Set(ids).size!==ids.length||ids.some(id=>{
    const b=state.boxes.find(x=>x.id===id);return b&&b.deliveryId!==existing.id;
   }))return {ok:false,reason:'Conflicting original cross-site receipt IDs'};
   if(originalOrder.sourceManifestId==null)originalOrder.sourceManifestId=shipment.id;
   return {ok:true,cartons:ids.length,orderId:originalOrder.id,duplicate:true};
  }
  if(!items.length||!all('pack').length||!all('outbound').length)return {ok:false,reason:'Packing and outbound stations are required at destination.'};
  const inbound=all('inbound').map(p=>K(...p));
  const preferred=shipment?.receivingDock330;
  const dock=preferred&&inbound.includes(preferred)
   ?(dockFree(preferred)>=items.length?preferred:null)
   :inbound.find(k=>dockFree(k)>=items.length);
  if(!dock)return {ok:false,reason:'Destination inbound dock lacks space for the full fulfillment shipment.'};
  const deliveryId=state.nextId++;
  const destOrderId=state.nextId++;
  const destOrder={id:destOrderId,crossSourceSiteId:shipment.from,crossSourceOrderId:shipment.fulfillmentOrderId,
   lines:shipment.lines.map(x=>({...x})),qty:shipment.qty,shipped:0,fee:0,due:state.day+5,
   itemPicking:true,crossReceiving:true,deadlineVersion:0,sourceManifestId:shipment.id};
  state.orders.push(destOrder);
  const del={id:deliveryId,crossFulfillment:true,crossShipmentId:shipment.id,
   supplier:`Warehouse #${shipment.from}`,dock,arrivalDay:state.day,regional:true,
   boxIds:[],step:shipment.method==='truck'?'truck':'dock',paid:true};
  for(const item of items){
   const b={id:state.nextId++,sku:item.sku,qty:item.qty,
    gross:Math.round((item.qty*PRODUCTS[item.sku].unit+.6)*10)/10,unknown:false,
    status:['truck','rail'].includes(shipment.method)?'truck':'crossDock',location:null,target:null,
    inboundDock:dock,dockBuffered:true,scaleBuffered:false,orderId:destOrderId,
    deliveryId,isPickPackage:true,crossPackage:true};
   state.boxes.push(b);del.boxIds.push(b.id);
   if(shipment.method==='conveyor')state.jobs.push({id:state.nextId++,kind:'crossPackage',boxId:b.id,
    step:0,agentId:null,fromDock:dock,packStation:leastBusyStation('pack')||K(...all('pack')[0])});
  }
  state.deliveries.push(del);
  if(['truck','rail'].includes(shipment.method))state.vehicles.push({id:deliveryId,kind:'inbound',deliveryId,dock,
   phase:vehicleDockBusy('inbound',dock)?'queued':'arriving',progress:0,load:items.length,transportMode330:shipment.method});
  log('Inter-warehouse fulfillment arrived',`${items.length} picked cartons entered receiving at ${rackName(dock)}. No customer revenue until packing and outbound loading finish.`);
  return {ok:true,cartons:items.length,orderId:destOrderId};
 });
}

// v3.6.9: one native cargo allowlist for autosave, recovery and direct import.
let dl369RejectedPrimary=null;
const DL369_CARGO_STATES=new Set(['truck','dock','forkdrop','toScale','atScale','overweight','sorted','assigned','moving','cached','stored','reserved','retrieving','lowered','atPick','atPack','packing','crossDock','crossPicked','atOutbound','shipped','returning','returnCached','depleted','tallying','counting','upperStored','upperReserved','verticalQueuedUp','verticalTransit']);
function dl369Record(x){return !!x&&typeof x==='object'&&!Array.isArray(x);}
function dl369Rows(s){
 for(const key of ['boxes','jobs','agents','trucks','deliveries','orders']){
  if(!Array.isArray(s[key])||!s[key].every(dl369Record))return false;
 }
 return s.boxes.every(b=>typeof b.sku==='string'&&Object.hasOwn(PRODUCTS,b.sku)&&Number.isFinite(b.gross)&&b.gross>=0&&DL369_CARGO_STATES.has(b.status));
}
function validate(s,regional=false){
 // HQ bounds are unchanged. Legitimate parcel-sized warehouses can be 64x48.
 const valid=s&&s.v===5&&Number.isInteger(s.w)&&s.w>=26&&s.w<=(regional?64:42)&&Number.isInteger(s.h)&&s.h>=18&&s.h<=(regional?48:30)&&Array.isArray(s.grid)&&s.grid.length===s.h&&s.grid.every(r=>Array.isArray(r)&&r.length===s.w&&r.every(t=>t==='floor'||Object.hasOwn(TILE,t)&&!['inspect','erase'].includes(t)))&&Array.isArray(s.boxes)&&s.boxes.length<20000&&Array.isArray(s.jobs)&&Array.isArray(s.agents)&&Array.isArray(s.trucks)&&Array.isArray(s.deliveries)&&Array.isArray(s.orders)&&s.racks&&typeof s.racks==='object'&&!Array.isArray(s.racks)&&Object.values(s.racks).every(r=>r&&Number.isInteger(r.levels)&&r.levels>=4&&r.levels<=24&&r.levels%4===0)&&Number.isFinite(s.cash)&&Number.isInteger(s.day)&&s.day>0&&s.day<100000&&(!s.world||(typeof s.world==='object'&&!Array.isArray(s.world)&&((!('sites' in s.world)&&s.world.version!==1)||(Array.isArray(s.world.sites)&&s.world.sites.every(p=>p&&typeof p==='object')&&(!('shipments' in s.world)||Array.isArray(s.world.shipments))&&(!('links' in s.world)||Array.isArray(s.world.links))))));
 if(!valid||!dl369Rows(s)||!window.DocklineExportNetwork.valid(s)||!window.DocklineOwnership.check(s))return false;
 if(!regional&&s.multiSiteSaves!==undefined){
  const sites=s.multiSiteSaves;
  if(!sites||typeof sites!=='object'||Array.isArray(sites)||Object.keys(sites).length>100)return false;
  for(const [id,interior] of Object.entries(sites)){
   if(!/^[1-9]\d*$/.test(id)||+id===1||!validate(interior,true))return false;
  }
 }
 return true;
}
function load(){
 const keys=[SAVE,'dockline-storage-v3-backup',PREVIOUS_SAVE,'dockline-storage-v6-13-contracts-fleet','dockline-storage-v6-12-contracts','dockline-storage-v6-12','dockline-storage-v6-11','dockline-storage-v6-10','dockline-storage-v6-9','dockline-storage-v6-8','dockline-storage-v6-7-1','dockline-storage-v6-7','dockline-storage-v6-5-5','dockline-storage-v6-5-3','dockline-storage-v6-5-2','dockline-storage-v6-5-1','dockline-storage-v6-5-0','dockline-storage-v6-4-4','dockline-storage-v6-4-3','dockline-storage-v6-4-2','dockline-storage-v6-4','dockline-storage-v6-3','dockline-storage-v6-2','dockline-storage-v6-1','dockline-storage-v5'];
 const seen=new Set();let newestWasBad=false;
 for(const key of keys){if(seen.has(key))continue;seen.add(key);let raw;
  try{raw=localStorage.getItem(key);}catch(e){window.DocklineSaveHealth300={source:'unavailable',reason:'Browser storage unavailable'};return null;}
  if(!raw)continue;
  try{const data=JSON.parse(raw);if(validate(data)){
   // Validation alone cannot prove every legacy migration will succeed.
   // Only accept a candidate after native migration completes.
   const restored=importCompany(data);
   window.DocklineSaveHealth300={source:key===SAVE?'current':key==='dockline-storage-v3-backup'?'backup':'legacy',key,reason:newestWasBad?'Previous save invalid; loaded another validated record.':''};
   return restored;
  }}catch(e){}
  if(key===SAVE){newestWasBad=true;dl369RejectedPrimary=raw;}
 }
 window.DocklineSaveHealth300={source:'new',reason:newestWasBad?'Newest save invalid; no valid backup found.':''};return null;
}
function dockKey(p){return K(...p);}
function makeTruck(dock){
 const supplier=one(suppliers),id=state.nextId++,skus=Object.keys(PRODUCTS),items=[];
 // A full truck always arrives with 25 physical cartons. Some can exceed 30 kg.
 for(let i=0;i<TRUCK_CARTONS;i++){
  const sku=one(skus),maxQty=Math.floor((WEIGHT_CAP-0.6)/PRODUCTS[sku].unit);
  items.push({sku,qty:ri(1,4)});
 }
 // Repacking these 0–2 overweight cartons makes 25, 26 or 27 compliant cartons.
 const overweightCount=ri(0,2),picked=new Set();
 while(picked.size<overweightCount)picked.add(ri(0,items.length-1));
 for(const ix of picked){const it=items[ix];it.qty=Math.min(4,Math.floor((WEIGHT_CAP-0.6)/PRODUCTS[it.sku].unit)+1);}
 return {id,supplier,dock:dockKey(dock),day:state.day,items,expectedCartons:TRUCK_CARTONS+items.filter(it=>it.qty*PRODUCTS[it.sku].unit+0.6>WEIGHT_CAP).length,
  fee:TRUCK_CARTONS*ri(420,520)+ri(500,1800)};
}
function refreshTrucks(){
 // Unaccepted offers expire each day. Accepted trucks remain in receiving until processed.
 if(state.truckScheduleDay!==state.day){state.trucks=[];state.truckScheduleDay=state.day;}
 for(const dock of all('inbound')){
  const key=dockKey(dock);
  const booked=state.trucks.filter(t=>t.day===state.day&&t.dock===key).length+
   state.deliveries.filter(d=>d.arrivalDay===state.day&&d.dock===key&&!d.extra).length;
  for(let n=booked;n<TRUCKS_PER_DOCK;n++)state.trucks.push(makeTruck(dock));
 }
}
function acceptTruck(id){
 const i=state.trucks.findIndex(t=>t.id===id);if(i<0)return;
 const t=state.trucks[i],cost=1100+(t.extra?EXTRA_DISPATCH_FEE:0);
 if(t.day!==state.day||tile(...t.dock.split(',').map(Number))!=='inbound')return toast('This truck is no longer scheduled for an active inbound dock.',true);
 if(dockFree(t.dock)<TRUCK_CARTONS)return toast('Dock '+rackName(t.dock)+' has only '+dockFree(t.dock)+' free spaces. A new truck requires 25 free places.',true);
 if(state.cash<cost)return toast('Need '+MONEY(cost)+' to book unloading',true);
 state.trucks.splice(i,1);state.cash-=cost;state.expenses+=cost;window.DocklineFinance?.tagExpense(cost,activeSiteId,'warehouse.inbound','Incoming truck stock and unloading');
 const del={id:t.id,supplier:t.supplier,dock:t.dock,arrivalDay:state.day,extra:!!t.extra,fee:t.fee,boxIds:[],step:'truck',paid:false};
 for(const item of t.items){const b=makeBox(del.id,item.sku,item.qty);b.inboundDock=t.dock;b.dockBuffered=true;state.boxes.push(b);del.boxIds.push(b.id);}
 state.deliveries.push(del);
 state.vehicles.push({id:t.id,kind:'inbound',deliveryId:del.id,dock:del.dock,phase:vehicleDockBusy('inbound',del.dock)?'queued':'arriving',progress:0,load:del.boxIds.length});
 log(t.extra?'Express truck booked':'Truck accepted',`${t.supplier} at ${rackName(t.dock)}: ${del.boxIds.length} incoming cartons (${t.expectedCartons} expected after repacking). Booking cost ${MONEY(cost)}. Unloading begins automatically when it parks.`);
 save();render();}
// Two ordinary truck offers per dock per day; extra bookings are opt-in and
// never consume the included scheduled quota. One express booking per game hour
// per dock prevents accidental repeated purchases.
function extraTruckWait(dock){
 const last=state.extraTruckLast?.[dock];
 return Number.isFinite(last)?Math.max(0,HOUR-(((state.day-1)*SHIFT+state.time)-last)):0;
}
function nextInboundSchedule(){
 const remaining=Math.max(0,SHIFT-state.time);
 const gameHours=Math.floor(remaining/HOUR),gameMinutes=Math.floor(remaining%HOUR/HOUR*60);
 const realMinutes=Math.ceil(remaining/(state.speed||1)/60);
 return `Day ${String(state.day+1).padStart(2,'0')} · 00:00 (in ${gameHours}h ${String(gameMinutes).padStart(2,'0')}m game time / about ${realMinutes} real min at ${state.speed}×)`;
}
function requestExtraTruck(dock){
 const pos=dock.split(',').map(Number);
 if(!inside(...pos)||tile(...pos)!=='inbound')return toast('Select an active inbound dock.',true);
 if(state.trucks.some(t=>t.day===state.day&&t.dock===dock&&!t.extra))return toast('Accept your included daily truck offers first.',true);
 if(dockFree(dock)<TRUCK_CARTONS)return toast('A new truck needs at least 25 free dock slots.',true);
 if(state.cash<1100+EXTRA_DISPATCH_FEE)return toast('Not enough cash for express truck booking.',true);
 const wait=extraTruckWait(dock);
 if(wait>0)return toast('Express booking cooldown: '+Math.ceil(wait/HOUR*60)+' game minutes.',true);
 const truck=makeTruck(pos);truck.extra=true;
 state.trucks.push(truck);
 const before=state.deliveries.length;
 acceptTruck(truck.id);
 if(state.deliveries.length>before){
  state.extraTruckLast[dock]=(state.day-1)*SHIFT+state.time;
  log('Additional truck requested',`One extra 25-box truck dispatched to ${rackName(dock)} for ${MONEY(1100+EXTRA_DISPATCH_FEE)}. Next extra booking possible in one game hour.`);
  save();render();
 }
}
function deliveryBoxes(d){return d.boxIds.map(id=>state.boxes.find(b=>b.id===id)).filter(Boolean);}
function unload(id,auto=false){
 const d=state.deliveries.find(x=>x.id===id);if(!d||!['truck','unloading'].includes(d.step))return;
 const first=d.step==='truck';
 d.step='unloading';
 // A persistent queue allows the receiving crew to continue after each batch.
 // Never create duplicate jobs if an old save already has an unload queue.
 const existing=state.jobs.filter(j=>j.kind==='dockUnload'&&j.deliveryId===id);
 const workers=state.agents.filter(a=>a.kind==='worker'&&a.homeDock===d.dock).length;
 const trucks=state.agents.filter(a=>a.kind==='forklift').length;
 const desired=Math.max(1,Math.min(3,workers+trucks));
 for(let i=existing.length;i<desired;i++)state.jobs.push({id:state.nextId++,kind:'dockUnload',deliveryId:id,agentId:null,step:0});
 if(first)log(auto?'Automatic unloading started':'Unloading requested',`${d.supplier} at ${rackName(d.dock)}: ${deliveryBoxes(d).filter(b=>b.status==='truck').length} cartons to unload. Handlers move 1 per action; forklifts up to 10.`);
 if(!auto){save();render();}
}
// Trucks no longer require a hidden manual command. As soon as a truck is
// parked, its unloading jobs are queued. This also repairs parked trucks
// imported from existing v6.4.1 saves.
function autoStartDockUnloading(){
 for(const d of state.deliveries){
  const v=vehicleFor('inbound',d.id);
  if(v?.phase!=='parked'||!deliveryBoxes(d).some(b=>b.status==='truck'))continue;
  if(d.step==='truck'||d.step==='unloading')unload(d.id,true);
 }
 // Heal save imports with stale unload-job assignments (no assigned agent).
 for(const j of state.jobs.filter(j=>j.kind==='dockUnload'&&j.agentId!==null)){
  const a=state.agents.find(a=>a.id===j.agentId);
  if(!a||a.work!==j.id)j.agentId=null;
 }
}
function scanBox(b){if(!b||!['atScale','overweight'].includes(b.status))return false;const scaleKey=Array.isArray(b.scaleLocation)?K(...b.scaleLocation):b.scaleTarget;if(scaleKey&&!window.DocklineEquipment229?.healthy?.('sort',scaleKey))return false;const product=PRODUCTS[b.sku];b.gross=Math.round((b.qty*product.unit+0.6)*10)/10;b.scan={unitKg:product.unit,qty:b.qty,gross:b.gross,time:state.day};b.status=(b.gross>WEIGHT_CAP||b.qty>4)?'overweight':'sorted';if(scaleKey)window.DocklineEquipment229?.worked?.('sort',scaleKey);return true;}
function weighOne(id){const b=state.boxes.find(b=>b.id===id);if(!b||b.status!=='atScale')return;if(!scanBox(b))return;let d=state.deliveries.find(x=>x.id===b.deliveryId);if(d&&d.step!=='unloading')d.step='scan';log('Scale measurement',`Box #${b.id} (${PRODUCTS[b.sku].name}) measured ${b.gross} kg. ${b.gross>30||b.qty>4?'Repacking required (30 kg and 4 units/carton limits).':'Sorted into the '+b.sku+' product group.'}`);save();render();}
function weigh(id){let d=state.deliveries.find(x=>x.id===id);if(!d||!['dock','scan','unloading'].includes(d.step))return;for(const b of deliveryBoxes(d))if(b.status==='atScale')scanBox(b);if(d.step!=='unloading')d.step='scan';let bad=deliveryBoxes(d).filter(x=>x.status==='overweight').length;log('Crew weigh-in complete',d.supplier+': every box weighed on the receiving scale and sorted by SKU. '+(bad?bad+' overweight box(es) need repacking.':'All boxes meet the 30 kg rule.'));save();render();}
function splitMeasuredBox(b){
 if(!b||b.status!=='overweight')return 0;
 const max=Math.min(4,Math.floor((WEIGHT_CAP-0.6)/PRODUCTS[b.sku].unit));
 if(max<1)return 0;
 const d=state.deliveries.find(x=>x.id===b.deliveryId);if(!d)return 0;
 let remaining=b.qty-max,added=0;
 const extras=Math.ceil(remaining/max);
 if(b.scaleBuffered&&b.scaleLocation&&scaleFree(K(...b.scaleLocation))<extras)return -1;
 b.qty=max;b.unknown=false;b.gross=Math.round((max*PRODUCTS[b.sku].unit+0.6)*10)/10;
 b.status='sorted';b.scan={unitKg:PRODUCTS[b.sku].unit,qty:max,gross:b.gross,time:state.day};
 while(remaining>0){
  const qty=Math.min(remaining,max),extra=makeBox(d.id,b.sku,qty);
  extra.status='sorted';extra.unknown=false;extra.inboundDock=b.inboundDock||d.dock||null;extra.scaleLocation=b.scaleLocation?[...b.scaleLocation]:null;extra.scaleBuffered=!!b.scaleBuffered;
  extra.scan={unitKg:PRODUCTS[b.sku].unit,qty,gross:extra.gross,time:state.day};
  state.boxes.push(extra);d.boxIds.push(extra.id);remaining-=qty;added++;
 }
 return added;
}
function splitBox(id){
 const b=state.boxes.find(x=>x.id===id);if(!b||b.status!=='overweight')return;
 const originalQty=b.qty,added=splitMeasuredBox(b);
 if(added<0)return toast('Scale full: free space before creating extra cartons.',true);
 log('Overweight box repacked',`Box #${id} (${originalQty} units) became ${added+1} cartons weighing no more than 30 kg.`);
 save();render();
}
function repackDelivery(id){
 const d=state.deliveries.find(d=>d.id===id);if(!d)return;
 let repacked=0,extras=0;
 for(const b of deliveryBoxes(d).filter(b=>b.status==='overweight')){
  const n=splitMeasuredBox(b);if(n>0){repacked++;extras+=n;}
 }
 if(!repacked)return toast('No cartons repacked. If the scale is full, move weighed cartons to storage first.',true);
 log('Receiving repack complete',`${d.supplier}: ${repacked} overweight cartons repacked into ${repacked+extras} legal cartons. Truck now has ${d.boxIds.length} cartons.`);
 save();render();
}
// Physical reachability: a carton is addressed only when its REAL scale can
// reach a rack C01 handoff and the shelf operator can reach that handoff too.
// The old code tested ONLY the first scale, even for a carton at another scale.
// Cache static rack accessibility. Without this cache an incoming truckload
// repeats hundreds of BFS calculations on every automatic assignment attempt.
let handoffMemo=new Map(),handoffMemoState=null,handoffMemoFleet='';
function invalidateHandoff(){handoffMemo.clear();}
function rackHandoff(k,origin,high=false){
 const fleet=state.agents.filter(a=>['worker','lift'].includes(a.kind)).map(a=>a.id+':'+a.kind).join('|');
 if(handoffMemoState!==state||handoffMemoFleet!==fleet){handoffMemo.clear();handoffMemoState=state;handoffMemoFleet=fleet;}
 const memoKey=k+'|'+(origin?K(...origin):'none')+'|'+(high?'high':'low');
 if(handoffMemo.has(memoKey))return handoffMemo.get(memoKey);
 const xy=k.split(',').map(Number),shelfKind=high?'lift':'worker';
 const operators=state.agents.filter(a=>a.kind===shelfKind);
 if(!operators.length||!origin)return null;
 const options=nbr(...xy).filter(p=>{
  if(!traversable(tile(...p),'worker',...p))return false;
  if(!path(origin,p,'worker')&&!path(origin,p,'agv'))return false;
  return operators.some(a=>path([Math.round(a.x),Math.round(a.y)],p,shelfKind));
 });
 options.sort((a,b)=>{
  const cost=p=>{
   const human=path(origin,p,'worker'),robot=path(origin,p,'agv');
   const transport=Math.min(human?.length??Infinity,robot?.length??Infinity);
   const service=Math.min(...operators.map(o=>path([Math.round(o.x),Math.round(o.y)],p,shelfKind)?.length??Infinity));
   return transport+service*.3;
  };
  return cost(a)-cost(b);
 });
 const result=options[0]||null;handoffMemo.set(memoKey,result);return result;
}
function scaleOrigins(b){
 return b?.scaleLocation?[b.scaleLocation]:all('sort');
}
function putawayLegal(b,k,l,c=null){
 const r=state.racks[k];
 if(!r||l>r.levels||l<1||b.gross>WEIGHT_CAP||freeAt(k,l)<=0)return false;
 if(c!==null&&(!COL_CAP[c]||freeAt(k,l,c)<=0))return false;
 return scaleOrigins(b).some(origin=>!!rackHandoff(k,origin,l>4));
}
// Empty does not mean reachable, and reserved is not free to assign.
// Count these separately so failure messages explain the actual constraint.
function storageReachability(b=null){
 const origins=scaleOrigins(b),summary=storageSummary();
 let ready=0,noLift=0,noHandler=0,noPath=0,occupied=0;
 for(const [k,r] of Object.entries(state.racks))for(let l=1;l<=r.levels;l++){
  const free=Math.max(0,freeAt(k,l));
  if(free===0){occupied+=LEVEL_CAP;continue;}
  if(l>4&&!state.agents.some(a=>a.kind==='lift')){noLift+=free;continue;}
  if(l<=4&&!state.agents.some(a=>a.kind==='worker')){noHandler+=free;continue;}
  if(!origins.some(origin=>rackHandoff(k,origin,l>4))){noPath+=free;continue;}
  ready+=free;
 }
 return {...summary,ready,noLift,noHandler,noPath,occupiedOrReserved:occupied};
}
function storageFailureMessage(b=null){
 const r=storageReachability(b);
 if(r.assignable===0)return `All ${r.total} rack slots are occupied or reserved. ${r.planned} incoming + ${r.returnHeld} returning cartons hold addresses.`;
 return `${r.empty} physically empty, but only ${r.ready} reachable unreserved slots. ${r.noLift} require a big lift; ${r.noHandler} require a handler; ${r.noPath} lack a reachable rack C01 / scale path. Check 2 · Storage.`;
}
function assignBox(id,k,l,c=selectedColumn){
 const b=state.boxes.find(x=>x.id===id);
 if(!b||b.status!=='sorted')return toast('Choose a scanned, unassigned box',true);
 if(!putawayLegal(b,k,l,c))return toast(storageFailureMessage(b),true);
 b.status='assigned';b.target={rack:k,level:l,column:c};
 state.jobs.push({id:state.nextId++,kind:'putaway',boxId:b.id,step:0,agentId:null,flow:3});
 log('Putaway planned',`Box #${b.id} (${b.gross} kg) → ${addr(b.target)} via C01 cache.`);
 selectedBoxId=null;save();render();
}
function autoAssign(){
 let list=state.boxes.filter(b=>b.status==='sorted');
 if(!list.length)return toast('No scanned boxes waiting for addresses',true);
 let used=0,highUsed=0,mode=state.putawayMode||'balanced';
 const highReady=state.agents.some(a=>a.kind==='lift')&&Object.values(state.racks).some(r=>r.levels>4);
 if(mode==='high'&&!highReady)return toast('High-bay mode needs a lift robot and a rack above L04',true);
 for(const b of list){
  let low=[],high=[];
  for(const [k,r] of Object.entries(state.racks))for(let l=1;l<=r.levels;l++){
   if(!putawayLegal(b,k,l))continue;
   const matches=levelBoxes(k,l).filter(x=>x.sku===b.sku).length;
   const count=levelBoxes(k,l).length;
   const x=Number(k.split(',')[0]);
   const score=(l<=4?l:l-4)*9+count*2-Math.min(matches,4)*22+Math.abs(x-4)*2;
   (l>4?high:low).push({k,l,score});
  }
  low.sort((a,b)=>a.score-b.score);high.sort((a,b)=>a.score-b.score);
  const wantHigh=mode==='high'||(mode==='balanced'&&highReady&&state.assignmentCounter%3===1);
  let best=wantHigh?(high[0]||low[0]):(low[0]||high[0]);
  best=window.DocklineSlotting?.choose(state,b,low,high,best,mode)||best;
  if(!best)continue;
  state.assignmentCounter++;
  const c=firstFreeColumn(best.k,best.l);if(!c)continue;b.status='assigned';b.target={rack:best.k,level:best.l,column:c};
  state.jobs.push({id:state.nextId++,kind:'putaway',boxId:b.id,step:0,agentId:null,flow:3});
  if(best.l>4)highUsed++;
  used++;
 }
 if(!used)return toast(storageFailureMessage(list[0]),true);
 log('Putaway planned',`${used} cartons addressed through rack C01 cache; ${highUsed} to high-bay L05+. A handler (or AGV) supplies C01, then a handler/lift stores the box.`);
 save();render();toast(`${used} boxes assigned · ${highUsed} high-bay`);
}
// V6.5.1: warehouse receiving must keep moving without requiring manual
// Weigh + Auto-assign clicks after each carton. Tasks still use the ordinary
// physical scale -> C01 -> shelf route. No instant teleportation to storage.
function autoFlowStep(dt){
 if(!state.autoReceiving)return;
 state.autoFlowTick=(state.autoFlowTick||0)+dt;
 if(state.autoFlowTick<2)return;
 state.autoFlowTick=0;
 // Do not perform batch operations while the machine is still moving.
 const atScale=state.boxes.find(b=>b.status==='atScale'&&b.scaleBuffered);
 if(atScale){scanBox(atScale);return;}
 const overweight=state.boxes.find(b=>b.status==='overweight');
 if(overweight){
  const added=splitMeasuredBox(overweight);
  if(added>=0)return;
 }
 const b=state.boxes.find(b=>b.status==='sorted');
 if(!b)return;
 // Preserve the same physical addressing rules: 8 slots/level, columns 3+3+2,
 // upper shelves require a large lift, and only reachable racks are eligible.
 const low=[],high=[];
 for(const [k,r] of Object.entries(state.racks))for(let l=1;l<=r.levels;l++){
  if(!putawayLegal(b,k,l))continue;
  const cells=levelBoxes(k,l);
  const same=cells.filter(x=>x.sku===b.sku).length;
  const x=Number(k.split(',')[0]);
  const score=(l<=4?l:l-4)*9+cells.length*2-Math.min(same,4)*22+Math.abs(x-4)*2;
  (l<=4?low:high).push({k,l,score});
 }
 low.sort((a,b)=>a.score-b.score);high.sort((a,b)=>a.score-b.score);
 const highReady=state.agents.some(a=>a.kind==='lift');
 const policy=state.putawayMode||'balanced';
 const wantHigh=highReady&&(policy==='high'||policy==='balanced'&&(state.assignmentCounter||0)%3===1);
 let slot=wantHigh?(high[0]||low[0]):(low[0]||high[0]);
 slot=window.DocklineSlotting?.choose(state,b,low,high,slot,policy)||slot;
 if(!slot)return; // Keep carton at scale; diagnose as no available/reachable rack.
 const col=firstFreeColumn(slot.k,slot.l);if(!col)return;
 b.status='assigned';b.target={rack:slot.k,level:slot.l,column:col}; // reserved address only; carton remains physically at the scale
 state.jobs.push({id:state.nextId++,kind:'putaway',boxId:b.id,step:0,agentId:null,flow:3});
 state.assignmentCounter=(state.assignmentCounter||0)+1;
}
function toggleAutoReceiving(){state.autoReceiving=!state.autoReceiving;state.autoFlowTick=0;save();renderReceiving();}
function rackName(k){const [x,y]=k.split(',').map(Number);let a='',n=x;do{a=String.fromCharCode(65+n%26)+a;n=Math.floor(n/26)-1;}while(n>=0);return a+(y+1);}
function upgradeRack(k){let r=state.racks[k];if(!r||r.levels>=24)return toast('Maximum 24 levels reached',true);let cost=2400+r.levels*460;if(state.cash<cost)return toast('Need '+MONEY(cost),true);state.cash-=cost;state.expenses+=cost;window.DocklineFinance?.tagCapex(cost,activeSiteId,'warehouse.rack','Rack capacity expansion');r.levels+=4;log('High-bay rack upgraded',rackName(k)+' now has '+r.levels+' levels, each holding 8 boxes.');save();render();}
function expand(){invalidateHandoff();if(state.w>=42&&state.h>=30)return toast('Maximum land reached',true);if(state.w<42&&all('outbound').some(p=>p[0]===state.w-1)&&state.vehicles.some(v=>v.phase!=='gone'&&v.kind==='outbound'))return toast('Wait until outbound trucks depart before extending the east wall and relocating dock doors.',true);const cost=9500+(state.w-26)*650+(state.h-18)*650;if(state.cash<cost)return toast('Need '+MONEY(cost),true);state.cash-=cost;state.expenses+=cost;window.DocklineFinance?.tagCapex(cost,activeSiteId,'warehouse.expansion','Warehouse legacy expansion');if(state.w<42){for(const row of state.grid)row.push(...Array(4).fill('floor'));state.w+=4;}else{for(let i=0;i<3;i++)state.grid.push(Array(state.w).fill('floor'));state.h+=3;}state.exteriorDockVersion=0;migrateExteriorDocks(state);rebalanceDockStaff();refreshTrucks();fitCamera();log('Warehouse expanded',state.w+'×'+state.h+' warehouse footprint.');save();render();}
// v2.0.3: read-only, site-local building assessments. No preview mutates company cash or persists a tile.
const DL203_TOOLS=new Set(['rack','pick','pack','sort','conveyor']);
function dl203Assess(type,x,y){
 const price=TILE[type]?.[1]||0;
 const fail=(reason)=>({ok:false,reason,price,x,y,type});
 if(!DL203_TOOLS.has(type))return fail('unsupported');
 if(!Number.isInteger(x)||!Number.isInteger(y)||!inside(x,y))return fail('outside');
 if(tile(x,y)!=='floor')return fail('occupied');
 if(interiorOccupied(x,y)||interiorSolid(x,y))return fail('interior');
 if(constructionBlocked(x,y))return fail('moving');
 let reason='ready',reachable=false,agv=false,worker=false,routeOk=true,near=[],cost=price;
 const old=state.grid[y][x];
 state.grid[y][x]=type;
 try{
  // Mirror the normal construction access constraints, including jobs already using this corridor.
  routeOk=routeIntegrity();
  const anchors=all('sort').filter(([sx,sy])=>sx!==x||sy!==y);
  const other=anchors.length?anchors:all('inbound');
  worker=other.some(st=>!!path(st,[x,y],'worker'));
  const suitable=nbr(x,y).filter(([nx,ny])=>traversable(tile(nx,ny),'agv',nx,ny));
  const humanAdjacent=nbr(x,y).filter(([nx,ny])=>traversable(tile(nx,ny),'worker',nx,ny));
  if(type==='rack')worker=other.some(st=>humanAdjacent.some(adj=>!!path(st,adj,'worker')));
  agv=other.some(st=>suitable.some(adj=>!!path(st,adj,'agv')));
  near=nbr(x,y).map(([nx,ny])=>tile(nx,ny));
  if(type==='conveyor'){
   const connected=near.some(t=>['conveyor','inbound','forkdrop','sort','pick','pack','outbound'].includes(t));
   if(!connected)reason='connection';
   else if(!near.some(t=>['conveyor','sort','inbound','forkdrop'].includes(t)))reason='partial';
  }else if(type==='rack'){
   if(!agv)reason='robotAccess';
   else if(!worker)reason='workerAccess';
  }else if(!worker){reason='workerAccess';}
  else if(!agv){reason='robotAccess';}
  if(!routeOk)reason='jobRoute';
 }catch(err){reason='unknown';}
 finally{state.grid[y][x]=old;}
 return {ok:reason==='ready'||reason==='partial',reason,price:cost,x,y,type,agv,worker,routeOk,near};
}
function dl203Suggest(type,max=5){
 if(!DL203_TOOLS.has(type))return [];
 const stations=all(type),scales=all('sort'),picks=all('pick'),packs=all('pack'),docks=all('inbound'),sortAnchor=scales[0]||docks[0]||[state.w/2,state.h/2];
 const anchors=type==='pack'?(picks.length?picks:scales):type==='pick'?scales:type==='conveyor'?(docks.length?docks:scales):type==='sort'?docks:scales;
 const score=(candidate)=>{
  const x=candidate.x,y=candidate.y;
  const min=(arr)=>arr.length?Math.min(...arr.map(([a,b])=>Math.abs(a-x)+Math.abs(b-y))):state.w+state.h;
  const dist=min(anchors.length?anchors:[sortAnchor]),same=min(stations),crowd=state.jobs.filter(j=>j.activeStation===K(x,y)).length;
  const road=nbr(x,y).filter(([a,b])=>tile(a,b)==='road').length,conv=nbr(x,y).filter(([a,b])=>tile(a,b)==='conveyor').length;
  return 100-dist*4+(road*5)+(conv*6)-(same<2?9:0)-(candidate.reason==='partial'?12:0)-crowd*3;
 };
 const result=[];
 for(let y=1;y<state.h-1;y++)for(let x=1;x<state.w-1;x++){
  if(tile(x,y)!=='floor')continue;
  const a=dl203Assess(type,x,y);
  if(!a.ok)continue;
  result.push({...a,score:score(a)});
 }
 return result.sort((a,b)=>b.score-a.score||a.y-b.y||a.x-b.x).slice(0,Math.max(1,Math.min(8,max)));
}
// v2.0.4 — whole-layout blueprint validation and atomic, confirmed construction.
// Builds use the same TILE prices, reachability and finance accounting as the game builder.
const DL204_TYPES={
 receiving:{main:'sort',name:'Receiving and weighing',roadCount:2},
 storage:{main:'rack',name:'Storage expansion',roadCount:2},
 picking:{main:'pick',name:'Picking workcell',roadCount:2},
 packing:{main:'pack',name:'Packing workcell',roadCount:2}
};
const DL204_ISSUES={occupied:'Occupied floor',interior:'Room or furniture',moving:'Active agent or route',outside:'Outside warehouse',jobRoute:'Breaks an active job route',workerAccess:'No worker access',robotAccess:'No AGV access',roadAccess:'Connecting path unavailable',money:'Insufficient cash',stale:'Layout changed',invalid:'Invalid blueprint'};
function dl204Cost(cells){return cells.reduce((sum,c)=>sum+(TILE[c.type]?.[1]||0),0);}
function dl204Footprint(cells){
 const seen=new Set();
 for(const c of cells){
  if(!['sort','rack','pick','pack','road','conveyor'].includes(c.type)||!Number.isInteger(c.x)||!Number.isInteger(c.y)||!inside(c.x,c.y)||wallTile(c.x,c.y))return {ok:false,reason:'outside'};
  const k=K(c.x,c.y);if(seen.has(k))return {ok:false,reason:'occupied'};seen.add(k);
  if(tile(c.x,c.y)!=='floor')return {ok:false,reason:'occupied',at:k};
  if(interiorOccupied(c.x,c.y)||interiorSolid(c.x,c.y))return {ok:false,reason:'interior',at:k};
  if(constructionBlocked(c.x,c.y))return {ok:false,reason:'moving',at:k};
 }
 return {ok:true};
}
function dl204Assess(plan){
 if(!plan||!DL204_TYPES[plan.kind]||!Array.isArray(plan.cells)||plan.cells.length<2||plan.cells.length>12)return {ok:false,reason:'invalid'};
 if(plan.site!==activeSiteId)return {ok:false,reason:'stale'};
 const def=DL204_TYPES[plan.kind],main=plan.cells.filter(c=>c.type===def.main),roads=plan.cells.filter(c=>c.type==='road');
 if(main.length!==1||roads.length<1||plan.cells.some(c=>c.type!==def.main&&c.type!=='road'&&c.type!=='conveyor'))return {ok:false,reason:'invalid'};
 const check=dl204Footprint(plan.cells),cost=dl204Cost(plan.cells);
 if(!check.ok)return {...check,cost};
 const original=plan.cells.map(c=>state.grid[c.y][c.x]);
 let reason='ready',worker=false,agv=false,pathConnected=false,jobRoutes=false,conveyorConnected=false;
 try{
  plan.cells.forEach(c=>state.grid[c.y][c.x]=c.type);
  // No working job can be stranded by the full proposed layout.
  jobRoutes=routeIntegrity();
  const stations=all('sort').filter(p=>K(...p)!==K(main[0].x,main[0].y));
  const workerOrigins=stations.length?stations:all('inbound');
  const root=main[0],target=[root.x,root.y];
  const adjacent=nbr(root.x,root.y).filter(p=>traversable(tile(...p),'agv',...p));
  const workerDest=root.type==='rack'?nbr(root.x,root.y).filter(p=>traversable(tile(...p),'worker',...p)): [target];
  const robotDest=root.type==='rack'?adjacent:[target];
  worker=workerOrigins.some(start=>workerDest.some(dest=>!!path(start,dest,'worker')));
  agv=(stations.length?stations:all('sort')).some(start=>robotDest.some(dest=>!!path(start,dest,'agv')));
  // Each new road is part of the station's connected AGV corridor (no isolated decoration).
  pathConnected=roads.every(c=>robotDest.some(dest=>!!path([c.x,c.y],dest,'agv')))&&roads.some(c=>(stations.length?stations:all('sort')).some(start=>!!path(start,[c.x,c.y],'agv')));
  if(plan.cells.some(c=>c.type==='conveyor')){
   const source=all('inbound').concat(all('forkdrop'));
   conveyorConnected=source.some(a=>beltPath(a,target));
  }else conveyorConnected=true;
  if(!jobRoutes)reason='jobRoute';else if(!worker)reason='workerAccess';else if(!agv)reason='robotAccess';else if(!pathConnected)reason='roadAccess';else if(!conveyorConnected)reason='roadAccess';
 }catch(e){reason='invalid';}
 finally{plan.cells.forEach((c,i)=>state.grid[c.y][c.x]=original[i]);}
 return {ok:reason==='ready',reason,cost,worker,agv,pathConnected,jobRoutes,conveyorConnected,items:plan.cells.length,affordable:state.cash>=cost,remaining:state.cash-cost};
}
function dl204ExpandRoads(main){
 const seeds=nbr(main.x,main.y).filter(([x,y])=>!wallTile(x,y)&&tile(x,y)==='floor'&&!interiorOccupied(x,y)&&!interiorSolid(x,y)&&!constructionBlocked(x,y));
 const nearby=all('sort').concat(all('road'),all('inbound'),all('pick'),all('pack'));
 const rank=p=>Math.min(...nearby.map(q=>Math.abs(q[0]-p[0])+Math.abs(q[1]-p[1])));
 return seeds.sort((a,b)=>rank(a)-rank(b)||a[1]-b[1]||a[0]-b[0]);
}
function dl204Suggest(kind,max=3){
 const def=DL204_TYPES[kind];if(!def)return [];
 const mainCandidates=dl203Suggest(def.main,8);
 const proposals=[];
 for(const main of mainCandidates){
  const nearby=dl204ExpandRoads(main);
  for(let i=0;i<nearby.length;i++)for(let j=i+1;j<nearby.length;j++){
   const cells=[{x:main.x,y:main.y,type:def.main},...([nearby[i],nearby[j]].map(([x,y])=>({x,y,type:'road'})))];
   const plan={id:`${kind}-${main.x}-${main.y}-${i}-${j}`,kind,site:activeSiteId,cells};
   const result=dl204Assess(plan);
   if(!result.ok)continue;
   const same=all(def.main).length;
   const stations=all(kind==='receiving'?'inbound':kind==='packing'?'pick':'sort');
   const d=stations.length?Math.min(...stations.map(p=>Math.abs(p[0]-main.x)+Math.abs(p[1]-main.y))):99;
   const score=(main.score||0)-d*2-same*.15+((nearby.length>2)?4:0);
   proposals.push({...plan,...result,score});
  }
 }
 const keyset=new Set();return proposals.sort((a,b)=>b.score-a.score).filter(p=>{const key=p.cells.map(c=>K(c.x,c.y)).sort().join('|');if(keyset.has(key))return false;keyset.add(key);return true;}).slice(0,Math.max(1,Math.min(4,max)));
}
function dl204Diagnostics(kind){
 const def=DL204_TYPES[kind];if(!def)return {checked:0,issues:{invalid:1}};
 const mainCandidates=dl203Suggest(def.main,8),issues={},checked=0;
 if(!mainCandidates.length){
  const reasons={};for(let y=1;y<state.h-1;y++)for(let x=1;x<state.w-1;x++){
   if(tile(x,y)!=='floor')continue;const a=dl203Assess(def.main,x,y);if(!a.ok)reasons[a.reason]=(reasons[a.reason]||0)+1;
  }
  return {checked:0,issues:Object.keys(reasons).length?reasons:{occupied:1}};
 }
 for(const m of mainCandidates){const near=dl204ExpandRoads(m);
  if(near.length<2){issues.roadAccess=(issues.roadAccess||0)+1;continue;}
  for(let i=0;i<near.length;i++)for(let j=i+1;j<near.length;j++){
   checked++;const plan={kind,site:activeSiteId,cells:[{x:m.x,y:m.y,type:def.main},...([near[i],near[j]].map(([x,y])=>({x,y,type:'road'})))]};
   const r=dl204Assess(plan);if(!r.ok)issues[r.reason]=(issues[r.reason]||0)+1;
  }
 }
 return {checked,issues};
}
function dl204Commit(plan){
 const before=dl204Assess(plan);
 if(!before.ok)return {ok:false,reason:before.reason,cost:before.cost};
 if(!before.affordable)return {ok:false,reason:'money',cost:before.cost};
 // The plan is constructed together. Each tile still carries its normal individual price.
 const roiBefore=window.DocklineROI205?.captureBefore?.(plan);
 const gridBefore=plan.cells.map(c=>state.grid[c.y][c.x]),cash=state.cash,expenses=state.expenses;
 const rackBefore=plan.cells.filter(c=>c.type==='rack').map(c=>[K(c.x,c.y),state.racks[K(c.x,c.y)]]);
 try{
  for(const c of plan.cells){state.grid[c.y][c.x]=c.type;state.cash-=TILE[c.type][1];state.expenses+=TILE[c.type][1];if(c.type==='rack')state.racks[K(c.x,c.y)]={levels:4};}
  // Recheck route integrity after applying the entire footprint.
  if(!routeIntegrity())throw Error('jobRoute');
  const sums=plan.cells.reduce((acc,c)=>(acc[c.type]=(acc[c.type]||0)+1,acc),{});
  window.DocklineFinance?.tagCapex(before.cost,activeSiteId,'warehouse.equipment',`Warehouse ${plan.kind} blueprint`);
  if(plan.cells.some(c=>['pick','pack'].includes(c.type))){ensureStationControl(state);for(const t of ['pick','pack'])if(sums[t])redistributeNewJobs(t);}
  try{window.DocklineROI205?.onCommit?.(plan,before.cost,roiBefore);}catch(e){console.warn('ROI tracking unavailable:',e);}
  selected=[plan.cells[0].x,plan.cells[0].y];log('Warehouse blueprint built',`${plan.kind}: ${plan.cells.length} new tiles, ${MONEY(before.cost)} spent.`);save();render();
  return {ok:true,cost:before.cost,remaining:state.cash,items:plan.cells.length};
 }catch(e){
  plan.cells.forEach((c,i)=>state.grid[c.y][c.x]=gridBefore[i]);state.cash=cash;state.expenses=expenses;
  for(const [key,previous] of rackBefore){if(previous)state.racks[key]=previous;else delete state.racks[key];}
  return {ok:false,reason:'jobRoute',cost:before.cost};
 }
}
function constructionBlocked(x,y){
 if(state.jobs.some(j=>j.kind==='relocate372'&&[j.sourceAccess,j.destAccess].some(p=>p&&p[0]===x&&p[1]===y)))return true;
 if(state.vehicles?.some(v=>v.phase!=='gone'&&v.dock===K(x,y)))return true;
 if(state.jobs.some(j=>((j.kind==='receive'&&j.conveyorActive&&j.conveyorRoute)||j.beltActive&&j.beltRoute)?.some(p=>p[0]===x&&p[1]===y)))return true;
 return state.agents.some(a=>Math.hypot(a.x-x,a.y-y)<.9 ||
   (a.route||[]).some(p=>p[0]===x&&p[1]===y) ||
   (a.work&&[a.from,a.to].some(p=>p&&p[0]===x&&p[1]===y)));
}
function routeIntegrity(){
 for(const j of state.jobs){
  if(['dockUnload','dockLoad'].includes(j.kind))continue;
  const legs=jobLegs(j),leg=legs[j.step];
  if(!leg) return false;
  if(!leg.roles.some(role=>path(leg.from,leg.to,role)))return false;
  const assigned=state.agents.find(a=>a.work===j.id);
  if(assigned && (!traversable(tile(...(assigned.route?.[0]||[Math.round(assigned.x),Math.round(assigned.y)])),assigned.kind,...(assigned.route?.[0]||[Math.round(assigned.x),Math.round(assigned.y)]))))return false;
 }
 return true;
}
function paint(x,y){if(!inside(x,y))return;if(window.DocklineArchitecture?.handlePaint(x,y))return;if(state.tool.startsWith('interior:'))return interiorBuildAt(x,y);if(state.tool!=='inspect')invalidateHandoff();if(state.tool==='inspect'){if(window.DocklineArchitecture?.select(x,y))return;selected=[x,y];selectedLevel=1;selectedColumn=2;render();return;}const old=tile(x,y);if(interiorOccupied(x,y))return toast('Remove or relocate the interior object before replacing this tile.',true);if(state.tool==='forkdrop'){
  const near=nbr(x,y).some(p=>tile(...p)==='inbound');
  if(!near)return toast('Place the forklift drop point directly INSIDE and adjacent to an inbound dock door.',true);
  if(wallTile(x,y))return toast('Forklift drop-off must be inside the building, not on the outer wall.',true);
 }
 if(['inbound','outbound'].includes(state.tool)){if(!wallTile(x,y))return toast('Dock doors must be placed ON AN OUTER WALL. Trucks stay outside the warehouse.',true);const [dx,dy]=outwardNormal(wallSide(x,y));const ix=x-dx,iy=y-dy;if(!inside(ix,iy)||!['floor','road','conveyor'].includes(tile(ix,iy)))return toast('Clear an interior tile behind the wall door so workers can reach the dock.',true);}if(constructionBlocked(x,y))return toast('Tile occupied by an employee, robot or active route. Build somewhere clear.',true);if(state.tool==='erase'){if(old==='floor')return;if(['sort','pick','pack'].includes(old))return toast('Weighing, picking and packing stations must remain.',true);if(old==='outbound'&&(state.vehicles.some(v=>v.kind==='outbound'&&v.dock===K(x,y)&&v.phase!=='gone')||state.jobs.some(j=>j.kind==='dockLoad')))return toast('Outbound dock is in use by a truck or loading task. Wait until it is clear.',true);
if(['inventory','tally'].includes(old)&&state.auditJobs?.some(j=>j.station===K(x,y)))return toast('Station has active counting/consolidation jobs.',true);
if(old==='forkdrop'&&(dropLoad(K(x,y))>0||state.jobs.some(j=>j.dropPoint===K(x,y)&&j.agentId!==null)||state.jobs.some(j=>j.kind==='receive'&&j.conveyorActive&&j.conveyorRoute?.some(p=>K(...p)===K(x,y)))))return toast('Forklift drop-off is occupied or used by an active unloading job. Empty it first.',true);
 if(old==='inbound'){
 const dock=K(x,y);
 if(deliveryDockBusy(dock))return toast('Inbound dock is not empty: finish unloading and moving all cartons to the scale first.',true);
}const k=K(x,y);if(old==='rack'&&(state.boxes.some(b=>(b.target?.rack===k&&['assigned','moving','cached'].includes(b.status))||(b.location?.rack===k&&['stored','reserved','retrieving','lowered','tallying','counting'].includes(b.status))||b.cacheRack===k)))return toast('Rack contains inventory; empty it first',true);state.grid[y][x]='floor';
if(old==='road' && !routeIntegrity()){state.grid[y][x]=old;return toast('This route is needed by an active job. Finish or reroute the job first.',true);}
const salvage=Math.round((TILE[old]?.[1]||0)*.35);if(salvage>0){state.cash+=salvage;state.earned+=salvage;window.DocklineFinance?.tagRevenue?.(salvage,activeSiteId,'warehouse.salvage','Recovered value from dismantled equipment');}delete state.racks[k];if(old==='charge')delete automationState().chargers[k];
 if(old==='inbound'){
  state.trucks=state.trucks.filter(t=>t.dock!==k);
  rebalanceDockStaff();
  log('Inbound dock relocated',`Empty ${rackName(k)} demolished. Today's unaccepted truck offers for that dock were cancelled; workers reassigned.`);
 }
}else{if(old!=='floor')return toast('Bulldoze the old object first',true);const price=TILE[state.tool]?.[1];if(state.cash<price)return toast('Not enough cash',true);state.cash-=price;state.expenses+=price;window.DocklineFinance?.tagCapex(price,activeSiteId,'warehouse.equipment','New '+state.tool+' equipment');state.grid[y][x]=state.tool;if(state.tool==='rack')state.racks[K(x,y)]={levels:4};if(state.tool==='inbound'){rebalanceDockStaff();refreshTrucks();}if(['pick','pack'].includes(state.tool)){ensureStationControl(state);redistributeNewJobs(state.tool);log('New processing station',`${stationCode(state.tool,K(x,y))} installed. Hire a dedicated operator under Hire & Buy; new waiting order jobs are assigned here too.`);}}selected=[x,y];log('Warehouse construction',TILE[state.tool][0]+' at '+rackName(K(x,y))+(state.tool==='inbound'?` · +${TRUCKS_PER_DOCK} truck offers today and every day.`:''));save();render();}
function dismiss(role){
 const people=state.agents.filter(a=>a.kind===role);
 const person=people.find(a=>!a.work);
 if(!person)return toast('No idle '+role+' available to release',true);
 if(people.length<=1)return toast('Keep at least one '+(role==='worker'?'handler for receiving and low racks':'packer for dispatch')+' in this version.',true);
 state.agents=state.agents.filter(a=>a!==person);rebalanceDockStaff();
 log('Staff released',`One ${role==='worker'?'warehouse handler':'packer'} released from payroll. Daily wages reduced.`);
 save();render();
}
function hire(role){if(role==='packer')return hireStationOperator('pack',stationAvailable('pack')[0]||'');const price=STAFF_COST[role];if(state.cash<price)return toast('Need '+MONEY(price),true);state.cash-=price;state.expenses+=price;window.DocklineFinance?.tagExpense(price,activeSiteId,'warehouse.recruitment','New '+role+' recruitment fee');const at=all(role==='worker'?'sort':'pack')[0]||[4,11];const employee=agent(role,...at);employeeDefaults(employee);state.agents.push(employee);rebalanceDockStaff();log('Employee hired',role==='worker'?'A new handler can perform low-level putaway and picking.':'A new packer can process outbound orders.');save();render();}
/* 3.0.9: Existing forklift deployment must have a physically connected handoff.
   This is a cost warning, NOT a new construction or pricing mechanic. */
function dl309ForkliftReady(){return all('inbound').some(d=>forkliftDrops(d).some(p=>!!dropRoute(p)));}
function dl309ForkliftText(){
 const code=String(window.DocklineI18n?.getLanguage?.()||'en').slice(0,2).toLowerCase();
 const translations={
 en:['Ready: a forklift drop-off is connected to the scale. €190/day upkeep applies.','Not ready: no connected forklift drop-off. Without a conveyor to the scale, a €26,000 forklift cannot unload cartons and still costs €190/day.','No working forklift drop-off is connected to a scale. Buying now costs €26,000 plus €190/day while the forklift waits idle. Buy anyway?'],
 de:['Bereit: Gabelstapler-Übergabe ist mit der Waage verbunden. Laufende Kosten: 190 €/Tag.','Nicht bereit: keine verbundene Gabelstapler-Übergabe. Ohne Förderband zur Waage kann der Stapler keine Kartons entladen und kostet trotzdem 190 €/Tag.','Keine betriebsbereite Gabelstapler-Übergabe ist mit der Waage verbunden. Kauf: 26.000 € plus 190 €/Tag bei Stillstand. Trotzdem kaufen?'],
 pl:['Gotowe: punkt przekazania wózka jest połączony z wagą. Utrzymanie: 190 €/dzień.','Nieprzygotowane: brak połączonego punktu przekazania. Bez taśmy do wagi wózek nie rozładuje kartonów, a kosztuje 190 €/dzień.','Brak czynnego połączenia punktu przekazania wózka z wagą. Zakup: 26 000 € i 190 €/dzień podczas przestoju. Kupić mimo to?'],
 az:['Hazırdır: forklift təhvil nöqtəsi tərəziyə qoşulub. Saxlanma xərci: gündə 190 €.','Hazır deyil: qoşulmuş forklift təhvil nöqtəsi yoxdur. Tərəziyə konveyer olmadan forklift qutuları boşalda bilmir, lakin gündə 190 € xərc yaradır.','Tərəziyə qoşulmuş işlək forklift təhvil nöqtəsi yoxdur. İndi alış 26 000 € və dayanma zamanı gündə 190 € xərc yaradır. Yenə də alım?'],
 ru:['Готово: зона выгрузки погрузчика соединена с весами. Содержание: 190 €/день.','Не готово: нет связанной зоны выгрузки. Без конвейера к весам погрузчик не сможет разгружать коробки, но будет стоить 190 €/день.','Нет действующего соединения зоны выгрузки погрузчика с весами. Покупка: 26 000 € и 190 €/день простоя. Всё равно купить?']};
 const v=translations[code]||translations.en;return v[dl309ForkliftReady()?0:1];
}
function dl309ForkliftBuyFromPanel(){
 if(!dl309ForkliftReady()){
  const code=String(window.DocklineI18n?.getLanguage?.()||'en').slice(0,2).toLowerCase();
  const confirmation={en:'No connected forklift drop-off. The forklift will be idle and cost €190/day. Spend €26,000 anyway?',de:'Keine verbundene Gabelstapler-Übergabe. Stillstand kostet 190 €/Tag. Trotzdem 26.000 € ausgeben?',pl:'Brak podłączonego punktu przeładunku. Przestój kosztuje 190 €/dzień. Wydać 26 000 € mimo to?',az:'Qoşulmuş forklift təhvil nöqtəsi yoxdur. Boş dayanma gündə 190 €-dur. Yenə də 26 000 € xərclənsin?',ru:'Нет подключенной зоны выгрузки. Простой стоит 190 €/день. Всё равно потратить 26 000 €?'};
  if(!window.confirm(confirmation[code]||confirmation.en))return false;
 }
 buyForklift();return true;
}
function buyForklift(){
 const docks=all('inbound'),out=all('outbound');if(!docks.length&&!out.length)return toast('Build a dock first',true);
 if(state.cash<FORKLIFT_PRICE)return toast('Need '+MONEY(FORKLIFT_PRICE),true);
 const start=docks[0]||out[0];state.cash-=FORKLIFT_PRICE;state.expenses+=FORKLIFT_PRICE;window.DocklineFinance?.tagCapex(FORKLIFT_PRICE,activeSiteId,'warehouse.equipment','Forklift purchased');
 state.agents.push(agent('forklift',...start));
 log('Forklift purchased',`Forklift fleet expanded for ${MONEY(FORKLIFT_PRICE)}. Build a forklift drop-off adjacent to inbound and a conveyor to the scale. Forklifts do not load outbound.`);save();render();
}
function buyPackingMachine(){
 const stations=all('pack'),used=new Set(state.agents.filter(a=>a.kind==='packMachine').map(a=>K(Math.round(a.x),Math.round(a.y))));
 const spot=stations.find(p=>!used.has(K(...p)));
 if(!spot)return toast('Each packing station supports one machine. Build another packing station first.',true);
 if(state.cash<PACK_MACHINE_PRICE)return toast('Need '+MONEY(PACK_MACHINE_PRICE),true);
 state.cash-=PACK_MACHINE_PRICE;state.expenses+=PACK_MACHINE_PRICE;window.DocklineFinance?.tagCapex(PACK_MACHINE_PRICE,activeSiteId,'warehouse.equipment','Packing machine purchased');
 {const a=agent('packMachine',...spot);a.stationKey=K(...spot);state.agents.push(a);}log('Packing machine installed',`${MONEY(PACK_MACHINE_PRICE)} industrial machine installed at ${rackName(K(...spot))}; processing speed is 3× a person.`);save();render();
}
// v6.18 Robot R&D: research is part of the company save and shared between sites.
const RD_BRANCHES={speed:['Drive motors','Travel speed +12% per level'],battery:['Battery cells','Reduced AGV energy consumption'],payload:['Payload frames','Faster transport handling'],sensors:['Sensor fusion','Faster station processing'],navigation:['Navigation AI','Robot traffic response and speed'],lifting:['Lift hydraulics','Faster high-rack servicing']};
const RD_LAB_COST=58000;
function rdState(){if(!state.rd||typeof state.rd!=='object')state.rd={lab:false,levels:{},project:null,completed:0};if(!state.rd.levels)state.rd.levels={};return state.rd;}
function rdLevel(k){return Math.max(0,Math.min(3,Number(rdState().levels[k])||0));}
function rdTier(){const r=rdState();return 1+Number((r.completed||0)>=4)+Number((r.completed||0)>=10);}
function buildResearchLab(){if(window.DocklineFinance?.canInvest?.()===false)return toast('Investment suspended during receivership.',true);const r=rdState();if(r.lab)return toast('Research facility already built');if(state.cash<RD_LAB_COST)return toast('Need '+MONEY(RD_LAB_COST),true);state.cash-=RD_LAB_COST;state.expenses+=RD_LAB_COST;window.DocklineFinance?.tagCapex(RD_LAB_COST,activeSiteId,'robot.lab','Research lab constructed');r.lab=true;log('Robotics R&D facility opened','Central laboratory commissioned. Research is shared across warehouse sites.');save();render();}
function startRobotResearch(k){const r=rdState();if(!RD_BRANCHES[k])return;if(!r.lab)return toast('Build the R&D facility first',true);if(r.project)return toast('The laboratory is already researching '+RD_BRANCHES[r.project.branch][0],true);const level=rdLevel(k);if(level>=3)return toast('Research branch completed');const cost=7000*(level+1)*(level+1);if(state.cash<cost)return toast('Need '+MONEY(cost),true);state.cash-=cost;state.expenses+=cost;window.DocklineFinance?.tagExpense(cost,activeSiteId,'robot.research','Robot technology research');r.project={branch:k,remaining:Math.round(HOUR*(3+level*3)),total:Math.round(HOUR*(3+level*3)),level:level+1};log('Research initiated',RD_BRANCHES[k][0]+' level '+(level+1)+' · '+MONEY(cost));save();render();}
function progressRobotResearch(dt){const r=rdState();if(!r.project)return;r.project.remaining-=dt;if(r.project.remaining>0)return;const project=r.project;r.levels[project.branch]=project.level;r.completed=Object.values(r.levels).reduce((a,b)=>a+b,0);r.project=null;log('Research completed',RD_BRANCHES[project.branch][0]+' level '+project.level+' unlocked.');if(!simulatingBackground)toast('R&D complete: '+RD_BRANCHES[project.branch][0]+' L'+project.level);}
function rdRobotSpeed(a){return (a.speedLevel||1)*(1+.12*rdLevel('speed')+.05*rdLevel('navigation'))*(1+.09*Math.max(0,(a.rdTier||1)-1));}
function rdServiceMultiplier(a){if(!['agv','lift','packbot'].includes(a.kind))return 1;const tier=a.rdTier||1;return 1/(1+.12*rdLevel('payload')+.1*rdLevel('sensors')+(a.kind==='lift'?.18*rdLevel('lifting'):0)+.1*(tier-1));}
function upgradeRobotTier(id){const a=state.agents.find(x=>x.id===id);if(!a||!['agv','lift','packbot'].includes(a.kind))return;const tier=a.rdTier||1;if(tier>=3)return toast('Maximum tier reached');if(rdTier()<=tier)return toast('Research more technologies to unlock the next robot tier',true);const cost=(ROBOT_COST[a.kind]||20000)*(tier+1);if(state.cash<cost)return toast('Need '+MONEY(cost),true);state.cash-=cost;state.expenses+=cost;window.DocklineFinance?.tagCapex(cost,activeSiteId,'robot.tier','Robot tier upgrade');a.rdTier=tier+1;log('Robot platform upgraded',a.kind.toUpperCase()+'-'+a.id+' now Tier '+a.rdTier);save();render();}
function renderResearch(){const r=rdState(),root=$('researchBoard');if(!root)return;const project=r.project;root.innerHTML=`<div class="card"><h3>Robotics R&D facility ${r.lab?'· ONLINE':'· NOT BUILT'}</h3><p class="subtext">Company-wide technology development. Complete 4 research levels to unlock Tier II robots, 10 levels for Tier III. Research progresses while simulation runs.</p><div class="split"><span>Unlocked robot platform</span><strong>Tier ${rdTier()} / III</strong></div><div class="split"><span>Research levels completed</span><strong>${r.completed||0} / 18</strong></div>${r.lab?'':`<button class="primary small" id="buildResearchLab">Construct research laboratory · ${MONEY(RD_LAB_COST)}</button>`}${project?`<p class="hint">Active: ${RD_BRANCHES[project.branch][0]} L${project.level} — ${Math.max(0,Math.round(100*(1-project.remaining/project.total)))}% · ${Math.max(0,Math.ceil(project.remaining/HOUR))} game hours remaining</p><progress style="width:100%" max="100" value="${Math.max(0,Math.round(100*(1-project.remaining/project.total)))}"></progress>`:'<p class="hint">No active project. Choose a branch to begin.</p>'}</div><div class="card"><h3>Technology research branches</h3>${Object.entries(RD_BRANCHES).map(([key,info])=>{const lv=rdLevel(key),cost=7000*(lv+1)*(lv+1);return `<div class="item"><div><b>${info[0]} · L${lv}/3</b><p class="subtext">${info[1]}</p></div><button class="small" data-rd="${key}" ${!r.lab||project||lv>=3?'disabled':''}>${lv>=3?'MAX':`Research · ${MONEY(cost)}`}</button></div>`}).join('')}</div>`;root.querySelector('#buildResearchLab')?.addEventListener('click',buildResearchLab);root.querySelectorAll('[data-rd]').forEach(b=>b.addEventListener('click',()=>startRobotResearch(b.dataset.rd)));}
function robotSpeedCost(a){const tier=a.speedLevel||1;const base={agv:8000,lift:18000,packbot:10000}[a.kind]||8000;return tier<3?base*tier:0;}
function upgradeRobotSpeed(id){
 const a=state.agents.find(a=>a.id===id);
 if(!a||!['agv','lift','packbot'].includes(a.kind))return;
 if((a.speedLevel||1)>=3)return toast('Maximum robot speed is 3 m/s',true);
 const cost=robotSpeedCost(a);
 if(state.cash<cost)return toast('Need '+MONEY(cost)+' for the motor upgrade',true);
 state.cash-=cost;state.expenses+=cost;window.DocklineFinance?.tagCapex(cost,activeSiteId,'robot.motor','Robot motor upgrade');a.speedLevel=(a.speedLevel||1)+1;
 log('Robot motor upgraded',`${a.kind.toUpperCase()}-${a.id} upgraded to ${a.speedLevel} m/s for ${MONEY(cost)}.`);
 save();render();
}
function buyRobot(kind){if(window.DocklineFinance?.canInvest?.()===false)return toast('Robot purchases suspended during receivership.',true);let price=ROBOT_COST[kind];if(state.cash<price)return toast('Need '+MONEY(price),true);if(kind==='agv'&&!all('charge').length)return toast('Build an AGV charger first',true);let at=kind==='agv'?(all('charge')[0]||[16,10]):kind==='packbot'?(stationPosition(stationAvailable('pack').sort((p,q)=>state.agents.filter(a=>a.kind==='packbot'&&a.stationKey===p).length-state.agents.filter(a=>a.kind==='packbot'&&a.stationKey===q).length)[0]||K(...(all('pack')[0]||[21,11])))):[13,10];if(kind==='agv'||kind==='lift'){const occupied=new Set(state.agents.filter(a=>['agv','lift'].includes(a.kind)).flatMap(a=>[K(Math.round(a.x),Math.round(a.y)),a.trafficTile?K(...a.trafficTile):null].filter(Boolean)));const spots=kind==='agv'?[...all('charge'),...all('road')]:[...all('road'),...all('sort'),...all('pick'),...all('pack')];const free=spots.filter(p=>!occupied.has(K(...p)));free.sort((p,q)=>Math.abs(p[0]-at[0])+Math.abs(p[1]-at[1])-Math.abs(q[0]-at[0])-Math.abs(q[1]-at[1]));if(!free.length)return toast('No free robot starting tile; add routes or expand the warehouse.',true);at=free[0];}state.cash-=price;state.expenses+=price;window.DocklineFinance?.tagCapex(price,activeSiteId,'robot.purchase','New '+kind+' robot');{const a=agent(kind,...at);if(kind==='packbot')a.stationKey=K(...at);state.agents.push(a);}log(kind==='lift'?'High-bay lift commissioned':kind==='packbot'?'Packing robot commissioned':'Small AGV commissioned',kind==='lift'?'A large lift robot can now retrieve boxes from levels 5–24.':kind==='packbot'?'A packing robot can process cartons at packing stations.':'A small AGV can now transport boxes on its connected blue routes.');save();render();}
function stockBySku(){
 const counts={};for(const b of state.boxes)if(['stored','upperStored'].includes(b.status)&&!b.unknown&&!b.isPickPackage)counts[b.sku]=(counts[b.sku]||0)+(b.qty||0);
 return counts;
}
function offerLines(o){return Array.isArray(o.lines)?o.lines:(o.sku?[{sku:o.sku,qty:o.qty}]:[]);}
function orderLabel(o){return offerLines(o).map(l=>`${l.qty}× ${PRODUCTS[l.sku]?.name||l.sku}`).join(' · ');}
function nativeOrderLines(o){const totals=new Map();const lines=offerLines(o);if(!lines.length)return null;for(const l of lines){if(!l||!Object.hasOwn(PRODUCTS,l.sku)||!Number.isSafeInteger(l.qty)||l.qty<=0)return null;const n=(totals.get(l.sku)||0)+l.qty;if(!Number.isSafeInteger(n))return null;totals.set(l.sku,n);}return Array.from(totals,([sku,qty])=>({sku,qty}));}
function offerStockCheck(o){
 const stock=stockBySku(), lines=nativeOrderLines(o);return !!lines&&lines.every(l=>(stock[l.sku]||0)>=l.qty);
}
// Stage deadlines are absolute simulated seconds, not real-world timers.
// Five real minutes = one game hour at 1×, and there are 24 game hours/day.
const DEADLINE_HOURS=[1,2,4,6,8,12,16,18,24,36,48,72];
const PICK_LATE_RATE=.05,PACK_LATE_RATE=.08;
function gameTimeAbsolute(){return (state.day-1)*SHIFT+state.time;}
function gameClockAt(seconds){
 const t=Math.max(0,seconds),day=Math.floor(t/SHIFT)+1;
 const within=t-(day-1)*SHIFT,hour=Math.floor(within/HOUR),minute=Math.floor(((within%HOUR)/HOUR)*60+1e-7);
 return `Day ${String(day).padStart(2,'0')} · ${String(hour).padStart(2,'0')}:${String(minute).padStart(2,'0')}`;
}
function remainingDeadline(seconds){
 const delta=seconds-gameTimeAbsolute();
 if(delta<=0)return 'OVERDUE';
 const totalMinutes=Math.ceil(delta/HOUR*60);
 return `${Math.floor(totalMinutes/60)}h ${String(totalMinutes%60).padStart(2,'0')}m left`;
}
function orderDeadlineDurations(offer){
 const pick=DEADLINE_HOURS.includes(+offer.pickHours)?+offer.pickHours:8;
 const pack=DEADLINE_HOURS.includes(+offer.packHours)?+offer.packHours:Math.max(16,pick+1);
 return {pickHours:pick,packHours:pack};
}
function applyOrderDeadlines(order,expectedJobs){
 const {pickHours,packHours}=orderDeadlineDurations(order),now=gameTimeAbsolute();
 order.deadlineVersion=1;
 order.acceptedAt=now;order.pickDeadlineAt=now+pickHours*HOUR;order.packDeadlineAt=now+packHours*HOUR;
 order.pickTotalJobs=expectedJobs;order.pickDoneJobs=0;order.packDoneJobs=0;
 order.pickedAt=null;order.packedAt=null;order.pickPenaltyCharged=false;order.packPenaltyCharged=false;
 order.pickPenaltyAmount=Math.max(100,Math.round(order.fee*PICK_LATE_RATE));
 order.packPenaltyAmount=Math.max(100,Math.round(order.fee*PACK_LATE_RATE));
 order.due=Math.ceil(order.packDeadlineAt/SHIFT); // legacy order display; v6.5.4 uses precise stage deadlines instead
}
function progressOrderStage(orderId,stage){
 const o=state.orders.find(o=>o.id===orderId);
 if(!o||o.deadlineVersion!==1)return;
 const key=stage==='pick'?'pickDoneJobs':'packDoneJobs',end=stage==='pick'?'pickedAt':'packedAt';
 if(o[end]!==null)return;
 o[key]=Math.min(o.pickTotalJobs,(o[key]||0)+1);
 if(o[key]>=o.pickTotalJobs){o[end]=gameTimeAbsolute();
  log(stage==='pick'?'Picking finished':'Packing finished',`Order #${o.id} completed ${stage==='pick'?'picking':'packing'} at ${gameClockAt(o[end])}; deadline ${gameClockAt(stage==='pick'?o.pickDeadlineAt:o.packDeadlineAt)}.`);
 }
}
function checkStageDeadlines(){
 const now=gameTimeAbsolute();
 for(const o of state.orders){
  if(o.deadlineVersion!==1)continue;
  for(const [stage,deadlineKey,endKey,flagKey,amountKey] of [
   ['Picking','pickDeadlineAt','pickedAt','pickPenaltyCharged','pickPenaltyAmount'],
   ['Packing','packDeadlineAt','packedAt','packPenaltyCharged','packPenaltyAmount']]){
   if(o[flagKey]||!Number.isFinite(o[deadlineKey]))continue;
   if(o[endKey]!==null && o[endKey]!==undefined && o[endKey]<=o[deadlineKey])continue;
   if(now<o[deadlineKey])continue;
   // If the stage was completed late, charge once, otherwise charge on crossing the deadline.
   const amount=o[amountKey]||Math.max(100,Math.round(o.fee*(stage==='Picking'?PICK_LATE_RATE:PACK_LATE_RATE)));
   o[flagKey]=true;state.cash-=amount;state.expenses+=amount;window.DocklineFinance?.tagExpense?.(amount,activeSiteId,'warehouse.stage_penalty',stage+' deadline penalty');
   state.rep=cap(state.rep-1,0,100);
   state.failed++;
   log(stage+' deadline missed',`Order #${o.id}: ${stage.toLowerCase()} was not finished by ${gameClockAt(o[deadlineKey])}. Penalty ${MONEY(amount)}; stage work remains active.`);
  }
 }
}
function stageDeadlineText(o,stage){
 if(o.deadlineVersion!==1)return 'Legacy delivery due Day '+o.due;
 const pick=stage==='pick',end=pick?o.pickedAt:o.packedAt,deadline=pick?o.pickDeadlineAt:o.packDeadlineAt;
 if(end!==null&&end!==undefined)return `FINISHED ${gameClockAt(end)}${end>deadline?' · LATE':' · ON TIME'}`;
 return `${remainingDeadline(deadline)} · ${gameClockAt(deadline)}`;
}
function deadlineRisk(hours,qty){
 // Planning hint only: does not claim throughput we cannot guarantee.
 return hours<=2&&qty>=25?'High risk: short time for a large order':hours<=4&&qty>=50?'High risk: verify picking and packing staffing':'Check available workers, robots, routes and pending orders before accepting';
}
function buildPickingOffer(size,requestedSkus){
 const stock=stockBySku(),options=Object.keys(stock).filter(s=>stock[s]>0);
 if(![10,25,50,100].includes(size)||requestedSkus<1||requestedSkus>9)return null;
 if(options.length<requestedSkus)return null;
 // Choose a feasible variety; all lines must represent distinct products.
 const selected=options.sort((a,b)=>stock[b]-stock[a]).slice(0,requestedSkus);
 if(selected.reduce((n,s)=>n+stock[s],0)<size||size<requestedSkus)return null;
 const amounts=Object.fromEntries(selected.map(s=>[s,1]));let remaining=size-requestedSkus;
 // Interleave product categories so mixed orders are not simply one huge SKU.
 while(remaining>0){
  const candidates=selected.filter(s=>amounts[s]<stock[s]);if(!candidates.length)return null;
  const sku=candidates[ri(0,candidates.length-1)];amounts[sku]++;remaining--;
 }
 const lines=selected.map(sku=>({sku,qty:amounts[sku]}));
 return {id:state.nextId++,lines,qty:size,shipped:0,fee:size*ri(900,1350)+requestedSkus*240,due:state.day+4,pickHours:state.requestPickHours||8,packHours:state.requestPackHours||16};
}
function requestPickingOffer(size=state.requestSize||25,variety=state.requestSkus||2,quiet=false){
 size=Number(size);variety=Number(variety);
 state.requestSize=size;state.requestSkus=variety;
 if(!DEADLINE_HOURS.includes(+(state.requestPickHours||8))||!DEADLINE_HOURS.includes(+(state.requestPackHours||16))||+(state.requestPackHours||16)<=+(state.requestPickHours||8)){if(!quiet)toast('Packing deadline must be later than picking deadline.',true);return false;}
 const offer=buildPickingOffer(size,variety);
 if(!offer){
  if(!quiet)toast(`Cannot generate ${size}-box order with ${variety} different items. Store more cartons/SKUs first.`,true);
  return false;
 }
 state.outOffers.push(offer);if(state.outOffers.length>12)state.outOffers.shift();
 if(!quiet)log('Mixed picking demand',`${size} cartons in ${variety} different SKU lines requested.`);
 save();return true;
}
function generateOffers(){
 state.outOffers=[];
 for(const [size,skus] of [[10,1],[25,2],[50,3],[100,5]])requestPickingOffer(size,skus,true);
}
function allocatePickLines(lines,orderId,freight=false){
 const allocations=[];
 for(const line of lines){
  let left=line.qty;
  const available=state.boxes.filter(b=>b.sku===line.sku&&(freight?window.DocklineFreight.eligible(b):['stored','upperStored'].includes(b.status)&&!b.unknown&&!b.isPickPackage));
  for(const b of (window.DocklineSlotting?.pickOrder(state,line.sku,available)||available)){
   if(left<=0)break;
   const pickQty=Math.min(left,b.qty||0);if(pickQty<=0)continue;
   allocations.push({b,pickQty});left-=pickQty;
  }
  if(left>0)return null;
 }
 return allocations;
}
// Build a normal customer order. No parallel inventory, allocation, or settlement.
function bookFreight400(route,priority,options={}){
 if(dl369FastForwardBusy||dl369ImportBusy)return false;
 const quote=window.DocklineFreight?.quote(state,route,priority);
 if(!quote?.available)return false;
 const line500=window.DocklineExportNetwork.quote(state,route,priority,options);
 if(!line500||(options.expected!==undefined&&line500.total!==options.expected))return false;
 const id=state.nextId++;
 const offer={id,qty:quote.qty,lines:quote.lines,line500,fee:line500.handling,pickHours:quote.pickHours,
  packHours:quote.packHours,freight400:{route,priority}};
 state.outOffers.push(offer);
 try{takeOrder(id);}finally{
  const i=state.outOffers.indexOf(offer);if(i>=0)state.outOffers.splice(i,1);
 }
 return state.orders.some(o=>o.id===id);
}
function takeOrder(id){
 const offer=state.outOffers.find(o=>o.id===id);if(!offer)return;
 if(!offerStockCheck(offer))return toast('Not enough stored, unreserved items for every SKU in this order.',true);
 const lines=nativeOrderLines(offer),alloc=allocatePickLines(lines,offer.id,!!offer.freight400);if(!alloc)return toast('Insufficient available units for this order.',true);
 for(const {b,pickQty} of alloc)if(b.status==='upperStored'){const ready=window.DocklineVertical?.preparePick?.(b,pickQty);if(!ready?.ok)return toast(ready?.error||'Upper-floor freight system unavailable.',true);}
 const order={...offer,lines,shipped:0,itemPicking:true};applyOrderDeadlines(order,alloc.length);state.orders.push(order);
 if(order.line500)window.DocklineOwnership.reserve(state,order,activeSiteId);
 const cancellationSafe=alloc.every(({b})=>b.status==='stored'&&validRackLocation(b.location)&&!b.target&&!b.cacheRack&&!b.relocation372&&b.orderId==null);if(cancellationSafe)order.cancellable375=true;
 for(const {b,pickQty} of alloc){
  if(b.status==='upperStored'){window.DocklineVertical?.reservePick?.(b,pickQty,order.id);continue;}
  b.status='reserved';b.orderId=order.id;
  {const j={id:state.nextId++,kind:'retrieve',boxId:b.id,pickQty,step:0,agentId:null,flow:4};if(cancellationSafe)j.origin375={orderId:order.id,sku:b.sku,qty:b.qty,pickQty,rack:b.location.rack,level:b.location.level,column:b.location.column};assignOrderStation(j);state.jobs.push(j);}
 }
 state.outOffers=state.outOffers.filter(o=>o.id!==id);
 log('Parallel picking jobs assigned',`${offer.qty} individual items across ${lines.length} SKU lines, from ${alloc.length} cartons. Picking due ${gameClockAt(order.pickDeadlineAt)} (${MONEY(order.pickPenaltyAmount)} late penalty); packing due ${gameClockAt(order.packDeadlineAt)} (${MONEY(order.packPenaltyAmount)} late penalty).`);save();render();
}
function pickAddressBox(id){
 const b=state.boxes.find(x=>x.id===id);
 if(!b||!['stored','upperStored'].includes(b.status)||b.unknown||b.qty<1)return toast('Only stocked, unreserved boxes can be picked',true);
 const pickQty=1,fee=Math.round(650+PRODUCTS[b.sku].unit*45);if(b.status==='upperStored'){const ready=window.DocklineVertical?.preparePick?.(b,pickQty);if(!ready?.ok)return toast(ready?.error||'Upper-floor freight system unavailable.',true);}
 const order={id:state.nextId++,sku:b.sku,qty:pickQty,shipped:0,fee,due:state.day+2,source:b.location?.rack||'UPPER-L'+b.upperLocation?.floor,lines:[{sku:b.sku,qty:pickQty}],itemPicking:true};
 applyOrderDeadlines(order,1);state.orders.push(order);if(b.status==='upperStored'){window.DocklineVertical?.reservePick?.(b,1,order.id);log('Upper-floor picking order','Carton #'+b.id+' routed through upstairs picking, packing and freight descent.');save();render();return;}b.status='reserved';b.orderId=order.id;
 {const j={id:state.nextId++,kind:'retrieve',boxId:b.id,pickQty,step:0,agentId:null,flow:4};assignOrderStation(j);state.jobs.push(j);}
 log('Single-item retrieval',`Retrieve ONE ${b.sku} item from #${b.id} (${b.qty} remaining before pick). Return carton to ${addr(b.location)} unless empty.`);save();render();
}
function activeBoxJob(id){return state.jobs.find(x=>x.boxId===id);}

// v6.25.1 — Human simulation. Every employee belongs to one warehouse and keeps their assigned work.
const HUMAN_ROLES=['worker','picker','packer'];
const HUMAN_SHIFTS={flex:[0,24],morning:[6,14],evening:[14,22],night:[22,6]};
// v6.25.1 Smart Automation: all state belongs to the active warehouse, shared R&D gates deployments.
const AUTOMATION_PRICES={arm:27000,sorter:22000,charger:11000};
function automationState(s=state){
 if(!s.automation||typeof s.automation!=='object'||Array.isArray(s.automation))s.automation={};
 const a=s.automation;a.sorters ||= {};a.chargers ||= {};a.stats ||= {sorted:0,picked:0,charged:0,energySpent:0};
 if(!['balanced','throughput','eco'].includes(a.mode))a.mode='balanced';
 if(typeof a.enabled!=='boolean')a.enabled=true;
 for(const [k,v] of Object.entries(a.sorters))if(!v||!Number.isFinite(v.level))delete a.sorters[k];
 for(const [k,v] of Object.entries(a.chargers))if(!v||!Number.isFinite(v.level))delete a.chargers[k];
 return a;
}
function automationTech(type,level=1){
 if(!rdState().lab)return false;
 if(type==='arm')return rdLevel('lifting')>=level&&rdLevel('sensors')>=level;
 if(type==='sorter')return rdLevel('sensors')>=level;
 if(type==='charger')return rdLevel('battery')>=level;
 return false;
}
function automationPrice(type,level=1){return level===1?AUTOMATION_PRICES[type]:Math.round(AUTOMATION_PRICES[type]*(.56+.34*(level-1)));}
function automationSpend(cost,category,detail){
 if(window.DocklineFinance?.canInvest?.()===false){toast('New investments disabled during receivership.',true);return false;}
 if(state.cash<cost){toast('Need '+MONEY(cost),true);return false;}
 state.cash-=cost;state.expenses+=cost;window.DocklineFinance?.tagCapex(cost,activeSiteId,'automation.'+category,detail);return true;
}
function installAutomation(type,key){
 const a=automationState(),targets=type==='arm'?all('pick'):all(type==='sorter'?'sort':'charge');
 if(!['arm','sorter','charger'].includes(type)||!targets.some(p=>K(...p)===key))return false;
 const agentArm=state.agents.find(r=>r.kind==='pickArm'&&r.stationKey===key);
 const record=type==='arm'?agentArm:type==='sorter'?a.sorters[key]:a.chargers[key];
 const current=record?.autoLevel||record?.level||0,level=current+1;
 if(level>3){toast('Automation station is already at Level 3.',true);return false;}
 if(type==='arm'&&current===0&&agentArm){toast('Arm already installed.',true);return false;}
 if(type==='arm'&&agentArm?.work){toast('Arm is processing an order; upgrade when idle.',true);return false;}
 if(!automationTech(type,level)){toast('Requires research lab and '+(type==='arm'?'Lifting + Sensors':type==='sorter'?'Sensors':'Battery')+' research Level '+level+'.',true);return false;}
 const cost=automationPrice(type,level);if(!automationSpend(cost,type,(current?'Upgrade ':'Install ')+type+' at '+key+' L'+level))return false;
 if(type==='arm'){if(agentArm)agentArm.autoLevel=level;else {const [x,y]=key.split(',').map(Number),bot=agent('pickArm',x,y);bot.stationKey=key;bot.autoLevel=level;state.agents.push(bot);}}
 else (type==='sorter'?a.sorters:a.chargers)[key]={level,processed:record?.processed||0,charged:record?.charged||0,elapsed:0};
 log('Automation commissioned',type.toUpperCase()+' at '+rackName(key)+' now Level '+level+' · '+MONEY(cost));save();render();return true;
}
function automationHourlyCost(){const a=automationState();if(!a.enabled)return 0;return state.agents.filter(r=>r.kind==='pickArm').reduce((n,r)=>n+18+9*(r.autoLevel||1),0)+Object.values(a.sorters).reduce((n,v)=>n+15+8*v.level,0)+Object.values(a.chargers).reduce((n,v)=>n+6+5*v.level,0);}
function settleAutomationPower(){const cost=automationHourlyCost();if(cost<=0)return;state.cash-=cost;state.expenses+=cost;automationState().stats.energySpent+=cost;window.DocklineFinance?.tagExpense(cost,activeSiteId,'automation.power','Automated equipment electricity and service');}
function automationTick(dt){
 const a=automationState();if(!a.enabled)return;
 // Sorting occurs ONLY at an actual physical scale, cannot bypass shortages or jammed conveyor paths.
 for(const [key,unit] of Object.entries(a.sorters)){
  const p=key.split(',').map(Number);if(tile(...p)!=='sort'||window.DocklineIncidents?.blockedConveyor(activeSiteId,[p]))continue;
  unit.elapsed=(unit.elapsed||0)+dt;
  const delay=(a.mode==='eco'?4.5:a.mode==='throughput'?1.3:2.5)/(1+.35*(unit.level-1));
  while(unit.elapsed>=delay){unit.elapsed-=delay;
   const box=state.boxes.find(b=>b.status==='atScale'&&b.scaleBuffered&&b.scaleLocation&&K(...b.scaleLocation)===key);
   if(!box){unit.elapsed=Math.min(unit.elapsed,delay);break;}
   if(!scanBox(box)){unit.elapsed=0;break;}unit.processed=(unit.processed||0)+1;a.stats.sorted++;
  }
 }
 for(const bot of state.agents){if(bot.kind!=='agv'||bot.work||bot.trafficYield||window.DocklineIncidents?.blockedRobot(activeSiteId,bot.id))continue;
  const stations=all('charge');if(!stations.length){bot.chargeMode=null;delete bot.chargeTarget382;continue;}
  const energy=window.DocklineEnergy382,managed=energy?.enabled(state);
  if(managed&&(bot.trafficYield||window.DocklineIncidents?.blockedRobot(activeSiteId,bot.id)))continue;
  if(!bot.chargeMode&&bot.battery>=30&&!(managed&&energy.opportunity(state,bot)))continue;
  if(bot.chargeMode&&bot.battery>=99.9){delete bot.chargeTarget382;bot.chargeMode=null;bot.chargeNext=null;bot.trafficTile=null;a.stats.charged++;continue;}
  if(!bot.chargeMode){bot.chargeMode='seeking';bot.trafficWait=0;bot.trafficBlocker=null;}
  // Chargers are physically occupied by at most one AGV at a time.
  const sorted=stations.map(p=>({p,key:K(...p),r:path([Math.round(bot.x),Math.round(bot.y)],p,'agv')})).filter(x=>x.r).sort((u,v)=>u.r.length-v.r.length);
  const free=sorted.filter(x=>!state.agents.some(other=>other!==bot&&other.kind==='agv'&&Math.hypot(other.x-x.p[0],other.y-x.p[1])<.15));
  const chosen=managed?energy.choose(state,bot,free.filter(x=>window.DocklineEquipment229?.healthy?.('charge',x.key)!==false)):free[0];
  if(!chosen)continue;
  if(Math.hypot(bot.x-chosen.p[0],bot.y-chosen.p[1])<.1){
   bot.x=chosen.p[0];bot.y=chosen.p[1];bot.chargeMode='charging';bot.chargeNext=null;bot.trafficTile=null;bot.trafficWait=0;bot.trafficBlocker=null;
   const smart=a.chargers[chosen.key],rate=smart?(.48+.32*smart.level)*(a.mode==='eco'?.85:a.mode==='throughput'?1.2:1):.16;
   if(!window.DocklineEquipment229?.healthy?.('charge',chosen.key))continue;const beforeCharge=bot.battery;bot.battery=Math.min(100,bot.battery+rate*dt);window.DocklineEnergy382?.record(state,'charged',bot.battery-beforeCharge);window.DocklineEquipment229?.worked?.('charge',chosen.key,Math.max(.001,rate*dt));if(smart)smart.charged=(smart.charged||0)+rate*dt;
   continue;
  }
  bot.chargeMode='seeking';
  const next=bot.chargeNext||chosen.r[1];if(!next)continue;
  if(!traversable(tile(...next),'agv',...next))continue;
  const chargeBlocker=robotOccupier(bot,next);if(chargeBlocker){bot.trafficWait=(bot.trafficWait||0)+dt;bot.trafficBlocker=chargeBlocker.id;continue;}
  if(window.DocklineTraffic384&&!window.DocklineTraffic384.permit(state,bot,bot.chargeNext?[bot.chargeNext]:chosen.r.slice(1),gameTimeAbsolute()))continue;
  if(window.DocklineTraffic235&&!window.DocklineTraffic235.permit(state,bot,next,dt))continue;
  bot.trafficWait=0;bot.trafficBlocker=null;
  const dx=next[0]-bot.x,dy=next[1]-bot.y,d=Math.hypot(dx,dy);const speed=rdRobotSpeed(bot)*dt;
  window.DocklineMetrics385?.movement(state,bot,Math.min(d,speed+.001),false,true);
  if(d<=speed+.001){bot.x=next[0];bot.y=next[1];bot.chargeNext=null;bot.trafficTile=null;}
  else if(d>0){bot.x+=dx/d*speed;bot.y+=dy/d*speed;bot.chargeNext=[...next];bot.trafficTile=[...next];}
 }
}
function automationStatus(){const a=automationState();return {arms:state.agents.filter(r=>r.kind==='pickArm').length,sorters:Object.keys(a.sorters).length,chargers:Object.keys(a.chargers).length,charging:state.agents.filter(r=>r.kind==='agv'&&r.chargeMode).length,waiting:state.jobs.filter(j=>j.kind==='retrieve'&&j.flow===4&&j.step===2&&j.agentId===null).length,...a.stats};}
function setAutomationMode(mode){if(!['balanced','throughput','eco'].includes(mode))return false;automationState().mode=mode;save();renderAutomation();return true;}
function toggleAutomation(){const a=automationState();a.enabled=!a.enabled;save();renderAutomation();return a.enabled;}
function renderAutomation(){const root=$('automationBoard');if(!root)return;
 const a=automationState(),status=automationStatus();
 const costs=automationHourlyCost();
 const details=(type,tileType)=>all(tileType).map(p=>{
   const k=K(...p),item=type==='arm'?state.agents.find(x=>x.kind==='pickArm'&&x.stationKey===k):type==='sorter'?a.sorters[k]:a.chargers[k];
   const level=item?.autoLevel||item?.level||0,next=level+1,allowed=next<=3&&automationTech(type,next);
   const isBusy=type==='arm'&&item?.work;
   const name=type==='arm'?'Picking arm':type==='sorter'?'Sorting station':'Smart charger';
   return `<div class="item"><div><b>${name} · ${rackName(k)} · ${level?'Level '+level:'Manual'}</b><p class="subtext">${type==='arm'?(item?.work?'Processing order':'Pick-service robot'):type==='sorter'?'Cartons sorted: '+(item?.processed||0):'Charge restored: '+Math.round(item?.charged||0)+'%'}</p></div><button class="small" data-auto-type="${type}" data-auto-key="${k}" ${!allowed||isBusy?'disabled':''}>${next>3?'MAX':allowed?(level?'Upgrade':'Install')+' · '+MONEY(automationPrice(type,next)):'🔒 R&D L'+next}</button></div>`;
  }).join('')||'<p class="hint">Build at least one appropriate station on the warehouse floor.</p>';
 root.innerHTML=`<div class="card"><h3>Central automation control</h3><p class="subtext">Equipment is site-specific. Research lab and technology unlocks are company-wide. Automation never adds fictional inventory or cancels active orders.</p><div class="auto-stats"><div><strong>${status.arms}</strong><small>Picking arms</small></div><div><strong>${status.sorters}</strong><small>Auto sorters</small></div><div><strong>${status.chargers}</strong><small>Smart chargers</small></div><div><strong>${status.charging}</strong><small>AGVs charging / seeking</small></div></div><div class="split"><span>Electricity & service</span><strong>${MONEY(costs)} / game hour</strong></div><div class="split"><span>Cartons automatically scanned</span><strong>${status.sorted}</strong></div><div class="split"><span>Picking queue</span><strong>${status.waiting}</strong></div><div class="split"><span>Operating expense accrued</span><strong>${MONEY(status.energySpent||0)}</strong></div><label class="auto-mode">Operating policy <select id="autoMode"><option value="balanced" ${a.mode==='balanced'?'selected':''}>Balanced</option><option value="throughput" ${a.mode==='throughput'?'selected':''}>Max throughput</option><option value="eco" ${a.mode==='eco'?'selected':''}>Energy saving</option></select></label><button id="autoPause" class="small">${a.enabled?'⏸ Pause automation':'▶ Resume automation'}</button></div>
 <div class="card"><h3>Robotic picking arms</h3><p class="subtext">A physical robot at a picking station takes the same order-item picking leg as a human picker, retaining the original carton and delivery workflow. Needs Lifting + Sensors research.</p>${details('arm','pick')}</div>
 <div class="card"><h3>Automated sorting stations</h3><p class="subtext">Auto-scan waiting cartons at existing weigh & sort stations. Disabled while that station is jammed; no duplicated stock. Needs Sensors research.</p>${details('sorter','sort')}</div>
 <div class="card"><h3>Smart AGV charging</h3><p class="subtext">Idle AGVs route to available charging tiles below 30% battery. Smart infrastructure recharges faster; basic chargers still work slowly. Needs Battery research.</p>${details('charger','charge')}</div>`;
 root.querySelector('#autoMode')?.addEventListener('change',e=>setAutomationMode(e.target.value));
 root.querySelector('#autoPause')?.addEventListener('click',toggleAutomation);
 root.querySelectorAll('[data-auto-type]').forEach(b=>b.addEventListener('click',()=>installAutomation(b.dataset.autoType,b.dataset.autoKey)));
}
const HUMAN_SKILLS={handling:'Handling',picking:'Picking',packing:'Packing'};
const HUMAN_TRAINING_COST=750,HUMAN_TRAINING_SECONDS=HOUR*4;
// v6.27: Workforce facilities, pay-grade promotions, supervisors and safety management.
const WORKPLACE_PRICES={breakRoom:12500,trainingCenter:18000,office:14800};
const SUPERVISOR_HIRE=6200,SUPERVISOR_HOURLY=48,OVERTIME_MULTIPLIER=1.5;
function workplaceState(s=state){
 if(!s.workplace||typeof s.workplace!=='object'||Array.isArray(s.workplace))s.workplace={};
 const w=s.workplace;
 w.breakRoom=!!w.breakRoom;w.trainingCenter=!!w.trainingCenter;w.office=!!w.office;
 if(!Array.isArray(w.supervisors))w.supervisors=[];
 if(!Array.isArray(w.incidents))w.incidents=[];
 if(!Number.isFinite(w.safetyCost))w.safetyCost=0;
 if(!Number.isFinite(w.accidents))w.accidents=0;
 if(!Number.isFinite(w.accidentClock))w.accidentClock=0;
 if(!w.life||typeof w.life!=='object'||Array.isArray(w.life))w.life={};
 if(!Array.isArray(w.life.handovers))w.life.handovers=[];
 if(!Array.isArray(w.life.conversations))w.life.conversations=[];
 if(!Number.isFinite(w.life.socialClock))w.life.socialClock=0;
 if(!Number.isFinite(w.life.totalVisits))w.life.totalVisits=0;
 if(!Number.isFinite(w.life.totalPatrols))w.life.totalPatrols=0;
 return w;
}
function rawShiftActive(a,time=state.time){const h=employeeDefaults(a);if(!h)return true;const [start,end]=HUMAN_SHIFTS[h.shift];const hour=((time/HOUR)%24+24)%24;return start<end?hour>=start&&hour<end:hour>=start||hour<end;}
function overtimeActive(a,time=state.time){
 const h=employeeDefaults(a);if(!h?.overtime||h.shift==='flex'||rawShiftActive(a,time))return false;
 const end=HUMAN_SHIFTS[h.shift][1],hour=((time/HOUR)%24+24)%24;
 return ((hour-end+24)%24)<2;
}
function employeeWage(a){const h=employeeDefaults(a);if(!h)return 0;return STAFF_HOURLY+5*(h.grade-1)+2*(Math.max(...Object.values(h.skills))-1);}
function supervisorFor(stage='inbound'){return workplaceState().supervisors.some(x=>x.specialty==='general'||x.specialty===(stage==='picking'||stage==='packing'?'outbound':'inbound'));}
function siteWageBreakdown(){
 const personnel=state.agents.filter(isHuman);
 const staff=personnel.reduce((total,a)=>{if(!shiftActive(a))return total;const h=employeeDefaults(a);const wage=employeeWage(a)*(overtimeActive(a)?OVERTIME_MULTIPLIER:1);return total+(h.safetyRemaining>0?wage*.5:wage);},0);
 return {staff,supervisors:workplaceState().supervisors.length*SUPERVISOR_HOURLY,total:staff+workplaceState().supervisors.length*SUPERVISOR_HOURLY};
}
function workplaceSpend(amount,code,detail,capital=false){
 if(!Number.isFinite(amount)||amount<=0||state.cash<amount)return false;
 state.cash-=amount;state.expenses+=amount;
 if(capital)window.DocklineFinance?.tagCapex(amount,activeSiteId,code,detail);
 else window.DocklineFinance?.tagExpense(amount,activeSiteId,code,detail);
 return true;
}
function buildWorkplace(type){
 const w=workplaceState(),cost=WORKPLACE_PRICES[type];
 if(!cost||w[type]||!workplaceSpend(cost,'warehouse.facility',type==='breakRoom'?'Employee break room':type==='trainingCenter'?'Training center':'Supervisor office',true))return false;
 w[type]=true;log('Workplace facility opened',type==='breakRoom'?'Break room boosts recovery and morale.':type==='trainingCenter'?'Training center reduces training time and cost.':'Office opened for handovers, workplace conversations and supervisor patrols.');save();renderWorkers();return true;
}
function recruitSupervisor(specialty){
 const w=workplaceState();if(!['inbound','outbound','general'].includes(specialty)||w.supervisors.some(x=>x.specialty===specialty)||!workplaceSpend(SUPERVISOR_HIRE,'warehouse.recruitment','Supervisor recruitment'))return false;
 w.supervisors.push({id:state.nextId++,specialty,patrol:null});log('Supervisor recruited',`${specialty} supervisor improves productivity and safety oversight.`);save();renderWorkers();return true;
}
function toggleOvertime(id){const a=state.agents.find(x=>x.id===+id&&isHuman(x));if(!a)return false;const h=employeeDefaults(a);h.overtime=!h.overtime;save();renderWorkers();return true;}
function promoteEmployee(id){
 const a=state.agents.find(x=>x.id===+id&&isHuman(x));if(!a)return false;
 const h=employeeDefaults(a),cost=400*h.grade;
 if(h.grade>=4||h.completed<8*h.grade||Math.max(...Object.values(h.skills))<h.grade+1||!workplaceSpend(cost,'warehouse.promotion',`Employee #${a.id} grade ${h.grade+1} promotion`))return false;
 h.grade++;h.morale=cap(h.morale+12,10,100);
 log('Employee promoted',`Employee #${a.id} promoted to grade ${h.grade}. Hourly pay updated.`);save();renderWorkers();return true;
}
function workplaceTick(dt){
 const w=workplaceState();w.accidentClock+=dt;
 for(const a of state.agents){if(!isHuman(a))continue;const h=employeeDefaults(a);
  if(h.safetyRemaining>0){h.safetyRemaining=Math.max(0,h.safetyRemaining-dt);if(h.safetyRemaining===0)log('Employee recovered',`Employee #${a.id} returned to service.`);}
 }
 // Deterministic, low-frequency safety checks, applied to idle staff only.
 // One check per game hour prevents frame-rate dependence and random burst incidents.
 while(w.accidentClock>=HOUR){w.accidentClock-=HOUR;
  for(const a of state.agents){if(!isHuman(a)||a.work||!shiftActive(a))continue;
   const h=employeeDefaults(a);if(h.safetyRemaining>0||h.training||h.breakRemaining>0)continue;
   const risk=(.0015+Math.max(0,h.fatigue-50)*.00035)*(w.breakRoom?.75:1)*(w.supervisors.length?.55:1);
   if(rand()<risk)triggerSafetyIncident(a.id);
  }
 }
}
function triggerSafetyIncident(id){const a=state.agents.find(x=>x.id===+id&&isHuman(x));if(!a||a.work||employeeDefaults(a).safetyRemaining>0)return false;
 const w=workplaceState(),h=employeeDefaults(a),cost=450;
 h.safetyRemaining=2*HOUR;h.breakRemaining=0;h.morale=cap(h.morale-12,10,100);
 // Safety liability is paid even if funds are insufficient, like existing wages.
 state.cash-=cost;state.expenses+=cost;window.DocklineFinance?.tagExpense(cost,activeSiteId,'warehouse.safety',`Safety incident #${a.id}`);
 state.rep=cap((state.rep??50)-1,0,100);w.safetyCost+=cost;w.accidents++;
 w.incidents.unshift({day:state.day,worker:a.id,cost});w.incidents=w.incidents.slice(0,30);
 log('Workplace safety incident',`Employee #${a.id} unavailable for 2 game hours · ${MONEY(cost)} response cost · reputation −1.`);return true;
}
function recruitWorker(role){
 if(role==='worker'){const before=state.agents.length;hire('worker');return state.agents.length>before;}
 if(role==='picker'||role==='packer'){
  const st=leastBusyStation(role==='picker'?'pick':'pack');if(!st)return false;
  const before=state.agents.length;hireStationOperator(role==='picker'?'pick':'pack',st);return state.agents.length>before;
 }
 return false;
}

function isHuman(a){return HUMAN_ROLES.includes(a.kind);}
function employeeDefaults(a){
 if(!isHuman(a))return null;
 if(!a.human||typeof a.human!=='object'||Array.isArray(a.human))a.human={};
 const h=a.human;
 if(!HUMAN_SHIFTS[h.shift])h.shift='flex'; // Legacy workers keep their previous 24-hour availability.
 if(!['balanced','inbound','outbound'].includes(h.focus))h.focus='balanced';
 if(!Number.isFinite(h.fatigue))h.fatigue=0;
 h.fatigue=cap(h.fatigue,0,100);
 if(!Number.isFinite(h.morale))h.morale=80;
 h.morale=cap(h.morale,10,100);
 h.skills=h.skills&&typeof h.skills==='object'&&!Array.isArray(h.skills)?h.skills:{};
 for(const k of Object.keys(HUMAN_SKILLS))h.skills[k]=cap(Math.round(Number(h.skills[k])||1),1,5);
 if(!Number.isFinite(h.completed))h.completed=0;
 if(!Number.isFinite(h.grade))h.grade=1;h.grade=cap(Math.round(h.grade),1,4);
 if(typeof h.overtime!=='boolean')h.overtime=false;
 if(!Number.isFinite(h.safetyRemaining))h.safetyRemaining=0;
 if(!Number.isFinite(h.breakRemaining))h.breakRemaining=0;
 if(!Number.isFinite(h.activeSeconds))h.activeSeconds=0;
 if(!Number.isFinite(h.restSeconds))h.restSeconds=0;
 if(!Number.isFinite(h.trainingCompleted))h.trainingCompleted=0;
 if(!h.life||typeof h.life!=='object'||Array.isArray(h.life))h.life={};
 if(typeof h.autoBreak!=='boolean')h.autoBreak=true;
 if(h.training&&(!HUMAN_SKILLS[h.training.skill]||!Number.isFinite(h.training.remaining)||h.training.remaining<0))h.training=null;
 return h;
}
function ensureWorkers(s){for(const a of s.agents||[])employeeDefaults(a);workplaceState(s);return s;}
function shiftActive(a,time=state.time){return rawShiftActive(a,time)||overtimeActive(a,time);}
function staffStatus(a){if(!isHuman(a))return 'Robot';const h=employeeDefaults(a);if(h.maintenance230)return 'Maintenance';if(a.work)return shiftActive(a)?'Working':'Finishing task';if(h.training)return 'Training';if(h.breakRemaining>0)return 'On break';if(h.life?.handoverRemaining>0)return 'Handover';if(h.life?.socialRemaining>0)return 'Talking';if(h.safetyRemaining>0)return 'Injured';return shiftActive(a)?'Available':'Off shift';}
function staffAvailable(a){if(!isHuman(a))return true;const h=employeeDefaults(a);return shiftActive(a)&&!h.maintenance226&&!h.maintenance230&&!h.training&&h.breakRemaining<=0&&h.safetyRemaining<=0&&h.fatigue<96&&!h.life?.transit&&!h.life?.handoverRemaining&&!h.life?.socialRemaining;}
function staffSkillFor(stage){return stage==='picking'?'picking':stage==='packing'?'packing':'handling';}
function staffEfficiency(a,stage='inbound'){
 if(!isHuman(a))return 1;
 const h=employeeDefaults(a),skill=h.skills[staffSkillFor(stage)]||1;
 return cap((1+.13*(skill-1))*(1-Math.max(0,h.fatigue-25)*.005)*(0.9+h.morale*.00125)*(supervisorFor(stage)?1.08:1)*(window.DocklineArchitecture?.supportFactor(stage)||1),.48,1.8);
}
function staffExpenseRate(){return siteWageBreakdown().total;}
function workforceTick(dt){
 for(const a of state.agents){if(!isHuman(a))continue;
  const h=employeeDefaults(a),on=shiftActive(a),busy=!!a.work||!!h.maintenance226||!!h.maintenance230;
  if(h.training){h.training.remaining=Math.max(0,h.training.remaining-dt);
   if(h.training.remaining<=0){const skill=h.training.skill;h.skills[skill]=Math.min(5,h.skills[skill]+1);h.training=null;h.trainingCompleted++;h.morale=cap(h.morale+4,10,100);log('Training completed',`Employee #${a.id} reached ${HUMAN_SKILLS[skill]} level ${h.skills[skill]}.`);}
  }
  if(busy){h.activeSeconds+=dt;h.fatigue=cap(h.fatigue+dt*((overtimeActive(a)?11:7)/HOUR),0,100);}
  else if(h.breakRemaining>0){h.breakRemaining=Math.max(0,h.breakRemaining-dt);h.restSeconds+=dt;h.fatigue=cap(h.fatigue-dt*((workplaceState().breakRoom?85:65)/HOUR),0,100);}
  else if(!on){h.restSeconds+=dt;h.fatigue=cap(h.fatigue-dt*(25/HOUR),0,100);}
  else if(h.training){h.fatigue=cap(h.fatigue+dt*(2/HOUR),0,100);}
  else {h.fatigue=cap(h.fatigue+dt*(1.6/HOUR),0,100);}
  if(!busy&&on&&!h.training&&h.safetyRemaining<=0&&h.autoBreak&&h.fatigue>=68&&h.breakRemaining<=0&&window.DocklineBreaks216?.allowLegacyAutoBreak?.(a)!==false){h.breakRemaining=HOUR*.6;log('Rest break',`Employee #${a.id} takes a paid 36-minute break to recover.`);}
  if(h.fatigue>85&&on)h.morale=cap(h.morale-dt*(3/HOUR),10,100);
  else if(!busy&&!on)h.morale=cap(h.morale+dt*(1.5/HOUR),10,100);
  if(!busy&&h.breakRemaining>0&&workplaceState().breakRoom)h.morale=cap(h.morale+dt*(2/HOUR),10,100);
 }
 window.DocklineBreaks216?.tick?.(dt);
}
function staffTaskCompleted(a,stage){if(!isHuman(a))return;const h=employeeDefaults(a);h.completed++;if(h.completed%12===0)h.morale=cap(h.morale+2,10,100);}
function setStaffShift(id,shift){const a=state.agents.find(x=>x.id===+id&&isHuman(x));if(!a||!HUMAN_SHIFTS[shift])return false;employeeDefaults(a).shift=shift;log('Shift roster updated',`Employee #${a.id} assigned ${shift}. Current jobs finish safely before going off duty.`);save();renderWorkers();return true;}
function setStaffFocus(id,focus){const a=state.agents.find(x=>x.id===+id&&x.kind==='worker');if(!a||!['balanced','inbound','outbound'].includes(focus))return false;employeeDefaults(a).focus=focus;save();renderWorkers();return true;}
function setStaffAutoBreak(id,value){const a=state.agents.find(x=>x.id===+id&&isHuman(x));if(!a)return false;employeeDefaults(a).autoBreak=!!value;save();renderWorkers();return true;}
function sendStaffBreak(id){const a=state.agents.find(x=>x.id===+id&&isHuman(x));if(!a||a.work||employeeDefaults(a).training||employeeDefaults(a).maintenance230)return false;employeeDefaults(a).breakRemaining=HOUR*.5;log('Manual break',`Employee #${a.id} scheduled for a 30-minute paid break.`);save();renderWorkers();return true;}
function trainStaff(id,skill){const a=state.agents.find(x=>x.id===+id&&isHuman(x));if(!a||!HUMAN_SKILLS[skill]||a.work||employeeDefaults(a).maintenance230||employeeDefaults(a).training||employeeDefaults(a).skills[skill]>=5||state.cash<(workplaceState().trainingCenter?600:HUMAN_TRAINING_COST)||employeeDefaults(a).safetyRemaining>0)return false;
 const h=employeeDefaults(a),cost=workplaceState().trainingCenter?600:HUMAN_TRAINING_COST,seconds=(workplaceState().trainingCenter?HUMAN_TRAINING_SECONDS*.75:HUMAN_TRAINING_SECONDS)*(window.DocklineArchitecture?.trainingFactor()||1);h.training={skill,remaining:seconds,total:seconds};h.breakRemaining=0;
 workplaceSpend(cost,'warehouse.training',`Training for employee #${a.id}: ${skill}`);
 log('Employee training started',`Employee #${a.id} begins ${HUMAN_SKILLS[skill]} training for ${MONEY(HUMAN_TRAINING_COST)} over four game hours.`);save();renderWorkers();return true;}
function staffCounts(){const humans=state.agents.filter(isHuman);return {total:humans.length,on:humans.filter(a=>shiftActive(a)).length,busy:humans.filter(a=>a.work).length,resting:humans.filter(a=>employeeDefaults(a).breakRemaining>0).length,training:humans.filter(a=>employeeDefaults(a).training).length,averageFatigue:humans.length?Math.round(humans.reduce((n,a)=>n+employeeDefaults(a).fatigue,0)/humans.length):0,rate:staffExpenseRate()};}


/* Dockline v3.1.1: visual-only worker feedback derived from the native job engine.
   No synthetic jobs, inventory mutations, rewards or new save fields. */
const DL311_TEXT={
 en:{pickup:'Go to pickup',carry:'Move cargo',service:'Station work',completed:'Tasks completed',handling:'Carrying original carton',waiting:'Waiting for handoff',cameraOn:'Following camera',cameraOff:'Follow worker',cameraTip:'On a phone, the map opens when you follow a worker.',update:'Completed native task',none:'Follow a worker to highlight the original cargo route.'},
 de:{pickup:'Zur Abholung',carry:'Fracht bewegen',service:'Stationsarbeit',completed:'Aufträge erledigt',handling:'Originalkarton wird getragen',waiting:'Warten auf Übergabe',cameraOn:'Kamera folgt',cameraOff:'Mitarbeiter folgen',cameraTip:'Auf dem Handy öffnet Folgen die Karte.',update:'Auftrag abgeschlossen',none:'Mitarbeiter auswählen, um die echte Frachtroute zu sehen.'},
 pl:{pickup:'Idź po ładunek',carry:'Przenieś ładunek',service:'Praca na stanowisku',completed:'Zadania ukończone',handling:'Niesie oryginalny karton',waiting:'Czeka na przekazanie',cameraOn:'Kamera śledzi',cameraOff:'Śledź pracownika',cameraTip:'Na telefonie śledzenie otwiera mapę.',update:'Ukończone zadanie',none:'Śledź pracownika, aby zobaczyć oryginalną trasę ładunku.'},
 az:{pickup:'Yükə get',carry:'Yükü daşı',service:'Stansiyada iş',completed:'Tamamlanan işlər',handling:'Orijinal qutunu daşıyır',waiting:'Təhvil gözləyir',cameraOn:'Kamera izləyir',cameraOff:'İşçini izlə',cameraTip:'Telefonda izləmə anbar xəritəsini açır.',update:'Tapşırıq tamamlandı',none:'Orijinal yük marşrutunu görmək üçün işçini izlə.'},
 ru:{pickup:'К грузу',carry:'Перенос груза',service:'Работа на станции',completed:'Задач выполнено',handling:'Несёт исходную коробку',waiting:'Ожидает передачи',cameraOn:'Камера следит',cameraOff:'Следить за работником',cameraTip:'На телефоне слежение открывает карту.',update:'Задание завершено',none:'Выберите сотрудника для просмотра исходного маршрута груза.'}
};
function dl311T(){return DL311_TEXT[window.DocklineI18n?.getLanguage?.()]||DL311_TEXT.en;}
const dl311LastCompleted=new Map();
let dl311LatestEvent='';
function dl311Observe(snapshot){
 const t=dl311T();
 for(const w of snapshot.personnel){
  const key=snapshot.siteId+':'+w.id,previous=dl311LastCompleted.get(key);
  if(previous!=null&&w.completed>previous){
   dl311LatestEvent=t.update+' · #'+w.id+' · '+(w.completed-previous)+' · '+t.completed+': '+w.completed;
  }
  dl311LastCompleted.set(key,w.completed);
 }
 return dl311LatestEvent;
}
function dl311Stage(w){
 if(!w.jobId)return -1;
 return w.phase==='toStart'?0:w.phase==='toEnd'?1:['service','waitingPick'].includes(w.phase)?2:-1;
}
function dl311StageHtml(w){
 const t=dl311T(),stage=dl311Stage(w);
 if(stage<0)return '';
 const labels=[t.pickup,t.carry,t.service];
 return `<ol class="dl311-stage-list" aria-label="${safe(w.stage)}">${labels.map((label,i)=>`<li data-active="${i===stage}" data-done="${i<stage}"${i===stage?' aria-current="step"':''}>${safe(label)}</li>`).join('')}</ol>`;
}
function dl311IsFollowing(id){const c=window.DocklineCamera198?.state?.();return !!c?.following&&c?.target==='agent:'+id;}
function dl311FocusToggle(id){
 const c=window.DocklineCamera198;if(!c)return false;
 if(dl311IsFollowing(id)){c.follow(false);dl310Render(true);return true;}
 const ok=dl310Focus(id);
 if(ok&&window.innerWidth<=830&&document.body.classList.contains('dl310-show-workers'))dl310ReturnToMap();
 return ok;
}
function dl311UpdateFocused(root,snapshot){
 const t=dl311T(),k=root.querySelectorAll('.dl310-kpis strong');
 [snapshot.counts.total,snapshot.counts.working,snapshot.counts.queued,snapshot.counts.waiting].forEach((v,i)=>{if(k[i])k[i].textContent=String(v)});
 const notice=root.querySelector('.dl311-feed');if(notice)notice.textContent=dl311Observe(snapshot);
 const byId=new Map(snapshot.personnel.map(w=>[String(w.id),w]));
 for(const card of root.querySelectorAll('[data-dl311-worker]')){
  const w=byId.get(card.dataset.dl311Worker);if(!w)continue;
  const stage=card.querySelector('[data-dl311-stage]');if(stage)stage.textContent=w.stage;
  const steps=card.querySelector('[data-dl311-steps]');if(steps)steps.innerHTML=dl311StageHtml(w);
  const activity=card.querySelector('[data-dl311-completed]');if(activity)activity.textContent=t.completed+': '+w.completed;
  const job=card.querySelector('[data-dl311-job]');if(job)job.textContent=w.jobId===null?t.none:(t.service+' · '+dl310JobName(w.jobKind)+' #'+w.jobId);
  const b=card.querySelector('[data-dl311-carry]');if(b)b.textContent=(w.carrying&&w.boxId!=null)?'📦 '+t.handling+' #'+w.boxId:'';
 }
}
// v3.1.2: per-draw immutable lookup snapshot. Not saved; never drives tasks.
let dl312DrawCache=null;
function dl312PrepareDraw(){
 dl312DrawCache={jobs:new Map(state.jobs.map(j=>[j.id,j])),boxes:new Set(state.boxes.map(b=>b.id)),cameraTarget:window.DocklineCamera198?.state?.()?.target||''};
}
function dl312Visible(p,sc){
 const margin=Math.max(50,100*sc);
 return p[0]>=-margin&&p[0]<=camera.W+margin&&p[1]>=-margin&&p[1]<=camera.H+margin;
}
// v3.1.3: render-only crowd LOD. No worker/job fields are assigned here.
const dl313ReducedMotionQuery=window.matchMedia?.('(prefers-reduced-motion: reduce)');
const dl313AllowMotion=()=>!dl313ReducedMotionQuery?.matches;
function dl313CompactHuman(a,p,sc){
 // Preserve original worker role color and an existing carried-carton cue.
 const size=Math.max(.75,sc),x=p[0],y=p[1];
 const uniform=a.kind==='picker'?'#58cfad':a.kind==='packer'?'#edae62':'#69c8e8';
 ctx.fillStyle='#102c38';ctx.fillRect(x-3*size,y-5*size,6*size,8*size);
 ctx.fillStyle=uniform;ctx.fillRect(x-4*size,y-13*size,8*size,9*size);
 ctx.fillStyle='#f3d0a7';ctx.beginPath();ctx.arc(x,y-16*size,3.2*size,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#d6f1ca';ctx.fillRect(x-3*size,y-10*size,6*size,1.4*size);
 if(a.carrying){const j=dl312DrawCache?.jobs.get(a.work);
  if(j&&dl312DrawCache.boxes.has(j.boxId)){
   ctx.fillStyle='#edbd79';ctx.fillRect(x+4*size,y-10*size,5*size,5*size);
   ctx.strokeStyle='#f9dcad';ctx.lineWidth=.6*size;ctx.strokeRect(x+4*size,y-10*size,5*size,5*size);
  }
 }
}
// Expose read-only rendering metadata for reproducible performance checks.
window.DocklineVisual313={lod:(count,scale)=>count>=40&&scale<=1.55, reducedMotion:()=>!dl313AllowMotion(), version:'3.1.3'};
function dl311DrawWorkerCue(a,p,sc){
 if(!isHuman(a)||!a.work)return;
 const isSelected=(dl312DrawCache?.cameraTarget||'')==='agent:'+a.id;
 if(!isSelected&&camera.scale<1.8)return;
 const j=dl312DrawCache?.jobs.get(a.work)||state.jobs.find(j=>j.id===a.work);if(!j)return;
 const isCarry=!!a.carrying&&Number.isFinite(j.boxId)&&(dl312DrawCache?dl312DrawCache.boxes.has(j.boxId):state.boxes.some(b=>b.id===j.boxId));
 const color=a.phase==='waitingPick'?'#ffd18a':isCarry?'#b8f0a6':a.phase==='service'?'#a7e8fc':'#e4d2a0';
 const x=p[0],y=p[1]-33*sc,r=Math.max(3,3.8*sc);
 ctx.save();ctx.fillStyle='#0a2737e6';ctx.strokeStyle=color;ctx.lineWidth=Math.max(1,1.1*sc);
 ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();ctx.stroke();
 if(isSelected&&isCarry){const label='#'+j.boxId;ctx.font=`${Math.max(9,Math.min(13,10*sc))}px system-ui`;ctx.textAlign='center';ctx.textBaseline='bottom';ctx.fillStyle='#f0fbdd';ctx.fillText(label,x,y-r-3);}
 ctx.restore();
}
function dl311DrawRouteArrows(coords){
 if(coords.length<4)return;
 ctx.save();ctx.fillStyle='#f7e5a5';
 for(let i=3;i<coords.length;i+=5){
  const p=proj(coords[i-1][0]+.5,coords[i-1][1]+.5,2),q=proj(coords[i][0]+.5,coords[i][1]+.5,2);
  const angle=Math.atan2(q[1]-p[1],q[0]-p[0]);if(!Number.isFinite(angle))continue;
  const ux=Math.cos(angle),uy=Math.sin(angle),nx=-uy,ny=ux;
  ctx.beginPath();ctx.moveTo(q[0]+3.2*ux,q[1]+3.2*uy);
  ctx.lineTo(q[0]-2.8*ux-2.7*nx,q[1]-2.8*uy-2.7*ny);
  ctx.lineTo(q[0]-2.8*ux+2.7*nx,q[1]-2.8*uy+2.7*ny);
  ctx.closePath();ctx.fill();
 }
 ctx.restore();
}
window.DocklineLiving311={stage:dl311Stage,stageHtml:dl311StageHtml,follow:dl311FocusToggle,following:dl311IsFollowing,observe:dl311Observe,updateFocused:dl311UpdateFocused};

/* v3.1.0 — Living Warehouse & Worker Operations: read-only native task view.
   All assignments, routes, cartons and payments remain under the original engine.
   The only controls call the EXISTING camera and activity inspector. */
const DL310_TEXT={
 en:{title:'Living warehouse · live worker operations',intro:'Watch the actual people, cartons and job stages in this site. Following a worker changes the camera, not task ownership or payment.',all:'Everyone',working:'On a job',waiting:'Needs attention',available:'Available',staff:'People',busy:'Working',pending:'Queued tasks',held:'Waiting / held',focus:'Follow worker',carton:'Track carton',inspector:'Open task inspector',queue:'Native job queue & bottlenecks',noWorkers:'No warehouse employees here yet. Recruit handlers or station operators in the existing controls below.',noMatch:'No employees match this view.',noQueue:'No unassigned native jobs.',ready:'Ready for a new task',moving:'Travelling to pickup',carrying:'Carrying to next station',servicing:'Working at station',handoff:'Waiting for picking handoff',blocked:'Traffic blocked',traffic:'Traffic waiting',off:'Off shift',break:'On break',training:'Training',injured:'Unavailable',work:'In progress',station:'Station',steps:'route tiles remaining',step:'stage',job:'Job',box:'Carton',items:'items',noCargo:'No carton assigned',recovery:'These are current native jobs, not a second queue. Use the task inspector for original routing diagnostics.',site:'Warehouse',status:'Status',task:'Task',noTask:'No assigned job',back:'Back to warehouse map',delivery:'Delivery',order:'Order',unassigned:'Awaiting native assignment',shortcut:'👷 Living warehouse',more:'See existing employee shifts, training and focus controls below.'},
 de:{title:'Lebendiges Lager · Mitarbeitereinsätze',intro:'Echte Mitarbeiter, Kartons und Arbeitsphasen dieses Standorts beobachten. Folgen ändert nur die Kamera, nicht Auftrag oder Bezahlung.',all:'Alle',working:'Bei der Arbeit',waiting:'Benötigt Hilfe',available:'Verfügbar',staff:'Personal',busy:'Im Einsatz',pending:'Wartende Aufträge',held:'Wartefälle',focus:'Mitarbeiter folgen',carton:'Karton verfolgen',inspector:'Auftragsprüfung öffnen',queue:'Auftragswarteschlange und Engpässe',noWorkers:'Hier gibt es noch keine Mitarbeiter. Unten Personal einstellen.',noMatch:'Keine passenden Mitarbeiter.',noQueue:'Keine freien Aufträge.',ready:'Bereit für einen Auftrag',moving:'Zum Abholort unterwegs',carrying:'Transport zur nächsten Station',servicing:'Arbeit an der Station',handoff:'Wartet auf Übergabe',blocked:'Verkehr blockiert',traffic:'Wartet auf Verkehr',off:'Außer Dienst',break:'Pause',training:'Schulung',injured:'Nicht verfügbar',work:'In Arbeit',station:'Station',steps:'Routenfelder übrig',step:'Abschnitt',job:'Auftrag',box:'Karton',items:'Artikel',noCargo:'Kein Karton zugewiesen',recovery:'Dies sind vorhandene Aufträge, keine zweite Warteschlange. Die Auftragsprüfung zeigt die Ursachen.',site:'Lager',status:'Status',task:'Auftrag',noTask:'Kein Auftrag',back:'Zurück zur Lagerkarte',delivery:'Lieferung',order:'Bestellung',unassigned:'Wartet auf Zuordnung',shortcut:'👷 Lebendiges Lager',more:'Schichten, Schulung und Arbeitsfokus unten verwalten.'},
 pl:{title:'Żywy magazyn · praca zespołu',intro:'Obserwuj rzeczywistych pracowników, kartony i etapy zadań. Śledzenie zmienia tylko kamerę, bez wpływu na zlecenia i płatności.',all:'Wszyscy',working:'Pracują',waiting:'Potrzebują pomocy',available:'Dostępni',staff:'Pracownicy',busy:'W pracy',pending:'Zadania w kolejce',held:'Oczekujący',focus:'Śledź pracownika',carton:'Śledź karton',inspector:'Otwórz kontrolę zadań',queue:'Kolejka zadań i utrudnienia',noWorkers:'Brak personelu w tym magazynie. Zatrudnij pracowników poniżej.',noMatch:'Brak pasujących pracowników.',noQueue:'Brak nieprzydzielonych zadań.',ready:'Gotowy na zadanie',moving:'Idzie po ładunek',carrying:'Niesie do następnego stanowiska',servicing:'Pracuje przy stanowisku',handoff:'Czeka na przekazanie',blocked:'Ruch zablokowany',traffic:'Czeka na przejazd',off:'Poza zmianą',break:'Przerwa',training:'Szkolenie',injured:'Niedostępny',work:'W toku',station:'Stanowisko',steps:'pozostałe pola trasy',step:'etap',job:'Zadanie',box:'Karton',items:'sztuk',noCargo:'Bez przypisanego kartonu',recovery:'To oryginalne zadania, a nie druga kolejka. Przyczyny zobaczysz w kontroli zadań.',site:'Magazyn',status:'Status',task:'Zadanie',noTask:'Bez zadania',back:'Wróć do mapy magazynu',delivery:'Dostawa',order:'Zamówienie',unassigned:'Czeka na przydział',shortcut:'👷 Żywy magazyn',more:'Zmiany, szkolenia i priorytety personelu poniżej.'},
 az:{title:'Canlı anbar · işçi fəaliyyəti',intro:'Bu anbardakı real işçiləri, qutuları və tapşırıq mərhələlərini izləyin. İşçini izləmək yalnız kameranı dəyişir, ödənişi və işi deyil.',all:'Hamısı',working:'İşdə',waiting:'Kömək lazımdır',available:'Hazır',staff:'İşçilər',busy:'İşləyir',pending:'Növbədə işlər',held:'Gözləyənlər',focus:'İşçini izlə',carton:'Qutunu izlə',inspector:'Tapşırıq yoxlaması',queue:'İş növbəsi və maneələr',noWorkers:'Bu anbarda işçi yoxdur. Aşağıdakı mövcud idarəetmədən işçi götürün.',noMatch:'Uyğun işçi yoxdur.',noQueue:'Təyin olunmamış iş yoxdur.',ready:'Yeni işə hazır',moving:'Yükü götürməyə gedir',carrying:'Növbəti stansiyaya daşıyır',servicing:'Stansiyada işləyir',handoff:'Təhvili gözləyir',blocked:'Hərəkət bağlanıb',traffic:'Hərəkəti gözləyir',off:'Növbədən kənar',break:'Fasilə',training:'Təlim',injured:'Müvəqqəti işləmir',work:'İş gedir',station:'Stansiya',steps:'marşrut xanası qalıb',step:'mərhələ',job:'İş',box:'Qutu',items:'ədəd',noCargo:'Qutu təyin edilməyib',recovery:'Bunlar mövcud real tapşırıqlardır, yeni növbə deyil. Səbəbi tapşırıq yoxlamasında görün.',site:'Anbar',status:'Vəziyyət',task:'Tapşırıq',noTask:'İş təyin edilməyib',back:'Anbar xəritəsinə qayıt',delivery:'Çatdırılma',order:'Sifariş',unassigned:'Təyinat gözləyir',shortcut:'👷 Canlı anbar',more:'İşçi növbəsi, təlim və iş istiqamətini aşağıdan idarə edin.'},
 ru:{title:'Живой склад · работа персонала',intro:'Наблюдайте за реальными работниками, коробками и этапами заданий. Слежение меняет только камеру, без изменения заданий и платежей.',all:'Все',working:'На задании',waiting:'Нужна помощь',available:'Доступны',staff:'Сотрудники',busy:'Работают',pending:'Задания в очереди',held:'Ожидания',focus:'Следить за работником',carton:'Следить за коробкой',inspector:'Открыть список задач',queue:'Очередь заданий и проблемы',noWorkers:'Здесь пока нет персонала. Наймите сотрудников ниже.',noMatch:'Подходящих сотрудников нет.',noQueue:'Нет нераспределённых заданий.',ready:'Готов к новому заданию',moving:'Идёт за грузом',carrying:'Несёт на следующую станцию',servicing:'Работает на станции',handoff:'Ожидает передачу',blocked:'Движение заблокировано',traffic:'Ожидает проезд',off:'Вне смены',break:'Перерыв',training:'Обучение',injured:'Недоступен',work:'В процессе',station:'Станция',steps:'шагов маршрута осталось',step:'этап',job:'Задание',box:'Коробка',items:'ед.',noCargo:'Коробка не назначена',recovery:'Это исходные задания, не новая очередь. Причины доступны в инспекторе задач.',site:'Склад',status:'Статус',task:'Задание',noTask:'Нет задания',back:'Вернуться на карту склада',delivery:'Доставка',order:'Заказ',unassigned:'Ожидает назначения',shortcut:'👷 Живой склад',more:'Управляйте сменами, обучением и приоритетами ниже.'}
};
let dl310Filter='all';
function dl310T(){return DL310_TEXT[window.DocklineI18n?.getLanguage?.()]||DL310_TEXT.en;}
const DL310_JOB_NAMES={dockUnload:'Unload truck',dockLoad:'Load truck',receive:'Receive and weigh',putaway:'Store carton',retrieve:'Pick order',return:'Return carton',auditCarry:'Move inspection',auditProcess:'Inspect carton',crossOut:'Cross-site dispatch',crossPackage:'Cross-site packing',supplierPallet:'Supplier pallet',liftTest:'Lift inspection',liftPark:'Park lift',agvPark:'Park AGV'};
const DL310_ROLE={en:{worker:'Handler',picker:'Picker',packer:'Packer'},de:{worker:'Lagerhelfer',picker:'Kommissionierer',packer:'Packer'},pl:{worker:'Magazynier',picker:'Kompletujący',packer:'Pakujący'},az:{worker:'Anbar işçisi',picker:'Toplayıcı',packer:'Qablaşdırıcı'},ru:{worker:'Грузчик',picker:'Комплектовщик',packer:'Упаковщик'}};
const DL310_JOB_I18N={
 de:{dockUnload:'Lkw entladen',dockLoad:'Lkw beladen',receive:'Annehmen & wiegen',putaway:'Karton einlagern',retrieve:'Auftrag kommissionieren',return:'Karton zurücklagern',auditCarry:'Zur Prüfung bringen',auditProcess:'Karton prüfen',crossOut:'Standortversand',crossPackage:'Standortverpackung',supplierPallet:'Lieferpalette',liftTest:'Hubwagenprüfung',liftPark:'Lift parken',agvPark:'AGV parken'},
 pl:{dockUnload:'Rozładunek',dockLoad:'Załadunek',receive:'Przyjęcie i ważenie',putaway:'Odłożenie kartonu',retrieve:'Kompletacja',return:'Zwrot kartonu',auditCarry:'Transport do kontroli',auditProcess:'Kontrola jakości',crossOut:'Wysyłka między magazynami',crossPackage:'Pakowanie między magazynami',supplierPallet:'Paleta dostawcy',liftTest:'Kontrola podnośnika',liftPark:'Parkowanie podnośnika',agvPark:'Parkowanie AGV'},
 az:{dockUnload:'Yük maşınını boşalt',dockLoad:'Yük maşınını yüklə',receive:'Qəbul və çəki',putaway:'Qutunu rəfə qoy',retrieve:'Sifarişi topla',return:'Qutunu geri qaytar',auditCarry:'Yoxlamaya apar',auditProcess:'Qutunu yoxla',crossOut:'Anbarlararası göndəriş',crossPackage:'Anbarlararası qablaşdırma',supplierPallet:'Təchizatçı paleti',liftTest:'Lift yoxlaması',liftPark:'Lifti saxla',agvPark:'AGV-ni saxla'},
 ru:{dockUnload:'Разгрузить грузовик',dockLoad:'Загрузить грузовик',receive:'Приёмка и весы',putaway:'Разместить коробку',retrieve:'Собрать заказ',return:'Вернуть коробку',auditCarry:'Отвезти на проверку',auditProcess:'Проверить коробку',crossOut:'Межскладская отправка',crossPackage:'Межскладская упаковка',supplierPallet:'Палета поставщика',liftTest:'Проверка подъёмника',liftPark:'Припарковать подъёмник',agvPark:'Припарковать AGV'}
};
function dl310JobName(k){return DL310_JOB_I18N[window.DocklineI18n?.getLanguage?.()]?.[k]||DL310_JOB_NAMES[k]||k;}
function dl310RoleName(k){const l=window.DocklineI18n?.getLanguage?.()||'en';return DL310_ROLE[l]?.[k]||k;}
function dl310Shortcut(){const b=document.getElementById('dl310OpenWorkforce');if(b)b.textContent=dl310T().shortcut;}
function dl310OpenWorkers(){const tab=document.querySelector('.tabs [data-tab="workers"]');if(!tab)return false;tab.click();document.body.classList.add('dl310-show-workers');requestAnimationFrame(()=>{const root=document.getElementById('dl310Floor');root?.scrollIntoView?.({block:'start'});root?.focus?.({preventScroll:true});});return true;}
function dl310ReturnToMap(){document.body.classList.remove('dl310-show-workers');document.querySelector('.tabs [data-tab="receive"]')?.click();document.querySelector('.mapcol')?.scrollIntoView?.({block:'start'});const b=document.getElementById('dl310OpenWorkforce');if(b&&b.getClientRects().length)b.focus({preventScroll:true});return true;}
document.addEventListener('click',e=>{if(e.target.closest?.('#dl310OpenWorkforce'))dl310OpenWorkers();else if(e.target.closest?.('[data-dl310-back]'))dl310ReturnToMap();else if(e.target.closest?.('.tabs [data-tab]:not([data-tab=workers])'))document.body.classList.remove('dl310-show-workers');});
document.addEventListener('DOMContentLoaded',()=>requestAnimationFrame(dl310Shortcut));
// Existing Back-to-map action is keyboard accessible on mobile, including Escape.
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||!document.body.classList.contains('dl310-show-workers'))return;
 if([...document.querySelectorAll('dialog[open], [role="dialog"][aria-modal="true"]')].some(node=>node.getClientRects().length>0))return;
 if(e.target?.matches?.('input,textarea,select,[contenteditable="true"]'))return;
 e.preventDefault();dl310ReturnToMap();
});
/* Dockline v3.1.9 — read-only diagnosis of existing worker and task ownership.
   Never create, complete, reroute, release or pay a job from this view. */
const DL315_LANG={
 en:{heading:'Why is work waiting?',inspect:'Use the existing task inspector to investigate; a status label does not force recovery.',workerOk:'Ready for the next native assignment',workerOff:'Worker unavailable or off shift',moving:'Worker travelling on the assigned route',carrying:'Original carton in transit to the next stage',service:'Working at the assigned station',blocked:'Route blocked; the original job waits for a safe path',traffic:'Another vehicle or worker is delaying movement',handoff:'Picking carrier is waiting for the next native handoff',missingJob:'Current worker reservation is awaiting native reconciliation',missingBox:'Original carton is unavailable; native recovery may clear the orphaned task',manual:'Manual operation holds the original assignment',dock:'Truck or loading cargo is not ready at the dock',stationBusy:'Station occupied by another assigned task',noOperator:'No matching station operator is currently available',noRoute:'No accessible station or route for this job stage',allBusy:'Eligible workers or robots are busy, away or off shift',queued:'Awaiting the next native dispatch cycle',carrier:'A picking carrier is reserved for the handoff',blockedCount:'Blocked routes',stationCount:'Busy stations',handoffCount:'Handoffs waiting',showing:'Showing',of:'of',jobs:'queued jobs',why:'Reason',next:'Next step',nextBlocked:'Check connected floor tiles; the original job resumes when a safe route exists.',nextTraffic:'Check corridor clearance; wait for the native traffic scheduler.',nextStation:'Inspect the occupied station and its original active job.',nextOperator:'Check the station assignment and employee shifts in Workforce.',nextDock:'Check truck parking, loading readiness and available cargo.',nextHandoff:'Check the picker and its station; do not release a reserved carrier.',nextWait:'Check available workers, shifts and assignments, or allow dispatch to run.',nextMissing:'Open the native task inspector to examine the original job and carton.',nextWork:'No intervention needed while this stage is progressing.'},
 de:{heading:'Warum wartet die Arbeit?',inspect:'Im vorhandenen Aufgabeninspektor prüfen; ein Status löst keine Reparatur aus.',workerOk:'Bereit für den nächsten regulären Auftrag',workerOff:'Mitarbeiter nicht verfügbar oder außer Dienst',moving:'Mitarbeiter folgt dem zugewiesenen Weg',carrying:'Originalkarton unterwegs zur nächsten Station',service:'Arbeit an der zugewiesenen Station',blocked:'Weg blockiert; der ursprüngliche Auftrag wartet auf sichere Route',traffic:'Verkehr verzögert den Mitarbeiter',handoff:'Kommissionierträger wartet auf die Übergabe',missingJob:'Mitarbeiterreservierung wartet auf reguläre Bereinigung',missingBox:'Originalkarton fehlt; reguläre Bereinigung prüft den Auftrag',manual:'Manueller Betrieb hält die ursprüngliche Reservierung',dock:'Lkw oder Ladung am Tor noch nicht bereit',stationBusy:'Station durch anderen Auftrag belegt',noOperator:'Kein passender Stationsmitarbeiter verfügbar',noRoute:'Keine erreichbare Station oder Route für diesen Schritt',allBusy:'Passende Mitarbeiter oder Roboter sind beschäftigt oder abwesend',queued:'Wartet auf nächsten regulären Zuweisungslauf',carrier:'Kommissionierträger für Übergabe reserviert',blockedCount:'Blockierte Wege',stationCount:'Belegte Stationen',handoffCount:'Wartende Übergaben',showing:'Zeige',of:'von',jobs:'Aufträgen',why:'Grund',next:'Nächster Schritt',nextBlocked:'Bodenverbindung prüfen; bei sicherem Weg geht die Arbeit weiter.',nextTraffic:'Korridor prüfen und Verkehrsplanung abwarten.',nextStation:'Belegte Station und zugehörigen Auftrag prüfen.',nextOperator:'Stationszuweisung und Mitarbeiterschichten prüfen.',nextDock:'Parken, Ladebereitschaft und Kartons prüfen.',nextHandoff:'Kommissionierer und Station prüfen; reservierten Träger nicht freigeben.',nextWait:'Verfügbare Mitarbeiter, Schichten und Zuweisung prüfen.',nextMissing:'Originalauftrag und Karton im Aufgabeninspektor prüfen.',nextWork:'Kein Eingriff nötig, solange der Arbeitsschritt läuft.'},
 pl:{heading:'Dlaczego praca czeka?',inspect:'Sprawdź w istniejącym inspektorze zadań; sam opis nie uruchamia naprawy.',workerOk:'Gotowy do następnego zadania',workerOff:'Pracownik niedostępny lub poza zmianą',moving:'Pracownik porusza się wyznaczoną trasą',carrying:'Oryginalny karton w drodze do kolejnego etapu',service:'Praca na przypisanym stanowisku',blocked:'Trasa zablokowana; zadanie czeka na bezpieczne przejście',traffic:'Ruch opóźnia pracownika',handoff:'Pracownik czeka na przekazanie z kompletacji',missingJob:'Rezerwacja pracownika czeka na uzgodnienie',missingBox:'Brakuje oryginalnego kartonu; system sprawdzi zadanie',manual:'Praca ręczna utrzymuje pierwotną rezerwację',dock:'Ciężarówka lub towar nie jest gotowy przy doku',stationBusy:'Stanowisko zajęte przez inne zadanie',noOperator:'Brak dostępnego operatora stanowiska',noRoute:'Brak dostępnej stacji lub trasy dla etapu',allBusy:'Pracownicy lub roboty są zajęci albo poza zmianą',queued:'Czeka na kolejne automatyczne przydzielenie',carrier:'Pracownik kompletacji zarezerwowany do przekazania',blockedCount:'Zablokowane trasy',stationCount:'Zajęte stanowiska',handoffCount:'Oczekujące przekazania',showing:'Pokazano',of:'z',jobs:'zadań',why:'Powód',next:'Co dalej',nextBlocked:'Sprawdź przejście; zadanie wznowi się po otwarciu trasy.',nextTraffic:'Sprawdź korytarz i poczekaj na sterowanie ruchem.',nextStation:'Sprawdź stanowisko i aktywne zadanie.',nextOperator:'Sprawdź przydziały stanowisk i zmiany.',nextDock:'Sprawdź parkowanie, załadunek i kartony.',nextHandoff:'Sprawdź kompletację; nie zwalniaj zarezerwowanego pracownika.',nextWait:'Sprawdź dostępnych pracowników, zmiany i przydziały.',nextMissing:'Sprawdź pierwotne zadanie i karton w inspektorze.',nextWork:'Nie trzeba interweniować w trakcie pracy.'},
 az:{heading:'İş niyə gözləyir?',inspect:'Mövcud tapşırıq yoxlamasında baxın; statusun özü işi bərpa etmir.',workerOk:'Növbəti iş üçün hazırdır',workerOff:'İşçi növbədə deyil və ya əlçatan deyil',moving:'İşçi təyin olunmuş marşrutla gedir',carrying:'Orijinal qutu növbəti mərhələyə daşınır',service:'Təyin olunmuş stansiyada işləyir',blocked:'Yol bağlıdır; orijinal iş təhlükəsiz marşrut gözləyir',traffic:'Hərəkət sıxlığı işçini gecikdirir',handoff:'Toplama işçisi yükün təhvilini gözləyir',missingJob:'İşçi təyinatı sistem yoxlamasını gözləyir',missingBox:'Orijinal qutu mövcud deyil; sistem işi yoxlayacaq',manual:'Əl ilə iş orijinal təyinatı saxlayır',dock:'Maşın və ya yük dokda hazır deyil',stationBusy:'Stansiya başqa işlə məşğuldur',noOperator:'Uyğun stansiya operatoru mövcud deyil',noRoute:'Bu mərhələ üçün açıq stansiya və ya yol yoxdur',allBusy:'Uyğun işçilər və robotlar məşğuldur və ya növbədə deyil',queued:'Növbəti avtomatik iş bölgüsünü gözləyir',carrier:'Toplama işçisi təhvil üçün ayrılıb',blockedCount:'Bağlı marşrutlar',stationCount:'Məşğul stansiyalar',handoffCount:'Gözləyən təhvillər',showing:'Göstərilir',of:'/',jobs:'növbədəki iş',why:'Səbəb',next:'Növbəti addım',nextBlocked:'Yolu yoxlayın; təhlükəsiz yol açıldıqda iş davam edəcək.',nextTraffic:'Dəhlizi yoxlayın və hərəkət bölgüsünü gözləyin.',nextStation:'Məşğul stansiyanı və aktiv işi yoxlayın.',nextOperator:'Stansiya təyinatını və növbələri yoxlayın.',nextDock:'Maşının dayanmasını, yükü və dokun hazırlığını yoxlayın.',nextHandoff:'Toplayıcını yoxlayın; ayrılmış işçini sərbəst buraxmayın.',nextWait:'Mövcud işçiləri, növbələri və təyinatları yoxlayın.',nextMissing:'Orijinal işi və qutunu tapşırıq yoxlamasında araşdırın.',nextWork:'Mərhələ davam edirsə müdaxilə lazım deyil.'},
 ru:{heading:'Почему работа ожидает?',inspect:'Проверьте исходный инспектор задач; метка статуса не запускает восстановление.',workerOk:'Готов к следующему заданию',workerOff:'Работник недоступен или вне смены',moving:'Работник идёт по назначенному маршруту',carrying:'Исходная коробка движется к следующему этапу',service:'Работает на назначенной станции',blocked:'Маршрут перекрыт; исходная задача ждёт безопасного пути',traffic:'Движение задерживает работника',handoff:'Работник комплектации ждёт передачу',missingJob:'Назначение работника ожидает штатной сверки',missingBox:'Исходная коробка недоступна; система проверит задачу',manual:'Ручное управление удерживает исходное назначение',dock:'Машина или груз ещё не готовы у дока',stationBusy:'Станция занята другим заданием',noOperator:'Нет доступного оператора станции',noRoute:'Нет доступной станции или маршрута для этапа',allBusy:'Подходящие работники или роботы заняты либо вне смены',queued:'Ожидает следующего штатного назначения',carrier:'Работник комплектации закреплён для передачи',blockedCount:'Заблокированные пути',stationCount:'Занятые станции',handoffCount:'Ожидание передачи',showing:'Показано',of:'из',jobs:'задач',why:'Причина',next:'Следующий шаг',nextBlocked:'Проверьте проход; работа продолжится при безопасном пути.',nextTraffic:'Проверьте коридор и дождитесь управления движением.',nextStation:'Проверьте занятую станцию и текущую задачу.',nextOperator:'Проверьте назначение станции и смены.',nextDock:'Проверьте парковку, готовность груза и дока.',nextHandoff:'Проверьте комплектовщика; не освобождайте закреплённого работника.',nextWait:'Проверьте сотрудников, смены и назначения.',nextMissing:'Проверьте исходную задачу и коробку в инспекторе.',nextWork:'Вмешательство не требуется, пока этап выполняется.'}
};
function dl315T(){return DL315_LANG[window.DocklineI18n?.getLanguage?.()]||DL315_LANG.en;}
function dl315Explain(code){const t=dl315T();const hint={blocked:'nextBlocked',traffic:'nextTraffic',stationBusy:'nextStation',noOperator:'nextOperator',dock:'nextDock',handoff:'nextHandoff',carrier:'nextHandoff',allBusy:'nextWait',queued:'nextWait',workerOff:'nextWait',noRoute:'nextBlocked',missingBox:'nextMissing',missingJob:'nextMissing'}[code]||'nextWork';return {code,text:t[code]||t.queued,action:t[hint]};}
function dl315Worker(a,j,b){
 if(a.phase==='routeBlocked'||a.blockedPhase||a.routeBlocked)return dl315Explain('blocked');
 if(a.trafficWait>=6||a.trafficYield)return dl315Explain('traffic');
 if(a.phase==='waitingPick')return dl315Explain('handoff');
 if(a.work!=null&&(!j||(j.agentId!==a.id&&j.waitingCarrierId!==a.id)))return dl315Explain('missingJob');
 if(j?.boxId!=null&&!b)return dl315Explain('missingBox');
 if(a.phase==='manualPacking257'||a.manual250||a.manual241)return dl315Explain('manual');
 if(a.phase==='service')return dl315Explain('service');
 if(a.phase==='toEnd'||a.carrying)return dl315Explain('carrying');
 if(a.phase==='toStart')return dl315Explain('moving');
 if(!staffAvailable(a))return dl315Explain('workerOff');
 return dl315Explain('workerOk');
}
function dl315Job(j,agents,boxes){
 if(j.waitingCarrierId!=null)return dl315Explain('carrier');
 if(j.phase==='manual250'||j.phase==='manualPacking257')return dl315Explain('manual');
 if(j.boxId!=null&&!boxes.has(j.boxId))return dl315Explain('missingBox');
 if(j.kind==='dockUnload'||j.kind==='dockLoad'){
  const v=state.vehicles.find(v=>j.kind==='dockUnload'?v.kind==='inbound'&&v.deliveryId===j.deliveryId:v.kind==='outbound'&&v.orderId===j.orderId);
  if(!v||v.phase!=='parked')return dl315Explain('dock');
 }
 // A bounded snapshot of the first six native queued jobs. No scheduling calls.
 let leg=null;
 try{const stages=jobLegs(j);leg=stages?.[j.step]||null;}catch(_){}
 if(!leg)return dl315Explain('noRoute');
 if(leg.stationKey){
  const busy=state.jobs.some(other=>other!==j&&other.agentId!=null&&other.activeStation===leg.stationKey&&other.activeStage===leg.stage);
  if(busy)return dl315Explain('stationBusy');
  const qualified=agents.some(a=>leg.roles?.includes(a.kind)&&a.stationKey===leg.stationKey);
  if(!qualified)return dl315Explain('noOperator');
 }
 if(!agents.some(a=>leg.roles?.includes(a.kind)&&!a.work&&!a.trafficYield&&staffAvailable(a)))return dl315Explain('allBusy');
 // The native task inspector owns full route analysis; never probe/mutate dispatch from UI.
 return dl315Explain('queued');
}
function dl315StatusHtml(d){const t=dl315T();return '<span class="dl315-why">'+safe(t.why)+': '+safe(d.text)+'</span><small>'+safe(t.next)+': '+safe(d.action)+'</small>';}
function dl315Summary(snap){const t=dl315T(),all=[...snap.personnel,...snap.queue].map(w=>w.diagnostic?.code);return [[t.blockedCount,all.filter(c=>c==='blocked'||c==='noRoute').length],[t.stationCount,all.filter(c=>c==='stationBusy').length],[t.handoffCount,all.filter(c=>c==='handoff'||c==='carrier').length]];}
function dl315SummaryHtml(snap){return '<div class="dl315-summary" aria-label="'+safe(dl315T().heading)+'">'+dl315Summary(snap).map(([label,n])=>'<span>'+safe(label)+': <b>'+n+'</b></span>').join('')+'</div>';}

window.DocklineDiagnostics315={worker:dl315Worker,job:dl315Job,explain:dl315Explain,summary:dl315Summary};

/* v3.1.9: Native station claims and accessible explanations.
   Observation only: do not mutate state, release jobs, dispatch, or pay. */
const DL316_TEXT={
 en:{stations:'Native station activity',stationHelp:'Only stations claimed by original active jobs are shown. An empty list does not prove all stations are reachable.',none:'No active station claims in this snapshot',station:'Station',claims:'active job claims',job:'Job',stage:'Stage',queueCoverage:'Waiting-job explanations sample the first {shown} of {total} queued jobs; worker diagnoses cover the visible roster.',route:'Route',tiles:'tiles remaining',notMoving:'No movement route recorded',progress:'Service progress',workerNav:'Use Up/Down to move between worker camera buttons',filtered:'Workers shown',of:'of',details:'Live details',active:'active jobs',noStage:'stage not recorded',step:'Task step',queued:'queued',noClaims:'No occupied station recorded',camera:'Camera',routeBlocked:'Route blocked; no safe path confirmed',focusHint:'Filters and worker buttons support keyboard access'},
 de:{stations:'Aktivität an Stationen',stationHelp:'Angezeigt werden nur Stationen mit aktiven Originalaufträgen. Eine leere Liste beweist keine Erreichbarkeit.',none:'Derzeit keine belegten Stationen erfasst',station:'Station',claims:'aktive Aufträge',job:'Auftrag',stage:'Phase',queueCoverage:'Erklärungen zeigen die ersten {shown} von {total} wartenden Aufträgen; die Mitarbeitersicht zeigt die gefilterte Liste.',route:'Route',tiles:'verbleibende Felder',notMoving:'Keine Bewegungsroute erfasst',progress:'Arbeitsfortschritt',workerNav:'Mit Auf/Ab zwischen Kamera-Schaltflächen der Mitarbeiter wechseln',filtered:'Angezeigte Mitarbeiter',of:'von',details:'Aktueller Stand',active:'aktive Aufträge',noStage:'Phase nicht erfasst',step:'Arbeitsschritt',queued:'in Warteschlange',noClaims:'Keine belegte Station erfasst',camera:'Kamera',routeBlocked:'Route blockiert; kein sicherer Weg bestätigt',focusHint:'Filter und Mitarbeiter-Schaltflächen sind per Tastatur bedienbar'},
 pl:{stations:'Praca na stanowiskach',stationHelp:'Pokazano tylko stanowiska zajęte przez oryginalne aktywne zadania. Pusta lista nie oznacza dostępnych tras.',none:'Brak zajętych stanowisk w tym stanie',station:'Stanowisko',claims:'aktywnych zadań',job:'Zadanie',stage:'Etap',queueCoverage:'Powody pokazują pierwsze {shown} z {total} zadań w kolejce; opis pracowników dotyczy widocznej listy.',route:'Trasa',tiles:'pozostałych pól',notMoving:'Brak zapisanej trasy',progress:'Postęp pracy',workerNav:'Strzałki góra/dół przenoszą między kamerami pracowników',filtered:'Widoczni pracownicy',of:'z',details:'Bieżący stan',active:'aktywnych zadań',noStage:'etap nieznany',step:'Krok zadania',queued:'w kolejce',noClaims:'Nie zapisano zajętych stanowisk',camera:'Kamera',routeBlocked:'Trasa zablokowana; brak potwierdzonej drogi',focusHint:'Filtry i przyciski pracowników działają z klawiaturą'},
 az:{stations:'Stansiyalarda mövcud iş',stationHelp:'Yalnız orijinal aktiv işlərin tutduğu stansiyalar göstərilir. Boş siyahı bütün yolların açıq olduğunu göstərmir.',none:'Bu vəziyyətdə tutulan stansiya yoxdur',station:'Stansiya',claims:'aktiv iş',job:'İş',stage:'Mərhələ',queueCoverage:'İş səbəbləri növbədəki {total} işdən ilk {shown} üçün göstərilir; işçi səbəbləri görünən siyahıya aiddir.',route:'Marşrut',tiles:'qalan xana',notMoving:'Hərəkət marşrutu qeydə alınmayıb',progress:'İşin gedişi',workerNav:'İşçi kamerası düymələri arasında Yuxarı/Aşağı oxları ilə keçin',filtered:'Göstərilən işçilər',of:'/',details:'Cari vəziyyət',active:'aktiv iş',noStage:'mərhələ qeydə alınmayıb',step:'İş mərhələsi',queued:'növbədə',noClaims:'Tutulmuş stansiya qeydə alınmayıb',camera:'Kamera',routeBlocked:'Marşrut bağlıdır; təhlükəsiz yol təsdiqlənməyib',focusHint:'Filtrlər və işçi düymələri klaviatura ilə işləyir'},
 ru:{stations:'Работа на станциях',stationHelp:'Показаны лишь станции с исходными активными заданиями. Пустой список не подтверждает доступность маршрутов.',none:'В текущем состоянии занятых станций не зафиксировано',station:'Станция',claims:'активных заданий',job:'Задание',stage:'Этап',queueCoverage:'Причины показаны для первых {shown} из {total} ожидающих заданий; список сотрудников может быть отфильтрован.',route:'Маршрут',tiles:'клеток осталось',notMoving:'Маршрут движения не записан',progress:'Выполнение этапа',workerNav:'Стрелки вверх/вниз переключают кнопки камеры сотрудников',filtered:'Показано сотрудников',of:'из',details:'Текущий статус',active:'активных заданий',noStage:'этап не записан',step:'Шаг задания',queued:'в очереди',noClaims:'Занятые станции не записаны',camera:'Камера',routeBlocked:'Маршрут перекрыт; безопасный путь не подтверждён',focusHint:'Фильтры и кнопки доступны с клавиатуры'}
};
function dl316T(){return DL316_TEXT[window.DocklineI18n?.getLanguage?.()]||DL316_TEXT.en;}
function dl316Coverage(snap){return dl316T().queueCoverage.replace('{shown}',String(snap.queue.length)).replace('{total}',String(snap.counts.queued));}
function dl316NativeStationClaims(){
 const entries=new Map();
 for(const j of state.jobs){
  if(j.agentId==null||j.activeStation==null)continue;
  const key=String(j.activeStation); // Only native activeStation, never inferred geometry.
  if(!entries.has(key))entries.set(key,{key,ids:[],stages:[]});
  const row=entries.get(key);row.ids.push(j.id);
  if(j.activeStage!=null)row.stages.push(String(j.activeStage));
 }
 return [...entries.values()].sort((a,b)=>b.ids.length-a.ids.length||a.key.localeCompare(b.key));
}
function dl316StationRows(snap){const t=dl316T(),all=snap.stations||[];
 if(!all.length)return '<p class="dl316-empty">'+safe(t.none)+'</p>';
 return '<ul class="dl316-station-list">'+all.slice(0,8).map(r=>'<li><b>'+safe(t.station)+' '+safe(r.key)+'</b> · '+r.ids.length+' '+safe(t.claims)+'<small>'+safe(t.job)+' #'+r.ids.slice(0,6).join(', #')+(r.ids.length>6?'…':'')+(r.stages.length?' · '+safe(t.stage)+': '+safe(r.stages.slice(0,3).join(', ')):'')+'</small></li>').join('')+'</ul>';
}
function dl316WorkerDetail(w){const t=dl316T(),route=w.diagnostic?.code==='blocked'?t.routeBlocked:(w.routeSteps>0?t.route+': '+w.routeSteps+' '+t.tiles:t.notMoving);
 const stage=w.jobStep!==null?t.step+' '+(w.jobStep+1):t.noStage;
 const progress=w.progress!==null?' · '+t.progress+': '+w.progress+'%':'';
 return '<span>'+safe(route)+'</span><small>'+safe(stage+progress)+'</small>';
}
function dl316MountEvents(root){
 if(root.dataset.dl316Bound)return;
 root.dataset.dl316Bound='true';
 root.addEventListener('keydown',e=>{
  if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key)||!e.target.closest?.('[data-dl310-focus]'))return;
  const buttons=[...root.querySelectorAll('.dl310-roster [data-dl310-focus]')];
  const at=buttons.indexOf(e.target);if(at<0)return;
  const index=e.key==='Home'?0:e.key==='End'?buttons.length-1:Math.max(0,Math.min(buttons.length-1,at+(e.key==='ArrowDown'?1:-1)));
  if(index!==at){e.preventDefault();buttons[index].focus({preventScroll:true});buttons[index].scrollIntoView?.({block:'nearest'});}
 });
}
window.DocklineDiagnostics316={stations:dl316NativeStationClaims,coverage:dl316Coverage,workerDetail:dl316WorkerDetail};

function dl310Snapshot(){
 const t=dl310T(),jobs=new Map(state.jobs.map(j=>[j.id,j])),boxes=new Map(state.boxes.map(b=>[b.id,b]));
 const personnel=state.agents.filter(isHuman).map(a=>{
  const j=jobs.get(a.work)||null,b=j?.boxId?boxes.get(j.boxId):null,h=employeeDefaults(a);
  const held=a.trafficWait>=6||!!a.trafficYield;
  const waiting=held||a.phase==='waitingPick';
  const working=!!j;
  const status=waiting?'waiting':working?'working':staffAvailable(a)?'available':'off';
  let stage=held?t.blocked:a.trafficWait>0?t.traffic:a.phase==='waitingPick'?t.handoff:a.phase==='toStart'?t.moving:a.phase==='toEnd'?t.carrying:a.phase==='service'?t.servicing:staffStatus(a)==='Training'?t.training:staffStatus(a)==='On break'?t.break:!shiftActive(a)?t.off:t.ready;
  const diagnostic=dl315Worker(a,j,b);
  const serviceProgress=j&&a.phase==='service'&&a.service>0&&Number.isFinite(a.wait)?Math.min(100,Math.max(0,Math.round((1-a.wait/a.service)*100))):null;
  return {id:a.id,role:a.kind,status,stage,diagnostic,phase:a.phase||'',jobId:j?.id??null,jobKind:j?.kind||null,boxId:b?.id??null,deliveryId:j?.deliveryId??null,orderId:j?.orderId??null,qty:b?.qty??null,jobStep:j?.step??null,routeSteps:Array.isArray(a.route)?a.route.length:0,carrying:!!a.carrying,progress:serviceProgress,trafficWait:a.trafficWait||0,fatigue:Math.round(h.fatigue),shift:h.shift,completed:h.completed};
 });
 const queue=state.jobs.filter(j=>j.agentId==null&&!j.beltActive&&j.kind!=='supplierPallet');
 const agents=state.agents;
 return {siteId:activeSiteId,siteLabel:state.siteLabel||'HQ',personnel,stations:dl316NativeStationClaims(),counts:{total:personnel.length,working:personnel.filter(w=>w.status==='working').length,waiting:personnel.filter(w=>w.status==='waiting').length,queued:queue.length},queue:queue.slice(0,6).map(j=>({id:j.id,kind:j.kind,boxId:j.boxId??null,stage:j.step??0,detail:t.unassigned,diagnostic:dl315Job(j,agents,boxes)}))};
}
function dl310Focus(id){
 if(!state.agents.some(a=>a.id===+id&&isHuman(a)))return false;
 const cam=window.DocklineCamera198;if(!cam?.select?.('agent:'+id))return false;
 cam.follow(true);return true;
}
function dl310TrackCarton(id){if(!state.boxes.some(b=>b.id===+id))return false;return !!window.DocklinePackage199?.select?.(+id);}
// v3.1.2: reconcile live values without replacing the card or focused buttons.
// This UI remains a read-only view of native jobs, not a scheduler.
function dl312PatchRoster(root,snapshot){
 const t=dl310T(),t311=dl311T(),cards=new Map(snapshot.personnel.map(w=>[String(w.id),w]));
 const k=root.querySelectorAll('.dl310-kpis strong');
 [snapshot.counts.total,snapshot.counts.working,snapshot.counts.queued,snapshot.counts.waiting].forEach((v,i)=>{if(k[i]&&k[i].textContent!==String(v))k[i].textContent=String(v);});
 const sum=root.querySelector('.dl315-summary');if(sum){const h=dl315SummaryHtml(snapshot);const tmp=document.createElement('div');tmp.innerHTML=h;const fresh=tmp.firstElementChild?.innerHTML||'';if(sum.innerHTML!==fresh)sum.innerHTML=fresh;}
  const coverage=root.querySelector('.dl316-coverage[aria-label]');if(coverage){const str=dl316Coverage(snapshot);if(coverage.textContent!==str)coverage.textContent=str;}
 const station=root.querySelector('.dl316-stations');if(station){const sum=station.querySelector('summary');const title=dl316T().stations+' · '+snapshot.stations.length;if(sum&&sum.textContent!==title)sum.textContent=title;const body=station.querySelector('.dl316-station-body'),markup=dl316StationRows(snapshot);if(body&&body.innerHTML!==markup)body.innerHTML=markup;}
 const feed=root.querySelector('.dl311-feed');if(feed&&feed.textContent!==dl311LatestEvent)feed.textContent=dl311LatestEvent;
 for(const card of root.querySelectorAll('[data-dl311-worker]')){
  const w=cards.get(card.dataset.dl311Worker);if(!w)continue;
  if(card.dataset.state!==w.status)card.dataset.state=w.status;
  const following=dl311IsFollowing(w.id);
  card.classList.toggle('dl311-person-followed',following);
  const btn=card.querySelector('[data-dl310-focus]');
  if(btn){const on=String(following),title=following?t311.cameraOn:t311.cameraOff;
   if(btn.getAttribute('aria-pressed')!==on)btn.setAttribute('aria-pressed',on);
   btn.classList.toggle('dl311-following',following);
   if(btn.textContent!=='🎥 '+title)btn.textContent='🎥 '+title;
   const desc=title+' #'+w.id;if(btn.getAttribute('aria-label')!==desc)btn.setAttribute('aria-label',desc);
  }
  const reason=card.querySelector('[data-dl315-worker-reason]'),rh=dl315StatusHtml(w.diagnostic);if(reason&&reason.innerHTML!==rh)reason.innerHTML=rh;const detail=card.querySelector('[data-dl316-detail]'),dh=dl316WorkerDetail(w);if(detail&&detail.innerHTML!==dh)detail.innerHTML=dh;
   const stage=card.querySelector('[data-dl311-stage]');if(stage&&stage.textContent!==w.stage)stage.textContent=w.stage;
  const step=card.querySelector('[data-dl311-steps]');const h=dl311StageHtml(w);if(step&&step.innerHTML!==h)step.innerHTML=h;
  const completion=card.querySelector('[data-dl311-completed]'),done=t311.completed+': '+w.completed;
  if(completion&&completion.textContent!==done)completion.textContent=done;
  const job=card.querySelector('[data-dl311-job]'),jobText=w.jobId===null?t.noTask:t.job+' #'+w.jobId+' · '+dl310JobName(w.jobKind)+(w.jobStep===null?'':' · '+t.step+' '+(w.jobStep+1));
  if(job&&job.textContent!==jobText)job.textContent=jobText;
  const carry=card.querySelector('[data-dl311-carry]'),ct=(w.carrying&&w.boxId!==null)?'📦 '+t311.handling+' #'+w.boxId:'';
  if(carry&&carry.textContent!==ct)carry.textContent=ct;
  const cargo=card.querySelector('[data-dl312-cargo]');
  const cargoText=(w.boxId===null?(w.deliveryId!==null?t.delivery+' #'+w.deliveryId:w.orderId!==null?t.order+' #'+w.orderId:t.noCargo):t.box+' #'+w.boxId+(Number.isFinite(w.qty)?' · '+w.qty+' '+t.items:''))+' · '+w.routeSteps+' '+t.steps+' · '+w.fatigue+'%';
  if(cargo&&cargo.textContent!==cargoText)cargo.textContent=cargoText;
  const area=card.querySelector('.dl310-actions'),track=area?.querySelector('[data-dl310-box]');
  if(w.boxId===null){if(track)track.remove();}
  else if(track){if(Number(track.dataset.dl310Box)!==w.boxId){track.dataset.dl310Box=w.boxId;track.setAttribute('aria-label',t.carton+' #'+w.boxId);}}
  else if(area){const b=document.createElement('button');b.type='button';b.dataset.dl310Box=String(w.boxId);b.setAttribute('aria-label',t.carton+' #'+w.boxId);b.textContent='📦 '+t.carton;b.addEventListener('click',()=>dl310TrackCarton(+b.dataset.dl310Box));area.appendChild(b);}
  const old=card.querySelector('.dl310-progress');
  if(w.progress===null){old?.remove();}
  else {let bar=old;
   if(!bar){bar=document.createElement('div');bar.className='dl310-progress';bar.setAttribute('role','progressbar');bar.setAttribute('aria-label',t.work);bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax','100');bar.innerHTML='<span></span>';card.querySelector('[data-dl311-steps]')?.before(bar);}
   const v=String(w.progress);if(bar.getAttribute('aria-valuenow')!==v){bar.setAttribute('aria-valuenow',v);bar.querySelector('span').style.width=v+'%';}
  }
 }
 const details=root.querySelector('.dl310-queue');
 if(details){const summary=details.querySelector('summary'),st=t.queue+' · '+snapshot.counts.queued;if(summary&&summary.textContent!==st)summary.textContent=st;
  const count=details.querySelector('.dl315-queue-count');if(count){const t15=dl315T(),countText=t15.showing+' '+snapshot.queue.length+' '+t15.of+' '+snapshot.counts.queued+' '+t15.jobs;if(count.textContent!==countText)count.textContent=countText;}
   const content=snapshot.queue.map(j=>'<li>'+safe(t.job)+' #'+j.id+' · '+safe(dl310JobName(j.kind))+'<span class="dl315-queue-reason">'+dl315StatusHtml(j.diagnostic)+'</span></li>').join('');
  let ol=details.querySelector('ol');if(content){if(!ol){ol=document.createElement('ol');details.querySelector('[data-dl310-inspect]')?.before(ol);}if(ol&&ol.innerHTML!==content)ol.innerHTML=content;details.querySelector('.dl310-none')?.remove();}
  else {ol?.remove();if(!details.querySelector('.dl310-none')){const p=document.createElement('p');p.className='dl310-none';p.textContent=t.noQueue;details.querySelector('[data-dl310-inspect]')?.before(p);}}
 }
}
function dl310Render(force=false){
 const root=document.getElementById('dl310Floor');if(!root)return;
 const queueOpen=!!root.querySelector('.dl310-queue[open]');
 const stationOpen=!!root.querySelector('.dl316-stations[open]');
 dl316MountEvents(root);
 const t=dl310T(),snapshot=dl310Snapshot();
 dl311Observe(snapshot);
 const shown=snapshot.personnel.filter(w=>dl310Filter==='all'||dl310Filter===w.status);
 const layout=JSON.stringify([window.DocklineI18n?.getLanguage?.(),dl310Filter,snapshot.siteId,shown.map(w=>w.id)]);
 dl310Shortcut();
 if(!force&&root.dataset.dl312Layout===layout&&root.childElementCount){dl312PatchRoster(root,snapshot);return;}
 if(!force&&root.contains(document.activeElement)){dl311UpdateFocused(root,snapshot);return;}
 root.dataset.dl312Layout=layout;
 root.setAttribute('tabindex','-1');
 root.innerHTML=`<div class="dl310-head"><div><h3>👷 ${safe(t.title)}</h3><p class="dl310-hint">${safe(t.intro)}</p></div><button type="button" class="dl310-back" data-dl310-back>${safe(t.back)}</button></div><span class="dl310-chip">${safe(t.site)} #${snapshot.siteId}</span>
 <div class="dl310-kpis" aria-label="${safe(t.title)}"><div><strong>${snapshot.counts.total}</strong><span>${safe(t.staff)}</span></div><div><strong>${snapshot.counts.working}</strong><span>${safe(t.busy)}</span></div><div><strong>${snapshot.counts.queued}</strong><span>${safe(t.pending)}</span></div><div><strong>${snapshot.counts.waiting}</strong><span>${safe(t.held)}</span></div></div>
 ${dl315SummaryHtml(snapshot)}<p class="dl316-coverage" aria-label="${safe(dl316Coverage(snapshot))}">${safe(dl316Coverage(snapshot))}</p><details class="dl316-stations" ${stationOpen?'open':''}><summary>${safe(dl316T().stations)} · ${snapshot.stations.length}</summary><p class="dl316-coverage">${safe(dl316T().stationHelp)}</p><div class="dl316-station-body">${dl316StationRows(snapshot)}</div></details><p class="dl311-feed" role="status" aria-live="polite" aria-atomic="true">${safe(dl311LatestEvent)}</p><p class="dl311-back-hint">${safe(dl311T().cameraTip)}</p><div class="dl310-filters" role="group" aria-label="${safe(t.status)}">${[['all',t.all],['working',t.working],['waiting',t.waiting],['available',t.available]].map(([key,name])=>`<button type="button" data-dl310-filter="${key}" aria-pressed="${String(dl310Filter===key)}">${safe(name)}</button>`).join('')}</div>
 <p class="dl316-nav-hint">${safe(dl316T().workerNav)}</p><p class="dl316-filter-feedback" role="status" aria-live="polite">${safe(dl316T().filtered)}: ${shown.length} ${safe(dl316T().of)} ${snapshot.personnel.length}</p><div class="dl310-roster" role="list">${shown.map(w=>`<article class="dl310-person${dl311IsFollowing(w.id)?' dl311-person-followed':''}" data-state="${w.status}" data-dl311-worker="${w.id}" role="listitem"><div class="dl310-person-top"><b>👷 #${w.id} · ${safe(dl310RoleName(w.role))}</b><span class="dl310-chip" data-dl311-stage>${safe(w.stage)}</span></div><p data-dl311-job>${w.jobId===null?safe(t.noTask):`${safe(t.job)} #${w.jobId} · ${safe(dl310JobName(w.jobKind))}${w.jobStep===null?'':' · '+safe(t.step)+' '+(w.jobStep+1)}`}</p><small data-dl312-cargo>${w.boxId===null?(w.deliveryId!==null?safe(t.delivery)+' #'+w.deliveryId:w.orderId!==null?safe(t.order)+' #'+w.orderId:safe(t.noCargo)):`${safe(t.box)} #${w.boxId}${Number.isFinite(w.qty)?' · '+w.qty+' '+safe(t.items):''}`} · ${w.routeSteps} ${safe(t.steps)} · ${w.fatigue}%</small>${w.progress===null?'':`<div class="dl310-progress" role="progressbar" aria-label="${safe(t.work)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${w.progress}"><span style="width:${w.progress}%"></span></div>`}<div data-dl311-steps>${dl311StageHtml(w)}</div><div class="dl316-worker-detail" data-dl316-detail>${dl316WorkerDetail(w)}</div><div class="dl311-activity"><strong data-dl311-completed>${safe(dl311T().completed)}: ${w.completed}</strong><span data-dl311-carry>${w.carrying&&w.boxId!==null?'📦 '+safe(dl311T().handling)+' #'+w.boxId:''}</span></div><div class="dl315-diagnostic" data-dl315-worker-reason>${dl315StatusHtml(w.diagnostic)}</div><div class="dl310-actions"><button type="button" class="${dl311IsFollowing(w.id)?'dl311-following':''}" data-dl310-focus="${w.id}" aria-pressed="${dl311IsFollowing(w.id)}" aria-label="${safe(dl311IsFollowing(w.id)?dl311T().cameraOn:dl311T().cameraOff)} #${w.id}">🎥 ${safe(dl311IsFollowing(w.id)?dl311T().cameraOn:dl311T().cameraOff)}</button>${w.boxId===null?'':`<button type="button" data-dl310-box="${w.boxId}" aria-label="${safe(t.carton)} #${w.boxId}">📦 ${safe(t.carton)}</button>`}</div></article>`).join('')||`<p class="dl310-none">${safe(snapshot.personnel.length?t.noMatch:t.noWorkers)}</p>`}</div>
 <details class="dl310-queue" ${queueOpen?'open':''}><summary>${safe(t.queue)} · ${snapshot.counts.queued}</summary><p class="dl310-hint">${safe(dl315T().inspect)}</p><p class="dl315-queue-count">${safe(dl315T().showing)} ${snapshot.queue.length} ${safe(dl315T().of)} ${snapshot.counts.queued} ${safe(dl315T().jobs)}</p>${snapshot.queue.length?`<ol>${snapshot.queue.map(j=>`<li>${safe(t.job)} #${j.id} · ${safe(dl310JobName(j.kind))}<span class="dl315-queue-reason">${dl315StatusHtml(j.diagnostic)}</span></li>`).join('')}</ol>`:`<p class="dl310-none">${safe(t.noQueue)}</p>`}<button type="button" data-dl310-inspect="1">${safe(t.inspector)}</button></details><p class="dl310-hint">${safe(t.more)}</p>`;
 root.querySelectorAll('[data-dl310-filter]').forEach(b=>b.addEventListener('click',()=>{const key=b.dataset.dl310Filter;dl310Filter=key;dl310Render(true);const target=root.querySelector('[data-dl310-filter="'+key+'"]');target?.focus({preventScroll:true});}));
 root.querySelectorAll('[data-dl310-focus]').forEach(b=>b.addEventListener('click',()=>dl311FocusToggle(+b.dataset.dl310Focus)));
 root.querySelectorAll('[data-dl310-box]').forEach(b=>b.addEventListener('click',()=>dl310TrackCarton(+b.dataset.dl310Box)));
 root.querySelector('[data-dl310-inspect]')?.addEventListener('click',()=>changeTab('tasks'));
}
// A route ribbon and station-work ring on the original canvas, visible only
// when the player chooses an existing employee. No phantom cargo is drawn.
function dl310DrawRoute(){
 const key=window.DocklineCamera198?.state?.()?.target||'';
 if(!key.startsWith('agent:'))return;
 const a=state.agents.find(x=>x.id===Number(key.slice(6))&&isHuman(x));if(!a)return;
 const coords=[[a.x,a.y],...(Array.isArray(a.route)?a.route.slice(0,30):[])].filter(p=>Array.isArray(p)&&p.length>=2&&Number.isFinite(p[0])&&Number.isFinite(p[1]));
 ctx.save();const scale=camera.scale;
 if(coords.length>1){ctx.strokeStyle='#f7e5a5';ctx.lineWidth=Math.max(1.5,2.1*scale);ctx.setLineDash([5*scale,4*scale]);ctx.beginPath();coords.forEach((p,i)=>{const q=proj(p[0]+.5,p[1]+.5,2);if(i===0)ctx.moveTo(q[0],q[1]);else ctx.lineTo(q[0],q[1]);});ctx.stroke();dl311DrawRouteArrows(coords);}
 if(a.work&&a.phase==='service'&&Number.isFinite(a.wait)&&a.service>0){const p=proj(a.x+.5,a.y+.5,22),progress=Math.max(0,Math.min(1,1-a.wait/a.service));ctx.setLineDash([]);ctx.strokeStyle='#c9ee98';ctx.lineWidth=Math.max(2,3*scale);ctx.beginPath();ctx.arc(p[0],p[1],Math.max(8,13*scale),-Math.PI/2,-Math.PI/2+2*Math.PI*progress);ctx.stroke();}
 ctx.restore();
}
window.DocklineLiving310={snapshot:dl310Snapshot,render:dl310Render,focus:dl310Focus,trackCarton:dl310TrackCarton,open:dl310OpenWorkers,back:dl310ReturnToMap,filter:()=>dl310Filter};

function renderWorkers(){const root=$('workersBoard');if(!root)return;
 const summary=staffCounts(),workers=state.agents.filter(isHuman).sort((a,b)=>a.id-b.id),wp=workplaceState(),wages=siteWageBreakdown();
 root.innerHTML=`<div class="card worker-summary"><h3>Workforce control · ${safe(state.siteLabel||'HQ warehouse')}</h3><p class="subtext">Each worker follows an individual roster. Shift changes never abandon a job already in progress. Scheduled off-duty employees do not receive wages or take new jobs; breaks remain paid.</p><div class="worker-kpis"><div><strong>${summary.total}</strong><span>Employees</span></div><div><strong>${summary.on}</strong><span>On duty</span></div><div><strong>${summary.busy}</strong><span>Busy</span></div><div><strong>${summary.averageFatigue}%</strong><span>Avg. fatigue</span></div><div><strong>${MONEY(summary.rate)}</strong><span>Wages / game hour</span></div></div><p class="hint">${summary.resting} on break · ${summary.training} training · Skill levels 1–5 · Training ${MONEY(HUMAN_TRAINING_COST)} / 4 game hours · Recruits default to Flex to preserve existing warehouse throughput.</p></div>
 <div class="card workplace-summary"><h3>🏢 Facilities & recruitment</h3><p class="subtext">Facilities are attached to this warehouse. Managers affect actual labor productivity, wages and safety. Safety incidents can sideline idle staff and reduce company reputation.</p><div class="worker-kpis"><div><strong>${MONEY(wages.staff)}</strong><span>Staff / h</span></div><div><strong>${MONEY(wages.supervisors)}</strong><span>Supervisors / h</span></div><div><strong>${wp.accidents}</strong><span>Safety incidents</span></div><div><strong>${MONEY(wp.safetyCost)}</strong><span>Safety costs</span></div></div><div class="workplace-grid"><div class="workplace-facility"><strong>☕ Break room</strong><p>Rest restores fatigue 31% faster; breaks improve morale. ${wp.breakRoom?'Built':'Not built'}</p><button class="small" data-facility="breakRoom" ${wp.breakRoom||state.cash<WORKPLACE_PRICES.breakRoom?'disabled':''}>${wp.breakRoom?'✓ Built':'Build · '+MONEY(WORKPLACE_PRICES.breakRoom)}</button></div><div class="workplace-facility"><strong>🎓 Training center</strong><p>Training takes 3 instead of 4 game hours and costs €600 instead of €750. ${wp.trainingCenter?'Built':'Not built'}</p><button class="small" data-facility="trainingCenter" ${wp.trainingCenter||state.cash<WORKPLACE_PRICES.trainingCenter?'disabled':''}>${wp.trainingCenter?'✓ Built':'Build · '+MONEY(WORKPLACE_PRICES.trainingCenter)}</button></div><div class="workplace-facility" style="margin-top:8px"><strong>🏢 Supervisor office · v6.28</strong><p>Furnished office for shift handovers, social visits and supervisor patrols. ${wp.office?'Built':'Not built'}</p><button class="small" data-facility="office" ${wp.office||state.cash<WORKPLACE_PRICES.office?'disabled':''}>${wp.office?'✓ Built':'Build · '+MONEY(WORKPLACE_PRICES.office)}</button></div><div class="life-stats"><strong>Employee life</strong><span>${lifeMetrics().walking} walking · ${lifeMetrics().visits} facility arrivals · ${lifeMetrics().patrols} supervisor stops</span></div><div class="life-feed"><b>Latest handovers</b><p>${wp.life.handovers.slice(0,2).map(x=>safe(x.detail)).join(' · ')||'No shift changes yet'}</p><b>Workplace conversations</b><p>${wp.life.conversations.slice(0,2).map(x=>safe(x.detail)).join(' · ')||'No conversations yet'}</p></div></div><div class="quick workplace-actions">${['worker','picker','packer'].map(role=>`<button class="small" data-recruit="${role}" ${state.cash<STAFF_COST[role]?'disabled':''}>+ ${role==='worker'?'Handler':role==='picker'?'Picker':'Packer'} · ${MONEY(STAFF_COST[role])}</button>`).join('')}</div><h4>Specialized supervisors</h4><p class="hint">Hire cost ${MONEY(SUPERVISOR_HIRE)} and ${MONEY(SUPERVISOR_HOURLY)} per game hour. Relevant supervisors improve worker efficiency by 8%; any supervisor reduces accident risk.</p><div class="quick workplace-actions">${['inbound','outbound','general'].map(v=>`<button class="small" data-supervisor="${v}" ${wp.supervisors.some(x=>x.specialty===v)||state.cash<SUPERVISOR_HIRE?'disabled':''}>${wp.supervisors.some(x=>x.specialty===v)?'✓ '+v:'Hire '+v+' · '+MONEY(SUPERVISOR_HIRE)}</button>`).join('')}</div><p class="hint">Safety log: ${wp.incidents.slice(0,3).map(x=>`Day ${x.day} · employee #${x.worker}`).join(' | ')||'No recorded incidents'}</p></div><div class="worker-cards">${workers.map(a=>{const h=employeeDefaults(a),status=staffStatus(a),skill= a.kind==='worker'?'handling':a.kind==='picker'?'picking':'packing';return `<article class="worker-card"><div class="worker-card-top"><div><strong>👷 ${a.kind==='worker'?'Handler':a.kind==='picker'?'Picker':'Packer'} #${a.id}</strong><p class="subtext">${a.stationKey?'Station '+safe(a.stationKey)+' · ':a.homeDock?'Dock '+safe(a.homeDock)+' · ':''}${safe(status)} · ${h.completed} tasks completed · Grade ${h.grade} · ${MONEY(employeeWage(a))}/h ${h.overtime?'· overtime enabled':''}</p></div><span class="worker-state ${status==='Working'?'working':status==='Available'?'ready':'resting'}">${safe(status)}</span></div><div class="worker-meter"><span>Fatigue ${Math.round(h.fatigue)}%</span><div class="worker-meter-track"><b style="width:${Math.round(h.fatigue)}%;background:${h.fatigue>=70?'#e58f6f':h.fatigue>=45?'#e4bc69':'#90d8af'}"></b></div><span>Efficiency ${Math.round(staffEfficiency(a,a.kind==='worker'?'inbound':skill)*100)}%</span></div><div class="worker-skills">${Object.entries(HUMAN_SKILLS).map(([k,label])=>`<span>${label} <b>${h.skills[k]}</b></span>`).join('')}</div><div class="worker-controls"><label>Shift <select data-staff-shift="${a.id}">${Object.keys(HUMAN_SHIFTS).map(v=>`<option value="${v}" ${h.shift===v?'selected':''}>${v==='flex'?'Flex · all hours':v==='morning'?'06–14':v==='evening'?'14–22':'22–06'}</option>`).join('')}</select></label>${a.kind==='worker'?`<label>Task focus <select data-staff-focus="${a.id}">${['balanced','inbound','outbound'].map(v=>`<option value="${v}" ${h.focus===v?'selected':''}>${v[0].toUpperCase()+v.slice(1)}</option>`).join('')}</select></label>`:''}<label>Training <select data-staff-skill="${a.id}" ${h.training?'disabled':''}>${Object.entries(HUMAN_SKILLS).map(([v,l])=>`<option value="${v}" ${v===skill?'selected':''}>${l}${h.skills[v]>=5?' · MAX':''}</option>`).join('')}</select></label></div><div class="quick worker-actions"><button class="small" data-staff-break="${a.id}" ${a.work||h.training?'disabled':''}>☕ Break</button><button class="small" data-life-visit="${a.id}" ${a.work||!shiftActive(a)||(!wp.office&&!wp.breakRoom)?'disabled':''}>💬 Visit lounge / office</button><button class="small" data-staff-train="${a.id}" ${a.work||h.training||state.cash<HUMAN_TRAINING_COST?'disabled':''}>${h.training?'Training '+Math.ceil(h.training.remaining/HOUR)+'h':'Train · '+MONEY(wp.trainingCenter?600:HUMAN_TRAINING_COST)}</button><button class="small" data-staff-promote="${a.id}" ${h.grade>=4||h.completed<8*h.grade||Math.max(...Object.values(h.skills))<h.grade+1||state.cash<400*h.grade?'disabled':''}>${h.grade>=4?'Top grade':'Promote · '+MONEY(400*h.grade)}</button><label class="worker-toggle"><input type="checkbox" data-staff-overtime="${a.id}" ${h.overtime?'checked':''}/> OT (+2h, 1.5×)</label><label class="worker-toggle"><input type="checkbox" data-staff-autobreak="${a.id}" ${h.autoBreak?'checked':''}/> Auto break</label></div>${h.training?`<div class="worker-training-progress"><div style="width:${Math.min(100,Math.max(0,(1-h.training.remaining/h.training.total)*100))}%"></div></div>`:''}</article>`}).join('')||'<div class="card">No employees hired. Open Hire & Buy to recruit handlers and station operators.</div>'}</div>`;
 root.querySelectorAll('[data-facility]').forEach(el=>el.onclick=()=>{if(!buildWorkplace(el.dataset.facility))toast('Facility already built or insufficient cash',true);});
 root.querySelectorAll('[data-recruit]').forEach(el=>el.onclick=()=>{if(!recruitWorker(el.dataset.recruit))toast('Need a matching workstation and sufficient cash',true);});
 root.querySelectorAll('[data-supervisor]').forEach(el=>el.onclick=()=>{if(!recruitSupervisor(el.dataset.supervisor))toast('Supervisor already recruited or insufficient cash',true);});
 root.querySelectorAll('[data-staff-promote]').forEach(el=>el.onclick=()=>{if(!promoteEmployee(el.dataset.staffPromote))toast('Promotion needs completed tasks, skills and available cash',true);});
 root.querySelectorAll('[data-staff-overtime]').forEach(el=>el.onchange=()=>toggleOvertime(el.dataset.staffOvertime));
 root.querySelectorAll('[data-staff-shift]').forEach(el=>el.onchange=()=>setStaffShift(el.dataset.staffShift,el.value));
 root.querySelectorAll('[data-staff-focus]').forEach(el=>el.onchange=()=>setStaffFocus(el.dataset.staffFocus,el.value));
 root.querySelectorAll('[data-staff-autobreak]').forEach(el=>el.onchange=()=>setStaffAutoBreak(el.dataset.staffAutobreak,el.checked));
 root.querySelectorAll('[data-staff-break]').forEach(el=>el.onclick=()=>{if(!sendStaffBreak(el.dataset.staffBreak))toast('Employee is occupied. Finish the current job first.',true);});
 root.querySelectorAll('[data-life-visit]').forEach(el=>el.onclick=()=>{if(!visitLifeFacility(el.dataset.lifeVisit,'social'))toast('Available only to idle, on-shift staff with a furnished facility.',true);});
 root.querySelectorAll('[data-staff-train]').forEach(el=>el.onclick=()=>{const select=root.querySelector(`[data-staff-skill="${el.dataset.staffTrain}"]`);if(!trainStaff(el.dataset.staffTrain,select?.value))toast('Training requires an idle employee, funds and a skill below level 5.',true);});
 dl310Render();
}

// v6.27 — employee life is a second, non-cargo movement layer. It follows actual walkable
// grid paths, never modifies an agent's cargo position / current warehouse task.
// v6.28 Advanced Warehouse Construction: room footprints and collidable furnishings.
// Stored per site as a passive overlay: all legacy tile types, racks, cartons and jobs remain unchanged.
const INTERIOR_CATALOG={wall:{name:'Partition wall',price:260,symbol:'▥',solid:true},door:{name:'Interior door',price:420,symbol:'🚪',solid:false},desk:{name:'Office desk',price:920,symbol:'▣',solid:true},chair:{name:'Chair',price:220,symbol:'♧',solid:true},table:{name:'Lounge table',price:550,symbol:'▤',solid:true},sofa:{name:'Lounge sofa',price:780,symbol:'▰',solid:true},plant:{name:'Plant',price:190,symbol:'✿',solid:true},workstation:{name:'Workstation console',price:1350,symbol:'⌘',solid:true}};
const INTERIOR_ROOM={office:{name:'Office',price:14800,fit:'office'},breakRoom:{name:'Break room',price:12500,fit:'breakRoom'},trainingCenter:{name:'Training room',price:18000,fit:'trainingCenter'}};
const ROOM_FITOUT=3400,INTERIOR_MOVE_FEE=120;
let interiorMoving=null,interiorGhost=null,interiorStationMoving=null;
let groundRoomW=5,groundRoomH=5;
function interiorState(s=state){if(!s.interior||typeof s.interior!=='object'||Array.isArray(s.interior))s.interior={};const v=s.interior;if(!Array.isArray(v.objects))v.objects=[];if(!Array.isArray(v.rooms))v.rooms=[];if(!Number.isInteger(v.nextId)||v.nextId<1)v.nextId=1;return v;}

function sanitizeInterior(s){
 const v=interiorState(s),validId=n=>Number.isInteger(n)&&n>0&&n<1000000;
 const within=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=1&&y>=1&&x<s.w-1&&y<s.h-1&&s.grid?.[y]?.[x]==='floor';
 v.rooms=v.rooms.filter(r=>r&&validId(r.id)&&INTERIOR_ROOM[r.kind]&&Number.isInteger(r.w)&&Number.isInteger(r.h)&&r.w>=4&&r.w<=12&&r.h>=4&&r.h<=12&&['north','south','east','west',undefined].includes(r.doorSide)&&within(r.x,r.y)&&within(r.x+r.w-1,r.y+r.h-1)).slice(0,12);
 v.objects=v.objects.filter(o=>o&&validId(o.id)&&INTERIOR_CATALOG[o.type]&&within(o.x,o.y)).slice(0,250);
 const highest=Math.max(0,...v.rooms.map(r=>r.id),...v.objects.map(o=>o.id));v.nextId=Math.max(v.nextId,highest+1);
}
function interiorRoomCells(room){const cells=[];for(let dy=0;dy<room.h;dy++)for(let dx=0;dx<room.w;dx++)cells.push([room.x+dx,room.y+dy]);return cells;}
function interiorRoomAt(x,y){return interiorState().rooms.find(r=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h)||null;}
function interiorAt(x,y){return interiorState().objects.find(o=>o.x===x&&o.y===y)||null;}
function interiorDoor(room){const side=room.doorSide||'south';return side==='north'?[room.x+Math.floor(room.w/2),room.y]:side==='west'?[room.x,room.y+Math.floor(room.h/2)]:side==='east'?[room.x+room.w-1,room.y+Math.floor(room.h/2)]:[room.x+Math.floor(room.w/2),room.y+room.h-1];}
function interiorSolid(x,y){const v=state?.interior;if(!v)return false;const o=v.objects?.find(o=>o.x===x&&o.y===y);if(o&&INTERIOR_CATALOG[o.type]?.solid)return true;
 const room=v.rooms?.find(r=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h);if(!room)return false;
 const edge=x===room.x||x===room.x+room.w-1||y===room.y||y===room.y+room.h-1;
 return edge&&K(x,y)!==K(...interiorDoor(room));}
function interiorOccupied(x,y){return !!interiorAt(x,y)||!!interiorRoomAt(x,y);}
function interiorFurnitureAllowed(x,y){const room=interiorRoomAt(x,y);if(!room)return true;const edge=x===room.x||x===room.x+room.w-1||y===room.y||y===room.y+room.h-1;const center=x===room.x+Math.floor(room.w/2)&&y===room.y+Math.floor(room.h/2);return !edge&&!center;}
function interiorCoverage(room){return interiorRoomCells(room).every(([x,y])=>inside(x,y)&&!wallTile(x,y)&&tile(x,y)==='floor'&&(!interiorRoomAt(x,y)||interiorRoomAt(x,y)?.id===room.id)&&!interiorAt(x,y));}
function interiorSafeFootprint(cells){return cells.every(([x,y])=>inside(x,y)&&tile(x,y)==='floor'&&!wallTile(x,y)&&!constructionBlocked(x,y)&&!state.agents.some(a=>isHuman(a)&&employeeDefaults(a).life.transit&&Math.hypot(employeeDefaults(a).life.x-x,employeeDefaults(a).life.y-y)<.8)&&!workplaceState().supervisors.some(s=>s.patrol&&Number.isFinite(s.patrol.x)&&Math.hypot(s.patrol.x-x,s.patrol.y-y)<.8));}
function interiorConnectivity(){
 // Verify that all previously available work routes still exist after the proposed change.
 if(!routeIntegrity())return false;
 const roots=[...all('sort'),...all('inbound'),...all('outbound'),...all('pick'),...all('pack')];
 const root=roots[0]||[1,1];
 for(const p of roots){if(!path(root,p,'worker'))return false;}
 for(const a of state.agents){const p=[Math.round(a.x),Math.round(a.y)];if(!traversable(tile(...p),a.kind,...p))return false;}
 for(const sup of workplaceState().supervisors){const t=sup.patrol;if(t&&Number.isFinite(t.x)&&!path(root,[Math.round(t.x),Math.round(t.y)],'worker'))return false;}
 for(const r of interiorState().rooms){const goal=[r.x+Math.floor(r.w/2),r.y+Math.floor(r.h/2)];if(!path(root,goal,'worker'))return false;}
 return true;
}
function interiorSnapshot(){return JSON.parse(JSON.stringify(interiorState()));}
function interiorRestore(data){state.interior=data;}
function interiorPrecheck(cells){if(!interiorSafeFootprint(cells))return false;return true;}
function interiorTransaction(mutate,cost,desc,category='warehouse.interior'){
 if(window.DocklineFinance?.canInvest?.()===false)return {ok:false,error:'Construction suspended during receivership.'};
 if(state.cash<cost)return {ok:false,error:'Insufficient cash for construction: '+MONEY(cost)};
 const old=interiorSnapshot(),wp=state.workplace?{breakRoom:state.workplace.breakRoom,office:state.workplace.office,trainingCenter:state.workplace.trainingCenter}:null;
 try{mutate();if(!interiorConnectivity()){interiorRestore(old);if(wp)Object.assign(workplaceState(),wp);return {ok:false,error:'Construction would block a worker, shipment, room entrance, or essential warehouse route.'};}}
 catch(e){interiorRestore(old);if(wp)Object.assign(workplaceState(),wp);return {ok:false,error:e.message};}
 state.cash-=cost;state.expenses+=cost;
 window.DocklineFinance?.tagCapex(cost,activeSiteId,category,desc);
 for(const a of state.agents)if(isHuman(a)&&employeeDefaults(a).life.transit)employeeDefaults(a).life.route=[];
 for(const sup of workplaceState().supervisors)if(sup.patrol)sup.patrol.route=[];
 log('Interior construction',desc+' · '+MONEY(cost));save();render();return {ok:true,cost};
}
function placeInteriorObject(type,x,y){const config=INTERIOR_CATALOG[type];if(!config)return {ok:false,error:'Unknown construction tool'};
 if(!interiorPrecheck([[x,y]])||interiorAt(x,y)||!interiorFurnitureAllowed(x,y))return {ok:false,error:'Use a clear floor tile. Room walls, doors and central walking targets must stay unobstructed.'};
 // Doors are meaningful only on a wall; rooms supply their own perimeter door.
 if(type==='door')return {ok:false,error:'Select an existing partition wall, then use Replace with door.'};
 const v=interiorState();return interiorTransaction(()=>{v.objects.push({id:v.nextId++,type,x,y,rotation:0});},config.price,config.name+' installed');}
function replaceInteriorWall(x,y){const o=interiorAt(x,y);if(!o||!['wall','door'].includes(o.type))return {ok:false,error:'Select a partition wall or door'};
 if(o.type==='wall'&&state.cash<INTERIOR_CATALOG.door.price)return {ok:false,error:'Insufficient funds for door'};
 const target=o.type==='wall'?'door':'wall',fee=target==='door'?420:260;
 return interiorTransaction(()=>{o.type=target;},fee,target==='door'?'Interior door installed':'Interior door sealed');}
function placeInteriorRoom(kind,x,y,w=groundRoomW,h=groundRoomH){const cfg=INTERIOR_ROOM[kind];if(!cfg)return {ok:false,error:'Unknown room type'};
 if(interiorState().rooms.length>=12)return {ok:false,error:'Maximum 12 custom rooms per warehouse.'};
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<4||w>12||h<4||h>12)return {ok:false,error:'Room sizes must be between 4 and 12 tiles on each side.'};
 const room={id:interiorState().nextId,kind,x,y,w,h,doorSide:'south'};const cells=interiorRoomCells(room);
 if(!interiorPrecheck(cells)||!interiorCoverage(room))return {ok:false,error:'This room needs '+(w*h)+' clear floor tiles. Change dimensions or choose another area.'};
 const owned=!!workplaceState()[kind],cost=Math.round(ROOM_FITOUT*(w*h/25))+(owned?0:cfg.price);
 return interiorTransaction(()=>{interiorState().rooms.push(room);interiorState().nextId++;workplaceState()[kind]=true;},cost,cfg.name+' '+w+'×'+h+' room furnished', 'warehouse.facility');}
function moveInteriorEntity(id,toX,toY){const v=interiorState(),o=v.objects.find(o=>o.id===id),r=v.rooms.find(r=>r.id===id);if(!o&&!r)return {ok:false,error:'Select an interior object'};
 const old=interiorSnapshot();if(o){if(!interiorPrecheck([[toX,toY]])||interiorAt(toX,toY)||!interiorFurnitureAllowed(toX,toY))return {ok:false,error:'Destination must be empty and not block a room door or central walking target.'};
 return interiorTransaction(()=>{o.x=toX;o.y=toY;},INTERIOR_MOVE_FEE,'Furniture moved');}
 if(r){const clone={...r,x:toX,y:toY},destination=interiorRoomCells(clone),dx=toX-r.x,dy=toY-r.y,contents=v.objects.filter(o=>o.x>r.x&&o.x<r.x+r.w-1&&o.y>r.y&&o.y<r.y+r.h-1),ids=new Set(contents.map(o=>o.id));
 if(!destination.every(([x,y])=>inside(x,y)&&tile(x,y)==='floor'&&!wallTile(x,y)&&!constructionBlocked(x,y)&&(!interiorAt(x,y)||ids.has(interiorAt(x,y)?.id))&&(!interiorRoomAt(x,y)||interiorRoomAt(x,y)?.id===id)))return {ok:false,error:'Room move needs '+(r.w*r.h)+' clear floor tiles'};
 return interiorTransaction(()=>{r.x=toX;r.y=toY;for(const o of contents){o.x+=dx;o.y+=dy;}},650,'Room and furnishings relocated');}
 interiorRestore(old);return {ok:false,error:'Unknown selection'};
}
// Relocate real operational picking/packing stations without rebuilding employee or inventory records.
// Only idle, unassigned stations can be moved, avoiding stranded job locations.
function moveWarehouseStation(fromX,fromY,toX,toY){
 const t=tile(fromX,fromY),oldKey=K(fromX,fromY),newKey=K(toX,toY);
 if(!['pick','pack'].includes(t))return {ok:false,error:'Select a picking or packing workstation.'};
 if(!inside(toX,toY)||tile(toX,toY)!=='floor'||interiorOccupied(toX,toY)||constructionBlocked(toX,toY)||wallTile(toX,toY))return {ok:false,error:'Destination must be clear indoor floor.'};
 if(state.agents.some(a=>a.stationKey===oldKey&&a.kind!=='picker'&&a.kind!=='packer')||state.jobs.some(j=>j.kind==='retrieve'&&(j.pickStation===oldKey||j.packStation===oldKey))||state.agents.some(a=>a.stationKey===oldKey&&a.work)||state.agents.some(a=>a.work&&a.route?.some(p=>K(...p)===oldKey)))return {ok:false,error:'This workstation has assigned or in-progress jobs. Finish them first.'};
 if(window.DocklineFinance?.canInvest?.()===false)return {ok:false,error:'Construction suspended during receivership.'};
 const fee=1200;if(state.cash<fee)return {ok:false,error:'Need '+MONEY(fee)+' for relocation.'};
 const stationNumber=state.stationNumbers?.[t]?.[oldKey],roles=state.agents.filter(a=>a.stationKey===oldKey);
 // The old tile must not be on a currently occupied robot route.
 const oldPos=roles.map(a=>({a,x:a.x,y:a.y,route:a.route?JSON.parse(JSON.stringify(a.route)):null}));
 state.grid[fromY][fromX]='floor';state.grid[toY][toX]=t;
 for(const a of roles){a.x=toX;a.y=toY;a.route=[];}
 let valid=interiorConnectivity();
 if(!valid){state.grid[fromY][fromX]=t;state.grid[toY][toX]='floor';for(const p of oldPos){p.a.x=p.x;p.a.y=p.y;p.a.route=p.route;}return {ok:false,error:'New station blocks access or breaks a warehouse route.'};}
 ensureStationControl(state);
 if(stationNumber){state.stationNumbers[t][newKey]=stationNumber;delete state.stationNumbers[t][oldKey];}
 for(const a of roles)a.stationKey=newKey;
 state.cash-=fee;state.expenses+=fee;window.DocklineFinance?.tagCapex(fee,activeSiteId,'warehouse.station','Workstation relocation');
 log('Workstation relocated',t+' '+oldKey+' → '+newKey+' · '+MONEY(fee));selected=[toX,toY];save();render();return {ok:true,cost:fee};
}
function removeInteriorEntity(id){const v=interiorState(),o=v.objects.find(o=>o.id===id),r=v.rooms.find(r=>r.id===id);
 if(!o&&!r)return {ok:false,error:'Select an object or room first'};
 const old=interiorSnapshot();if(o)v.objects=v.objects.filter(e=>e.id!==id);else v.rooms=v.rooms.filter(e=>e.id!==id);
 if(!interiorConnectivity()){interiorRestore(old);return {ok:false,error:'Removing this door or room would break access routes.'};}
 // Demolition never reverses the completed building investment or research unlocks.
 const refund=o?Math.round(INTERIOR_CATALOG[o.type].price*.2):0;if(refund>0){state.cash+=refund;state.earned+=refund;window.DocklineFinance?.tagRevenue?.(refund,activeSiteId,'warehouse.salvage','Recovered interior furnishing value');}
 log('Interior demolition',`${o?INTERIOR_CATALOG[o.type].name:INTERIOR_ROOM[r.kind].name} removed${refund?' · salvage '+MONEY(refund):''}.`);
 selected=null;save();render();return {ok:true,refund};
}
function rotateInteriorEntity(id){const v=interiorState(),o=v.objects.find(o=>o.id===id),r=v.rooms.find(r=>r.id===id);if(!o&&!r)return false;if(r){const sides=['south','west','north','east'],previous=r.doorSide||'south';let found=false;for(let step=1;step<4;step++){r.doorSide=sides[(sides.indexOf(previous)+step)%4];if(interiorConnectivity()){found=true;break;}}if(!found){r.doorSide=previous;toast('All other door sides would disconnect room access.',true);return false;}log('Interior customization','Room door relocated to '+r.doorSide+' side');}else o.rotation=((o.rotation||0)+1)%4;save();render();return true;}
function interiorSelection(){if(!selected)return null;const [x,y]=selected;return interiorAt(x,y)||interiorRoomAt(x,y);}
function interiorSelectTool(name){interiorMoving=null;interiorStationMoving=null;state.tool='interior:'+name;renderTools();renderInteriorEditor();$('mapBadge').textContent='INTERIOR · '+(INTERIOR_CATALOG[name]?.name||INTERIOR_ROOM[name]?.name||name);}
function interiorBuildAt(x,y){let result;
 if(interiorStationMoving){result=moveWarehouseStation(...interiorStationMoving,x,y);if(result.ok){interiorStationMoving=null;state.tool='inspect';selected=[x,y];}}
 else if(interiorMoving){result=moveInteriorEntity(interiorMoving,x,y);if(result.ok){interiorMoving=null;state.tool='inspect';selected=[x,y];}}
 else if(state.tool==='interior:door'){result=replaceInteriorWall(x,y);}
 else {const kind=state.tool.split(':')[1];result=INTERIOR_ROOM[kind]?placeInteriorRoom(kind,x,y):placeInteriorObject(kind,x,y);}
 if(!result?.ok)toast(result?.error||'Construction failed',true);else{selected=[x,y];toast('Interior construction complete');}renderInteriorEditor();return result;
}
function renderInteriorEditor(){const root=$('interiorEditor');if(!root)return;const v=interiorState(),chosen=interiorSelection(),selectedStation=selected&&['pick','pack'].includes(tile(...selected))?selected:null;
 root.innerHTML=`<div id="architectureEditor"></div><p class="hint">Furnish rooms, drag furniture or place walls. Room sizes are adjustable; worker and cargo routes stay protected.</p><div class="architecture-room-size"><label>Room width <select id="groundRoomWidth">${Array.from({length:9},(_,i)=>i+4).map(n=>`<option value="${n}" ${groundRoomW===n?'selected':''}>${n} tiles</option>`).join('')}</select></label><label>Room depth <select id="groundRoomHeight">${Array.from({length:9},(_,i)=>i+4).map(n=>`<option value="${n}" ${groundRoomH===n?'selected':''}>${n} tiles</option>`).join('')}</select></label></div>
 <div class="interior-tools">${Object.entries(INTERIOR_ROOM).map(([k,c])=>`<button class="small ${state.tool==='interior:'+k?'selected':''}" data-interior-tool="${k}">${c.name}<small>${groundRoomW}×${groundRoomH} · ${MONEY(Math.round(ROOM_FITOUT*groundRoomW*groundRoomH/25)+(workplaceState()[k]?0:c.price))}</small></button>`).join('')}
 ${Object.entries(INTERIOR_CATALOG).map(([k,c])=>`<button class="small ${state.tool==='interior:'+k?'selected':''}" data-interior-tool="${k}">${c.symbol} ${c.name}<small>${MONEY(c.price)}</small></button>`).join('')}</div>
 <div class="interior-selection"><b>${chosen?(chosen.kind?INTERIOR_ROOM[chosen.kind]?.name:INTERIOR_CATALOG[chosen.type]?.name)+' #'+chosen.id:'Select interior furniture or a room with Inspect'}</b><p>${chosen?'Move, rotate or remove the selected item. Room moves retain contained furniture; Rotate changes the room entrance side.':'Doors are created by selecting a wall with the door tool.'}</p><div class="quick"><button class="small" id="interiorMove" ${!chosen?'disabled':''}>↔ Move</button><button class="small" id="interiorRotate" ${!chosen?'disabled':''}>↻ Rotate / door</button><button class="small bad" id="interiorDelete" ${!chosen?'disabled':''}>✕ Remove</button></div></div>
 <div class="interior-selection"><b>Operational workstations</b><p>To relocate a picking or packing station, Inspect an idle station, then choose a clear tile. Existing operators and station IDs follow the move. Relocation €1,200.</p><button class="small" id="moveWorkstation" ${!selectedStation?'disabled':''}>↔ Move selected pick/pack station</button></div>
 <div class="hint">${v.rooms.length}/12 rooms · ${v.objects.length} furniture/walls · All buildings accounted for in company finance</div>`;
 root.querySelector('#groundRoomWidth')?.addEventListener('change',e=>{groundRoomW=+e.target.value;renderInteriorEditor();});
 root.querySelector('#groundRoomHeight')?.addEventListener('change',e=>{groundRoomH=+e.target.value;renderInteriorEditor();});
 window.DocklineArchitecture?.renderPanel();
 root.querySelectorAll('[data-interior-tool]').forEach(b=>b.onclick=()=>interiorSelectTool(b.dataset.interiorTool));
 root.querySelector('#interiorMove')?.addEventListener('click',()=>{if(!chosen)return;interiorMoving=chosen.id;state.tool='interior:move';$('mapBadge').textContent='MOVE · choose empty floor destination';renderInteriorEditor();});
 root.querySelector('#interiorRotate')?.addEventListener('click',()=>chosen&&rotateInteriorEntity(chosen.id));
 root.querySelector('#moveWorkstation')?.addEventListener('click',()=>{if(!selectedStation)return;interiorMoving=null;interiorStationMoving=[...selectedStation];state.tool='interior:stationMove';$('mapBadge').textContent='STATION MOVE · choose clear floor';renderInteriorEditor();});
 root.querySelector('#interiorDelete')?.addEventListener('click',()=>{if(chosen){const r=removeInteriorEntity(chosen.id);if(!r.ok)toast(r.error,true);}});
}
function drawInterior(){const v=interiorState();
 const color={office:'#766fa0',breakRoom:'#458e7e',trainingCenter:'#427fa2'};
 for(const r of v.rooms){for(const [x,y] of interiorRoomCells(r)){const p=proj(x+.5,y+.5,1);ctx.fillStyle=color[r.kind]+'38';ctx.beginPath();ctx.ellipse(p[0],p[1],Math.max(3,14*camera.scale),Math.max(2,7*camera.scale),0,0,2*Math.PI);ctx.fill();}
 for(const [x,y] of interiorRoomCells(r)){const edge=x===r.x||x===r.x+r.w-1||y===r.y||y===r.y+r.h-1;if(!edge)continue;
 if(K(x,y)===K(...interiorDoor(r))){const p=proj(x+.5,y+.5,14);textLabel('DOOR',p[0],p[1],7,'#bbfbc6');continue;}
 isoBlock(x,y,24,'#6a8b9a','#b2cbd0','#496777');}
 const [cx,cy]=[r.x+Math.floor(r.w/2),r.y+Math.floor(r.h/2)];const p=proj(cx+.5,cy+.5,30);textLabel(INTERIOR_ROOM[r.kind].name.toUpperCase(),p[0],p[1]-12*camera.scale,9,'#effffe',true);
 // Built-in usable equipment stays inside the footprint and away from the central employee target.
 if(r.kind==='office'){if(!interiorAt(r.x+1,r.y+1))isoBlock(r.x+1,r.y+1,7,'#638397','#a2bac2','#405c72');if(!interiorAt(r.x+3,r.y+1))isoBlock(r.x+3,r.y+1,6,'#756a92','#b8a8cc','#534b73');}
 else if(r.kind==='breakRoom'){if(!interiorAt(r.x+1,r.y+1))isoBlock(r.x+1,r.y+1,5,'#668b78','#9ac6a6','#436d60');if(!interiorAt(r.x+3,r.y+2))isoBlock(r.x+3,r.y+2,5,'#95866a','#d6bfa0','#77634f');}
 else{if(!interiorAt(r.x+1,r.y+1))isoBlock(r.x+1,r.y+1,5,'#567fa2','#8cb0d2','#446180');if(!interiorAt(r.x+3,r.y+2))isoBlock(r.x+3,r.y+2,7,'#a19b85','#d2d4b0','#786f5a');}
 }
 for(const o of v.objects){const c={wall:['#638492','#9db7c5','#405b70',24],door:['#5a9b82','#b2ebc3','#47745c',12],desk:['#6a7e95','#a9baca','#495972',9],chair:['#597d89','#a2bfc5','#405560',6],table:['#957c5e','#d3b390','#6a5945',7],sofa:['#548b76','#8fbd9f','#3d6857',7],plant:['#3e8b65','#77b490','#31674e',12],workstation:['#537baa','#87c4df','#355d7c',13]}[o.type];if(!c)continue;
 isoBlock(o.x,o.y,c[3],c[0],c[1],c[2]);const p=proj(o.x+.5,o.y+.5,c[3]+10);if(camera.scale>.62)textLabel(INTERIOR_CATALOG[o.type].symbol+(['↑','→','↓','←'][o.rotation||0]),p[0],p[1],8,'#f1fdff');
 }
 if(selected){const item=interiorSelection();if(item){const p=proj(selected[0]+.5,selected[1]+.5,38);textLabel('✥ EDIT '+item.id,p[0],p[1]-11*camera.scale,9,'#f6ff8d',true);}}
 if(interiorGhost&&state.tool.startsWith('interior:')){const [x,y]=interiorGhost;const kind=state.tool.split(':')[1],isRoom=!!INTERIOR_ROOM[kind];const rect=isRoom?{w:groundRoomW,h:groundRoomH}:{w:1,h:1};for(let dy=0;dy<rect.h;dy++)for(let dx=0;dx<rect.w;dx++){if(!inside(x+dx,y+dy))continue;const p=proj(x+dx+.5,y+dy+.5,8);ctx.fillStyle='#b1f5bd44';ctx.beginPath();ctx.ellipse(p[0],p[1],12*camera.scale,6*camera.scale,0,0,2*Math.PI);ctx.fill();}}
}
const LIFE_SOCIAL_SECONDS=90;
function lifeRoom(kind){
 const built=interiorState().rooms.find(r=>r.kind===kind);if(built)return [built.x+Math.floor(built.w/2),built.y+Math.floor(built.h/2)];
 const w=workplaceState();if(kind==='breakRoom'&&!w.breakRoom||kind==='trainingCenter'&&!w.trainingCenter||kind==='office'&&!w.office)return null;
 const floors=[];
 for(let y=2;y<state.h-2;y++)for(let x=2;x<state.w-2;x++){
  if(tile(x,y)!=='floor')continue;
  // A three-wide decorative room footprint; only floor tiles are occupied visually.
  const footprint=[[x,y],[x+1,y],[x-1,y],[x,y+1],[x,y-1]];
  if(!footprint.every(p=>tile(...p)==='floor'))continue;
  const desired=kind==='breakRoom'?[3,state.h-4]:kind==='trainingCenter'?[state.w-4,state.h-4]:[state.w-4,3];
  const dist=Math.abs(x-desired[0])+Math.abs(y-desired[1]);floors.push({p:[x,y],score:dist});
 }
 floors.sort((a,b)=>a.score-b.score);return floors[0]?.p||all('floor')[0]||null;
}
function lifeEntry(){const docks=all('inbound');for(const dock of docks){for(const p of nbr(...dock))if(tile(...p)==='floor'&&path(p,lifeRoom('office')||p,'worker'))return p;}
 return all('floor')[0]||[1,1];}
function lifePosition(a){const h=employeeDefaults(a),l=h?.life;return l&&Number.isFinite(l.x)&&Number.isFinite(l.y)&&l.transit?[l.x,l.y]:[a.x,a.y];}
function lifeTarget(a){
 const h=employeeDefaults(a),l=h.life;
 if(a.work)return {kind:'work',target:[a.x,a.y]};
 if(h.safetyRemaining>0)return {kind:'work',target:[a.x,a.y]};
 if(h.training)return {kind:'training',target:lifeRoom('trainingCenter')};
 if(h.breakRemaining>0)return {kind:'break',target:lifeRoom('breakRoom')};
 if(l.handoverRemaining>0)return {kind:'handover',target:lifeRoom('office')};
 if(l.socialRemaining>0)return {kind:'social',target:lifeRoom('office')||lifeRoom('breakRoom')};
 if(!shiftActive(a))return {kind:'offShift',target:lifeEntry()};
 return {kind:'work',target:[a.x,a.y]};
}
function lifeFollow(l,destination,dt){
 // Travel route is a physical grid path, not a canvas straight-line teleport.
 if(!l.route?.length||K(...l.route[l.route.length-1])!==K(...destination)){
  const start=[Math.round(l.x),Math.round(l.y)];
  const route=path(start,destination,'worker');
  if(!route)return false;l.route=route.slice(1);
 }
 let remaining=dt*.95;
 while(remaining>0&&l.route.length){const p=l.route[0],dx=p[0]-l.x,dy=p[1]-l.y,dist=Math.hypot(dx,dy);
  if(dist<=remaining+.0001){l.x=p[0];l.y=p[1];remaining-=dist;l.route.shift();}
  else {l.x+=dx/dist*remaining;l.y+=dy/dist*remaining;remaining=0;}
 }
 return l.route.length===0;
}
function lifeEvent(name,detail){const w=workplaceState(),list=name==='handover'?w.life.handovers:w.life.conversations;
 list.unshift({day:state.day,time:Math.floor(state.time/HOUR),detail});if(list.length>16)list.length=16;
}
function lifeTick(dt){
 const w=workplaceState();
 for(const a of state.agents){if(!isHuman(a))continue;if(employeeDefaults(a).maintenance226||employeeDefaults(a).maintenance230)continue;if(window.DocklineArchitecture?.isVisiting(a.id))continue;
  const h=employeeDefaults(a),l=h.life,current=shiftActive(a);
  if(l.lastShift===undefined)l.lastShift=current;
  else if(l.lastShift!==current){
   const former=l.lastShift;l.lastShift=current;
   if(!a.work){l.handoverRemaining=Math.max(l.handoverRemaining||0,35);}
   const detail=`Employee #${a.id} ${former?'signed off':'reported for duty'} (${h.shift} shift).`;
   lifeEvent('handover',detail);
   if(w.life.handovers.length<=5)log('Shift handover',detail);
  }
  if(a.work){l.transit=false;l.kind='work';l.route=[];l.x=a.x;l.y=a.y;continue;}
  const desired=lifeTarget(a),goal=desired.target;
  if(!goal){l.transit=false;l.kind='work';l.route=[];continue;}
  const from=l.transit&&Number.isFinite(l.x)&&Number.isFinite(l.y)?[l.x,l.y]:[a.x,a.y];
  const shouldMove=desired.kind!=='work'||l.transit;
  if(!shouldMove){l.kind='work';continue;}
  if(!l.transit){l.x=from[0];l.y=from[1];l.route=[];l.transit=true;}
  if(l.kind!==desired.kind){l.route=[];l.kind=desired.kind;}
  const arrived=lifeFollow(l,goal,dt);
  // Handover and conversation clocks begin after reaching a facility, not while walking there.
  if((arrived||!lifeRoom('office'))&&l.handoverRemaining>0)l.handoverRemaining=Math.max(0,l.handoverRemaining-dt);
  if(arrived&&l.socialRemaining>0)l.socialRemaining=Math.max(0,l.socialRemaining-dt);
  if(arrived&&desired.kind==='work'){
   l.transit=false;l.route=[];l.kind='work';l.x=a.x;l.y=a.y;
  }else if(arrived&&!l.arrived){l.arrived=true;if(['break','training','handover','social'].includes(desired.kind))w.life.totalVisits++;}
  else if(!arrived)l.arrived=false;
 }
 // A short voluntary conversation, only with people whose existing work is not interrupted.
 w.life.socialClock+=dt;
 if(w.life.socialClock>=HOUR*.5){w.life.socialClock%=HOUR*.5;
  const room=lifeRoom('office')||lifeRoom('breakRoom');
  if(room&&!state.jobs.some(j=>j.agentId==null)){const eligible=state.agents.filter(a=>isHuman(a)&&!a.work&&shiftActive(a)&&!employeeDefaults(a).training&&employeeDefaults(a).breakRemaining<=0&&employeeDefaults(a).safetyRemaining<=0&&!employeeDefaults(a).life.transit&&!employeeDefaults(a).life.socialRemaining);
   if(eligible.length>=2){const p=eligible.slice(0,2);for(const a of p)employeeDefaults(a).life.socialRemaining=LIFE_SOCIAL_SECONDS;
    const topics=['handoff priorities','stock locations','equipment safety','shift workload','automation performance'];
    lifeEvent('conversation',`#${p[0].id} and #${p[1].id} discussed ${topics[(state.day+p[0].id+p[1].id)%topics.length]}.`);
    p.forEach(a=>employeeDefaults(a).morale=cap(employeeDefaults(a).morale+1,10,100));
   }
  }
 }
 // Supervisors visibly visit departments on physical traversable routes.
 for(const sup of w.supervisors){
  if(!sup.patrol||typeof sup.patrol!=='object')sup.patrol={x:NaN,y:NaN,index:0,route:[],visits:0};
  const t=sup.patrol;const stops=[lifeRoom('office'),all('inbound')[0],all('sort')[0],all('pick')[0],all('pack')[0]].filter(Boolean);
  if(!stops.length)continue;
  if(!Number.isFinite(t.x)||!Number.isFinite(t.y)){t.x=stops[0][0];t.y=stops[0][1];}
  const destination=stops[t.index%stops.length],arrived=lifeFollow(t,destination,dt*.72);
  if(arrived){t.hold=(t.hold||0)+dt;if(t.hold>=12){t.hold=0;t.index=(t.index+1)%stops.length;t.route=[];t.visits++;w.life.totalPatrols++;}}
 }
}
function visitLifeFacility(id,kind){const a=state.agents.find(a=>a.id===+id&&isHuman(a));if(!a||a.work||!shiftActive(a)||!['social','break'].includes(kind))return false;
 const h=employeeDefaults(a);if(h.training||h.safetyRemaining>0)return false;
 if(kind==='social'){if(!lifeRoom('office')&&!lifeRoom('breakRoom'))return false;h.life.socialRemaining=LIFE_SOCIAL_SECONDS;}
 else{if(!lifeRoom('breakRoom'))return false;h.breakRemaining=HOUR*.5;}
 save();renderWorkers();return true;
}
function lifeMetrics(){const w=workplaceState();return {handovers:w.life.handovers.length,conversations:w.life.conversations.length,visits:w.life.totalVisits,patrols:w.life.totalPatrols,walking:state.agents.filter(a=>isHuman(a)&&employeeDefaults(a).life.transit).length};}
function drawRoomFurniture(kind,pos){if(!pos)return;
 const [x,y]=pos,styles={breakRoom:['#518e80','#87d2b5'],trainingCenter:['#5479ac','#91bde7'],office:['#736ca0','#b8b0e4']},[c,light]=styles[kind];
 // Floor boundary and furniture occupy a 3x3 walkable area without changing map collision.
 for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
  if(tile(x+dx,y+dy)!=='floor')continue;
  const p=proj(x+dx+.5,y+dy+.5,2);ctx.fillStyle=c+'88';ctx.beginPath();ctx.ellipse(p[0],p[1],Math.max(6,14*camera.scale),Math.max(4,7*camera.scale),0,0,Math.PI*2);ctx.fill();
 }
 if(kind==='breakRoom'){
  isoBlock(x-1,y,6,'#b6a281','#d8c4a2','#806d56');isoBlock(x+1,y,5,'#618c7d','#82b6a2','#4c6459');
  const p=proj(x+.5,y+.5,13);ctx.fillStyle='#dffbda';ctx.fillRect(p[0]-7*camera.scale,p[1]-3*camera.scale,14*camera.scale,5*camera.scale);
 }else if(kind==='trainingCenter'){
  isoBlock(x-1,y,8,'#477da1','#82aec6','#345c7a');isoBlock(x+1,y,9,'#c0c6a4','#d9dbc3','#8e967e');
  const p=proj(x+.5,y+.5,12);textLabel('CLASS',p[0],p[1]-9*camera.scale,8,'#e7f9ff');
 }else{
  isoBlock(x-1,y,9,'#6e7b93','#aab5c5','#4d586d');isoBlock(x+1,y,6,'#a98369','#dbb28b','#775944');
  const p=proj(x+.5,y+.5,12);textLabel('HQ',p[0],p[1]-9*camera.scale,9,'#e7e3ff');
 }
 const label={breakRoom:'☕ LOUNGE',trainingCenter:'🎓 TRAINING',office:'🏢 OFFICE'}[kind];
 const [px,py]=proj(x+.5,y+.5,32);textLabel(label,px,py-18*camera.scale,10,light,true);
}
function drawPatrols(){const w=workplaceState();for(const sup of w.supervisors){const t=sup.patrol;if(!t||!Number.isFinite(t.x)||!Number.isFinite(t.y))continue;
 const p=proj(t.x+.5,t.y+.5),k=camera.scale;circ(p[0],p[1]+4*k,10,'#0a2637aa');seg([p[0],p[1]-14*k],[p[0],p[1]-3*k],'#bd8ff4',5*k);circ(p[0],p[1]-19*k,5*k,'#f0ceab');seg([p[0]-2*k,p[1]-3*k],[p[0]-5*k,p[1]+5*k],'#9b8be0',2*k);seg([p[0]+2*k,p[1]-3*k],[p[0]+5*k,p[1]+5*k],'#9b8be0',2*k);textLabel('SUP · '+sup.specialty,p[0],p[1]-29*k,9,'#e8d3ff');
 }}
function agentKinds(){return {handlers:state.agents.filter(a=>a.kind==='worker').length,packers:state.agents.filter(a=>a.kind==='packer').length,pickers:state.agents.filter(a=>a.kind==='picker').length,packbots:state.agents.filter(a=>a.kind==='packbot').length,agvs:state.agents.filter(a=>a.kind==='agv').length,lifts:state.agents.filter(a=>a.kind==='lift').length};}
function transportLeg(from,to,service=1,stage='inbound'){
 if(!from||!to)return null;
 const roles=[];
 if(path(from,to,'worker'))roles.push('worker');
 if(path(from,to,'agv'))roles.push('agv');
 if(!roles.length)return null;
 return {role:roles[0],roles,stage,from,to,service};
}
function relocationLegs372(j){
 const b=state.boxes.find(x=>x.id===j.boxId);
 if(!b?.relocation372||!validRackLocation(b.location)||!validRackLocation(b.target)||!Array.isArray(j.sourceAccess)||!Array.isArray(j.destAccess))return [];
 const from=j.sourceAccess,to=j.destAccess,kind=b.location.level>4?'lift':'worker';
 const haul=transportLeg(from,to,1.1,'inbound');
 if(!haul)return [];
 return [{role:kind,roles:[kind],stage:'inbound',from,to:from,service:kind==='lift'?3.2:1.8},haul,{role:'worker',roles:['worker'],stage:'inbound',from:to,to,service:1.8}];
}
function startRelocation372(id,k,l,c,internal=false){
 if(dl369ImportBusy||(!internal&&dl369FastForwardBusy)||state.jobs.some(j=>j.kind==='relocate372'))return false;
 const b=state.boxes.find(x=>x.id===id);
 if(!b||b.status!=='stored'||b.unknown||b.isPickPackage||b.orderId!=null||b.target||!validRackLocation(b.location)||b.location.level<=2||b.location.rack===k||![1,2].includes(l)||!COL_CAP[c]||!state.racks[k]||state.racks[k].levels<l||freeAt(k,l)<=0||freeAt(k,l,c)<=0||!Number.isFinite(b.gross)||b.gross>WEIGHT_CAP||state.jobs.some(j=>j.boxId===id))return false;
 const source=b.location.rack;
 if(cacheOwner(source)||cacheOwner(k)||state.jobs.some(j=>{const x=state.boxes.find(b=>b.id===j.boxId);return x&&[x.location?.rack,x.target?.rack].some(r=>r===source||r===k);}))return false;
 const origin=all('sort')[0],from=rackHandoff(source,origin,b.location.level>4),to=rackHandoff(k,from,false);
 if(!from||!to||!transportLeg(from,to,1.1,'inbound'))return false;
 b.target={rack:k,level:l,column:c};b.relocation372=true;b.status='reserved';b.cacheRack=source;
 const job={id:state.nextId++,kind:'relocate372',boxId:b.id,step:0,agentId:null,sourceAccess:from.slice(),destAccess:to.slice(),created373:gameTimeAbsolute(),lastProgress373:gameTimeAbsolute(),automatic373:internal};state.jobs.push(job);
 window.DocklineReplenishment?.record(state,job,b,'scheduled',gameTimeAbsolute());
 log('Replenishment scheduled',`Carton #${b.id}: ${addr(b.location)} to ${addr(b.target)}.`);if(!internal){save();render();}return true;
}
function cancelRelocation373(id){
 if(dl369FastForwardBusy||dl369ImportBusy)return false;
 const j=state.jobs.find(x=>x.kind==='relocate372'&&x.id===id),b=j&&state.boxes.find(x=>x.id===j.boxId);
 if(!j||!b?.relocation372||b.status!=='reserved'||j.step!==0||j.agentId!=null||state.agents.some(a=>a.work===j.id)||j.everAssigned373)return false;
 window.DocklineReplenishment?.record(state,j,b,'cancelled',gameTimeAbsolute());
 b.status='stored';b.target=null;b.cacheRack=null;delete b.relocation372;state.jobs=state.jobs.filter(x=>x!==j);
 window.DocklineReplenishment?.delay(state,gameTimeAbsolute()+60);save();render();return true;
}
function jobLegs(j){
 if(j.kind==='relocate372')return relocationLegs372(j);
 if(j.kind==='liftPark'||j.kind==='agvPark')return [{role:j.kind==='liftPark'?'lift':'agv',roles:[j.kind==='liftPark'?'lift':'agv'],stage:'audit',from:j.from,to:j.to,service:.01}];
 if(j.kind==='auditProcess'){
  const audit=auditJobForMove(j);if(!audit||audit.phase!=='processing'||!audit.manual||!audit.station)return [];
  const pos=audit.station.split(',').map(Number);
  return [{role:'worker',roles:['worker'],stage:'audit',from:pos,to:pos,service:audit.duration}];
 }
 if(j.kind==='auditCarry'){
  const audit=auditJobForMove(j),b=state.boxes.find(b=>b.id===j.boxId);
  if(!audit||!b?.location||!audit.station||audit.station==='queued')return [];
  const station=audit.station.split(',').map(Number),loc=b.location;
  const access=accessPath(loc.rack,'agv',station)||accessPath(loc.rack,'worker',station);
  if(!access)return [];
  const high=loc.level>4;
  const shelf={role:high?'lift':'worker',roles:[high?'lift':'worker'],stage:'audit',from:access,to:access,service:high?3.2:1.8};
  const inbound=transportLeg(access,station,1.1,'audit'),outbound=transportLeg(station,access,1.1,'audit');
  if(j.direction==='in')return inbound?[shelf,inbound]:[];
  return outbound?[outbound,shelf]:[];
 }
 if(j.kind==='dockUnload'||j.kind==='dockLoad'){
  const leg=makeDockAction(j,'worker');return leg?[leg]:[];
 }
 if(j.kind==='crossOut'){
  const pick=j.pickStation?stationPosition(j.pickStation):all('pick')[0],out=all('outbound')[0];
  const leg=transportLeg(pick,out,1.2,'outbound');return leg?[leg]:[];
 }
 if(j.kind==='crossPackage'){
  const dock=j.fromDock?.split(',').map(Number),pack=j.packStation?stationPosition(j.packStation):all('pack')[0],out=all('outbound')[0];
  if(!dock||!pack||!out)return [];
  const delivery=transportLeg(dock,pack,1.1,'inbound');
  const packing={role:'packer',roles:['packer','packbot','packMachine'],stage:'packing',stationKey:K(...pack),from:pack,to:pack,service:2.4};
  const dispatch=transportLeg(pack,out,1.0,'outbound');
  return delivery&&dispatch?[delivery,packing,dispatch]:[];
 }
 if(j.kind==='receive'){
  const b=state.boxes.find(x=>x.id===j.boxId);
  const dock=(b?.inboundDock||state.deliveries.find(d=>d.id===b?.deliveryId)?.dock||'').split(',').map(Number);
  const scale=b?.scaleLocation|| (b?.scaleTarget?b.scaleTarget.split(',').map(Number):null) ||nearestScale(dock);
  if(!scale||!path(dock,scale,'worker'))return [];
  return [{role:'worker',roles:['worker'],stage:'inbound',from:dock,to:scale,service:.9}];
 }
 if(j.kind==='liftTest'){
  const p=accessPath(j.rack,'lift',all('sort')[0]||[4,11]);
  return p?[{role:'lift',roles:['lift'],stage:'picking',from:p,to:p,service:5.2}]:[];
 }
 const b=state.boxes.find(x=>x.id===j.boxId);
 if(!b)return [];
 const loc=j.kind==='putaway'?b.target:(j.flow===4&&j.pickLocation?j.pickLocation:b.location);
 if(!loc)return [];
 if(j.kind==='return'){
  const pick=j.pickStation?stationPosition(j.pickStation):all('pick')[0];if(!pick)return [];
  const high=loc.level>4;
  const access=rackHandoff(loc.rack,pick,high);
  if(!access)return [];
  const haul=transportLeg(pick,access,1.1,'picking');if(!haul)return [];
  return [haul,{role:high?'lift':'worker',roles:[high?'lift':'worker'],stage:'picking',from:access,to:access,service:high?3.2:1.8}];
 }
 const high=loc.level>4,sort=b.scaleLocation||all('sort')[0],pick=j.pickStation?stationPosition(j.pickStation):all('pick')[0],pack=j.packStation?stationPosition(j.packStation):all('pack')[0],outbound=all('outbound')[0];
 if(!sort||!pick||(!pack&&!(j.kind==='retrieve'&&state.orders.some(o=>o.id===b.orderId&&o.crossPackSiteId))))return [];
 const dock=(b.inboundDock||state.deliveries.find(d=>d.id===b.deliveryId)?.dock||K(...all('inbound')[0])).split(',').map(Number);
 const origin=j.kind==='retrieve'?pick:sort;
 // Select a handoff reachable by BOTH sides of the operation. An AGV-only
 // candidate used to win over the worker/lift even if the shelf operator
 // could never reach it; jobs then stayed queued indefinitely.
 const access=rackHandoff(loc.rack,origin,high);
 if(!access)return [];
 const stack={role:high?'lift':'worker',roles:[high?'lift':'worker'],stage:'inbound',from:access,to:access,service:high?3.2:1.8};
 if(j.kind==='putaway'){
  const inbound=transportLeg(dock,sort,1.2,'inbound');
  const transfer=transportLeg(sort,access,1.1,'inbound');
  if(!transfer)return [];
  if(j.flow===2){if(!inbound)return [];return [inbound,transfer,stack];}
  return [transfer,stack]; // old v5.4 jobs retain their exact steps
 }
 const retrieve={role:high?'lift':'worker',roles:[high?'lift':'worker'],stage:'picking',from:access,to:access,service:high?2.2:1.4};
 const haul=transportLeg(access,pick,1.0,'picking');
 if(!haul)return [];
 const packing={role:'packer',roles:['packer','packbot','packMachine'],stage:'packing',stationKey:K(...pack),from:pack,to:pack,service:2.4};
 if(j.flow===4){
  const picking={role:'picker',roles:['picker','pickArm'],stage:'picking',stationKey:K(...pick),from:pick,to:pick,service:1.3+.4*(j.pickQty||1)};
  if(state.orders.some(o=>o.id===b.orderId&&o.crossPackSiteId))return [retrieve,haul,picking];
  const transfer=transportLeg(pick,pack,.8,'packing');if(!transfer)return [];
  const packAtStation={role:'packer',roles:['packer','packbot','packMachine'],stage:'packing',stationKey:K(...pack),from:pack,to:pack,service:2.4};
  const dispatch=transportLeg(pack,outbound,1.0,'outbound');
  if(!dispatch)return [];return [retrieve,haul,picking,transfer,packAtStation,dispatch];
 }
 if(j.flow===3){
  const transfer=transportLeg(pick,pack,.8,'packing');if(!transfer)return [];
  const packAtStation={role:'packer',roles:['packer','packbot','packMachine'],stage:'packing',stationKey:K(...pack),from:pack,to:pack,service:2.4};
  const dispatch=transportLeg(pack,outbound,1.0,'outbound');
  if(!dispatch)return [];return [retrieve,haul,transfer,packAtStation,dispatch];
 }
 if(j.flow!==2)return [retrieve,haul,packing];
 const dispatch=transportLeg(pack,outbound,1.0,'outbound');
 if(!dispatch)return [];
 return [retrieve,haul,packing,dispatch];
}
function jobReady(j){if(j.kind==='liftTest'||j.kind==='liftPark'||j.kind==='agvPark')return true;
 if(j.kind==='auditProcess')return auditJobForMove(j)?.phase==='processing';
 if(j.kind==='auditCarry'){const a=auditJobForMove(j),b=state.boxes.find(b=>b.id===j.boxId);return !!(a&&b&&b.location&&['collecting','returning'].includes(a.phase));}
 if(j.kind==='dockUnload'||j.kind==='dockLoad')return !!(makeDockAction(j,'worker')||(j.kind==='dockUnload'&&makeDockAction(j,'forklift')));let b=state.boxes.find(x=>x.id===j.boxId);if(!b)return false;if(j.kind==='relocate372')return !j.recoveryHold373&&b.relocation372===true&&['reserved','lowered'].includes(b.status)&&j.step>=0&&j.step<3;if(j.kind==='receive')return b.status==='dock'||b.status==='forkdrop'||b.status==='toScale';if(j.kind==='crossOut')return b.status==='crossPicked';if(j.kind==='crossPackage')return ['crossDock','atPack','packing'].includes(b.status);if(j.kind==='putaway')return ['assigned','moving','cached'].includes(b.status);if(j.kind==='return')return ['returning','returnCached'].includes(b.status);return ['reserved','retrieving','lowered','atPick','atPack','packing'].includes(b.status);}
function dockHasLocalWork(k){
 if(!k)return false;
 if(state.deliveries.some(d=>d.dock===k&&
   state.vehicles.some(v=>v.kind==='inbound'&&v.deliveryId===d.id&&v.phase==='parked')&&
   deliveryBoxes(d).some(b=>b.status==='truck')))return true;
 return state.boxes.some(b=>b.inboundDock===k&&b.status==='dock');
}
function canHelpDock(a,dock){
 if(a.homeDock===dock||!dockHasLocalWork(a.homeDock))return true;
 // v3.3.9: An automatically allocated handler may cover another dock if
 // their own dock has no READY, UNASSIGNED native receiving work. A parked
 // truck whose only job is already owned by a forklift must not strand an
 // eligible replacement during overlapping breaks or shift turnover.
 // Player-chosen manual preferences retain the previous local-work priority.
 if(a.manualDock330)return false;
 const local=a.homeDock;
 return !state.jobs.some(j=>{
  if(j.agentId!=null||!jobReady(j))return false;
  // v3.3.9: A conveyor-reserved receive job cannot be performed by a
  // handler: native assignment explicitly skips forklift drop cartons and
  // inbound docks linked to a conveyor.  It is not home-dock HANDLER work.
  // Do not strand a borrowed replacement while that mechanical job waits.
  if(j.kind==='receive'){
   const b=state.boxes.find(b=>b.id===j.boxId);
   if(!b||b.inboundDock!==local||b.status==='forkdrop')return false;
   if(conveyorPath(local.split(',').map(Number)))return false;
   return true;
  }
  // Real local unloading remains protected: a returned worker can unload
  // this original truck cargo, even if the forklift is occupied elsewhere.
  return j.kind==='dockUnload'&&state.deliveries.some(d=>d.id===j.deliveryId&&d.dock===local)&&!!makeDockAction(j,'worker');
 });
}
function chooseAgentForLeg(j,leg,b){
 const stage=leg.stage||'inbound',rate=state.robotTarget[stage]??(stage==='audit'?75:25);
 const counts=state.robotStats[stage]||{robot:0,human:0};
 const attempted=state.robotPolicyCursor[stage]||0; // count only robot-eligible work, not mandatory workers or lifts
 const wantsRobot=(attempted%4)<Math.round(rate/25);
 const humanRoles=leg.roles.filter(r=>['worker','picker','packer'].includes(r));
 const robotRoles=leg.roles.filter(r=>['agv','lift','packbot','packMachine','pickArm'].includes(r));
 // A big lift is compulsory above level 4; a handler cannot safely substitute.
 // 100% is strict for switchable transport/packing legs; compulsory shelf retrieval stays human/lift.
 // At 0%, similarly keep AGVs off eligible legs. Intermediate targets permit fallback.
 const switchable=humanRoles.length>0&&robotRoles.length>0;
 const candidates=switchable&&rate===100?robotRoles:switchable&&rate===0?humanRoles:(wantsRobot?[...robotRoles,...humanRoles]:[...humanRoles,...robotRoles]);
 let selected=null;
 for(const role of candidates){
  if(!state.agents.some(a=>a.kind===role&&!a.work&&!a.trafficYield&&staffAvailable(a)&&!(a.kind==='pickArm'&&!automationState().enabled)&&!(a.kind==='agv'&&a.chargeMode)&&!window.DocklineIncidents?.blockedRobot(activeSiteId,a.id)))continue;
  const available=state.agents.filter(a=>a.kind===role&&!a.work&&!a.trafficYield&&staffAvailable(a) &&!(a.kind==='pickArm'&&!automationState().enabled)&&!(a.kind==='agv'&&a.chargeMode)&&!window.DocklineIncidents?.blockedRobot(activeSiteId,a.id) &&
   (!(role==='worker'&&(j.kind==='receive'||(j.kind==='putaway'&&j.flow===2&&j.step===0)))||!b?.inboundDock||canHelpDock(a,b.inboundDock)) && (!['picker','packer','packMachine','packbot','pickArm'].includes(role)||!!leg.stationKey&&a.stationKey===leg.stationKey));
  for(const a of available){
   if(window.DocklineTaskRecovery?.excluded(j,a,gameTimeAbsolute()))continue;
   const route=path([a.x,a.y],leg.from,a.kind);
   const loadedRoute=route&&path(leg.from,leg.to,a.kind);if(!route||!loadedRoute)continue;
   if(role==='agv'&&window.DocklineEnergy382?.enabled(state)&&automationState().enabled){
    const returns=all('charge').filter(p=>window.DocklineEquipment229?.healthy?.('charge',K(...p))!==false).map(p=>path(leg.to,p,'agv')).filter(Boolean);
    if(!window.DocklineEnergy382.eligible(a,route,loadedRoute,returns,.16/(1+.25*rdLevel('battery'))))continue;
   }
   const focus=employeeDefaults(a)?.focus||'balanced';const bonus=role==='worker'?(stage==='inbound'&&focus==='inbound'||['outbound','picking','packing'].includes(stage)&&focus==='outbound'?-3:focus==='balanced'?0:2):0;const nativeScore=route.length/Math.max(.5,staffEfficiency(a,stage))+bonus;
   const fleet=window.DocklineFleet381,optimized=fleet?.enabled(state)&&['agv','lift','packbot'].includes(role);
   const score=optimized?fleet.score(state,a,route,loadedRoute,rdRobotSpeed(a)*(window.DocklineIncidents?.robotFactor(activeSiteId,a)??1),leg.service,gameTimeAbsolute()):nativeScore;
   if(!selected||score<selected.score)selected={a,route,role,score,nativeScore,optimized};
  }
  if(selected)return selected; // stage policy picks preference, then fallback
 }
 return null;
}
// v3.1.9: check native job-agent ownership; never create substitute cargo,
// revive a settled job, or take over supplier/manual ownership.
function dl314ReconcileWorkerJobs(){
 const agents=new Map(state.agents.map(a=>[a.id,a]));
 const jobs=new Map(state.jobs.map(j=>[j.id,j]));
 const boxIds=new Set(state.boxes.map(b=>b.id));
 const deliveryIds317=new Set(state.deliveries.map(d=>d.id));
 const orderIds317=new Set(state.orders.map(o=>o.id));
 const deliveryById319=new Map(state.deliveries.map(d=>[d.id,d]));
 const orderById319=new Map(state.orders.map(o=>[o.id,o]));
 const cargoById319=new Map(state.boxes.map(b=>[b.id,b]));
 let released=0,unreserved=0,orphaned=0;
 for(const j of [...state.jobs]){
  if(j.kind==='supplierPallet')continue; // its own dispatcher owns custody
  if((j.kind==='dockUnload'&&!deliveryIds317.has(j.deliveryId)) ||
     (j.kind==='dockLoad'&&!orderIds317.has(j.orderId))){
   const agent=agents.get(j.agentId);
   if(agent?.work===j.id){idleAgent(agent);released++;}
   state.jobs=state.jobs.filter(x=>x!==j);jobs.delete(j.id);orphaned++;continue;
  }
  // v3.1.9: a completed dock operation may persist in an interrupted queue
  // even though its parent record still exists. Retire, never replay/payout.
  const delivery319=j.kind==='dockUnload'?deliveryById319.get(j.deliveryId):null;
  const order319=j.kind==='dockLoad'?orderById319.get(j.orderId):null;
  const noCargo319=delivery319&&!delivery319.boxIds.some(id=>cargoById319.get(id)?.status==='truck');
  const alreadyShipped319=order319&&Number.isFinite(order319.qty)&&order319.qty>0&&order319.shipped>=order319.qty;
  if(noCargo319||alreadyShipped319){
   const agent=agents.get(j.agentId);
   if(agent?.work===j.id){idleAgent(agent);released++;}
   state.jobs=state.jobs.filter(x=>x!==j);jobs.delete(j.id);orphaned++;continue;
  }
  // A missing original box must never pass through finishLeg / settlement.
  if(j.boxId!=null&&!boxIds.has(j.boxId)){
   const agent=agents.get(j.agentId);
   if(agent?.work===j.id){idleAgent(agent);released++;}
   const carrier=agents.get(j.waitingCarrierId);
   if(carrier?.work===j.id&&carrier!==agent){idleAgent(carrier);released++;}
   state.jobs=state.jobs.filter(x=>x!==j);jobs.delete(j.id);orphaned++;
   continue;
  }
  if(j.waitingCarrierId!=null){
   const carrier=agents.get(j.waitingCarrierId);
   if(!carrier||carrier.work!==j.id||carrier.phase!=='waitingPick'){
    delete j.waitingCarrierId;delete j.waitingCartonId;unreserved++;
   }
  }
  if(j.agentId!=null){
   const owner=agents.get(j.agentId);
   // v3.3.9: a restored manual forklift cannot also own an unrelated
   // automated unloading reservation. Preserve its actual manual job, if
   // proven, and reopen only the conflicting native dock assignment.
   const manualClaim337=owner?.kind==='forklift'&&owner.manual250&&Number(owner.manual250.jobId)===j.id;
   if(manualClaim337&&owner.work!==j.id)owner.work=j.id;
   const manualConflict337=owner?.kind==='forklift'&&owner.manual250&&Number(owner.manual250.jobId)!==j.id;
   if(!owner||owner.work!==j.id||manualConflict337){
    if(j.kind==='relocate372'&&j.step===1){j.recoveryHold373=true;window.DocklineReplenishment?.record(state,j,cargoById319.get(j.boxId),'recovery-hold',gameTimeAbsolute());}
    if(manualConflict337&&owner.work===j.id){
     const manualJob=jobs.get(Number(owner.manual250.jobId));
     owner.work=manualJob?.agentId===owner.id?manualJob.id:null;
    }
    j.agentId=null;j.activeRole=null;j.activeStage=null;j.activeStation=null;
    j.dropPoint=null;j.dropReserved=0;
    // A missing manual packer cannot retain the station reservation.
    if(j.manualPack257){delete j.manualPack257;j.packing257AutoRequested=true;}
    if(j.phase==='manual250')j.phase='queued';
    unreserved++;
   }
  }
 }
 // v3.4.4: Interrupted imports can contain TWO fully reciprocal worker/job
 // reservations for ONE physical picking/packing station. The normal native
 // dispatcher enforces station exclusivity only for NEW claims. Preserve the
 // confirmed manual pack job first, then an already-servicing job, then the
 // lowest original job ID. Requeue only competing automatic station claims;
 // never fabricate cargo, change a job step or perform financial settlement.
 const stationClaims344=new Map();
 const candidates344=state.jobs.filter(j=>j.agentId!=null&&j.activeStage!=null&&j.activeStation!=null)
  .sort((x,y)=>{
   const priority=j=>{const a=agents.get(j.agentId);
    return j.manualPack257&&a?.phase==='manualPacking257'?0:a?.phase==='service'?1:2;};
   return priority(x)-priority(y)||x.id-y.id;
  });
 for(const j of candidates344){
  const a=agents.get(j.agentId);
  if(!a||a.work!==j.id)continue;
  const leg=jobLegs(j)[j.step];
  if(!leg?.stationKey||leg.stationKey!==j.activeStation||leg.stage!==j.activeStage)continue;
  const key=leg.stage+'|'+leg.stationKey;
  if(!stationClaims344.has(key)){stationClaims344.set(key,j.id);continue;}
  // Never silently cancel a second actively controlled manual packing task:
  // its barcode, quality and repair progress require explicit player handback.
  if(j.manualPack257)continue;
  j.agentId=null;j.activeRole=null;j.activeStage=null;j.activeStation=null;
  idleAgent(a);released++;unreserved++;
 }
 for(const a of state.agents){
  if(a.work==null||a.manual250&&jobs.get(a.work)?.kind==='supplierPallet')continue;
  const j=jobs.get(a.work);
  if(!j){
   if(a.manual250)continue; // native manual forklift recovery owns this state
   idleAgent(a);released++;continue;
  }
  if(j.kind==='supplierPallet')continue;
  if(j.agentId===a.id||j.waitingCarrierId===a.id)continue;
  // Never free a player-controlled vehicle here; its native handback owns it.
  if(a.manual250)continue;
  idleAgent(a);released++;
 }
 if(released||unreserved||orphaned){
  log('Warehouse assignment recovered',`Released ${released} stranded worker(s), reopened ${unreserved} native assignment(s), cleared ${orphaned} missing-carton job(s).`);
 }
 return {released,unreserved,orphaned};
}
function assignTasks(){
 dl314ReconcileWorkerJobs();
 window.DocklineSupplier234?.dispatch?.(state); // physical supplier cargo shares native jobs and worker pool
 if(!state.agents.some(a=>!a.work&&!a.trafficYield))return;
 // v3.1.9: read-only, pass-scoped indexes; do NOT cache across task/cargo changes.
 const boxIndex317=new Map(state.boxes.map(b=>[b.id,b]));
 const deliveryIndex317=new Map(state.deliveries.map(d=>[d.id,d]));
 const queuedDock317=new Map();
 for(const b of state.boxes)if(b.status==='dock'&&b.inboundDock!=null)
  queuedDock317.set(b.inboundDock,(queuedDock317.get(b.inboundDock)||0)+1);
 const claimedStations317=new Set(state.jobs.filter(j=>j.agentId!=null&&j.activeStation!=null&&j.activeStage!=null)
  .map(j=>j.activeStage+'|'+j.activeStation));
 // Prioritize outbound retrieval and dispatch. FIFO putaway otherwise starves picking
 // when multiple inbound docks constantly generate 32-carton truckloads.
 // Fair scheduling: multiple accepted orders progress in parallel rather than
 // always exhausting the oldest order first. A round-robin order gets the
 // first available retrieval slot each scheduling cycle.
 const activeOrderIds=[...new Set(state.jobs.filter(j=>j.kind==='retrieve').map(j=>{
  const b=boxIndex317.get(j.boxId);return b?.orderId||j.orderId||null;
 }).filter(id=>id!==null))].sort((a,b)=>a-b);
 const orderCount=activeOrderIds.length;
 const cursor=(state.orderDispatchCursor||0)%Math.max(1,orderCount);
 const rotatedRank=j=>{
  const b=boxIndex317.get(j.boxId),id=b?.orderId||j.orderId;
  const rank=activeOrderIds.indexOf(id);
  return rank<0?orderCount:(rank-cursor+orderCount)%Math.max(1,orderCount);
 };
 const wcsRank=window.DocklineWCS?.rank(state,gameTimeAbsolute());
 const scheduled=[...state.jobs].sort((a,b)=>{
  const priority=j=>{
   // A full dock must be drained to the scale before its crew resumes
   // unloading; otherwise unloading can starve the receiving transport.
   if(j.kind==='receive'){
    const b=boxIndex317.get(j.boxId);
    const queued=queuedDock317.get(b?.inboundDock)||0;
    return queued>=5?-1:7;
   }
   if(j.kind==='dockUnload'){
    const dock=deliveryIndex317.get(j.deliveryId)?.dock;
    const queued=queuedDock317.get(dock)||0;
    // Forklifts can continue handling ten-box batches in parallel.
    return queued>=5&&!state.agents.some(a=>a.kind==='forklift'&&!a.work)?8:0;
   }
   return j.kind==='dockLoad'?1:j.kind==='retrieve'?2:j.kind==='auditCarry'?3:j.kind==='auditProcess'?3:j.kind==='return'?4:j.kind==='relocate372'?5:j.kind==='liftTest'?5:j.kind==='putaway'?6:7;
  };
  return priority(a)-priority(b)||(wcsRank?.compare(a,b)||0)||(a.kind==='retrieve'&&b.kind==='retrieve'?rotatedRank(a)-rotatedRank(b):0)||a.id-b.id;
 });
 if(orderCount>1)state.orderDispatchCursor=(cursor+1)%orderCount;
 for(const j of scheduled){
  if(j.kind==='supplierPallet')continue; // handled by shared native cargo dispatcher
  if(j.agentId!==null||!jobReady(j))continue;
  if(j.kind==='dockUnload'||j.kind==='dockLoad'){
   const dock=j.kind==='dockUnload'?deliveryIndex317.get(j.deliveryId)?.dock:vehicleFor('outbound',j.orderId)?.dock;
   if(!dock)continue;const coord=dock.split(',').map(Number);
   // A player-controlled forklift remains under manual custody even when
   // an interrupted handover temporarily leaves its native work slot empty.
   const candidates=state.agents.filter(a=>!a.work&&!a.manual250&&!a.trafficYield&&
     (a.kind==='worker'||(j.kind==='dockUnload'&&a.kind==='forklift'))&&staffAvailable(a)&&
     (a.kind==='forklift'||j.kind==='dockLoad'||canHelpDock(a,dock)));
   candidates.sort((a,b)=>((a.kind==='forklift'?-100:0)+(a.homeDock===dock?-25:0)+(employeeDefaults(a)?.focus==='inbound'?-12:0))-((b.kind==='forklift'?-100:0)+(b.homeDock===dock?-25:0)+(employeeDefaults(b)?.focus==='inbound'?-12:0)));
   const chosen=candidates.map(a=>{
    const leg=makeDockAction(j,a.kind);
    const r=leg&&path([a.x,a.y],leg.from,a.kind);
    return {a,r,leg};
   }).find(x=>x.r&&path(x.leg.from,x.leg.to,x.a.kind));
   if(!chosen)continue;const {a,r,leg}=chosen;
   j.agentId=a.id;j.activeRole=a.kind;j.dropPoint=leg.dropPoint||null;j.dropReserved=leg.dropReserve||0;
   a.work=j.id;a.phase='toStart';a.from=leg.from;a.to=leg.to;a.route=r.slice(1);
   a.service=leg.service/staffEfficiency(a,'inbound');a.wait=0;a.carrying=false;continue;
  }
  const b=j.boxId?boxIndex317.get(j.boxId):null;
  // If a dock has a completed conveyor, keep ALL its waiting cartons on that conveyor.
  // Otherwise idle workers may pick up boxes before the conveyor gets to them.
  if(j.kind==='receive'&&b?.status==='forkdrop')continue; // Drop point must feed conveyor automatically.
  if(j.kind==='receive'&&b?.inboundDock&&conveyorPath(b.inboundDock.split(',').map(Number)))continue;
  if(j.kind==='retrieve'&&[3,4].includes(j.flow)&&(j.flow===4?[3,5]:[2,4]).includes(j.step)&&stageBelt(j))continue;
  if(!['liftTest','receive','auditProcess','crossOut','crossPackage'].includes(j.kind)){
   const loc=j.kind==='putaway'?b?.target:(j.flow===4&&j.pickLocation?j.pickLocation:b?.location);
   if(!loc)continue;
   // The cache can only serve one carton per rack at a time. Don't reserve it for the next job.
   if((j.step===0||j.kind==='auditCarry'&&j.direction==='out'&&j.step===1)&&cacheOwner(loc.rack)&&cacheOwner(loc.rack)!==b)continue;
  }
  const legs=jobLegs(j),leg=legs[j.step];if(!leg)continue;
  // v2.5.7 opt-in: hold NEW native packing legs for manual claim.
  // Explicit handback exempts that job so automation can continue without mode changes.
  if(['retrieve','crossPackage'].includes(j.kind)&&leg.stage==='packing'&&leg.stationKey&&(state.packing257ManualMode&&!j.packing257AutoRequested||cargoQualityHeld259(b)))continue;
  // A station has one processing position even if several people are hired there.
  if(leg.stationKey&&claimedStations317.has(leg.stage+'|'+leg.stationKey))continue;
  const selected=chooseAgentForLeg(j,leg,b);if(!selected)continue;
  const {a,route:r}=selected;
  window.DocklineFleet381?.record(state,a,r,gameTimeAbsolute(),selected.optimized===true);
  if(j.kind==='receive'){b.status='toScale';b.scaleTarget=K(...leg.to);}
  j.agentId=a.id;if(j.kind==='retrieve'){delete j.origin375;window.DocklineTaskRecovery?.assigned(state,j,b,a,gameTimeAbsolute());}if(j.kind==='relocate372')j.everAssigned373=true;a.work=j.id;a.phase='toStart';a.from=leg.from;a.to=leg.to;
  a.route=trafficAwarePath(a,r).slice(1);a.service=leg.service*(a.kind==='worker'?1.3:a.kind==='pickArm'?1/(2.5+.65*(a.autoLevel||1)+.15*rdLevel('sensors')):a.kind==='packMachine'?1/3:['lift','packbot'].includes(a.kind)?1/(a.speedLevel||1):1)*rdServiceMultiplier(a)/staffEfficiency(a,leg.stage);a.wait=0;a.carrying=false;
  if(j.kind==='liftTest')continue;
  if(j.kind==='auditCarry'&&((j.direction==='in'&&j.step===0)||(j.direction==='out'&&j.step===1)))b.cacheRack=b.location.rack;
  j.activeRole=a.kind;j.activeStage=leg.stage;j.activeStation=leg.stationKey||null;
  if(leg.stationKey)claimedStations317.add(leg.stage+'|'+leg.stationKey);
  // Report only tasks where a human OR robot can do the same work.
  // Low-shelf retrieval must use a handler; high-shelf retrieval must use a lift.
  const switchable=leg.roles.some(r=>r==='worker'||r==='packer'||r==='picker')&&leg.roles.some(r=>['agv','lift','packbot','packMachine','pickArm'].includes(r));
  const record=state.robotStats[leg.stage];if(record&&switchable)record[['agv','lift','packbot','packMachine','pickArm'].includes(a.kind)?'robot':'human']++;
  if(switchable&&leg.stage!=='audit')state.robotPolicyCursor[leg.stage]=(state.robotPolicyCursor[leg.stage]||0)+1;
  if(j.kind==='putaway'){
   const arriving=(j.flow===2?j.step===1:j.step===0);
   if(arriving){b.cacheRack=b.target.rack;b.status='moving';}
  }else if(j.kind==='retrieve'){
   if(j.step===0){b.cacheRack=b.location.rack;b.status='retrieving';}
   if((j.flow===4&&j.step===4)||(j.flow===3&&j.step===3)||(j.flow===2&&j.step===2))b.status='packing';
  }
 }
}
// Keep the delivering carrier at the picking station until the picker has
// actually removed the requested items. The carton is not returned early.
function awaitPickingHandoff(j,a,b){
 if(j.kind!=='retrieve'||j.flow!==4||j.step!==2||!['worker','agv'].includes(a.kind))return false;
 j.waitingCarrierId=a.id;
 j.waitingCartonId=b.id;
 a.work=j.id;
 a.phase='waitingPick';
 a.route=[];a.from=null;a.to=null;
 a.wait=0;a.carrying=false;a.trafficTile=null;a.trafficWait=0;
 // Clear the shared picking tile, if a physically free turnout exists. The
 // original AGV remains reserved for this carton and will collect it later.
 if(a.kind==='agv'){
  const px=Math.round(a.x),py=Math.round(a.y);
  const choices=nbr(px,py).filter(p=>tile(...p)==='road'&&!agvTileOccupied(a,p)&&
   !state.agents.some(o=>o!==a&&movingRobot(o)&&Math.hypot(o.x-p[0],o.y-p[1])<.9));
  // Prefer perpendicular spurs to the default picking <-> packing corridor.
  choices.sort((u,v)=>Math.abs(v[1]-py)-Math.abs(u[1]-py));
  if(choices.length){a.route=[choices[0]];a.to=[...choices[0]];a.pickPark=true;}
 }
 log('Carrier waiting at picking',`${a.kind==='agv'?'AGV':'Handler'} #${a.id} delivered carton #${b.id} (${b.qty}/4 items). It will stay assigned until picking finishes.`);
 return true;
}
function releasePickingCarrier(j){
 const id=j.waitingCarrierId;
 if(id==null)return null;
 const a=state.agents.find(x=>x.id===id&&x.work===j.id&&x.phase==='waitingPick');
 delete j.waitingCarrierId;delete j.waitingCartonId;
 if(a)idleAgent(a);
 return a||null;
}
function returnWithOriginalCarrier(j,ret){
 const carrier=releasePickingCarrier(j);
 if(!carrier)return false;
 const leg=jobLegs(ret)[0];
 if(!leg||!leg.roles.includes(carrier.kind))return false;
 const route=path([carrier.x,carrier.y],leg.from,carrier.kind);
 if(!route||!path(leg.from,leg.to,carrier.kind))return false;
 ret.agentId=carrier.id;
 ret.activeRole=carrier.kind;ret.activeStage='picking';
 carrier.work=ret.id;carrier.phase='toStart';carrier.from=leg.from;carrier.to=leg.to;
 carrier.route=route.slice(1);carrier.service=leg.service*(carrier.kind==='worker'?1.3:1)/staffEfficiency(carrier,leg.stage);
 carrier.wait=0;carrier.carrying=false;
 log('Same carrier returning carton',`${carrier.kind==='agv'?'AGV':'Handler'} #${carrier.id} collected carton #${ret.boxId} after the pick. It is taking the remaining items back to C01.`);
 return true;
}
function finishLeg(a){
 const j=state.jobs.find(j=>j.id===a.work);
 if(!j){idleAgent(a);return;}
 if(j.kind==='dockUnload'||j.kind==='dockLoad'){
  // v3.3.9: an interrupted save may have a second agent still pointing to
  // this dock job. Only the job's authoritative owner/role may hand cargo off.
  // This check runs at the physical commit point, before the next dispatch
  // reconciliation tick, so a ghost service cannot unload extra cartons.
  if(j.agentId!==a.id||(j.activeRole&&j.activeRole!==a.kind)){
   idleAgent(a);return;
  }
  const x=a.x,y=a.y,moved=dockActionDone(j,a.kind);
  if(moved===true)window.DocklineCoop218?.commit?.({status:'dockCompleted',kind:j.kind,x,y,floor:1,jobId:j.id});
  else if(j.agentId===a.id){
   j.agentId=null;j.activeRole=null;j.dropPoint=null;j.dropReserved=0;
   // Do not keep an orphan job if its original delivery/order vanished mid-service.
   if((j.kind==='dockUnload'&&!state.deliveries.some(d=>d.id===j.deliveryId))||
      (j.kind==='dockLoad'&&!state.orders.some(o=>o.id===j.orderId)))
    state.jobs=state.jobs.filter(x=>x!==j);
  }
  // A rejected dock handoff may never leave a job owned by an idle worker.
  idleAgent(a);return;
 }
 if(j.kind==='relocate372'){
  const b=state.boxes.find(x=>x.id===j.boxId),leg=relocationLegs372(j)[j.step];
  if(j.agentId!==a.id||a.work!==j.id||a.phase!=='service'||j.activeRole!==a.kind){idleAgent(a);return;}
  if(!b||!leg||!leg.roles.includes(a.kind)||!a.to||K(...a.to)!==K(...leg.to)||Math.hypot(a.x-leg.to[0],a.y-leg.to[1])>.05){j.agentId=null;j.activeRole=null;idleAgent(a);return;}
  const finished=j.step++;j.lastProgress373=gameTimeAbsolute();j.agentId=null;j.activeRole=null;j.activeStage=null;j.activeStation=null;
  if(finished===0){b.status='lowered';b.cacheRack=b.location.rack;}
  if(finished===1){b.cacheRack=b.target.rack;}
  if(finished===2){window.DocklineReplenishment?.record(state,j,b,'completed',gameTimeAbsolute());b.location=b.target;b.target=null;b.cacheRack=null;b.status='stored';delete b.relocation372;state.jobs=state.jobs.filter(x=>x!==j);log('Replenishment completed',`Carton #${b.id} stored at ${addr(b.location)}.`);}
  idleAgent(a);if(a.kind==='lift')parkLiftAfterHandoff(a);save();return;
 }
 if(j.kind==='liftPark'||j.kind==='agvPark'){state.jobs=state.jobs.filter(x=>x!==j);idleAgent(a);return;}
 if(j.kind==='auditProcess'){const audit=auditJobForMove(j);if(audit)finishAuditProcessing(audit);state.jobs=state.jobs.filter(x=>x!==j);idleAgent(a);return;}
 if(j.kind==='liftTest'){
  log('LIFT SELF-TEST COMPLETE',`Lift ${a.id} reached ${rackName(j.rack)} and tested L${String(j.level).padStart(2,'0')}.`);
  state.jobs=state.jobs.filter(x=>x!==j);idleAgent(a);save();return;
 }
 // v3.4.5: A stale duplicate worker reference restored during an
 // interrupted station handoff must not complete the original picking or
 // packing leg. Reconciliation protects NEW assignment, but an already-
 // servicing ghost may otherwise commit before that reconciliation runs.
 // Check only native physical station stages; carrier handoff, dock jobs,
 // other transport, manual QC state, job steps and finance stay native.
 const stationLeg345=jobLegs(j)[j.step];
 // v3.4.6: The v3.4.5 station guard protects PICKER service but not the
 // carrier's preceding transfer to that picker, nor the original-carton
 // return journey. A second, stale agent.work reference can otherwise
 // physically finish the leg, replace waitingCarrierId, or return cargo
 // before its rightful carrier arrives. Reject only unauthorized native
 // worker/AGV/lift completion; a genuine conveyor callback remains native.
 if(['retrieve','return'].includes(j.kind)&&['worker','agv','lift'].includes(a.kind)&&
    (j.agentId!==a.id||(j.activeRole&&j.activeRole!==a.kind))){
  idleAgent(a);return;
 }
 // v3.4.7: The physical cross-warehouse outbound carrier and destination
 // package legs must honor the ORIGINAL job's active owner, just as the
 // retrieve/return legs do. A duplicate callback from a stale worker/AGV or
 // packer must never dispatch or relocate the original package.
 // Conveyor callbacks are preserved (native belts do not claim an agent ID).
 if(['crossOut','crossPackage'].includes(j.kind)&&a.kind!=='conveyor'&&
    (j.agentId!==a.id||(j.activeRole&&j.activeRole!==a.kind))){
  idleAgent(a);return;
 }
 if(stationLeg345?.stationKey&&['picking','packing'].includes(stationLeg345.stage)&&
    (j.agentId!==a.id||j.activeStage!==stationLeg345.stage||
     j.activeStation!==stationLeg345.stationKey||
     j.activeRole&&j.activeRole!==a.kind)){
  idleAgent(a);return;
 }
 let b=state.boxes.find(x=>x.id===j.boxId);
 const oldStatus=b?.status,oldStep=j.step,completedLeg=stationLeg345;
 if(!b){
  // v3.1.9: missing original cargo cannot finish, earn money or reserve a station.
  const carrier=state.agents.find(x=>x.id===j.waitingCarrierId&&x.work===j.id&&x!==a);
  if(carrier&&!carrier.manual250)idleAgent(carrier);
  state.jobs=state.jobs.filter(x=>x!==j);
  j.agentId=null;j.activeRole=null;j.activeStage=null;j.activeStation=null;
  j.dropPoint=null;j.dropReserved=0;
  idleAgent(a);return;
 }
 if((j.kind==='crossOut'||['outbound','shipping'].includes(completedLeg?.stage))&&!qc268GateTransfer(j,b,completedLeg||{stage:'outbound'})){idleAgent(a);j.agentId=null;return;}
 if(j.kind==='crossOut'){
  b.status='atOutbound';qc268TransferCommitted(j,b,{stage:'outbound'});scheduleOutboundTruck(b.orderId);
  state.jobs=state.jobs.filter(x=>x!==j);idleAgent(a);
  log('Cross-warehouse transfer staged',`Picked carton #${b.id} reached outbound. A worker must load its regional truck.`);
  return;
 }
 if(j.kind==='crossPackage'){
  if(jobLegs(j)[j.step]?.stage==='packing'&&cargoQualityHeld259(b)){idleAgent(a);j.agentId=null;return;}
  const step=j.step++;j.agentId=null;idleAgent(a);
  if(step===0){b.status='atPack';b.dockBuffered=false;}
  if(step===1){b.status='packing';
   const order=state.orders.find(o=>o.id===b.orderId);
   if(order)notifyCrossPacking(order.crossSourceSiteId,order.crossSourceOrderId);
   log('Cross-warehouse package packed',`Carton #${b.id} packed at destination warehouse by its assigned station operator.`);
  }
  if(step===2){b.status='atOutbound';scheduleOutboundTruck(b.orderId);}
  if(j.step>=3)state.jobs=state.jobs.filter(x=>x!==j);
  return;
 }
 if(j.kind==='receive'){
  b.status='atScale';b.scaleLocation=[...a.to];b.scaleTarget=null;b.scaleBuffered=true;
  state.jobs=state.jobs.filter(x=>x!==j);
  log('Carton arrived at scale',`#${b.id} moved from ${rackName(b.inboundDock)} by dock handler. Ready to weigh.`);
  window.DocklineCoop218?.commit?.({id:b.id,status:b.status,previous:oldStatus,kind:j.kind,x:a.x,y:a.y,floor:1,jobId:j.id});idleAgent(a);return;
 }
 if(j.kind==='auditCarry'){
  if(j.direction==='in'&&j.step===0){b.auditPosition='cache';b.cacheRack=b.location.rack;}
  if(j.direction==='out'&&j.step===0){b.auditPosition='cache';b.cacheRack=b.location.rack;}
  j.step++;j.agentId=null;idleAgent(a);if(a.kind==='lift')parkLiftAfterHandoff(a);else if(a.kind==='agv'&&j.direction==='out'&&j.step===1)parkAgvAfterHandoff(a);
  if(j.step>=2){finishAuditCarry(j);state.jobs=state.jobs.filter(x=>x!==j);}
  return;
 }
 if(jobLegs(j)[j.step]?.stage==='packing'&&cargoQualityHeld259(b)){idleAgent(a);j.agentId=null;return;}
 const finished=j.step;const role=a.kind;
 j.step++;j.agentId=null;j.activeStation=null;
 // At the end of transport to picking, the SAME carrier remains booked.
 // Other tasks cannot take it until the picking service has completed.
 const keptForPick=(j.kind==='retrieve'&&j.flow===4&&finished===1&&awaitPickingHandoff(j,a,b));
 if(!keptForPick)idleAgent(a);
 if(role==='lift')parkLiftAfterHandoff(a);
 if(j.kind==='putaway'){
  if(j.flow===2&&finished===0)log('Dock crew unloaded',`#${b.id} collected from ${rackName(b.inboundDock||'2,11')} and moved to weighing by ${role==='agv'?'AGV':'assigned dock handler'}.`);
  if(finished===(j.flow===2?1:0)){b.scaleBuffered=false;b.status='cached';log('Transfer cache loaded',`#${b.id} ${b.gross} kg arrived at rack ${rackName(b.target.rack)}-C01 by ${role==='agv'?'small AGV':'warehouse handler'}.`);}
  else if(finished===(j.flow===2?2:1)){
   b.location=b.target;b.target=null;b.cacheRack=null;b.status='stored';b.scaleBuffered=false;
   window.DocklineV368?.event?.(activeSiteId,state,'putaway',{cartons:1});
   log('Box stored',`#${b.id} → ${addr(b.location)} (${role==='lift'?'big lift':'worker'}, ${b.gross} kg).`);
   const d=state.deliveries.find(x=>x.id===b.deliveryId);
   window.DocklineOwnership.putaway(state,d,b);
   if(d&&!d.paid&&deliveryBoxes(d).every(x=>['stored','reserved','retrieving','lowered','atPick','atPack','packing','shipped'].includes(x.status))){
    state.cash+=d.fee;state.earned+=d.fee;d.paid=true;d.step='done';
    log('Inbound completed',d.supplier+' storage service fee '+MONEY(d.fee)+' collected.');
   }
  }
 }else if(j.kind==='return'){
  if(finished===0){b.status='returnCached';b.cacheRack=b.location.rack;log('Partially used carton at cache',`#${b.id} returned to ${rackName(b.location.rack)}-C01 with ${b.qty}/4 items.`);}
  if(finished===1){b.status='stored';b.cacheRack=null;b.orderId=null;
   b.gross=Math.round((b.qty*PRODUCTS[b.sku].unit+.6)*10)/10;
   log('Carton restocked',`#${b.id} returned to SAME address ${addr(b.location)}: ${b.qty}/4 items remain.`);
  }
 }else{
  if(finished===0){b.status='lowered';log('Retrieval into C01',`Box #${b.id} from ${addr(b.location)} lowered to transfer cache by ${role==='lift'?'big lift':'worker'}.`);}
  if(finished===1){b.status='atPick';b.cacheRack=null;log('Box delivered to picking',`#${b.id} collected from C01 and delivered by ${role==='agv'?'AGV':'worker'}.`);}
  if(j.flow===4&&finished===2){
    const taken=Math.min(j.pickQty||1,b.qty||0),oldQty=b.qty;
    j.pickLocation={...b.location};
    const packageBox={id:state.nextId++,sku:b.sku,qty:taken,gross:Math.round((taken*PRODUCTS[b.sku].unit+.6)*10)/10,status:'atPick',location:null,target:null,orderId:b.orderId,deliveryId:null,isPickPackage:true,sourceBoxId:b.id};
    state.boxes.push(packageBox);progressOrderStage(b.orderId,'pick');b.qty-=taken;b.gross=Math.round((b.qty*PRODUCTS[b.sku].unit+.6)*10)/10;
    if(b.qty>0){
      b.status='returning';b.orderId=null;b.cacheRack=null;
      const returnJob={id:state.nextId++,kind:'return',boxId:b.id,step:0,agentId:null,flow:4,pickStation:j.pickStation,packStation:j.packStation};
      state.jobs.push(returnJob);
      const same=returnWithOriginalCarrier(j,returnJob);
      log('Partial item pick',`#${b.id}: picked ${taken} of ${oldQty} ${b.sku} units. ${b.qty}/4 remain; ${same?'same carrier bringing it back':'return queued for a free carrier'} to ${addr(b.location)}.`);
    }else{
      releasePickingCarrier(j);
      const oldAddress=addr(b.location);b.location=null;b.orderId=null;b.cacheRack=null;b.status='depleted';
      log('Carton emptied',`#${b.id}: all ${taken} items picked. ${oldAddress} now AVAILABLE; delivery carrier released.`);
    }
    j.boxId=packageBox.id;b=packageBox;
    const originOrder=state.orders.find(o=>o.id===packageBox.orderId);
    if(originOrder?.crossPackSiteId){
      packageBox.status='crossPicked';
      j.kind='crossOut';j.step=0;j.flow=0;j.orderId=originOrder.id;
      // Source picking has finished; packing is now a separate warehouse operation.
      log('Cross-warehouse picking complete',`Carton #${packageBox.id} assigned to outbound transfer for packing at Warehouse #${originOrder.crossPackSiteId}.`);
    }
  }
  if(j.flow===4&&finished===3){b.status='atPack';log('Picked items reach packing',`Outbound package #${b.id} (${b.qty} items) transferred to packing.`);}
  if(j.flow===3&&finished===2){b.status='atPack';log('Arrived at packing',`Box #${b.id} transported from picking to packing by ${role==='conveyor'?'conveyor':role}.`);}
  if((j.flow===4&&finished===4)||(j.flow===3&&finished===3)||(j.flow===2&&finished===2)){b.status='packing';progressOrderStage(b.orderId,'pack');log('Packing complete',`Box #${b.id} packed by ${role==='packbot'?'packing robot':'employee'}; moving to outbound dock.`);}
  // v3.4.7: A completed source pick becomes a NEW crossOut job with flow=0.
  // Do not mistake its former picking step 2 for an outbound completion;
  // only the REAL crossOut physical leg may stage the picked package.
  if(j.kind!=='crossOut'&&finished===(j.flow===4?5:j.flow===3?4:j.flow===2?3:2)){
   b.status='atOutbound';scheduleOutboundTruck(b.orderId);
   log('Carton ready for truck',`Box #${b.id} is staged at outbound. It is NOT shipped until a worker/forklift loads it.`);
  }
 }
 if(b)qc268TransferCommitted(j,b,completedLeg);
 if(b)qc267Trace(b,completedLeg?.stage==='packing'?'packing':'handling',{stage:completedLeg?.stage||j.kind,role,from:oldStatus,to:b.status,station:completedLeg?.stationKey||''});
 if(b&&(b.status!==oldStatus||(j.kind==='retrieve'&&oldStep===2)))window.DocklineCoop218?.commit?.({id:b.id,status:b.status,previous:oldStatus,kind:j.kind,x:a.x,y:a.y,floor:1,jobId:j.id});
 if(j.step>=jobLegs(j).length)state.jobs=state.jobs.filter(x=>x!==j);
}
function idleAgent(a){if(['picker','packer','packMachine','packbot','pickArm'].includes(a.kind)&&a.stationKey){const [sx,sy]=stationPosition(a.stationKey);a.x=sx;a.y=sy;}a.work=null;a.phase='idle';a.route=[];a.from=null;a.to=null;a.wait=0;a.carrying=false;a.trafficTile=null;a.trafficWait=0;a.trafficYield=null;a.trafficBlocker=null;a.pickPark=false;}
// After a vertical lift service, pull into a free floor-side bay. Do not leave
// a lift on the one-tile AGV handoff lane; no teleporting or tile overlap.
function parkLiftAfterHandoff(a){
 if(a.kind!=='lift')return false;
 const at=[Math.round(a.x),Math.round(a.y)];
 if(tile(...at)!=='road')return false;
 const places=nbr(...at).filter(p=>tile(...p)==='floor'&&!agvTileOccupied(a,p)&&
  !state.agents.some(o=>o!==a&&Math.hypot(o.x-p[0],o.y-p[1])<.85));
 if(!places.length)return false;
 const dest=places[0],j={id:state.nextId++,kind:'liftPark',from:at,to:dest,step:0,agentId:a.id};
 state.jobs.push(j);a.work=j.id;a.phase='toEnd';a.from=at;a.to=dest;a.route=[dest];a.service=.01;a.wait=0;a.carrying=false;
 return true;
}

// The AGV must withdraw from C01 after dropping a carton, allowing the big
// lift to access that same handoff tile without robot overlap.
function parkAgvAfterHandoff(a){
 if(a.kind!=='agv')return false;
 const at=[Math.round(a.x),Math.round(a.y)];
 const options=nbr(...at).filter(p=>['road','charge'].includes(tile(...p))&&
  !agvTileOccupied(a,p)&&!state.agents.some(o=>o!==a&&['agv','lift'].includes(o.kind)&&Math.hypot(o.x-p[0],o.y-p[1])<.8));
 if(!options.length)return false;
 // Prefer a turn-out not currently occupied by a carrier.
 const dest=options[0],j={id:state.nextId++,kind:'agvPark',from:at,to:dest,step:0,agentId:a.id};
 state.jobs.push(j);a.work=j.id;a.phase='toEnd';a.from=at;a.to=dest;a.route=[dest];a.service=.01;a.wait=0;a.carrying=false;
 return true;
}
// AGV traffic recovery.  Robots reserve one tile at a time.  Priority is
// deterministic (lower ID goes first) and a blocked robot can politely ask
// another robot to reverse to an actual off-route passing bay.
// No teleporting or ghosting through another robot is permitted.
function agvTile(a){return K(Math.round(a.x),Math.round(a.y));}
function movingRobot(a){return a.kind==='agv'||a.kind==='lift';}
function robotOccupier(a,target){
 const key=K(...target);
 return state.agents.find(o=>o!==a&&movingRobot(o)&&(
  agvTile(o)===key||(o.trafficTile&&K(...o.trafficTile)===key)));
}
function agvTileOccupied(a,target){return !!robotOccupier(a,target);}
function trafficGoal(a){return a.phase==='toStart'?a.from:a.to;}
// Prefer equal-length low-pressure routes; native traversability and reservations remain authoritative.
function trafficAwarePath(a,r,blocked=null){
 if(!r||a.kind!=='agv'||!window.DocklineV361||window.DocklineV368?.allowOptimizedRouting?.(activeSiteId,state)===false)return r;
 try{return window.DocklineV361.choose({baseline:r,width:state.w,height:state.h,weights:window.DocklineV361.pressure(state.agents,a),passable:p=>inside(...p)&&(!blocked||!blocked.has(K(...p)))&&traversable(tile(...p),a.kind,...p)});}catch(_){return r;}
}
function trafficAlternative(a){
 const start=[Math.round(a.x),Math.round(a.y)],goal=trafficGoal(a);
 if(!goal)return null;
 const blocked=new Set(state.agents.filter(o=>o!==a&&movingRobot(o)).flatMap(o=>[agvTile(o),o.trafficTile?K(...o.trafficTile):null].filter(Boolean)));
 const q=[start],prev=new Map([[K(...start),null]]),end=K(...goal);
 if(blocked.has(end))return null;
 for(let i=0;i<q.length;i++){
  const p=q[i],k=K(...p);
  if(k===end){const out=[];for(let t=k;t!==null;t=prev.get(t))out.push(t.split(',').map(Number));return trafficAwarePath(a,out.reverse(),blocked).slice(1);}
  for(const n of nbr(...p)){
   const nk=K(...n);
   if(prev.has(nk)||blocked.has(nk)||!traversable(tile(...n),a.kind,...n))continue;
   prev.set(nk,k);q.push(n);
  }
 }
 return null;
}
// Find a parking position that is NOT on the requesting AGV's remaining route.
// Search outward from the blocker, which may need to REVERSE several tiles to
// reach a spur. This search deliberately respects all other robot reservations.
function trafficPassingBay(blocker,requester){
 if(!movingRobot(blocker)||blocker.trafficYield||blocker.trafficTile||
    blocker.phase==='waitingPick'||blocker.phase==='service'||
    Math.abs(blocker.x-Math.round(blocker.x))>.03||Math.abs(blocker.y-Math.round(blocker.y))>.03)return null;
 const start=[Math.round(blocker.x),Math.round(blocker.y)],origin=K(...start);
 const claimed=new Set(state.agents.filter(o=>o!==blocker&&movingRobot(o)).flatMap(o=>[agvTile(o),o.trafficTile?K(...o.trafficTile):null].filter(Boolean)));
 const requesterRoute=new Set((requester.route||[]).map(p=>K(...p)));
 requesterRoute.add(agvTile(requester));
 if(requester.trafficTile)requesterRoute.add(K(...requester.trafficTile));
 if(requester.to)requesterRoute.add(K(...requester.to));
 const q=[start],prev=new Map([[origin,null]]),depth=new Map([[origin,0]]),options=[];
 for(let i=0;i<q.length;i++){
  const p=q[i],k=K(...p),distance=depth.get(k);
  const inSharedLane=(start[1]===Math.round(requester.y)&&p[1]===start[1])||
   (start[0]===Math.round(requester.x)&&p[0]===start[0]);
  if(k!==origin&&!requesterRoute.has(k)&&!claimed.has(k)&&!inSharedLane){
   // A legitimate passing bay is either a side road (off the opposing
   // route), a charger spur, or a passable floor bay for a lift robot.
   const t=tile(...p);
   if((blocker.kind==='agv'&&['road','charge'].includes(t))||
      (blocker.kind==='lift'&&['road','floor','charge'].includes(t))){
    let score=distance*10+(t==='charge'?2:0);
    // Prefer turnouts with no risk of immediately re-entering opposing traffic.
    if(nbr(...p).some(n=>requesterRoute.has(K(...n))))score+=1;
    options.push({k,score});
   }
  }
  if(distance>=Math.min(16,state.w+state.h))continue;
  for(const n of nbr(...p)){
   const nk=K(...n);
   if(prev.has(nk)||claimed.has(nk)||!traversable(tile(...n),blocker.kind,...n))continue;
   prev.set(nk,k);depth.set(nk,distance+1);q.push(n);
  }
 }
 if(!options.length)return null;
 options.sort((a,b)=>a.score-b.score);
 const chosen=options[0];const route=[];
 for(let k=chosen.k;k!==origin;k=prev.get(k))route.push(k.split(',').map(Number));
 route.reverse();
 return {route,parking:chosen.k.split(',').map(Number)};
}
function requestTrafficYield(requester,blocker){
 if(!blocker||!movingRobot(blocker)||blocker.trafficYield||blocker.chargeMode||blocker.chargeNext)return false;
 // Opposing active robots: the lower ID has right-of-way.  Idle robots may
 // always be requested to clear a road.  Do not force a robot in mid-move.
 // Right of way is a preference, not a permanent lock. If the lower-ID
 // carrier has no reachable passing bay, the other robot may ask it to yield
 // after a short wait. Otherwise both face each other forever on busy racks.
 if(blocker.work&&requester.id>blocker.id&&(requester.trafficWait||0)<6)return false;
 const found=trafficPassingBay(blocker,requester);
 if(!found)return false;
 blocker.trafficYield={forId:requester.id,from:[Math.round(blocker.x),Math.round(blocker.y)],
  parking:found.parking,originalRoute:(blocker.route||[]).map(p=>[...p]),
  originalPhase:blocker.phase,stage:'moving',elapsed:0};
 blocker.route=found.route;
 blocker.trafficWait=0;blocker.trafficBlocker=null;
 if(state.events)log('AGV gives way',`${blocker.kind.toUpperCase()} #${blocker.id} reverses to ${rackName(K(...found.parking))} for ${requester.kind.toUpperCase()} #${requester.id}.`);
 return true;
}
function completeTrafficYield(a){
 const y=a.trafficYield;if(!y)return;
 const requester=state.agents.find(o=>o.id===y.forId);
 // Wait at the bay until the original blocking tile is no longer part of
 // the requester's route. This allows the requester to physically pass.
 if(y.stage==='moving'){y.stage='parked';y.elapsed=0;return;}
 y.elapsed+=.15;
 const oldK=K(...y.from);
 const needsOldTile=!!(requester&&((requester.route||[]).some(p=>K(...p)===oldK)||agvTile(requester)===oldK||
  (requester.trafficTile&&K(...requester.trafficTile)===oldK)));
 if(needsOldTile)return;
 // Requester passed (or is no longer attempting to use the passage).
 const goal=trafficGoal(a);
 const reset=goal?trafficAlternative(a):[];
 if(goal&&!reset)return; // Still blocked: stay safely parked and retry.
 if(requester&&reset?.some(p=>(requester.route||[]).some(r=>K(...r)===K(...p))))return;
 a.route=reset||[];
 a.trafficYield=null;a.trafficWait=0;a.trafficBlocker=null;
}
function advanceAgent(a,dt){
 if(a.manual250||a.phase==='manualPacking257')return;
 if(window.DocklineIncidents?.blockedRobot(activeSiteId,a.id))return;
 if(!a.work&&!a.trafficYield)return;
 const j=a.work?state.jobs.find(x=>x.id===a.work):null;
 if(a.work&&!j){idleAgent(a);return;}
 if(a.phase==='waitingPick'&&!a.trafficYield&&!a.route.length)return;
 if(a.phase==='routeBlocked'){
  const target=a.blockedPhase==='toStart'?a.from:a.to;
  const recovered=target&&path([a.x,a.y],target,a.kind);
  if(!recovered)return; // keep original job and carton reserved until clear
  a.route=trafficAwarePath(a,recovered).slice(1);a.phase=a.blockedPhase||'toEnd';
  delete a.blockedPhase;
 }
 if(a.trafficYield&&a.trafficYield.stage==='parked'){
  completeTrafficYield(a);return;
 }
 if(a.phase==='service'&&!a.trafficYield){a.wait-=dt;if(a.wait<=0){const stationKey=j?.activeStation;const isPack=stationKey&&j?.activeStage==='packing';if(isPack&&!window.DocklineEquipment229?.healthy?.('pack',stationKey)){a.wait=0;return;}staffTaskCompleted(a,j?.activeStage||'inbound');if(isPack)window.DocklineEquipment229?.worked?.('pack',stationKey);finishLeg(a);}return;}
 if(!a.route.length){
  a.trafficTile=null;a.trafficWait=0;a.trafficBlocker=null;
  if(a.trafficYield){completeTrafficYield(a);return;}
  if(a.phase==='toStart'){
   a.phase='toEnd';a.carrying=(j.kind==='relocate372'&&j.step===1)||j.kind==='dockUnload'||j.kind==='putaway'||j.kind==='receive'||(j.kind==='retrieve'&&j.step===1)||(j.kind==='return'&&j.step===0)||(j.kind==='auditCarry'&&((j.direction==='in'&&j.step===1)||(j.direction==='out'&&j.step===0)));
   if(j.kind==='receive'){const b=state.boxes.find(b=>b.id===j.boxId);if(b)b.dockBuffered=false;}
   if(j.kind==='putaway'){
    const b=state.boxes.find(b=>b.id===j.boxId);
    if(b?.scaleBuffered&&tile(...a.from)==='sort')b.scaleBuffered=false;
   }
   const nextLeg=path([a.x,a.y],a.to,a.kind);
   if(!nextLeg){a.phase='routeBlocked';a.blockedPhase='toEnd';a.route=[];return;}
   a.route=trafficAwarePath(a,nextLeg).slice(1);
   if(!a.route.length){a.phase='service';a.wait=a.service;}
  }else if(a.phase==='toEnd'){a.phase='service';a.wait=a.service;}
  return;
 }
 const dest=a.route[0];
 if(!traversable(tile(...dest),a.kind,...dest)){
  // Construction can invalidate a route already assigned to a worker.
  // Replan from its physical location; do not move into the blocked cell.
  const target=a.phase==='toStart'?a.from:a.to;
  const replacement=target&&path([a.x,a.y],target,a.kind);
  if(replacement){a.route=replacement.slice(1);a.trafficTile=null;return;}
  a.blockedPhase=a.phase;a.phase='routeBlocked';a.route=[];
  a.trafficTile=null;return;
 }
 if(movingRobot(a)&&window.DocklineTraffic384&&!window.DocklineTraffic384.permit(state,a,a.route,gameTimeAbsolute()))return;
 if(window.DocklineTraffic235&&!window.DocklineTraffic235.permit(state,a,dest,dt))return;
 if(movingRobot(a)){
  if(!a.trafficTile){
   const blocker=robotOccupier(a,dest);
   if(blocker){
    a.trafficWait=(a.trafficWait||0)+dt;
    a.trafficBlocker=blocker.id;
    if(a.trafficWait>1.5&&Math.abs(a.x-Math.round(a.x))<.03&&Math.abs(a.y-Math.round(a.y))<.03){
     const alt=!a.trafficYield?trafficAlternative(a):null;
     if(alt?.length&&K(...alt[0])!==K(...dest)){
      a.route=alt;a.trafficWait=0;a.trafficBlocker=null;return;
     }
     // Only a robot with right of way asks the other to reverse.
     if(!a.trafficYield&&requestTrafficYield(a,blocker)){
      a.trafficWait=0;return;
     }
     // If there's no reachable passing bay, this is physically blocked.
    }
    return;
   }
   a.trafficTile=[...dest];a.trafficWait=0;a.trafficBlocker=null;
  }
 }
 const dx=dest[0]-a.x,dy=dest[1]-a.y,d=Math.hypot(dx,dy);
 const speed=(['agv','lift','packbot'].includes(a.kind)?rdRobotSpeed(a):staffEfficiency(a,staffSkillFor(a.kind==='picker'?'picking':a.kind==='packer'?'packing':'inbound')))*(window.DocklineIncidents?.robotFactor(activeSiteId,a)??1);
 const move=speed*dt;
 window.DocklineMetrics385?.movement(state,a,d<=move+.001?d:move,!!a.carrying,false);
 if(d<=move+.001){
  a.x=dest[0];a.y=dest[1];a.route.shift();a.trafficTile=null;
  if(a.kind==='agv'){const beforeDrain=a.battery;a.battery=Math.max(5,a.battery-.16/(1+.25*rdLevel('battery')));window.DocklineEnergy382?.record(state,'used',beforeDrain-a.battery);}
 }else{a.x+=dx/d*move;a.y+=dy/d*move;}
}

let dispatchClock=0;
function stageBelt(j){
 if(j.kind!=='retrieve'||![3,4].includes(j.flow))return null;
 if(j.step===(j.flow===4?3:2))return beltPath(j.pickStation?stationPosition(j.pickStation):all('pick')[0],j.packStation?stationPosition(j.packStation):all('pack')[0]);
 if(j.step===(j.flow===4?5:4))return beltPath(j.packStation?stationPosition(j.packStation):all('pack')[0],all('outbound')[0]);
 return null;
}
function advanceStageConveyors(dt){
 const lanes=new Set();
 for(const j of [...state.jobs]){
  if(!j.beltActive||window.DocklineIncidents?.blockedConveyor(activeSiteId,j.beltRoute))continue;
  const b=state.boxes.find(x=>x.id===j.boxId);
  if(!b){j.beltActive=false;continue;}
  const lane=String(j.beltStep)+':'+(j.beltRoute?.map(p=>K(...p)).join('|')||'');lanes.add(lane);
  const previousBeltProgress=j.beltProgress;
  const mergeGrant=window.DocklineMerge223?.permit?.(j,j.beltRoute,j.beltProgress,dt*.55,activeSiteId)??dt*.55;j.beltProgress+=window.DocklineEquipment229?.permitRoute?.(j.beltRoute,j.beltProgress,mergeGrant)??mergeGrant;window.DocklineEquipment229?.passageRoute?.(j.beltRoute,previousBeltProgress,j.beltProgress);
  window.DocklineThroughput220?.segmentMoved?.(j,j.beltRoute,previousBeltProgress,j.beltProgress,activeSiteId,gameTimeAbsolute());
  window.DocklineMaintenance225?.recordCrossing?.(j,j.beltRoute,previousBeltProgress,j.beltProgress,activeSiteId);
  if(j.beltProgress>=j.beltRoute.length-1){
   j.beltActive=false;j.beltRoute=null;
   finishLeg({kind:'conveyor',work:j.id,phase:'service'});
  }
 }
 for(const j of state.jobs){
  if(j.kind!=='retrieve'||![3,4].includes(j.flow)||!(j.flow===4?[3,5]:[2,4]).includes(j.step)||j.agentId!==null||j.beltActive)continue;
  const route=stageBelt(j);if(!route||window.DocklineIncidents?.blockedConveyor(activeSiteId,route))continue;
  const lane=String(j.step)+':'+route.map(p=>K(...p)).join('|');if(lanes.has(lane))continue;
  const b=state.boxes.find(x=>x.id===j.boxId);
  if(!b||!(j.step===(j.flow===4?3:2)?b.status==='atPick':b.status==='packing'))continue;
  j.beltActive=true;j.beltRoute=route;j.beltProgress=0;j.beltStep=j.step;lanes.add(lane);
 }
}
function advanceConveyors(dt){
 window.DocklineMerge223?.beginTick?.(state,activeSiteId,gameTimeAbsolute(),dt);
 advanceStageConveyors(dt);
 // Conveyor lines move cartons without handlers or AGVs.
 // Human dock unloading feeds one carton at a time. Forklift drop-off points
 // may feed up to 10 cartons in parallel so a full forklift batch can travel
 // to the scale together.
 for(const j of [...state.jobs]){
  if(j.kind!=='receive'||!j.conveyorActive||window.DocklineIncidents?.blockedConveyor(activeSiteId,j.conveyorRoute))continue;
  const b=state.boxes.find(b=>b.id===j.boxId);
  if(!b){state.jobs=state.jobs.filter(x=>x!==j);continue;}
  const previousConveyorProgress=j.conveyorProgress;
  const mergeGrant=window.DocklineMerge223?.permit?.(j,j.conveyorRoute,j.conveyorProgress,dt*.75,activeSiteId)??dt*.75; j.conveyorProgress+=window.DocklineEquipment229?.permitRoute?.(j.conveyorRoute,j.conveyorProgress,mergeGrant)??mergeGrant;window.DocklineEquipment229?.passageRoute?.(j.conveyorRoute,previousConveyorProgress,j.conveyorProgress); // release is coordinated at shared tiles
  window.DocklineThroughput220?.segmentMoved?.(j,j.conveyorRoute,previousConveyorProgress,j.conveyorProgress,activeSiteId,gameTimeAbsolute());
  window.DocklineMaintenance225?.recordCrossing?.(j,j.conveyorRoute,previousConveyorProgress,j.conveyorProgress,activeSiteId);
  if(j.conveyorProgress>=j.conveyorRoute.length-1){
   const end=j.conveyorRoute.at(-1);
   b.status='atScale';b.scaleLocation=[...end];b.scaleTarget=null;b.scaleBuffered=true;
   state.jobs=state.jobs.filter(x=>x!==j);
   log('Conveyor delivered carton',`#${b.id} arrived at ${rackName(K(...end))} scale from ${rackName(b.inboundDock)}.`);
  }
 }
 const activeBySource=new Map(),reservedByScale=new Map();
 for(const j of state.jobs){
  if(j.kind!=='receive'||!j.conveyorActive)continue;
  const b=state.boxes.find(x=>x.id===j.boxId);if(!b)continue;
  const source=conveyorSourceForBox(b,j);if(source)activeBySource.set(source,(activeBySource.get(source)||0)+1);
  const dest=j.conveyorRoute?.at(-1);if(dest){const key=K(...dest);reservedByScale.set(key,(reservedByScale.get(key)||0)+1);}
 }
 const groups=new Map();
 for(const j of state.jobs){
  if(j.kind!=='receive'||j.agentId!==null||j.conveyorActive)continue;
  const b=state.boxes.find(b=>b.id===j.boxId);
  if(!b||!['dock','forkdrop'].includes(b.status))continue;
  const source=b.status==='forkdrop'?b.dropPoint:b.inboundDock;
  const route=receivingRouteFor(b);
  if(!source||!route||window.DocklineIncidents?.blockedConveyor(activeSiteId,route))continue;
  const key=source+'>'+K(...route.at(-1));
  if(!groups.has(key))groups.set(key,{source,route,jobs:[],forklift:b.status==='forkdrop'});
  groups.get(key).jobs.push(j);
 }
 for(const group of groups.values()){
  const destKey=K(...group.route.at(-1));
  const already=activeBySource.get(group.source)||0;
  const limit=group.forklift?FORKDROP_BATCH:1;
  const available=Math.max(0,scaleFree(destKey)-(reservedByScale.get(destKey)||0));
  const allowance=Math.min(limit-already,available,group.jobs.length);
  if(allowance<=0)continue;
  for(const j of group.jobs.slice(0,allowance)){
   const b=state.boxes.find(x=>x.id===j.boxId);if(!b)continue;
   j.conveyorActive=true;j.conveyorRoute=group.route;j.conveyorProgress=0;j.conveyorSource=group.source;
   b.status='toScale';b.scaleTarget=destKey;b.dockBuffered=false;
   activeBySource.set(group.source,(activeBySource.get(group.source)||0)+1);
   reservedByScale.set(destKey,(reservedByScale.get(destKey)||0)+1);
  }
 }
}
function settlePayroll(){
 const charge=Math.round((state.payrollAccrued||0)*100)/100;
 if(charge>0){state.cash-=charge;state.expenses+=charge;state.payrollPaid=(state.payrollPaid||0)+charge;window.DocklineFinance?.tagExpense(charge,activeSiteId,'warehouse.payroll','Hourly warehouse payroll');}
 state.payrollAccrued=0;
}
function simulate(dt){
 if(!state.running)return;
 dt=Math.min(dt,.15);
 window.DocklineV368?.before?.(activeSiteId,state,gameTimeAbsolute(),dt,storageSummary);
 dl332ReleaseStaleFlags();
 dl330ApplyCrew();
 const oldHour=Math.floor((state.time+1e-6)/HOUR);
 workforceTick(dt);
 qc260Tick(dt);
 workplaceTick(dt);
 lifeTick(dt);
 window.DocklineMaintenanceTeams226?.tick?.(dt);window.DocklineEquipment229?.tick?.(dt);window.DocklineParts231?.tick?.(dt);window.DocklineService230?.tick?.(dt);window.DocklineChain236?.tick?.(dt);window.DocklinePredict238?.tick?.(dt);window.DocklineFix239?.tick?.(dt);
 window.DocklineArchitecture?.tick(dt);
 automationTick(dt);
 const headcount=state.agents.filter(a=>isHuman(a)&&shiftActive(a)).length;
 state.payrollAccrued=(state.payrollAccrued||0)+staffExpenseRate()*dt/HOUR;
 window.DocklineIncidents?.tickSite(dt,activeSiteId);
 advanceVehicles(dt);
 progressRobotResearch(dt);
 autoStartDockUnloading();
 advanceAudit(dt);
 autoFlowStep(dt);
 window.DocklineReplenishment?.tick(state,gameTimeAbsolute(),(id,k,l,c)=>startRelocation372(id,k,l,c,true));
 advanceConveyors(dt);
 window.DocklineThroughput220?.observe?.(dt,state,activeSiteId,gameTimeAbsolute());
 state.dispatchClock=(state.dispatchClock||0)+dt;
 if(state.dispatchClock>=.24){state.dispatchClock%=.24;window.DocklineTaskRecovery?.tick(state,gameTimeAbsolute(),{blocked:a=>!!window.DocklineIncidents?.blockedRobot(activeSiteId,a.id),idle:idleAgent,leg:j=>jobLegs(j)[j.step],reachable:(a,l)=>!!(path([a.x,a.y],l.from,a.kind)&&path(l.from,l.to,a.kind)),available:a=>staffAvailable(a)&&!window.DocklineIncidents?.blockedRobot(activeSiteId,a.id)});assignTasks();}
 // Sort by ID for deterministic right-of-way and reserve the next route tile.
 for(const a of (window.DocklineTraffic235?.sortAgents?.(state,state.agents)||[...state.agents].sort((a,b)=>a.id-b.id))){if(window.DocklineTraffic235?.preAdvance?.(state,a,dt))continue;if(!window.DocklineSupplier234?.advanceAgent?.(a,dt))advanceAgent(a,dt);}
 window.DocklineMetrics385?.tick(state,dt);
 state.time+=dt;
 window.DocklineTraffic383?.observe(state,gameTimeAbsolute());
 if(!simulatingBackground){window.DocklineWorld?.tick(dt);window.DocklineContracts?.tick();}
 checkStageDeadlines();
 if(Math.floor((state.time+1e-6)/HOUR)>oldHour){
  settlePayroll();
  settleAutomationPower();
  log('Hourly payroll settled',`${headcount} employees · ${MONEY(staffExpenseRate())} / game hour including grade, overtime and supervisors.`);
 }
 if(state.time>=SHIFT)endDay();
 window.DocklineV368?.after?.(activeSiteId,state,gameTimeAbsolute());
}
function dailyCost(){let kinds=agentKinds();return 320+kinds.agvs*145+kinds.lifts*360+kinds.packbots*260+state.agents.filter(a=>a.kind==='forklift').length*190+state.agents.filter(a=>a.kind==='packMachine').length*140+state.agents.filter(a=>a.kind==='pickArm').length*90+Object.keys(state.racks).length*12;}
function endDay(){state.time=Math.max(0,state.time-SHIFT);let cost=dailyCost();state.cash-=cost;state.expenses+=cost;window.DocklineFinance?.tagExpense(cost,activeSiteId,'warehouse.facility','Daily warehouse facility overhead');for(const o of state.orders){if(o.deadlineVersion!==1&&o.shipped<o.qty&&o.due<state.day&&!o.late){o.late=true;state.failed++;const penalty=Math.round(o.fee*.07);state.cash-=penalty;state.expenses+=penalty;window.DocklineFinance?.tagExpense?.(penalty,activeSiteId,'warehouse.late_penalty','One-time overdue order penalty');state.rep=cap(state.rep-2,0,100);log('Outbound late','Order #'+o.id+' ('+offerLines(o).length+' product lines) is late; contract remains active.');}}
log('Day closed','Operating costs '+MONEY(cost)+'. '+stored()+' boxes in storage.');state.day++;refreshTrucks();log('Inbound schedule renewed',`${all('inbound').length} inbound dock(s) × ${TRUCKS_PER_DOCK} trucks = ${state.trucks.length} new full-load truck offers for Day ${state.day}.`);generateOffers();if(!simulatingBackground){save();render();}}
let dl369FastForwardBusy=false,dl369ImportBusy=false;
async function fastForward(seconds){
 if(dl369FastForwardBusy||dl369ImportBusy||!Number.isFinite(seconds)||seconds<=0)return false;
 dl369FastForwardBusy=true;
 // Yield between chunks so the browser remains responsive over a 2-hour warehouse day.
 const wasRunning=sharedRun;
 const controls=['day','hour','run','speed','import','reset'].map(id=>$(id)).filter(Boolean);
 const disabled=controls.map(e=>e.disabled);
 controls.forEach(e=>e.disabled=true);
 sharedRun=false;for(const local of multiSiteStates.values())local.running=false;
 let remaining=seconds,steps=0,completed=false;
 try{
  while(remaining>0.000001){
   const amount=Math.min(.15,remaining);
   advanceCompany(amount);
   remaining-=amount;
   if(++steps%450===0){$('clock').textContent='Fast-forwarding · '+Math.round((seconds-remaining)/seconds*100)+'%';await new Promise(r=>setTimeout(r,0));}
  }
  completed=true;return true;
 }finally{
  sharedRun=completed&&wasRunning;
  for(const local of multiSiteStates.values())local.running=sharedRun;
  dl369FastForwardBusy=false;
  controls.forEach((e,i)=>e.disabled=disabled[i]);
  if(completed){save();render();}
 }
}
function startStop(){if(dl369FastForwardBusy||dl369ImportBusy)return;sharedRun=!sharedRun;for(const loc of multiSiteStates.values())loc.running=sharedRun;save();render();}
function changeTool(t){window.DocklineArchitecture?.selectFloor(1);interiorMoving=null;interiorStationMoving=null;state.tool=t;renderTools();$('mapBadge').textContent=TILE[t][0]+' mode';}
function changeTab(t){document.querySelectorAll('[data-tab]').forEach(el=>el.classList.toggle('active',el.dataset.tab===t));for(let id of ['receive','storage','dispatch','fleet','workers','automation','tasks','contracts'])$(id+'Pane').classList.toggle('hidden',id!==t);render();}
function boxTag(b){if(b.unknown)return `#${b.id} · ${PRODUCTS[b.sku].name} · <b>UNKNOWN QUANTITY</b> · ${b.gross.toFixed(1)} kg`;return b.scan?`#${b.id} · ${PRODUCTS[b.sku].name} · ${b.qty} pcs × ${PRODUCTS[b.sku].unit} kg + 0.6 kg packaging = <b>${b.gross.toFixed(1)} kg</b>`:`#${b.id} · ${PRODUCTS[b.sku].name} · ${b.qty} pcs · <b>Not yet weighed</b>`;}
function safe(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function renderTools(){$('tools').innerHTML=Object.entries(TILE).map(([k,t])=>`<button class="tool ${state.tool===k?'selected':''}" data-tool="${k}"><span class="symbol">${t[2]}</span><strong>${t[0]}</strong><small>${['inbound','outbound'].includes(k)?MONEY(t[1])+' · WALL ONLY':k==='inspect'?'Select / pan':k==='erase'?'Remove':MONEY(t[1])}</small></button>`).join('');document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>changeTool(b.dataset.tool));renderInteriorEditor();}
function renderSelection(){
 const e=$('selectionPanel');
 if(!selected){e.textContent='Click a rack while Inspect is active.';return;}
 const [x,y]=selected,t=tile(x,y),k=K(x,y);
 if(t!=='rack'){
  const dropInfo=t==='forkdrop'?`<p><b>${dropLoad(k)} / ${FORKDROP_CAP} cartons</b> at the forklift handoff.</p><p>${dropRoute([x,y])?'CONNECTED · Conveyor to scale':'NOT CONNECTED · Build a conveyor chain from this tile to a scale.'}</p><p>Inbound forklifts unload up to 10 cartons per action here. Workers load outbound trucks. A connected forklift drop-off can release up to 10 cartons onto the scale conveyor together.</p>`:'';
  e.innerHTML=`<h3>${rackName(k)} · ${interiorSelection()?.kind?INTERIOR_ROOM[interiorSelection().kind].name:interiorSelection()?.type?INTERIOR_CATALOG[interiorSelection().type].name:TILE[t]?.[0]||'Floor'}</h3><div class="hint">${t==='road'?'Connected roads carry small AGVs.':dropInfo||'Use building tools to customize this tile.'}</div>`;return;
 }
 const r=state.racks[k],busy=cacheOwner(k),physical=state.boxes.filter(b=>shelfBox(b)&&b.location.rack===k).length,
  planned=state.boxes.filter(b=>plannedBox(b)&&b.target.rack===k).length,held=state.boxes.filter(b=>heldReturnBox(b)&&b.location.rack===k).length,used=physical+planned+held;
 e.innerHTML=`<h3>${rackName(k)} · ${r.levels} levels</h3>
 <div class="hint"><b>${physical} physically stored</b> · ${r.levels*8-physical} empty / ${r.levels*8} total · ${planned} inbound reserved · ${state.boxes.filter(b=>heldReturnBox(b)&&b.location.rack===k).length} returning reserved. Four columns per rack.</div>
 <div class="meter"><b style="width:${used/(r.levels*8)*100}%"></b></div>
 <div class="cachepanel"><b>C01 · TRANSFER CACHE</b><span>${busy?`Box #${busy.id} · ${busy.status}`:'AVAILABLE'}</span><small>1 carton temporarily; no permanent storage</small></div>
 <div class="quick"><button class="primary small" data-rackup="${k}" ${r.levels>=24?'disabled':''}>↑ Upgrade +4 levels · ${MONEY(2400+r.levels*460)}</button></div>
 <div class="hint">L01–L04: workers · L05–L24: big lift robot<br>C02 = 3, C03 = 3, C04 = 2 cartons per level</div>
 <div class="address-list">${Array.from({length:r.levels},(_,i)=>{const l=i+1,n=levelBoxes(k,l).length;return `<button class="small ${l===selectedLevel?'selected':''} ${l>4?'tall':''} ${n===8?'full':''}" data-level="${l}">L${String(l).padStart(2,'0')}<br>${levelBoxes(k,l).filter(shelfBox).length}/8${n-levelBoxes(k,l).filter(shelfBox).length?`<br><small>+${n-levelBoxes(k,l).filter(shelfBox).length} allocated (not on shelf)</small>`:''}</button>`;}).join('')}</div>
 <div class="hint"><span class="qty-pill qty-4">4 green</span> <span class="qty-pill qty-3">3 blue</span> <span class="qty-pill qty-2">2 yellow</span> <span class="qty-pill qty-1">1 red</span> <span class="qty-pill qty-unknown">? black</span></div><div class="hint">Choose permanent column on L${String(selectedLevel).padStart(2,'0')}:</div>
 <div class="address-list">${[2,3,4].map(c=>`<button class="small ${selectedColumn===c?'selected':''} ${freeAt(k,selectedLevel,c)===0?'full':''}" data-column="${c}">C0${c}<br>${columnBoxes(k,selectedLevel,c).filter(shelfBox).length}/${COL_CAP[c]}${columnBoxes(k,selectedLevel,c).filter(plannedBox).length?`<br><small>+${columnBoxes(k,selectedLevel,c).filter(plannedBox).length} planned</small>`:''}</button>`).join('')}</div>
 <div class="hint">${rackName(k)}-L${String(selectedLevel).padStart(2,'0')}-C0${selectedColumn} contents:</div>
 <div>${columnBoxes(k,selectedLevel,selectedColumn).map(b=>`<div class="boxline">#${b.id} ${PRODUCTS[b.sku].name} · ${qtyPill(b)} · ${b.gross}kg · ${b.status} ${b.status==='stored'&&!b.unknown?`<button class="small" data-pickbox="${b.id}">Retrieve → Pick</button>`:''}${b.status==='stored'&&b.unknown?`<button class="small" data-inspectbox="${b.id}">Count items</button>`:''}</div>`).join('')||'<p class="hint">Empty storage column</p>'}</div>
 ${selectedBoxId?`<div class="quick"><button class="primary small" data-assign="${selectedBoxId}|${k}|${selectedLevel}|${selectedColumn}">Put box #${selectedBoxId} here via C01</button></div>`:''}`;
 e.querySelector('[data-rackup]')?.addEventListener('click',()=>upgradeRack(k));
 e.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{selectedLevel=Number(b.dataset.level);renderSelection();});
 e.querySelectorAll('[data-column]').forEach(b=>b.onclick=()=>{selectedColumn=Number(b.dataset.column);renderSelection();});
 e.querySelector('[data-assign]')?.addEventListener('click',()=>assignBox(selectedBoxId,k,selectedLevel,selectedColumn));
 e.querySelectorAll('[data-pickbox]').forEach(b=>b.onclick=()=>pickAddressBox(+b.dataset.pickbox));e.querySelectorAll('[data-inspectbox]').forEach(b=>b.onclick=()=>queueCount(+b.dataset.inspectbox));
}

// v3.3.9 — Advanced Receiving Dock Operations. Persist only operator decisions;
// never allocate inventory, issue a financial journal entry, or complete a shipment here.
const DL330_WORDS={
 en:{title:'Receiving control tower',intro:'Live truck and rail arrivals · real buffer capacity · native unloading crews',docks:'Inbound dock capacity',queue:'Incoming truck / rail queue',crew:'Receiving staff allocation',none:'No shipments awaiting arrival',auto:'Automatic dock',ordinary:'Standard',priority:'Priority',urgent:'Urgent',at:'At dock',waiting:'Waiting',transit:'In transit',noRoom:'Buffer full',free:'free',used:'used',jobs:'unload jobs',active:'active',staff:'handlers',busy:'busy',pending:'after current job',idle:'idle',rail:'Rail',truck:'Truck',cartons:'cartons',move:'Assign',assign:'Assignment',eta:'ETA',receipt:'Receiving',physical:'Cartons move only through existing unload, weighing and putaway jobs. No early receipt or settlement.',blocked:'Blocked: waiting for real capacity',queueNote:'Priority controls which ready shipment attempts an available dock first. A selected full dock remains waiting.',cancel:'Default allocation',aboard332:'Aboard',staged332:'At buffer',moved332:'Moved downstream',unclassified332:'Unverified stage'},
 de:{title:'Wareneingang-Leitstand',intro:'Live-Lkw- und Zugankünfte · echte Pufferkapazität · Entladeteams',docks:'Kapazität Wareneingang',queue:'Lkw- / Zugwarteschlange',crew:'Personalzuweisung',none:'Keine ausstehenden Lieferungen',auto:'Automatisches Tor',ordinary:'Standard',priority:'Priorität',urgent:'Dringend',at:'Am Tor',waiting:'Wartet',transit:'Unterwegs',noRoom:'Puffer voll',free:'frei',used:'belegt',jobs:'Entladeaufträge',active:'aktiv',staff:'Mitarbeiter',busy:'beschäftigt',pending:'nach aktuellem Auftrag',idle:'frei',rail:'Zug',truck:'Lkw',cartons:'Kartons',move:'Zuweisen',assign:'Zuweisung',eta:'Ankunft',receipt:'Wareneingang',physical:'Kartons bewegen sich nur über echte Entlade-, Wiege- und Einlagerungsaufträge. Keine vorzeitige Buchung.',blocked:'Blockiert: Kapazität fehlt',queueNote:'Priorität bestimmt die Reihenfolge freier Tore; ein gewähltes volles Tor bleibt in Wartestellung.',cancel:'Automatische Zuweisung',aboard332:'Im Fahrzeug',staged332:'Im Puffer',moved332:'Weitertransportiert',unclassified332:'Ungeprüfter Status'},
 pl:{title:'Centrum przyjęć',intro:'Przyjazdy ciężarówek i pociągów · faktyczna pojemność · ekipy rozładunku',docks:'Pojemność ramp',queue:'Kolejka ciężarówek i pociągów',crew:'Przydział personelu',none:'Brak oczekujących transportów',auto:'Automatyczna rampa',ordinary:'Zwykły',priority:'Priorytet',urgent:'Pilny',at:'Przy rampie',waiting:'Oczekuje',transit:'W drodze',noRoom:'Bufor pełny',free:'wolne',used:'zajęte',jobs:'zadania rozładunku',active:'aktywne',staff:'pracownicy',busy:'zajęci',pending:'po bieżącym zadaniu',idle:'wolny',rail:'Kolej',truck:'Ciężarówka',cartons:'kartony',move:'Przydziel',assign:'Przydział',eta:'ETA',receipt:'Przyjęcie',physical:'Kartony przemieszczają tylko istniejące zadania rozładunku, ważenia i składowania. Bez przedwczesnego rozliczenia.',blocked:'Blokada: brak miejsca',queueNote:'Priorytet ustala kolejność przyjęć; wybrana pełna rampa oznacza oczekiwanie.',cancel:'Automatyczny przydział',aboard332:'W pojeździe',staged332:'W buforze',moved332:'Przemieszczone dalej',unclassified332:'Nieznany etap'},
 az:{title:'Qəbul idarəetmə mərkəzi',intro:'Yük maşını və qatar gəlişləri · real bufer tutumu · boşaltma heyəti',docks:'Qəbul doklarının tutumu',queue:'Maşın / qatar növbəsi',crew:'İşçilərin bölgüsü',none:'Gözləyən yük yoxdur',auto:'Avtomatik dok',ordinary:'Standart',priority:'Prioritet',urgent:'Təcili',at:'Dokda',waiting:'Gözləyir',transit:'Yoldadır',noRoom:'Bufer doludur',free:'boş',used:'dolu',jobs:'boşaltma tapşırığı',active:'aktiv',staff:'işçi',busy:'məşğul',pending:'cari işdən sonra',idle:'boş',rail:'Qatar',truck:'Yük maşını',cartons:'qutu',move:'Təyin et',assign:'Bölgü',eta:'Çatma',receipt:'Qəbul',physical:'Qutular yalnız mövcud boşaltma, çəkmə və saxlama işləri ilə hərəkət edir. Erkən qəbul və ödəniş yoxdur.',blocked:'Bloklanıb: yer yoxdur',queueNote:'Prioritet boş doka qəbul sırasını müəyyən edir; seçilmiş dok doludursa yük gözləyir.',cancel:'Avtomatik bölgü',aboard332:'Maşında',staged332:'Buferdə',moved332:'İrəli daşınıb',unclassified332:'Naməlum mərhələ'},
 ru:{title:'Центр приёмки',intro:'Прибытие грузовиков и поездов · реальная вместимость · разгрузочные бригады',docks:'Вместимость приёмных доков',queue:'Очередь грузовиков и поездов',crew:'Распределение персонала',none:'Ожидающих грузов нет',auto:'Автоматический док',ordinary:'Обычный',priority:'Приоритет',urgent:'Срочно',at:'У дока',waiting:'Ожидает',transit:'В пути',noRoom:'Буфер заполнен',free:'свободно',used:'занято',jobs:'задачи разгрузки',active:'активно',staff:'работники',busy:'заняты',pending:'после текущей работы',idle:'свободен',rail:'Поезд',truck:'Грузовик',cartons:'коробок',move:'Назначить',assign:'Назначение',eta:'Прибытие',receipt:'Приёмка',physical:'Коробки перемещаются только существующими задачами разгрузки, взвешивания и размещения. Без досрочного зачисления.',blocked:'Заблокировано: нет места',queueNote:'Приоритет определяет очередь к свободному доку; полный выбранный док означает ожидание.',cancel:'Автораспределение',aboard332:'В транспорте',staged332:'В буфере',moved332:'Перемещено далее',unclassified332:'Неизвестный этап'}
};
function dl330T(){return DL330_WORDS[window.DocklineI18n?.getLanguage?.()]||DL330_WORDS.en;}
// v3.3.9: malformed imported priorities must never outrank a player-selected Urgent arrival.
function dl331Priority(v){const p=Number(v);return Number.isInteger(p)&&p>=0&&p<=2?p:0;}
function dl330Shipments(){return (state.world?.shipments||[]).filter(s=>Number(s.to)===activeSiteId&&['truck','rail'].includes(s.method)&&!s.customerDelivery&&['waiting_vehicle','repositioning','transit','waiting_dock'].includes(s.status)).slice().sort((a,b)=>dl331Priority(b.receivingPriority330)-dl331Priority(a.receivingPriority330)||(Number(a.id)||0)-(Number(b.id)||0));}
function dl330CartonCount(sh){if(sh.fulfillmentOrderId)return Array.isArray(sh.manifest)?sh.manifest.length:0;
 const lines=Array.isArray(sh.manifest)&&sh.manifest.length?sh.manifest:[{sku:sh.sku,qty:sh.qty}];
 return lines.reduce((n,line)=>{const product=PRODUCTS[line.sku];return n+(product&&Number.isInteger(line.qty)&&line.qty>0?Math.ceil(line.qty/Math.max(1,Math.min(4,Math.floor((WEIGHT_CAP-.6)/product.unit)))):0);},0);
}
// v3.3.9: a busy handler must finish its original cargo job before an
// operator's Auto selection takes effect. The optional pending marker is
// saved in v:5 and does not create/replace work, cargo or accounting entries.
function dl330ApplyCrew(){
 const docks=new Set(all('inbound').map(dockKey));let restoreAutomatic=false;
 for(const a of state.agents){
  if(a.kind!=='worker'||a.work)continue;
  if(a.dockAutoPending336){delete a.dockAutoPending336;restoreAutomatic=true;}
  if(!a.manualDock330)continue;
  if(docks.has(a.manualDock330))a.homeDock=a.manualDock330;
  else {delete a.manualDock330;restoreAutomatic=true;}
 }
 if(restoreAutomatic)rebalanceDockStaff();
}
function dl330AssignCrew(id,key){const a=state.agents.find(a=>a.id===Number(id)&&a.kind==='worker');if(!a)return false;
 const valid=all('inbound').map(dockKey);if(key&&!valid.includes(key))return false;
 if(key){a.manualDock330=key;delete a.dockAutoPending336;}
 else {
  // Clearing a preferred dock mid-job is deferred until the native job
  // releases the worker. Without this marker the old homeDock remains sticky.
  if(a.work&&a.manualDock330)a.dockAutoPending336=true;
  delete a.manualDock330;
 }
 if(!a.work){delete a.dockAutoPending336;rebalanceDockStaff();}
 save();renderReceiving();return true;
}
function dl330AssignShipment(id,key,priority){const sh=state.world?.shipments?.find(s=>s.id===Number(id)&&Number(s.to)===activeSiteId&&['truck','rail'].includes(s.method)&&['waiting_vehicle','repositioning','transit','waiting_dock'].includes(s.status));
 if(!sh||sh.customerDelivery)return false;
 if(priority!==undefined){if(![0,1,2].includes(Number(priority)))return false;sh.receivingPriority330=Number(priority);}
 if(key!==undefined){const valid=all('inbound').map(dockKey);if(key&&!valid.includes(key))return false;if(key)sh.receivingDock330=key;else delete sh.receivingDock330;}
 save();renderReceiving();return true;
}
function dl330Snapshot(){const docks=all('inbound').map(dockKey);const incoming=dl330Shipments();
 return {siteId:activeSiteId,siteDay:state.day,queue:incoming.map(s=>({id:s.id,method:s.method,status:s.status,priority:dl331Priority(s.receivingPriority330),dock:s.receivingDock330||null,cartons:dl330CartonCount(s),reason:s.waitReason||''})),docks:docks.map(key=>({key,capacity:DOCK_CAP,used:dockOccupancy(key),free:dockFree(key),movement:dl332DockMovement(key),queued:state.vehicles.filter(v=>v.kind==='inbound'&&v.dock===key&&v.phase==='queued').length,activeJobs:state.jobs.filter(j=>j.kind==='dockUnload'&&state.deliveries.some(d=>d.id===j.deliveryId&&d.dock===key&&j.agentId!=null)).length,crew:state.agents.filter(a=>a.kind==='worker'&&a.homeDock===key).map(a=>a.id)}))};
}
window.DocklineDock332={movement:key=>dl332DockMovement(key),reconcile:()=>dl332ReleaseStaleFlags(),capacity:key=>dockFree(key)};
function dl330Panel(){const L=dl330T(),docks=all('inbound').map(dockKey),incoming=dl330Shipments(),crew=state.agents.filter(a=>a.kind==='worker').sort((a,b)=>a.id-b.id);
 const optDock=(current,all=true)=>`${all?`<option value="">${safe(L.auto)}</option>`:''}${docks.map(k=>`<option value="${k}" ${k===current?'selected':''}>${safe(rackName(k))} · ${dockFree(k)} ${safe(L.free)}</option>`).join('')}`;
 const metrics=docks.map(k=>{const used=dockOccupancy(k),handlers=crew.filter(a=>a.homeDock===k),active=state.jobs.filter(j=>j.kind==='dockUnload'&&j.agentId!=null&&state.deliveries.some(d=>d.id===j.deliveryId&&d.dock===k)).length;
 const movement=dl332DockMovement(k);
 const vehicles=state.vehicles.filter(v=>v.kind==='inbound'&&v.dock===k&&!['departing','gone'].includes(v.phase)),queued=vehicles.filter(v=>v.phase==='queued').length;
 return `<div class="dl330-bay"><div class="dl330-flex"><strong>⇣ ${safe(rackName(k))}</strong><span>${used}/${DOCK_CAP} · ${dockFree(k)} ${safe(L.free)}</span></div><div class="dl330-track"><i style="width:${Math.min(100,used/DOCK_CAP*100)}%;background:${dockFree(k)<25?'#e98f77':'#79c8a6'}"></i></div><div class="dl330-mini">👷 ${handlers.length} ${safe(L.staff)} · ${active} ${safe(L.active)} · 🚚 ${queued} ${safe(L.waiting)} · ${safe(L.jobs)} ${state.jobs.filter(j=>j.kind==='dockUnload'&&state.deliveries.some(d=>d.id===j.deliveryId&&d.dock===k)).length}</div><div class="dl330-mini" data-dl332-physical="${k}">🚚 ${movement.aboard} ${safe(L.aboard332)} · 📦 ${movement.staged} ${safe(L.staged332)} · ➜ ${movement.moved} ${safe(L.moved332)}${movement.unclassified?' · ⚠ '+movement.unclassified+' '+safe(L.unclassified332):''}</div></div>`;}).join('');
 const rows=incoming.slice(0,30).map(sh=>{const desired=sh.receivingDock330||'',needed=dl330CartonCount(sh),free=desired?dockFree(desired):docks.reduce((n,k)=>Math.max(n,dockFree(k)),0),blocked=needed>0&&free<needed;
 const progress=sh.status==='waiting_dock'?100:Math.max(0,Math.min(100,100*(Number(sh.time)||0)/Math.max(1,Number(sh.duration)||1)));
 return `<div class="dl330-row"><div class="dl330-flex"><strong>${sh.method==='rail'?'🚆':'🚚'} #${sh.id} · ${safe(L[sh.method])} · ${needed} ${safe(L.cartons)}</strong><span class="dl330-state ${blocked?'dl330-stop':''}">${blocked?safe(L.noRoom):safe(sh.status==='waiting_dock'?L.waiting:sh.status==='transit'?L.transit:L.waiting)}</span></div><div class="dl330-trip"><i style="width:${progress.toFixed(1)}%"></i></div><div class="dl330-controls"><label>${safe(L.assign)}<select data-dl330-dock="${sh.id}">${optDock(desired)}</select></label><label>⚑<select data-dl330-priority="${sh.id}">${[L.ordinary,L.priority,L.urgent].map((name,i)=>`<option value="${i}" ${dl331Priority(sh.receivingPriority330)===i?'selected':''}>${safe(name)}</option>`).join('')}</select></label></div>${sh.waitReason?`<small class="dl330-mini">${safe(sh.waitReason)}</small>`:''}</div>`;}).join('');
 const staff=crew.map(a=>`<label class="dl330-staff"><span>#${a.id} ${a.work?'● '+safe(L.busy):'○ '+safe(L.idle)} ${a.work?'· '+safe(L.pending):''}</span><select data-dl330-crew="${a.id}">${optDock(a.dockAutoPending336?'':(a.manualDock330||a.homeDock))}</select></label>`).join('');
 return `<section class="card dl330-tower" id="dl330Tower"><div class="dl330-flex"><div><h3>🚦 ${safe(L.title)} · v3.4.7</h3><p class="subtext">${safe(L.intro)}</p></div><span class="chip">${safe(L.receipt)} · ${incoming.length}</span></div><h4>${safe(L.docks)}</h4><div class="dl330-bays">${metrics||`<p class="subtext">${safe(L.none)}</p>`}</div><h4>${safe(L.queue)}</h4><p class="subtext">${safe(L.queueNote)}</p><div class="dl330-queue">${rows||`<p class="subtext">${safe(L.none)}</p>`}</div><details class="dl330-crew"><summary>👷 ${safe(L.crew)} · ${crew.length}</summary><div class="dl330-staffgrid">${staff}</div></details><p class="subtext dl330-note">${safe(L.physical)}</p></section>`;
}
function dl330Bind(root){for(const sel of root.querySelectorAll('[data-dl330-dock]'))sel.onchange=()=>dl330AssignShipment(sel.dataset.dl330Dock,sel.value,undefined);
 for(const sel of root.querySelectorAll('[data-dl330-priority]'))sel.onchange=()=>dl330AssignShipment(sel.dataset.dl330Priority,undefined,sel.value);
 for(const sel of root.querySelectorAll('[data-dl330-crew]'))sel.onchange=()=>dl330AssignCrew(sel.dataset.dl330Crew,sel.value);
}
function dl330DrawOverlay(){if(!colorfulWarehouse()||camera.mode!=='iso')return;
 const time=performance.now()/850;
 for(const [x,y] of all('inbound')){const key=K(x,y),capacity=dockOccupancy(key),active=state.jobs.some(j=>j.kind==='dockUnload'&&j.agentId!=null&&state.deliveries.some(d=>d.id===j.deliveryId&&d.dock===key));
 const waiting=dl330Shipments().filter(sh=>!sh.receivingDock330||sh.receivingDock330===key).some(sh=>sh.status==='waiting_dock');
 const p=proj(x+.5,y+.5,37),pct=Math.min(1,capacity/DOCK_CAP),color=capacity>=DOCK_CAP?'#f28b84':active?'#91e2b1':waiting?'#ffd189':'#94c3da';
 ctx.save();ctx.lineWidth=3;ctx.strokeStyle='#1b3545';ctx.beginPath();ctx.arc(p[0],p[1],12,0,Math.PI*2);ctx.stroke();ctx.strokeStyle=color;ctx.beginPath();ctx.arc(p[0],p[1],12,-Math.PI/2,-Math.PI/2+Math.PI*2*pct);ctx.stroke();
 if(active){const v=(time+(x*3+y))%1;const a=proj(x+.5,y+.5,8+v*25);ctx.fillStyle='#ffde9e';ctx.fillRect(a[0]-3,a[1]-3,6,6);}
 ctx.fillStyle='#e8f6fa';ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.fillText(String(capacity),p[0],p[1]+3);ctx.restore();
 }
}

function renderReceiving(){
 const docks=all('inbound'),expanded=new Set([...$('receivingList').querySelectorAll('details[open][data-delivery]')].map(d=>d.dataset.delivery));
 const pending=state.deliveries.filter(d=>!d.paid).slice().reverse(),recentDone=state.deliveries.filter(d=>d.paid).slice(-3).reverse();
 let html=`<div class="card" style="border-color:var(--lime)"><div class="row"><div><h3>Scale → storage automation</h3><p class="subtext">${state.autoReceiving?'ACTIVE · automatically weigh, repack and assign cartons':'MANUAL · cartons wait for Weigh and Auto-assign'} · physical transport still requires workers/AGVs and free storage.</p></div><button class="small ${state.autoReceiving?'primary':''}" id="toggleAutoReceive">Auto Receive: ${state.autoReceiving?'ON':'OFF'}</button></div><p class="hint">A full scale, missing staff, blocked rack cache, or missing lift can still hold cartons; check 5 · Tasks for the exact reason.</p></div><details class="receiving-rules"><summary>Delivery schedules, capacity & conveyor rules</summary><div class="note"><b>Next scheduled inbound:</b> ${nextInboundSchedule()}. Each dock has <b>two scheduled offers per day</b>. After those are used, book an additional 25-box truck for <b>${MONEY(1100+EXTRA_DISPATCH_FEE)}</b> (normal booking + express-dispatch fee). One extra per dock per game hour.
 <div class="quick">${docks.map(d=>{const k=dockKey(d),hasRegular=state.trucks.some(t=>t.day===state.day&&t.dock===k&&!t.extra),free=dockFree(k),wait=extraTruckWait(k),ok=!hasRegular&&free>=25&&wait<=0&&state.cash>=1100+EXTRA_DISPATCH_FEE;
 return `<button class="small ${ok?'primary':''}" data-extra="${k}" ${ok?'':'disabled'}>+ Extra truck ${rackName(k)}${wait>0?' · cooldown':free<25?' · dock full':hasRegular?' · scheduled offers first':''}</button>`;}).join('')}</div></div><div class="note"><b>Automatic truck unloading:</b> ${state.vehicles.filter(v=>v.kind==='inbound'&&v.phase!=='gone').length} inbound truck(s) in yard. When a truck parks, the dock's available workers and forklifts start unloading automatically. Worker: 1 box/action; forklift: up to 10. <b>Start the warehouse simulation to move trucks and people.</b></div><div class="note"><b>Scale capacity:</b> ${all('sort').map(p=>rackName(K(...p))+': '+scaleOccupancy(K(...p))+'/100 ('+scaleIncoming(K(...p))+' en route)').join(' · ')||'No scale'}. At 100 cartons, receiving waits at the dock. Each dock holds 75 cartons; new trucks require 25 free places.</div><div class="note"><b>Receiving flow:</b> Dock worker carries each carton from its own dock to the nearest reachable scale. Build a continuous conveyor line between dock and scale to automate this leg. Weigh only cartons at the scale. <b>Empty docks can be demolished and relocated.</b></div><div class="note"><b>Delivery schedule:</b> ${docks.length} inbound dock(s) × ${TRUCKS_PER_DOCK} trucks/day = <b>${docks.length*TRUCKS_PER_DOCK} fresh offers per day</b>. Each truck starts with <b>25 cartons</b>. Cartons must be repacked to at most four identical items and ≤30 kg before storage. Unaccepted offers expire at day-end.</div></details>`;
 for(const dock of docks){
  const key=dockKey(dock),offers=state.trucks.filter(t=>t.dock===key&&!t.extra),accepted=state.deliveries.filter(d=>d.dock===key&&d.arrivalDay===state.day&&!d.extra).length,extras=state.deliveries.filter(d=>d.dock===key&&d.arrivalDay===state.day&&d.extra).length,occupiedDock=dockOccupancy(key),freeDock=dockFree(key),extraWait=extraTruckWait(key);
  const myCrew=state.agents.filter(a=>a.kind==='worker'&&a.homeDock===key);
  const inboundVehicles=state.vehicles.filter(v=>v.kind==='inbound'&&v.dock===key&&v.phase!=='gone');
  const dockTasks=state.jobs.filter(j=>j.kind==='dockUnload'&&state.deliveries.find(d=>d.id===j.deliveryId)?.dock===key);
  const unloadingNow=dockTasks.filter(j=>j.agentId!==null).length;
  const truckPhase=inboundVehicles.find(v=>v.phase==='parked')?'TRUCK PARKED':inboundVehicles.find(v=>v.phase==='arriving')?'TRUCK APPROACHING':inboundVehicles.find(v=>v.phase==='queued')?'TRUCK QUEUED':'NO PARKED TRUCK';
  const dockStatus=dockTasks.length ? !state.running?'PAUSED — START WAREHOUSE':myCrew.length===0&&!state.agents.some(a=>a.kind==='forklift')?'NO HANDLER OR FORKLIFT':unloadingNow?`UNLOADING · ${unloadingNow} ACTIVE`:'WAITING FOR FREE CREW' : 'READY';
  html+=`<div class="card" data-dock="${key}"><div class="row"><h3>⇣ Dock ${rackName(key)}</h3><span class="chip">${accepted}/${TRUCKS_PER_DOCK} SCHEDULED USED · ${offers.length} LEFT · ${extras} EXTRA</span></div>
   <div class="subtext"><b>${truckPhase} · ${dockStatus} · ${myCrew.length} handlers assigned, ${myCrew.filter(a=>a.work).length} busy · ${state.agents.filter(a=>a.kind==='forklift').length} forklift(s) shared</b></div>
   <div class="subtext"><b>Buffer ${occupiedDock} / ${DOCK_CAP} cartons · ${freeDock} empty · ${freeDock>=25?'READY FOR TRUCK':'WAIT FOR 25 FREE'}</b></div><div class="meter"><b style="width:${Math.min(100,occupiedDock/DOCK_CAP*100)}%;background:${freeDock<25?'var(--red)':'var(--lime)'}"></b></div><div class="subtext">${conveyorPath(dock)?'🟢 Conveyor connected to scale · automatic receiving':'👷 Dock workers carry cartons to scale · build conveyor for automation'} · ${dockStaff().find(x=>x.dock===key)?.handlers.length||0} assigned handler(s) · ${deliveryDockBusy(key)?'Dock occupied':'Dock clear / removable'}</div>`;
  if(!offers.length){
   const canExtra=freeDock>=TRUCK_CARTONS&&extraWait<=0&&state.cash>=1100+EXTRA_DISPATCH_FEE;
   html+=`<div class="note ${freeDock<TRUCK_CARTONS?'warn':''}" style="margin-top:9px"><b>Daily trucks used.</b> Next two scheduled: ${nextInboundSchedule()}.</div>
   <div class="quick"><button class="primary small" data-extra="${key}" ${canExtra?'':`disabled title="${freeDock<TRUCK_CARTONS?'Need 25 free dock slots':extraWait>0?'Wait for express cooldown':'Not enough cash'}"`}>+ Request extra 25-box truck · ${MONEY(1100+EXTRA_DISPATCH_FEE)}</button></div>
   ${extraWait>0?`<p class="subtext">Extra truck available in ${Math.ceil(extraWait/HOUR*60)} game minutes.</p>`:''}`;
  }
  for(const t of offers){
   const weight=t.items.reduce((n,it)=>n+it.qty*PRODUCTS[it.sku].unit+.6,0);
   const units=t.items.reduce((n,it)=>n+it.qty,0);
   const heavy=t.items.filter(it=>it.qty*PRODUCTS[it.sku].unit+.6>WEIGHT_CAP).length;
   html+=`<div class="item"><div><b>${safe(t.supplier)}</b> · Truck #${t.id}<div class="subtext"><b>${t.items.length} cartons</b> · ${units} products · ${weight.toFixed(1)} kg gross · ${heavy?`${heavy} need repacking → ${t.expectedCartons} cartons`:'all cartons within 30 kg'}</div><div class="subtext">Storage service fee: ${MONEY(t.fee)} after successful putaway</div></div><button class="primary small" data-truck="${t.id}" ${freeDock<25?'disabled title="Requires 25 free inbound slots"':''}>Accept</button></div>`;
  }
  html+='</div>';
 }
 $('inboundOffers').innerHTML=dl330Panel()+html;
 dl330Bind($('inboundOffers'));
 $('receivingList').innerHTML=[...pending,...recentDone].map(d=>{
  const boxes=deliveryBoxes(d),unassigned=boxes.filter(b=>b.status==='sorted'),bad=boxes.filter(b=>b.status==='overweight'),finished=boxes.filter(b=>['stored','reserved','retrieving','lowered','atPick','atPack','packing','crossDock','crossPicked','atOutbound','shipped'].includes(b.status));
  return `<div class="card"><div class="row"><h3>${safe(d.supplier)} · Truck #${d.id}</h3><span class="chip ${d.paid?'good':''}">${d.paid?'STORED':safe(d.step.toUpperCase())}</span></div><p class="subtext">${d.dock?'Inbound '+rackName(d.dock)+' · ':''}${boxes.length} physical cartons · 30 kg per carton max</p>
  <div class="flow"><div><b>${boxes.filter(b=>['dock','toScale'].includes(b.status)).length}</b>To scale</div><div><b>${boxes.filter(b=>b.status==='atScale').length}</b>At scale</div><div><b>${boxes.filter(b=>b.scan).length}</b>Weighed</div><div><b>${boxes.filter(b=>['assigned','moving','cached'].includes(b.status)).length}</b>Putaway</div><div><b>${finished.length}</b>Stored</div></div>
  <div class="quick">${d.step==='truck'?`<span class="chip warn">${vehicleFor('inbound',d.id)?.phase==='arriving'?'Truck approaching · unloads automatically':'Waiting to park · auto-unload enabled'}</span><button class="small" data-unload="${d.id}">Queue unloading now</button>`:''}${d.step==='unloading'?`<span class="chip warn">Unloading ${boxes.filter(b=>b.status!=='truck').length}/${boxes.length} cartons · ${state.jobs.filter(j=>j.kind==='dockUnload'&&j.deliveryId===d.id&&j.agentId!==null).length} workers/forklifts active</span>`:''}${['dock','scan','unloading'].includes(d.step)&&boxes.some(b=>b.status==='atScale')?`<button class="primary small" data-weigh="${d.id}">2. Weigh ${boxes.filter(b=>b.status==='atScale').length} at scale</button>`:''}${bad.length?`<button class="small" data-repack="${d.id}">Repack ${bad.length} noncompliant</button>`:''}${unassigned.length?`<button class="blue small" data-auto="1">3. Assign storage</button>`:''}</div>
  <details data-delivery="${d.id}" ${expanded.has(String(d.id))?'open':''}><summary class="subtext" style="cursor:pointer;padding:6px 0;color:var(--blue)">View ${boxes.length} carton records and weights</summary>${boxes.map(b=>`<div class="boxline ${selectedBoxId===b.id?'active':''}"><div class="row"><div><b>${boxTag(b)}</b><div class="subtext">${qtyPill(b)} Status: ${b.status==='overweight'?'<span style="color:var(--red)">REPACK: MAX 4 UNITS / 30 KG</span>':safe(b.status)}${b.target?' → '+addr(b.target):''}${b.location?' · '+addr(b.location):''}${b.cacheRack?' · CACHE '+rackName(b.cacheRack)+'-C01':''}</div></div><span class="chip ${b.status==='overweight'?'bad':b.scan?'good':'warn'}">${b.scan?'SCANNED':'NOT SCANNED'}</span></div><div class="quick">${b.status==='atScale'?`<button class="small" data-weighbox="${b.id}">Weigh carton</button>`:''}${b.status==='overweight'?`<button class="small" data-split="${b.id}">Repack to ≤4 pcs, 30 kg</button>`:''}${b.status==='sorted'?`<button class="small ${selectedBoxId===b.id?'selected':''}" data-box="${b.id}">Select → rack</button>`:''}</div></div>`).join('')}</details></div>`;
 }).join('')||'<div class="note">No accepted trucks yet.</div>';
 document.querySelectorAll('[data-truck]').forEach(b=>b.onclick=()=>acceptTruck(+b.dataset.truck));
 $('toggleAutoReceive')?.addEventListener('click',toggleAutoReceiving);
 document.querySelectorAll('[data-extra]').forEach(b=>b.onclick=()=>requestExtraTruck(b.dataset.extra));
 document.querySelectorAll('[data-unload]').forEach(b=>b.onclick=()=>unload(+b.dataset.unload));
 document.querySelectorAll('[data-weigh]').forEach(b=>b.onclick=()=>weigh(+b.dataset.weigh));
 document.querySelectorAll('[data-weighbox]').forEach(b=>b.onclick=()=>weighOne(+b.dataset.weighbox));
 document.querySelectorAll('[data-split]').forEach(b=>b.onclick=()=>splitBox(+b.dataset.split));
 document.querySelectorAll('[data-repack]').forEach(b=>b.onclick=()=>repackDelivery(+b.dataset.repack));
 document.querySelectorAll('[data-auto]').forEach(b=>b.onclick=autoAssign);
 document.querySelectorAll('[data-box]').forEach(b=>b.onclick=()=>{selectedBoxId=Number(b.dataset.box);changeTool('inspect');changeTab('storage');toast('Select a rack and level, then put box #'+selectedBoxId+' there.');});
}

// --- V6.3 optional inventory-counting and same-SKU carton consolidation ---
function ensureAudit(s){
 if(!Array.isArray(s.auditJobs))s.auditJobs=[];
 for(const b of s.boxes){if(typeof b.unknown!=='boolean')b.unknown=false; if(b.auditPosition===undefined)b.auditPosition=null;}
 if(s.auditVersion!==2){
  // v6.3 jobs used a timer and a visual effect instead of real transport.
  // Restart them at their rack without discarding a carton or its reservation.
  for(const j of s.auditJobs){j.station='queued';j.phase='queued';j.delivered=0;j.returned=0;j.duration=0;j.remaining=0;j.manual=false;}
  s.auditVersion=2;
 }
 return s;
}
function stockColorCounts(){
 const c={1:0,2:0,3:0,4:0,unknown:0};
 for(const b of state.boxes){
  if(!shelfBox(b)||b.status==='depleted'||b.isPickPackage)continue;
  if(b.unknown)c.unknown++;
  else if(b.qty>=1&&b.qty<=4)c[b.qty]++;
 }
 return c;
}
function cartonMax(sku){return Math.max(1,Math.min(4,Math.floor((WEIGHT_CAP-.6)/PRODUCTS[sku].unit)));}
function availableTallyGroups(){
 // Boxes of different SKUs are never combined; also respect the weight limit.
 const pool=state.boxes.filter(b=>['stored','upperStored'].includes(b.status)&&!b.unknown&&!b.isPickPackage&&b.location&&b.qty>=1&&b.qty<cartonMax(b.sku));
 const groups=[];
 const perSku=new Map();for(const b of pool){if(!perSku.has(b.sku))perSku.set(b.sku,[]);perSku.get(b.sku).push(b);}
 for(const [sku,boxes] of perSku){
  // Prefer four red cartons, then other valid combinations.
  boxes.sort((a,b)=>a.qty-b.qty||a.id-b.id);
  const used=new Set();
  for(let i=0;i<boxes.length;i++){
   const target=boxes[i];if(used.has(target.id))continue;
   const chosen=[target];let qty=target.qty;
   for(let k=i+1;k<boxes.length;k++){
    const b=boxes[k];if(used.has(b.id)||qty+b.qty>cartonMax(sku))continue;
    chosen.push(b);qty+=b.qty;
    if(qty===cartonMax(sku))break;
   }
   if(chosen.length<2)continue;
   chosen.forEach(b=>used.add(b.id));groups.push({sku,ids:chosen.map(b=>b.id),qty,freed:chosen.length-1});
  }
 }
 return groups.sort((a,b)=>b.freed-a.freed||b.qty-a.qty);
}
function availableStation(type){
 const spots=all(type).map(p=>K(...p));
 return spots.find(k=>!state.auditJobs.some(j=>j.station===k&&j.phase!=='queued'))||null;
}
function queueCount(id){
 const b=state.boxes.find(b=>b.id===id);
 if(!b||!b.unknown||b.status!=='stored')return toast('Select a black carton currently in storage.',true);
 if(!all('inventory').length&&!state.agents.some(a=>a.kind==='worker'))return toast('Hire a handler or build an inventory station first.',true);
 b.status='counting';b.auditPosition='rack';state.auditJobs.push({id:state.nextId++,type:'inventory',ids:[id],station:'queued',phase:'queued',delivered:0,returned:0,duration:0,remaining:0,manual:false});
 log('Inventory count requested',`Black carton #${id} waiting for physical pickup from ${addr(b.location)}.`);
 save();render();
}
function queueAllCounts(){
 if(!all('inventory').length&&!state.agents.some(a=>a.kind==='worker'))return toast('Hire a handler or build an inventory station first.',true);
 const boxes=state.boxes.filter(b=>b.status==='stored'&&b.unknown);
 if(!boxes.length)return toast('No uncounted black cartons in storage.',true);
 for(const b of boxes){b.status='counting';b.auditPosition='rack';state.auditJobs.push({id:state.nextId++,type:'inventory',ids:[b.id],station:'queued',phase:'queued',delivered:0,returned:0,duration:0,remaining:0,manual:false});}
 log('Inventory batch queued',`${boxes.length} black cartons waiting for routed pickup at their own addresses.`);
 save();render();
}
function queueTally(redOnly=false){
 const groups=availableTallyGroups().filter(g=>!redOnly||(g.ids.length===4&&g.qty===4));
 if(!groups.length)return toast(redOnly?'Need four RED boxes of the SAME SKU (with ≤30 kg combined).':'No compatible partial cartons with the same SKU available.',true);
 if(!all('tally').length&&!state.agents.some(a=>a.kind==='worker'))return toast('Hire a handler or build a tally station first.',true);
 let freed=0;
 for(const g of groups){
  for(const id of g.ids){const b=state.boxes.find(b=>b.id===id);b.status='tallying';b.auditPosition='rack';}
  state.auditJobs.push({id:state.nextId++,type:'tally',sku:g.sku,ids:g.ids,station:'queued',phase:'queued',delivered:0,returned:0,duration:0,remaining:0,manual:false});freed+=g.freed;
 }
 log('Tally batches queued',`${groups.length} same-SKU groups will be physically carried to tally stations. ${freed} rack slots can be released after processing.`);
 save();render();
}
function auditBox(j,id){return state.boxes.find(b=>b.id===id);}
function auditJobForMove(job){return state.auditJobs.find(j=>j.id===job.auditId);}
function auditRouteStatus(j){
 const box=auditBox(j,j.ids[j.phase==='returning'?(j.returned||0):(j.delivered||0)]);
 if(!box)return 'Carton awaiting station processing';
 if(!box.location)return 'Original storage address is missing';
 const source=box.location;
 if(source.level>4&&!state.agents.some(a=>a.kind==='lift'))return 'BLOCKED: big lift required for level '+source.level;
 const target=j.station&&j.station!=='queued'?j.station.split(',').map(Number):null;
 if(!target)return 'WAIT: station busy';
 const access=accessPath(source.rack,'worker',target);
 if(!access)return 'BLOCKED: no reachable rack-side access';
 if(!path(access,target,'worker'))return 'BLOCKED: station access disconnected';
 const agvs=state.agents.filter(a=>a.kind==='agv');
 if(agvs.length&&!path(access,target,'agv'))return 'Workers available; AGV route to station incomplete';
 return 'Route ready';
}
function assignAuditQueues(){
 for(const j of state.auditJobs){
  if(j.phase!=='queued')continue;
  const station=availableStation(j.type);
  const hasStations=all(j.type==='tally'?'tally':'inventory').length>0;
  if(hasStations&&!station)continue; // machines are reserved while jobs travel, process, and return
  if(!hasStations){
   if(!state.agents.some(a=>a.kind==='worker'))continue;
   if(state.auditJobs.some(other=>other!==j&&other.manual&&other.phase!=='queued'))continue;
   const bench=all('sort')[0];if(!bench)continue; // manual work uses an existing reachable workbench
   j.station=K(...bench);j.manual=true;
  }else{j.station=station;j.manual=false;}
  j.phase='collecting';j.delivered=0;j.returned=0;j.duration=j.type==='tally'?(j.manual?90:18):(j.manual?65:9);j.remaining=j.duration;
  log('Audit station reserved',`${j.type.toUpperCase()} #${j.id} reserved ${j.manual?'manual scale workbench':'station'} ${rackName(j.station)}; waiting for ${j.ids.length} physical carton deliveries.`);
 }
}
function startAuditTransport(j,id,direction){
 const b=state.boxes.find(b=>b.id===id);
 if(!b?.location)return;
 state.jobs.push({id:state.nextId++,kind:'auditCarry',auditId:j.id,boxId:id,direction,step:0,agentId:null});
}
function finishAuditProcessing(j){
 const cartons=j.ids.map(id=>state.boxes.find(b=>b.id===id));
 if(j.type==='inventory'){
  const b=cartons[0];if(b){b.unknown=false;log('Inventory counted',`Carton #${b.id} at ${rackName(j.station)} identified: ${b.qty} items. Awaiting return to ${addr(b.location)}.`);}
 }else{
  const valid=cartons.every(b=>b&&b.status==='tallying'&&b.sku===j.sku&&b.location&&!b.unknown&&b.auditPosition==='station');
  if(valid){
   const keeper=cartons[0],sum=cartons.reduce((n,b)=>n+b.qty,0);
   if(sum<=cartonMax(j.sku)){
    keeper.qty=sum;keeper.gross=Math.round((sum*PRODUCTS[j.sku].unit+.6)*10)/10;
    for(const b of cartons.slice(1)){b.qty=0;b.gross=0;b.status='depleted';b.location=null;b.target=null;b.orderId=null;b.auditPosition=null;b.cacheRack=null;}
    log('Tally consolidated',`${cartons.length} ${j.sku} cartons merged at ${rackName(j.station)} into one ${sum}/4 carton. ${cartons.length-1} storage slots freed; carton must return.`);
   }else{log('Tally rejected',`Combined SKU ${j.sku} would exceed carton limits; returning originals.`);}
  }else{log('Tally rejected',`Audit group #${j.id} contained an invalid carton; returning originals.`);}
 }
 j.returnIds=j.ids.filter(id=>{const b=state.boxes.find(b=>b.id===id);return b&&b.status!=='depleted';});
 j.returned=0;j.phase='returning';
}
function finishAuditCarry(job){
 const j=auditJobForMove(job),b=state.boxes.find(b=>b.id===job.boxId);
 if(!j||!b)return;
 if(job.direction==='in'){
  b.auditPosition='station';b.cacheRack=null;
  j.delivered++;
  log('Carton arrived at station',`#${b.id} reached ${rackName(j.station)} (${j.delivered}/${j.ids.length} cartons for ${j.type}).`);
 }else{
  b.auditPosition=null;b.cacheRack=null;b.status='stored';
  j.returned++;
  log('Audit carton restocked',`#${b.id} returned to original ${addr(b.location)} with ${b.qty} unit(s).`);
 }
}
function advanceAudit(dt){
 assignAuditQueues();
 for(const j of [...state.auditJobs]){
  if(j.phase==='queued')continue;
  const moving=state.jobs.some(x=>x.kind==='auditCarry'&&x.auditId===j.id);
  if(j.phase==='collecting'){
   if(j.delivered>=j.ids.length){j.phase='processing';log('Audit processing started',`${j.type.toUpperCase()} at ${rackName(j.station)} · ${j.ids.length} cartons all physically arrived.`);continue;}
   if(!moving)startAuditTransport(j,j.ids[j.delivered],'in');
  }else if(j.phase==='processing'){
   if(j.manual){
    if(!state.jobs.some(x=>x.kind==='auditProcess'&&x.auditId===j.id)){
     state.jobs.push({id:state.nextId++,kind:'auditProcess',auditId:j.id,step:0,agentId:null});
    }
   }else{
    j.remaining-=dt;
    if(j.remaining<=0)finishAuditProcessing(j);
   }
  }else if(j.phase==='returning'){
   if(j.returned>=(j.returnIds||[]).length){
    log('Audit job completed',`${j.type.toUpperCase()} job #${j.id} finished. All surviving cartons returned to their original rack addresses.`);
    state.auditJobs=state.auditJobs.filter(x=>x!==j);
   }else if(!moving){startAuditTransport(j,j.returnIds[j.returned],'out');}
  }
 }
}
function renderAudit(){
 const c=stockColorCounts(),groups=availableTallyGroups(),maxFree=groups.reduce((n,g)=>n+g.freed,0),unknowns=state.boxes.filter(b=>b.status==='stored'&&b.unknown).length;
 const active=state.auditJobs.map(j=>{
  const progress=j.phase==='processing'?cap((j.duration-j.remaining)/j.duration*100,0,100):j.phase==='collecting'?100*(j.delivered||0)/j.ids.length:j.phase==='returning'?100*(j.returned||0)/(j.returnIds?.length||1):0;
  const desc=j.phase==='queued'?'Waiting for a free workbench / station':j.phase==='collecting'?`${j.delivered}/${j.ids.length} cartons physically arrived · ${auditRouteStatus(j)}`:j.phase==='processing'?`${j.manual?'Manual worker':'Machine'} processing · ${Math.ceil(Math.max(0,j.remaining))} simulated seconds remaining`:j.phase==='returning'?`${j.returned}/${(j.returnIds||[]).length} surviving cartons returned · ${auditRouteStatus(j)}`:j.phase;
  return `<div class="taskrow"><div class="row"><b>${j.type==='tally'?'TALLY · combine '+j.ids.length+' cartons':'INVENTORY · carton #'+j.ids[0]}</b><span class="chip">${j.station==='queued'?'QUEUED':j.station?rackName(j.station)+(j.manual?' manual':''):''}</span></div><div class="subtext">${safe(desc)}</div><div class="operation-progress"><b style="width:${progress}%"></b></div></div>`;
 }).join('');
 $('inventoryOps').innerHTML=`<div class="card"><h3>Carton colors · live inventory</h3><div class="stock-colors">${[[4,'Green'],[3,'Blue'],[2,'Yellow'],[1,'Red']].map(([q,name])=>`<span class="qty-pill qty-${q}">${name}: ${c[q]}</span>`).join('')}<span class="qty-pill qty-unknown">Black: ${c.unknown}</span></div><p class="hint">Black = unknown item count. All colors count as one occupied storage slot. Counts exclude cartons already dispatched or still in receiving.</p></div>
 <div class="card"><h3>Tally station · reduce used storage</h3><p class="subtext">Merge partial cartons of the same SKU, up to 4 items and 30 kg per final carton. For example, 4 red boxes (1 item each) become one green box, freeing 3 slots. Existing addresses stay occupied until processing finishes.</p><div class="split"><span>Tally stations built</span><strong>${all('tally').length}</strong></div><div class="split"><span>Possible slot savings</span><strong>${maxFree}</strong></div><div class="quick"><button class="primary small" id="tallyRed" ${groups.some(g=>g.ids.length===4&&g.qty===4)?'':'disabled'}>Merge 4 red boxes</button><button class="small" id="tallyMix" ${groups.length?'':'disabled'}>Optimize partial boxes</button></div><p class="hint">Without a station: 90 sec per merge (manual). With tally station (€16,000): 18 sec per merge. Cartons must physically travel from their racks to the station. Processing begins only when ALL reach it. One group per station; surviving cartons return.</p></div>
 <div class="card"><h3>Inventory station · identify black boxes</h3><p class="subtext">Unknown cartons cannot be used for an exact-quantity picking order until counted. Counting reveals the actual 1–4 items, changes the box color, and unlocks that stock for picking.</p><div class="split"><span>Inventory stations built</span><strong>${all('inventory').length}</strong></div><div class="split"><span>Black cartons awaiting counting</span><strong>${unknowns}</strong></div><div class="quick"><button class="primary small" id="countUnknown" ${unknowns?'':'disabled'}>Count unknown cartons</button></div><p class="hint">Without a station: 65 sec per carton (manual). With inventory station (€19,500): 9 sec per carton. All black cartons can be queued at once; the station processes them automatically.</p></div>
 <div class="card"><h3>Physical station tasks · ${state.auditJobs.length}</h3><p class="hint" style="margin-bottom:8px">Each box travels rack → C01 → station; processing waits for all cartons. Surviving cartons travel back to their original rack. A high-bay carton needs a lift. AGVs use connected blue routes, with human fallback.</p>${active||'<div class="note">No active trolley or inventory station jobs.</div>'}</div>`;
 $('tallyRed').onclick=()=>queueTally(true);$('tallyMix').onclick=()=>queueTally(false);$('countUnknown').onclick=queueAllCounts;
 const badge=$('liveColorCounts');if(badge)badge.innerHTML=` · ${c[4]} <span style="color:#8de8a4">green</span> · ${c[3]} <span style="color:#71c5ff">blue</span> · ${c[2]} <span style="color:#ffdb72">yellow</span> · ${c[1]} <span style="color:#ff7775">red</span> · ${c.unknown} black`;
}

function renderStorage(){renderAudit();const summary=storageSummary(),{total,occupied,planned,returnHeld,empty,assignable}=summary;
const fillCounts=stockColorCounts();
const reach=storageReachability();
$('storageHint').innerHTML=`<b>${occupied} physically stored / ${total} permanent slots · ${empty} physically empty.</b> ${planned} slots reserved for arriving cartons and ${returnHeld} reserved for returning cartons. <b>${assignable} unallocated</b> for new assignments. <b>${reach.ready} currently reachable</b>; ${reach.noLift} lift required, ${reach.noHandler} worker required, ${reach.noPath} unreachable by shelf crew or from scale. C01 is a temporary handoff cache and is not counted as permanent storage. Each level holds 8 cartons in C02–C04; each carton has up to 4 units (3/3/2); max 30 kg each.<div class="quick">${[4,3,2,1].map(n=>`<span class="qty-pill qty-${n}">${n} items: ${fillCounts[n]} cartons</span>`).join('')}<span class="qty-pill qty-unknown">Black unknown: ${fillCounts.unknown}</span></div>`;
$('putawayMode').value=state.putawayMode||'balanced';
$('putawayMode').onchange=e=>{state.putawayMode=e.target.value;save();renderStorage();};
$('storageOverview').innerHTML=`<div class="card"><h3>Warehouse storage capacity</h3>
<div class="meter"><b style="width:${total?occupied/total*100:0}%"></b></div>
<div class="split"><span>Total shelf slots (all racks and levels)</span><strong>${total}</strong></div>
<div class="split"><span>Cartons actually on shelves</span><strong>${occupied}</strong></div>
<div class="split"><span>Physically empty shelf slots</span><strong>${empty}</strong></div>
<div class="split"><span>Empty slots reserved for inbound</span><strong>${planned}</strong></div><div class="split"><span>Empty slots reserved for returning cartons</span><strong>${returnHeld}</strong></div>
<div class="split"><span>Unallocated slots for new boxes</span><strong>${assignable}</strong></div>
<div class="split"><span>Reachable for putaway (available operators + route)</span><strong style="color:var(--lime)">${reach.ready}</strong></div>
<div class="split"><span>Empty slots requiring a big lift (L05+)</span><strong>${reach.noLift}</strong></div>
<div class="split"><span>Empty slots requiring a handler (L01–L04)</span><strong>${reach.noHandler}</strong></div>
<div class="split"><span>Empty slots not connected to a reachable C01</span><strong>${reach.noPath}</strong></div>
<p class="hint" style="margin-top:9px">A partial carton keeps its original slot allocated while at picking and during its return. A slot is released only when all four (or remaining) items are consumed. Outbound orders awaiting retrieval still occupy their original shelf. Inbound reservations do not physically occupy shelves, but prevent double booking.</p>
<div class="split"><span>Scanned, awaiting address</span><strong>${state.boxes.filter(b=>b.status==='sorted').length}</strong></div>
<div class="split"><span>Queued putaway jobs</span><strong>${state.jobs.filter(j=>j.kind==='putaway').length}</strong></div>
<div class="split"><span>Occupied C01 caches (excluded from capacity)</span><strong>${Object.keys(state.racks).filter(k=>cacheOwner(k)).length}</strong></div></div>`;
$('storageSelected').innerHTML=Object.entries(state.racks).map(([k,r])=>{
 const boxes=state.boxes.filter(b=>(shelfBox(b)||heldReturnBox(b))&&b.location.rack===k || plannedBox(b)&&b.target.rack===k);
 const real=boxes.filter(shelfBox).length,pending=boxes.filter(plannedBox).length,held=boxes.filter(heldReturnBox).length;
 return `<div class="item"><div><b>${rackName(k)}</b> · ${r.levels} levels <span class="chip">${real} / ${r.levels*8} stored</span> ${pending?`<span class="chip">+${pending} inbound RESERVED</span>`:''} ${held?`<span class="chip">${held} away / returning</span>`:''} ${cacheOwner(k)?'<span class="chip">C01 BUSY</span>':'<span class="chip">C01 FREE</span>'}<div class="subtext">${r.levels*8-real} physically empty · ${Math.max(0,r.levels*8-real-pending-held)} unallocated · L01–L${r.levels}</div></div><button class="small" data-openrack="${k}">Inspect</button></div>`;}).join('');document.querySelectorAll('[data-openrack]').forEach(b=>b.onclick=()=>{selected=b.dataset.openrack.split(',').map(Number);selectedLevel=1;selectedColumn=2;changeTool('inspect');renderSelection();toast('Rack '+rackName(b.dataset.openrack)+' selected in left inspector.');});}
function pickingStatus(){
 const jobs=state.jobs.filter(j=>j.kind==='retrieve');
 const agvs=state.agents.filter(a=>a.kind==='agv');
 const pending=jobs.filter(j=>j.step===0).length;
 const hauling=jobs.filter(j=>j.step===1).length;
 const pickingAgvs=agvs.filter(a=>a.work&&jobs.some(j=>j.id===a.work&&j.step===1));
 const rate=state.robotTarget.picking;
 if(jobs.length){
  const missing=jobs.filter(j=>j.step<=2&&j.pickStation&&!stationWorkers('pick',j.pickStation).length&&!state.agents.some(a=>a.kind==='pickArm'&&a.stationKey===j.pickStation&&automationState().enabled));
  if(missing.length)return {tone:'bad',title:`${missing.length} job(s) allocated to an unstaffed picking station`,detail:`Hire a dedicated operator at ${[...new Set(missing.map(j=>stationCode('pick',j.pickStation)))].join(', ')} under Hire & Buy. Operators remain at their assigned station; handlers move cartons.`,pending,hauling,active:0,agvs:agvs.length,needsRepair:false};
 }
 if(!jobs.length)return {tone:'good',title:'Picking queue clear',detail:'No cartons waiting to be retrieved. Accept an outbound order to create picking tasks.',pending:0,hauling:0,active:0,agvs:agvs.length,needsRepair:false};
 if(rate===100&&!agvs.length)return {tone:'bad',title:'100% robot picking blocked — no small AGV',detail:'Buy a small AGV under Robots & workforce. Staff still must retrieve from rack levels 1–4; AGVs take cartons from C01 to picking.',pending,hauling,active:0,agvs:0,needsRepair:false};
 const routes=jobs.map(j=>{const legs=jobLegs(j);return {j,retrieve:legs[0],haul:legs[1]};});
 const missingLift=routes.filter(x=>x.j.step===0&&x.retrieve?.role==='lift'&&!state.agents.some(a=>a.kind==='lift')).length;
 if(missingLift)return {tone:'bad',title:`${missingLift} upper-rack picking job(s) need a big lift`,detail:'Your small AGVs can carry boxes, but cannot retrieve from levels L05–L24. Buy a big lift under Robots, or choose low-level stock for future orders.',pending,hauling,active:pickingAgvs.length,agvs:agvs.length,needsRepair:false};
 const goodHauls=routes.filter(x=>x.haul&&x.haul.roles.includes('agv')&&path(x.haul.from,x.haul.to,'agv')&&agvs.some(a=>path([a.x,a.y],x.haul.from,'agv')));
 if(rate>0&&agvs.length&&!goodHauls.length)return {tone:'bad',title:'AGV cannot reach rack cache or picking station',detail:'The AGV route must connect a charger, the rack-side C01 access tile, and the picking station. Use Repair AGV routes. Workers may still reach low shelves, but 100% robot transport will wait until routes are connected.',pending,hauling,active:pickingAgvs.length,agvs:agvs.length,needsRepair:true};
 const missingRetrieval=routes.filter(x=>x.j.step===0&&!x.j.agentId&&x.retrieve&&x.retrieve.roles.includes('worker')&&!state.agents.some(a=>a.kind==='worker')).length;
 if(missingRetrieval)return {tone:'bad',title:'Shelf retrieval needs a warehouse handler',detail:'Small AGVs cannot lift boxes directly out of rack columns. Hire a handler for L01–L04 or a big lift for upper shelves.',pending,hauling,active:pickingAgvs.length,agvs:agvs.length,needsRepair:false};
 const highNoLift=routes.some(x=>x.j.step===0&&x.retrieve?.role==='lift'&&!state.agents.some(a=>a.kind==='lift'));
 if(highNoLift)return {tone:'bad',title:'Upper-level picking blocked — big lift required',detail:'Cartons on L05–L24 must be lowered into C01 by a big lift before an AGV can collect them.',pending,hauling,active:pickingAgvs.length,agvs:agvs.length,needsRepair:false};
 const cacheWait=routes.filter(x=>x.j.step===0&&(()=>{const b=state.boxes.find(b=>b.id===x.j.boxId);return b?.location&&cacheOwner(b.location.rack)&&cacheOwner(b.location.rack)!==b;})()).length;
 const handlers=state.agents.filter(a=>a.kind==='worker');
 if(pending&&handlers.length&&handlers.every(a=>a.work))return {tone:'warn',title:'Picking waiting for an available shelf handler',detail:`All ${handlers.length} warehouse handlers are assigned. Small AGVs cannot remove cartons from shelves; retrieval gets priority when a handler finishes a task. Consider hiring staff or reducing inbound load.`,pending,hauling,active:pickingAgvs.length,agvs:agvs.length,needsRepair:false};
 const detail=pickingAgvs.length?`${pickingAgvs.length} small AGV(s) currently delivering cartons to picking.`:hauling?`Carton(s) at C01, waiting for ${rate===100?'an AGV':'transport'}. ${agvs.filter(a=>a.work).length}/${agvs.length} AGVs occupied.`:cacheWait?`${cacheWait} rack cache(s) occupied by other jobs; retrieval will start when C01 clears.`:`${pending} box(es) waiting for shelf retrieval. Outbound jobs now outrank queued inbound putaway. Handlers still collect from L01–L04; AGVs take boxes to picking.`;
 return {tone:pickingAgvs.length?'good':'warn',title:pickingAgvs.length?'Picking AGV is working':rate===100?'100% picking robot priority enabled':'Picking work in progress',detail,pending,hauling,active:pickingAgvs.length,agvs:agvs.length,needsRepair:false};
}
function renderPickingStatus(){
 const x=pickingStatus(),el=$('pickingStatus');if(!el)return;
 el.innerHTML=`<div class="card" style="border-color:${x.tone==='bad'?'var(--red)':x.tone==='good'?'var(--ok)':'var(--stroke)'}"><div class="row"><h3>${safe(x.title)}</h3><span class="chip ${x.tone==='bad'?'bad':x.tone==='good'?'good':'warn'}">${state.robotTarget.picking}% ROBOT PICKING</span></div><p class="subtext" style="margin:8px 0">${safe(x.detail)}</p><div class="split"><span>Waiting at shelves / awaiting AGV</span><strong>${x.pending} / ${x.hauling}</strong></div><div class="split"><span>AGVs delivering to picking / total AGVs</span><strong>${x.active} / ${x.agvs}</strong></div>${x.needsRepair?'<div class="quick"><button id="repairPickRoute" class="primary small">Repair picking AGV route</button></div>':''}${x.agvs&&!x.needsRepair?'<div class="quick"><button id="locatePickingAgv" class="small">Find picking AGV on map</button></div>':''}</div>`;
 const btn=$('repairPickRoute');if(btn)btn.onclick=routeRepair;
 const locate=$('locatePickingAgv');if(locate)locate.onclick=()=>{const jobs=state.jobs.filter(j=>j.kind==='retrieve'&&j.step===1),a=state.agents.find(a=>a.kind==='agv'&&jobs.some(j=>j.id===a.work))||state.agents.find(a=>a.kind==='agv');if(!a)return;camera.scale=Math.max(camera.scale,1.15);center(a.x+.5,a.y+.5);toast(a.work?'Centered on working AGV':'Centered on AGV; awaiting picking transport task');};
}
function renderDispatch(){
 renderPickingStatus();let ready=storedUnits();
 const availableTypes=Object.keys(stockBySku()).length;
 const offers=state.outOffers;
 $('dispatchOffers').innerHTML=`<div class="card"><h3>Processing stations · parallel queues</h3>
 <p class="subtext">Each order is split across numbered stations. Operators work ONLY at their assigned station; handlers handle all transfers. Open <b>Hire & Buy</b> to staff new stations.</p>
 ${['pick','pack'].map(type=>stationAvailable(type).map(key=>`<div class="split"><span>${stationCode(type,key)} · ${stationWorkers(type,key).length} operator(s)</span><strong>${stationJobs(type,key).length} carton task(s) ${stationWorkers(type,key).length?'':'· NEEDS OPERATOR'}</strong></div>`).join('')).join('')}
 </div><div class="note"><b>${ready}</b> individual items stored and unreserved across <b>${availableTypes}</b> SKU types. New picking tasks request 10, 25, 50 or 100 individual items and 1–9 distinct products. Picking removes only requested units; a partly full box returns to its original rack address. Shelf space is released only when the last item is picked.</div>
 <div class="card"><h3>Create a picking task</h3><div class="row wrap" style="margin-top:9px"><label>Items<br><select id="requestSize" style="background:#163340;padding:7px;border-radius:7px"><option>10</option><option>25</option><option>50</option><option>100</option></select></label><label>Different products<br><select id="requestSkus" style="background:#163340;padding:7px;border-radius:7px">${Array.from({length:9},(_,i)=>`<option>${i+1}</option>`).join('')}</select></label></div>
 <div class="deadline-setup"><div class="deadline-title">Finish-time agreement for every new picking task</div>
 <div class="deadline-fields"><label>Picking must finish within<select id="requestPickHours">${DEADLINE_HOURS.map(h=>`<option value="${h}">${h} game hour${h===1?'':'s'}</option>`).join('')}</select></label>
 <label>Packing must finish within<select id="requestPackHours">${DEADLINE_HOURS.map(h=>`<option value="${h}">${h} game hour${h===1?'':'s'}</option>`).join('')}</select></label></div>
 <div id="deadlinePreview" class="deadline-preview"></div><p class="hint">The deadlines start when you <b>accept</b> the order, not when you generate the offer. Missing picking costs 5% of the order fee; missing packing costs another 8%. Each penalty applies only once. Transport and truck loading can continue afterward.</p>
 </div><div class="quick"><button class="primary small" id="makePicking">Generate task</button><button id="refreshDispatch" class="small">Generate suggested orders</button></div><p class="hint">You need sufficient physically stored stock across the requested SKU types. The exact item lines and deadline terms appear in each offer.</p></div>
 <div class="note"><b>Transport options:</b> Each assigned picking/packing station pair uses its OWN route. Where a conveyor exists, cartons travel on it; otherwise handlers transfer them. The station operator does not perform transport.</div>`+offers.map(o=>{
  const lines=offerLines(o),stockReady=offerStockCheck(o);
  return `<div class="card"><div class="row"><h3>Order #${o.id}</h3><span class="chip">${o.qty} ITEMS · ${lines.length} SKUs</span></div><p class="subtext">${safe(orderLabel(o))}</p><p class="subtext">If accepted now: <b>Pick by ${gameClockAt(gameTimeAbsolute()+orderDeadlineDurations(o).pickHours*HOUR)}</b> · <b>Pack by ${gameClockAt(gameTimeAbsolute()+orderDeadlineDurations(o).packHours*HOUR)}</b></p><p class="subtext">Late fees: Pick ${MONEY(Math.max(100,Math.round(o.fee*PICK_LATE_RATE)))} · Pack ${MONEY(Math.max(100,Math.round(o.fee*PACK_LATE_RATE)))} · ${safe(deadlineRisk(orderDeadlineDurations(o).pickHours,o.qty))}</p><div class="row"><b style="color:var(--lime)">${MONEY(o.fee)}</b><button class="primary small" data-order="${o.id}" ${stockReady?'':'disabled title="More stock must reach the racks"'}>${stockReady?'Accept picking job':'Stock unavailable'}</button></div></div>`;
 }).join('');
 $('dispatchActive').innerHTML=state.orders.slice().reverse().map(o=>`<div class="card"><div class="row"><h3>Order #${o.id} · ${offerLines(o).length} product types</h3><span class="chip ${o.shipped===o.qty?'good':'warn'}">${o.crossPackSiteId?(o.crossCompletedAt!=null?'COMPLETE':o.shipped>=o.qty?'AT DESTINATION / TRANSIT':'SPLIT ORDER'):o.shipped===o.qty?'COMPLETE':'IN PROGRESS'}</span></div><div class="subtext">${safe(orderLabel(o))}</div><div class="subtext">${[...new Set(state.jobs.filter(j=>j.kind==='retrieve'&&state.boxes.some(b=>b.id===j.boxId&&b.orderId===o.id)).map(j=>stationCode('pick',j.pickStation)))].join(' · ')||'Order in progress'} · ${o.shipped} / ${o.qty} ${o.itemPicking?'items':'cartons'} loaded · ${state.boxes.filter(b=>b.orderId===o.id&&b.status==='atOutbound').length} outbound packages at dock · truck ${vehicleFor('outbound',o.id)?.phase||'not called yet'}</div>${o.deadlineVersion===1?`<div class="deadline-milestones"><div class="deadline-stage ${o.pickPenaltyCharged?'late':o.pickedAt!==null?'done':'pending'}"><b>PICKING ${o.pickDoneJobs||0}/${o.pickTotalJobs}</b><span>${stageDeadlineText(o,'pick')}</span><small>Late charge ${MONEY(o.pickPenaltyAmount)} · ${o.pickPenaltyCharged?'CHARGED':'not charged'}</small></div><div class="deadline-stage ${o.packPenaltyCharged?'late':o.packedAt!==null?'done':'pending'}"><b>PACKING ${o.packDoneJobs||0}/${o.pickTotalJobs}</b><span>${stageDeadlineText(o,'pack')}</span><small>Late charge ${MONEY(o.packPenaltyAmount)} · ${o.packPenaltyCharged?'CHARGED':'not charged'}</small></div></div>`:`<div class="subtext">Legacy due day ${o.due}</div>`}<div class="meter"><b style="width:${100*o.shipped/o.qty}%"></b></div></div>`).join('')||'<div class="note">No outbound orders yet. Store incoming boxes first.</div>';
 $('requestSize').value=String(state.requestSize||25);$('requestSkus').value=String(state.requestSkus||2);
 $('requestPickHours').value=String(state.requestPickHours||8);$('requestPackHours').value=String(state.requestPackHours||16);
 const updateDeadlinePreview=()=>{
  const pick=+state.requestPickHours,pack=+state.requestPackHours,valid=pack>pick;
  $('deadlinePreview').innerHTML=valid?`<b>Picking end:</b> ${gameClockAt(gameTimeAbsolute()+pick*HOUR)}<br><b>Packing end:</b> ${gameClockAt(gameTimeAbsolute()+pack*HOUR)}`:'<b style="color:var(--red)">Packing must finish after picking. Choose a later time.</b>';
  $('makePicking').disabled=!valid;
 };
 $('requestPickHours').onchange=e=>{state.requestPickHours=+e.target.value;save();updateDeadlinePreview();};
 $('requestPackHours').onchange=e=>{state.requestPackHours=+e.target.value;save();updateDeadlinePreview();};
 updateDeadlinePreview();
 $('requestSize').onchange=e=>{state.requestSize=+e.target.value;save();};
 $('requestSkus').onchange=e=>{state.requestSkus=+e.target.value;save();};
 $('makePicking').onclick=()=>{requestPickingOffer();renderDispatch();};
 $('refreshDispatch').onclick=()=>{generateOffers();save();renderDispatch();};
 document.querySelectorAll('[data-order]').forEach(b=>b.onclick=()=>takeOrder(+b.dataset.order));
}
function liftStatus(){
 const lifts=state.agents.filter(a=>a.kind==='lift');
 const highJobs=state.jobs.filter(j=>j.kind!=='liftTest'&&(()=>{
  const b=state.boxes.find(b=>b.id===j.boxId),loc=j.kind==='putaway'?b?.target:b?.location;
  return loc?.level>4;
 })());
 const blocked=[];
 for(const j of state.jobs){
  const legs=jobLegs(j),leg=legs[j.step];
  if(!leg){blocked.push({j,reason:'No reachable rack access / AGV route. Connect the rack to the scale and picking station.'});continue;}
  const units=state.agents.filter(a=>leg.roles.includes(a.kind));
  if(!units.length){blocked.push({j,reason:`No available ${leg.roles.join('/')} staff or robot for this step.`});continue;}
  if(!leg.roles.some(role=>path(leg.from,leg.to,role))){
   blocked.push({j,reason:`Disconnected ${leg.role} route between rack and destination.`});continue;
  }
  if(!units.some(a=>a.work||path([a.x,a.y],leg.from,a.kind))){
   blocked.push({j,reason:`${leg.role} cannot reach pickup point. Repair the route.`});
  }
 }
 return {lifts,highJobs,blocked};
}
function runLiftTest(){
 const a=state.agents.find(a=>a.kind==='lift'&&!a.work&&!a.trafficYield);
 if(!a)return toast(state.agents.some(a=>a.kind==='lift')?'Lift is busy; finish its current task first.':'Build a big lift robot first.',true);
 const racks=Object.entries(state.racks).filter(([k,r])=>r.levels>4&&accessPath(k,'lift',[a.x,a.y]));
 if(!racks.length)return toast('Upgrade one rack beyond L04 and leave an accessible floor tile beside it.',true);
 racks.sort((u,v)=>{
  const dist=k=>{let [x,y]=k.split(',').map(Number);return Math.hypot(x-a.x,y-a.y)};
  return dist(v[0])-dist(u[0]);
 });
 const [rack,r]=racks[0],level=Math.min(12,r.levels);
 state.jobs.unshift({id:state.nextId++,kind:'liftTest',rack,level,step:0,agentId:null});
 log('LIFT SELF-TEST STARTED',`Lift ${a.id} dispatched to ${rackName(rack)}-L${String(level).padStart(2,'0')}. Watch the mast raise and lower.`);
 camera.scale=Math.max(camera.scale,.83);center(a.x+.5,a.y+.5);
 state.running=true;save();render();toast('Lift self-test started · simulation running');
}
function routeRepair(){
 
 const sort=all('sort')[0],pick=all('pick')[0];
 if(!sort||!pick)return toast('Scale or picking station is missing.',true);
 const pending=new Set();
 for(const j of state.jobs){if(j.kind==='liftTest')continue;
  const b=state.boxes.find(x=>x.id===j.boxId),loc=j.kind==='putaway'?b?.target:b?.location;
  if(loc)pending.add(loc.rack);
 }
 // Also connect one tall rack so newly assigned high-bay boxes can be transported.
 const tall=Object.entries(state.racks).find(([k,r])=>r.levels>4);
 if(tall)pending.add(tall[0]);
 const planned=new Set();
 const typ=(x,y)=>planned.has(K(x,y))?'road':tile(x,y);
 const walk=(x,y)=>inside(x,y)&&(['floor','road','sort','pick','pack','inbound','outbound','charge'].includes(typ(x,y))) && (typ(x,y)!=='floor'||!constructionBlocked(x,y));
 function shortest(start,goals){
  if(!start||!goals.length)return null;
  const key=K(...start),dist=new Map([[key,0]]),prev=new Map(),open=[[0,...start]];
  while(open.length){open.sort((a,b)=>a[0]-b[0]);const [d,x,y]=open.shift(),k=K(x,y);
   if(d!==dist.get(k))continue;
   if(goals.some(g=>g[0]===x&&g[1]===y)){
    const result=[];for(let q=k;q;q=prev.get(q)){result.push(q.split(',').map(Number));if(q===key)break;}return result.reverse();
   }
   for(const [nx,ny] of nbr(x,y)){
    if(!walk(nx,ny))continue;
    const nk=K(nx,ny),w=typ(nx,ny)==='floor'?1:0,nd=d+w;
    if(nd<(dist.get(nk)??Infinity)){dist.set(nk,nd);prev.set(nk,k);open.push([nd,nx,ny]);}
   }
  }
  return null;
 }
 function addRoute(p){if(!p)return false;for(const [x,y] of p)if(typ(x,y)==='floor')planned.add(K(x,y));return true;}
 if(!addRoute(shortest(sort,[pick])))return toast('Picking station blocked by racks. Cannot repair automatically.',true);
 // All logistics stations must be connected before robot-use targets can work.
 let stationsLinked=0;
 for(const target of [...all('inbound'),...all('pack'),...all('outbound'),...all('charge')]){
  if(addRoute(shortest(sort,[target])))stationsLinked++;
 }
 let targets=0;
 for(const k of pending){const [x,y]=k.split(',').map(Number),goals=nbr(x,y).filter(p=>walk(...p));
  if(addRoute(shortest(sort,goals)))targets++;
 }
 const cost=planned.size*TILE.road[1];
 if(!planned.size)return toast('Connected AGV routes already exist. Check Robot status for other blockers.');
 if(state.cash<cost)return toast(`Route repair costs ${MONEY(cost)} for ${planned.size} tiles. Insufficient funds.`,true);
 state.cash-=cost;state.expenses+=cost;
 for(const k of planned){const [x,y]=k.split(',').map(Number);state.grid[y][x]='road';}
 log('AGV ROUTES REPAIRED',`${planned.size} floor tiles converted to AGV routes for ${MONEY(cost)}. Connected ${stationsLinked} logistics stations and ${targets} rack approaches.`);
 save();render();toast(`${planned.size} path tiles installed · ${MONEY(cost)}`);
}
function renderFleet(){
 const diag=liftStatus(),a=agentKinds(),high=state.jobs.filter(j=>{const b=state.boxes.find(b=>b.id===j.boxId),loc=j.kind==='putaway'?b?.target:b?.location;return loc?.level>4;}).length;
 const busyCache=Object.keys(state.racks).filter(k=>cacheOwner(k)).length;
 $('fleetCards').innerHTML=`<div class="card"><h3>Robot usage targets by station</h3>
 <p class="subtext" style="margin-bottom:10px">A target of 25% prefers robots for 1 in 4 robot-eligible jobs. At 100%, robot transport and robot packing are required: jobs wait instead of secretly switching to staff. Shelf retrieval still requires handlers (L01–L04) or a big lift (L05+). Check the Picking tab for route and staffing diagnostics.</p>
 <div class="alloc-grid">${STAGES.map(stage=>{const stat=state.robotStats[stage],total=stat.robot+stat.human,actual=total?Math.round(stat.robot/total*100):0;const requirement=stage==='packing'?'Needs packing robot':stage==='outbound'?'AGV or handler':stage==='picking'?'AGV C01 → picking (handler/lift retrieves)':'AGV / handler';return `<div class="alloc"><label for="robot-${stage}">${stage[0].toUpperCase()+stage.slice(1)}</label><select id="robot-${stage}" data-robot-stage="${stage}">${[0,25,50,75,100].map(p=>`<option value="${p}" ${state.robotTarget[stage]===p?'selected':''}>${p}% robots</option>`).join('')}</select><p>${requirement}<br>Actual: ${stat.robot} robot / ${stat.human} human (${actual}%)</p></div>`}).join('')}</div>
 </div>
 <div class="card station-hiring"><h3>Hire & Buy · Station operators</h3>
 <p class="subtext">Station operators NEVER transport cartons. Each operator belongs to ONE numbered station. A new station has no operator until you hire one. Handlers handle all floor transfers, including picking → packing → outbound.</p>
 ${['pick','pack'].map(type=>stationAvailable(type).map(key=>{
 const assigned=stationWorkers(type,key),queued=stationJobs(type,key),active=queued.filter(j=>j.agentId!==null&&(j.activeStage===(type==='pick'?'picking':'packing'))).length;
 return `<div class="station-hire-row"><div><b>${stationCode(type,key)} · ${type==='pick'?'Picking':'Packing'}</b><p class="subtext">${rackName(key)} · ${assigned.length} operator(s)${type==='pick'?' · '+state.agents.filter(a=>a.kind==='pickArm'&&a.stationKey===key).length+' arm(s)':''} · ${queued.length} active order carton jobs · ${active} processing</p></div><div class="quick"><button class="primary small" data-hire-station="${type}:${key}">Hire operator · ${MONEY(STAFF_COST[type==='pick'?'picker':'packer'])}</button><button class="small" data-release-station="${type}:${key}">Release idle</button></div></div>`;
 }).join('')).join('')}
 </div>
 <div class="card"><h3>1 · Hire people first</h3>
 <p class="subtext">Handlers perform MOBILE transport: dock to scale, scale to rack, rack to picking, picking to packing, packing to outbound and dock loading. Picking and packing operators stay at their own stations. Grade-based wages and supervisors contribute to payroll; off-shift staff are not paid.</p>
 <div class="split"><span>Handlers / Pickers / Packers</span><strong>${a.handlers} / ${a.pickers} / ${a.packers}</strong></div>
 <div class="quick"><button class="primary small" id="hireWorker">Hire handler · ${MONEY(STAFF_COST.worker)}</button><button class="small" id="dismissWorker">Release idle handler</button></div></div>
 <div class="card"><h3>Inbound crew allocation · ${dockStaff().length} docks</h3>
 <p class="subtext">Handlers are automatically shared evenly. Each box is collected from its OWN inbound dock, then moved through weighing, C01 and storage. Free handlers help picking.</p>
 <div class="dockstaff">${dockStaff().map(({dock,handlers,pending})=>`<div class="dockstaff-row"><div><strong class="unit">${rackName(dock)} · Inbound</strong><p class="subtext">${pending} putaway jobs · ${handlers.filter(a=>a.work).length} working</p></div><span class="pill">${handlers.length} handlers</span></div>`).join('')}</div>
 <p class="hint" style="margin-top:8px">${a.handlers} handlers · ${dockStaff().map(x=>x.handlers.length).join(' / ')} per dock. Extra handler goes to the first dock. Assigned crews are reserved for their own inbound jobs.</p></div>
 <div class="card"><h3>2 · Dock forklifts · ${state.agents.filter(a=>a.kind==='forklift').length}</h3>
 <p class="subtext">Forklifts work ONLY at inbound docks and place up to 10 cartons per trip on a dedicated forklift drop-off point connected to a conveyor and scale. Outbound trucks are loaded by workers (1 package per action). Forklifts cost daily maintenance.</p>
 <p class="hint" data-dl309-readiness="1">${dl309ForkliftText()}</p>
 <button class="primary small" id="buyForklift">Buy forklift · ${MONEY(FORKLIFT_PRICE)}</button></div>
 <div class="card"><h3>3 · Industrial packing machine · ${state.agents.filter(a=>a.kind==='packMachine').length}</h3>
 <p class="subtext">Installed on one packing station, one machine per station. Packs one carton in one-third of a person's processing time (3× faster). It does not transport or load cartons. Packing robot % applies to machine jobs.</p>
 <button class="small" id="buyPackingMachine">Install machine · ${MONEY(PACK_MACHINE_PRICE)}</button></div>
 <div class="card"><h3>4 · Small AGVs · ${a.agvs}</h3>
 <p class="subtext">Expensive automation: deliver cartons along blue routes to rack C01 and collect from cache for picking. Workers can do this before you buy an AGV. Requires charging station.</p>
 <div class="quick"><button class="small" id="buyAgv">Buy small AGV · ${MONEY(ROBOT_COST.agv)}</button></div></div>
 <div class="card"><h3>3 · Big lift robots · ${a.lifts}</h3>
 <p class="subtext">Lift takes cartons from C01 up to storage levels L05–L24, and lowers outbound cartons to C01. Not required for L01–L04. ${high} high-level tasks outstanding.</p>
 <div class="quick"><button class="small" id="buyLift">Buy big lift · ${MONEY(ROBOT_COST.lift)}</button></div></div>
 <div class="card"><h3>4 · Packing robots · ${a.packbots}</h3>
 <p class="subtext">Small AGVs transport boxes; they cannot pack them. Buy a dedicated packing robot to automate packing station work. At 100% packing robots, tasks wait until you own a packing robot. Set below 100% for human fallback.</p>
 <div class="quick"><button class="small" id="buyPackbot">Buy packing robot · ${MONEY(ROBOT_COST.packbot)}</button></div></div>
 <div class="card"><h3>Live operations</h3>
 <div class="split"><span>Putaway tasks</span><strong>${state.jobs.filter(j=>j.kind==='putaway').length}</strong></div>
 <div class="split"><span>Retrieval tasks</span><strong>${state.jobs.filter(j=>j.kind==='retrieve').length}</strong></div>
 <div class="split"><span>Occupied transfer caches</span><strong>${busyCache}</strong></div>
 <div class="split"><span>Daily equipment / facility cost</span><strong>${MONEY(dailyCost())}</strong></div><div class="split"><span>On-duty human payroll (${staffCounts().on} × €25)</span><strong>${MONEY(staffExpenseRate())} / game hour</strong></div><div class="split"><span>Wages settled so far</span><strong>${MONEY(state.payrollPaid||0)}</strong></div></div>
 <div class="card"><h3>Robot motor upgrades (1 / 2 / 3 m/s)</h3>
 <p class="subtext">Each robot starts at 1 m/s, the same as a worker. Upgrades affect actual travel time. AGVs reserve route tiles. When two robots meet, one can reverse into a free passing bay and resume after the other passes. Single-lane corridors without a turnout may still need an extra route tile.</p>
 ${state.agents.filter(a=>['agv','lift','packbot'].includes(a.kind)).map(a=>`<div class="item"><div><b>${a.kind.toUpperCase()}-${a.id} · Tier ${a.rdTier||1} · ${rdRobotSpeed(a).toFixed(2)} m/s</b><p class="subtext">${a.work?'Task #'+a.work:'Idle'}${a.trafficYield?' · YIELDING':a.trafficWait>0?' · TRAFFIC WAIT':''}</p></div><button class="small" data-speed-up="${a.id}" ${(a.speedLevel||1)>=3?'disabled':''}>${(a.speedLevel||1)>=3?'MAX':`↑ ${a.speedLevel+1} m/s · ${MONEY(robotSpeedCost(a))}`}</button><button class="small" data-tier-up="${a.id}" ${(a.rdTier||1)>=rdTier()?'disabled':''}>${(a.rdTier||1)>=rdTier()?'Tier locked / MAX':`Upgrade Tier · ${MONEY((ROBOT_COST[a.kind]||20000)*((a.rdTier||1)+1))}`}</button></div>`).join('')||'<p class="hint">Buy an AGV or lift robot to unlock upgrades.</p>'}</div>
 <div class="card"><h3>Lift robot live status</h3>
 ${diag.lifts.map(a=>{const j=state.jobs.find(j=>j.id===a.work);const b=j?.boxId?state.boxes.find(b=>b.id===j.boxId):null,loc=j?(j.kind==='liftTest'?{rack:j.rack,level:j.level}:j.kind==='putaway'?b?.target:b?.location):null;
 const label=j?`${j.kind==='liftTest'?'TESTING':j.kind==='putaway'?'PUTAWAY':'RETRIEVING'} ${loc?addr(loc):''} · ${a.phase}`:'IDLE · Awaiting high-level tasks';
 return `<div class="split"><span>Lift ${a.id}</span><strong>${label}</strong></div>`;
 }).join('')||'<p class="hint">No big lift bought. Use staff on the first four levels.</p>'}
 <div class="quick"><button class="small" id="testLift">Test big lift</button><button class="small" id="findLift">Find lift</button><button class="small" id="fixRoutes">Repair AGV routes</button></div>
 ${diag.blocked.length?`<p class="hint" style="color:var(--red)">⚠ ${diag.blocked.length} blocked task(s): ${safe(diag.blocked[0].reason)}</p>`:'<p class="hint" style="color:var(--lime)">No blocked tasks detected.</p>'}
 </div>`;
 $('buyForklift').onclick=dl309ForkliftBuyFromPanel;$('buyPackingMachine').onclick=buyPackingMachine;
 $('buyAgv').onclick=()=>buyRobot('agv');$('buyLift').onclick=()=>buyRobot('lift');$('buyPackbot').onclick=()=>buyRobot('packbot');
 document.querySelectorAll('[data-robot-stage]').forEach(el=>el.onchange=()=>setRobotTarget(el.dataset.robotStage,Number(el.value)));$('hireWorker').onclick=()=>hire('worker');$('dismissWorker').onclick=()=>dismiss('worker');document.querySelectorAll('[data-hire-station]').forEach(el=>el.onclick=()=>{const [type,key]=el.dataset.hireStation.split(':');hireStationOperator(type,key);});document.querySelectorAll('[data-release-station]').forEach(el=>el.onclick=()=>{const [type,key]=el.dataset.releaseStation.split(':');releaseStationOperator(type,key);});
 $('testLift').onclick=runLiftTest;
 $('findLift').onclick=()=>{const a=state.agents.find(a=>a.kind==='lift');if(!a)return toast('No lift robot yet',true);camera.scale=Math.max(camera.scale,1.05);center(a.x+.5,a.y+.5);};
 $('fixRoutes').onclick=routeRepair;document.querySelectorAll('[data-speed-up]').forEach(el=>el.onclick=()=>upgradeRobotSpeed(Number(el.dataset.speedUp)));document.querySelectorAll('[data-tier-up]').forEach(el=>el.onclick=()=>upgradeRobotTier(Number(el.dataset.tierUp)));renderResearch();
 $('events').innerHTML=state.events.slice(0,20).map(e=>`<div class="event"><strong>Day ${e.day} · ${safe(e.title)}</strong><p>${safe(e.msg)}</p></div>`).join('');
}
function updateLiftBadge(){
const lifts=state.agents.filter(a=>a.kind==='lift'),busy=lifts.filter(a=>!!a.work).length;
$('liftBadge').textContent=!lifts.length?'● NO BIG LIFT':busy?`● BIG LIFT WORKING (${busy})`:'● BIG LIFT IDLE';
$('liftBadge').style.color=!lifts.length?'var(--red)':busy?'var(--lime)':'var(--gold)';
}
function clockTime(){
 const hh=String(Math.min(23,Math.floor(state.time/HOUR))).padStart(2,'0');
 const mm=String(Math.floor(state.time%HOUR/HOUR*60)).padStart(2,'0');
 return hh+':'+mm;
}
function jobSummary(j){
 if(j.kind==='dockLoad')return !jobReady(j)?'WAIT · truck not parked or no packages':'QUEUED · worker loading only (forklifts cannot load outbound)';
 if(j.kind==='dockUnload'){
  const dock=state.deliveries.find(d=>d.id===j.deliveryId)?.dock;
  const forkliftReady=dock?!!selectForkliftDrop(dock.split(',').map(Number)):false;
  return !jobReady(j)?'WAIT · truck arriving / no cartons ready':`QUEUED · workers unload 1; forklift ${forkliftReady?'can unload up to 10 onto drop-off':'needs an adjacent connected drop-off with free capacity'}`;
 }
 const b=state.boxes.find(x=>x.id===j.boxId),legs=jobLegs(j),leg=legs[j.step];
 if(j.kind==='dockUnload'||j.kind==='dockLoad')return !jobReady(j)?'WAIT · truck arriving / no cartons ready / waiting for dock':'QUEUED · requires dock handler';
 if(j.kind==='receive'&&b?.status==='forkdrop'&&!dropRoute(b.dropPoint?.split(',').map(Number)))return 'BLOCKED · forklift drop-off conveyor disconnected from scale';
 if(j.kind==='receive'&&b?.status==='dock'&&!nearestScale((b.inboundDock||'2,11').split(',').map(Number))){
  return 'WAIT · scale full (100 cartons) or no reachable scale';
 }
 if(j.beltActive)return 'ACTIVE · industrial conveyor transporting carton';
 if(j.agentId!==null){const a=state.agents.find(a=>a.id===j.agentId);return `ACTIVE · ${a?.kind||'robot'}-${a?.id||j.agentId} ${a?.phase||''}${a?.trafficWait>0?' · TRAFFIC':''}`;}
 if(j.kind==='putaway'&&b?.status==='assigned'&&!state.agents.some(a=>a.kind==='worker'))return 'WAIT · hire a warehouse handler for scale-to-rack transport';
 if(j.kind==='retrieve'&&leg?.stationKey){
  const stage=leg.stage,kind=stage==='picking'?'pick':'pack';
  const label=stationCode(kind,leg.stationKey);
  if(!state.agents.some(a=>leg.roles.includes(a.kind)&&a.stationKey===leg.stationKey))return `WAIT · ${label} has no assigned operator or machine. Open Hire & Buy.`;
  if(state.jobs.some(other=>other!==j&&other.agentId!==null&&other.activeStation===leg.stationKey&&other.activeStage===stage))return `WAIT · ${label} is busy processing another carton`;
 }
 if(j.kind==='retrieve'&&b?.location?.level>4&&!state.agents.some(a=>a.kind==='lift'))return 'BLOCKED · no big lift for L05–L24 retrieval';
 if(j.kind==='retrieve'&&j.step===0&&b?.location&&cacheOwner(b.location.rack)&&cacheOwner(b.location.rack)!==b)return 'WAIT · rack C01 transfer cache occupied';
 if(j.kind==='putaway'&&b?.target&&cacheOwner(b.target.rack)&&cacheOwner(b.target.rack)!==b)return 'WAIT · rack C01 transfer cache occupied';
 if(!leg)return j.kind==='putaway'?'BLOCKED · '+storageFailureMessage(b):'BLOCKED · missing station, route, scale capacity or storage access';
 if(!leg.roles.some(role=>path(leg.from,leg.to,role)))return 'BLOCKED · no connected route';
 if(!state.agents.some(a=>leg.roles.includes(a.kind)))return 'WAIT · no eligible worker/robot purchased';
 return 'QUEUED · waiting for available worker or robot';
}
function renderTasks(){
 const panel=$('taskInspector');if(!panel)return;
 const docks=all('inbound'),scaleList=all('sort');
 const rows=state.agents.map(a=>{
  const j=state.jobs.find(j=>j.id===a.work);
  const b=j?.boxId?state.boxes.find(b=>b.id===j.boxId):null;
  const phase=a.trafficYield?(a.trafficYield.stage==='moving'?'YIELDING · backing to passing bay':'YIELDING · letting robot pass'):a.phase==='waitingPick'?'WAITING · PICKING IN PROGRESS':a.trafficWait>=6?'BLOCKED · robot traffic (add a passing bay)':a.trafficWait>0?'WAITING · robot traffic':j?`WORKING · ${a.phase}`:'IDLE · ready';
  const jobName=a.phase==='waitingPick'&&j?`PICK HANDOFF · holding carton #${j.waitingCartonId||'?'} · ${state.boxes.find(x=>x.id===j.waitingCartonId)?.qty||0}/4 items · returning after picker finishes`:j?['dockUnload','dockLoad'].includes(j.kind)?`${j.kind==='dockUnload'?'UNLOAD':'LOAD'} TRUCK · ${j.kind==='dockUnload'?'delivery #'+j.deliveryId:'order #'+j.orderId} · ${a.kind==='forklift'?'up to 10 to '+rackName(j.dropPoint):'1'} box/action`:`${j.kind.toUpperCase()} · carton #${b?.id||'?'} · leg ${j.step+1}/${jobLegs(j).length}`:'No assigned task';
  const station=j?.kind==='receive'?(b?.inboundDock?rackName(b.inboundDock):'Unknown dock'):j?.kind==='putaway'?(b?.target?.rack?rackName(b.target.rack):'Rack'):j?.kind==='retrieve'?'Picking / outbound':j?.kind?.startsWith('audit')?(auditJobForMove(j)?.station?`Audit ${rackName(auditJobForMove(j).station)}`:'Audit pending'):'—';
  return `<div class="taskrow ${a.trafficWait>0?'waiting':''}"><div class="tasktitle"><b>${a.kind==='worker'?'Handler':a.kind==='packer'?'Packing operator':a.kind==='picker'?'Picking operator':a.kind==='agv'?'AGV':a.kind==='lift'?'Lift':a.kind==='forklift'?'Forklift':a.kind==='packMachine'?'Packing machine':a.kind==='pickArm'?'Picking arm':'Packing bot'} #${a.id}</b><span class="chip ${a.trafficWait>0?'warn':j?'good':''}">${safe(phase)}</span></div><div class="taskdesc">${safe(jobName)} · ${safe(station)}${a.homeDock?' · crew '+rackName(a.homeDock):''}${a.stationKey?' · assigned '+stationCode(['picker','pickArm'].includes(a.kind)?'pick':'pack',a.stationKey):''}</div><div class="taskdesc">Speed ${['agv','lift','packbot'].includes(a.kind)?a.speedLevel||1:1} m/s · position (${a.x.toFixed(1)}, ${a.y.toFixed(1)}) · destination ${a.to?rackName(K(...a.to)):'—'}${a.trafficWait>0?` · waiting ${a.trafficWait.toFixed(1)}s for robot ${a.trafficBlocker||'?'}`:''}${a.trafficYield?` · passing bay (${a.trafficYield.parking.join(', ')})`:''}${a.trafficWait>=6?' · build a side AGV route tile so one robot can reverse safely':''}</div></div>`;
 }).join('');
 const byDock=docks.map(d=>{
  const k=K(...d),waiting=state.boxes.filter(b=>b.inboundDock===k&&['truck','dock','crossDock','toScale'].includes(b.status));
  const offers=state.trucks.filter(t=>t.dock===k).length;
  const active=state.jobs.filter(j=>j.kind==='receive'&&state.boxes.find(b=>b.id===j.boxId)?.inboundDock===k).length;
  return `<div class="split"><span>${rackName(k)} · ${offers} offers · ${active} receiving jobs</span><strong>${dockOccupancy(k)} / ${DOCK_CAP} dock slots · ${dockFree(k)} free</strong></div><div class="meter"><b style="width:${dockOccupancy(k)/DOCK_CAP*100}%"></b></div>`;
 }).join('');
 const scales=scaleList.map(p=>{const k=K(...p),count=scaleOccupancy(k),enroute=scaleIncoming(k);return `<div class="split"><span>Scale ${rackName(k)}</span><strong style="color:${count+enroute>=SCALE_CAP?'var(--red)':'var(--lime)'}">${count} / ${SCALE_CAP} stored + ${enroute} inbound reserved</strong></div><div class="meter"><b style="width:${100*(count+enroute)/SCALE_CAP}%"></b></div>`;}).join('');
 const waiting=state.jobs.filter(j=>j.agentId===null).slice(0,35).map(j=>{
  const b=state.boxes.find(b=>b.id===j.boxId);const msg=jobSummary(j);
  return `<div class="taskrow ${msg.includes('BLOCKED')?'blocked':msg.includes('WAIT')?'waiting':''}"><b>Job #${j.id} · ${j.kind} ${b?'· box #'+b.id:''}</b><div class="taskdesc">${safe(msg)}</div></div>`;
 }).join('');
 panel.innerHTML=`<div class="card"><h3>Game clock & wages</h3><div class="split"><span>Current time</span><strong>Day ${state.day} · ${clockTime()}</strong></div><div class="split"><span>Real time per game hour</span><strong>${(5/state.speed).toFixed(2)} min at ${state.speed}×</strong></div><div class="split"><span>Employees × €25 per hour</span><strong>${state.agents.filter(a=>['worker','picker','packer'].includes(a.kind)).length} × €25</strong></div><div class="split"><span>Accrued since last payroll</span><strong>${MONEY(state.payrollAccrued||0)}</strong></div><div class="split"><span>Total wages paid</span><strong>${MONEY(state.payrollPaid||0)}</strong></div></div>
 <div class="card"><h3>Receiving-to-storage queue</h3><div class="split"><span>Auto Receive</span><strong>${state.autoReceiving?'ON · auto weigh + assign':'OFF · manual weigh/assign'}</strong></div><div class="split"><span>1. Truck: waiting to unload</span><strong>${state.boxes.filter(b=>b.status==='truck').length}</strong></div><div class="split"><span>2. Dock: waiting for scale transport</span><strong>${state.boxes.filter(b=>['dock','toScale'].includes(b.status)).length}</strong></div><div class="split"><span>3. Scale: waiting for weighing</span><strong>${state.boxes.filter(b=>b.status==='atScale').length}</strong></div><div class="split"><span>4. Scanned: waiting for an address</span><strong>${state.boxes.filter(b=>['sorted','overweight'].includes(b.status)).length}</strong></div><div class="split"><span>5. Address reserved; waiting for carrier</span><strong>${state.boxes.filter(b=>b.status==='assigned').length}</strong></div><div class="split"><span>6. Carrier moving to rack C01</span><strong>${state.boxes.filter(b=>b.status==='moving').length}</strong></div><div class="split"><span>7. Rack cache C01; waiting for shelf worker/lift</span><strong>${state.boxes.filter(b=>b.status==='cached').length}</strong></div><p class="hint">An assigned address is NOT stored inventory. Only after the carrier reaches C01 and a worker/lift completes shelf placement does the carton appear in BOXES STORED. An idle handler from a quiet inbound dock can now assist a busy one.</p></div>
 <div class="card"><h3>Forklift conveyor drop-offs</h3><p class="subtext">Forklift unloads up to 10 cartons per trip onto a dedicated drop point inside each inbound door. Connect that tile to a scale using conveyor tiles. Workers load outbound trucks. A connected forklift drop-off can release up to 10 cartons onto the scale conveyor together.</p>${all('forkdrop').map(p=>`<div class="split"><span>${rackName(K(...p))} · ${dropRoute(p)?'Connected to scale':'No conveyor route'}</span><strong>${dropLoad(K(...p))}/${FORKDROP_CAP} cartons</strong></div>`).join('')||'<p class="hint">No forklift drop-off points built yet. Workers still unload normally.</p>'}</div>
 <div class="card"><h3>Scale buffer · ${SCALE_CAP} boxes per station</h3><p class="subtext">At capacity, dock handlers and conveyors leave cartons at their inbound docks until a weighed carton leaves the scale toward storage. One box per slot.</p>${scales||'<div class="note warn">No scale built</div>'}</div>
 <div class="card"><h3>Live truck loading / unloading</h3>${state.vehicles.filter(v=>v.phase!=='gone').map(v=>`<div class="split"><span>${v.kind==='inbound'?'Inbound':'Outbound'} truck #${v.id} at ${rackName(v.dock)} · ${v.phase}</span><strong>${v.kind==='inbound'?deliveryBoxes(state.deliveries.find(d=>d.id===v.deliveryId)||{boxIds:[]}).filter(b=>b.status==='truck').length+' remaining':(v.load||0)+' loaded'}</strong></div>`).join('')||'<p class="hint">No trucks currently in the yard.</p>'}</div>
 <div class="card"><h3>Inbound truck / dock tracker</h3><p class="subtext">Next scheduled trucks: ${nextInboundSchedule()}. Extra trucks can be booked from 1 · Receive when scheduled offers are exhausted.</p>${byDock||'<div class="note warn">No inbound docks</div>'}</div>
 <div class="card"><h3>Assigned staff & robot tasks · ${state.agents.length}</h3>${rows||'No employees or robots'}</div>
 <div class="card"><h3>Unassigned job queue · ${state.jobs.filter(j=>j.agentId===null).length}</h3>${waiting||'<p class="hint">No queued work</p>'}</div>
 <div class="card"><h3>Tally / inventory physical tasks · ${state.auditJobs.length}</h3>${state.auditJobs.slice(0,25).map(j=>`<div class="taskrow"><b>${j.type==='tally'?'TALLY':'COUNT'} · ${j.ids.length} carton(s)</b><div class="taskdesc">${j.phase==='queued'?'Waiting for station':j.phase==='collecting'?`COLLECTING ${j.delivered}/${j.ids.length} cartons`:j.phase==='processing'?`PROCESSING ${Math.ceil(j.remaining)} s`:j.phase==='returning'?`RETURNING ${j.returned}/${(j.returnIds||[]).length}`:j.phase} · ${j.station==='queued'?'unassigned':rackName(j.station)} · ${safe(auditRouteStatus(j))}</div></div>`).join('')||'<p class="hint">No pending audit work.</p>'}</div>`;
}
function renderFlowStats(){
 const el=$('flowStats');if(!el)return;
 const x=flowSnapshot();
 const reach=storageReachability();
 el.innerHTML=`<span><b>${x.occupied}</b> ON SHELVES</span><span><b>${reach.ready}</b> REACHABLE TO ASSIGN</span><span><b>${x.empty}</b> PHYSICALLY EMPTY</span><span class="amber"><b>${x.planned}</b> RESERVED INBOUND</span><span class="amber"><b>${x.returnHeld}</b> OUT FOR PICK/RETURN</span><span><b>${x.assignable}</b> FREE TO ASSIGN</span><span><b>${x.atScale}</b> AT SCALE</span><span><b>${x.putaway}</b> PUTAWAY JOBS</span>`;
 el.title='On shelves: cartons physically on racks. Physically empty includes reserved positions. Free to assign excludes every reservation.';
}
function shiftClock(){
 const remaining=Math.max(0,SHIFT-state.time);
 const realSeconds=remaining/(state.speed||1);
 const mm=String(Math.floor(realSeconds/60)).padStart(2,'0'),ss=String(Math.floor(realSeconds%60)).padStart(2,'0');
 const phase=state.running?'● RUNNING':'Ⅱ PAUSED';
 const hh=String(Math.floor(state.time/HOUR)).padStart(2,'0'),min=String(Math.floor((state.time%HOUR)/HOUR*60)).padStart(2,'0');return `${phase} · Day ${state.day} ${hh}:${min} · ${mm}:${ss} real to next day at ${state.speed}× · ${state.jobs.length} jobs`;
}
function renderSiteSelector(){
 const sel=$('siteSelect');if(!sel)return;
 const candidates=(state.world?.sites||[]).filter(s=>s.constructed&&['warehouse','packing'].includes(s.type)).concat(window.DocklineOwnership.lots(state));
 const markup=candidates.map(t=>`<option value="${t.id}">${t.overseas600?t.name:t.id===1?'01 · HQ':String(t.id).padStart(2,'0')+' · '+t.name}</option>`).join('');
 const signature=candidates.map(t=>t.id+':'+t.name).join('|');
 if(sel.dataset.siteSignature!==signature){sel.innerHTML=markup;sel.dataset.siteSignature=signature;}
 sel.value=String(activeSiteId);
 const label=$('currentSiteName');if(label)label.textContent=candidates.find(s=>s.id===activeSiteId)?.name||'HQ warehouse';
}
function render(){renderSiteSelector();renderFacility();renderFlowStats();updateLiftBadge();dl200RoofSync();dl201FlowSync();renderTools();renderSelection();renderReceiving();renderStorage();renderDispatch();renderFleet();renderWorkers();renderAutomation();renderTasks();$('statDay').textContent=String(state.day).padStart(2,'0')+' · '+clockTime();$('statPayroll').textContent=MONEY(staffExpenseRate()+qc260HoursRate());$('statCash').textContent=MONEY(state.cash);{const sum=storageSummary();$('statStored').textContent=sum.occupied;$('statItems').textContent=storedUnits();$('statSlots').textContent=sum.empty+' / '+sum.total;}const a=agentKinds();$('statFleet').textContent=a.agvs+' / '+a.lifts;$('statShipped').textContent=state.shipped;$('statDocks').textContent=all('inbound').reduce((n,p)=>n+dockOccupancy(K(...p)),0)+' / '+(all('inbound').length*DOCK_CAP);$('sizeText').textContent=state.w+' × '+state.h+' interior tiles · '+(facilityLot()?.area||600)+' m² purchased plot';$('expand').textContent='Expand within land';$('rackStatus').textContent=`INBOUND ${all('inbound').length*TRUCKS_PER_DOCK} TRUCKS / DAY`;let online=all('sort').some(p=>state.racks&&Object.keys(state.racks).some(k=>accessPath(k,'agv',p)));const waitingRobots=state.agents.filter(a=>movingRobot(a)&&a.trafficWait>=6).length;
$('network').textContent=waitingRobots?`⚠ ${waitingRobots} AGV TRAFFIC BLOCKED`:(online?'● AGV PATHS ACCESSIBLE':'● AGV PATHS BLOCKED');$('network').style.color=online&&!waitingRobots?'var(--lime)':'var(--red)';$('run').textContent=sharedRun?'Ⅱ Pause warehouse':'▶ Start warehouse';$('speed').textContent=`Speed ${state.speed}×`;$('clock').textContent=shiftClock();
$('mapHelp').textContent=selectedBoxId?`Box #${selectedBoxId} selected — choose a rack, level, and permanent column C02–C04 in the left inspector.`:`Live staffing: ${dockStaff().map(d=>d.handlers.length).join(' / ')} handlers across ${dockStaff().length} inbound docks. Each dock has its own pickup jobs. Set robot % for each stage in Robots & workforce.`;window.DocklineI18n?.translateNow();}
function sizeCanvas(){
 const r=$('scene').getBoundingClientRect();
 const oldW=camera.W,oldH=camera.H;
 const focus=viewInit?unproj(oldW/2,oldH/2):null;
 camera.W=Math.max(1,r.width);camera.H=Math.max(1,r.height);
 // v3.1.2: reduce the 2D warehouse backing buffer on constrained mobile screens.
 // CSS-space camera math and native positions remain identical.
 const dl312Mobile=window.matchMedia?.('(max-width: 700px)')?.matches;
 const dl312Constrained=(Number(navigator.deviceMemory)||8)<=4||(Number(navigator.hardwareConcurrency)||8)<=4;
 camera.dpr=Math.min(window.devicePixelRatio||1,dl312Mobile?(dl312Constrained?1.25:1.5):2);
 const width=Math.max(1,Math.round(camera.W*camera.dpr)),height=Math.max(1,Math.round(camera.H*camera.dpr));
 if(cv.width!==width)cv.width=width;
 if(cv.height!==height)cv.height=height;
 if(!viewInit){fitCamera();viewInit=true;}
 else if(focus){const at=proj(...focus);camera.ox+=camera.W/2-at[0];camera.oy+=camera.H/2-at[1];}
}
function proj(x,y,z=0){let sc=camera.scale;if(camera.mode==='top')return [camera.ox+x*33*sc,camera.oy+y*33*sc-z*sc];return [camera.ox+(x-y)*32*sc,camera.oy+(x+y)*16*sc-z*sc];}
function unproj(px,py){let dx=(px-camera.ox)/camera.scale,dy=(py-camera.oy)/camera.scale;if(camera.mode==='top')return [dx/33,dy/33];return [(dy/16+dx/32)/2,(dy/16-dx/32)/2];}
function center(x,y){const p=proj(x,y);camera.ox+=camera.W/2-p[0];camera.oy+=camera.H/2-p[1];}
function fitCamera(){let w=camera.mode==='top'?state.w*33:(state.w+state.h)*32,h=camera.mode==='top'?state.h*33:(state.w+state.h)*16;camera.scale=cap(Math.min((camera.W-65)/w,(camera.H-120)/h),.32,1.2);camera.ox=0;camera.oy=0;center(state.w/2,state.h/2);}
function zoom(mult,x=camera.W/2,y=camera.H/2){let g=unproj(x,y);camera.scale=cap(camera.scale*mult,.23,4.2);let p=proj(...g);camera.ox+=x-p[0];camera.oy+=y-p[1];}
function poly(pts,fill,stroke='#335666',lw=1){ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.lineWidth=Math.max(.3,lw*camera.scale);ctx.strokeStyle=stroke;ctx.stroke();}}
function seg(a,b,col='#78daef',width=3){ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineWidth=Math.max(.5,width*camera.scale);ctx.strokeStyle=col;ctx.stroke();}
function circ(x,y,rad,col,stroke){ctx.beginPath();ctx.arc(x,y,Math.max(1,rad*camera.scale),0,Math.PI*2);ctx.fillStyle=col;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=Math.max(.5,camera.scale);ctx.stroke();}}
// v1.9.8 camera is deliberately view-only: no company save or gameplay mutations.
// v1.9.9 adds a visual-only carton journey tracker and machine animation overlay.
// v2.0.0 adds detailed building architecture and a controllable cutaway roof.
// v2.0.1 adds live bottleneck heatmaps, queue indicators and station flow intelligence.
// v2.0.2 adds player-approved smart recommendation markers, computed in recommendations.js.
let dl98Target='',dl98Following=false,dl98LabelMode='smart',dl98SiteId=activeSiteId,dl98Updated=0;
const DL98_STRINGS={
 en:['🎥 Focus camera','Choose worker or vehicle…','Focus','Follow','Stop','Fit','Labels','smart','all','off','Select any worker, forklift, robot or active truck.','No active subject','Worker','Picker','Packer','Forklift','Robot','Lift','Truck','Tracking','Focusing'],
 de:['🎥 Kamera-Fokus','Mitarbeiter oder Fahrzeug wählen…','Fokus','Folgen','Stopp','Alles','Namen','smart','alle','aus','Mitarbeiter, Stapler, Roboter oder LKW auswählen.','Kein aktives Ziel','Mitarbeiter','Kommissionierer','Verpacker','Stapler','Roboter','Hubgerät','LKW','Verfolgung','Fokus'],
 pl:['🎥 Kamera: śledzenie','Wybierz pracownika lub pojazd…','Pokaż','Śledź','Stop','Całość','Nazwy','smart','wszystkie','wył.','Wybierz pracownika, wózek, robota lub ciężarówkę.','Brak celu','Pracownik','Kompletujący','Pakujący','Wózek','Robot','Podnośnik','Ciężarówka','Śledzenie','Zbliżenie'],
 az:['🎥 Kamera fokusu','İşçi və ya nəqliyyat seçin…','Göstər','İzlə','Dayan','Tam','Adlar','ağıllı','hamısı','bağlı','İşçi, forklift, robot və ya yük maşını seçin.','Aktiv hədəf yoxdur','İşçi','Yığıcı','Qablaşdırıcı','Forklift','Robot','Lift','Yük maşını','İzlənir','Fokus'],
 ru:['🎥 Фокус камеры','Выберите сотрудника или транспорт…','Показать','Следить','Стоп','Всё','Подписи','умно','все','выкл.','Выберите работника, погрузчик, робота или грузовик.','Нет объекта','Работник','Сборщик','Упаковщик','Погрузчик','Робот','Подъёмник','Грузовик','Слежение','Фокус']
};
function dl98T(i){return (DL98_STRINGS[window.DocklineI18n?.getLanguage?.()]||DL98_STRINGS.en)[i];}
function dl98AgentName(a){return `${dl98T(({worker:12,picker:13,packer:14,forklift:15,agv:16,lift:17})[a.kind]??12)} #${a.id}`;}
function dl98TargetWorld(){
 if(!dl98Target)return null;
 const [type,key]=dl98Target.split(':'),id=Number(key);
 if(type==='agent'){
  const a=state.agents.find(a=>a.id===id);if(!a)return null;
  const moving=window.DocklineGraphics?.agentPosition?.(a,activeSiteId,state.running)||[a.x,a.y];
  return {x:moving[0]+.5,y:moving[1]+.5,label:dl98AgentName(a)};
 }
 if(type==='truck'){
  const v=state.vehicles.find(v=>v.id===id&&v.phase!=='gone');if(!v)return null;
  const [x,y]=vehiclePosition(v);return {x,y,label:`${dl98T(18)} #${v.id}`};
 }
 return null;
}
function dl98AgentLabel(a,p,color='#f5f2d9'){
 const selected=dl98Target===`agent:${a.id}`;
 if(dl98LabelMode==='off'&&!selected)return;
 if(dl98LabelMode==='smart'&&!selected&&camera.scale<2.4)return;
 const height=a.kind==='forklift'?38:a.kind==='lift'?54:35;
 textLabel(dl98AgentName(a),p[0],p[1]-height*camera.scale,9,selected?'#eeffa4':color,selected);
}
function dl98TruckLabel(v,p){
 if(dl98LabelMode==='off'&&dl98Target!==`truck:${v.id}`)return;
 if(dl98LabelMode==='smart'&&camera.scale<1.15&&dl98Target!==`truck:${v.id}`)return;
 textLabel((v.kind==='inbound'?'IN ':'OUT ')+dl98T(18)+' #'+v.id,p[0],p[1],9,'#f6fce9',dl98Target===`truck:${v.id}`);
}
function dl98SelectedHalo(key,p){
 if(dl98Target!==key)return;
 ctx.save();const s=Math.max(.75,camera.scale),r=19*s;ctx.strokeStyle='#e6fc9f';ctx.lineWidth=Math.max(1.5,2.2*s);ctx.setLineDash([7*s,5*s]);ctx.beginPath();ctx.ellipse(p[0],p[1]+5*s,r,9*s,0,0,Math.PI*2);ctx.stroke();ctx.restore();
}
function dl98Refresh(force=false){
 const select=$('dl98Target');if(!select)return;
 const now=performance.now();if(!force&&now-dl98Updated<1500)return;dl98Updated=now;
 if(dl98SiteId!==activeSiteId){dl98Target='';dl98Following=false;dl98SiteId=activeSiteId;}
 const items=state.agents.filter(a=>['worker','picker','packer','forklift','agv','lift'].includes(a.kind)).map(a=>({value:`agent:${a.id}`,label:dl98AgentName(a)}));
 items.push(...state.vehicles.filter(v=>v.phase!=='gone').map(v=>({value:`truck:${v.id}`,label:`${dl98T(18)} #${v.id} · ${v.phase}`})));
 const before=select.value||dl98Target,signature=items.map(i=>i.value+':'+i.label).join('|')+window.DocklineI18n?.getLanguage?.();
 if(select.dataset.signature!==signature){select.replaceChildren(new Option(dl98T(1),''),...items.map(i=>new Option(i.label,i.value)));select.dataset.signature=signature;}
 if(dl98Target&&!items.some(i=>i.value===dl98Target)){dl98Target='';dl98Following=false;}
 select.value=dl98Target||'';
 $('dl98Title').textContent=dl98T(0);$('dl98Focus').textContent=dl98T(2);
 $('dl98Follow').textContent=dl98Following?dl98T(4):dl98T(3);$('dl98Follow').setAttribute('aria-pressed',String(dl98Following));
 $('dl98Fit').textContent=dl98T(5);
 $('dl98Labels').textContent=dl98T(6)+': '+dl98T(({smart:7,all:8,off:9})[dl98LabelMode]);
 const target=dl98TargetWorld();$('dl98Hint').textContent=target?`${dl98Following?dl98T(19):dl98T(20)} · ${target.label}`:dl98T(10);
}
function dl98Focus(activateFollow=false){
 const target=dl98TargetWorld();if(!target){toast(dl98T(11),true);dl98Following=false;dl98Refresh(true);return false;}
 window.DocklineGraphics?.manualCamera?.();camera.scale=Math.max(camera.scale,camera.mode==='iso'?1.65:1.3);center(target.x,target.y);
 dl98Following=!!activateFollow;dl98Refresh(true);return true;
}
let dl313CameraLast=0;
function dl98CameraTick(){
 const now=performance.now(),elapsed=dl313CameraLast?Math.min(80,Math.max(8,now-dl313CameraLast)):16.667;
 dl313CameraLast=now;
 if(dl98Following){const target=dl98TargetWorld();
  if(!target){dl98Following=false;dl98Refresh(true);}else{
   const p=proj(target.x,target.y);const followRate=1-Math.pow(.81,elapsed/16.667);
   camera.ox+=(camera.W/2-p[0])*followRate;camera.oy+=(camera.H/2-p[1])*followRate;
  }
 }
 dl98Refresh();
}
function dl98StopFollowing(){if(dl98Following){dl98Following=false;dl98Refresh(true);}}
function dl98Bind(){
 const select=$('dl98Target');if(!select)return;
 select.addEventListener('change',e=>{dl98Target=e.target.value;dl98Following=false;if(dl98Target)dl98Focus(false);else dl98Refresh(true);});
 $('dl98Focus').addEventListener('click',()=>dl98Focus(false));
 $('dl98Follow').addEventListener('click',()=>{if(dl98Following){dl98Following=false;dl98Refresh(true);}else dl98Focus(true);});
 $('dl98Fit').addEventListener('click',()=>{dl98Following=false;window.DocklineGraphics?.manualCamera?.();fitCamera();dl98Refresh(true);});
 $('dl98Labels').addEventListener('click',()=>{dl98LabelMode=({smart:'all',all:'off',off:'smart'})[dl98LabelMode];dl98Refresh(true);});
 dl98Refresh(true);
}

let dl99Target='',dl99Following=false,dl99Auto=true,dl99SiteId=activeSiteId,dl99Updated=0;
const DL99_STRINGS={
 en:['📦 Package journey','Choose carton…','Focus','Follow','Stop','Next','Auto','Select a carton to follow through receiving, weighing, storage, picking, packing and shipping.','No active carton','Tracking','Focusing','Truck','Scale','Storage','Picking','Packing','Outbound','Shipped'],
 de:['📦 Paketweg','Karton wählen…','Fokus','Folgen','Stopp','Nächstes','Auto','Einen Karton durch Wareneingang, Wiegen, Lagerung, Kommissionierung, Verpackung und Versand verfolgen.','Kein aktiver Karton','Verfolgung','Fokus','Lkw','Waage','Lager','Kommissionierung','Verpackung','Versand','Versandt'],
 pl:['📦 Droga kartonu','Wybierz karton…','Pokaż','Śledź','Stop','Następny','Auto','Śledź karton przez przyjęcie, ważenie, składowanie, kompletację, pakowanie i wysyłkę.','Brak aktywnego kartonu','Śledzenie','Zbliżenie','Ciężarówka','Waga','Składowanie','Kompletacja','Pakowanie','Wysyłka','Wysłane'],
 az:['📦 Bağlama yolu','Qutunu seç…','Göstər','İzlə','Dayan','Növbəti','Auto','Qutunu qəbul, çəki, saxlama, toplama, qablaşdırma və göndəriş boyunca izləyin.','Aktiv qutu yoxdur','İzlənir','Fokus','Yük maşını','Tərəzi','Saxlama','Toplama','Qablaşdırma','Göndəriş','Göndərildi'],
 ru:['📦 Путь коробки','Выберите коробку…','Показать','Следить','Стоп','Следующая','Авто','Следите за коробкой через приёмку, взвешивание, хранение, отбор, упаковку и отгрузку.','Нет активной коробки','Слежение','Фокус','Грузовик','Весы','Хранение','Отбор','Упаковка','Отгрузка','Отгружено']
};
function dl99T(i){return (DL99_STRINGS[window.DocklineI18n?.getLanguage?.()]||DL99_STRINGS.en)[i];}
function dl99StageKey(box){
 if(!box)return 'truck';
 const s=box.status;
 if(['truck','dock','toScale'].includes(s))return 'truck';
 if(['atScale','overweight','sorted'].includes(s))return 'scale';
 if(['assigned','moving','cached','stored','reserved','retrieving','lowered','returning','returnCached','upperStored','upperReserved','verticalQueuedUp','verticalTransit','depleted'].includes(s))return 'storage';
 if(['atPick','crossPicked'].includes(s))return 'pick';
 if(['atPack','packing'].includes(s))return 'pack';
 if(['atOutbound'].includes(s))return 'outbound';
 if(['shipped'].includes(s))return 'shipped';
 return 'truck';
}
function dl99StageLabel(box){return dl99T(({truck:11,scale:12,storage:13,pick:14,pack:15,outbound:16,shipped:17})[dl99StageKey(box)]||11);}
function dl99BoxRank(box){return ({atOutbound:0,packing:1,atPack:2,crossPicked:3,atPick:4,moving:5,assigned:6,atScale:7,sorted:8,overweight:9,dock:10,toScale:11,truck:12,cached:13,lowered:14,stored:15,reserved:16,retrieving:17,returning:18,returnCached:19,shipped:20,depleted:21})[box.status]??40;}
function dl99ActiveBoxes(){
 return state.boxes.filter(b=>!['depleted'].includes(b.status)).sort((a,b)=>dl99BoxRank(a)-dl99BoxRank(b)||a.id-b.id).slice(0,120);
}
function dl99BoxLabel(box){const sku=PRODUCTS[box.sku]?.name||box.sku||'Carton';return `#${box.id} · ${sku} · ${dl99StageLabel(box)}`;}
function dl99NextTarget(){const boxes=dl99ActiveBoxes();if(!boxes.length)return '';const ids=boxes.map(b=>`box:${b.id}`);const index=Math.max(0,ids.indexOf(dl99Target));return ids[(index+1)%ids.length];}
function dl99InterpolatedRoute(route,progress){if(!route?.length)return null;const i=Math.floor(progress||0),f=(progress||0)-i,a=route[Math.min(i,route.length-1)],b=route[Math.min(i+1,route.length-1)]||a;return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];}
function dl99RackPosition(loc){if(!loc?.rack)return null;const [x,y]=String(loc.rack).split(',').map(Number),col=Math.max(1,loc.column||1),level=Math.max(1,loc.level||1);return {x:x+.26+(col-1)*.17,y:y+.62,z:11+Math.min(level,24)*1.4};}
function dl99FindBox(boxId){return state.boxes.find(b=>b.id===boxId)||null;}
function dl99FindJobByBox(boxId){return state.jobs.find(j=>j.boxId===boxId)||state.jobs.find(j=>j.waitingCartonId===boxId)||null;}
function dl99BoxWorld(box){
 if(!box)return null;
 if(box.status==='truck'){const v=vehicleFor('inbound',box.deliveryId);if(v){const [x,y]=vehiclePosition(v);return {x,y,z:18};}}
 if(box.status==='shipped'){const v=box.orderId?vehicleFor('outbound',box.orderId):null;if(v){const [x,y]=vehiclePosition(v);return {x,y,z:18};}}
 const job=dl99FindJobByBox(box.id);
 if(job){
  if((job.conveyorActive&&job.conveyorRoute)||(job.beltActive&&job.beltRoute)){
   const pos=dl99InterpolatedRoute(job.beltActive?job.beltRoute:job.conveyorRoute,job.beltActive?job.beltProgress:job.conveyorProgress);
   if(pos)return {x:pos[0]+.5,y:pos[1]+.5,z:11};
  }
  const carrier=state.agents.find(a=>a.id===job.agentId||a.work===job.id);
  if(carrier&&(carrier.carrying||carrier.phase==='service'||carrier.phase==='toStart'||carrier.phase==='toEnd')){
   const pos=window.DocklineGraphics?.agentPosition?.(carrier,activeSiteId,state.running)||[carrier.x,carrier.y];
   return {x:pos[0]+.5,y:pos[1]+.5,z:carrier.kind==='forklift'?21:18};
  }
  if(job.pickStation&&['atPick','crossPicked'].includes(box.status)){const [x,y]=stationPosition(job.pickStation);return {x:x+.5,y:y+.5,z:13};}
  if(job.packStation&&['atPack','packing'].includes(box.status)){const [x,y]=stationPosition(job.packStation);return {x:x+.5,y:y+.5,z:13};}
 }
 if(['atScale','sorted','overweight','assigned','moving'].includes(box.status)){
  const p=box.scaleLocation||all('sort')[0];if(p)return {x:p[0]+.5,y:p[1]+.5,z:13};
 }
 if(['cached','stored','reserved','retrieving','lowered','returning','returnCached','upperStored','upperReserved','verticalQueuedUp','verticalTransit','depleted'].includes(box.status)){
  return dl99RackPosition(box.location||box.target||(box.cacheRack?{rack:box.cacheRack,column:1,level:1}:null));
 }
 if(['atPick','crossPicked'].includes(box.status)){
  const pick=job?.pickStation?stationPosition(job.pickStation):all('pick')[0];if(pick)return {x:pick[0]+.5,y:pick[1]+.5,z:13};
 }
 if(['atPack','packing'].includes(box.status)){
  const pack=job?.packStation?stationPosition(job.packStation):all('pack')[0];if(pack)return {x:pack[0]+.5,y:pack[1]+.5,z:13};
 }
 if(box.status==='atOutbound'){
  const out=all('outbound')[0];if(out)return {x:out[0]+.5,y:out[1]+.5,z:13};
 }
 if(box.inboundDock){const [x,y]=String(box.inboundDock).split(',').map(Number);return {x:x+.5,y:y+.5,z:13};}
 return null;
}
function dl99JourneyNodes(box){
 const nodes=[];const push=(key,label,world)=>{if(!world)return;nodes.push({key,label,...world});};
 if(box?.inboundDock){const [x,y]=String(box.inboundDock).split(',').map(Number);push('truck',dl99T(11),{x:x+.5,y:y+.5,z:10});}
 const scale=box?.scaleLocation||all('sort')[0];if(scale)push('scale',dl99T(12),{x:scale[0]+.5,y:scale[1]+.5,z:10});
 const rackPos=dl99RackPosition(box?.location||box?.target||(box?.cacheRack?{rack:box.cacheRack,column:1,level:1}:null));if(rackPos)push('storage',dl99T(13),rackPos);
 const job=box?dl99FindJobByBox(box.id):null;
 const pick=job?.pickStation?stationPosition(job.pickStation):all('pick')[0];if(pick)push('pick',dl99T(14),{x:pick[0]+.5,y:pick[1]+.5,z:10});
 const pack=job?.packStation?stationPosition(job.packStation):all('pack')[0];if(pack)push('pack',dl99T(15),{x:pack[0]+.5,y:pack[1]+.5,z:10});
 const out=all('outbound')[0];if(out)push('outbound',dl99T(16),{x:out[0]+.5,y:out[1]+.5,z:10});
 return nodes.filter((n,i,a)=>i===a.findIndex(o=>o.key===n.key&&Math.abs(o.x-n.x)<.01&&Math.abs(o.y-n.y)<.01));
}
function dl99TargetWorld(){
 if(!dl99Target)return null;const id=Number(String(dl99Target).split(':')[1]);const box=dl99FindBox(id);if(!box)return null;const w=dl99BoxWorld(box);return w?{...w,label:dl99BoxLabel(box),box}:null;
}
function dl99SelectedHalo(p){ctx.save();const s=Math.max(.75,camera.scale),r=12*s;ctx.strokeStyle='#ffd98e';ctx.lineWidth=Math.max(1.3,1.8*s);ctx.setLineDash([4*s,3*s]);ctx.beginPath();ctx.ellipse(p[0],p[1],r,8*s,0,0,Math.PI*2);ctx.stroke();ctx.restore();}
function dl99DrawJourney(){
 const target=dl99TargetWorld();if(!target)return;const box=target.box,nodes=dl99JourneyNodes(box),current=dl99StageKey(box),order=['truck','scale','storage','pick','pack','outbound','shipped'];
 if(nodes.length){ctx.save();ctx.setLineDash([6*Math.max(.7,camera.scale),4*Math.max(.7,camera.scale)]);for(let i=0;i<nodes.length-1;i++){const a=proj(nodes[i].x,nodes[i].y,nodes[i].z||8),b=proj(nodes[i+1].x,nodes[i+1].y,nodes[i+1].z||8);seg(a,b,'#8ad2e7',1.3);}ctx.restore();for(const node of nodes){const p=proj(node.x,node.y,node.z||8),done=order.indexOf(node.key)<order.indexOf(current),active=node.key===current,color=active?'#ffd877':done?'#8cf0ae':'#65859a';circ(p[0],p[1],active?4.2:3.3,color,'#eaf8ff');if(camera.scale>=.85||active)textLabel(node.label,p[0],p[1]-12*camera.scale,8.5,active?'#fff2c9':'#d4ecf1',true);}}
 const p=proj(target.x,target.y,target.z||15),pulse=(window.DocklineGraphics?.effectsOn?.()?0.5+0.5*Math.sin(performance.now()/240+box.id):1),w=7.2*camera.scale,h=6.1*camera.scale;ctx.fillStyle=boxColor(box.qty||4,box.unknown);ctx.fillRect(p[0]-w,p[1]-h,2*w,2*h);ctx.strokeStyle='#fff7dd';ctx.lineWidth=Math.max(1.1,1.1*camera.scale);ctx.strokeRect(p[0]-w,p[1]-h,2*w,2*h);ctx.fillStyle='#fff9ef';ctx.fillRect(p[0]-w,p[1]-h,2*w,.9*camera.scale);dl99SelectedHalo([p[0],p[1]+7*camera.scale]);textLabel(`#${box.id} · ${dl99StageLabel(box)}`,p[0],p[1]-15*camera.scale,9.2,'#fff0bc',true);if(window.DocklineGraphics?.effectsOn?.()){ctx.strokeStyle='#ffd58066';ctx.lineWidth=Math.max(1.1,camera.scale*.9);ctx.beginPath();ctx.arc(p[0],p[1],Math.max(8,16*camera.scale*pulse),0,Math.PI*2);ctx.stroke();}
}
function dl99Refresh(force=false){
 const select=$('dl99Target');if(!select)return;const now=performance.now();if(!force&&now-dl99Updated<1300)return;dl99Updated=now;
 if(dl99SiteId!==activeSiteId){dl99Target='';dl99Following=false;dl99SiteId=activeSiteId;}
 const boxes=dl99ActiveBoxes();const signature=boxes.map(b=>`${b.id}:${b.status}:${b.sku}:${b.qty}`).join('|')+window.DocklineI18n?.getLanguage?.();
 if(select.dataset.signature!==signature){select.replaceChildren(new Option(dl99T(1),''),...boxes.map(b=>new Option(dl99BoxLabel(b),`box:${b.id}`)));select.dataset.signature=signature;}
 if(dl99Auto&&(!dl99Target||!boxes.some(b=>`box:${b.id}`===dl99Target))&&boxes.length)dl99Target=`box:${boxes[0].id}`;
 if(dl99Target&&!boxes.some(b=>`box:${b.id}`===dl99Target)){dl99Target='';dl99Following=false;}
 select.value=dl99Target||'';$('dl99Title').textContent=dl99T(0);$('dl99Focus').textContent=dl99T(2);$('dl99Follow').textContent=dl99Following?dl99T(4):dl99T(3);$('dl99Follow').setAttribute('aria-pressed',String(dl99Following));$('dl99Next').textContent=dl99T(5);$('dl99Auto').textContent=dl99T(6);$('dl99Auto').setAttribute('aria-pressed',String(dl99Auto));
 const target=dl99TargetWorld();$('dl99Hint').textContent=target?`${dl99Following?dl99T(9):dl99T(10)} · ${target.label}`:dl99T(7);
}
function dl99Focus(activateFollow=false){const target=dl99TargetWorld();if(!target){toast(dl99T(8),true);dl99Following=false;dl99Refresh(true);return false;}dl98Following=false;window.DocklineGraphics?.manualCamera?.();camera.scale=Math.max(camera.scale,camera.mode==='iso'?1.58:1.28);center(target.x,target.y);dl99Following=!!activateFollow;dl99Refresh(true);return true;}
function dl99CameraTick(){if(dl99Following){const target=dl99TargetWorld();if(!target){dl99Following=false;dl99Refresh(true);}else{const p=proj(target.x,target.y);camera.ox+=(camera.W/2-p[0])*.2;camera.oy+=(camera.H/2-p[1])*.2;}}dl99Refresh();}
function dl99StopFollowing(){if(dl99Following){dl99Following=false;dl99Refresh(true);}}
function dl99Bind(){const select=$('dl99Target');if(!select)return;select.addEventListener('change',e=>{dl99Target=e.target.value;dl99Auto=false;dl99Following=false;if(dl99Target)dl99Focus(false);else dl99Refresh(true);});$('dl99Focus').addEventListener('click',()=>dl99Focus(false));$('dl99Follow').addEventListener('click',()=>{if(dl99Following){dl99Following=false;dl99Refresh(true);}else dl99Focus(true);});$('dl99Next').addEventListener('click',()=>{dl99Auto=false;const next=dl99NextTarget();if(next){dl99Target=next;dl99Focus(false);}else dl99Refresh(true);});$('dl99Auto').addEventListener('click',()=>{dl99Auto=!dl99Auto;if(dl99Auto){const boxes=dl99ActiveBoxes();if(boxes[0])dl99Target=`box:${boxes[0].id}`;}dl99Refresh(true);});dl99Refresh(true);} 
function dl99ConveyorOrientation(x,y){const left=['conveyor','inbound','outbound','sort','pick','pack','forkdrop'].includes(tile(x-1,y)),right=['conveyor','inbound','outbound','sort','pick','pack','forkdrop'].includes(tile(x+1,y)),up=['conveyor','inbound','outbound','sort','pick','pack','forkdrop'].includes(tile(x,y-1)),down=['conveyor','inbound','outbound','sort','pick','pack','forkdrop'].includes(tile(x,y+1));return (left||right)&&!(up||down)?'h':(up||down)&&!(left||right)?'v':(Math.abs((left?1:0)-(right?1:0))>=Math.abs((up?1:0)-(down?1:0))?'h':'v');}
function dl99DrawMachineAnimations(){
 if(!colorfulWarehouse())return;const t=performance.now()/1000;
 for(const [x,y] of all('conveyor')){const p=proj(x+.5,y+.5,7),s=camera.scale,dir=dl99ConveyorOrientation(x,y),active=state.jobs.some(j=>((j.conveyorActive&&j.conveyorRoute)||(j.beltActive&&j.beltRoute))?.some?.(tile=>tile[0]===x&&tile[1]===y));ctx.save();ctx.translate(p[0],p[1]);if(dir==='h'){for(let i=-2;i<=2;i++){const phase=((t*38+i*10)%24)-12;ctx.fillStyle=active?'#dff8ff':'#95b2be';ctx.fillRect(phase*s,-3.5*s,4*s,7*s);}}else{for(let i=-2;i<=2;i++){const phase=((t*38+i*10)%24)-12;ctx.fillStyle=active?'#dff8ff':'#95b2be';ctx.fillRect(-3.5*s,phase*s,7*s,4*s);}}ctx.restore();}
 for(const [x,y] of all('sort')){const p=proj(x+.5,y+.5,14),s=camera.scale,active=state.boxes.some(b=>['atScale','sorted','overweight','assigned','moving'].includes(b.status));ctx.fillStyle='#162f3b';ctx.fillRect(p[0]-14*s,p[1]-7*s,28*s,10*s);ctx.fillStyle='#e6f8ff';ctx.fillRect(p[0]-10*s,p[1]-11*s,20*s,4*s);if(active){const sweep=((t*42)%22)-11;ctx.fillStyle='#8df2ff';ctx.fillRect(p[0]-11*s+sweep*s,p[1]-12*s,5*s,14*s);ctx.strokeStyle='#f5dc86';ctx.lineWidth=Math.max(1,camera.scale);ctx.beginPath();ctx.moveTo(p[0]+12*s,p[1]-9*s);ctx.lineTo(p[0]+18*s,p[1]-15*s);ctx.lineTo(p[0]+18*s,p[1]-3*s);ctx.stroke();}}
 for(const [x,y] of all('pick')){const p=proj(x+.5,y+.5,14),s=camera.scale,active=state.jobs.some(j=>j.pickStation===K(x,y)||j.activeStation===K(x,y)||(['atPick','crossPicked'].includes((dl99FindBox(j.boxId)||{}).status)));ctx.fillStyle='#113342';ctx.fillRect(p[0]-12*s,p[1]-8*s,24*s,8*s);ctx.fillStyle='#c4f6ff';ctx.fillRect(p[0]-8*s,p[1]-12*s,16*s,4*s);if(active){const flash=.5+.5*Math.sin(t*10+x+y);ctx.fillStyle=`rgba(210,255,240,${0.25+flash*0.4})`;ctx.fillRect(p[0]-4*s,p[1]-22*s,8*s,16*s);ctx.strokeStyle='#ffe89e';ctx.beginPath();ctx.moveTo(p[0]-10*s,p[1]-2*s);ctx.lineTo(p[0]+10*s,p[1]-2*s);ctx.stroke();}}
 for(const [x,y] of all('pack')){const p=proj(x+.5,y+.5,15),s=camera.scale,active=state.jobs.some(j=>j.packStation===K(x,y)||j.activeStation===K(x,y)||(['atPack','packing'].includes((dl99FindBox(j.boxId)||{}).status)));ctx.fillStyle='#31404b';ctx.fillRect(p[0]-15*s,p[1]-9*s,30*s,12*s);ctx.fillStyle='#ffffff';ctx.fillRect(p[0]-12*s,p[1]-14*s,24*s,6*s);ctx.fillStyle='#7bd6ff';ctx.fillRect(p[0]-3*s,p[1]-17*s,6*s,3*s);if(active){const arm=((Math.sin(t*8+x)*.5)+.5)*12*s;ctx.fillStyle='#e8c879';ctx.fillRect(p[0]-14*s+arm,p[1]-18*s,5*s,11*s);ctx.strokeStyle='#ffedaa';ctx.lineWidth=Math.max(1,camera.scale);ctx.beginPath();ctx.moveTo(p[0]-10*s,p[1]-13*s);ctx.lineTo(p[0]+10*s,p[1]-13*s);ctx.stroke();}}
}
function dl98DetailedHuman(a,p,sc){
 if(window.DocklineLiving217?.drawHumanGround?.({a,p,sc,ctx,seg,circ,label:dl98AgentLabel}))return;
 const s=sc*.83,fx=window.DocklineGraphics?.effectsOn?.()&&state.running&&dl313AllowMotion();
 const move=fx&&(a.phase==='toStart'||a.phase==='toEnd'||(a.route?.length>0));
 const stride=move?Math.sin(performance.now()/150+a.id)*3.7*s:0;
 const uniform=a.kind==='picker'?'#58cfad':a.kind==='packer'?'#edae62':'#69c8e8';
 const leg='#263f57',skin='#edc49a';
 ctx.save();ctx.fillStyle='#071c254c';ctx.beginPath();ctx.ellipse(p[0],p[1]+5*s,7*s,3*s,0,0,Math.PI*2);ctx.fill();
 // boots, trousers and two articulated walking legs
 seg([p[0]-2.2*s,p[1]-5*s],[p[0]-5.3*s+stride,p[1]+4*s],leg,3*s);seg([p[0]+2.2*s,p[1]-5*s],[p[0]+5.3*s-stride,p[1]+4*s],leg,3*s);
 seg([p[0]-5.3*s+stride,p[1]+4*s],[p[0]-8*s+stride,p[1]+5*s],'#192b34',2.2*s);seg([p[0]+5.3*s-stride,p[1]+4*s],[p[0]+8*s-stride,p[1]+5*s],'#192b34',2.2*s);
 const torso=[ [p[0]-5.5*s,p[1]-17*s],[p[0]+5.5*s,p[1]-17*s],[p[0]+5*s,p[1]-5*s],[p[0]-5*s,p[1]-5*s]];
 ctx.beginPath();torso.forEach((v,i)=>i?ctx.lineTo(...v):ctx.moveTo(...v));ctx.closePath();ctx.fillStyle=uniform;ctx.fill();ctx.strokeStyle='#f2f7db';ctx.lineWidth=.8*s;ctx.stroke();
 // Hi-vis vest with reflective strips and pocket
 seg([p[0]-4.5*s,p[1]-12*s],[p[0]+4.5*s,p[1]-12*s],'#ecf2bd',1.1*s);seg([p[0]-2.3*s,p[1]-16*s],[p[0]+1.8*s,p[1]-6*s],'#e6f2b1',.7*s);
 const arm=move?Math.sin(performance.now()/150+a.id)*3*s:0;
 seg([p[0]-5*s,p[1]-15*s],[p[0]-7*s-arm,p[1]-7*s],uniform,3*s);
 seg([p[0]+5*s,p[1]-15*s],[p[0]+7*s+arm,p[1]-7*s],uniform,3*s);
 circ(p[0]-7*s-arm,p[1]-7*s,1.8,skin);circ(p[0]+7*s+arm,p[1]-7*s,1.8,skin);
 circ(p[0],p[1]-22*s,4.6,skin,'#ac7e58');
 // safety hard hat and brim
 ctx.fillStyle=a.kind==='packer'?'#ffffff':'#ffe579';ctx.beginPath();ctx.arc(p[0],p[1]-23*s,5*s,Math.PI,Math.PI*2);ctx.closePath();ctx.fill();
 seg([p[0]-6*s,p[1]-23*s],[p[0]+6*s,p[1]-23*s],'#fef7cd',1.9*s);
 circ(p[0]+2.5*s,p[1]-21*s,.6,'#162e3b');
 ctx.restore();
 dl98AgentLabel(a,p,'#e9f9db');
}
function dl98DetailedForklift(a,p,sc){
 const s=sc*1.23,pose=handlingPose(a),fx=state.running&&window.DocklineGraphics?.effectsOn?.();
 const lift=(a.carrying?6+16*pose.lift:(a.work&&a.phase==='service'?3*(1-pose.elapsed):0))*s;
 const py=p[1],px=p[0],forkY=py-1*s-lift;
 ctx.save();ctx.fillStyle='#061a2573';ctx.beginPath();ctx.ellipse(px,py+6*s,23*s,6*s,0,0,Math.PI*2);ctx.fill();
 // angled dimensional chassis with highlighted bonnet
 ctx.beginPath();ctx.moveTo(px-20*s,py-14*s);ctx.lineTo(px+10*s,py-14*s);ctx.lineTo(px+16*s,py-6*s);ctx.lineTo(px+9*s,py+1*s);ctx.lineTo(px-17*s,py+1*s);ctx.closePath();ctx.fillStyle='#edae36';ctx.fill();ctx.strokeStyle='#9a651f';ctx.lineWidth=1.4*s;ctx.stroke();
 ctx.fillStyle='#ffce65';ctx.fillRect(px-18*s,py-13*s,14*s,3*s);
 // cabin with windshield and protective cage
 ctx.fillStyle='#203b4d';ctx.fillRect(px-3*s,py-24*s,14*s,15*s);
 ctx.fillStyle='#a1dcef';ctx.fillRect(px+1*s,py-20*s,7*s,7*s);
 seg([px-7*s,py-25*s],[px-7*s,py-4*s],'#364f54',2*s);
 seg([px+10*s,py-26*s],[px+10*s,py-5*s],'#344c50',2*s);
 seg([px-8*s,py-27*s],[px+11*s,py-27*s],'#405c62',3*s);
 // mast, fork carriage, narrow moving fork beams
 seg([px+16*s,py-32*s],[px+16*s,py+1*s],'#374e5b',3*s);
 seg([px+21*s,py-33*s],[px+21*s,py+1*s],'#526b78',2.6*s);
 seg([px+13*s,forkY],[px+30*s,forkY],'#eddb9a',3*s);
 seg([px+13*s,forkY+2*s],[px+31*s,forkY+2*s],'#90754a',1*s);
 const move=fx&&['toStart','toEnd'].includes(a.phase),spin=move?performance.now()/140:0;
 for(const wx of [-13,9]){circ(px+wx*s,py+2*s,5,'#192a36','#9fadb0');circ(px+wx*s,py+2*s,2.1,'#e8edf0');if(move){seg([px+wx*s-2*s*Math.cos(spin),py+2*s-2*s*Math.sin(spin)],[px+wx*s+2*s*Math.cos(spin),py+2*s+2*s*Math.sin(spin)],'#4b616a',.85*s);}}
 if(a.carrying){const j=state.jobs.find(j=>j.id===a.work);const carton=j?.boxId&&state.boxes.find(b=>b.id===j.boxId);const color=carton?boxColor(carton.qty,carton.unknown):'#dbb979';const n=j?.kind==='dockUnload'?Math.min(3,Math.max(1,Math.ceil((j.dropReserved||1)/3))):1;for(let i=0;i<n;i++)drawHandlingCarton(px+(15+i*3)*s,forkY-(8+i*7)*s,10*s,8*s,color);}
 if(fx&&a.work&&a.phase==='service'){circ(px+16*s,py-10*s,2,'#b9ffab');}
 ctx.restore();dl98AgentLabel(a,p,'#ffe3a5');
}
function textLabel(str,x,y,sz=10,color='#e8f7f5',bg=true){
 if(camera.mode==='iso'&&camera.scale<1.12&&window.DocklineCampus?.enabled()&&/^(IN|OUT|SCALE|PICK(-\d+)?|PACK(-\d+)?|AISLE|SHIP|RECEIVE|DISPATCH|WEIGH|YARD (IN|OUT)|[A-Z]\d+|TRAILER [AB]|YARD TRUCK|⚡)$/.test(str))return;
 ctx.font=`850 ${Math.max(7,sz*camera.scale)}px system-ui`;ctx.textAlign='center';ctx.textBaseline='middle';if(bg){let w=ctx.measureText(str).width+10*camera.scale;ctx.fillStyle='#0d202bdc';ctx.fillRect(x-w/2,y-7*camera.scale,w,14*camera.scale);}ctx.fillStyle=color;ctx.fillText(str,x,y);}
function ground(x,y,z=0,fill='#253e4b',outline='#3a5264'){poly([proj(x,y,z),proj(x+1,y,z),proj(x+1,y+1,z),proj(x,y+1,z)],fill,outline);}
function isoBlock(x,y,height,topCol,frontCol,sideCol){const a=proj(x+.1,y+.1,height),b=proj(x+.9,y+.1,height),c=proj(x+.9,y+.9,height),d=proj(x+.1,y+.9,height),bb=proj(x+.9,y+.1,0),cc=proj(x+.9,y+.9,0),dd=proj(x+.1,y+.9,0);poly([d,c,cc,dd],frontCol,'#4f6677');poly([b,c,cc,bb],sideCol,'#526879');poly([a,b,c,d],topCol,'#90afc5');}
function colorfulWarehouse(){return window.DocklineVisuals?.enabled?.()!==false;}

const DL200_ROOF_KEY='dockline-cutaway-roof-mode';
let dl200RoofMode='auto';
const DL200_ROOF_WORDS={
 en:{auto:'Roof: auto',open:'Roof: open',closed:'Roof: closed',title:'Cycle cutaway roof mode'},
 de:{auto:'Dach: auto',open:'Dach: offen',closed:'Dach: geschlossen',title:'Dachansicht wechseln'},
 pl:{auto:'Dach: auto',open:'Dach: otwarty',closed:'Dach: zamknięty',title:'Zmień tryb dachu'},
 az:{auto:'Dam: auto',open:'Dam: açıq',closed:'Dam: qapalı',title:'Dam görünüşünü dəyiş'},
 ru:{auto:'Крыша: авто',open:'Крыша: открыта',closed:'Крыша: закрыта',title:'Сменить режим крыши'}
};
try{const savedRoof=localStorage.getItem(DL200_ROOF_KEY);if(['auto','open','closed'].includes(savedRoof))dl200RoofMode=savedRoof;}catch{}
function dl200RoofWords(){return DL200_ROOF_WORDS[window.DocklineI18n?.getLanguage?.()]||DL200_ROOF_WORDS.en;}
function dl200RoofOpenFactor(){if(!colorfulWarehouse()||camera.mode!=='iso')return 1;if(dl200RoofMode==='open')return 1;if(dl200RoofMode==='closed')return 0;return cap((camera.scale-.92)/.92,0,1);} 
function dl200RoofAlpha(){return .96-dl200RoofOpenFactor()*.58;}
function dl200RoofSync(){const b=$('dlRoofToggle');if(!b)return;const w=dl200RoofWords();b.textContent='🏗 '+(w[dl200RoofMode]||w.auto);b.title=w.title;b.setAttribute('aria-pressed',String(dl200RoofMode!=='closed'));}
function dl200RoofCycle(){dl200RoofMode=dl200RoofMode==='auto'?'open':dl200RoofMode==='open'?'closed':'auto';try{localStorage.setItem(DL200_ROOF_KEY,dl200RoofMode);}catch{}dl200RoofSync();render();}
function drawRoofPanelLines(x0,y0,x1,y1,z0,z1,count,color){for(let i=1;i<count;i++){const t=i/count;seg(proj(x0+(x1-x0)*t,y0+(y1-y0)*t,z0+(z1-z0)*t),proj(x0+(x1-x0)*t,y0+(y1-y0)*t+.001,z0+(z1-z0)*t),color,.55);} }
function drawDetailedWarehouseRoof(){
 if(window.DocklineCommandCenter?.isSimple?.() && dl200RoofMode==='auto')return;
 if(!colorfulWarehouse()||camera.mode!=='iso')return;
 const open=dl200RoofOpenFactor(),alpha=dl200RoofAlpha(),w=state.w,h=state.h;
 // A fully open cutaway must not obscure worker animations or inventory with translucent roof panels.
 if(open>=.98){seg(proj(.1,0,17.6),proj(w-.1,0,17.6),'#9eb3c0',1.1);return;}
 const ridgeX=w*.56,eaveZ=17.6,ridgeZ=22.4,topY=.18,bottomY=Math.max(2.3,h-(2.3+open*4.8)),gap=.22+open*.7;
 if(bottomY-topY<1.6)return;
 const leftFill=`rgba(134,149,163,${alpha})`,rightFill=`rgba(154,169,184,${alpha})`,edge=`rgba(52,73,92,${Math.min(1,alpha+.08)})`;
 poly([proj(.05,topY,eaveZ),proj(ridgeX-gap,topY,ridgeZ),proj(ridgeX-gap,bottomY,ridgeZ),proj(.2,bottomY,eaveZ)],leftFill,edge,.95);
 poly([proj(ridgeX+gap,topY,ridgeZ),proj(w-.05,topY,eaveZ),proj(w-.2,bottomY,eaveZ),proj(ridgeX+gap,bottomY,ridgeZ)],rightFill,edge,.95);
 seg(proj(ridgeX-gap*.6,topY,ridgeZ+.1),proj(ridgeX-gap*.1,bottomY,ridgeZ+.1),`rgba(234,243,247,${.65-alpha*.18})`,1);
 seg(proj(ridgeX+gap*.1,topY,ridgeZ+.1),proj(ridgeX+gap*.6,bottomY,ridgeZ+.1),`rgba(234,243,247,${.65-alpha*.18})`,1);
 for(let i=0;i<8;i++){
  const y=topY+.75+i*((bottomY-topY-1.4)/7);
  seg(proj(.2,y,eaveZ+.05),proj(ridgeX-gap*.95,y,ridgeZ-.25),`rgba(227,236,240,${.32+.1*(1-open)})`,.7);
  seg(proj(ridgeX+gap*.95,y,ridgeZ-.25),proj(w-.2,y,eaveZ+.05),`rgba(227,236,240,${.32+.1*(1-open)})`,.7);
 }
 // skylights
 for(const sx of [w*.28,w*.42,w*.7]){
  const left=sx-.55,right=sx+.55; const y0=topY+.85,y1=Math.max(y0+.8,bottomY-1.1);
  if(right<ridgeX-gap*1.2){poly([proj(left,y0,eaveZ+1.1),proj(right,y0,eaveZ+1.55),proj(right,y1,eaveZ+1.55),proj(left,y1,eaveZ+1.1)],`rgba(196,230,245,${.28+.16*(1-open)})`,`rgba(240,249,255,${.28})`,.55);}
  else if(left>ridgeX+gap*1.2){poly([proj(left,y0,eaveZ+1.55),proj(right,y0,eaveZ+1.1),proj(right,y1,eaveZ+1.1),proj(left,y1,eaveZ+1.55)],`rgba(196,230,245,${.28+.16*(1-open)})`,`rgba(240,249,255,${.28})`,.55);}
 }
 // front office wing roof and glazing emphasis
 const officeX0=Math.max(2,w-5.1),officeX1=w-.22,officeY0=Math.max(h-5.4,bottomY-.6),officeY1=h-.18,officeZ=11.3;
 if(officeY1-officeY0>1){
  const officeAlpha=Math.max(.16,alpha-.18*(1-open));
  poly([proj(officeX0,officeY0,officeZ),proj(officeX1,officeY0,officeZ+.9),proj(officeX1,officeY1,officeZ+.9),proj(officeX0,officeY1,officeZ)],`rgba(101,118,132,${officeAlpha})`,`rgba(51,71,88,${officeAlpha+.08})`,.8);
  for(let x=officeX0+.4;x<officeX1-.1;x+=.72){seg(proj(x,officeY0,officeZ+.25),proj(x,officeY1,officeZ+.25),`rgba(215,235,244,${.15+.12*(1-open)})`,.5);}
 }
 // show the cut line so the cutaway feels deliberate.
 if(open>.06){const cutColor=`rgba(255,244,190,${.35+.2*open})`;seg(proj(.24,bottomY,eaveZ+.18),proj(w-.24,bottomY,eaveZ+.18),cutColor,1.3);}
}

const DL201_FLOW_KEY='dockline-flow-overlay';
let dl201FlowOn=true,dl201FlowCache='';
const dl201StageMemory=new Map();
let dl201StationCache=[];
const DL201_FLOW_WORDS={
 en:{on:'Flow: on',off:'Flow: off',title:'Toggle live flow overlay',busy:'BUSY',blocked:'BLOCKED',idle:'IDLE',receiving:'RECEIVING',weighing:'WEIGHING',picking:'PICKING',packing:'PACKING',shipping:'SHIPPING',queue:'Q',avg:'avg',oldest:'oldest',hrs:'h'},
 de:{on:'Fluss: an',off:'Fluss: aus',title:'Live-Flussanzeige umschalten',busy:'AKTIV',blocked:'BLOCKIERT',idle:'LEER',receiving:'ANNAHME',weighing:'WIEGEN',picking:'KOMM.',packing:'PACKEN',shipping:'VERSAND',queue:'W',avg:'Ø',oldest:'ältest',hrs:'Std'},
 pl:{on:'Przepływ: wł.',off:'Przepływ: wył.',title:'Przełącz nakładkę przepływu',busy:'ZAJĘTE',blocked:'BLOKADA',idle:'BEZCZ.',receiving:'PRZYJĘCIE',weighing:'WAŻENIE',picking:'KOMPL.',packing:'PAKOWANIE',shipping:'WYSYŁKA',queue:'K',avg:'śr',oldest:'najst',hrs:'g'},
 az:{on:'Axın: açıq',off:'Axın: bağlı',title:'Canlı axın örtüyünü dəyiş',busy:'MƏŞĞUL',blocked:'BLOK',idle:'BOŞ',receiving:'QƏBUL',weighing:'ÇƏKİ',picking:'TOPLAMA',packing:'QABLAMA',shipping:'GÖND.',queue:'N',avg:'ort',oldest:'köhnə',hrs:'s'},
 ru:{on:'Поток: вкл',off:'Поток: выкл',title:'Переключить потоковую схему',busy:'ЗАНЯТО',blocked:'БЛОК',idle:'ПУСТО',receiving:'ПРИЁМ',weighing:'ВЕСЫ',picking:'ОТБОР',packing:'УПАК.',shipping:'ОТГРУЗ.',queue:'О',avg:'ср',oldest:'стар',hrs:'ч'}
};
try{const savedFlow=localStorage.getItem(DL201_FLOW_KEY);if(savedFlow==='0')dl201FlowOn=false;}catch{}
function dl201W(){return DL201_FLOW_WORDS[window.DocklineI18n?.getLanguage?.()]||DL201_FLOW_WORDS.en;}
function dl201FlowSync(){const b=$('dlFlowToggle');if(!b)return;const w=dl201W();b.textContent='📈 '+(dl201FlowOn?w.on:w.off);b.title=w.title;b.setAttribute('aria-pressed',String(dl201FlowOn));}
function dl201FlowToggle(){dl201FlowOn=!dl201FlowOn;try{localStorage.setItem(DL201_FLOW_KEY,dl201FlowOn?'1':'0');}catch{}dl201FlowSync();render();}
function dl201BoxStage(box){
 if(!box)return null;
 const s=box.status;
 if(['truck','dock','toScale'].includes(s))return 'receiving';
 if(['atScale','overweight','sorted'].includes(s))return 'weighing';
 if(['assigned','moving','cached','stored','reserved','retrieving','lowered','returning','returnCached','upperStored','upperReserved','verticalQueuedUp','verticalTransit'].includes(s))return 'storage';
 if(['atPick','crossPicked'].includes(s))return 'picking';
 if(['crossDock','atPack','packing'].includes(s))return 'packing';
 if(['atOutbound'].includes(s))return 'shipping';
 return null;
}
function dl201TrackBoxes(){
 const now=gameTimeAbsolute(),alive=new Set();
 for(const b of state.boxes){alive.add(b.id);const stage=dl201BoxStage(b);if(!stage){dl201StageMemory.delete(b.id);continue;}const seen=dl201StageMemory.get(b.id);if(!seen||seen.stage!==stage)dl201StageMemory.set(b.id,{stage,enteredAt:now});}
 for(const id of [...dl201StageMemory.keys()])if(!alive.has(id))dl201StageMemory.delete(id);
}
function dl201BoxWait(box,stage=null){const seen=dl201StageMemory.get(box.id);if(!seen)return 0;const useStage=stage||dl201BoxStage(box);if(!useStage||seen.stage!==useStage)return 0;return Math.max(0,(gameTimeAbsolute()-seen.enteredAt)/HOUR);}
function dl201WaitStats(boxes,stage){if(!boxes.length)return {avg:0,oldest:0};const waits=boxes.map(b=>dl201BoxWait(b,stage));return {avg:waits.reduce((a,b)=>a+b,0)/waits.length,oldest:Math.max(0,...waits)};}
function dl201StationState(queue,active,blocked){return blocked?'blocked':(queue>0||active)?'busy':'idle';}
function dl201StatusColor(stateKey){return stateKey==='blocked'?'#ff8b76':stateKey==='busy'?'#ffd76d':'#8fe2a6';}
function dl201HeatFill(level){return level>=.9?'rgba(255,92,82,0.26)':level>=.6?'rgba(255,178,77,0.24)':level>=.3?'rgba(255,224,105,0.2)':'rgba(113,214,157,0.17)';}
function dl201StationInfo(){
 dl201TrackBoxes();
 const list=[],w=dl201W();
 for(const [x,y] of all('inbound')){
  const key=K(x,y),boxes=state.boxes.filter(b=>b.inboundDock===key&&['dock','toScale'].includes(b.status)),truckQueued=state.deliveries.filter(d=>d.dock===key&&['truck','dock','scan','unloading'].includes(d.step)).length,active=state.jobs.filter(j=>j.kind==='dockUnload'&&state.deliveries.find(d=>d.id===j.deliveryId)?.dock===key).length,queue=dockOccupancy(key)+truckQueued,free=dockFree(key),blocked=(queue>18&&active===0)||free<8,wait=dl201WaitStats(boxes,'receiving');
  list.push({kind:'receiving',key,x,y,queue,active,state:dl201StationState(queue,active,blocked),wait,level:cap((queue/DOCK_CAP)*1.45,0,1),label:w.receiving,capacity:DOCK_CAP});
 }
 for(const [x,y] of all('sort')){
  const key=K(x,y),boxes=state.boxes.filter(b=>['atScale','overweight','sorted'].includes(b.status)&&b.scaleLocation&&K(...b.scaleLocation)===key),incoming=state.boxes.filter(b=>b.status==='toScale'&&b.scaleTarget===key),queue=scaleOccupancy(key)+scaleIncoming(key),active=state.jobs.filter(j=>j.kind==='receive'&&((j.conveyorActive&&j.conveyorRoute)||(j.beltActive&&j.beltRoute))&&state.boxes.find(b=>b.id===j.boxId)).length,free=scaleFree(key),blocked=free<=0||queue>=SCALE_CAP*.92,wait=dl201WaitStats(boxes.concat(incoming),'weighing');
  list.push({kind:'weighing',key,x,y,queue,active,state:dl201StationState(queue,active,blocked),wait,level:cap(queue/SCALE_CAP,0,1),label:w.weighing,capacity:SCALE_CAP});
 }
 for(const [x,y] of all('pick')){
  const key=K(x,y),jobs=state.jobs.filter(j=>(j.kind==='retrieve'||j.kind==='return')&&j.pickStation===key),boxes=jobs.map(j=>dl99FindBox(j.boxId)).filter(Boolean).filter(b=>['reserved','retrieving','lowered','atPick','crossPicked'].includes(b.status)),active=jobs.filter(j=>j.agentId!==null||j.activeStation===key).length,staff=stationWorkers('pick',key).length+state.agents.filter(a=>a.kind==='pickArm'&&a.stationKey===key).length,queue=jobs.length,blocked=queue>0&&staff===0,wait=dl201WaitStats(boxes,'picking');
  list.push({kind:'picking',key,x,y,queue,active,state:dl201StationState(queue,active,blocked),wait,level:cap(queue/6,0,1),label:w.picking,capacity:Math.max(1,staff)});
 }
 for(const [x,y] of all('pack')){
  const key=K(x,y),jobs=state.jobs.filter(j=>(j.kind==='retrieve'||j.kind==='return'||j.kind==='crossPackage')&&j.packStation===key),boxes=jobs.map(j=>dl99FindBox(j.boxId)).filter(Boolean).filter(b=>['crossDock','atPack','packing'].includes(b.status)),active=jobs.filter(j=>j.agentId!==null||j.activeStation===key).length,staff=stationWorkers('pack',key).length+state.agents.filter(a=>a.kind==='packbot'&&a.stationKey===key).length,queue=jobs.length,blocked=queue>0&&staff===0,wait=dl201WaitStats(boxes,'packing');
  list.push({kind:'packing',key,x,y,queue,active,state:dl201StationState(queue,active,blocked),wait,level:cap(queue/6,0,1),label:w.packing,capacity:Math.max(1,staff)});
 }
 for(const [x,y] of all('outbound')){
  const key=K(x,y),boxes=state.boxes.filter(b=>b.status==='atOutbound'),jobs=state.jobs.filter(j=>j.kind==='dockLoad'&&vehicleFor('outbound',j.orderId)?.dock===key),queue=boxes.length+jobs.length,active=jobs.filter(j=>j.agentId!==null).length,truck=state.vehicles.find(v=>v.kind==='outbound'&&v.dock===key&&v.phase!=='gone'),blocked=queue>0&&!truck,wait=dl201WaitStats(boxes,'shipping');
  list.push({kind:'shipping',key,x,y,queue,active,state:dl201StationState(queue,active,blocked),wait,level:cap(queue/18,0,1),label:w.shipping,capacity:18});
 }
 dl201StationCache=list;return list;
}
function dl201DrawHeatZone(x,y,stateKey,level,kind){
 const fill=dl201HeatFill(level),edge=stateKey==='blocked'?'rgba(255,160,147,.75)':stateKey==='busy'?'rgba(255,220,129,.68)':'rgba(163,243,181,.62)';
 const tiles=[[x,y]];
 if(kind==='receiving'){const side=wallSide(x,y),[nx,ny]=outwardNormal(side);tiles.push([x-nx,y-ny]);}
 else if(kind==='shipping'){const side=wallSide(x,y),[nx,ny]=outwardNormal(side);tiles.push([x-nx,y-ny]);}
 else {for(const [nx,ny] of [[1,0],[-1,0],[0,1],[0,-1]])if(inside(x+nx,y+ny)&&['floor','road','conveyor','pick','pack','sort'].includes(tile(x+nx,y+ny)))tiles.push([x+nx,y+ny]);}
 const unique=[];for(const t of tiles){if(!t||!inside(t[0],t[1]))continue;const k=K(...t);if(unique.some(u=>K(...u)===k))continue;unique.push(t);} 
 for(const [tx,ty] of unique)poly([proj(tx+.02,ty+.02,.22),proj(tx+.98,ty+.02,.22),proj(tx+.98,ty+.98,.22),proj(tx+.02,ty+.98,.22)],fill,edge,.55);
}
function dl201DrawStationOverlay(){
 if(window.DocklineCommandCenter?.isSimple?.())return;
 if(!dl201FlowOn||camera.mode!=='iso')return;
 const words=dl201W(),items=dl201StationInfo();
 for(const item of items){
  dl201DrawHeatZone(item.x,item.y,item.state,item.level,item.kind);
  const p=proj(item.x+.5,item.y+.5,item.kind==='receiving'||item.kind==='shipping'?17:18),baseY=p[1]-20*camera.scale;
  const statusColor=dl201StatusColor(item.state),queueStr=`${words.queue}${item.queue}`;
  textLabel(`${item.label} · ${words[item.state]}`,p[0],baseY,8.8,statusColor,true);
  textLabel(`${queueStr} · ${words.avg} ${item.wait.avg.toFixed(1)}${words.hrs} · ${words.oldest} ${item.wait.oldest.toFixed(1)}${words.hrs}`,p[0],baseY+12*camera.scale,7.2,'#eef9ff',true);
  // queue indicator bars
  const bars=Math.min(5,Math.max(0,Math.ceil(item.queue/(item.kind==='weighing'?20:Math.max(1,item.capacity||4))))),s=Math.max(.7,camera.scale);
  for(let i=0;i<bars;i++){const by=p[1]-7*s-i*6*s;ctx.fillStyle=statusColor;ctx.fillRect(p[0]+18*s,by,8*s,4*s);ctx.strokeStyle='#f8fbff';ctx.lineWidth=Math.max(.4,.5*s);ctx.strokeRect(p[0]+18*s,by,8*s,4*s);} 
  if(item.wait.oldest>1.5||item.state==='blocked'){const badge=proj(item.x+.5,item.y+.5,8);circ(badge[0]-18*s,badge[1]-2*s,4.6*s,item.state==='blocked'?'#ff8e7a':'#ffd874','#fff6d8');textLabel(item.state==='blocked'?'!':String(Math.max(1,Math.round(item.wait.oldest))),badge[0]-18*s,badge[1]-2*s,7,'#17303a',false);} 
 }
}
function drawYardDecals(){
 const w=state.w,h=state.h,fx=window.DocklineGraphics?.effectsOn?.();
 // Decorative yard skin: roads, parking stripes, dock aprons and landscaping.
 for(const [x,y,ww,hh] of [[-5,0,5,h],[w,0,5,h],[0,-5,w,5],[0,h,w,5]]){
  poly([proj(x,y),proj(x+ww,y),proj(x+ww,y+hh),proj(x,y+hh)],'#445967','#273a48',1.2);
  const count=Math.ceil((ww>hh?ww:hh)/2.2);
  for(let i=0;i<count;i++){
   const sx=ww>hh?x+i*2.1+.6:x+.65,sy=ww>hh?y+.55:y+i*2.1+.6;
   if((sx>-1&&sx<w+1)&&(sy>-1&&sy<h+1))continue;
   seg(proj(sx,sy,.05),proj(sx+(ww>hh?.95:0),sy+(ww>hh?0:.95),.05),'#d4c186',1.6);
  }
 }
 // Wide front aprons near the truck doors.
 for(const [dx,dy] of [...all('inbound'),...all('outbound')]){
  const side=wallSide(dx,dy),[nx,ny]=outwardNormal(side);
  for(let s=1;s<=3;s++){
   const x=dx+nx*s,y=dy+ny*s;
   poly([proj(x,y,0),proj(x+1,y,0),proj(x+1,y+1,0),proj(x,y+1,0)],s===1?'#516674':'#425766','#2a3b48',.8);
  }
  // loading-bay bumpers and zebra striping
  for(let i=0;i<4;i++){
   const u=-.32+i*.22;
   const a=proj(dx+.5+u-ny*.9+nx*1.4,dy+.5+u+nx*.9+ny*1.4,.1);
   const b=proj(dx+.5+u-ny*1.25+nx*2.25,dy+.5+u+nx*1.25+ny*2.25,.1);
   seg(a,b,'#efe3a5',2);
  }
  const label=proj(dx+.5+nx*2.5,dy+.5+ny*2.5,1.1);
  textLabel((tile(dx,dy)==='inbound'?'YARD IN':'YARD OUT'),label[0],label[1],7,'#f0f7d6',true);
  const arrowA=proj(dx+.5+nx*3.2-ny*.2,dy+.5+ny*3.2+nx*.2,.1),arrowB=proj(dx+.5+nx*3.95,dy+.5+ny*3.95,.1),arrowC=proj(dx+.5+nx*3.2+ny*.2,dy+.5+ny*3.2-nx*.2,.1);
  poly([arrowA,arrowB,arrowC],'#f8efc4','#f8efc4',.5);
 }
 // Small stacked pallets and shrubs outside the warehouse make the scene feel lived-in.
 for(let i=2;i<Math.min(w,18);i+=4){
   const x=i,y=-3.8;
   isoBlock(x,y,5,'#e6b64d','#c08c37','#8b602e');
   isoBlock(x+.22,y+.22,10,'#f2c45a','#d39b3e','#9a6931');
   const a=proj(x+.3,y+.35,13);circ(a[0],a[1],2.1,'#ffe89a');
 }
 for(let i=3;i<Math.min(h,18);i+=5){
   const p=proj(-.65,i,.2),q=proj(w+.65,i,.2);circ(p[0],p[1],2.5,'#f6be50');circ(q[0],q[1],2.5,'#7fb87f');
   if(fx){circ(p[0],p[1]-3,3.4,'#00000022');circ(q[0],q[1]-3,3.4,'#00000022');}
 }
}
function drawStaticYardTruck(tx,ty,side='north',cab=true,label='',colors=null){
 const [nx,ny]=outwardNormal(side), at=(u,q,z=0)=>proj(tx+u*nx-q*ny,ty+u*ny+q*nx,z);
 const face=(a,b,c,d,col,edge)=>poly([a,b,c,d],col,edge||'#445a69',.7);
 const box=(u0,u1,width,height,top,side1,side2)=>{const w=width/2;face(at(u0,-w,0),at(u1,-w,0),at(u1,-w,height),at(u0,-w,height),side1);face(at(u1,-w,0),at(u1,w,0),at(u1,w,height),at(u1,-w,height),side2);face(at(u0,-w,height),at(u1,-w,height),at(u1,w,height),at(u0,w,height),top);face(at(u0,w,0),at(u1,w,0),at(u1,w,height),at(u0,w,height),side1);};
 colors=colors||{top:'#6bb4f1',side1:'#3678be',side2:'#255d95',cabTop:'#d7bf65',cab1:'#9d8241',cab2:'#7d6835'};
 poly([at(-1.34,-.52,.05),at(1.56,-.52,.05),at(1.56,.52,.05),at(-1.34,.52,.05)],'#0e223055',null);
 box(-1.3,.7,.92,25,colors.top,colors.side1,colors.side2);
 face(at(-1.28,-.45,25),at(.7,-.45,25),at(.7,.45,25),at(-1.28,.45,25),'#97cff8','#d6ecf9');
 for(let i=0;i<8;i++){const u=-1.19+i*.23;face(at(u,.47,5),at(u+.17,.47,5),at(u+.17,.47,18),at(u,.47,18),i%2?'#f1d166':'#79c8b4','#2a6f96');}
 if(cab){box(.7,1.42,.82,20,colors.cabTop,colors.cab1,colors.cab2);face(at(.84,-.42,12),at(1.23,-.42,12),at(1.23,-.42,19),at(.84,-.42,19),'#9dd5ea','#ebf8ff');face(at(1.2,-.35,11),at(1.42,-.35,11),at(1.42,.35,11),at(1.2,.35,11),'#d6e2e6','#748692');}
 for(const u of cab?[-.9,.25,1.14]:[-.9,.18])for(const q of [-.48,.48]){const wp=at(u,q,1.4);circ(wp[0],wp[1],5.2,'#1d2c36','#8498a4');circ(wp[0],wp[1],2,'#d8e1df');}
 if(label){const p=at(.1,0,37);textLabel(label,p[0],p[1],8,'#f5fae7',true);} }
function drawYardWorker(x,y,uniform='#ffd26a'){
 const p=proj(x,y,0),sc=camera.scale,step=window.DocklineGraphics?.effectsOn?.()?Math.sin(performance.now()/220+x*17+y*13)*2.2*sc:0;
 ctx.fillStyle='#00000022';ctx.beginPath();ctx.ellipse(p[0],p[1]+5*sc,5*sc,2.6*sc,0,0,Math.PI*2);ctx.fill();
 circ(p[0],p[1]-12*sc,4.2,'#efcca2');seg([p[0],p[1]-8*sc],[p[0],p[1]+1*sc],uniform,4.2);seg([p[0]-1.5*sc,p[1]+1*sc],[p[0]-4*sc+step,p[1]+8*sc],'#8fb6c3',2);seg([p[0]+1.5*sc,p[1]+1*sc],[p[0]+4*sc-step,p[1]+8*sc],'#8fb6c3',2);seg([p[0]-1.5*sc,p[1]-6*sc],[p[0]-5.5*sc-step*.4,p[1]-1*sc],'#8fb6c3',1.8);seg([p[0]+1.5*sc,p[1]-6*sc],[p[0]+5.5*sc+step*.4,p[1]-1*sc],'#8fb6c3',1.8);
 circ(p[0]+6*sc,p[1]-12*sc,1.7,'#ffef99');
}
function drawDockLights(){
 for(const [dx,dy] of [...all('inbound'),...all('outbound')]){
  const side=wallSide(dx,dy),[nx,ny]=outwardNormal(side),bx=dx+.5+nx*1.05,by=dy+.5+ny*1.05,pole=proj(bx,by,0),lamp=proj(bx,by,18);
  const truck=state.vehicles.find(v=>v.dock===K(dx,dy)&&['arriving','parked','departing'].includes(v.phase));
  const active=truck&&state.jobs.some(j=>(truck.kind==='inbound'&&j.kind==='dockUnload'&&j.deliveryId===truck.deliveryId)||(truck.kind==='outbound'&&j.kind==='dockLoad'&&j.orderId===truck.orderId));
  const blink=window.DocklineGraphics?.effectsOn?.()?Math.sin(performance.now()/140+dx*5+dy*7):0;
  const lampCol=active?(blink>0?'#ffd35d':'#ff8a57'):(truck?'#ffe79c':'#b1c5cf');
  seg([pole[0],pole[1]],[lamp[0],lamp[1]],'#5d7482',2.3);circ(lamp[0],lamp[1],2.5,lampCol,'#d5e3ea');
  if(truck){circ(lamp[0],lamp[1],7,active?(blink>0?'#ffd35d33':'#ff8a5735'):'#fff0a12e');circ(lamp[0],lamp[1],12,active?(blink>0?'#ffd35d18':'#ff8a5718'):'#fff0a114');}
 }
}
function dockTaskInfo(v){
 if(!v)return {active:false,job:null,count:0,mode:null,progress:0};
 const jobs=state.jobs.filter(j=>(v.kind==='inbound'&&j.kind==='dockUnload'&&j.deliveryId===v.deliveryId)||(v.kind==='outbound'&&j.kind==='dockLoad'&&j.orderId===v.orderId));
 const active=jobs.length>0;
 const mode=v.kind==='inbound'?'UNLOADING':'LOADING';
 const total=v.kind==='inbound'?(state.deliveries.find(d=>d.id===v.deliveryId)?.boxIds?.length||25):(state.orders.find(o=>o.id===v.orderId)?.qty||25);
 const current=v.kind==='inbound'?state.boxes.filter(b=>b.deliveryId===v.deliveryId&&b.status==='truck').length:Math.max(0,Number(v.load)||0);
 const progress=v.kind==='inbound'?(1-current/Math.max(1,total)):(current/Math.max(1,total));
 return {active,job:jobs[0]||null,count:jobs.length,mode,progress:cap(progress,0,1),total,current};
}
function drawDockActivityCues(){
 if(!(colorfulWarehouse()&&camera.mode==='iso'))return;
 const fx=window.DocklineGraphics?.effectsOn?.();
 for(const v of state.vehicles||[]){ if(v.phase==='gone')continue;
  const info=dockTaskInfo(v), [dx,dy]=v.dock.split(',').map(Number), side=wallSide(dx,dy), [nx,ny]=outwardNormal(side), [lx,ly]=[-ny,nx];
  const [tx,ty]=vehiclePosition(v), at=(u,q,z=0)=>proj(tx+u*nx-q*ny,ty+u*ny+q*nx,z), dockCenter=proj(dx+.5,dy+.5,1.1);
  if(v.phase==='arriving' || v.phase==='departing'){
   const dashCount=5;
   for(let i=0;i<dashCount;i++){
    const s=i/dashCount,e=s+.12; const a=proj(dx+.5+nx*(1.3+s*3.4)+lx*.14,dy+.5+ny*(1.3+s*3.4)+ly*.14,.12),b=proj(dx+.5+nx*(1.3+e*3.4)+lx*.14,dy+.5+ny*(1.3+e*3.4)+ly*.14,.12),c=proj(dx+.5+nx*(1.3+s*3.4)-lx*.14,dy+.5+ny*(1.3+s*3.4)-ly*.14,.12),d=proj(dx+.5+nx*(1.3+e*3.4)-lx*.14,dy+.5+ny*(1.3+e*3.4)-ly*.14,.12);
     seg(a,b,'#ffe4a3',1.6); seg(c,d,'#ffe4a3',1.6);
    }
    const arrow=proj(dx+.5+nx*1.6,dy+.5+ny*1.6,.18),arrowL=proj(dx+.5+nx*1.15+lx*.18,dy+.5+ny*1.15+ly*.18,.18),arrowR=proj(dx+.5+nx*1.15-lx*.18,dy+.5+ny*1.15-ly*.18,.18);
    poly([arrowL,arrow,arrowR],'#fff0c9','#f4df9a',.4);
   }
   if(info.active || v.phase==='parked'){
    const blink=fx?Math.sin(performance.now()/140+(Number(v.id)||0)):1;
    for(const q of [-.34,.34]){const p=proj(dx+.5+nx*1.08+lx*q,dy+.5+ny*1.08+ly*q,1.1); circ(p[0],p[1],2.1,blink>0?'#ffdb62':'#ff945f','#fff7d0');}
   }
   if(v.phase==='parked' && (info.active || info.progress>0 && info.progress<1)){
    const move=(performance.now()/900+(Number(v.id)||0)*.17)%1, dir=v.kind==='inbound'?1:-1;
    for(let i=0;i<2;i++){
     const t=(move+i*.38)%1, sx=(v.kind==='inbound'?tx-nx*1.08:dx+.5+nx*.18)+ (v.kind==='inbound'?(dx+.5-(tx-nx*1.08))*t: (tx-nx*1.08-(dx+.5+nx*.18))*t), sy=(v.kind==='inbound'?ty-ny*1.08:dy+.5+ny*.18)+ (v.kind==='inbound'?(dy+.5-(ty-ny*1.08))*t: (ty-ny*1.08-(dy+.5+ny*.18))*t);
      const p=proj(sx,sy,10+Math.sin(t*Math.PI)*4); ctx.fillStyle=v.kind==='inbound'?'#e5bc78':'#b8de8f'; ctx.fillRect(p[0]-5*camera.scale,p[1]-5*camera.scale,10*camera.scale,9*camera.scale); ctx.strokeStyle='#fbf7db'; ctx.lineWidth=Math.max(1,camera.scale*.8); ctx.strokeRect(p[0]-5*camera.scale,p[1]-5*camera.scale,10*camera.scale,9*camera.scale);
     }
     const label=at(-.28,0,55); textLabel(`${info.mode} ${Math.round(info.progress*100)}%`,label[0],label[1],8,'#f8ffda',true);
   }
  }
 }
function drawExteriorCampusLife(){
 const w=state.w,h=state.h;
 for(let x=1.1;x<w-1;x+=4.7){seg(proj(x,-2.3,.06),proj(x+2.2,-2.3,.06),'#eee1a6',1.6);seg(proj(x,h+2.3,.06),proj(x+2.2,h+2.3,.06),'#eee1a6',1.6);}
 for(let y=1.1;y<h-1;y+=4.7){seg(proj(-2.3,y,.06),proj(-2.3,y+2.2,.06),'#eee1a6',1.6);seg(proj(w+2.3,y,.06),proj(w+2.3,y+2.2,.06),'#eee1a6',1.6);}
 const parked=[{x:3.1,y:-3.15,side:'north',label:'TRAILER A'},{x:8.5,y:-3.15,side:'north',label:'TRAILER B'},{x:w+3.0,y:3.5,side:'east',label:'YARD TRUCK'},{x:w-2.2,y:h+3.05,side:'south',label:'STAGING'}];
 parked.slice(0,Math.min(4,2+Math.ceil((all('inbound').length+all('outbound').length)/2))).forEach((s,i)=>drawStaticYardTruck(s.x,s.y,s.side,true,s.label,[0,1,2,3].includes(i)?null:{top:'#97c873',side1:'#5f9b44',side2:'#467734',cabTop:'#86c5f8',cab1:'#4f7ea9',cab2:'#385b7d'}));
 const queued=state.vehicles.filter(v=>v.phase==='queued').slice(0,4);
 queued.forEach((v,i)=>{const [dx,dy]=v.dock.split(',').map(Number),side=wallSide(dx,dy),[nx,ny]=outwardNormal(side),lx=-ny,ly=nx,baseX=dx+.5+nx*4.7+lx*(i*2.25),baseY=dy+.5+ny*4.7+ly*(i*2.25);drawStaticYardTruck(baseX,baseY,side,true,(v.kind==='inbound'?'WAIT IN ':'WAIT OUT ')+v.id,v.kind==='inbound'?null:{top:'#8fd0a0',side1:'#4c9267',side2:'#39734f',cabTop:'#e7d884',cab1:'#a88a42',cab2:'#826b34'});});
 for(const [dx,dy] of [...all('inbound'),...all('outbound')]){
  const [nx,ny]=outwardNormal(wallSide(dx,dy));
  for(let s=1;s<=4;s++){
   const a=proj(dx+.12+nx*s-ny*.08,dy+.12+ny*s+nx*.08,.05),b=proj(dx+.88+nx*s-ny*.08,dy+.12+ny*s+nx*.08,.05),c=proj(dx+.88+nx*s+ny*.08,dy+.88+ny*s-nx*.08,.05),d=proj(dx+.12+nx*s+ny*.08,dy+.88+ny*s-nx*.08,.05);
   poly([a,b,c,d],s%2?'#4d6270':'#445866','#2a3c48',.6);
  }
  const stop=proj(dx+.5+nx*2.4,dy+.5+ny*2.4,.08),stop2=proj(dx+.5+nx*2.4-ny*.42,dy+.5+ny*2.4+nx*.42,.08);seg(stop,stop2,'#f7f2c6',2.1);
 }
 drawYardWorker(2.35,-1.2,'#f0b65f'); drawYardWorker(w-1.7,h+1.55,'#7fd2b1'); if(all('inbound')[0]){const a=all('inbound')[0];drawYardWorker(a[0]+.6+(wallSide(a[0],a[1])==='north'?0:-1.1),a[1]-.85,'#d8e27c');}
 if(all('outbound')[0]){const a=all('outbound')[0];drawYardWorker(a[0]+.45,a[1]+1.95,'#8fc9e8');}
 for(let i=0;i<Math.min(w,18);i+=5){isoBlock(i+.5,-1.15,4,'#a3b0b8','#7a8790','#606a72');}
 drawDockLights();
}
function drawTruckYard(){
 if(colorfulWarehouse()){drawYardDecals();drawExteriorCampusLife();return;}
 const w=state.w,h=state.h;
 for(const [x,y,ww,hh] of [[-5,0,5,h],[w,0,5,h],[0,-5,w,5],[0,h,w,5]])poly([proj(x,y),proj(x+ww,y),proj(x+ww,y+hh),proj(x,y+hh)],'#152c37','#355461',1.5);
 for(const side of ['west','east','north','south']){const horizontal=side==='north'||side==='south',n=horizontal?w:h;
 for(let i=0;i<n;i+=2){let x=side==='west'?-2.7:side==='east'?w+2.7:i+.5,y=side==='north'?-2.7:side==='south'?h+2.7:i+.5;
 let p=proj(x,y),q=proj(x+(horizontal?1.1:0),y+(horizontal?0:1.1));seg(p,q,'#d5bd77',1.7);}}
 drawExteriorCampusLife();
}
function drawExteriorWalls(){
 if(colorfulWarehouse() && camera.mode==='iso'){
  // Warehouse shell: taller industrial envelope, office glazing, entrances and panelized walls.
  const officeX0=Math.max(2,Math.floor(state.w*.7)),officeY0=Math.max(3,Math.floor(state.h*.58));
  for(let x=0;x<state.w;x++){
   if(['inbound','outbound'].includes(tile(x,0)))continue;
   const office=x>=officeX0,base=office?'#dbe6e7':'#d9e2e3',stroke=office?'#91acb3':'#98aab1';
   poly([proj(x,0,0),proj(x+1,0,0),proj(x+1,0,14.8),proj(x,0,14.8)],base,stroke,.7);
   poly([proj(x,0,14.8),proj(x+1,0,14.8),proj(x+1,.16,16.6),proj(x,.16,16.6)],'#eef4f6','#b8c6cb',.5);
   if(x%3===0)seg(proj(x+.08,0,1.2),proj(x+.08,0,14.1),'#eef5f6',.55);
   if(office){
    for(let z=3.2;z<12.6;z+=3.2){const wp=proj(x+.5,0,z);ctx.fillStyle='#9fd4ea';ctx.fillRect(wp[0]-5.2*camera.scale,wp[1]-3.6*camera.scale,10.4*camera.scale,3.8*camera.scale);ctx.strokeStyle='#eefcff';ctx.lineWidth=Math.max(.4,.55*camera.scale);ctx.strokeRect(wp[0]-5.2*camera.scale,wp[1]-3.6*camera.scale,10.4*camera.scale,3.8*camera.scale);}
    if(x===officeX0+1){const door=proj(x+.5,0,1.4);ctx.fillStyle='#183544';ctx.fillRect(door[0]-5*camera.scale,door[1]-8*camera.scale,10*camera.scale,8*camera.scale);seg([door[0]-9*camera.scale,door[1]-8.5*camera.scale],[door[0]+9*camera.scale,door[1]-8.5*camera.scale],'#7cb9d0',2.4);}
   }else if(x%4===1){const wp=proj(x+.5,0,9.5);ctx.fillStyle='#bfe9ff';ctx.fillRect(wp[0]-4*camera.scale,wp[1]-6*camera.scale,8*camera.scale,6*camera.scale);}
  }
  for(let y=0;y<state.h;y++){
   if(['inbound','outbound'].includes(tile(0,y)))continue;
   const office=y>=officeY0;
   poly([proj(0,y,0),proj(0,y+1,0),proj(0,y+1,14.8),proj(0,y,14.8)],office?'#b3c7ce':'#a6b7c0',office?'#7f97a3':'#7f92a1',.68);
   poly([proj(0,y,14.8),proj(.14,y,16.4),proj(.14,y+1,16.4),proj(0,y+1,14.8)],'#d5dee2','#9db0ba',.5);
   if(y%4===1)seg(proj(0,y+.08,1.1),proj(0,y+.08,13.7),'#dbe8ec',.5);
   if(office||y%5===2){const wp=proj(0,y+.5,office?9.2:8.4);ctx.fillStyle=office?'#8ec7de':'#d9eef6';ctx.fillRect(wp[0]-2.3*camera.scale,wp[1]-5*camera.scale,4.6*camera.scale,5*camera.scale);}
  }
  // recognizable front office glazing on the east/south corner
  for(let x=officeX0;x<state.w-1;x++){
   for(let z=3;z<11;z+=3.3){const wp=proj(x+.48,state.h,z);ctx.fillStyle='#90c9df';ctx.fillRect(wp[0]-4.8*camera.scale,wp[1]-3.2*camera.scale,9.6*camera.scale,3.5*camera.scale);ctx.strokeStyle='#effcff';ctx.lineWidth=Math.max(.35,.5*camera.scale);ctx.strokeRect(wp[0]-4.8*camera.scale,wp[1]-3.2*camera.scale,9.6*camera.scale,3.5*camera.scale);}
  }
  for(let y=officeY0;y<state.h-1;y++){
   for(let z=3;z<11;z+=3.3){const wp=proj(state.w,y+.48,z);ctx.fillStyle='#8fc6dc';ctx.fillRect(wp[0]-2.1*camera.scale,wp[1]-3.8*camera.scale,4.2*camera.scale,3.9*camera.scale);ctx.strokeStyle='#f1fdff';ctx.lineWidth=Math.max(.35,.5*camera.scale);ctx.strokeRect(wp[0]-2.1*camera.scale,wp[1]-3.8*camera.scale,4.2*camera.scale,3.9*camera.scale);}
  }
 }
 for(let x=0;x<state.w;x++)for(const y of [0,state.h-1]){
  const door=['inbound','outbound'].includes(tile(x,y));
  const sy=y===0?y:y+1;
  const a=proj(x,sy,0),b=proj(x+1,sy,0);
  seg(a,b,door?'#d6fd97':'#9bb4c0',door?8:3);
  if(door){
   const open=dockDoorOpenFactor(x,y),gap=.08+.3*open,label=tile(x,y)==='inbound'?'INBOUND BAY':'SHIPPING BAY';
   const top=proj(x+.5,y===0?.1:state.h-.1,18),base=proj(x+.5,y+.5,0),lampL=proj(x+.18,sy,15),lampR=proj(x+.82,sy,15);
   circ(base[0],base[1]-2*camera.scale,10*camera.scale,'#00000024');
   for(const bx of [x+.24,x+.76]){poly([proj(bx-.06,sy,.6),proj(bx+.06,sy,.6),proj(bx+.06,sy,5.4),proj(bx-.06,sy,5.4)],'#222e38','#5a6772',.45);} 
   poly([proj(x+.14,sy,.8),proj(x+.86,sy,.8),proj(x+.86,sy,12.4),proj(x+.14,sy,12.4)],open?'#122130':'#4c6170','#243946',.5);
   const l0=.14,l1=.5-gap,r0=.5+gap,r1=.86;
   if(l1>l0)poly([proj(x+l0,sy,1.2),proj(x+l1,sy,1.2),proj(x+l1,sy,12.2),proj(x+l0,sy,12.2)],'#a4b6be','#738a96',.5);
   if(r1>r0)poly([proj(x+r0,sy,1.2),proj(x+r1,sy,1.2),proj(x+r1,sy,12.2),proj(x+r0,sy,12.2)],'#a4b6be','#738a96',.5);
   for(let i=0;i<4;i++){const z=3+i*2.2;seg(proj(x+.16,sy,z),proj(x+.84,sy,z),open?'#9bb2bd':'#dbe8ed',.85);}
   seg(proj(x+.16,sy,14),proj(x+.84,sy,14),'#e6f3f7',2.5);
   const truck=state.vehicles.find(v=>v.dock===K(x,y)&&['arriving','parked','departing'].includes(v.phase)),blink=window.DocklineGraphics?.effectsOn?.()?Math.sin(performance.now()/130+x*7+y*9):0,active=truck&&dockTaskInfo(truck).active;
   circ(lampL[0],lampL[1],1.7,active?(blink>0?'#ffd35d':'#ff9157'):(truck?'#fff1b5':'#e9f2f6'),'#7d96a4');circ(lampR[0],lampR[1],1.7,active?(blink>0?'#ffd35d':'#ff9157'):(truck?'#fff1b5':'#e9f2f6'),'#7d96a4');
   if(open>.12){const arrow=proj(x+.5,sy,.7);textLabel('OPEN',arrow[0],arrow[1]+10*camera.scale,7,'#e7ffbe',true);}
   textLabel(label,top[0],top[1]-10*camera.scale,8,'#efffd1',true);textLabel('BAY '+(x+1),top[0],top[1]+2*camera.scale,7,'#d7ebf5',true);
  }
 }
 for(let y=0;y<state.h;y++)for(const x of [0,state.w-1]){
  const door=['inbound','outbound'].includes(tile(x,y));
  const sx=x===0?x:x+1;
  const a=proj(sx,y,0),b=proj(sx,y+1,0);
  seg(a,b,door?'#d6fd97':'#9bb4c0',door?8:3);
  if(door){
   const open=dockDoorOpenFactor(x,y),gap=.08+.3*open,label=tile(x,y)==='inbound'?'RECEIVE':'DISPATCH',lampA=proj(sx,y+.18,15),lampB=proj(sx,y+.82,15);
   for(const by of [y+.24,y+.76]){poly([proj(sx,by-.06,.6),proj(sx,by+.06,.6),proj(sx,by+.06,5.4),proj(sx,by-.06,5.4)],'#222e38','#5a6772',.45);} 
   poly([proj(sx,y+.14,.8),proj(sx,y+.86,.8),proj(sx,y+.86,12.4),proj(sx,y+.14,12.4)],open?'#122130':'#4c6170','#243946',.5);
   const l0=.14,l1=.5-gap,r0=.5+gap,r1=.86;
   if(l1>l0)poly([proj(sx,y+l0,1.2),proj(sx,y+l1,1.2),proj(sx,y+l1,12.2),proj(sx,y+l0,12.2)],'#97adbb','#6e8391',.5);
   if(r1>r0)poly([proj(sx,y+r0,1.2),proj(sx,y+r1,1.2),proj(sx,y+r1,12.2),proj(sx,y+r0,12.2)],'#97adbb','#6e8391',.5);
   for(let i=0;i<4;i++){const z=3+i*2.2;seg(proj(sx,y+.16,z),proj(sx,y+.84,z),open?'#9bb2bd':'#dbe8ed',.85);}
   const truck=state.vehicles.find(v=>v.dock===K(x,y)&&['arriving','parked','departing'].includes(v.phase)),blink=window.DocklineGraphics?.effectsOn?.()?Math.sin(performance.now()/130+x*7+y*9):0,active=truck&&dockTaskInfo(truck).active;
   circ(lampA[0],lampA[1],1.7,active?(blink>0?'#ffd35d':'#ff9157'):(truck?'#fff1b5':'#e9f2f6'),'#7d96a4');circ(lampB[0],lampB[1],1.7,active?(blink>0?'#ffd35d':'#ff9157'):(truck?'#fff1b5':'#e9f2f6'),'#7d96a4');
   let p=proj(x+.5,y+.5,16);textLabel(label,p[0],p[1]-12*camera.scale,8,'#daf6b1',true);textLabel('BAY '+(y+1),p[0],p[1],7,'#d7ebf5',true);if(open>.12)textLabel('OPEN',p[0],p[1]+10*camera.scale,7,'#e7ffbe',true);
  }
 }
}
function drawTiles(){const colors=colorfulWarehouse()?{floor:'#b7c9cb',rack:'#ccd7d2',road:'#8eadb7',conveyor:'#d7c0a3',forkdrop:'#d7cf8a',inbound:'#8ac1cc',sort:'#87c2bd',pick:'#95ceaf',pack:'#e6c79f',outbound:'#9eceaf',charge:'#ddb887',tally:'#aacd9c',inventory:'#bbcaea'}:{floor:'#1b3443',rack:'#273a4d',road:'#2d5263',conveyor:'#675070',forkdrop:'#7a8143',inbound:'#366177',sort:'#275b67',pick:'#246c64',pack:'#78562d',outbound:'#3f765a',charge:'#68502d',tally:'#586348',inventory:'#455c81'};for(let y=0;y<state.h;y++)for(let x=0;x<state.w;x++){const t=tile(x,y),hot=selected&&selected[0]===x&&selected[1]===y;ground(x,y,0,colors[t]||colors.floor,hot?'#f9ec64':colorfulWarehouse()?'#7a9fa6':'#345566');if(colorfulWarehouse()){if(t==='floor'){if((x+y)%2===0){let a=proj(x+.08,y+.1,.08),b=proj(x+.92,y+.1,.08);seg(a,b,'#d9e6df',.5);}if((x+y)%3===0){let c=proj(x+.1,y+.88,.08),d=proj(x+.88,y+.88,.08);seg(c,d,'#aebfc1',.35);}}if(t==='road'){const center=proj(x+.5,y+.5,.2);circ(center[0],center[1],1.8,'#b5d2d9');}}
 if(t==='conveyor'){let p=proj(x+.5,y+.5,.5);seg([p[0]-7*camera.scale,p[1]-2*camera.scale],[p[0]+7*camera.scale,p[1]+2*camera.scale],'#ffd48b',4);if(colorfulWarehouse()&&window.DocklineGraphics?.effectsOn()){seg([p[0]-4*camera.scale,p[1]+3*camera.scale],[p[0]+4*camera.scale,p[1]+6*camera.scale],'#f6edc0',1.2);}}
 if(t==='road'){for(let n of nbr(x,y))if(['road','sort','inbound','pick','pack','charge'].includes(tile(...n))){let a=proj(x+.5,y+.5,.2),b=proj((x+n[0])/2+.5,(y+n[1])/2+.5,.2);seg(a,b,colorfulWarehouse()?'#7fd2e3':'#74cfe0',3.1);}let p=proj(x+.5,y+.5,.4);circ(...p,1.5,colorfulWarehouse()?'#dffcff':'#8ce9f0');}}}
function drawRack(x,y){
 const k=K(x,y),rack=rackAt(k),levels=rack.levels,z=levels*11;
 const dc=window.DocklineDecor?.rackColors?.()||{post:'#f4ba34',shelf:'#c58c26',sheen:'#fae087',rail:'#ffdb58',edge:'#f0ba45',top:'#ffe16c',topEdge:'#fff0a7'};
 if(colorfulWarehouse()&&camera.mode==='iso'){
  // Open rack framing, not an opaque block: parcels appear only when really stored.
  const q=.08,r=.92;
  for(const [fx,fy] of [[q,q],[r,q],[q,r],[r,r]]){
   seg(proj(x+fx,y+fy,0),proj(x+fx,y+fy,z+2),dc.post,3.3);
  }
  for(let l=1;l<=levels;l++){
   const z0=l*11-4;
   poly([proj(x+q,y+q,z0),proj(x+r,y+q,z0),proj(x+r,y+r,z0),proj(x+q,y+r,z0)],dc.shelf,dc.sheen,1.4);
   seg(proj(x+q,y+r,z0-1),proj(x+r,y+r,z0-1),dc.rail,2.6);
   seg(proj(x+r,y+q,z0-1),proj(x+r,y+r,z0-1),dc.edge,2.5);
   if(l>1){seg(proj(x+q,y+r,z0-10),proj(x+r,y+r,z0-10),'#c48e2e',.8);}
  }
  poly([proj(x+q,y+q,z+2),proj(x+r,y+q,z+2),proj(x+r,y+r,z+2),proj(x+q,y+r,z+2)],dc.top,dc.topEdge,1);
 }else isoBlock(x,y,z,'#6885a2','#354c67','#273a55');
 for(let c=1;c<4;c++){
  const off=.1+c*.2;
  seg(proj(x+off,y+.9,0),proj(x+off,y+.9,z),colorfulWarehouse()?(c===1?'#f9ed89':'#f6be3e'):(c===1?'#d6e98d':'#9bb5c5'),c===1?2.5:1.2);
 }
 for(let l=1;l<=levels;l++){
  const z0=l*11-5;
  seg(proj(x+.1,y+.91,z0),proj(x+.9,y+.91,z0),colorfulWarehouse()?(l>4?'#e49c44':'#ffe28b'):(l>4?'#c7a66c':'#8fb6db'),1);
  for(const c of [2,3,4]){
   const boxes=columnBoxes(k,l,c).filter(shelfBox);
   for(let i=0;i<boxes.length;i++){
    const pos=proj(x+.1+(c-1)*.2+.07+(i%2)*.055,y+.93,z0-4+Math.floor(i/2)*3.5);
    ctx.fillStyle=boxColor(boxes[i].qty,boxes[i].unknown);
    ctx.fillRect(pos[0]-3.4*camera.scale,pos[1]-3.5*camera.scale,6.8*camera.scale,6.5*camera.scale);if(boxes[i].unknown){ctx.strokeStyle='#f6f9ff';ctx.lineWidth=Math.max(.5,camera.scale*.8);ctx.strokeRect(pos[0]-3.4*camera.scale,pos[1]-3.5*camera.scale,6.8*camera.scale,6.5*camera.scale);}
    if(camera.scale>1.1){ctx.fillStyle='#0d1c29';ctx.font=`900 ${Math.max(7,6*camera.scale)}px system-ui`;ctx.textAlign='center';ctx.fillText(boxes[i].unknown?'?':String(boxes[i].qty),pos[0],pos[1]+2*camera.scale);}
   }
  }
 }
 // Amber outline only: an address is allocated but no carton is on the shelf.
 // We do not render planned/away cartons as a visually full rack.
 const plannedOnRack=state.boxes.filter(b=>plannedBox(b)&&b.target.rack===k).length;
 const awayOnRack=state.boxes.filter(b=>heldReturnBox(b)&&b.location.rack===k).length;
 if((plannedOnRack||awayOnRack)&&camera.scale>.62){
  const rp=proj(x+.74,y+.83,levels*11+18);
  textLabel(`+${plannedOnRack} IN · ${awayOnRack} RETURN`,rp[0],rp[1],8,'#ffdb84',true);
 }
 // C01 is intentionally empty storage: a separate single-box transfer position.
 const cached=cacheOwner(k),cp=proj(x+.19,y+.94,5);
 if(cached){ctx.fillStyle=boxColor(cached.qty,cached.unknown);ctx.fillRect(cp[0]-5*camera.scale,cp[1]-5*camera.scale,10*camera.scale,9*camera.scale);}
 if(camera.scale>.7&&(cached||(selected?.[0]===x&&selected?.[1]===y)))textLabel('C01',cp[0],cp[1]-10*camera.scale,8,cached?'#d9ff8b':'#e3f9b5',true);
 window.DocklineDecor?.rackDetail?.({ctx,camera,state,proj},x,y,levels);
 let p=proj(x+.5,y+.5,z+8);textLabel(rackName(k),p[0],p[1],11,'#ebf8ff',true);
 let n=proj(x+.52,y+.51,z/2);if(levels>4)textLabel(levels+'L',n[0],n[1],8,'#dce5c5',true);
}
function drawStations(){let arr=[];for(let y=0;y<state.h;y++)for(let x=0;x<state.w;x++)if(!['floor','road','conveyor'].includes(tile(x,y)))arr.push({x,y,t:tile(x,y)});arr.sort((a,b)=>(a.x+a.y)-(b.x+b.y));for(const {x,y,t}of arr){if(t==='rack'){drawRack(x,y);continue;}let conf=(colorfulWarehouse()?{inbound:['IN','#43a5c1'],sort:['SCALE','#5dc5c9'],pick:['PICK','#43c6a3'],pack:['PACK','#f0ae53'],outbound:['OUT','#69c78c'],forkdrop:['FORK DROP','#e5d45a'],charge:['⚡','#f4b053'],tally:['TALLY','#a4cf5a'],inventory:['COUNT','#83a8ee']}:{inbound:['IN','#448da8'],sort:['SCALE','#35a1a8'],pick:['PICK','#44ad9a'],pack:['PACK','#c4904e'],outbound:['OUT','#69b587'],forkdrop:['FORK DROP','#c6c95c'],charge:['⚡','#ce925a'],tally:['TALLY','#9cba58'],inventory:['COUNT','#718fcf']})[t];if(!conf)continue;isoBlock(x,y,t==='charge'?5:9,conf[1],conf[1]+'bd',conf[1]+'88');let p=proj(x+.5,y+.5,15);const auto=automationState(),akey=K(x,y),lvl=t==='sort'?auto.sorters[akey]?.level:t==='charge'?auto.chargers[akey]?.level:null;textLabel(lvl?('AUTO L'+lvl):['pick','pack'].includes(t)?stationCode(t,akey):conf[0],p[0],p[1],10,lvl?'#dbffa5':undefined);}
// Visible inbound staging crates: never displayed on racks until a putaway task finishes.
for(const dot of all('inbound')){
 const waiting=state.boxes.filter(b=>['dock','sorted','assigned','moving','overweight'].includes(b.status)&&(b.inboundDock===dockKey(dot)||(!b.inboundDock&&dot[0]===all('inbound')[0]?.[0]&&dot[1]===all('inbound')[0]?.[1])));
 for(let i=0;i<Math.min(waiting.length,16);i++){
  let p=proj(dot[0]+.1+(i%4)*.2,dot[1]+.1+Math.floor(i/4)*.18,14);
  ctx.fillStyle=waiting[i].status==='overweight'?'#f18385':'#e8bc78';
  ctx.fillRect(p[0]-3*camera.scale,p[1]-3*camera.scale,6*camera.scale,6*camera.scale);
 }
 if(waiting.length>16){const p=proj(dot[0]+.5,dot[1]+.5,26);textLabel(`${waiting.length} BOXES`,p[0],p[1],9,'#ffdb9e',true);}
} }
function drawWorkplaceFacilities(){
 const w=workplaceState();if(w.breakRoom&&!interiorState().rooms.some(r=>r.kind==='breakRoom'))drawRoomFurniture('breakRoom',lifeRoom('breakRoom'));
 if(w.trainingCenter&&!interiorState().rooms.some(r=>r.kind==='trainingCenter'))drawRoomFurniture('trainingCenter',lifeRoom('trainingCenter'));
 if(w.office&&!interiorState().rooms.some(r=>r.kind==='office'))drawRoomFurniture('office',lifeRoom('office'));
}
function propIsoCrate(x,y,z=0,w=.16,h=.12,tall=7,col='#dfb06a',edge='#8f6434'){
 const a=proj(x-w,y-h,z),b=proj(x+w,y-h,z),c=proj(x+w,y+h,z),d=proj(x-w,y+h,z),at=proj(x-w,y-h,z+tall),bt=proj(x+w,y-h,z+tall),ct=proj(x+w,y+h,z+tall),dt=proj(x-w,y+h,z+tall);
 poly([d,c,ct,dt],col+'dd',edge,.55);poly([b,c,ct,bt],col+'b9',edge,.55);poly([at,bt,ct,dt],col,edge,.55);
}
function propIsoTable(x,y,z=0,col='#6e8790'){
 const top=[proj(x-.22,y-.12,z+7),proj(x+.22,y-.12,z+7),proj(x+.22,y+.12,z+7),proj(x-.22,y+.12,z+7)];poly(top,col,'#dbe8ef',.65);
 for(const [dx,dy] of [[-.18,-.08],[.18,-.08],[-.18,.08],[.18,.08]])seg(proj(x+dx,y+dy,z),proj(x+dx,y+dy,z+7),'#516871',1.2);
}
function propZoneLabel(x,y,label,col='#daf4ff'){const p=proj(x,y,.12);textLabel(label,p[0],p[1],7,col,true);}
function drawInteriorProps(){
 const fx=window.DocklineGraphics?.effectsOn?.(), rooms=interiorState().rooms||[];
 // richer floor zones and safety outlines
 for(let y=0;y<state.h;y++)for(let x=0;x<state.w;x++){
  const t=tile(x,y); if(!colorfulWarehouse()) continue;
  if(t==='pick' || t==='pack' || t==='sort' || t==='inventory' || t==='tally'){
   const col=t==='pick'?'#77d3ae':t==='pack'?'#f0c98a':t==='sort'?'#87d1d6':t==='inventory'?'#96afe8':'#b7d978';
   seg(proj(x+.08,y+.08,.1),proj(x+.92,y+.08,.1),col,1.1); seg(proj(x+.92,y+.08,.1),proj(x+.92,y+.92,.1),col,1.1); seg(proj(x+.92,y+.92,.1),proj(x+.08,y+.92,.1),col,1.1); seg(proj(x+.08,y+.92,.1),proj(x+.08,y+.08,.1),col,1.1);
  }
  if(t==='forkdrop' || t==='charge'){
   for(let i=0;i<4;i++){const a=proj(x+.18+i*.15,y+.14,.09),b=proj(x+.02+i*.15,y+.42,.09);seg(a,b,t==='charge'?'#f5d282':'#e6e08d',1.2);} 
  }
 }
 // conveyor accessories and side props
 const conveyors=all('conveyor');
 conveyors.forEach(([x,y],i)=>{
  if(colorfulWarehouse()){seg(proj(x+.18,y+.28,3),proj(x+.82,y+.28,3),'#b7d7e6',.8);seg(proj(x+.18,y+.72,3),proj(x+.82,y+.72,3),'#7393a2',.8);} 
  if(i%3===0){propIsoCrate(x+.74,y+.22,0,.11,.08,6,'#d9af6c','#8b6237');}
  if(i%4===1){const p=proj(x+.24,y+.78,0);circ(p[0],p[1],1.7,'#e8eef2','#748896');circ(p[0]+5*camera.scale,p[1]-2*camera.scale,1.7,'#e8eef2','#748896');}
 });
 // operational props near stations
 for(let y=0;y<state.h;y++)for(let x=0;x<state.w;x++){
  const t=tile(x,y);
  if(t==='inbound'){propIsoCrate(x+.22,y+.78,0,.13,.09,8,'#e8bb75','#96683b');propIsoCrate(x+.42,y+.72,8,.12,.08,7,'#dfac63','#8b6237');propIsoCrate(x+.72,y+.75,0,.1,.07,6,'#f08d90','#8f5154');propZoneLabel(x+.5,y+.18,'RECEIVE','#eef9ff');}
  if(t==='outbound'){propIsoCrate(x+.26,y+.26,0,.12,.08,6,'#d7b26b','#8f6435');propIsoCrate(x+.68,y+.24,0,.12,.08,6,'#d7b26b','#8f6435');propZoneLabel(x+.5,y+.82,'SHIP','#e8ffe0');}
  if(t==='sort'){propIsoTable(x+.23,y+.76,0,'#7baab2');propIsoCrate(x+.78,y+.24,0,.1,.07,5,'#d9c384','#91773c');if(fx){const p=proj(x+.5,y+.5,13);circ(p[0],p[1],1.7,'#dffffb');}}
  if(t==='pick'){propIsoTable(x+.2,y+.25,0,'#6a8589');propIsoCrate(x+.76,y+.72,0,.1,.07,5,'#85cba8','#4f8f71');propIsoCrate(x+.62,y+.78,5,.1,.07,5,'#f0cf77','#9b8141');}
  if(t==='pack'){propIsoTable(x+.75,y+.27,0,'#7c8f96');propIsoCrate(x+.2,y+.72,0,.11,.08,7,'#eecc8a','#9c7c41');propIsoCrate(x+.34,y+.78,7,.09,.06,5,'#dfae69','#8f6435');}
  if(t==='inventory' || t==='tally'){propIsoTable(x+.28,y+.72,0,t==='inventory'?'#7597cb':'#85ab63');propIsoCrate(x+.72,y+.28,0,.1,.07,5,t==='inventory'?'#a7bae9':'#bad67e',t==='inventory'?'#6780b1':'#73924d');}
  if(t==='charge'){const p=proj(x+.72,y+.22,9),c1=proj(x+.22,y+.8,0),c2=proj(x+.72,y+.74,0);ctx.fillStyle='#5a6771';ctx.fillRect(p[0]-4*camera.scale,p[1]-7*camera.scale,8*camera.scale,14*camera.scale);seg(c1,c2,'#b8f4b9',1.3);propIsoCrate(x+.26,y+.72,0,.08,.06,4,'#bedb7f','#76944d');}
  if(t==='forkdrop'){for(let n=0;n<3;n++)propIsoCrate(x+.22+n*.18,y+.74-n*.08,0,.1,.07,5,'#dcb36b','#92673a');}
  if(t==='rack' && (x+y)%5===0){const p=proj(x+.5,y+.08,1);textLabel('AISLE',p[0],p[1],6,'#f6fbff',true);} 
 }
 // simple safety rails along some road edges next to operations
 const roads=all('road');
 roads.forEach(([x,y],i)=>{
  const nearOp=nbr(x,y).some(([nx,ny])=>['pack','pick','sort','charge','forkdrop','inbound','outbound'].includes(tile(nx,ny)));
  if(!nearOp || i%2) return;
  seg(proj(x+.16,y+.12,0),proj(x+.16,y+.88,0),'#f7d86a',1.7); seg(proj(x+.22,y+.12,6),proj(x+.22,y+.88,6),'#a78d42',1.0);
 });
 // break-area props if a room exists
 rooms.filter(r=>r.kind==='breakRoom').forEach(r=>{const x=r.x+Math.max(.7,Math.min(r.w-.7,1.1)),y=r.y+Math.max(.7,Math.min(r.h-.7,1.1));propIsoTable(x,y,0,'#86a39a');propIsoCrate(x-.28,y+.16,0,.07,.05,3,'#b4d8f0','#6c89a2');propIsoCrate(x+.26,y-.1,0,.06,.05,4,'#c8dfa1','#749152');});
 rooms.filter(r=>r.kind==='office').forEach(r=>{const x=r.x+Math.max(.8,Math.min(r.w-.6,1.2)),y=r.y+Math.max(.8,Math.min(r.h-.6,1.2));propIsoTable(x,y,0,'#8197a3');});
}
// v1.9.7: render-only handling states. No new save fields or synthetic deliveries.
const handlingFrames=new Map();
function handlingPose(a){
 const key=activeSiteId+':'+a.id,now=performance.now(),phase=String(a.phase||'idle'),job=a.work||0,carrying=!!a.carrying;
 let frame=handlingFrames.get(key);
 if(!frame||frame.phase!==phase||frame.job!==job||frame.carrying!==carrying){
  frame={phase,job,carrying,changed:now};handlingFrames.set(key,frame);
 }
 const elapsed=cap((now-frame.changed)/420,0,1),smooth=elapsed*elapsed*(3-2*elapsed);
 // A lifting truck raises its forks only when it has a real assigned job.
 const lift=phase==='toEnd'&&carrying?(.12+.88*smooth):phase==='service'&&carrying?(1-.7*smooth):carrying?1:0;
 return {elapsed:smooth,lift};
}
function handlingCartonColor(j){
 const b=j?.boxId&&state.boxes.find(b=>b.id===j.boxId);
 return b?boxColor(b.qty,b.unknown):j?.kind==='dockLoad'?'#a9dc8c':'#ebbd73';
}
function drawHandlingCarton(x,y,width,height,color){
 ctx.fillStyle='#102b3059';ctx.fillRect(x+2*camera.scale,y+3*camera.scale,width,height);
 ctx.fillStyle=color;ctx.fillRect(x,y,width,height);
 ctx.strokeStyle='#f6ebd6';ctx.lineWidth=Math.max(.8,camera.scale*.85);ctx.strokeRect(x,y,width,height);
 seg([x+width*.52,y+1*camera.scale],[x+width*.52,y+height-1*camera.scale],'#ffeac0',.85);
}
function drawHumanHandling(a,p,sc,pose){
 const j=state.jobs.find(j=>j.id===a.work);if(!j)return;
 const active=state.running&&['toStart','toEnd','service','waitingPick'].includes(a.phase);
 if(!active)return;
 const fx=window.DocklineGraphics?.effectsOn?.()&&dl313AllowMotion(),t=fx?performance.now()/180+a.id:0,
       working=a.phase==='service'||a.phase==='waitingPick',
       hasCarton=a.carrying||(j.kind==='dockLoad'&&a.phase==='toEnd'),
       color=handlingCartonColor(j);
 // Carrying is only drawn after a real pickup phase, or a truck loading leg.
 if(hasCarton){
  const rise=a.phase==='toEnd'?(3+6*pose.elapsed):a.phase==='service'?(9-7*pose.elapsed):8;
  const cx=p[0]+5*sc,cy=p[1]-(7+rise)*sc;
  seg([p[0]-3*sc,p[1]-12*sc],[cx-5*sc,cy+6*sc],'#e9c69b',2*sc);
  seg([p[0]+3*sc,p[1]-12*sc],[cx+4*sc,cy+6*sc],'#e9c69b',2*sc);
  drawHandlingCarton(cx-5*sc,cy,11*sc,9*sc,color);
  if(fx){const shadow=proj(a.x+.5,a.y+.5,.1);circ(shadow[0],shadow[1],3.1,'#17384052');}
 }else if(working){
  const reach=(fx?Math.sin(t)*2.5:0)*sc;
  // Workers reach across the actual work surface; do not display phantom inventory.
  const hx=p[0]+(8*sc)+reach,hy=p[1]-6*sc;
  seg([p[0]+2*sc,p[1]-13*sc],[hx,hy],'#e8c7a0',2.3*sc);
  circ(hx,hy,1.8,'#f0cd9f');
  if(['dockUnload','dockLoad','crossPackage','retrieve','putaway','receive'].includes(j.kind)){
   const q=proj(a.x+.71,a.y+.59,2);
   seg([hx,hy],[q[0],q[1]],j.kind==='dockLoad'?'#d1f1b3':'#c1ebf8',.7);
  }
  if(['crossPackage','retrieve','auditProcess'].includes(j.kind) ||
     a.kind==='picker'||a.kind==='packer'){
   const sx=p[0]+12*sc,sy=p[1]-8*sc,scanY=sy+(fx?Math.sin(t*.8)*2.6*sc:0);
   seg([sx-5*sc,scanY],[sx+5*sc,scanY],'#a5eaf5',1.4);
   circ(sx+6*sc,scanY,1.6,'#d7ffe2');
  }
 }else if(a.phase==='toStart'&&!(a.route||[]).length){
  const reach=pose.elapsed*4*sc;
  seg([p[0]+2*sc,p[1]-12*sc],[p[0]+(5+reach)*sc,p[1]-2*sc],'#e9c69b',1.7*sc);
 }
}
function drawWarehouseHandoffs(){
 if(!state.running||!colorfulWarehouse())return;
 const seen=new Set(),agentsById=new Map(state.agents.map(a=>[a.id,a]));let count=0;
 for(const j of state.jobs){
  if(j.agentId==null||count>=24)continue;
  const a=agentsById.get(j.agentId);
  if(!a||a.phase!=='service'||!['worker','picker','packer','forklift'].includes(a.kind))continue;
  let pos=null;
  if(j.kind==='dockUnload'){pos=state.deliveries.find(d=>d.id===j.deliveryId)?.dock?.split(',').map(Number);}
  else if(j.kind==='dockLoad'){pos=vehicleFor('outbound',j.orderId)?.dock?.split(',').map(Number);}
  else if(j.activeStation){pos=j.activeStation.split(',').map(Number);}
  else if(Array.isArray(a.to)){pos=a.to;}
  if(!pos||!inside(...pos))continue;
  const key=K(...pos);if(seen.has(key))continue;seen.add(key);count++;
  // Scanner / handoff indicators are derived strictly from assigned, active jobs.
  const cx=pos[0]+.5,cy=pos[1]+.5,phase=window.DocklineGraphics?.effectsOn?.()?(.5+.5*Math.sin(performance.now()/210+a.id)):1;
  const corners=[proj(cx-.35,cy-.32,1),proj(cx+.35,cy-.32,1),proj(cx+.35,cy+.32,1),proj(cx-.35,cy+.32,1)];
  poly(corners,null,j.kind==='dockLoad'?'#c9e5a4':'#7ccfdf',1.1+phase*.9);
  const p=proj(cx,cy,17);
  circ(p[0],p[1],2+phase*1.5,j.kind==='dockUnload'?'#ffcf80':j.kind==='dockLoad'?'#b7e985':'#94e2e5');
  if(a.kind==='forklift'){
   const target=proj(cx+.32,cy+.14,4);
   seg(p,target,'#f2c879',1.3);circ(target[0],target[1],2,'#f4d994');
  }
 }
}
function drawAgents(){dl312PrepareDraw();let agents=[...state.agents].sort((a,b)=>(a.x+a.y)-(b.x+b.y));
 const dl313Crowded=window.DocklineVisual313.lod(agents.filter(isHuman).length,camera.scale);
 for(const a of agents){const upstairs=window.DocklineArchitecture?.visitorPosition(a.id);if(upstairs&&upstairs[2]>1)continue;let [ax,ay]=upstairs?upstairs.slice(0,2):isHuman(a)&&employeeDefaults(a).life.transit?lifePosition(a):(window.DocklineGraphics?.agentPosition(a,activeSiteId,state.running)||[a.x,a.y]),p=proj(ax+.5,ay+.5),sc=camera.scale;if(!dl312Visible(p,sc))continue;circ(p[0],p[1]+5*sc,11,'#07192599');dl98SelectedHalo('agent:'+a.id,p);if(a.kind==='agv'){const [dx,dy]=movingFacing(a,ax,ay),[fx,fy]=screenFacing(dx,dy),lx=-fy,ly=fx,w=11*sc,l=16*sc;ctx.fillStyle='#11232c';ctx.beginPath();ctx.moveTo(p[0]+fx*l,p[1]+fy*l);ctx.lineTo(p[0]+lx*w-fx*7*sc,p[1]+ly*w-fy*7*sc);ctx.lineTo(p[0]-fx*10*sc,p[1]-fy*10*sc);ctx.lineTo(p[0]-lx*w-fx*7*sc,p[1]-ly*w-fy*7*sc);ctx.closePath();ctx.fill();ctx.fillStyle='#d5fa79';ctx.beginPath();ctx.moveTo(p[0]+fx*10*sc,p[1]+fy*10*sc);ctx.lineTo(p[0]+lx*7.5*sc-fx*4.5*sc,p[1]+ly*7.5*sc-fy*4.5*sc);ctx.lineTo(p[0]-fx*6*sc,p[1]-fy*6*sc);ctx.lineTo(p[0]-lx*7.5*sc-fx*4.5*sc,p[1]-ly*7.5*sc-fy*4.5*sc);ctx.closePath();ctx.fill();ctx.fillStyle='#31564f';ctx.beginPath();ctx.ellipse(p[0]-fx*1.5*sc,p[1]-fy*1.5*sc,4.4*sc,3.1*sc,Math.atan2(fy,fx),0,Math.PI*2);ctx.fill();if(window.DocklineGraphics?.effectsOn()){ctx.fillStyle=(Math.sin(performance.now()/280+a.id)>0?'#faffb5':'#6c9f91');ctx.beginPath();ctx.arc(p[0]+fx*6.5*sc,p[1]+fy*6.5*sc,2.4*sc,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#b6ffee55';ctx.lineWidth=1.1*sc;ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(p[0]+fx*11*sc,p[1]+fy*11*sc);ctx.stroke();}circ(p[0]-lx*6.7*sc-fx*4.5*sc,p[1]-ly*6.7*sc-fy*4.5*sc,2.5,'#0a1822');circ(p[0]+lx*6.7*sc-fx*4.5*sc,p[1]+ly*6.7*sc-fy*4.5*sc,2.5,'#0a1822');dl98AgentLabel(a,p,'#e4fca3');}
else if(a.kind==='lift'){// high-reach mast shows vertical fork height during retrieval/putaway
const task=state.jobs.find(j=>j.id===a.work),box=task?state.boxes.find(b=>b.id===task.boxId):null,loc=task?(task.kind==='liftTest'?{rack:task.rack,level:task.level}:task.kind==='putaway'?box?.target:box?.location):null,level=loc?.level||4;
let h=Math.max(46,Math.min(280,level*11+12)),z=h*sc,progress=a.phase==='service'?(.5-.5*Math.cos(2*Math.PI*cap(1-a.wait/(a.service||1),0,1))):.15,fork=(10+(h-18)*progress)*sc;
ctx.fillStyle='#ee9f57';ctx.fillRect(p[0]-10*sc,p[1]-z,20*sc,z);ctx.fillStyle='#293e45';ctx.fillRect(p[0]-5*sc,p[1]-z+6*sc,10*sc,z-12*sc);seg([p[0]-12*sc,p[1]-fork],[p[0]+16*sc,p[1]-fork],'#f8d28b',5);circ(p[0],p[1]-z-1*sc,5,'#ffd57d');
if(task&&a.phase==='service'){
 ctx.fillStyle='#ffd37f';ctx.fillRect(p[0]+6*sc,p[1]-fork-6*sc,10*sc,8*sc);
 textLabel(task.kind==='liftTest'?'TEST L'+level:'BOX L'+level,p[0]+30*sc,p[1]-fork-14*sc,8,'#ffe6a5');
}
dl98AgentLabel(a,p,'#ffe1ac');}

else if(a.kind==='forklift'){dl98DetailedForklift(a,p,sc);}
else if(a.kind==='packMachine'){const s=sc;ctx.fillStyle='#72bbbd';ctx.fillRect(p[0]-13*s,p[1]-21*s,26*s,17*s);ctx.fillStyle='#243c48';ctx.fillRect(p[0]-7*s,p[1]-17*s,14*s,7*s);ctx.fillStyle='#c3ff88';ctx.fillRect(p[0]-9*s,p[1]-25*s,18*s,5*s);textLabel('PACK MACHINE',p[0],p[1]-32*s,8,'#aff5ea');}
else if(a.kind==='pickArm'){const t=performance.now()/400+a.id,reach=a.work?Math.sin(t)*8*sc:0;ctx.fillStyle='#102d3a';ctx.fillRect(p[0]-14*sc,p[1]-7*sc,28*sc,8*sc);seg([p[0],p[1]-8*sc],[p[0]+6*sc,p[1]-29*sc],'#5ed9f0',6*sc);seg([p[0]+6*sc,p[1]-29*sc],[p[0]+21*sc+reach,p[1]-23*sc],'#d9ff8e',5*sc);circ(p[0]+6*sc,p[1]-29*sc,4*sc,'#e8f7ff');circ(p[0]+21*sc+reach,p[1]-23*sc,4*sc,'#a8e8f1');textLabel('PICK ARM L'+(a.autoLevel||1),p[0],p[1]-40*sc,8,'#c6f8ff');}
else if(a.kind==='packbot'){ctx.fillStyle='#aa88f8';ctx.fillRect(p[0]-9*sc,p[1]-18*sc,18*sc,17*sc);circ(p[0],p[1]-23*sc,5,'#e7d8ff');textLabel('PACK-BOT',p[0],p[1]-32*sc,8,'#d5bbff');}
else if(dl313Crowded&&isHuman(a)&&dl312DrawCache.cameraTarget!=='agent:'+a.id){dl313CompactHuman(a,p,sc);}
else{dl98DetailedHuman(a,p,sc);}
if(['worker','picker','packer'].includes(a.kind)){
 if(!dl313Crowded||dl312DrawCache.cameraTarget==='agent:'+a.id){drawHumanHandling(a,p,sc*.68,handlingPose(a));dl311DrawWorkerCue(a,p,sc);}
}
if(a.carrying&&!['forklift','worker','picker','packer'].includes(a.kind)){const job=state.jobs.find(j=>j.id===a.work),carton=state.boxes.find(b=>b.id===job?.boxId),boxX=p[0]+4.5*sc,boxY=p[1]-14*sc;ctx.fillStyle=carton?boxColor(carton.qty,carton.unknown):'#edbd79';ctx.fillRect(boxX-5*sc,boxY,10*sc,9*sc);ctx.strokeStyle='#f5f9fd';ctx.lineWidth=Math.max(1,sc*.8);ctx.strokeRect(boxX-5*sc,boxY,10*sc,9*sc);}}
}
function drawPickingHandoffs(){
 if(!all('pick').length)return;
 const waiting=state.jobs.filter(j=>j.kind==='retrieve'&&j.flow===4&&j.step===2&&j.waitingCarrierId!=null);
 waiting.forEach((j,i)=>{
  const b=state.boxes.find(x=>x.id===j.waitingCartonId);
  if(!b)return;
  const pick=j.pickStation?stationPosition(j.pickStation):all('pick')[0];if(!pick)return;
  const p=proj(pick[0]+.28+(i%3)*.23,pick[1]+.36+Math.floor(i/3)*.2,12);
  ctx.fillStyle=boxColor(b.qty,b.unknown);
  ctx.fillRect(p[0]-7*camera.scale,p[1]-7*camera.scale,14*camera.scale,12*camera.scale);
  ctx.strokeStyle='#f6fcff';ctx.lineWidth=Math.max(1,camera.scale);ctx.strokeRect(p[0]-7*camera.scale,p[1]-7*camera.scale,14*camera.scale,12*camera.scale);
  textLabel(`${b.qty}/4 · PICKING`,p[0],p[1]-14*camera.scale,9,'#f8ffff',true);
 });
}
function drawConveyorBoxes(){
 for(const j of state.jobs){
  if(!((j.kind==='receive'&&j.conveyorActive)||j.beltActive))continue;
  const route=j.beltActive?j.beltRoute:j.conveyorRoute,progress=j.beltActive?j.beltProgress:j.conveyorProgress,i=Math.floor(progress),f=progress-i;
  const a=route[Math.min(i,route.length-1)],b=route[Math.min(i+1,route.length-1)];
  const p=proj(a[0]+.5+(b[0]-a[0])*f,a[1]+.5+(b[1]-a[1])*f,11);
  const w=6*camera.scale;const carton=state.boxes.find(b=>b.id===j.boxId);ctx.fillStyle=boxColor(carton?.qty||4,carton?.unknown);ctx.fillRect(p[0]-w,p[1]-w,2*w,2*w);
  ctx.strokeStyle='#fce6b8';ctx.strokeRect(p[0]-w,p[1]-w,2*w,2*w);
 }
}
function drawColorfulTruck(v){
 const [tx,ty]=vehiclePosition(v),[dx,dy]=v.dock.split(',').map(Number);
 const [nx,ny]=outwardNormal(wallSide(dx,dy));
 const bounce=v.phase!=='parked'&&window.DocklineGraphics?.effectsOn()?Math.sin(performance.now()/190+(Number(v.id)||0))*0.03:0;
 const reversing=v.phase==='arriving',departing=v.phase==='departing';
 // Longitudinal vector points from trailer toward the cab and exterior road.
 const at=(u,q,z=0)=>proj(tx+u*nx-q*ny,ty+u*ny+q*nx,z+bounce*20);
 const face=(a,b,c,d,col,edge)=>poly([a,b,c,d],col,edge||'#426574',.75);
 const box=(u0,u1,width,height,top,side1,side2)=>{
  const w=width/2;
  face(at(u0,-w,0),at(u1,-w,0),at(u1,-w,height),at(u0,-w,height),side1);
  face(at(u1,-w,0),at(u1,w,0),at(u1,w,height),at(u1,-w,height),side2);
  face(at(u0,-w,height),at(u1,-w,height),at(u1,w,height),at(u0,w,height),top);
  face(at(u0,w,0),at(u1,w,0),at(u1,w,height),at(u0,w,height),side1);
 };
 // Soft contact shadow projected onto the yard.
 poly([at(-1.28,-.5,.05),at(1.52,-.5,.05),at(1.52,.5,.05),at(-1.28,.5,.05)],'#122c3d66',null);
 const inbound=v.kind==='inbound';
 const loaded=inbound?state.boxes.filter(b=>b.deliveryId===v.deliveryId&&b.status==='truck').length:Math.max(0,Number(v.load)||0);
 const info=dockTaskInfo(v),doorOpen=(v.phase==='parked'&&(info.active||info.progress>0&&info.progress<1))?(.18+.22*(window.DocklineGraphics?.effectsOn?.()?(.5+.5*Math.sin(performance.now()/260+(Number(v.id)||0))):1)):0;
 const colors=['#f7c443','#f28e4b','#59c8b3','#c38bd9','#83bcf3','#ffdc65','#85d07c'];
 // Trailer with a brighter roof and boxed side panels.
 box(-1.30,.70,.9,28,'#51aeff','#1a73c9','#155d9e');
 face(at(-1.30,-.45,28),at(.7,-.45,28),at(.7,.45,28),at(-1.30,.45,28),'#7ac8ff','#d9efff');
 const count=Math.min(10,Math.ceil(loaded/3));
 for(let i=0;i<10;i++){
  const u=-1.22+i*.185,a=at(u,.46,5),b=at(u+.16,.46,5),c=at(u+.16,.46,21),d=at(u,.46,21);
  face(a,b,c,d,i<count?colors[(i+Math.abs(Number(v.id)||0))%colors.length]:'#2d8ed3','#287ab5');
  if(i<count){seg(at(u+.03,.468,18),at(u+.13,.468,18),'#fff6db',.8);seg(at(u+.03,.468,10),at(u+.13,.468,10),'#00000018',.4);}
 }
 for(let i=0;i<12;i++)seg(at(-1.25+i*.17,-.44,26),at(-1.25+i*.17,.44,26),'#a9dfff',.4);
 // Rear trailer doors open outward during active loading/unloading.
 const rearU=-1.31, hinge=.03, qMid=.0;
 if(doorOpen>0){
  poly([at(rearU,-.45,2),at(rearU,-.45-doorOpen,2),at(rearU,-.45-doorOpen,24),at(rearU,-.45,24)],'#8ec9f5','#4c89bd',.55);
  poly([at(rearU,.45,2),at(rearU,.45+doorOpen,2),at(rearU,.45+doorOpen,24),at(rearU,.45,24)],'#8ec9f5','#4c89bd',.55);
  if(info.active){for(let i=0;i<3;i++){const p=at(-1.08,-.18+i*.18,5+i*4);circ(p[0],p[1],1.1,'#f4f8dc');}}
 } else {
  face(at(rearU,-.45,2),at(rearU,.45,2),at(rearU,.45,24),at(rearU,-.45,24),'#93cdf6','#427fb2'); seg(at(rearU,0,2),at(rearU,0,24),'#d6eef9',.7);
 }
 // Separate cab with darker underbody and front lights.
 box(.70,1.44,.84,22,inbound?'#61779a':'#e5cb76',inbound?'#36475f':'#b99e48',inbound?'#253145':'#8f7a3e');
 face(at(.84,-.42,13),at(1.24,-.42,13),at(1.24,-.42,20),at(.84,-.42,20),'#7ec5e4','#d7f6ff');
 face(at(.78,.42,14),at(1.23,.42,14),at(1.23,.42,20),at(.78,.42,20),'#4f6780','#c0d0db');
 face(at(1.22,-.36,12),at(1.42,-.36,12),at(1.42,.36,12),at(1.22,.36,12),'#cad6db','#738b9d');
 seg(at(.72,-.47,6),at(1.37,-.47,6),'#aec7d4',2.4);
 seg(at(.72,.47,6),at(1.37,.47,6),'#7e95a5',1.6);
 for(const u of [-.94,.28,1.15])for(const q of [-.5,.5]){
  const wp=at(u,q,1.4);circ(wp[0],wp[1],5.5,'#1c2b36','#899ba7');circ(wp[0],wp[1],2.1,'#d4e3de');
  if(window.DocklineGraphics?.effectsOn?.()&&['arriving','departing'].includes(v.phase)){
   const angle=performance.now()/135+(Number(v.id)||0);const r=3.3*camera.scale;
   seg([wp[0]-r*Math.cos(angle),wp[1]-r*Math.sin(angle)],[wp[0]+r*Math.cos(angle),wp[1]+r*Math.sin(angle)],'#b9cbd2',.85);
  }
 }
 if(v.phase!=='parked'){for(const q of [-.29,.29]){const h=at(1.47,q,8);circ(h[0],h[1],1.9,'#fff2a2');if(window.DocklineGraphics?.effectsOn())circ(h[0]+2,h[1],4,'#fff4a230');}}
 if(v.phase==='parked'){const capacity=inbound?25:state.orders.find(o=>o.id===v.orderId)?.qty||25;
  const f=inbound?Math.min(1,(capacity-loaded)/Math.max(1,capacity)):Math.min(1,loaded/Math.max(1,capacity));seg(at(-1.2,.47,1),at(-1.2+1.9*f,.47,1),inbound?'#7de29e':'#d9ef77',3.4);
  if(info.active){const lp=at(-1.58,0,9);textLabel(info.mode,lp[0],lp[1],8,'#f8ffcf',true);} }
 if(window.DocklineGraphics?.effectsOn()&&v.phase!=='parked'){
  const e=at(-1.38,0,8);circ(e[0]-4,e[1],4.2,'#d7eefb22');
 }
 if(reversing){for(const q of [-.32,.32]){const l=at(-1.34,q,7);circ(l[0],l[1],2.1,(Math.sin(performance.now()/170+(q*10))>0?'#ff9184':'#6f2727'));}const guideA=at(-1.7,0,.3),guideB=at(-.1,0,.3);seg(guideA,guideB,'#ffe7a6',1.6);} 
 if(departing){for(const q of [-.32,.32]){const l=at(1.49,q,7);circ(l[0],l[1],1.8,'#fff2a2');}}
 const head=at(.18,0,42);dl98SelectedHalo('truck:'+v.id,at(0,0,0));dl98TruckLabel(v,head);
}
function drawVehicles(){
 for(const v of state.vehicles||[]){if(v.phase==='gone')continue;
  if(colorfulWarehouse()&&camera.mode==='iso'){drawColorfulTruck(v);continue;}
  const [x,y]=vehiclePosition(v);
  // Truck center is always outside the floor boundary, even at full dock.
  const p=proj(x,y,8),sc=camera.scale;
  const length=44*sc,thick=18*sc;
  ctx.save();ctx.translate(p[0],p[1]);
  ctx.fillStyle='#081520ba';ctx.fillRect(-length*.58,-thick*.12,length*1.2,thick*.9);
  ctx.fillStyle=v.kind==='inbound'?'#9dd6ef':'#bdf19a';
  ctx.fillRect(-length*.54,-thick*.65,length*.82,thick);
  ctx.fillStyle='#e3ba82';ctx.fillRect(length*.27,-thick*.5,length*.34,thick*.8);
  ctx.fillStyle='#29465b';ctx.fillRect(length*.35,-thick*.4,length*.13,thick*.3);
  ctx.fillStyle='#1b2732';for(const wx of [-length*.3,length*.39])for(const wy of [-thick*.1,thick*.35]){ctx.beginPath();ctx.arc(wx,wy,3.5*sc,0,Math.PI*2);ctx.fill();if(window.DocklineGraphics?.effectsOn()&&v.phase!=='parked'){let ang=performance.now()/95;ctx.strokeStyle='#9db6bb';ctx.lineWidth=1.2*sc;ctx.beginPath();ctx.moveTo(wx,wy);ctx.lineTo(wx+3.2*sc*Math.cos(ang),wy+3.2*sc*Math.sin(ang));ctx.stroke();}}if(window.DocklineGraphics?.effectsOn()&&v.phase!=='parked'){ctx.fillStyle='#f9e6a7';ctx.fillRect(length*.59,-thick*.4,3*sc,3*sc);ctx.fillRect(length*.59,thick*.28,3*sc,3*sc);}
  if(v.phase==='parked'){ctx.fillStyle='#c9f582';ctx.fillRect(-length*.48,thick*.55,length*.95*Math.min(1,(v.load||0)/(v.kind==='inbound'?25:state.orders.find(o=>o.id===v.orderId)?.qty||25)),3*sc);}
  if(v.phase==='parked'){
   const task=state.jobs.find(j=>(j.kind==='dockUnload'&&j.deliveryId===v.deliveryId)||(j.kind==='dockLoad'&&j.orderId===v.orderId));
   const handler=task&&state.agents.find(a=>a.work===task.id);
   if(handler){const f=(state.time%1),cx=length*.2+f*length*.2,cy=-thick*.85;
    ctx.fillStyle='#f9d18e';ctx.fillRect(cx,cy,8*sc,7*sc);
   }
  }
  ctx.restore();dl98TruckLabel(v,[p[0],p[1]-25*sc]);
  textLabel(v.phase.toUpperCase(),p[0],p[1]-13*sc,8,'#dbf4a1',true);
 }
}
function drawAuditActivity(){
 for(const j of state.auditJobs||[]){
  if(!j.station||j.station==='queued')continue;
  const [sx,sy]=j.station.split(',').map(Number),here=proj(sx+.5,sy+.5,20),ratio=j.phase==='processing'?cap(1-j.remaining/j.duration,0,1):0;
  circ(here[0],here[1],5+(Math.sin(performance.now()/250)*1.2),j.type==='tally'?'#b6e77e':'#92b9ff','#f5fdde');
  textLabel(j.phase==='collecting'?`ARRIVING ${j.delivered}/${j.ids.length}`:j.phase==='returning'?`RETURN ${j.returned}/${j.returnIds?.length||0}`:`${j.type.toUpperCase()} ${Math.round(ratio*100)}%`,here[0],here[1]-23*camera.scale,9,'#eaffce',true);
  const at=state.boxes.filter(b=>j.ids.includes(b.id)&&b.auditPosition==='station'&&b.status!=='depleted');
  at.forEach((b,i)=>{const q=proj(sx+.25+i%3*.22,sy+.25+Math.floor(i/3)*.2,8);ctx.fillStyle=b.unknown?'#15191f':boxColor(b.qty);ctx.fillRect(q[0]-4*camera.scale,q[1]-5*camera.scale,8*camera.scale,8*camera.scale);ctx.strokeStyle='#ecfdff';ctx.lineWidth=.7;ctx.strokeRect(q[0]-4*camera.scale,q[1]-5*camera.scale,8*camera.scale,8*camera.scale);});
 }
}
function drawIncidentOverlays(){
 const m=state.maintenance;if(!m?.incidents)return;
 for(const incident of m.incidents){if(incident.status==='resolved')continue;
  let x,y,tag;
  if(incident.kind==='robot'||incident.kind==='congestion'){
   const id=Number(incident.key.split(':')[1]),robot=state.agents.find(a=>a.id===id);
   if(!robot)continue;x=robot.x;y=robot.y;tag=incident.kind==='robot'?'⚠ OFFLINE':'⚠ GRIDLOCK';
  }else if(incident.kind==='conveyor'){
   const pos=incident.key.slice(9).split(',').map(Number);[x,y]=pos;tag='⚠ JAM';
  }else continue;
  const pos=proj(x+.5,y+.5,incident.kind==='conveyor'?11:22);
  circ(pos[0],pos[1],Math.max(6,12*camera.scale),'#e9544d66');
  textLabel(tag,pos[0],pos[1]-14*camera.scale,9,'#ffada4',true);
 }
}
function draw(){
 if(window.DocklineArchitecture?.drawUpper({ctx,camera,state,proj})){window.DocklineGraphics?.paint({ctx,camera,state,proj,siteId:activeSiteId,clockHour:state.time/HOUR});return;}
 ctx.setTransform(camera.dpr,0,0,camera.dpr,0,0);ctx.clearRect(0,0,camera.W,camera.H);ctx.fillStyle='#102533';ctx.fillRect(0,0,camera.W,camera.H);
 const decor={ctx,camera,state,proj};
 window.DocklineCampus?.backdrop(decor);
 drawTruckYard();drawTiles();window.DocklineCampus?.surface(decor,selected);window.DocklineDecor?.ground?.(decor);
 drawExteriorWalls();window.DocklineDecor?.wallDetail?.(decor);
 drawStations();window.DocklineDecor?.props?.(decor);
 drawWorkplaceFacilities();drawInterior();drawInteriorProps();dl99DrawMachineAnimations();drawAuditActivity();drawPatrols();drawVehicles();drawDockActivityCues();dl330DrawOverlay();drawConveyorBoxes();window.DocklineConveyor219?.drawAll?.({ctx,camera,proj,state});window.DocklineThroughput220?.drawMap?.({ctx,camera,proj,state,siteId:activeSiteId});window.DocklineRouter221?.drawPreview?.({ctx,camera,proj,state,siteId:activeSiteId});window.DocklineBalancer222?.drawPreview?.({ctx,camera,proj,state,siteId:activeSiteId});window.DocklineMerge223?.drawMap?.({ctx,camera,proj,state,siteId:activeSiteId});window.DocklineEquipment229?.drawMap?.({ctx,camera,proj,state});window.DocklineParts231?.drawMap?.({ctx,camera,proj,state});window.DocklineService230?.drawMap?.({ctx,camera,proj,state});window.DocklineHandover237?.drawMap?.({ctx,camera,proj,state});drawPickingHandoffs();drawAgents();dl310DrawRoute();qc260Draw({ctx,camera,proj});qc2610Draw({ctx,camera,proj});window.DocklineLiving217?.drawGroundHandoffs?.({ctx,camera,proj,state});window.DocklineCoop218?.drawGround?.({ctx,camera,proj,state});drawWarehouseHandoffs();drawIncidentOverlays();dl99DrawJourney();dl201DrawStationOverlay();drawDetailedWarehouseRoof();window.DocklineRecommendations202?.drawMapMarkers?.({ctx,camera,proj,siteId:activeSiteId});window.DocklineLayout203?.drawPreview?.({ctx,camera,proj,siteId:activeSiteId});window.DocklineBlueprint204?.drawPreview?.({ctx,camera,proj,siteId:activeSiteId});window.DocklineWizard207?.drawPreview?.({ctx,camera,proj,siteId:activeSiteId});window.DocklineVertical?.drawGround?.({ctx,camera,proj});window.DocklineGraphics?.paint({ctx,camera,state,proj,siteId:activeSiteId,clockHour:state.time/HOUR});
 window.DocklineCampus?.labels(decor,dl200RoofMode);
}
function drawMinimap(){if(window.DocklineArchitecture?.drawMinimap({canvas:mini,ctx:mc,state}))return;let W=mini.width,H=mini.height,sz=Math.min((W-14)/state.w,(H-14)/state.h),ox=(W-state.w*sz)/2,oy=(H-state.h*sz)/2;mc.fillStyle='#0b1b28';mc.fillRect(0,0,W,H);for(let y=0;y<state.h;y++)for(let x=0;x<state.w;x++){let t=tile(x,y);mc.fillStyle=interiorSolid(x,y)?'#cad3c2':interiorRoomAt(x,y)?'#436c72':{rack:'#6a91b7',road:'#3f809b',conveyor:'#b788be',forkdrop:'#b4cb61',sort:'#55c8cf',pick:'#4bc6b7',pack:'#e3ad68',inbound:'#69c8ed',outbound:'#87d2a4',charge:'#e4bc7b',tally:'#b6e77e',inventory:'#92b9ff',floor:'#193342'}[t]||'#193342';mc.fillRect(ox+x*sz,oy+y*sz,Math.max(1,sz-.3),Math.max(1,sz-.3));}for(const a of state.agents){mc.fillStyle=a.kind==='lift'?'#ffad62':a.kind==='agv'?'#d5f47f':'#fff';mc.fillRect(ox+(a.x+.5)*sz-1.5,oy+(a.y+.5)*sz-1.5,3,3);}for(const i of qc260Inspectors()){if(!Number.isFinite(i.x)||!Number.isFinite(i.y))continue;mc.fillStyle='#f0c968';mc.fillRect(ox+(i.x+.5)*sz-2,oy+(i.y+.5)*sz-2,4,4);}}
function mouseTile(e){let r=cv.getBoundingClientRect(),p=unproj(e.clientX-r.left,e.clientY-r.top),x=Math.floor(p[0]),y=Math.floor(p[1]);return inside(x,y)?[x,y]:null;}
let dragging=false,panning=false,start=null,prevPaint='';
function bind(){dl98Bind();dl99Bind();window.DocklineTouch?.attach(cv,{
 getZoom:()=>camera.scale,
 screenToWorld:(x,y)=>unproj(x,y),
 setZoomAnchored:(z,world,x,y)=>{
  camera.scale=cap(z,.23,4.6);
  const projected=proj(...world);camera.ox+=x-projected[0];camera.oy+=y-projected[1];
 },
 pan:(dx,dy)=>{dl98StopFollowing();dl99StopFollowing();window.DocklineGraphics?.manualCamera();camera.ox+=dx;camera.oy+=dy;},
 zoomAt:(factor,x,y)=>zoom(factor,x,y),
 tap:(x,y)=>{
  const r=cv.getBoundingClientRect(),pos=unproj(x,y),tx=Math.floor(pos[0]),ty=Math.floor(pos[1]);
  if(state.tool==='inspect'&&window.DocklineV349?.tap?.(r.left+x,r.top+y))return;
  if(!inside(tx,ty))return;
  if(state.tool==='inspect'){if(!window.DocklineArchitecture?.select(tx,ty)){selected=[tx,ty];selectedLevel=1;selectedColumn=2;render();}}
  else paint(tx,ty); // One validated touch tap, never pointer-down or dragging.
 },
 canDoubleTap:()=>state.tool==='inspect',changed:()=>{}
 });cv.addEventListener('contextmenu',e=>e.preventDefault());cv.addEventListener('pointerdown',e=>{dl98StopFollowing();dl99StopFollowing();if(e.button!==0&&e.button!==2)return;dragging=true;panning=e.button===2||e.shiftKey||state.tool==='inspect';start={clientX:e.clientX,clientY:e.clientY,ox:camera.ox,oy:camera.oy,moved:false};prevPaint='';cv.setPointerCapture(e.pointerId);if(!panning){let p=mouseTile(e);if(p){prevPaint=K(...p);paint(...p);}}});cv.addEventListener('pointermove',e=>{if(state.tool.startsWith('interior:')||state.tool.startsWith('architecture:'))interiorGhost=mouseTile(e);window.DocklineArchitecture?.setGhost(mouseTile(e));if(!dragging)return;if(panning){if(Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)>6){start.moved=true;window.DocklineGraphics?.manualCamera();}camera.ox=start.ox+(e.clientX-start.clientX);camera.oy=start.oy+(e.clientY-start.clientY);}else{let p=mouseTile(e);if(p&&prevPaint!==K(...p)&&!state.tool.startsWith('interior:')){prevPaint=K(...p);paint(...p);}}});cv.addEventListener('pointerup',e=>{if(dragging&&panning&&!start.moved&&state.tool==='inspect'&&e.button===0){let claimed=window.DocklineV349?.tap?.(e.clientX,e.clientY),p=claimed?null:mouseTile(e);if(p&&!window.DocklineV351?.rackTap?.(...p)&&!window.DocklineArchitecture?.select(...p)){selected=p;selectedLevel=1;selectedColumn=2;render();}}dragging=false;});
 // Native canvas gestures handle touch. Clear legacy mouse-drag state when a
 // pointer disappears so a later tap cannot inherit a stale drag.
 cv.addEventListener('pointercancel',()=>{dragging=false;panning=false;start=null;prevPaint='';});
 cv.addEventListener('lostpointercapture',()=>{dragging=false;panning=false;start=null;prevPaint='';});cv.addEventListener('wheel',e=>{dl98StopFollowing();dl99StopFollowing();window.DocklineGraphics?.manualCamera();e.preventDefault();let r=cv.getBoundingClientRect();zoom(e.deltaY<0?1.13:.88,e.clientX-r.left,e.clientY-r.top);},{passive:false});mini.addEventListener('click',e=>{let r=mini.getBoundingClientRect(),sz=Math.min((mini.width-14)/state.w,(mini.height-14)/state.h),ox=(mini.width-state.w*sz)/2,oy=(mini.height-state.h*sz)/2,x=((e.clientX-r.left)/r.width*mini.width-ox)/sz,y=((e.clientY-r.top)/r.height*mini.height-oy)/sz;center(cap(x,0,state.w),cap(y,0,state.h));});
$('siteSelect').onchange=e=>switchSite(+e.target.value);$('fit').onclick=()=>{dl98StopFollowing();dl99StopFollowing();fitCamera();};$('plus').onclick=()=>zoom(1.22);$('minus').onclick=()=>zoom(.82);$('findAgv').onclick=()=>{const a=state.agents.find(a=>a.kind==='agv');if(a){center(a.x+.5,a.y+.5);camera.scale=Math.max(camera.scale,.9);}};$('findTruck').onclick=()=>{const v=state.vehicles.find(v=>v.phase==='parked')||state.vehicles.find(v=>v.phase==='arriving')||state.vehicles.find(v=>v.phase==='departing')||state.vehicles.find(v=>v.phase==='queued');if(!v){const supplier=(window.DocklineParts231?.db?.(state)?.orders||[]).find(o=>o.supplier&&o.bay&&['approaching-bay','unloading','putaway','needs-stockroom'].includes(o.state));if(supplier){camera.scale=Math.max(camera.scale,1.1);center(supplier.bay[0],supplier.bay[1]);return toast('Camera focused on supplier truck #'+supplier.id);}return toast('No truck currently in the yard. Accept an inbound offer.',true);}const [x,y]=v.dock.split(',').map(Number);camera.scale=Math.max(camera.scale,1.1);center(...vehiclePosition(v));toast('Camera focused on '+v.kind+' truck #'+v.id);};$('view').onclick=()=>{camera.mode=camera.mode==='iso'?'top':'iso';fitCamera();};$('expand').onclick=()=>facilityBuild('expand');$('run').onclick=startStop;$('speed').onclick=()=>{if(dl369FastForwardBusy||dl369ImportBusy)return;const speeds=[.5,1,2,4];state.speed=speeds[(speeds.indexOf(state.speed)+1)%speeds.length];save();render();};$('hour').onclick=()=>fastForward(HOUR-(state.time%HOUR)+.01);$('day').onclick=()=>fastForward(Math.max(.01,SHIFT-state.time+.01));
$('autoAssign').onclick=autoAssign;$('tabInspect').onclick=()=>{changeTool('inspect');toast('Click any storage rack on the floor.');};$('dlRoofToggle')?.addEventListener('click',dl200RoofCycle);$('dlFlowToggle')?.addEventListener('click',dl201FlowToggle);document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>changeTab(b.dataset.tab));$('export').onclick=()=>{const blob=new Blob([JSON.stringify(exportCompany(),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Dockline_Storage_Day_'+state.day+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);};$('import').onclick=()=>$('saveFile').click();$('saveFile').onchange=async(e)=>{const f=e.target.files[0];if(!f)return;if(dl369FastForwardBusy||dl369ImportBusy){e.target.value='';toast('Finish the current operation before importing.',true);return;}dl369ImportBusy=true;try{const s=JSON.parse(await f.text());if(!validate(s))throw Error('Invalid v5 save file');state=importCompany(s);window.DocklineArchitecture?.resetView();refreshTrucks();state.putawayMode=state.putawayMode||'balanced';state.assignmentCounter=Number.isInteger(state.assignmentCounter)?state.assignmentCounter:0;state.running=false;selected=null;selectedBoxId=null;fitCamera();window.DocklineWorld?.sync();save();render();window.DocklineTutorial?.resetForNewCompany?.();toast('Warehouse save imported; item quantities migrated if required');}catch(err){toast('Import failed: '+err.message,true);}finally{dl369ImportBusy=false;e.target.value='';}};$('reset').onclick=()=>{if(dl369FastForwardBusy||dl369ImportBusy)return;if(confirm('Start a NEW company? This overwrites your current browser save.')){fresh();window.DocklineArchitecture?.resetView();ensureStationControl(state);multiSiteStates=new Map([[1,state]]);activeSiteId=1;sharedRun=false;selected=null;selectedBoxId=null;window.DocklineWorld?.sync(true);window.DocklineContracts?.reset();fitCamera();save();render();window.DocklineTutorial?.resetForNewCompany?.();}};}
// Keep simulation ticks independent of canvas pacing. The atlas covers the whole floor.
let lastWarehousePaint=-Infinity;
function frame(now){let dt=Math.min((now-last)/1000,.08);last=now;if(sharedRun)advanceCompany(dt*state.speed);window.DocklineGraphics?.update({dt,now,camera,state,proj,siteId:activeSiteId,vehiclePosition});dl98CameraTick();dl99CameraTick();if(now-lastUI>500){window.DocklineFinance?.reconcile();renderFlowStats();$('clock').textContent=shiftClock();$('statDay').textContent=String(state.day).padStart(2,'0')+' · '+clockTime();$('statPayroll').textContent=MONEY(staffExpenseRate()+qc260HoursRate());$('run').textContent=state.running?'Ⅱ Pause warehouse':'▶ Start warehouse';$('speed').textContent=`Speed ${state.speed}×`;{const sum=storageSummary();$('statStored').textContent=sum.occupied;$('statItems').textContent=storedUnits();$('statSlots').textContent=sum.empty+' / '+sum.total;}$('statCash').textContent=MONEY(state.cash);{const c=stockColorCounts();const badge=$('liveColorCounts');if(badge)badge.textContent=` · ${c[4]} green · ${c[3]} blue · ${c[2]} yellow · ${c[1]} red · ${c.unknown} black`;}updateLiftBadge();if(!$('fleetPane').classList.contains('hidden')&&now-lastFleetUI>2500&&!$('fleetCards').matches(':hover')&&!$('fleetPane').contains(document.activeElement)){renderFleet();window.DocklineI18n?.translateNow($('fleetPane'));lastFleetUI=now;}if(!$('workersPane').classList.contains('hidden')&&now-lastTaskUI>1300){if(!$('workersPane').contains(document.activeElement))renderWorkers();else dl310Render();lastTaskUI=now;}if(!$('tasksPane').classList.contains('hidden')&&now-lastTaskUI>1000&&!$('tasksPane').contains(document.activeElement)){renderTasks();window.DocklineI18n?.translateNow($('tasksPane'));lastTaskUI=now;}if(!$('dispatchPane').classList.contains('hidden')&&now-lastFleetUI>1100&&!$('dispatchPane').contains(document.activeElement)){renderPickingStatus();window.DocklineI18n?.translateNow($('dispatchPane'));lastFleetUI=now;}if(!$('storagePane').classList.contains('hidden')&&now-lastStorageUI>1300&&!$('storagePane').contains(document.activeElement)){renderStorage();window.DocklineI18n?.translateNow($('storagePane'));if(selected&&tile(...selected)==='rack')renderSelection();lastStorageUI=now;}window.DocklineI18n?.syncLive();lastUI=now;}if(state.running&&now-lastTaskUI>1600&&!$('receivePane').classList.contains('hidden')&&!$('receivePane').contains(document.activeElement)){renderReceiving();window.DocklineI18n?.translateNow($('receivePane'));lastTaskUI=now;}if(state.running&&now-lastStorageUI>1900&&!$('dispatchPane').classList.contains('hidden')&&!$('dispatchPane').matches(':focus-within')){renderDispatch();window.DocklineI18n?.translateNow($('dispatchPane'));lastStorageUI=now;}if(state.running&&now-lastAutoSave>10000){save();lastAutoSave=now;}if(!document.hidden&&!document.body.classList.contains('ft-atlas')&&now-lastWarehousePaint>=(state.running?16:45)){
 lastWarehousePaint=now;draw();drawMinimap();
}requestAnimationFrame(frame);}
function worldCreateOrder(destinationId,sku,qty,sourceSiteId=activeSiteId,crossFulfillment=false){
 // Accept a complete SKU manifest; source stock is reserved by takeOrder's existing physical allocator.
 const raw=Array.isArray(sku)?sku:[{sku,qty}],combined=new Map();
 for(const line of raw){const q=Number(line.qty);if(!PRODUCTS[line.sku]||!Number.isInteger(q)||q<1)return {ok:false,error:'Every manifest line needs a valid product and a positive integer quantity.'};combined.set(line.sku,(combined.get(line.sku)||0)+q);}
 const lines=[...combined].map(([sku,qty])=>({sku,qty}));
 const total=lines.reduce((n,l)=>n+l.qty,0);
 if(!lines.length||total>100)return {ok:false,error:'Each shipment requires 1–100 items in total.'};
 const stocks=stockBySku();
 if(lines.some(l=>(stocks[l.sku]||0)<l.qty))return {ok:false,error:'Not enough physically stored, unreserved items for every product.'};
 if(!all('outbound').length)return {ok:false,error:'Source warehouse needs an outbound truck dock.'};
 const o={id:state.nextId++,lines,qty:total,shipped:0,fee:crossFulfillment?total*980+240:0,due:state.day+5,pickHours:crossFulfillment?8:16,packHours:crossFulfillment?16:36};
 state.outOffers.push(o);takeOrder(o.id);
 const active=state.orders.find(x=>x.id===o.id);
 if(!active){state.outOffers=state.outOffers.filter(x=>x.id!==o.id);return {ok:false,error:'Unable to reserve the full physical picking manifest.'};}
 active.worldDestination=destinationId;active.worldSource=sourceSiteId;
 if(crossFulfillment){active.crossPackSiteId=destinationId;active.crossCompletedAt=null;active.crossLoaded=0;}
 log('Regional dispatch booked',`${total} items across ${lines.length} products assigned to Site #${destinationId}. Picking, packing and truck loading required.`);
 save();render();return {ok:true,id:o.id,qty:total,lines};
}
window.DocklineCamera198={select:(target)=>{dl98Target=target;return dl98Focus(false);},follow:(on)=>{dl98Following=!!on;dl98Refresh(true);},state:()=>({target:dl98Target,following:dl98Following,labels:dl98LabelMode}),getTarget:dl98TargetWorld,focus:dl98Focus,refresh:dl98Refresh};
window.DocklinePackage199={select:(id)=>{dl99Auto=false;dl99Target=String(id).startsWith('box:')?String(id):`box:${id}`;return dl99Focus(false);},follow:(on)=>{dl99Following=!!on;dl99Refresh(true);},state:()=>({target:dl99Target,following:dl99Following,auto:dl99Auto}),getTarget:dl99TargetWorld,refresh:dl99Refresh};
// v2.5.0: Player takeover is a reservation of an existing native job and
// existing physical forklift. One cargo settlement gateway; no shadow stock.
function fork250Pallets(){return window.DocklineSupplier234?.data?.(state)?.pallets||[];}
function fork250Parts(){return window.DocklineParts231?.db?.(state);}
function fork250Point(p){return Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)?p.map(Math.round):null;}
function fork250JobSpec(j){
 if(!j||j.agentId!=null)return null;
 if(j.kind==='dockUnload'){
  const leg=makeDockAction(j,'forklift');return leg?.dropReserve>0?{id:j.id,type:'inbound',from:leg.from,to:leg.to,qty:leg.dropReserve,
   dropPoint:leg.dropPoint,description:'Inbound carton batch'}:null;
 }
 if(j.kind!=='supplierPallet')return null;
 const parts=fork250Parts(),p=fork250Pallets().find(p=>p.id===j.palletId),o=parts?.orders?.find(o=>o.id===j.orderId&&o.supplier);
 if(!p||!o||o.state==='delivered'||o.state==='failed')return null;
 if(j.stage==='unload'&&p.status!=='truck'||j.stage==='putaway'&&p.status!=='staged')return null;
 const from=fork250Point(p.pos||o.bay),dp=parts?.depots?.find(d=>d.id===o.depotId);
 const to=fork250Point(j.stage==='unload'?(j.to||window.DocklineTraffic235?.stageTile?.(state,o.bay,p.id,j.id)):dp?.pos);
 if(!from||!to)return null;
 if(j.stage==='unload'&&fork250Pallets().some(x=>x!==p&&x.status==='staged'&&x.pos?.[0]===to[0]&&x.pos?.[1]===to[1]))return null;
 return {id:j.id,type:'supplier',stage:j.stage,from,to,qty:1,description:'Supplier pallet '+j.stage};
}
function fork250List(){return state.jobs.map(fork250JobSpec).filter(Boolean);}
// v2.5.6: read-only operational board. This is a projection of the original
// jobs, vehicles, pallets, agents and path checks. It must NEVER reserve an
// agent, change a job phase, create stock, alter cash or persist a save.
function fork256Board(){
 const own=fork250Active();
 const specs=new Map(fork250List().map(x=>[x.id,x]));
 const forklifts=state.agents.filter(a=>a.kind==='forklift');
 const idle=forklifts.filter(a=>!a.work&&!a.trafficYield&&!a.traffic235Yield&&!a.manual250&&staffAvailable(a));
 const partOrders=fork250Parts()?.orders||[],pallets=fork250Pallets();
 const rows=[];
 for(const j of state.jobs){
  if(j.kind!=='dockUnload'&&j.kind!=='supplierPallet')continue;
  const type=j.kind==='dockUnload'?'inbound':'supplier',spec=specs.get(j.id);
  const p=type==='supplier'?pallets.find(p=>p.id===j.palletId):null;
  const o=type==='supplier'?partOrders.find(o=>o.id===j.orderId):null;
  const d=type==='inbound'?state.deliveries.find(d=>d.id===j.deliveryId):null;
  const truck=type==='inbound'?vehicleFor('inbound',j.deliveryId):null;
  const depot=type==='supplier'?fork250Parts()?.depots?.find(v=>v.id===o?.depotId):null;
  const from=spec?.from||fork250Point(type==='supplier'?(p?.pos||o?.bay):d?.dock?.split(',').map(Number));
  const to=spec?.to||fork250Point(type==='supplier'?(j.stage==='unload'?j.to:depot?.pos):j.to);
  const qty=spec?.qty||(type==='supplier'?1:Math.min(10,d?deliveryBoxes(d).filter(b=>b.status==='truck').length:0));
  let reason='ready',vehicleId=null,approach=null,delivery=null;
  if(j.agentId!=null){reason=own?.job.id===j.id?'manual':'assigned';vehicleId=j.agentId;}
  else if(type==='supplier'&&(!p||!o||['delivered','failed'].includes(o.state)))reason='cargo-unavailable';
  else if(type==='supplier'&&((j.stage==='unload'&&p.status!=='truck')||(j.stage==='putaway'&&p.status!=='staged')))reason='cargo-unavailable';
  else if(type==='inbound'&&(!d||!truck||truck.phase!=='parked'||d.step!=='unloading'))reason='truck-not-ready';
  else if(!spec)reason=type==='inbound'?'drop-unavailable':'storage-unavailable';
  else if(own)reason='finish-current';
  else if(!idle.length)reason='no-forklift';
  else{
   delivery=path(spec.from,spec.to,'forklift');
   if(!delivery?.length)reason='delivery-route';
   else{
    for(const a of idle){const route=path([a.x,a.y],spec.from,'forklift');if(route?.length&&(!approach||route.length<approach.length)){
      approach=route;vehicleId=a.id;
    }}
    if(!approach)reason='pickup-route';
   }
  }
  const base=from&&to?Math.abs(to[0]-from[0])+Math.abs(to[1]-from[1]):null;
  const length=(delivery?.length||0)+(approach?.length||0) || (base===null?null:base+1);
  const difficulty=length===null?'unknown':length<=12?'easy':length<=26?'moderate':'advanced';
  // Priority is only display ordering, never a replacement for native dispatch.
  const priority=(type==='inbound'&&truck?.phase==='parked')||Number(j.blocked||0)>=3?'high':type==='supplier'&&j.stage==='putaway'?'normal':'low';
  rows.push({id:j.id,type,stage:j.stage||'unload',from:from?[...from]:null,to:to?[...to]:null,
   qty,siteId:activeSiteId,reason,claimable:reason==='ready',priority,difficulty,
   distance:length,pickupDistance:approach?approach.length-1:null,vehicleId,
   nativePhase:String(j.phase||'queued'),blockedCount:Number(j.blocked)||0});
 }
 return {siteId:activeSiteId,rows,ready:rows.filter(r=>r.claimable).length,
  blocked:rows.filter(r=>!r.claimable).length,idleForklifts:idle.length,totalForklifts:forklifts.length,
  activeJobId:own?.job.id||null};
}
function fork250Active(){
 for(const a of state.agents.filter(a=>a.kind==='forklift'&&a.manual250)){
  const m=a.manual250,j=state.jobs.find(j=>j.id===m.jobId&&j.agentId===a.id&&a.work===j.id);
  if(j)return {agent:a,job:j,manual:m};
  // Recover a stale reservation from a partially migrated save; never re-create stock.
  if(!j){a.manual250=null;if(!state.jobs.some(q=>q.id===a.work)){a.work=null;a.carrying=false;a.phase='idle';a.route=[];}}
 }
 return null;
}
function fork250Claim(jobId){
 if(fork250Active())return {ok:false,reason:'Finish or release current job'};
 const spec=fork250List().find(j=>j.id===Number(jobId));if(!spec)return {ok:false,reason:'Native job is not claimable'};
 const j=state.jobs.find(j=>j.id===spec.id);
 const candidates=state.agents.filter(a=>a.kind==='forklift'&&!a.work&&!a.trafficYield&&!a.traffic235Yield&&!a.manual250&&staffAvailable(a))
  .map(a=>({a,route:path([a.x,a.y],spec.from,'forklift')})).filter(x=>x.route?.length).sort((a,b)=>a.route.length-b.route.length);
 const chosen=candidates[0];if(!chosen)return {ok:false,reason:'No idle forklift can reach pickup'};
 if(!path(spec.from,spec.to,'forklift'))return {ok:false,reason:'No safe route from pickup to destination'};
 const a=chosen.a;
 // All checks before reservation: failed claims must not touch the original job.
 j.agentId=a.id;j.activeRole='forklift';j.phase='manual250';j.from=[...spec.from];j.to=[...spec.to];j.route=[];
 if(spec.type==='inbound'){j.dropPoint=spec.dropPoint;j.dropReserved=spec.qty;}
 else{j.kindAgent='forklift';j.elapsed=0;}
 a.work=j.id;a.route=[];a.phase='manual250';a.carrying=false;a.from=[...spec.from];a.to=[...spec.to];a.wait=0;
 a.trafficTile=null;a.manual250={jobId:j.id,type:spec.type,stage:spec.stage||null,from:[...spec.from],to:[...spec.to],
  carrying:false,forkHeight:0,heading:0,steps:0,siteId:activeSiteId,precision254:false,loadCenter254:100};
 save();return {ok:true,job:spec};
}
function fork250SafeTile(a,m,target){
 if(!inside(...target)||interiorSolid(...target))return false;
 if(tile(...target)==='rack'||tile(...target)==='conveyor')return false;
 // Exterior truck doors are valid work tiles; ordinary outer walls are not.
 if(wallTile(...target)&&!(target[0]===m.from[0]&&target[1]===m.from[1]||target[0]===m.to[0]&&target[1]===m.to[1]))return false;
 if(!path([a.x,a.y],target,'forklift'))return false;
 if(state.agents.some(other=>other.id!==a.id&&Math.hypot(other.x-target[0],other.y-target[1])<.78))return false;
 const dp=fork250Parts()?.depots||[];
 const pallet=fork250Pallets().some(p=>p.status==='staged'&&p.pos?.[0]===target[0]&&p.pos?.[1]===target[1]
  &&!(m.type==='supplier'&&!m.carrying&&p.id===state.jobs.find(j=>j.id===m.jobId)?.palletId));
 if(pallet&&!dp.some(d=>d.pos?.[0]===target[0]&&d.pos?.[1]===target[1]))return false;
 if(window.DocklineTraffic235?.permit&&!window.DocklineTraffic235.permit(state,a,target,.05,true))return false;
 return true;
}
function fork250Move(dx,dy){const x=fork250Active();if(!x)return {ok:false,reason:'No active job'};
 const {agent:a,manual:m}=x;dx=Math.trunc(Number(dx)||0);dy=Math.trunc(Number(dy)||0);
 if(Math.abs(dx)+Math.abs(dy)!==1)return {ok:false,reason:'Move one tile per command'};
 if(m.forkHeight>1)return {ok:false,reason:'Lower forks before travelling'};
 const target=[Math.round(a.x)+dx,Math.round(a.y)+dy];
 if(m.type==='supplier'&&m.carrying){const p=fork250Pallets().find(p=>p.id===x.job.palletId);
  if(!p||p.status!=='carried'||p.carrierId!==a.id)return {ok:false,reason:'Pallet custody changed'};}
 if(!fork250SafeTile(a,m,target))return {ok:false,reason:'Blocked wall, rack, pallet or vehicle'};
 // Legacy one-tile API intentionally stays compatible with old tests/saves.
 // The new continuous-driving UI always enables precision inspection.
 m.precision254=false;
 a.x=target[0];a.y=target[1];a.trafficTile=null;m.heading=Math.atan2(dy,dx);m.steps++;
 // Legacy tile commands remain supported by v2.5.0 saves and automation tests.
 if(m.drive251){m.drive251.x=a.x;m.drive251.y=a.y;m.drive251.angle=m.heading;m.drive251.speed=0;m.drive251.steer=0;}
 if(m.type==='supplier'&&m.carrying){const p=fork250Pallets().find(p=>p.id===x.job.palletId);p.pos=[a.x,a.y];}
 save();return {ok:true,position:target};
}
// v2.5.1 continuous low-speed movement uses a physical pose stored on the
// existing claimed forklift, never a second vehicle or inventory ledger.
function fork251Pose(a,m){
 const P=window.DocklineForkliftPhysics251;
 if(!P)return null;
 const v=m.drive251;
 if(!v||![v.x,v.y,v.angle,v.speed,v.steer].every(Number.isFinite))m.drive251=P.initial(a.x,a.y,m.heading||0);
 return m.drive251;
}
function fork251Settings(){
 if(!state.forklift251Settings||typeof state.forklift251Settings!=='object')state.forklift251Settings={assist:true};
 state.forklift251Settings.assist=state.forklift251Settings.assist!==false;
 return state.forklift251Settings;
}
function fork251Assist(value){const s=fork251Settings();if(typeof value==='boolean'){s.assist=value;save();}return {...s};}
function fork251CanOccupy(a,m,x,y,angle,reference=null,ignoreTraffic=false){
 if(!Number.isFinite(x)||!Number.isFinite(y))return false;
 // Footprint is smaller than the tile, but each swept substep and a pair of
 // front/rear checks are tested against geometry and live vehicle locations.
 // Route planner and actual driving share one physical footprint. Carrying a
 // supplier pallet increases the clearance envelope, never reduces it.
 const radius=m.carrying?.30:.25;
 const facing=[[0,0],[Math.cos(angle)*.18,Math.sin(angle)*.18],[-Math.cos(angle)*.18,-Math.sin(angle)*.18]];
 const isBlocked=(cx,cy)=>{
  const minx=Math.floor(cx-.5-radius),maxx=Math.ceil(cx+.5+radius),miny=Math.floor(cy-.5-radius),maxy=Math.ceil(cy+.5+radius);
  for(let yy=miny;yy<=maxy;yy++)for(let xx=minx;xx<=maxx;xx++){
   // Circle-to-occupied-cell test; outside walls are actual obstacles, while
   // validated exterior dock doors remain legal pickup/delivery surfaces.
   const bx=Math.max(xx-.5,Math.min(cx,xx+.5)),by=Math.max(yy-.5,Math.min(cy,yy+.5));
   if((cx-bx)**2+(cy-by)**2>radius*radius)continue;
   if(!inside(xx,yy))return true;
   if(interiorSolid(xx,yy)||['rack','conveyor'].includes(tile(xx,yy)))return true;
   if(wallTile(xx,yy)&&!([m.from,m.to].some(p=>p&&p[0]===xx&&p[1]===yy)))return true;
  }
  return false;
 };
 if(facing.some(v=>isBlocked(x+v[0],y+v[1])))return false;
 if(!ignoreTraffic&&state.agents.some(o=>o.id!==a.id&&Math.hypot(o.x-x,o.y-y)<(m.carrying?.83:.76)))return false;
 if(fork250Pallets().some(p=>p.status==='staged'&&Array.isArray(p.pos)&&
  !(m.type==='supplier'&&!m.carrying&&state.jobs.find(j=>j.id===m.jobId)?.palletId===p.id)&&
  Math.hypot(p.pos[0]-x,p.pos[1]-y)<.62))return false;
 const old=[Math.round(reference?.[0]??a.x),Math.round(reference?.[1]??a.y)],dest=[Math.round(x),Math.round(y)];
 if(old[0]!==dest[0]||old[1]!==dest[1]){
  // Never cross a grid diagonal in one jump: each new cell must be reachable
  // directly under existing native forklift traversability/traffic rules.
  if(Math.abs(old[0]-dest[0])+Math.abs(old[1]-dest[1])>1)return false;
  const route=path(old,dest,'forklift');if(!route||route.length!==2)return false;
  if(!ignoreTraffic&&window.DocklineTraffic235?.permit&&!window.DocklineTraffic235.permit(state,a,dest,0,true))return false;
 }
 return true;
}
// v2.5.4: compute legal cardinal pallet entry bearings from actual native
// forklift access geometry.  Assessment is read-only; settlement remains in
// fork250Pickup/fork250Drop and the original supplier/dock gateways.
function fork254Alignment(){
 const x=fork250Active(),A=window.DocklineForkliftAlignment254;if(!x||!A)return null;
 const {agent:a,manual:m}=x,goal=m.carrying?m.to:m.from;
 const faces=[];
 for(const d of A.CARDINAL){
  const behind=[goal[0]-d.dx,goal[1]-d.dy];
  if(!inside(...behind)||interiorSolid(...behind)||['rack','conveyor'].includes(tile(...behind)))continue;
  if(wallTile(...behind)&&!([m.from,m.to].some(p=>p[0]===behind[0]&&p[1]===behind[1])))continue;
  if(path(behind,goal,'forklift')?.length===2)faces.push(d.a);
 }
 // At special dock doors, a physical approach may be represented by a
 // delivery endpoint rather than a normal floor tile. Never allow a missing
 // face list to prevent delivery; the fallback still checks actual pose.
 const heading=m.drive251?.angle??m.heading??0;
 const res=A.assess({x:a.x,y:a.y,heading,speed:m.drive251?.speed||0,forkHeight:m.forkHeight,goal,faces});
 return {...res,goal:[...goal],carrying:!!m.carrying,strict:m.precision254===true,jobId:x.job.id,
  loadCenter:m.loadCenter254??100};
}
function fork251Drive(controls={},dt=.05){
 const x=fork250Active();if(!x)return {ok:false,reason:'No active native forklift job'};
 const {agent:a,manual:m,job:j}=x,P=window.DocklineForkliftPhysics251;
 if(!P)return {ok:false,reason:'Forklift physics unavailable'};
 const pose=fork251Pose(a,m),duration=Number(dt);
 if(!Number.isFinite(duration)||duration<=0||duration>.12)return {ok:false,reason:'Unsafe time step'};
 if(m.type==='supplier'&&m.carrying){
  const p=fork250Pallets().find(p=>p.id===j.palletId);
  if(!p||p.status!=='carried'||p.carrierId!==a.id)return {ok:false,reason:'Pallet custody changed'};
 }
 const physical=P.step(pose,controls,duration,(px,py,angle)=>fork251CanOccupy(a,m,px,py,angle),
  {carrying:m.carrying,height:m.forkHeight,assist:fork251Settings().assist,loadCenter:m.loadCenter254??100});
 const r=qc269GuardFork(x,pose,physical);
 qc269ObserveFork(x,pose,r,duration);qc270ForkTelemetry(x,r);
 m.drive251=r.pose;m.heading=r.pose.angle;
 // Continuous physical driving opts in to fork-entry validation; legacy tile
 // movement remains supported without silently altering native settlement.
 if(Math.hypot(r.pose.x-pose.x,r.pose.y-pose.y)>1e-5||Math.abs(r.pose.angle-pose.angle)>1e-5)m.precision254=true;
 a.x=r.pose.x;a.y=r.pose.y;a.trafficTile=null;
 if(m.type==='supplier'&&m.carrying){const pallet=fork250Pallets().find(p=>p.id===j.palletId);pallet.pos=[a.x,a.y];}
 m.lastSafety251=r.warning||'';m.lastStability251=r.stability;qc268ForkTelemetry(x,r);
 // Persistence is throttled during continuous input; close, pickup, drop and
 // handback remain synchronous save points.
 m.drive251Persist=(m.drive251Persist||0)+duration;
 if(m.drive251Persist>=1.2){m.drive251Persist=0;save();}
 return {ok:!r.blocked,blocked:r.blocked,reason:r.warning||'',pose:{...r.pose},stability:r.stability,limit:r.limit};
}
function fork250Lift(delta){const x=fork250Active();if(!x)return {ok:false,reason:'No active job'};
 const d=Math.sign(Number(delta)||0);if(!d)return {ok:false,reason:'Choose a lift direction'};
 x.manual.forkHeight=cap(x.manual.forkHeight+d,0,2);save();return {ok:true,height:x.manual.forkHeight};}
function fork250Pickup(){const x=fork250Active();if(!x)return {ok:false,reason:'No active job'};
 const {agent:a,job:j,manual:m}=x;if(m.carrying)return {ok:false,reason:'Already carrying'};
 if(Math.abs(m.drive251?.speed||0)>.12)return {ok:false,reason:'Stop forklift before pickup'};
 if(Math.hypot(a.x-m.from[0],a.y-m.from[1])>.15||m.forkHeight!==0)return {ok:false,reason:'Align at pickup and lower forks'};
 if(m.precision254===true){
  const alignment=fork254Alignment();
  if(!alignment?.ready)return {ok:false,reason:'Precision pickup: '+(alignment?.reason||'alignment')};
  m.loadCenter254=alignment.center;
 }
 if(!qc270GateFork(x,'pickup'))return {ok:false,reason:'Secure and certify forklift pickup in Cargo Operations'};
 if(!qc268GateFork(x,'pickup'))return {ok:false,reason:'Physical forklift preflight refused pickup'};
 if(m.type==='inbound'){
  const d=state.deliveries.find(d=>d.id===j.deliveryId),v=vehicleFor('inbound',j.deliveryId);
  if(v?.phase!=='parked'||d?.step!=='unloading'||!deliveryBoxes(d).some(b=>b.status==='truck')||!j.dropReserved)
   return {ok:false,reason:'Inbound truck or reserved batch unavailable'};
 }else{
  const p=fork250Pallets().find(p=>p.id===j.palletId),expected=j.stage==='unload'?'truck':'staged';
  if(!p||p.status!==expected||p.carrierId!=null)return {ok:false,reason:'Supplier pallet unavailable'};
  if(j.stage==='putaway'&&(!Array.isArray(p.pos)||Math.hypot(p.pos[0]-a.x,p.pos[1]-a.y)>.145))return {ok:false,reason:'Pallet changed location'};
  p.status='carried';p.carrierId=a.id;p.pos=[a.x,a.y];
 }
 m.carrying=true;a.carrying=true;m.forkHeight=1;qc270OnForkPickup(x);qc268ForkCommitted(j,'pickup');save();return {ok:true};
}
function fork250Drop(){const x=fork250Active();if(!x)return {ok:false,reason:'No active job'};
 const {agent:a,job:j,manual:m}=x;
 if(Math.abs(m.drive251?.speed||0)>.12)return {ok:false,reason:'Stop forklift before delivery'};
 if(!m.carrying||m.forkHeight!==0||Math.hypot(a.x-m.to[0],a.y-m.to[1])>.15)return {ok:false,reason:'Reach the drop point and lower forks'};
 if(m.precision254===true){
  const alignment=fork254Alignment();
  if(!alignment?.ready)return {ok:false,reason:'Precision unloading: '+(alignment?.reason||'alignment')};
 }
 if(!qc270GateFork(x,'drop'))return {ok:false,reason:'Secure and certify forklift drop in Cargo Operations'};
 if(!qc268GateFork(x,'drop'))return {ok:false,reason:'Physical forklift preflight refused drop'};
 if(m.type==='inbound'){
  const v=vehicleFor('inbound',j.deliveryId),d=state.deliveries.find(d=>d.id===j.deliveryId);
  if(!v||v.phase!=='parked'||!d||d.step!=='unloading'||j.agentId!==a.id||
    j.activeRole!=='forklift'||j.dropPoint!==K(...m.to)||!dropRoute(m.to)||tile(...m.to)!=='forkdrop'||
    FORKDROP_CAP-dropLoad(j.dropPoint)<=0||!j.dropReserved)return {ok:false,reason:'Native inbound drop unavailable'};
  const before=deliveryBoxes(d).filter(b=>b.status==='truck').length;
  if(!before)return {ok:false,reason:'Native manifest already completed'};
  dockActionDone(j,'forklift');
  if(deliveryBoxes(d).filter(b=>b.status==='truck').length>=before)return {ok:false,reason:'Native cargo was not transferred'};
 }else{
  const result=window.DocklineSupplier234?.manualComplete?.(a.id,j.id);
  if(!result?.ok)return result||{ok:false,reason:'Native supplier settlement refused'};
 }
 qc268ForkCommitted(j,'drop');qc270OnForkDrop(x);
 a.manual250=null;a.work=null;a.carrying=false;a.phase='idle';a.route=[];a.trafficTile=null;save();return {ok:true};
}
function fork250Release(){const x=fork250Active();if(!x)return {ok:true};
 const {agent:a,job:j,manual:m}=x;
 if(m.carrying){
  // Verify native supplier crate custody BEFORE changing an agent route or job phase.
  // An invalid handback must be atomic and must not invent cargo.
  if(m.type==='supplier'){
   const pallet=fork250Pallets().find(p=>p.id===j.palletId);
   if(!pallet||pallet.status!=='carried'||pallet.carrierId!==a.id)
    return {ok:false,reason:'Supplier pallet custody changed; keep manual control'};
  }
  // Physical handback: retain the same pallet and agent, and resume its route.
  // Do not abandon, recreate, or teleport goods back to the truck.
  const r=path([a.x,a.y],m.to,'forklift');
  if(!r?.length)return {ok:false,reason:'No safe automation route; keep control and reposition'};
  // Validation above is side-effect free. Freeze momentum only after safe handback is established.
  if(m.drive251)m.drive251.speed=0;
  a.route=r.slice(1);a.to=[...m.to];a.from=[...m.from];a.carrying=true;a.trafficTile=null;
  if(m.type==='supplier'){
   j.phase='toStorage';j.route=a.route.map(p=>[...p]);j.kindAgent='forklift';a.phase='supplier';
  }else{j.phase='toEnd';a.phase='toEnd';a.service=5;a.wait=0;}
 }else if(m.type==='supplier'){
  const res=window.DocklineSupplier234?.manualRelease?.(a.id,j.id);if(!res?.ok)return res;
  if(m.drive251)m.drive251.speed=0;
 }else{if(m.drive251)m.drive251.speed=0;j.agentId=null;j.activeRole=null;j.dropPoint=null;j.dropReserved=0;j.phase='queued';
  a.work=null;a.route=[];a.carrying=false;a.phase='idle';a.trafficTile=null;}
 a.manual250=null;save();return {ok:true,handback:m.carrying?'carried':'queued'};
}
// v2.5.3 planner: read-only, physically sampled routes with live re-routing.
// No cargo, agent, job, finance or save state changes happen in guidance.
let fork253Cache=null;
function fork253TrafficKey(a){
 // Quantization prevents replanning on every animation frame, while active
 // vehicles/pallets and site changes invalidate cached predictions.
 const vehicles=state.agents.filter(v=>v.id!==a.id).map(v=>`${v.id}:${Math.round(v.x*2)},${Math.round(v.y*2)}`).join(';');
 const pallets=fork250Pallets().filter(p=>p.status==='staged'&&p.pos).map(p=>`${p.id}:${Math.round(p.pos[0]*2)},${Math.round(p.pos[1]*2)}`).join(';');
 return vehicles+'|'+pallets;
}
function fork252Guidance(){
 const x=fork250Active();if(!x){fork253Cache=null;return null;}
 const {agent:a,manual:m,job:j}=x,goal=m.carrying?m.to:m.from;
 const heading=m.drive251?.angle??m.heading??0,speed=Math.abs(m.drive251?.speed||0);
 const distance=Math.hypot(goal[0]-a.x,goal[1]-a.y),now=Date.now();
 const signature=`${activeSiteId}/${j.id}/${m.carrying?1:0}/${goal.join(',')}`;
 const traffic=fork253TrafficKey(a);
 const c=fork253Cache;
 const moved=!c||Math.hypot(a.x-c.origin[0],a.y-c.origin[1])>.48;
 const turned=!c||Math.abs(Math.atan2(Math.sin(heading-c.heading),Math.cos(heading-c.heading)))>.49;
 const changed=!!c&&c.traffic!==traffic;
 const hazard=m.lastSafety251==='obstacle';
 const refresh=!c||c.signature!==signature||moved||turned||
   (changed&&now-c.at>330)||(hazard&&now-c.at>400)||now-c.at>1700;
 let rerouted=false;
 if(refresh){
  const planner=window.DocklineForkliftRoute253;
  const check=(px,py,angle,ref)=>fork251CanOccupy(a,m,px,py,angle,ref);
  const p=planner?.plan?.({start:[a.x,a.y,heading],goal,canOccupy:check,maxNodes:6200});
  const candidate=p?.route||[];
  const blocked=!candidate.length;
  // Only when a route fails, distinguish live traffic from permanent geometry.
  let reason=blocked?(p?.reason||'clearance'):'';
  if(blocked&&planner){
   const clear=planner.plan({start:[a.x,a.y,heading],goal,
    canOccupy:(px,py,angle,ref)=>fork251CanOccupy(a,m,px,py,angle,ref,true),maxNodes:4800});
   if(clear.route.length)reason='traffic';
  }
  rerouted=!!c&&c.signature===signature&&(changed||hazard||moved||turned);
  fork253Cache={signature,traffic,origin:[a.x,a.y],heading,route:candidate,blocked,
   reason,at:now,expanded:p?.expanded||0,rerouted,number:(c?.number||0)+(rerouted?1:0)};
 }
 const data=fork253Cache,route=data.route;
 // The next waypoint must be ahead of the current physical position, not a
 // historical node behind the forklift after driving along the guidance.
 let ix=1;while(ix<route.length-1&&Math.hypot(route[ix][0]-a.x,route[ix][1]-a.y)<.43)ix++;
 const target=route[ix]||goal;
 const delta=Math.atan2(Math.sin(Math.atan2(target[1]-a.y,target[0]-a.x)-heading),
  Math.cos(Math.atan2(target[1]-a.y,target[0]-a.x)-heading));
 const nearby=state.agents.filter(v=>v.id!==a.id&&Math.hypot(v.x-a.x,v.y-a.y)<1.8).length;
 const aligned=distance<=.15&&speed<=.12&&m.forkHeight===0;
 return {route,goal:[...goal],position:[a.x,a.y],heading,distance,angleError:delta,
   lateral:Math.abs((goal[0]-a.x)*Math.sin(heading)-(goal[1]-a.y)*Math.cos(heading)),
   steer:Math.abs(delta)<.13?'straight':delta>0?'right':'left',aligned,speed,
   blocked:data.blocked,reason:data.reason,nearby,carrying:!!m.carrying,
   clearance:m.carrying?.30:.25,replans:data.number,rerouted:data.rerouted&&now-data.at<1600,
   warning:data.blocked?data.reason==='traffic'?'blocked-traffic':'clearance':
    m.forkHeight>1?'forks':distance<1.3&&speed>.12?'slow':
    Math.abs(delta)>1.0?'tight-turn':nearby?'traffic':data.rerouted&&now-data.at<1400?'reroute':''};
}
window.DocklineForkliftNative250={list:fork250List,board:fork256Board,active:()=>{const x=fork250Active();return x?{
 jobId:x.job.id,type:x.manual.type,stage:x.manual.stage,from:[...x.manual.from],to:[...x.manual.to],
 position:[x.agent.x,x.agent.y],forkHeight:x.manual.forkHeight,carrying:x.manual.carrying,steps:x.manual.steps,
 heading:x.manual.drive251?.angle??x.manual.heading??0,speed:x.manual.drive251?.speed??0,
 steer:x.manual.drive251?.steer??0,stability:x.manual.lastStability251??100,
 safety:x.manual.lastSafety251||'',bumps:x.manual.drive251?.bumps??0,assist:fork251Settings().assist,
 forkliftId:x.agent.id,siteId:x.manual.siteId,loadCenter:x.manual.loadCenter254??100,precision:x.manual.precision254===true}:null;},claim:fork250Claim,move:fork250Move,lift:fork250Lift,
 pickup:fork250Pickup,drop:fork250Drop,release:fork250Release,drive:fork251Drive,assist:fork251Assist,guidance:fork252Guidance,alignment:fork254Alignment,version:'2.5.6'};
window.DocklineForkliftNative251=window.DocklineForkliftNative250;
window.DocklineForkliftNative252=window.DocklineForkliftNative250;
window.DocklineForkliftNative253=window.DocklineForkliftNative250;
window.DocklineForkliftNative254=window.DocklineForkliftNative250;
window.DocklineForkliftNative255=window.DocklineForkliftNative250;
window.DocklineForkliftNative256=window.DocklineForkliftNative250;
window.DocklineTruckNative241={list:truck241List,claim:truck241Claim,park:truck241Park,transfer:truck241Transfer,peek:truck246Next,loading:truck246Loading,commitChecked:truck246Commit,release:truck241Release,drive:truck241Drive,stats:truck241Progress,remaining:truck241Remaining,version:'2.5.1'};
// v2.5.7: manual packing is a reservation on an existing native packing leg.
// No new packages, fees, stock or XP. The original finishLeg is the sole settlement.
function cargoQualityHeld259(b){return !!(b&&(b.qualityHold259||b.damaged||b.damage||b.qualityHold));}
function cargoQualityRecord259(b,j,reason){
 const previous=b.qualityHold259||{};
 b.qualityHold259={jobId:j.id,step:j.step,boxId:b.id,orderId:b.orderId,reason:String(reason||'carton damage').slice(0,60),repairs:previous.repairs||0,status:'held'};
 if(j?.manualPack257)j.manualPack257.preflight267=null;
 qc266MarkDamage(b,b.qualityHold259);
 return b.qualityHold259;
}
/* Dockline v2.6.1 — Living Quality Department; native v:5 site state.
 * No separate orders, stock, shipping, XP, or payments. Quality holds remain
 * attached to the ORIGINAL carton and job until its physical QC return finishes.
 * All motion is simulated on native walkable tiles, never visual-only teleportation.
 */
const QC260_BENCH=3800,QC260_HIRE=950,QC260_WAGE=25,QC260_SECONDS=12;
const QC261_SPEED=1.30,QC261_HANDOFF=0.9;
function qc260Dept(){
 if(!state.qualityDepartment260||typeof state.qualityDepartment260!=='object')state.qualityDepartment260={stations:[],inspectors:[],history:[],next:1};
 const d=state.qualityDepartment260;
 if(!Array.isArray(d.stations))d.stations=[];
 if(!Array.isArray(d.inspectors))d.inspectors=[];
 if(!Array.isArray(d.history))d.history=[];
 if(!Number.isInteger(d.next)||d.next<1)d.next=1;
 if(!Number.isInteger(d.queueNext261)||d.queueNext261<1)d.queueNext261=1;
 return d;
}
function qc260ValidStation(k){if(typeof k!=='string'||!/^[0-9]+,[0-9]+$/.test(k))return false;return tile(...k.split(',').map(Number))==='pack';}
function qc260Inspectors(){return qc260Dept().inspectors;}
function qc260HoursRate(){return qc260Inspectors().length*QC260_WAGE;}
function qc260Station(key){return qc260Dept().stations.find(x=>x.key===key&&qc260ValidStation(x.key));}
function qc261Point(key){return typeof key==='string'&&/^[0-9]+,[0-9]+$/.test(key)?key.split(',').map(Number):null;}
function qc261Route(from,to){return from&&to?path(from,to,'worker'):null;}
function qc261QueueStamp(h){
 if(!h)return;
 const d=qc260Dept();
 if(!Number.isInteger(h.queueSeq261)||h.queueSeq261<1)h.queueSeq261=d.queueNext261++;
 else d.queueNext261=Math.max(d.queueNext261,h.queueSeq261+1);
 if(!Number.isFinite(h.queuedAt261))h.queuedAt261=gameTimeAbsolute();
 const original=state.boxes.find(b=>b.qualityHold259===h);
 qc266MarkDamage(original,h);
 qc265Queued(h,original);
}
function qc261Spawn(key){
 const dest=qc261Point(key);
 if(!dest)return null;
 const candidates=[...all('inbound'),...all('outbound'),...all('pick')];
 let best=null;
 for(const p of candidates){const r=qc261Route(p,dest);if(r&&(!best||r.length<best.route.length))best={at:p,route:r};}
 // If the warehouse has no entry tile, staffing starts at a reachable ground tile
 // next to the station; never spawn on an inaccessible or non-walkable tile.
 if(!best){for(const p of nbr(...dest)){const r=qc261Route(p,dest);if(r&&(!best||r.length<best.route.length))best={at:p,route:r};}}
 return best;
}
function qc261Position(i){
 const p=qc261Point(i.stationKey);
 if(!Number.isFinite(i.x)||!Number.isFinite(i.y)){
  // Migration of existing v2.6.0 saves: retain in-flight original QC state.
  const at=p||[0,0];i.x=at[0];i.y=at[1];
 }
 if(!Array.isArray(i.route261))i.route261=[];
 if(!i.phase261){
  i.phase261=i.boxId!==null?(i.ready?'decision':'inspecting'):'idle';
 }
 if(!Number.isFinite(i.handoff261))i.handoff261=0;
 if(!Number.isFinite(i.remaining))i.remaining=0;
 if(i.carryBox261==null)i.carryBox261=null;
}
function qc261Plan(i,target,phase){
 qc261Position(i);
 const r=qc261Route([Math.round(i.x),Math.round(i.y)],qc261Point(target));
 if(!r)return false;
 i.route261=r.slice(1);i.target261=target;i.phase261=phase;return true;
}
function qc261Advance(i,dt){
 let distance=Math.min(Math.max(0,dt)*QC261_SPEED,25);
 while(i.route261.length&&distance>0){
  let [x,y]=i.route261[0];
  // Revalidate every upcoming tile: a new obstacle cannot be walked through.
  if(!traversable(tile(x,y),'worker',x,y)){
   const alternate=qc261Route([Math.round(i.x),Math.round(i.y)],qc261Point(i.target261));
   if(!alternate){i.routeBlocked261=true;return false;}
   i.route261=alternate.slice(1);i.routeBlocked261=false;
   if(!i.route261.length)break;
   [x,y]=i.route261[0];
   if(!traversable(tile(x,y),'worker',x,y)){i.routeBlocked261=true;return false;}
  }
  i.routeBlocked261=false;
  const dx=x-i.x,dy=y-i.y,len=Math.hypot(dx,dy);
  if(len<=.00001){i.x=x;i.y=y;i.route261.shift();continue;}
  const step=Math.min(distance,len);i.x+=dx*step/len;i.y+=dy*step/len;distance-=step;
  if(step>=len-.00001){i.x=x;i.y=y;i.route261.shift();}
 }
 return !i.route261.length;
}
function qc260Buy(key){
 if(!qc260ValidStation(key))return {ok:false,reason:'Build a packing station first.'};
 if(qc260Station(key))return {ok:false,reason:'Inspection bench already installed.'};
 if(state.cash<QC260_BENCH)return {ok:false,reason:'Not enough cash.'};
 const d=qc260Dept();state.cash-=QC260_BENCH;state.expenses+=QC260_BENCH;
 window.DocklineFinance?.tagExpense?.(QC260_BENCH,activeSiteId,'warehouse.quality','Quality inspection bench');
 qc266TrackCash('expense',QC260_BENCH,'bench');
 d.stations.push({key,id:d.next++});save();return {ok:true};
}
function qc260Hire(key){
 if(!qc260Station(key))return {ok:false,reason:'Install an inspection bench first.'};
 if(state.cash<QC260_HIRE)return {ok:false,reason:'Not enough cash.'};
 const entry=qc261Spawn(key);
 if(!entry)return {ok:false,reason:'No walkable route from a warehouse access tile to this inspection bench.'};
 const d=qc260Dept();state.cash-=QC260_HIRE;state.expenses+=QC260_HIRE;
 window.DocklineFinance?.tagExpense?.(QC260_HIRE,activeSiteId,'warehouse.quality','Quality inspector recruitment');
 qc266TrackCash('expense',QC260_HIRE,'hire');
 const i={id:d.next++,stationKey:key,boxId:null,jobId:null,remaining:0,ready:false,completed:0,
  x:entry.at[0],y:entry.at[1],phase261:'arriving',route261:entry.route.slice(1),target261:key,
  handoff261:0,carryBox261:null};
 if(!i.route261.length)i.phase261='idle';
 d.inspectors.push(i);save();return {ok:true};
}
function qc260Transfer(id,key){
 const i=qc260Inspectors().find(x=>x.id===Number(id));
 if(!i||!qc260Station(key)||i.boxId!==null)return {ok:false,reason:'Inspector busy or bench unavailable.'};
 qc261Position(i);
 if(['relocating','arriving'].includes(i.phase261))return {ok:false,reason:'Inspector is currently walking.'};
 if(!qc261Plan(i,key,'relocating'))return {ok:false,reason:'No physical walking route between these benches.'};
 i.stationKey=key;if(!i.route261.length)i.phase261='idle';save();return {ok:true};
}
function qc260ReleaseStaff(id){
 const d=qc260Dept(),i=d.inspectors.find(x=>x.id===Number(id));
 if(!i||i.boxId!==null)return {ok:false,reason:'Finish inspection before releasing staff.'};
 qc261Position(i);
 if(['arriving','relocating'].includes(i.phase261))return {ok:false,reason:'Inspector is walking to a station.'};
 d.inspectors=d.inspectors.filter(x=>x!==i);save();return {ok:true};
}
function qc260Queue(){
 const waiting=state.boxes.filter(b=>b.qualityHold259&&['awaitingInspector','inspecting','inspected','returning'].includes(b.qualityHold259.status));
 for(const b of waiting)qc261QueueStamp(b.qualityHold259);
 const sorted=waiting.sort((a,b)=>a.qualityHold259.queueSeq261-b.qualityHold259.queueSeq261||a.id-b.id);
 let waitRank=0;
 return sorted.map(b=>{
  const h=b.qualityHold259,inspector=qc260Inspectors().find(i=>i.id===h.inspectorId);
  const queued=h.status==='awaitingInspector';if(queued)waitRank++;
  return {boxId:b.id,orderId:b.orderId,jobId:h.jobId,step:h.step,stationKey:h.stationKey||null,
   sourceKey:h.sourceKey261||null,status:h.status,reason:h.reason,inspectorId:h.inspectorId||null,
   queuePosition:queued?waitRank:null,waitSeconds:Math.max(0,Math.floor(gameTimeAbsolute()-h.queuedAt261)),
   phase:inspector?.phase261||null,progress:inspector?.phase261==='inspecting'?Math.round((1-inspector.remaining/QC260_SECONDS)*100):null};
 });
}
function qc260Job(boxId){
 const b=state.boxes.find(b=>b.id===Number(boxId)),h=b?.qualityHold259;
 if(!h)return null;
 const j=state.jobs.find(j=>j.id===h.jobId&&j.boxId===b.id&&j.step===h.step&&j.manualPack257?.boxId===b.id);
 if(!j||b.status!=='atPack'||h.orderId!=null&&h.orderId!==b.orderId)return null;
 return {b,h,j,m:j.manualPack257};
}
function qc260Assign(boxId,inspectorId){
 const x=qc260Job(boxId),i=qc260Inspectors().find(i=>i.id===Number(inspectorId));
 if(!x||x.h.status!=='awaitingInspector'||!i||i.boxId!==null)return {ok:false,reason:'Inspection is not ready or inspector is busy.'};
 if(!x.m.scanned||!x.m.verified||!x.m.sealed||!x.m.qualityPassed259)return {ok:false,reason:'Native packing checks must pass before QC.'};
 if(!qc260Station(i.stationKey))return {ok:false,reason:'Inspector needs an installed bench.'};
 qc261Position(i);
 if(['arriving','relocating'].includes(i.phase261))return {ok:false,reason:'Inspector must reach their assigned bench first.'};
 if(qc260Inspectors().some(v=>v!==i&&v.boxId!==null&&v.stationKey===i.stationKey))return {ok:false,reason:'Inspection bench is occupied.'};
 const leg=jobLegs(x.j)[x.j.step];
 const from=x.j.activeStation||x.j.packStation||leg?.stationKey;
 if(!qc260ValidStation(from))return {ok:false,reason:'Original packing station is no longer available.'};
 const toSource=qc261Route([Math.round(i.x),Math.round(i.y)],qc261Point(from));
 const toBench=qc261Route(qc261Point(from),qc261Point(i.stationKey));
 if(!toSource||!toBench)return {ok:false,reason:'No walkable inspector/carton route connects packing and QC.'};
 qc261QueueStamp(x.h);
 x.h.sourceKey261=from;x.h.stationKey=i.stationKey;x.h.inspectorId=i.id;x.h.status='inspecting';
 i.boxId=x.b.id;i.jobId=x.j.id;i.remaining=QC260_SECONDS;i.ready=false;
 i.carryBox261=null;i.handoff261=0;i.route261=toSource.slice(1);i.target261=from;
 i.phase261=i.route261.length?'walkingToCarton':'handoffFromPacking';
 qc265Assigned(x,i);
 if(i.phase261==='handoffFromPacking')i.handoff261=QC261_HANDOFF;
 save();return {ok:true,phase:i.phase261};
}
/* Dockline v2.6.2 — interactive QC. All checks and all bookkeeping are on
 * the ORIGINAL carton / native job / per-site quality department.
 * This module is inserted in the main engine lexical scope. */
const QC262_REWARD=12,QC262_FAIL_COST=5,QC262_REWORK_COST=18,QC262_SKILL_XP=15;
const QC262_STEPS=['barcode','dimensions','defect','seal'];
function qc262Defect(reason){
 const s=String(reason||'').toLowerCase();
 if(/wet|water|moist|liquid|damp|soak|nass|feucht|wilgo|mokry|islan|su\b/i.test(s))return 'moisture';
 if(/crush|dent|squash|compress|ezil|einge|gniec/i.test(s))return 'crush';
 if(/seal|tape|adhesive|band|plomb|klebe|lent/i.test(s))return 'seal';
 if(/tear|torn|rip|cut|punct|hole|yirt|cirt|rozdar|riss/i.test(s))return 'tear';
 return 'surface';
}
function qc262Dimensions(b){
 // Explicitly simulated carton spec, stable across sessions and independent of
 // locale or site. Does not claim real physical carton dimensions.
 const id=Math.abs(Math.trunc(Number(b.id)||0)),qty=Math.abs(Math.trunc(Number(b.qty)||1));
 return [32+id%4*4,22+qty%4*2,16+id%3*3];
}
function qc262Eligible(boxId){
 const x=qc260Job(boxId);
 if(!x||x.h.status!=='inspected')return null;
 const i=qc260Inspectors().find(i=>i.id===x.h.inspectorId&&i.boxId===x.b.id&&i.ready&&i.phase261==='decision');
 if(!i||!qc260Station(i.stationKey)||!x.m.scanned||!x.m.verified||!x.m.sealed||!x.m.qualityPassed259)return null;
 return {...x,i};
}
function qc262Data(x,create=false){
 let q=x.h.interactive262;
 if(!q&&create){
  q={jobId:x.j.id,step:x.j.step,boxId:x.b.id,orderId:x.b.orderId,
   flags:{barcode:false,dimensions:false,defect:false,seal:false},errors:0,penalized:[],startedAt:gameTimeAbsolute(),completed:false};
  x.h.interactive262=q;
 }
 if(q&&(!q.flags||typeof q.flags!=='object'||!Array.isArray(q.penalized)))return null;
 if(q&&(q.jobId!==x.j.id||q.step!==x.j.step||q.boxId!==x.b.id||q.orderId!==x.b.orderId))return null;
 return q||null;
}
function qc262Verified(x){const q=qc262Data(x);return !!(q&&QC262_STEPS.every(k=>q.flags[k]===true)&&q.completed===true);}
function qc262InspectStart(boxId){
 const x=qc262Eligible(boxId);if(!x)return {ok:false,reason:'Wait for an assigned inspector to finish the native QC examination.'};
 if(!qc262Data(x,true))return {ok:false,reason:'Inspection records do not match the original order.'};
 save();return {ok:true};
}
function qc262InspectSnapshot(boxId){
 const x=qc262Eligible(boxId);if(!x)return {ok:false,reason:'No completed native inspector examination is available.'};
 const q=qc262Data(x),dims=qc262Dimensions(x.b);
 const hint=qc262Defect(x.h.reason);
 return {ok:true,boxId:x.b.id,orderId:x.b.orderId,inspectorId:x.i.id,stationKey:x.i.stationKey,
  label:x.m.barcode||`DL-${x.b.id}-${x.b.sku}`,sku:x.b.sku,
  dimensions:dims,dimensionTolerance:1,defectClue:String(x.h.reason||'carton damage'),
  visualHint:hint,sealVisual:x.m.sealed?'intact':'open',
  status:x.h.status,started:!!q,flags:q?{...q.flags}:Object.fromEntries(QC262_STEPS.map(k=>[k,false])),
  errors:q?.errors||0,completed:qc262Verified(x),rewardEligible:!!q&&q.errors===0,
  manualXp:qc260Dept().manualXp262||0,passReward:QC262_REWARD,failCost:QC262_FAIL_COST,reworkCost:QC262_REWORK_COST};
}
function qc262Cost(x,amount,reason){
 const effective=qc266EffectiveCost(amount,reason);
 const charged=Math.min(Math.max(0,Number(state.cash)||0),effective);
 state.cash-=charged;state.expenses=(state.expenses||0)+charged;
 qc266TrackCash('expense',charged,qc266CostKind(reason),x,Math.min(Math.max(0,Number(state.cash)||0)+charged,amount));
 if(charged)window.DocklineFinance?.tagExpense?.(charged,activeSiteId,'warehouse.quality',reason);
 return charged;
}
function qc262InspectCheck(boxId,stage,value){
 const x=qc262Eligible(boxId);if(!x)return {ok:false,reason:'Native inspection is unavailable.'};
 const q=qc262Data(x);if(!q)return {ok:false,reason:'Start manual QC first.'};
 if(!QC262_STEPS.includes(stage))return {ok:false,reason:'Unknown quality check.'};
 const idx=QC262_STEPS.indexOf(stage);
 if(QC262_STEPS.slice(0,idx).some(k=>!q.flags[k]))return {ok:false,reason:'Complete the earlier checks first.'};
 if(q.flags[stage])return {ok:false,reason:'This inspection step was already completed.'};
 let pass=false;
 if(stage==='barcode')pass=String(value||'').trim().toUpperCase()===String(x.m.barcode||`DL-${x.b.id}-${x.b.sku}`).toUpperCase();
 if(stage==='dimensions'){
  const readings=Array.isArray(value)?value:null,required=qc262Dimensions(x.b);
  pass=!!readings&&readings.length===3&&readings.every((v,i)=>String(v).trim()!==''&&Number.isFinite(Number(v))&&Math.abs(Number(v)-required[i])<=1);
 }
 if(stage==='defect')pass=String(value||'')===qc262Defect(x.h.reason);
 if(stage==='seal')pass=String(value||'')==='intact'&&!!x.m.sealed;
 if(!pass){
  q.errors=Math.min(999,(q.errors||0)+1);
  let charged=0;
  if(!q.penalized.includes(stage)){q.penalized.push(stage);charged=qc262Cost(x,QC262_FAIL_COST,`Manual QC failed ${stage}: original carton #${x.b.id}`);}
  save();return {ok:false,reason:'Check failed. The carton remains on hold; inspect and retry.',charged,errors:q.errors};
 }
 q.flags[stage]=true;q.completed=QC262_STEPS.every(k=>q.flags[k]);
 save();return {ok:true,stage,completed:q.completed,flags:{...q.flags}};
}
function qc262Award(x){
 if(!x?.b||x.b.qualityReward262?.jobId===x.j.id&&x.b.qualityReward262?.step===x.j.step)return false;
 const q=qc262Data(x);if(!q||!qc262Verified(x)||q.errors!==0)return false;
 x.b.qualityReward262={jobId:x.j.id,step:x.j.step,amount:QC262_REWARD};
 state.cash+=QC262_REWARD;state.earned=(state.earned||0)+QC262_REWARD;
 state.rep=typeof cap==='function'?cap((state.rep||0)+1,0,100):Math.min(100,(state.rep||0)+1);
 qc260Dept().manualXp262=(qc260Dept().manualXp262||0)+QC262_SKILL_XP;
 window.DocklineFinance?.tagRevenue?.(QC262_REWARD,activeSiteId,'warehouse.quality','Manual QC perfect inspection bonus');
 qc266TrackCash('revenue',QC262_REWARD,'manual',x);
 return true;
}
function qc262InspectDecision(boxId,decision){
 const x=qc262Eligible(boxId);if(!x)return {ok:false,reason:'An inspector must finish before the decision.'};
 if(!['approve','reject'].includes(decision))return {ok:false,reason:'Invalid QC decision.'};
 if(decision==='approve'&&!qc262Verified(x))return {ok:false,reason:'Finish barcode, measurements, defect classification and seal inspection.'};
 // All final approval/rejection and walking return remains owned by v2.6.1.
 const result=qc260Decision(boxId,decision);
 if(!result.ok)return result;
 save();return {...result,manual262:true};
}

/* Dockline v2.6.3 — tactile QC instruments, ORIGINAL carton and original QC hold only.
 * The existing v2.6.2 validation, v2.6.1 physical handoff, and native finance ledger
 * remain authoritative. Extra precision rewards are post-return and idempotent. */
const QC263_TAPE_COST=3,QC263_PRECISION_BONUS_A=8,QC263_PRECISION_BONUS_B=4;
function qc263Clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function qc263Record(x,create=false){
 let a=x.h.interactive263;
 if(!a&&create){a={jobId:x.j.id,step:x.j.step,boxId:x.b.id,orderId:x.b.orderId,toolScores:{},tapeSegments:[],measurements:[null,null,null],materialCharged:false,toolVersion:1};x.h.interactive263=a;}
 if(!a)return null;
 if(a.jobId!==x.j.id||a.step!==x.j.step||a.boxId!==x.b.id||a.orderId!==x.b.orderId||
    !a.toolScores||typeof a.toolScores!=='object'||!Array.isArray(a.tapeSegments)||!Array.isArray(a.measurements))return null;
 return a;
}
function qc263Snapshot(boxId){
 const x=qc262Eligible(boxId);if(!x)return {ok:false,reason:'Inspector inspection is not ready.'};
 const native=qc262InspectSnapshot(boxId);if(!native.ok)return native;
 const a=qc263Record(x),scores=a?a.toolScores:{};
 const values=['barcode','dimensions','defect','seal'].filter(k=>Number.isFinite(scores[k])).map(k=>scores[k]);
 const average=values.length?Math.round(values.reduce((v,w)=>v+w,0)/values.length):null;
 const grade=values.length===4?(average>=90?'A':average>=75?'B':'C'):'—';
 return {...native,toolScores:{...scores},precision:average,grade,gradeEligible:values.length===4,
  tapeSegments:a?[...a.tapeSegments]:[],calipers:a?[...a.measurements]:[null,null,null],
  tapeMaterialCharged:!!a?.materialCharged,sealRepairRequired:qc262Defect(x.h.reason)==='seal',
  maxPrecisionBonus:QC263_PRECISION_BONUS_A};
}
function qc263MeasureSet(boxId,index,value){
 const x=qc262Eligible(boxId),q=x&&qc262Data(x),a=x&&qc263Record(x,true);
 if(!x||!q||!a||q.flags.barcode!==true||q.flags.dimensions===true||index!==Math.trunc(index)||index<0||index>2)return {ok:false,reason:'Caliper is not ready.'};
 const n=Number(value),spec=qc262Dimensions(x.b)[index];
 if(!Number.isFinite(n)||n<Math.max(1,spec-10)||n>spec+10)return {ok:false,reason:'Caliper reading is out of range.'};
 a.measurements[index]=Math.round(n*10)/10;save();return {ok:true,values:[...a.measurements]};
}
function qc263TapeSegment(boxId,index){
 const x=qc262Eligible(boxId),q=x&&qc262Data(x),a=x&&qc263Record(x,true);
 if(!x||!q||!a||!q.flags.barcode||!q.flags.dimensions||!q.flags.defect||q.flags.seal||index!==Math.trunc(index)||index<0||index>4)return {ok:false,reason:'Tape applicator is not ready.'};
 if(!a.tapeSegments.includes(index))a.tapeSegments.push(index);
 a.tapeSegments.sort((u,v)=>u-v);save();return {ok:true,segments:[...a.tapeSegments]};
}
function qc263Tool(boxId,stage,options={}){
 const x=qc262Eligible(boxId);if(!x)return {ok:false,reason:'The original QC hold is not ready.'};
 const q=qc262Data(x),a=qc263Record(x,true);
 if(!q||!a)return {ok:false,reason:'Start the manual inspection first.'};
 const steps=['barcode','dimensions','defect','seal'],ix=steps.indexOf(stage);
 if(ix<0||q.flags[stage]||steps.slice(0,ix).some(k=>!q.flags[k]))return {ok:false,reason:'Use the instrument in the correct inspection step.'};
 let result,score=0;
 if(stage==='barcode'){
  const aim=Number(options.aim);
  if(!Number.isFinite(aim)||aim<15||aim>85)return {ok:false,reason:'Aim the laser across the barcode before scanning.'};
  result=qc262InspectCheck(boxId,'barcode',options.label);
  score=qc263Clamp(Math.round(100-Math.abs(50-aim)*1.7),0,100);
 }
 if(stage==='dimensions'){
  if(a.measurements.some(v=>v===null||!Number.isFinite(v)))return {ok:false,reason:'Set all three physical calipers first.'};
  const spec=qc262Dimensions(x.b);
  result=qc262InspectCheck(boxId,'dimensions',a.measurements);
  const err=a.measurements.reduce((z,n,i)=>z+Math.abs(n-spec[i]),0)/3;
  score=qc263Clamp(Math.round(100-err*33),0,100);
 }
 if(stage==='defect'){
  const zoom=Number(options.zoom),focus=String(options.focus||'');
  if(!Number.isFinite(zoom)||zoom<1.3||zoom>3||!['top','left','right'].includes(focus))return {ok:false,reason:'Adjust the magnifier and inspect a carton face.'};
  result=qc262InspectCheck(boxId,'defect',options.choice);
  const correct=qc262Defect(x.h.reason),target=correct==='seal'?'top':correct==='moisture'?'left':correct==='crush'?'right':'left';
  score=qc263Clamp((focus===target?92:71)+Math.round((zoom-1.3)*5),0,100);
 }
 if(stage==='seal'){
  if(a.tapeSegments.length!==5||[0,1,2,3,4].some(k=>!a.tapeSegments.includes(k)))return {ok:false,reason:'Apply the tape tool across all five seam sections.'};
  // This is quality-stage tape reinforcement on an ALREADY native-sealed carton.
  // It never sets m.sealed=true or repairs an unsealed original packing job.
  if(!x.m.sealed)return {ok:false,reason:'Native packing seal is open. Repack first.'};
  result=qc262InspectCheck(boxId,'seal',options.choice);
  score=100;
  if(result.ok&&qc262Defect(x.h.reason)==='seal'&&!a.materialCharged){
   a.materialCharged=true;
   a.materialCost=qc262Cost(x,QC263_TAPE_COST,`QC tape materials on original carton #${x.b.id}`);
  }
 }
 if(!result?.ok)return {...(result||{ok:false,reason:'Instrument failed.'}),tool263:true};
 a.toolScores[stage]=score;
 a.precision263=Object.values(a.toolScores).reduce((z,n)=>z+n,0)/Object.keys(a.toolScores).length;
 save();return {...result,score,precision:Math.round(a.precision263),tool263:true};
}
function qc263Award(x){
 if(!x?.b||!x.h||x.b.qualityReward263?.jobId===x.j.id&&x.b.qualityReward263?.step===x.j.step)return false;
 const a=qc263Record(x),q=qc262Data(x);
 if(!a||!q||!qc262Verified(x)||q.errors!==0)return false;
 const keys=['barcode','dimensions','defect','seal'];
 if(keys.some(k=>!Number.isFinite(a.toolScores[k])||a.toolScores[k]<0||a.toolScores[k]>100))return false;
 const average=Math.round(keys.reduce((sum,k)=>sum+a.toolScores[k],0)/keys.length);
 const grade=average>=90?'A':average>=75?'B':'C';
 const bonus=grade==='A'?QC263_PRECISION_BONUS_A:grade==='B'?QC263_PRECISION_BONUS_B:0;
 const xp=grade==='A'?10:grade==='B'?5:0;
 x.b.qualityReward263={jobId:x.j.id,step:x.j.step,average,grade,amount:bonus,xp};
 const d=qc260Dept();if(!Array.isArray(d.precisionHistory263))d.precisionHistory263=[];
 d.precisionHistory263.unshift({boxId:x.b.id,inspectorId:x.h.inspectorId,grade,score:average,amount:bonus,time:gameTimeAbsolute()});
 d.precisionHistory263=d.precisionHistory263.slice(0,80);
 if(bonus){state.cash+=bonus;state.earned=(state.earned||0)+bonus;
  window.DocklineFinance?.tagRevenue?.(bonus,activeSiteId,'warehouse.quality',`Manual QC precision grade ${grade}`);qc266TrackCash('revenue',bonus,'precision',x);}
 if(xp)d.manualXp262=(d.manualXp262||0)+xp;
 return true;
}

function qc261FinishReturn(i,x){
 const h=x.h,m=x.m,d=qc260Dept(),decision=h.pendingDecision261;
 if(h.status!=='returning'||!['approve','reject'].includes(decision))return false;
 qc265Returned(i,x,decision);
 qc267Returned(x.b,h,decision);
 d.history.unshift({boxId:x.b.id,orderId:x.b.orderId,inspectorId:i.id,decision,time:gameTimeAbsolute(),stationKey:i.stationKey});
 d.history=d.history.slice(0,80);
 i.boxId=null;i.jobId=null;i.remaining=0;i.ready=false;i.carryBox261=null;i.completed=(i.completed||0)+1;
 i.handoff261=0;
 if(decision==='approve'&&(!m.scanned||!m.verified||!m.sealed||!m.qualityPassed259)){
  // Packing validity may change while a carton is physically returning.
  h.status='held';h.inspectorId=null;h.stationKey=null;h.reason='Packing checks invalid; repack again';
  delete h.pendingDecision261;delete h.queueSeq261;delete h.queuedAt261;delete h.loggedQueued265;
  m.inspected=false;m.sealed=false;m.qualityPassed259=false;qc271OnReturnFailure(x.b,'packing-invalid');
 }else if(decision==='reject'){
  h.status='held';h.inspectorId=null;h.stationKey=null;h.sourceKey261=null;
  h.reason='QC rejected; repack again';delete h.pendingDecision261;
  delete h.queueSeq261;delete h.queuedAt261;delete h.loggedQueued265;
  delete h.interactive262;delete h.interactive263;delete h.qc262ReworkCharged;
  m.inspected=false;m.sealed=false;m.reworked259=false;m.qualityPassed259=false;qc271OnReturnFailure(x.b,'inspector-rejected');
 }else{
  // The EXACT original item becomes clear, after the physical carton return.
  if(qc262Award(x))qc263Award(x); // both bonuses AFTER original carton return; once only
  delete x.b.qualityHold259;x.b.damaged=false;x.b.damage=false;x.b.qualityHold=false;
  qc269Resolved(x.b);qc2610AfterQC(x.b);qc271AfterQC(x.b);
  m.inspected=true;m.inspectorApproved260=i.id;
 }
 if(!qc261Plan(i,i.stationKey,'returningHome'))i.phase261='idle';
 if(!i.route261.length)i.phase261='idle';
 save();return true;
}
function qc260Decision(boxId,decision){
 const x=qc260Job(boxId);if(!x||x.h.status!=='inspected')return {ok:false,reason:'Inspector has not finished the examination.'};
 const i=qc260Inspectors().find(v=>v.id===x.h.inspectorId&&v.boxId===x.b.id&&v.ready&&v.phase261==='decision');
 if(!i)return {ok:false,reason:'Inspector verification is incomplete.'};
 if(!['approve','reject'].includes(decision))return {ok:false,reason:'Choose approve or reject.'};
 if(decision==='approve'&&(!x.m.scanned||!x.m.verified||!x.m.sealed||!x.m.qualityPassed259))return {ok:false,reason:'Original packing checks are no longer valid.'};
 // Pre-v2.6.1 inspection saves did not yet record physical carton origin.
 if(!x.h.sourceKey261)x.h.sourceKey261=x.j.activeStation||x.j.packStation||jobLegs(x.j)[x.j.step]?.stationKey;
 if(!qc261Route(qc261Point(i.stationKey),qc261Point(x.h.sourceKey261)))return {ok:false,reason:'Carton return route is blocked.'};
 // Approval is PENDING, not settled: the original hold survives until return.
 if(decision==='reject'&&typeof qc278CaptureDecision==='function')qc278CaptureDecision(x);
 x.h.pendingDecision261=decision;x.h.status='returning';i.ready=false;i.phase261='pickupForReturn';
 if(decision==='reject'&&!x.h.qc262ReworkCharged){x.h.qc262ReworkCharged=true;qc262Cost(x,QC262_REWORK_COST,`QC rework for original carton #${x.b.id}`);}
 i.handoff261=QC261_HANDOFF;save();return {ok:true,returning:true,decision};
}
function qc261TickInspector(i,dt){
 qc261Position(i);
 if(i.boxId===null){
  if(['relocating','arriving','returningHome'].includes(i.phase261)){
   if(qc261Advance(i,dt))i.phase261='idle';
  }else i.phase261='idle';
  return;
 }
 const x=qc260Job(i.boxId);
 if(!x||!['inspecting','inspected','returning'].includes(x.h.status)||x.h.inspectorId!==i.id||!qc260Station(i.stationKey)){
  // A stale native job must remain on hold, even if its QC assignment vanished.
  const held=state.boxes.find(b=>b.id===i.boxId)?.qualityHold259;
  if(held&&held.inspectorId===i.id){
   held.status=x?'awaitingInspector':'held';
   held.inspectorId=null;held.stationKey=null;delete held.pendingDecision261;
  }
  i.boxId=null;i.jobId=null;i.remaining=0;i.ready=false;i.carryBox261=null;i.route261=[];
  i.phase261='idle';return;
 }
 // Migrated v2.6.0 inspector with an existing inspection in progress.
 if(!['walkingToCarton','handoffFromPacking','walkingToBench','placingAtBench','inspecting','decision','pickupForReturn','walkingToPacking','handoffToPacking'].includes(i.phase261)){
  i.phase261=x.h.status==='inspected'?'decision':'inspecting';
  if(x.h.status==='inspected')i.ready=true;
 }
 if(i.phase261==='walkingToCarton'){
  if(qc261Advance(i,dt)){i.phase261='handoffFromPacking';i.handoff261=QC261_HANDOFF;}
 }else if(i.phase261==='handoffFromPacking'){
  i.handoff261=Math.max(0,i.handoff261-dt);
  if(i.handoff261===0){
   i.carryBox261=x.b.id;
   if(!qc261Plan(i,i.stationKey,'walkingToBench')){x.h.status='awaitingInspector';x.h.inspectorId=null;i.boxId=null;i.carryBox261=null;i.phase261='idle';return;}
   if(!i.route261.length){i.phase261='placingAtBench';i.handoff261=QC261_HANDOFF;}
  }
 }else if(i.phase261==='walkingToBench'){
  if(qc261Advance(i,dt)){i.phase261='placingAtBench';i.handoff261=QC261_HANDOFF;}
 }else if(i.phase261==='placingAtBench'){
  i.handoff261=Math.max(0,i.handoff261-dt);
  if(i.handoff261===0){i.carryBox261=null;i.phase261='inspecting';qc265InspectionStart(x);}
 }else if(i.phase261==='inspecting'){
  i.remaining=Math.max(0,i.remaining-dt);
  if(i.remaining===0){i.ready=true;i.phase261='decision';x.h.status='inspected';qc265InspectionReady(x);}
 }else if(i.phase261==='pickupForReturn'){
  i.handoff261=Math.max(0,i.handoff261-dt);
  if(i.handoff261===0){
   i.carryBox261=x.b.id;
   if(!qc261Plan(i,x.h.sourceKey261,'walkingToPacking')){
    i.carryBox261=null;i.phase261='decision';i.ready=true;x.h.status='inspected';delete x.h.pendingDecision261;return;
   }
   if(!i.route261.length){i.phase261='handoffToPacking';i.handoff261=QC261_HANDOFF;}
  }
 }else if(i.phase261==='walkingToPacking'){
  if(qc261Advance(i,dt)){i.phase261='handoffToPacking';i.handoff261=QC261_HANDOFF;}
 }else if(i.phase261==='handoffToPacking'){
  i.handoff261=Math.max(0,i.handoff261-dt);
  if(i.handoff261===0)qc261FinishReturn(i,x);
 }
}
/* Dockline v2.6.4 — route-aware Quality Department dispatch.
 * Per-site configuration is in qualityDepartment260.dispatch264 (v:5 unchanged).
 * No extra stock, orders, payouts, inspector teleportation, or timer threads.
 */
const QC264_DISPATCH_INTERVAL=2.5;
function qc264Policy(){
 const d=qc260Dept();
 if(!d.dispatch264||typeof d.dispatch264!=='object')d.dispatch264={auto:true,mode:'balanced',elapsed:0,assigned:0,reassigned:0};
 const p=d.dispatch264;
 if(typeof p.auto!=='boolean')p.auto=true;
 if(!['balanced','nearest','deadline'].includes(p.mode))p.mode='balanced';
 if(!Number.isFinite(p.elapsed)||p.elapsed<0)p.elapsed=0;
 if(!Number.isFinite(p.assigned)||p.assigned<0)p.assigned=0;
 if(!Number.isFinite(p.reassigned)||p.reassigned<0)p.reassigned=0;
 return p;
}
function qc264Priority(h){return ['low','normal','urgent'].includes(h?.priority264)?h.priority264:'normal';}
function qc264Case(box){
 const x=qc260Job(box?.id);if(!x||x.h.status!=='awaitingInspector')return null;
 if(!x.m.scanned||!x.m.verified||!x.m.sealed||!x.m.qualityPassed259)return null;
 const leg=jobLegs(x.j)[x.j.step];
 const source=x.j.activeStation||x.j.packStation||leg?.stationKey;
 if(!qc260ValidStation(source))return null;
 qc261QueueStamp(x.h);
 const order=state.orders?.find(o=>o.id===x.b.orderId);
 const deadline=Number.isFinite(order?.packDeadlineAt)?order.packDeadlineAt:null;
 const seconds=deadline===null?null:deadline-gameTimeAbsolute();
 const tier=qc264Priority(x.h);
 const age=Math.max(0,gameTimeAbsolute()-x.h.queuedAt261);
 // Urgency rises naturally as a real order approaches its native packing deadline.
 const deadlineBoost=seconds===null?0:seconds<=0?400:seconds<=HOUR?260:seconds<=2*HOUR?120:0;
 const priorityScore=(tier==='urgent'?600:tier==='low'?-200:0)+deadlineBoost+Math.min(120,Math.floor(age/10));
 return {x,source,age,priority:tier,deadline,seconds,priorityScore};
}
function qc264FreeInspectors(){
 return qc260Inspectors().filter(i=>{
  qc261Position(i);
  return i.boxId===null&&!['arriving','relocating'].includes(i.phase261)&&qc260Station(i.stationKey);
 });
}
function qc264BenchBusy(key,exclude=null){
 return qc260Inspectors().some(i=>i!==exclude&&i.boxId!==null&&i.stationKey===key);
}
function qc264Candidate(c,i){
 if(qc264BenchBusy(i.stationKey))return null;
 const from=[Math.round(i.x),Math.round(i.y)];
 const toSource=qc261Route(from,qc261Point(c.source));
 const toBench=qc261Route(qc261Point(c.source),qc261Point(i.stationKey));
 if(!toSource||!toBench)return null;
 // Include walking there and back with real tile counts. No speculative shortcuts.
 const distance=Math.max(0,toSource.length-1)+Math.max(0,toBench.length-1);
 const fatigue=(i.completed||0)*2;
 const rank=qc264Policy().mode==='nearest'?distance:qc264Policy().mode==='deadline'?distance+fatigue*.4:distance+fatigue;
 return {inspector:i.id,bench:i.stationKey,distance,rank};
}
function qc264Recommendations(boxId){
 const box=state.boxes.find(b=>b.id===Number(boxId));const c=qc264Case(box);
 if(!c)return [];
 return qc264FreeInspectors().map(i=>qc264Candidate(c,i)).filter(Boolean).sort((a,b)=>a.rank-b.rank||a.inspector-b.inspector);
}
function qc264DispatchNow(){
 const pending=state.boxes.map(qc264Case).filter(Boolean).sort((a,b)=>
  b.priorityScore-a.priorityScore||a.x.h.queueSeq261-b.x.h.queueSeq261||a.x.b.id-b.x.b.id);
 let assigned=0;
 for(const c of pending){
  const best=qc264Recommendations(c.x.b.id)[0];
  if(!best)continue;
  const result=qc260Assign(c.x.b.id,best.inspector);
  if(result?.ok){assigned++;qc264Policy().assigned++;}
 }
 return {ok:true,assigned,pending:pending.length,blocked:pending.length-assigned};
}
function qc264SetAuto(enabled){
 const p=qc264Policy();p.auto=!!enabled;p.elapsed=0;save();return {ok:true,auto:p.auto};
}
function qc264SetMode(mode){
 if(!['balanced','nearest','deadline'].includes(mode))return {ok:false,reason:'Invalid dispatch strategy.'};
 const p=qc264Policy();p.mode=mode;save();return {ok:true,mode};
}
function qc264SetPriority(boxId,priority){
 if(!['low','normal','urgent'].includes(priority))return {ok:false,reason:'Invalid priority.'};
 const x=qc260Job(boxId);
 if(!x||x.h.status!=='awaitingInspector')return {ok:false,reason:'Only waiting cartons can change queue priority.'};
 x.h.priority264=priority;qc261QueueStamp(x.h);save();return {ok:true,priority};
}
function qc264Reassign(boxId,inspectorId){
 const x=qc260Job(boxId),replacement=qc260Inspectors().find(i=>i.id===Number(inspectorId));
 if(!x||!replacement||x.h.status!=='inspecting')return {ok:false,reason:'Not a transferable pending pickup.'};
 const original=qc260Inspectors().find(i=>i.id===x.h.inspectorId&&i.boxId===x.b.id);
 // Once the carton has been touched, reassigning could strand it or duplicate handoffs.
 if(!original||original===replacement||original.phase261!=='walkingToCarton'||original.carryBox261!==null)
  return {ok:false,reason:'Cannot reassign after collection starts.'};
 qc261Position(replacement);
 if(replacement.boxId!==null||['arriving','relocating'].includes(replacement.phase261)||!qc260Station(replacement.stationKey))
  return {ok:false,reason:'Replacement inspector not available.'};
 if(!qc264Candidate({source:x.h.sourceKey261},replacement))return {ok:false,reason:'Replacement route or QC bench blocked.'};
 const originalState={...original,route261:original.route261.map(p=>[...p])},oldHold={...x.h};
 // Atomic reallocation: the original carton remains at the packing station.
 x.h.status='awaitingInspector';x.h.inspectorId=null;x.h.stationKey=null;delete x.h.pendingDecision261;
 original.boxId=null;original.jobId=null;original.remaining=0;original.ready=false;original.route261=[];
 original.carryBox261=null;original.handoff261=0;
 if(!qc261Plan(original,original.stationKey,'returningHome'))original.phase261='idle';
 if(!original.route261.length)original.phase261='idle';
 const result=qc260Assign(x.b.id,replacement.id);
 if(!result?.ok){Object.assign(x.h,oldHold);Object.assign(original,originalState);return result;}
 qc264Policy().reassigned++;save();return {ok:true,inspectorId:replacement.id,previousInspectorId:original.id};
}
function qc264Tick(dt){
 const p=qc264Policy();if(!p.auto||!state.running)return;
 // Advance only with the native simulation clock, not wall timers.
 p.elapsed+=Math.max(0,Math.min(Number(dt)||0,.2));
 if(p.elapsed<QC264_DISPATCH_INTERVAL)return;
 p.elapsed=0;
 // A blocked inbound walk can be reassigned, but never a carried carton,
 // an inspection on the bench, or a carton on its return trip.
 for(const i of qc260Inspectors()){
  if(i.boxId===null||i.phase261!=='walkingToCarton'||i.carryBox261!==null||!i.routeBlocked261){i.blockedFor264=0;continue;}
  i.blockedFor264=(i.blockedFor264||0)+QC264_DISPATCH_INTERVAL;
  if(i.blockedFor264<5)continue;
  const options=qc264FreeInspectors().filter(v=>v!==i).map(v=>{
   const x=qc260Job(i.boxId);return x?qc264Candidate({source:x.h.sourceKey261},v):null;
  }).filter(Boolean).sort((a,b)=>a.rank-b.rank||a.inspector-b.inspector);
  if(options.length&&qc264Reassign(i.boxId,options[0].inspector).ok)i.blockedFor264=0;
 }
 qc264DispatchNow();
}
function qc264Snapshot(){
 const p=qc264Policy(),queue=qc260Queue();
 const cases=queue.map(q=>{
  const x=qc260Job(q.boxId),c=x&&x.h.status==='awaitingInspector'?qc264Case(x.b):null;
  const options=c?qc264Recommendations(q.boxId):[];
  const owner=qc260Inspectors().find(i=>i.id===q.inspectorId);
  const replacements=owner&&owner.phase261==='walkingToCarton'&&owner.carryBox261===null?
    qc264FreeInspectors().filter(i=>i!==owner).map(i=>qc264Candidate({source:q.sourceKey},i)).filter(Boolean).sort((a,b)=>a.rank-b.rank):[];
  return {...q,priority:qc264Priority(x?.h),priorityScore:c?.priorityScore||0,
   deadlineSeconds:c?.seconds??null,available:options,canReassign:!!replacements.length,
   replacements,originalInspector:owner?.id||null};
 });
 const benches=qc260Dept().stations.filter(st=>qc260ValidStation(st.key)).map(st=>({key:st.key,
  occupied:qc264BenchBusy(st.key),staff:qc260Inspectors().filter(i=>i.stationKey===st.key).length,
  pending:cases.filter(c=>c.status==='awaitingInspector'&&c.available.some(a=>a.bench===st.key)).length}));
 return {auto:p.auto,mode:p.mode,assigned:p.assigned,reassigned:p.reassigned,
  waiting:cases.filter(q=>q.status==='awaitingInspector').length,
  inProgress:cases.filter(q=>['inspecting','inspected','returning'].includes(q.status)).length,
  benches,cases,siteId:activeSiteId};
}

/* Dockline v2.6.5 -- per-site native, bounded QC telemetry and conservative forecast.
 * Records actual lifecycle transitions only. No independent simulated workers, stock,
 * orders, cash, XP, time source, or payment settlement. Existing v:5 saves unchanged.
 */
const QC265_WINDOW=900,QC265_HISTORY_MAX=240,QC265_SAMPLE_MAX=90;
const qc265Safe=(v)=>Number.isFinite(Number(v))?Math.max(0,Number(v)):0;
const qc265Round=(v)=>Math.round(qc265Safe(v)*10)/10;
function qc265Data(){
 const d=qc260Dept();
 if(!d.analytics265||typeof d.analytics265!=='object'||Array.isArray(d.analytics265))d.analytics265={events:[],arrivals:[],samples:[],benches:{},since:gameTimeAbsolute(),sampleElapsed:0};
 const a=d.analytics265;
 for(const key of ['events','arrivals','samples'])if(!Array.isArray(a[key]))a[key]=[];
 if(!a.benches||typeof a.benches!=='object'||Array.isArray(a.benches))a.benches={};
 if(!Number.isFinite(a.since))a.since=gameTimeAbsolute();
 if(!Number.isFinite(a.sampleElapsed))a.sampleElapsed=0;
 return a;
}
function qc265Queued(h,b){
 if(!h||h.status!=='awaitingInspector'||h.loggedQueued265)return;
 const a=qc265Data();h.loggedQueued265=true;
 a.arrivals.push({at:gameTimeAbsolute(),boxId:b?.id??h.boxId,orderId:b?.orderId??h.orderId});
 if(a.arrivals.length>QC265_HISTORY_MAX)a.arrivals.splice(0,a.arrivals.length-QC265_HISTORY_MAX);
}
function qc265Assigned(x,i){
 // Reassigning a pre-pickup carton keeps its original queue start time.
 const h=x.h;if(!Number.isFinite(h.qc265AssignedAt))h.qc265AssignedAt=gameTimeAbsolute();h.qc265InspectionAt=null;
 h.qc265ReadyAt=null;h.qc265CompleteMarker=false;
 h.qc265InspectorId=i.id;h.qc265BenchKey=i.stationKey;
}
function qc265InspectionStart(x){
 if(x?.h&&x.h.qc265InspectionAt==null)x.h.qc265InspectionAt=gameTimeAbsolute();
}
function qc265InspectionReady(x){
 if(x?.h&&x.h.qc265ReadyAt==null){qc265InspectionStart(x);x.h.qc265ReadyAt=gameTimeAbsolute();}
}
function qc265Returned(i,x,decision){
 const h=x.h;if(h.qc265CompleteMarker)return false;
 const now=gameTimeAbsolute();h.qc265CompleteMarker=true;
 const valid=!!(x.m.scanned&&x.m.verified&&x.m.sealed&&x.m.qualityPassed259);
 const result=decision==='reject'?'rejected':valid?'approved':'invalidated';
 const q=h.interactive262;const precision=h.interactive263;
 const scores=precision?.toolScores;const tools=['barcode','dimensions','defect','seal'];
 const hasGrade=!!scores&&tools.every(k=>Number.isFinite(scores[k]));
 const accuracy=hasGrade?Math.round(tools.reduce((sum,k)=>sum+scores[k],0)/tools.length):null;
 const grade=accuracy===null?null:accuracy>=90?'A':accuracy>=75?'B':'C';
 const record={at:now,boxId:x.b.id,orderId:x.b.orderId,jobId:x.j.id,
  inspectorId:i.id,bench:i.stationKey,result,reason:String(h.reason||'').slice(0,60),
  priority:qc264Priority(h),queuedAt:qc265Safe(h.queuedAt261),
  wait:Number.isFinite(h.qc265AssignedAt)&&Number.isFinite(h.queuedAt261)?qc265Round(h.qc265AssignedAt-h.queuedAt261):null,
  cycle:Number.isFinite(h.queuedAt261)?qc265Round(now-h.queuedAt261):null,
  examination:Number.isFinite(h.qc265ReadyAt)&&Number.isFinite(h.qc265InspectionAt)?qc265Round(h.qc265ReadyAt-h.qc265InspectionAt):null,
  checks:q?Object.values(q.flags||{}).filter(Boolean).length:0,
  failedChecks:q?.errors||0,manual:!!q?.completed,
  grade,score:accuracy};
 const a=qc265Data();a.events.push(record);
 if(a.events.length>QC265_HISTORY_MAX)a.events.splice(0,a.events.length-QC265_HISTORY_MAX);
 h.qc265AssignedAt=null;h.qc265InspectionAt=null;h.qc265ReadyAt=null;
 return true;
}
function qc265Tick(dt){
 // Called exclusively by qc260Tick, which itself runs on the native sim clock.
 if(!state.running)return;
 const a=qc265Data(),step=Math.max(0,Math.min(Number(dt)||0,1));if(!step)return;
 // Detect genuine queue entry even when the Quality Department UI stays closed.
 // Scan at most four times per simulated second to avoid per-frame O(box count).
 a.scanElapsed=qc265Safe(a.scanElapsed)+step;
 if(a.scanElapsed>=.25){a.scanElapsed%=.25;for(const box of state.boxes){
  if(box.qualityHold259?.status==='awaitingInspector')qc261QueueStamp(box.qualityHold259);
 }}
 const benchKeys=qc260Dept().stations.filter(s=>qc260ValidStation(s.key)).map(s=>s.key);
 const inspectors=qc260Inspectors();
 for(const key of benchKeys){
  const b=a.benches[key]||(a.benches[key]={capacitySeconds:0,busySeconds:0,staffedSeconds:0,first:gameTimeAbsolute()});
  b.capacitySeconds=qc265Safe(b.capacitySeconds)+step;
  if(inspectors.some(i=>i.stationKey===key&&i.boxId!==null))b.busySeconds=qc265Safe(b.busySeconds)+step;
  if(inspectors.some(i=>i.stationKey===key))b.staffedSeconds=qc265Safe(b.staffedSeconds)+step;
 }
 a.sampleElapsed+=step;
 if(a.sampleElapsed>=5){
  a.sampleElapsed%=5;
  const queue=state.boxes.filter(b=>b.qualityHold259&&['awaitingInspector','inspecting','inspected','returning'].includes(b.qualityHold259.status));
  a.samples.push({at:gameTimeAbsolute(),waiting:queue.filter(b=>b.qualityHold259.status==='awaitingInspector').length,
   active:queue.filter(b=>b.qualityHold259.status!=='awaitingInspector').length,
   occupied:inspectors.filter(i=>i.boxId!==null).length,benches:benchKeys.length});
  if(a.samples.length>QC265_SAMPLE_MAX)a.samples.splice(0,a.samples.length-QC265_SAMPLE_MAX);
 }
}
function qc265Estimate(windowSeconds=QC265_WINDOW){
 const a=qc265Data(),now=gameTimeAbsolute();
 const horizon=[300,900,1800].includes(Number(windowSeconds))?Number(windowSeconds):QC265_WINDOW;
 const windowStart=now-horizon;
 const arrivals=a.arrivals.filter(e=>e.at>=windowStart&&e.at<=now);
 const completed=a.events.filter(e=>e.at>=windowStart&&e.at<=now);
 const queue=qc260Queue(),waiting=queue.filter(q=>q.status==='awaitingInspector');
 const inProgress=queue.filter(q=>q.status!=='awaitingInspector');
 const policy=qc264Policy();
 const benches=qc260Dept().stations.filter(s=>qc260ValidStation(s.key)).map(s=>{
  const b=a.benches[s.key],staff=qc260Inspectors().filter(i=>i.stationKey===s.key),busy=staff.some(i=>i.boxId!==null);
  const records=completed.filter(e=>e.bench===s.key);
  const seconds=qc265Safe(b?.capacitySeconds),used=qc265Safe(b?.busySeconds);
  return {key:s.key,staff:staff.length,busy,capacity:1,
   utilization:seconds>0?Math.min(100,Math.round(100*used/seconds)):null,
   staffedPct:seconds>0?Math.min(100,Math.round(100*qc265Safe(b.staffedSeconds)/seconds)):null,
   completed:records.length,approved:records.filter(e=>e.result==='approved').length};
 });
 const inspectors=qc260Inspectors().map(i=>{
  const records=completed.filter(e=>e.inspectorId===i.id);
  return {id:i.id,bench:i.stationKey,phase:i.phase261,active:i.boxId!==null,
   completed:records.length,approved:records.filter(e=>e.result==='approved').length,
   rejected:records.filter(e=>e.result==='rejected').length,
   meanCycle:records.some(e=>Number.isFinite(e.cycle))?qc265Round(records.reduce((v,e)=>v+qc265Safe(e.cycle),0)/records.filter(e=>Number.isFinite(e.cycle)).length):null,
   lifetimeCompleted:i.completed||0};
 });
 const avg=(events,key)=>{const valid=events.filter(e=>Number.isFinite(e[key]));return valid.length?qc265Round(valid.reduce((n,e)=>n+e[key],0)/valid.length):null;};
 const windowObserved=Math.min(horizon,Math.max(0,now-a.since));
 // Forecast requires at least 3 completed physical handoffs and 2 actual queue arrivals.
 // Do not imply reliability when the game has not yet observed enough activity.
 const supported=completed.length>=3&&arrivals.length>=2&&windowObserved>=30;
 const arrivalRate=supported?arrivals.length/Math.max(30,windowObserved):null;
 const completionRate=supported?completed.length/Math.max(30,windowObserved):null;
 const forecast=supported?{
  status:'observed',windowSeconds:horizon,forecastSeconds:300,
  arrivalsPerMinute:qc265Round(arrivalRate*60),completedPerMinute:qc265Round(completionRate*60),
  backlogIn5Min:Math.round(Math.max(0,waiting.length+(arrivalRate-completionRate)*300)),
  clearMinutes:completionRate>arrivalRate?Math.ceil(waiting.length/(completionRate-arrivalRate)/60):null,
  sampleSize:completed.length
 }:{status:'insufficient',sampleSize:completed.length,needed:Math.max(0,3-completed.length)};
 const utilization=benches.filter(b=>b.utilization!==null);
 const avgUse=utilization.length?Math.round(utilization.reduce((n,b)=>n+b.utilization,0)/utilization.length):null;
 // Memoize source-to-bench routing: thousands of queued cartons should NOT trigger
 // thousands of repeated A* calls every time the analytics panel refreshes.
 const staffed=benches.filter(b=>b.staff>0),freeInspectors=qc264FreeInspectors();
 const routeMemo=new Map(),physicalMemo=new Map();let reachable=0,blocked=0;
 for(const q of waiting){
  const x=qc260Job(q.boxId);if(!x)continue;
  const source=x.j.activeStation||x.j.packStation||jobLegs(x.j)[x.j.step]?.stationKey;
  if(!qc260ValidStation(source))continue;
  const from=qc261Point(source);
  if(staffed.length){
   if(!physicalMemo.has(source))physicalMemo.set(source,staffed.some(b=>!!qc261Route(from,qc261Point(b.key))));
   if(!physicalMemo.get(source))blocked++;
  }
  if(!x.m.scanned||!x.m.verified||!x.m.sealed||!x.m.qualityPassed259)continue;
  if(!routeMemo.has(source))routeMemo.set(source,freeInspectors.some(i=>
   !qc264BenchBusy(i.stationKey)&&!!qc261Route([Math.round(i.x),Math.round(i.y)],from)&&
   !!qc261Route(from,qc261Point(i.stationKey))));
  if(routeMemo.get(source))reachable++;
 }
 const alerts=[],recommendations=[];
 if(waiting.length>=Math.max(2,benches.length*2))alerts.push({type:'backlog',severity:'critical',value:waiting.length});
 if(avgUse!==null&&avgUse>=85&&waiting.length>0)alerts.push({type:'utilization',severity:'warning',value:avgUse});
 if(waiting.some(q=>q.waitSeconds>=45))alerts.push({type:'wait',severity:'warning',value:Math.max(...waiting.map(q=>q.waitSeconds))});
 if(blocked>0)alerts.push({type:'routes',severity:'warning',value:blocked});
 if(forecast.status==='observed'&&forecast.backlogIn5Min>waiting.length+2)alerts.push({type:'growth',severity:'warning',value:forecast.backlogIn5Min});
 const unstaffed=benches.filter(b=>b.staff===0);
 if(!benches.length&&qc260Snapshot().availablePacking.length)recommendations.push({type:'build',value:QC260_BENCH});
 else if(unstaffed.length&&waiting.length)recommendations.push({type:'hire',value:unstaffed.length});
 if(blocked)recommendations.push({type:'routes',value:blocked});
 if(waiting.length&&policy.auto===false)recommendations.push({type:'auto',value:waiting.length});
 if(benches.length&&waiting.length>=benches.length*2&&avgUse!==null&&avgUse>=80&&qc260Snapshot().availablePacking.length>benches.length)
  recommendations.push({type:'expand',value:QC260_BENCH});
 if(!alerts.length&&benches.length)recommendations.push({type:'stable',value:waiting.length});
 return {siteId:activeSiteId,at:now,windowSeconds:horizon,since:a.since,
  waiting:waiting.length,inProgress:inProgress.length,reachable,blocked,
  recentCompleted:completed.length,approved:completed.filter(e=>e.result==='approved').length,
  rejected:completed.filter(e=>e.result==='rejected').length,
  invalidated:completed.filter(e=>e.result==='invalidated').length,
  arrivals:arrivals.length,meanWait:avg(completed,'wait'),meanCycle:avg(completed,'cycle'),
  meanInspection:avg(completed,'examination'),averageUtilization:avgUse,
  benches,inspectors,alerts,recommendations,forecast,auto:policy.auto,
  totalRecorded:a.events.length,history:completed.slice(-20).reverse().map(e=>({...e})),
  samples:a.samples.filter(s=>s.at>=windowStart).slice(-60).map(s=>({...s})),
  wagePerHour:qc260HoursRate(),benchCost:QC260_BENCH,inspectorHireCost:QC260_HIRE};
}

/* Dockline v2.6.6 — native quality cost accounting and intervention planning.
 * Sidecar telemetry ONLY: every cash mutation remains with the existing QC engine.
 * Explicitly does not fabricate lost-sales / cargo damage events or backfill old costs.
 */
const QC266_MAX_EVENTS=400,QC266_MAX_DAMAGE=250;
const QC266_PROGRAMS={
 coaching:{cost:160,base:QC262_FAIL_COST,reduced:3,kind:'failed',label:'QC accuracy coaching'},
 fixture:{cost:230,base:QC262_REWORK_COST,reduced:12,kind:'rework',label:'Repacking fixture programme'},
 seals:{cost:110,base:QC263_TAPE_COST,reduced:1,kind:'tape',label:'Protective tape supply programme'}
};
function qc266Data(){
 const d=qc260Dept();
 if(!d.costAnalysis266||typeof d.costAnalysis266!=='object'||Array.isArray(d.costAnalysis266))
  d.costAnalysis266={since:gameTimeAbsolute(),expenses:[],revenues:[],incidents:[],programs:{},totalExpense:0,totalRevenue:0,totalAvoided:0,estimatedWages:0,startedVersion:'2.6.6'};
 const a=d.costAnalysis266;
 if(!Number.isFinite(a.since))a.since=gameTimeAbsolute();
 for(const key of ['expenses','revenues','incidents'])if(!Array.isArray(a[key]))a[key]=[];
 if(!a.programs||typeof a.programs!=='object'||Array.isArray(a.programs))a.programs={};
 for(const key of ['totalExpense','totalRevenue','totalAvoided','estimatedWages'])if(!Number.isFinite(a[key]))a[key]=0;
 return a;
}
function qc266CostKind(reason){
 const s=String(reason||'').toLowerCase();
 if(s.includes('manual qc failed'))return 'failed';
 if(s.includes('rework')||s.includes('rejected carton'))return 'rework';
 if(s.includes('tape materials'))return 'tape';
 return 'other';
}
function qc266EffectiveCost(base,reason){
 // All savings are measured against the existing, previously published native fee.
 const kind=qc266CostKind(reason),a=qc266Data(),n=Math.max(0,Number(base)||0);
 const program=Object.entries(QC266_PROGRAMS).find(([key,p])=>p.kind===kind&&a.programs[key])?.[1];
 return program&&n===program.base?program.reduced:n;
}
function qc266TrackCash(direction,amount,kind,x=null,baseline=null){
 const n=Number(amount);if(!Number.isFinite(n)||n<=0)return false;
 const a=qc266Data();const expense=direction==='expense';
 if(!expense&&direction!=='revenue')return false;
 const event={at:gameTimeAbsolute(),kind:String(kind||'other').slice(0,48),amount:Math.round(n*100)/100,
  boxId:x?.b?.id??null,orderId:x?.b?.orderId??null,jobId:x?.j?.id??null};
 if(expense){
  event.baseline=Number.isFinite(baseline)?Math.max(0,baseline):null;
  event.estimatedAvoided=event.baseline==null?0:Math.max(0,Math.round((event.baseline-n)*100)/100);
  a.totalAvoided+=event.estimatedAvoided;a.totalExpense+=event.amount;a.expenses.push(event);
  if(a.expenses.length>QC266_MAX_EVENTS)a.expenses.splice(0,a.expenses.length-QC266_MAX_EVENTS);
 }else{
  a.totalRevenue+=event.amount;a.revenues.push(event);
  if(a.revenues.length>QC266_MAX_EVENTS)a.revenues.splice(0,a.revenues.length-QC266_MAX_EVENTS);
 }
 return true;
}
function qc266MarkDamage(box,hold){
 if(!hold||!box||hold.incident266)return;
 const a=qc266Data();
 // A carton that is rejected / resealed is the same incident, not a new stock loss.
 if(box.damageIncident266&&box.damageIncident266.jobId===hold.jobId&&box.damageIncident266.step===hold.step){
  hold.incident266=box.damageIncident266.id;return;
 }
 const id=(Number(a.nextIncident)||0)+1;a.nextIncident=id;
 const kind=qc262Defect(hold.reason);
 const event={id,at:gameTimeAbsolute(),boxId:box.id,orderId:box.orderId,jobId:hold.jobId,step:hold.step,kind,
  reason:String(hold.reason||'unknown').slice(0,60)};
 a.incidents.push(event);a.totalIncidents=(a.totalIncidents||0)+1;
 qc267Damage(box,hold,event);
 if(a.incidents.length>QC266_MAX_DAMAGE)a.incidents.splice(0,a.incidents.length-QC266_MAX_DAMAGE);
 box.damageIncident266={jobId:hold.jobId,step:hold.step,id};hold.incident266=id;
}
function qc266Tick(dt){
 if(!state.running||!Number.isFinite(dt)||dt<=0)return;
 // Estimated quality inspector exposure: informational, not a second payroll debit.
 const a=qc266Data();a.estimatedWages+=qc260HoursRate()*Math.min(1,dt)/HOUR;
}
function qc266Invest(code){
 if(!Object.prototype.hasOwnProperty.call(QC266_PROGRAMS,code))return {ok:false,reason:'Unknown prevention programme.'};
 const p=QC266_PROGRAMS[code],a=qc266Data();
 if(a.programs[code])return {ok:false,reason:'This programme is already active.'};
 if(window.DocklineFinance?.canInvest?.()===false)return {ok:false,reason:'Financial restrictions prevent investment.'};
 if(state.cash<p.cost)return {ok:false,reason:'Not enough cash for this programme.'};
 state.cash-=p.cost;state.expenses=(state.expenses||0)+p.cost;
 window.DocklineFinance?.tagExpense?.(p.cost,activeSiteId,'warehouse.quality.prevention',p.label);
 a.programs[code]={at:gameTimeAbsolute(),paid:p.cost};
 qc266TrackCash('expense',p.cost,'program-'+code);
 save();return {ok:true,program:code,cost:p.cost,remaining:state.cash};
}
function qc266Snapshot(windowSeconds=900){
 const a=qc266Data(),now=gameTimeAbsolute(),range=[300,900,1800].includes(+windowSeconds)?+windowSeconds:900,after=now-range;
 const expenses=a.expenses.filter(e=>e.at>=after&&e.at<=now),revenues=a.revenues.filter(e=>e.at>=after&&e.at<=now);
 const damage=a.incidents.filter(e=>e.at>=after&&e.at<=now);
 const results=qc265Data().events.filter(e=>e.at>=after&&e.at<=now);
 const sum=(arr,key='amount')=>Math.round(arr.reduce((n,e)=>n+(Number(e[key])||0),0)*100)/100;
 const byKind=keys=>Object.fromEntries(keys.map(k=>[k,sum(expenses.filter(e=>e.kind===k))]));
 const costs=byKind(['failed','rework','tape','bench','hire','program-coaching','program-fixture','program-seals','other']);
 const gains={manual:sum(revenues.filter(e=>e.kind==='manual')),precision:sum(revenues.filter(e=>e.kind==='precision'))};
 const out=sum(expenses),income=sum(revenues),saved=sum(expenses,'estimatedAvoided');
 const types=['tear','crush','moisture','seal','surface'];
 const bins=Array.from({length:6},(_,i)=>({at:after+range*i/6,count:0}));
 for(const e of damage){const idx=Math.max(0,Math.min(5,Math.floor((e.at-after)/range*6)));bins[idx].count++;}
 const defects=Object.fromEntries(types.map(k=>[k,damage.filter(e=>e.kind===k).length]));
 const rejected=results.filter(e=>e.result==='rejected').length;
 const perCase=results.length?Math.round(out*100/results.length)/100:null;
 const active=Object.fromEntries(Object.keys(QC266_PROGRAMS).map(k=>[k,!!a.programs[k]]));
 const advice=[];
 if(!a.totalIncidents&&!a.expenses.length)advice.push({type:'baseline'});
 if(defects.seal>=2&&!active.seals)advice.push({type:'seals',value:defects.seal});
 if(costs.rework>=36&&!active.fixture)advice.push({type:'fixture',value:costs.rework});
 if(costs.failed>=15&&!active.coaching)advice.push({type:'coaching',value:costs.failed});
 if(rejected>=2)advice.push({type:'rejected',value:rejected});
 if(defects.moisture>=2)advice.push({type:'moisture',value:defects.moisture});
 if(defects.crush>=2)advice.push({type:'crush',value:defects.crush});
 if(!advice.length)advice.push({type:'monitor'});
 const programs=Object.entries(QC266_PROGRAMS).map(([key,p])=>({key,cost:p.cost,base:p.base,reduced:p.reduced,active:active[key],paid:a.programs[key]?.paid||0,
  // Static fee reduction / capex. Break-even count is an estimate, not an outcome guarantee.
  breakEven:Math.ceil(p.cost/(p.base-p.reduced))}));
 return {siteId:activeSiteId,at:now,since:a.since,windowSeconds:range,observationOnlySince266:true,
  expenses:out,revenue:income,netContribution:Math.round((income-out)*100)/100,
  totalExpense:a.totalExpense,totalRevenue:a.totalRevenue,totalContribution:Math.round((a.totalRevenue-a.totalExpense)*100)/100,
  estimatedAvoided:saved,totalEstimatedAvoided:a.totalAvoided,inspectorWageExposure:Math.round(a.estimatedWages*100)/100,
  costs,gains,incidents:damage.length,totalIncidents:a.totalIncidents||0,defects,damageTrend:bins,
  completed:results.length,approved:results.filter(e=>e.result==='approved').length,rejected,invalidated:results.filter(e=>e.result==='invalidated').length,
  costPerReturn:perCase,programs,advice,
  recent:expenses.slice(-12).reverse().map(e=>({...e})),
  recentRevenue:revenues.slice(-8).reverse().map(e=>({...e})),
  damageHistory:damage.slice(-14).reverse().map(e=>({...e})),
  nativeQueue:qc265Estimate(range).waiting};
}

/* Dockline v2.6.7 — native provenance and preventive handling.
 * Root-cause attribution is intentionally CONSERVATIVE: a defect report is a
 * confirmed observation, but preceding movements are correlations, not proof.
 * No new cargo, orders, damage RNG, settlements, rewards or cash ledger.
 */
const QC267_TRACE_LIMIT=18,QC267_BOX_LIMIT=260,QC267_CASE_LIMIT=180;
function qc267Data(){
 const d=qc260Dept();
 if(!d.root267||typeof d.root267!=='object'||Array.isArray(d.root267))d.root267={since:gameTimeAbsolute(),traces:{},order:[],cases:[],settings:{requirePreflight:false},totalCases:0,stats:{audits:0,alerts:0,cleared:0,repairs:0,reseals:0,manualPacked:0,checkedPacked:0}};
 const r=d.root267;
 if(!r.traces||typeof r.traces!=='object'||Array.isArray(r.traces))r.traces={};
 if(!Array.isArray(r.order))r.order=[];
 if(!Array.isArray(r.cases))r.cases=[];
 if(!Number.isFinite(r.totalCases)||r.totalCases<r.cases.length)r.totalCases=r.cases.length;
 if(!r.settings||typeof r.settings!=='object')r.settings={requirePreflight:false};
 r.settings.requirePreflight=r.settings.requirePreflight===true;
 if(!r.stats||typeof r.stats!=='object')r.stats={};
 for(const k of ['audits','alerts','cleared','repairs','reseals','manualPacked','checkedPacked'])if(!Number.isFinite(r.stats[k])||r.stats[k]<0)r.stats[k]=0;
 if(!Number.isFinite(r.since))r.since=gameTimeAbsolute();
 return r;
}
function qc267Trace(b,kind,meta={}){
 if(!b||!Number.isFinite(Number(b.id)))return false;
 const r=qc267Data(),id=String(b.id),allowed=['inbound','handling','packing','loaded','scan','verify','seal','inspection','preflight-pass','preflight-alert','repack','reseal','manual-packed','quality-return'];
 if(!allowed.includes(kind))return false;
 if(!Object.prototype.hasOwnProperty.call(r.traces,id)){
  r.order.push(id);
  while(r.order.length>QC267_BOX_LIMIT){const old=r.order.shift();delete r.traces[old];}
  r.traces[id]=[];
 }
 const e={at:gameTimeAbsolute(),kind,stage:String(meta.stage||'').slice(0,32),role:String(meta.role||'').slice(0,24),
  from:String(meta.from||'').slice(0,28),to:String(meta.to||'').slice(0,28),station:String(meta.station||'').slice(0,28)};
 if(!Array.isArray(r.traces[id]))r.traces[id]=[];
 r.traces[id].push(e);
 if(r.traces[id].length>QC267_TRACE_LIMIT)r.traces[id].splice(0,r.traces[id].length-QC267_TRACE_LIMIT);
 return true;
}
function qc267Damage(b,h,incident){
 if(!b||!h||!incident)return false;
 const r=qc267Data(),key=`${incident.id}:${b.id}`;
 if(r.cases.some(c=>c.key===key))return false;
 const prior=(r.traces[String(b.id)]||[]).slice(-8).map(e=>({...e}));
 const job=state.jobs.find(j=>j.id===h.jobId&&j.boxId===b.id);
 const station=job?.activeStation||job?.packStation||(job?jobLegs(job)[h.step]?.stationKey:null)||null;
 const kind=qc262Defect(h.reason);
 const c={key,incidentId:incident.id,at:gameTimeAbsolute(),boxId:b.id,orderId:b.orderId,jobId:h.jobId,
  defect:kind,report:String(h.reason||'unknown').slice(0,60),detectedAt:'packing-quality-report',
  station:station||null,observations:prior,cause:b.handlingDamage269&&!b.handlingDamage269.resolved?'native-loaded-forklift':'unattributed',handlingIncident269:b.handlingDamage269?.incidentId??null,returns:0,outcome:'open'};
 r.cases.push(c);r.totalCases++;if(r.cases.length>QC267_CASE_LIMIT)r.cases.splice(0,r.cases.length-QC267_CASE_LIMIT);
 return true;
}
function qc267Returned(b,h,decision){
 if(!b||!h)return false;
 const r=qc267Data(),c=r.cases.find(e=>e.incidentId===h.incident266&&e.boxId===b.id);
 if(c){const m=qc260Job(b.id)?.m;const valid=!!(m?.scanned&&m?.verified&&m?.sealed&&m?.qualityPassed259);
  c.returns++;c.outcome=decision==='reject'?'rework-required':valid?'approved-after-return':'invalidated';c.lastReturn=gameTimeAbsolute();}
 qc267Trace(b,'quality-return',{stage:'quality',role:'inspector',to:decision});return true;
}
function qc267Policy(on){
 const r=qc267Data();
 if(typeof on==='boolean'){
  r.settings.requirePreflight=on;save();
 }
 return {requirePreflight:r.settings.requirePreflight};
}
function qc267Active(boxId){
 const j=state.jobs.find(j=>j.manualPack257&&j.manualPack257.boxId===Number(boxId));
 const m=j?.manualPack257,b=state.boxes.find(b=>b.id===Number(boxId));
 if(!j||!m||!b||b.status!=='atPack'||j.step!==m.step)return null;
 return {j,m,b};
}
function qc267ValidSignoff(b,j,m){
 const p=m?.preflight267;
 return !!(p&&p.passed&&p.boxId===b.id&&p.jobId===j.id&&p.step===j.step&&p.token===m.barcode&&m.scanned&&m.verified&&m.sealed&&!cargoQualityHeld259(b)&&!p.wasHeld);
}
function qc267Preflight(boxId){
 const x=qc267Active(boxId);if(!x)return {ok:false,reason:'No native manual packing carton is active.'};
 const {b,j,m}=x,validStation=typeof j.activeStation==='string'&&qc260ValidStation(j.activeStation);
 const healthy=window.DocklineEquipment229?.healthy?!!window.DocklineEquipment229.healthy('pack',j.activeStation):true;
 const checks={barcode:!!m.scanned,sku:!!m.verified,seal:!!m.sealed,undamaged:!cargoQualityHeld259(b),station:validStation&&healthy};
 const failures=Object.keys(checks).filter(k=>!checks[k]),passed=failures.length===0;
 const r=qc267Data();r.stats.audits++;if(passed)r.stats.cleared++;else r.stats.alerts++;
 // Stamp lives on the same native packing progress object; no other settlement.
 m.preflight267={boxId:b.id,jobId:j.id,step:j.step,token:m.barcode,at:gameTimeAbsolute(),passed,wasHeld:cargoQualityHeld259(b),failed:failures};
 qc267Trace(b,passed?'preflight-pass':'preflight-alert',{stage:'packing',role:'manual',station:j.activeStation,to:failures.join(',')});
 save();return {ok:true,passed,checks,failures,boxId:b.id};
}
function qc267Correct(boxId,action){
 const x=qc267Active(boxId);if(!x)return {ok:false,reason:'Original manual packing job not active.'};
 if(!['repair','reseal'].includes(action))return {ok:false,reason:'Unsupported corrective action.'};
 let result;
 if(action==='repair'){
  if(!x.b.qualityHold259||x.b.qualityHold259.status!=='held')return {ok:false,reason:'Native QC repair requires a held carton.'};
  result=pack257Action('repair');
 }else{
  if(!x.m.scanned||!x.m.verified)return {ok:false,reason:'Native barcode/SKU verification is required.'};
  if(x.b.qualityHold259&&x.b.qualityHold259.status!=='repacking')return {ok:false,reason:'Repair the held carton before resealing.'};
  result=pack257Action('seal');
 }
 if(result?.ok){x.m.preflight267=null;const r=qc267Data();r.stats[action==='repair'?'repairs':'reseals']++;
  qc267Trace(x.b,action==='repair'?'repack':'reseal',{stage:'packing',role:'manual',station:x.j.activeStation});save();}
 return result;
}
function qc267ManualPack(b,j,m,hadPreflight){
 if(!b||!j||!m)return;
 const r=qc267Data();r.stats.manualPacked++;
 if(hadPreflight)r.stats.checkedPacked++;
 qc267Trace(b,'manual-packed',{stage:'packing',role:'manual',station:j.activeStation,to:'packing-complete'});
}
function qc267Snapshot(){
 const r=qc267Data(),damages=qc266Data().incidents;
 const types=['tear','crush','moisture','seal','surface'];
 const counts=Object.fromEntries(types.map(k=>[k,r.cases.filter(c=>c.defect===k).length]));
 const active=pack257Active(),box=active&&state.boxes.find(b=>b.id===active.boxId),manual=box&&qc267Active(box.id);
 const incidents=r.cases.slice(-32).reverse().map(c=>({...c,observations:c.observations.map(x=>({...x}))}));
 const top=types.filter(k=>counts[k]>0).sort((a,b)=>counts[b]-counts[a]);
 const suggestions=[];
 if(!r.cases.length)suggestions.push({type:'baseline'});
 if(counts.seal)suggestions.push({type:'seal',count:counts.seal});
 if(counts.crush)suggestions.push({type:'crush',count:counts.crush});
 if(counts.moisture)suggestions.push({type:'moisture',count:counts.moisture});
 if(counts.tear||counts.surface)suggestions.push({type:'pack',count:counts.tear+counts.surface});
 if(!r.settings.requirePreflight)suggestions.push({type:'optional'});
 if(!suggestions.length)suggestions.push({type:'monitor'});
 return {siteId:activeSiteId,since:r.since,settings:{...r.settings},stats:{...r.stats},cases:incidents,
  totalCases:r.totalCases,recordedDamageHistory:damages.length,defects:counts,topDefects:top,
  active:manual?{boxId:box.id,jobId:manual.j.id,step:manual.j.step,station:manual.j.activeStation,
   scanned:!!manual.m.scanned,verified:!!manual.m.verified,sealed:!!manual.m.sealed,
   held:!!cargoQualityHeld259(box),holdStatus:box.qualityHold259?.status||null,
   stationReady:qc260ValidStation(manual.j.activeStation)&&(!window.DocklineEquipment229?.healthy||window.DocklineEquipment229.healthy('pack',manual.j.activeStation)),
   signoff:qc267ValidSignoff(box,manual.j,manual.m),lastAudit:manual.m.preflight267?{...manual.m.preflight267}:null}:null,
  suggestions,causation:'unattributed; observed predecessors only',
  effectiveness:'Observed checks/corrections and subsequent actual outcomes; no randomized causal estimate'};
}

/* Dockline v2.6.8 — Native physical handling safety. This module never
 * creates carton damage, stock, shipments, revenue, or quality approvals.
 * Existing physics, cargo validators, holds, jobs and settlement are authoritative.
 */
const QC268_MAX_EVENTS=240,QC268_MAX_PROOFS=180;
function qc268Data(){
 const d=qc260Dept();
 if(!d.handling268||typeof d.handling268!=='object'||Array.isArray(d.handling268))
  d.handling268={policy:{dock:false,transfer:false,forklift:false},proofs:{},proofOrder:[],events:[],
   stats:{checks:0,passed:0,flagged:0,blocked:0,inbound:0,outbound:0,transfer:0,forkWarnings:0,forkCorrections:0,knownDamage:0},started:gameTimeAbsolute()};
 const r=d.handling268;
 if(!r.policy||typeof r.policy!=='object')r.policy={};
 for(const k of ['dock','transfer','forklift'])r.policy[k]=r.policy[k]===true;
 if(!r.proofs||typeof r.proofs!=='object'||Array.isArray(r.proofs))r.proofs={};
 if(!Array.isArray(r.proofOrder))r.proofOrder=[];
 if(!Array.isArray(r.events))r.events=[];
 if(!r.stats||typeof r.stats!=='object')r.stats={};
 for(const k of ['checks','passed','flagged','blocked','inbound','outbound','transfer','forkWarnings','forkCorrections','knownDamage'])
  if(!Number.isFinite(r.stats[k])||r.stats[k]<0)r.stats[k]=0;
 if(!Number.isFinite(r.started))r.started=gameTimeAbsolute();
 r.events=r.events.slice(-QC268_MAX_EVENTS);
 return r;
}
function qc268Event(kind,detail={},dedup=false){
 const r=qc268Data(),now=gameTimeAbsolute();
 const e={at:now,kind:String(kind).slice(0,40),boxId:Number.isFinite(detail.boxId)?detail.boxId:null,
  jobId:Number.isFinite(detail.jobId)?detail.jobId:null,role:String(detail.role||'').slice(0,28),
  issue:String(detail.issue||'').slice(0,80)};
 const last=r.events.at(-1);
 if(dedup&&last&&last.kind===e.kind&&last.boxId===e.boxId&&last.jobId===e.jobId&&last.issue===e.issue&&now-last.at<5)return false;
 r.events.push(e);if(r.events.length>QC268_MAX_EVENTS)r.events.splice(0,r.events.length-QC268_MAX_EVENTS);
 return true;
}
function qc268Policy(type,on){
 const r=qc268Data();if(typeof type==='string'&&['dock','transfer','forklift'].includes(type)&&typeof on==='boolean'){
  r.policy[type]=on;save();
 }
 return {...r.policy};
}
function qc268FirstDock(j){
 if(!j)return null;
 if(j.kind==='dockUnload'){
  const d=state.deliveries.find(x=>x.id===j.deliveryId);
  return d?deliveryBoxes(d).find(b=>b.status==='truck')||null:null;
 }
 if(j.kind==='dockLoad'){const found=state.boxes.filter(b=>b.orderId===j.orderId&&b.status==='atOutbound');
  return found.find(b=>!cargoQualityHeld259(b))||found[0]||null;}
 return null;
}
function qc268DockAssessment(j,role){
 if(!j||!['dockUnload','dockLoad'].includes(j.kind))return {ok:false,reason:'No native dock job'};
 if(!['worker','forklift'].includes(role)||j.kind==='dockLoad'&&role!=='worker')return {ok:false,reason:'Unsupported cargo handling role'};
 const b=qc268FirstDock(j),inbound=j.kind==='dockUnload';
 if(!b)return {ok:false,reason:'No carton at this native dock'};
 const truck=vehicleFor(inbound?'inbound':'outbound',inbound?j.deliveryId:j.orderId);
 const failures=[],observations=[];
 if(!truck||truck.phase!=='parked')failures.push('truck-not-parked');
 if(!inbound&&cargoQualityHeld259(b))failures.push('quality-hold');
 if(inbound){
  const d=state.deliveries.find(x=>x.id===j.deliveryId);
  if(d?.step!=='unloading')failures.push('dock-not-unloading');
  if(role==='forklift'){
   const p=j.dropPoint||null,connected=p&&tile(...p.split(',').map(Number))==='forkdrop'&&!!dropRoute(p.split(',').map(Number));
   if(!connected)failures.push('forklift-drop-route');
   if(p&&FORKDROP_CAP-dropLoad(p)<=0)failures.push('forklift-drop-full');
  }
 }else if(b.damaged||b.damage||b.qualityHold||b.qualityHold259)failures.push('quality-hold');
 if(b.damaged||b.damage||b.qualityHold||b.qualityHold259)observations.push('known-carton-damage');
 // Inbound cartons with already reported damage must reach the normal receiving/QC
 // lifecycle. We record their condition but never invent a repair or discard stock.
 return {ok:failures.length===0,jobId:j.id,boxId:b.id,kind:inbound?'inbound':'outbound',role,
  status:b.status,failures:[...new Set(failures)],observations};
}
function qc268ProofKey(kind,id,role=''){return String(kind)+':'+String(id)+':'+String(role);}
function qc268SaveProof(key,token){
 const r=qc268Data();if(!Object.prototype.hasOwnProperty.call(r.proofs,key))r.proofOrder.push(key);
 r.proofs[key]={token,at:gameTimeAbsolute()};
 while(r.proofOrder.length>QC268_MAX_PROOFS){const old=r.proofOrder.shift();delete r.proofs[old];}
}
function qc268ProofValid(key,token){return qc268Data().proofs[key]?.token===token;}
function qc268ProofClear(key){const r=qc268Data();delete r.proofs[key];r.proofOrder=r.proofOrder.filter(x=>x!==key);}
function qc268CheckDock(jobId,role='worker'){
 const j=state.jobs.find(j=>j.id===Number(jobId));const result=qc268DockAssessment(j,role);
 const r=qc268Data();r.stats.checks++;r.stats[result.ok?'passed':'flagged']++;
 if(result.ok){const key=qc268ProofKey('dock',j.id,role);qc268SaveProof(key,result.boxId+':'+result.status);}
 qc268Event(result.ok?'dock-pass':'dock-issue',{jobId:j?.id,boxId:result.boxId,role,issue:(result.failures||[]).join(',')},true);
 if(result.observations?.includes('known-carton-damage'))r.stats.knownDamage++;
 save();return result;
}
function qc268GateDock(j,role){
 // Stale or replayed native dock jobs may not settle cargo a second time.
 if(!j||!state.jobs.some(x=>x===j||x.id===j.id))return false;
 const result=qc268DockAssessment(j,role);
 if(!result.ok){
  if(!result.boxId)return true; // Native flow remains authoritative if no candidate exists.
  const r=qc268Data();r.stats.blocked++;qc268Event('dock-blocked',{jobId:j?.id,boxId:result.boxId,role,issue:result.failures.join(',')},true);
  return false;
 }
 const r=qc268Data();if(!r.policy.dock)return true;
 const key=qc268ProofKey('dock',j.id,role),token=result.boxId+':'+result.status;
 if(qc268ProofValid(key,token))return true;
 r.stats.blocked++;qc268Event('preflight-required',{jobId:j.id,boxId:result.boxId,role,issue:result.kind},true);
 return false;
}
function qc268DockCommitted(j,role,batch){
 if(!batch?.length)return;
 const r=qc268Data(),inbound=j.kind==='dockUnload';
 r.stats[inbound?'inbound':'outbound']+=batch.length;
 for(const b of batch){qc268Event(inbound?'unloaded':'outbound-shipped',{boxId:b.id,jobId:j.id,role,issue:b.status});
  if(inbound&&(b.damaged||b.damage||b.qualityHold||b.qualityHold259))r.stats.knownDamage++;}
 qc268ProofClear(qc268ProofKey('dock',j.id,role));
}
function qc268TransferAssessment(j,b,leg){
 if(!j||!b||!leg)return {ok:false,reason:'No native transfer'};
 const outbound=leg.stage==='outbound'||leg.stage==='shipping'||j.kind==='crossOut';
 const failures=[];
 if(outbound&&cargoQualityHeld259(b))failures.push('quality-hold');
 const pathRole=j.activeRole||'worker';
 return {ok:failures.length===0,jobId:j.id,boxId:b.id,stage:String(leg.stage||j.kind),status:b.status,
  role:pathRole,failures};
}
function qc268CheckTransfer(boxId){
 const b=state.boxes.find(x=>x.id===Number(boxId)),j=b&&state.jobs.find(j=>j.boxId===b.id&&(j.kind==='crossOut'||['outbound','shipping'].includes(jobLegs(j)[j.step]?.stage)));
 const leg=j&&jobLegs(j)[j.step],result=qc268TransferAssessment(j,b,leg),r=qc268Data();
 r.stats.checks++;r.stats[result.ok?'passed':'flagged']++;
 if(result.ok)qc268SaveProof(qc268ProofKey('transfer',j.id,b.id),j.step+':'+b.status);
 qc268Event(result.ok?'transfer-pass':'transfer-issue',{boxId:b?.id,jobId:j?.id,issue:(result.failures||[]).join(',')},true);
 save();return result;
}
function qc268GateTransfer(j,b,leg){
 const result=qc268TransferAssessment(j,b,leg);
 if(!result.ok){const r=qc268Data();r.stats.blocked++;qc268Event('transfer-blocked',{boxId:b?.id,jobId:j?.id,issue:result.failures?.join(',')},true);return false;}
 if(!qc268Data().policy.transfer)return true;
 // Require signoff only at outbound-bound transfer stages, not on every storage move.
 if(!['outbound','shipping'].includes(leg?.stage)&&j?.kind!=='crossOut')return true;
 if(qc268ProofValid(qc268ProofKey('transfer',j.id,b.id),j.step+':'+b.status))return true;
 qc268Data().stats.blocked++;qc268Event('transfer-signoff-required',{boxId:b.id,jobId:j.id},true);return false;
}
function qc268TransferCommitted(j,b,leg){
 if(!b||!j)return;
 const r=qc268Data();r.stats.transfer++;
 qc268ProofClear(qc268ProofKey('transfer',j.id,b.id));
 qc268Event('transfer-complete',{boxId:b.id,jobId:j.id,role:j.activeRole,issue:String(leg?.stage||j.kind)});
}
function qc268ForkAssessment(x,stage){
 if(!x)return {ok:false,failures:['no-active-forklift']};
 const {agent:a,manual:m,job:j}=x,failures=[],notes=[];
 const speed=Math.abs(Number(m.drive251?.speed)||0),center=Number(m.loadCenter254??100),stability=Number(m.lastStability251??100);
 if(speed>.12)failures.push('forklift-not-stopped');
 if(stage==='pickup'&&m.forkHeight!==0)failures.push('forks-not-lowered');
 if(stage==='pickup'&&center<70)failures.push('off-center-load');
 if(stage==='drop'&&m.forkHeight!==0)failures.push('forks-not-lowered');
 if(m.lastSafety251&&['obstacle','high-forks','load-off-center','load-sway'].includes(m.lastSafety251))notes.push(m.lastSafety251);
 if(m.carrying&&stability<68&&speed>.05)failures.push('load-sway');
 return {ok:failures.length===0,jobId:j.id,vehicleId:a.id,stage,loadCenter:center,stability,
  speed,failures,observations:notes,carrying:!!m.carrying};
}
function qc268CheckFork(stage='pickup'){
 const x=fork250Active();if(!['pickup','drop'].includes(stage))return {ok:false,reason:'Unsupported checkpoint'};
 const result=qc268ForkAssessment(x,stage),r=qc268Data();r.stats.checks++;r.stats[result.ok?'passed':'flagged']++;
 if(result.ok)qc268SaveProof(qc268ProofKey('fork',result.jobId,stage),result.vehicleId+':'+result.carrying+':'+result.loadCenter);
 qc268Event(result.ok?'fork-pass':'fork-issue',{jobId:result.jobId,role:stage,issue:(result.failures||[]).join(',')},true);
 save();return result;
}
function qc268GateFork(x,stage){
 const result=qc268ForkAssessment(x,stage);
 if(!result.ok){qc268Data().stats.blocked++;qc268Event('fork-blocked',{jobId:result.jobId,role:stage,issue:result.failures.join(',')},true);return false;}
 if(!qc268Data().policy.forklift)return true;
 const key=qc268ProofKey('fork',result.jobId,stage),token=result.vehicleId+':'+result.carrying+':'+result.loadCenter;
 if(qc268ProofValid(key,token))return true;
 qc268Data().stats.blocked++;qc268Event('fork-signoff-required',{jobId:result.jobId,role:stage},true);return false;
}
function qc268ForkCommitted(j,stage){
 qc268ProofClear(qc268ProofKey('fork',j.id,stage));
 qc268Event(stage==='pickup'?'forklift-picked-up':'forklift-dropped',{jobId:j.id,role:'forklift'});
}
function qc268ForkTelemetry(x,r){
 if(!x||!r)return;
 const {manual:m,job:j}=x,warn=String(r.warning||'');
 if(warn&&warn!==m.qc268LastWarning){qc268Data().stats.forkWarnings++;qc268Event('forklift-warning',{jobId:j.id,role:'forklift',issue:warn});}
 if(!warn&&m.qc268LastWarning){qc268Data().stats.forkCorrections++;qc268Event('forklift-condition-cleared',{jobId:j.id,role:'forklift',issue:m.qc268LastWarning});}
 m.qc268LastWarning=warn;
}
function qc268CorrectFork(){
 const x=fork250Active();if(!x)return {ok:false,reason:'No active native forklift'};
 const m=x.manual,pose=m.drive251,had=!!m.lastSafety251;
 if(Math.abs(pose?.speed||0)>.001){
  // Same native vehicle physics, no teleport and no direct speed overwrite.
  for(let i=0;i<8&&Math.abs(m.drive251?.speed||0)>.001;i++)fork251Drive({brake:true,throttle:0},.1);
 }
 if(!m.carrying&&m.forkHeight>0)fork250Lift(-1);
 const fixed=qc268ForkAssessment(x,m.carrying?'drop':'pickup');
 if(fixed.ok&&had&&!m.lastSafety251)qc268Event('forklift-corrected',{jobId:x.job.id,role:'forklift'});
 save();return {...fixed,ok:fixed.ok&&!['obstacle','high-forks','load-off-center','load-sway'].includes(m.lastSafety251)};
}
function qc268Snapshot(){
 const r=qc268Data();
 const docks=state.jobs.filter(j=>['dockUnload','dockLoad'].includes(j.kind)).slice(0,16).map(j=>{
  const role=j.kind==='dockLoad'?'worker':j.activeRole==='forklift'?'forklift':'worker';
  const review=qc268DockAssessment(j,role);
  return {...review,jobId:j.id,role,kind:j.kind==='dockLoad'?'outbound':'inbound',
   cleared:review.ok&&qc268ProofValid(qc268ProofKey('dock',j.id,role),review.boxId+':'+review.status)};
 });
 const transfers=state.jobs.filter(j=>j.boxId&&j.kind!=='dockLoad'&&j.kind!=='dockUnload').filter(j=>{
  const leg=jobLegs(j)[j.step];return j.kind==='crossOut'||leg&&['outbound','shipping'].includes(leg.stage);
 }).slice(0,12).map(j=>{
  const b=state.boxes.find(b=>b.id===j.boxId),leg=jobLegs(j)[j.step];
  const review=qc268TransferAssessment(j,b,leg||{stage:'outbound'});
  return {...review,cleared:review.ok&&qc268ProofValid(qc268ProofKey('transfer',j.id,b?.id),j.step+':'+b?.status)};
 });
 const fork=fork250Active();return {siteId:activeSiteId,policy:{...r.policy},stats:{...r.stats},
  docks,transfers,fork:fork?{...qc268ForkAssessment(fork,fork.manual.carrying?'drop':'pickup'),
   stage:fork.manual.carrying?'drop':'pickup',lastWarning:fork.manual.lastSafety251||'',forkHeight:fork.manual.forkHeight}:null,
  events:r.events.slice(-24).reverse().map(e=>({...e})),
  interpretation:'Recorded checks and original native transactions, not causal proof of prevented damage or cash savings'};
}

/* Dockline v2.6.9 — deterministic impact-to-original-carton provenance.
 * Only actual loaded manual-forklift physics can create a new damaged carton.
 * Supplier pallets have no native carton link and NEVER create carton damage.
 * The existing dock gateway, stock entities, QC hold, repair and shipping own
 * all real mutations and settlements. No shadow cartons, fees, orders or RNG.
 */
const QC269_MAX_EVENTS=200,QC269_MAX_HAZARDS=180;
function qc269Data(){
 const d=qc260Dept();
 if(!d.physics269||typeof d.physics269!=='object'||Array.isArray(d.physics269))
  d.physics269={version:1,since:gameTimeAbsolute(),protectiveStop:false,events:[],hazards:[],next:1,
   stats:{loadedImpacts:0,unsafeLoadedRuns:0,protectiveStops:0,nearMisses:0,damagedCartons:0,clearedByQC:0,unlinkedPalletEvents:0,forkliftCartons:0,forkliftBatches:0}};
 const p=d.physics269;
 if(!Array.isArray(p.events))p.events=[];
 if(!Array.isArray(p.hazards))p.hazards=[];
 if(!Number.isInteger(p.next)||p.next<1)p.next=1;
 p.protectiveStop=p.protectiveStop===true;
 if(!p.stats||typeof p.stats!=='object')p.stats={};
 for(const k of ['loadedImpacts','unsafeLoadedRuns','protectiveStops','nearMisses','damagedCartons','clearedByQC','unlinkedPalletEvents','forkliftCartons','forkliftBatches'])
  if(!Number.isFinite(p.stats[k])||p.stats[k]<0)p.stats[k]=0;
 if(!Number.isFinite(p.since))p.since=gameTimeAbsolute();
 if(p.events.length>QC269_MAX_EVENTS)p.events=p.events.slice(-QC269_MAX_EVENTS);
 if(p.hazards.length>QC269_MAX_HAZARDS)p.hazards=p.hazards.slice(-QC269_MAX_HAZARDS);
 return p;
}
function qc269Event(kind,x,extra={}){
 const p=qc269Data(),e={id:p.next++,at:gameTimeAbsolute(),kind:String(kind).slice(0,36),
  jobId:Number.isFinite(x?.job?.id)?x.job.id:Number.isFinite(extra.jobId)?extra.jobId:null,
  vehicleId:Number.isFinite(x?.agent?.id)?x.agent.id:null,boxId:Number.isFinite(extra.boxId)?extra.boxId:null,
  speed:Number.isFinite(extra.speed)?Math.round(extra.speed*1000)/1000:null,
  stability:Number.isFinite(extra.stability)?Math.round(extra.stability*10)/10:null,
  center:Number.isFinite(extra.center)?Math.round(extra.center):null,category:String(extra.category||'').slice(0,32)};
 p.events.push(e);if(p.events.length>QC269_MAX_EVENTS)p.events.shift();return e;
}
function qc269SetProtection(value){
 const p=qc269Data();if(typeof value==='boolean'){p.protectiveStop=value;save();}
 return {protectiveStop:p.protectiveStop};
}
// Protective stop is opt-in. The original native swept-path solver computes
// the prospective outcome, but no move is committed after an unsafe prediction.
// It prevents movement, NOT a made-up cash loss or a proven avoided defect.
function qc269GuardFork(x,before,result){
 const p=qc269Data(),m=x?.manual,j=x?.job;
 if(!p.protectiveStop||!m?.carrying||!j)return result;
 const speed=Math.abs(Number(before?.speed)||0),center=Number(m.loadCenter254??100);
 const imminentImpact=!!result.blocked&&speed>=.12;
 const criticalLoad=center<65&&speed>.08 || result.stability<48&&speed>.08;
 if(!imminentImpact&&!criticalLoad)return result;
 const key=imminentImpact?'obstacle':'unstable-load';
 if(m.qc269LastProtection!==key){p.stats.protectiveStops++;qc269Event('protective-stop',x,{speed,stability:result.stability,center,category:key});}
 m.qc269LastProtection=key;
 // Emergency halt at the last valid pose; original cargo/agent/job stay put.
 return {...result,blocked:true,warning:'protective-stop',pose:{...before,speed:0,steer:0},protected269:true};
}
function qc269ObserveFork(x,before,result,dt){
 const p=qc269Data(),m=x?.manual,j=x?.job;
 if(!m||!j)return;
 if(!m.carrying){m.qc269UnsafeTime=0;m.qc269LastProtection=null;return;}
 const speed=Math.abs(Number(before?.speed)||0),center=Number(m.loadCenter254??100),stability=Number(result.stability??100);
 if(!result.protected269)m.qc269LastProtection=null;
 const actualImpact=!!result.blocked&&!result.protected269&&result.warning==='obstacle';
 const unsteady= !result.protected269&&Math.abs(Number(result.pose?.speed)||0)>.08&&
  (stability<48 || center<60);
 m.qc269UnsafeTime=unsteady?Math.min(10,(Number(m.qc269UnsafeTime)||0)+Math.max(0,Number(dt)||0)):0;
 const hard=actualImpact&&speed>=.22;
 const sustained=unsteady&&m.qc269UnsafeTime>=.7;
 if(!hard&&!sustained){
  if(actualImpact&&!m.qc269NearMiss){p.stats.nearMisses++;qc269Event('loaded-near-miss',x,{speed,stability,center,category:'obstacle'});m.qc269NearMiss=true;}
  if(!actualImpact)m.qc269NearMiss=false;
  return;
 }
 // One native loading trip can register at most one pending damage event.
 if(j.qc269Pending)return;
 const category=hard?'impact':'unstable-load',reason=hard?'crushed carton from loaded forklift impact':'crushed carton from unstable loaded forklift';
 if(m.type!=='inbound'||j.kind!=='dockUnload'){
  p.stats.unlinkedPalletEvents++;
  qc269Event('unlinked-pallet-hazard',x,{speed,stability,center,category});
  // This is a real pallet hazard, but the native supplier pallet has no
  // carton identifier. Do not guess a carton or allocate damaged stock.
  j.qc269Pending={unlinked:true,category};return;
 }
 const d=state.deliveries.find(d=>d.id===j.deliveryId),truckBoxes=d?deliveryBoxes(d).filter(b=>b.status==='truck'):[];
 if(!truckBoxes.length)return;
 const proof=qc269Event('loaded-impact',x,{speed,stability,center,category});
 j.qc269Pending={incidentId:proof.id,jobId:j.id,vehicleId:x.agent.id,category,reason,
  speed:proof.speed,stability:proof.stability,center:proof.center,at:proof.at,deliveryId:j.deliveryId};
 if(hard)p.stats.loadedImpacts++;else p.stats.unsafeLoadedRuns++;
}
// Called ONLY after the native dock has selected its real unloading batch.
// Damage is assigned to an ORIGINAL selected carton. No extra box/job/stock.
function qc269CommitUnload(j,batch){
 if(!j||!Array.isArray(batch)||!batch.length)return false;
 const p=qc269Data();
 // Count only cartons selected by the original native forklift unload;
 // per-box lifetime stamp prevents double counting after save or replay.
 const newlyMoved=batch.filter(b=>b&&b.deliveryId===j.deliveryId&&!b.qc269InboundCounted);
 if(newlyMoved.length){p.stats.forkliftCartons+=newlyMoved.length;p.stats.forkliftBatches++;}
 for(const b of newlyMoved)b.qc269InboundCounted=true;
 const event=j.qc269Pending;
 if(!event||event.unlinked)return false;
 if(event.jobId!==j.id||event.deliveryId!==j.deliveryId)return false;
 const b=batch.find(b=>b&&b.deliveryId===j.deliveryId&&!cargoQualityHeld259(b));
 delete j.qc269Pending; // Job may unload another batch; never reuse this event.
 if(!b)return false;
 if(b.handlingDamage269?.incidentId===event.incidentId)return false;
 b.damaged=true;
 b.handlingDamage269={incidentId:event.incidentId,jobId:j.id,deliveryId:j.deliveryId,
  vehicleId:event.vehicleId,at:event.at,category:event.category,reason:event.reason,
  speed:event.speed,stability:event.stability,center:event.center,resolved:false};
 p.stats.damagedCartons++;
 const record=qc269Event('carton-damaged',null,{boxId:b.id,jobId:j.id,speed:event.speed,stability:event.stability,center:event.center,category:event.category});
 p.hazards.push({id:record.id,at:record.at,boxId:b.id,deliveryId:j.deliveryId,
  impactId:event.incidentId,kind:event.category,confirmed:'native-loaded-forklift',resolved:false});
 if(p.hazards.length>QC269_MAX_HAZARDS)p.hazards.shift();
 qc267Trace(b,'handling',{stage:'loaded-forklift-impact',role:'forklift',from:String(j.id),to:event.category});
 qc2610Open(b,j);
 return true;
}
// The original QC system clears the original box only AFTER physical return.
function qc269Resolved(b){
 const record=b?.handlingDamage269;if(!record||record.resolved)return false;
 record.resolved=true;record.resolvedAt=gameTimeAbsolute();
 const p=qc269Data();p.stats.clearedByQC++;
 const h=p.hazards.find(e=>e.boxId===b.id&&e.impactId===record.incidentId);
 if(h){h.resolved=true;h.resolvedAt=record.resolvedAt;}
 qc269Event('damage-cleared-by-QC',null,{boxId:b.id,jobId:record.jobId,category:record.category});return true;
}
function qc269Snapshot(){
 const p=qc269Data(),damaged=state.boxes.filter(b=>b.handlingDamage269&&!b.handlingDamage269.resolved&&cargoQualityHeld259(b));
 const inProgress=state.jobs.filter(j=>j.qc269Pending&&!j.qc269Pending.unlinked).map(j=>({jobId:j.id,deliveryId:j.deliveryId,
  incident:j.qc269Pending.category,at:j.qc269Pending.at}));
 const counts={};for(const h of p.hazards)counts[h.kind]=(counts[h.kind]||0)+1;
 return {siteId:activeSiteId,at:gameTimeAbsolute(),protectiveStop:p.protectiveStop,stats:{...p.stats},
  damaged:damaged.slice(0,24).map(b=>({boxId:b.id,status:b.status,orderId:b.orderId??null,
    stage:b.qualityHold259?.status||'receiving/awaiting packing',reason:b.handlingDamage269.reason,
    incidentId:b.handlingDamage269.incidentId})),
  pending:inProgress,incidents:p.hazards.slice(-36).reverse().map(h=>({...h})),
  events:p.events.slice(-32).reverse().map(e=>({...e})),counts,
  observedForkliftDamagePercent:p.stats.forkliftCartons?Math.round(p.stats.damagedCartons/p.stats.forkliftCartons*1000)/10:null,
  interpretation:'Deterministic modeled incidents from actual loaded forklift physics. Protective stops are observed interventions, not proven avoided damage or money.'};
}

/* Dockline v2.6.10 — physical incident response on original cartons.
 * Safety officers are personnel, NOT shadow cargo handlers. A safety case
 * cannot repair a carton, remove a native quality hold or settle an order.
 */
const QC2610_HIRE=1150,QC2610_WAGE=30,QC2610_SCENE_SECONDS=8,QC2610_CHECK_SECONDS=4;
function qc2610Data(){
 const d=qc260Dept();
 if(!d.response2610||typeof d.response2610!=='object'||Array.isArray(d.response2610))
  d.response2610={version:1,next:1,officers:[],cases:[],history:[],stats:{opened:0,investigated:0,siteSecured:0,recovered:0,cleared:0,blockedReleases:0,reroutes:0}};
 const r=d.response2610;
 if(!Array.isArray(r.officers))r.officers=[];
 if(!Array.isArray(r.cases))r.cases=[];
 if(!Array.isArray(r.history))r.history=[];
 if(!Number.isInteger(r.next)||r.next<1)r.next=1;
 if(!r.stats||typeof r.stats!=='object')r.stats={};
 for(const k of ['opened','investigated','siteSecured','recovered','cleared','blockedReleases','reroutes'])
  if(!Number.isFinite(r.stats[k])||r.stats[k]<0)r.stats[k]=0;
 if(r.cases.length>220)r.cases=r.cases.filter(x=>x.status!=='cleared').concat(r.cases.filter(x=>x.status==='cleared').slice(-60));
 if(r.history.length>140)r.history=r.history.slice(-140);
 return r;
}
function qc2610Event(caseId,kind,officerId=null){
 const r=qc2610Data();r.history.push({caseId,kind,officerId,at:gameTimeAbsolute()});
 if(r.history.length>140)r.history.shift();
}
function qc2610Quarantined(b){
 if(!b?.incidentQuarantine2610||b.incidentQuarantine2610.status==='cleared')return false;
 const q=b.incidentQuarantine2610;
 // Fail closed even if the case history is missing or corrupt.
 return true;
}
function qc2610Open(b,j){
 const proof=b?.handlingDamage269;
 if(!proof||proof.resolved||!Number.isFinite(proof.incidentId)||proof.jobId!==j?.id||proof.deliveryId!==j?.deliveryId)return false;
 const r=qc2610Data();
 if(r.cases.some(c=>c.boxId===b.id&&c.impactId===proof.incidentId))return false;
 const key=typeof j.dropPoint==='string'&&qc261Point(j.dropPoint)?j.dropPoint:null;
 const c={id:r.next++,boxId:b.id,impactId:proof.incidentId,jobId:j.id,deliveryId:j.deliveryId,
  evidence:proof.category,vehicleId:proof.vehicleId,speed:proof.speed,stability:proof.stability,loadCenter:proof.center,impactAt:proof.at,sceneKey:key,openedAt:gameTimeAbsolute(),status:'reported',officerId:null,
  onSiteRecovered:false,confirmed:false,actualClearance:false,inspectedAt:null};
 r.cases.push(c);r.stats.opened++;qc2611RegisterCase(c);
 b.incidentQuarantine2610={caseId:c.id,impactId:c.impactId,status:'active'};
 qc2610Event(c.id,'original-carton-quarantined');return true;
}
function qc2610Access(key,origin){
 const p=qc261Point(key);if(!p||!origin)return null;
 const targets=[p,...nbr(...p)];let best=null;
 for(const dest of targets){const route=qc261Route(origin,dest);if(route&&(!best||route.length<best.route.length))best={key:K(...dest),route};}
 return best;
}
function qc2610Spawn(){
 const entries=[...all('inbound'),...all('outbound'),...all('pick'),...all('pack')];
 for(const p of entries)if(qc261Route(p,p))return [...p];
 return null;
}
function qc2610Hire(){
 if(state.cash<QC2610_HIRE)return {ok:false,reason:'Not enough cash to hire a safety officer.'};
 const start=qc2610Spawn();if(!start)return {ok:false,reason:'No accessible warehouse entrance.'};
 state.cash-=QC2610_HIRE;state.expenses=(state.expenses||0)+QC2610_HIRE;
 window.DocklineFinance?.tagExpense?.(QC2610_HIRE,activeSiteId,'warehouse.safety','Safety officer recruitment');
 const r=qc2610Data(),i={id:r.next++,x:start[0],y:start[1],stationKey:K(...start),boxId:null,caseId:null,
  phase261:'idle',route261:[],target261:null,remaining:0,completed:0,carryBox261:null};
 r.officers.push(i);save();return {ok:true,officerId:i.id};
}
function qc2610ReleaseStaff(id){
 const r=qc2610Data(),i=r.officers.find(x=>x.id===Number(id));
 if(!i||i.caseId!==null)return {ok:false,reason:'Officer is busy.'};
 r.officers=r.officers.filter(x=>x!==i);save();return {ok:true};
}
function qc2610Case(id){return qc2610Data().cases.find(c=>c.id===Number(id))||null;}
function qc2610Plan(i,key,phase){
 const target=qc2610Access(key,[Math.round(i.x),Math.round(i.y)]);
 if(!target)return false;
 i.route261=target.route.slice(1);i.target261=target.key;i.phase261=phase;i.routeBlocked261=false;
 return true;
}
function qc2610Assign(id,officerId){
 const c=qc2610Case(id),i=qc2610Data().officers.find(x=>x.id===Number(officerId));
 if(!c||!['reported','route-blocked'].includes(c.status)||!i||i.caseId!==null)return {ok:false,reason:'Case or officer unavailable.'};
 const b=state.boxes.find(b=>b.id===c.boxId);
 if(!b||!qc2610Quarantined(b)||b.handlingDamage269?.incidentId!==c.impactId)return {ok:false,reason:'Original incident is no longer valid.'};
 if(!c.sceneKey||!qc2610Plan(i,c.sceneKey,'toScene'))return {ok:false,reason:'No walkable route to the recorded handling scene.'};
 i.caseId=c.id;i.boxId=null;c.officerId=i.id;c.status='responding';c.assignedAt=gameTimeAbsolute();
 if(!i.route261.length){i.phase261='securing';i.remaining=QC2610_SCENE_SECONDS;}
 qc2610Event(c.id,'officer-dispatched',i.id);qc2611OnAssigned(c,i);save();return {ok:true,phase:i.phase261};
}
function qc2610Cancel(id){
 const c=qc2610Case(id);if(!c||!['responding','route-blocked'].includes(c.status))return {ok:false,reason:'Only a pre-investigation response can be reassigned.'};
 const i=qc2610Data().officers.find(i=>i.id===c.officerId);
 if(!i||!['toScene','blockedRoute'].includes(i.phase261))return {ok:false,reason:'On-scene work must finish before changing officers.'};
 i.caseId=null;i.boxId=null;i.phase261='idle';i.route261=[];i.target261=null;i.remaining=0;
 c.officerId=null;c.status='reported';qc2611OnCancelled(c,i);qc2610Event(c.id,'pre-investigation-reassigned');save();return {ok:true};
}
function qc2610Checkpoint(c,from){
 const keys=[...all('pack'),...all('sort'),...all('inbound')].map(p=>K(...p));
 let best=null;
 for(const key of keys){const target=qc2610Access(key,from);if(target&&(!best||target.route.length<best.route.length))best=target;}
 return best;
}
function qc2610TickOfficer(i,dt){
 if(i.caseId===null)return;
 const c=qc2610Case(i.caseId),b=c?state.boxes.find(b=>b.id===c.boxId):null;
 if(!c||!b||b.handlingDamage269?.incidentId!==c.impactId){i.caseId=null;i.phase261='idle';i.route261=[];return;}
 if(['toScene','toCheckpoint'].includes(i.phase261)){
  const reached=qc261Advance(i,dt);
  if(i.routeBlocked261){if(c.status!=='route-blocked'){c.status='route-blocked';qc2610Data().stats.reroutes++;qc2610Event(c.id,'physical-route-blocked',i.id);}return;}
  if(c.status==='route-blocked')c.status='responding';
  if(reached){if(i.phase261==='toScene')qc2611OnScene(c,i);i.phase261=i.phase261==='toScene'?'securing':'recoveryCheck';i.remaining=i.phase261==='securing'?QC2610_SCENE_SECONDS:QC2610_CHECK_SECONDS;}
 }else if(i.phase261==='securing'){
  i.remaining=Math.max(0,i.remaining-Math.max(0,dt));
  if(!i.remaining){
   c.confirmed=b.handlingDamage269?.incidentId===c.impactId;
   c.inspectedAt=gameTimeAbsolute();c.status='scene-secured';
   qc2610Data().stats.investigated++;qc2610Data().stats.siteSecured++;
   qc2610Event(c.id,'native-impact-evidence-inspected',i.id);
   const next=qc2610Checkpoint(c,[Math.round(i.x),Math.round(i.y)]);
   if(!next){c.status='awaiting-route';i.phase261='waitingRoute';return;}
   c.checkpointKey=next.key;i.target261=next.key;i.route261=next.route.slice(1);i.phase261='toCheckpoint';
   if(!i.route261.length){i.phase261='recoveryCheck';i.remaining=QC2610_CHECK_SECONDS;}
  }
 }else if(i.phase261==='waitingRoute'){
  const next=qc2610Checkpoint(c,[Math.round(i.x),Math.round(i.y)]);
  if(next){c.checkpointKey=next.key;c.status='responding';i.target261=next.key;i.route261=next.route.slice(1);i.phase261='toCheckpoint';if(!i.route261.length){i.phase261='recoveryCheck';i.remaining=QC2610_CHECK_SECONDS;}}
 }else if(i.phase261==='recoveryCheck'){
  i.remaining=Math.max(0,i.remaining-Math.max(0,dt));
  if(!i.remaining){
   // The officer does not move the native carton: only the existing forklift,
   // receiving, packing and QC jobs own stock movement and clearance.
   c.onSiteRecovered=true;c.status='awaitingQC';c.recoveredAt=gameTimeAbsolute();qc2611OnRecovered(c,i);
   qc2610Data().stats.recovered++;qc2610Event(c.id,'physical-recovery-checkpoint-complete',i.id);
   i.caseId=null;i.phase261='idle';i.route261=[];i.completed=(i.completed||0)+1;
  }
 }
}
function qc2610Tick(dt){
 qc2611Tick(dt);
 const r=qc2610Data();state.payrollAccrued=(state.payrollAccrued||0)+r.officers.length*QC2610_WAGE*dt/HOUR;
 for(const i of r.officers)qc2610TickOfficer(i,dt);
 qc271Tick(dt);
}
function qc2610AfterQC(b){
 const c=qc2610Data().cases.find(c=>c.boxId===b?.id&&c.impactId===b.handlingDamage269?.incidentId&&c.status!=='cleared');
 if(!c)return false;c.actualClearance=true;qc2610Event(c.id,'original-carton-QC-returned');return true;
}
function qc2610Clear(id){
 const r=qc2610Data(),c=qc2610Case(id),b=c&&state.boxes.find(b=>b.id===c.boxId);
 if(!c||!b||c.status==='cleared'||b.incidentQuarantine2610?.caseId!==c.id||b.incidentQuarantine2610?.impactId!==c.impactId)
  return {ok:false,reason:'No matching active original-carton quarantine.'};
 if(!c.onSiteRecovered||c.status!=='awaitingQC'||!c.confirmed){r.stats.blockedReleases++;return {ok:false,reason:'An officer must physically investigate and complete recovery first.'};}
 if(!b.handlingDamage269?.resolved||cargoQualityHeld259(b)){
  r.stats.blockedReleases++;return {ok:false,reason:'Original carton still requires native QC approval and physical return.'};
 }
 c.status='cleared';c.clearedAt=gameTimeAbsolute();b.incidentQuarantine2610.status='cleared';
 r.stats.cleared++;qc2610Event(c.id,'quarantine-released-after-native-QC');save();return {ok:true,boxId:b.id};
}
function qc2610Snapshot(){
 const r=qc2610Data();return {siteId:activeSiteId,at:gameTimeAbsolute(),hireCost:QC2610_HIRE,wagePerHour:r.officers.length*QC2610_WAGE,
  stats:{...r.stats},officers:r.officers.map(i=>({id:i.id,x:i.x,y:i.y,phase:i.phase261,caseId:i.caseId,
   completed:i.completed||0,routeRemaining:i.route261?.length||0,blocked:!!i.routeBlocked261,remaining:i.remaining||0})),
  cases:r.cases.filter(c=>c.status!=='cleared').slice(-36).map(c=>({...c,
    nativeQCResolved:!!state.boxes.find(b=>b.id===c.boxId)?.handlingDamage269?.resolved,
    qualityHeld:!!cargoQualityHeld259(state.boxes.find(b=>b.id===c.boxId)),
    quarantined:qc2610Quarantined(state.boxes.find(b=>b.id===c.boxId))})).reverse(),
  cleared:r.cases.filter(c=>c.status==='cleared').length,history:r.history.slice(-26).reverse().map(e=>({...e}))};
}
function qc2610Draw({ctx,proj,camera}){
 const r=qc2610Data(),sc=Math.max(.42,camera.scale||1);
 for(const c of r.cases){if(c.status==='cleared'||!c.sceneKey)continue;
  const p=qc261Point(c.sceneKey);if(!p)continue;
  const t=proj(p[0]+.5,p[1]+.5,4);ctx.save();ctx.lineWidth=Math.max(1.3,1.6*sc);
  ctx.strokeStyle='#ffb45f';ctx.setLineDash([4*sc,3*sc]);ctx.beginPath();ctx.ellipse(t[0],t[1],13*sc,6*sc,0,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
  ctx.font=`bold ${Math.max(8,9*sc)}px system-ui`;ctx.textAlign='center';ctx.fillStyle='#ffce8b';ctx.fillText('Q-'+c.id,t[0],t[1]-12*sc);ctx.restore();
 }
 for(const i of r.officers){if(!Number.isFinite(i.x)||!Number.isFinite(i.y))continue;
  const x=i.x+.5,y=i.y+.5,p=proj(x,y,14),foot=proj(x,y,1),active=i.caseId!==null;
  ctx.save();if(i.route261?.length){const points=[[i.x,i.y],...i.route261];ctx.strokeStyle='#83dbea99';ctx.lineWidth=Math.max(1,1.3*sc);ctx.setLineDash([3*sc,3*sc]);ctx.beginPath();points.forEach(([xx,yy],n)=>{const q=proj(xx+.5,yy+.5,2);n?ctx.lineTo(...q):ctx.moveTo(...q)});ctx.stroke();ctx.setLineDash([]);}
  ctx.fillStyle='#071b25bb';ctx.beginPath();ctx.ellipse(foot[0],foot[1],7*sc,3*sc,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=active?'#ffbb67':'#76c1cc';ctx.strokeStyle='#143d4f';ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(p[0]-5*sc,p[1]+4*sc,10*sc,13*sc,2*sc);ctx.fill();ctx.stroke();
  ctx.fillStyle='#ffe0bc';ctx.beginPath();ctx.arc(p[0],p[1]+2*sc,4.6*sc,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#f6d873';ctx.fillRect(p[0]-6*sc,p[1]-3*sc,12*sc,2.4*sc);
  ctx.font=`bold ${Math.max(8,8*sc)}px system-ui`;ctx.textAlign='center';ctx.strokeStyle='#0c222a';ctx.lineWidth=2;ctx.strokeText('SO-'+i.id,p[0],p[1]-8*sc);ctx.fillStyle='#e9faff';ctx.fillText('SO-'+i.id,p[0],p[1]-8*sc);
  if(['securing','recoveryCheck'].includes(i.phase261)){ctx.strokeStyle='#dff4aa';ctx.beginPath();ctx.arc(p[0]+11*sc,p[1]+8*sc,4*sc,0,Math.PI*2);ctx.stroke();}ctx.restore();
 }
 qc271Draw({ctx,proj,camera});
}

/* Dockline v2.6.11 — route-aware safety-officer dispatcher.
 * Works on original v2.6.10 response cases/officers only. Never modifies
 * boxes, inventory, QC holds, cash, shipping, or native payment settlement.
 */
const QC2611_SLA={normal:180,high:90,emergency:45};
const QC2611_ORDER={normal:1,high:2,emergency:3};
let QC2611_AUTO_CALL=false;
function qc2611Data(){
 const r=qc2610Data();
 if(!r.dispatch2611||typeof r.dispatch2611!=='object'||Array.isArray(r.dispatch2611)){
  // Existing active v2.6.10 departments retain their manual policy until opt-in;
  // entirely new departments receive automatic response by default.
  const legacy=!!(r.officers.length||r.cases.length||r.history.length);
  r.dispatch2611={version:1,enabled:!legacy,strategy:'balanced',lastRunAt:-1e9,
   stats:{autoAssigned:0,manualAssigned:0,reassignments:0,emergencyPreemptions:0,
    blockedTransfers:0,sceneResponses:0,responseSeconds:0,missedTargets:0,
    completed:0,completionSeconds:0}};
 }
 const d=r.dispatch2611;
 d.enabled=d.enabled===true;
 if(!['balanced','nearest','fairness'].includes(d.strategy))d.strategy='balanced';
 if(!d.stats||typeof d.stats!=='object')d.stats={};
 for(const k of ['autoAssigned','manualAssigned','reassignments','emergencyPreemptions','blockedTransfers','sceneResponses','responseSeconds','missedTargets','completed','completionSeconds'])
  if(!Number.isFinite(d.stats[k])||d.stats[k]<0)d.stats[k]=0;
 if(!Number.isFinite(d.lastRunAt))d.lastRunAt=-1e9;
 return d;
}
function qc2611Evidence(c){
 const speed=typeof c?.speed==='number'?c.speed:NaN,
  stability=typeof c?.stability==='number'?c.stability:NaN,
  center=typeof c?.loadCenter==='number'?c.loadCenter:NaN;
 // Deterministic *gameplay* urgency, supported by recorded impact telemetry.
 // This is not a real-world accident severity or medical hazard classification.
 if(c?.evidence==='impact'&&Number.isFinite(speed)&&speed>=.40 ||
  Number.isFinite(stability)&&stability<30 || Number.isFinite(center)&&center<38)return 'emergency';
 if(c?.evidence==='impact'&&Number.isFinite(speed)&&speed>=.25 ||
  Number.isFinite(stability)&&stability<55 || Number.isFinite(center)&&center<65)return 'high';
 return 'normal';
}
function qc2611RegisterCase(c){
 if(!c)return;
 if(!['normal','high','emergency'].includes(c.evidenceTier2611))c.evidenceTier2611=qc2611Evidence(c);
 if(!['normal','high','emergency'].includes(c.requestPriority2611))c.requestPriority2611=null;
 qc2611Data(); // Ensure state has persisted configuration when opening a native case.
}
function qc2611Priority(c){
 if(!c)return 'normal';
 const tier=['normal','high','emergency'].includes(c.evidenceTier2611)?c.evidenceTier2611:qc2611Evidence(c);
 const requested=['normal','high','emergency'].includes(c.requestPriority2611)?c.requestPriority2611:'normal';
 return QC2611_ORDER[requested]>QC2611_ORDER[tier]?requested:tier;
}
function qc2611SetPriority(id,priority){
 const c=qc2610Case(id);
 if(!c||c.status==='cleared'||!['auto','normal','high','emergency'].includes(priority))return {ok:false,reason:'Unavailable case or invalid priority.'};
 c.requestPriority2611=priority==='auto'?null:priority;
 c.priorityChangedAt2611=gameTimeAbsolute();
 qc2610Event(c.id,'response-priority-adjusted',null);
 save();return {ok:true,priority:qc2611Priority(c),evidence:qc2611Evidence(c)};
}
function qc2611Configure(patch){
 const d=qc2611Data();
 if(!patch||typeof patch!=='object')return {ok:false,reason:'Invalid dispatcher configuration.'};
 if(Object.prototype.hasOwnProperty.call(patch,'enabled')){
  if(typeof patch.enabled!=='boolean')return {ok:false,reason:'Automatic mode must be true or false.'};
 }
 if(Object.prototype.hasOwnProperty.call(patch,'strategy')&&!['balanced','nearest','fairness'].includes(patch.strategy))
  return {ok:false,reason:'Unknown scheduling strategy.'};
 if(Object.prototype.hasOwnProperty.call(patch,'enabled'))d.enabled=patch.enabled;
 if(Object.prototype.hasOwnProperty.call(patch,'strategy'))d.strategy=patch.strategy;
 qc2610Event(null,'dispatch-policy-updated',null);save();return {ok:true,enabled:d.enabled,strategy:d.strategy};
}
function qc2611OnAssigned(c,i){
 const d=qc2611Data(),t=gameTimeAbsolute();
 qc2611RegisterCase(c);
 if(!Number.isFinite(c.firstAssignedAt2611))c.firstAssignedAt2611=t;
 c.lastAssignedAt2611=t;c.dispatchSource2611=QC2611_AUTO_CALL?'auto':'manual';
 i.assignments2611=(Number(i.assignments2611)||0)+1;
 if(QC2611_AUTO_CALL)d.stats.autoAssigned++;else d.stats.manualAssigned++;
 if(i.phase261==='securing')qc2611OnScene(c,i);
}
function qc2611OnCancelled(c,i){
 if(!c||!i)return;
 const d=qc2611Data();d.stats.reassignments++;
 c.reassigned2611=(Number(c.reassigned2611)||0)+1;
 c.lastReassignedAt2611=gameTimeAbsolute();
}
function qc2611OnScene(c,i){
 if(!c||Number.isFinite(c.sceneArrivedAt2611))return;
 const now=gameTimeAbsolute(),d=qc2611Data();c.sceneArrivedAt2611=now;
 const seconds=Math.max(0,now-(Number(c.openedAt)||0));
 d.stats.sceneResponses++;d.stats.responseSeconds+=seconds;
 c.responseSeconds2611=seconds;c.responseTarget2611=QC2611_SLA[qc2611Priority(c)];
 if(seconds>c.responseTarget2611){d.stats.missedTargets++;c.missedTarget2611=true;}
 qc2610Event(c.id,'officer-arrived-at-incident',i?.id??null);
}
function qc2611OnRecovered(c,i){
 if(!c||Number.isFinite(c.recoveryCompletedAt2611))return;
 const d=qc2611Data(),t=gameTimeAbsolute();c.recoveryCompletedAt2611=t;
 d.stats.completed++;d.stats.completionSeconds+=Math.max(0,t-(Number(c.openedAt)||0));
 qc2610Event(c.id,'officer-response-time-recorded',i?.id??null);
}
function qc2611Route(i,c){
 if(!i||!c?.sceneKey||!Number.isFinite(i.x)||!Number.isFinite(i.y))return null;
 return qc2610Access(c.sceneKey,[Math.round(i.x),Math.round(i.y)]);
}
function qc2611Score(i,route,d){
 const length=Math.max(0,route.route.length-1),work=(Number(i.assignments2611)||0)+Math.max(0,Number(i.completed)||0);
 if(d.strategy==='nearest')return length*24+work;
 if(d.strategy==='fairness')return length*5+work*16;
 return length*12+work*7;
}
function qc2611Available(){
 return qc2610Data().officers.filter(i=>i.caseId===null&&i.phase261==='idle'&&Number.isFinite(i.x)&&Number.isFinite(i.y));
}
function qc2611Best(c,officers,d){
 let winner=null;
 for(const i of officers){const route=qc2611Route(i,c);if(!route)continue;
  const score=qc2611Score(i,route,d);
  if(!winner||score<winner.score||(score===winner.score&&i.id<winner.i.id))winner={i,score,steps:route.route.length-1};
 }
 return winner;
}
function qc2611AssignAuto(c,i){
 QC2611_AUTO_CALL=true;
 try{return qc2610Assign(c.id,i.id);}finally{QC2611_AUTO_CALL=false;}
}
function qc2611Queue(){
 const t=gameTimeAbsolute();
 return qc2610Data().cases.filter(c=>c.officerId==null&&['reported','route-blocked'].includes(c.status))
  .filter(c=>{const b=state.boxes.find(b=>b.id===c.boxId);return !!b&&qc2610Quarantined(b)&&b.handlingDamage269?.incidentId===c.impactId;})
  .sort((a,b)=>QC2611_ORDER[qc2611Priority(b)]-QC2611_ORDER[qc2611Priority(a)] ||
   (Number.isFinite(a.openedAt)?a.openedAt:t)-(Number.isFinite(b.openedAt)?b.openedAt:t)||a.id-b.id);
}
function qc2611HandleBlocked(d,now){
 const r=qc2610Data();
 for(const c of r.cases){
  if(c.status!=='route-blocked'||c.officerId===null){delete c.blockedSince2611;continue;}
  const assigned=r.officers.find(i=>i.id===c.officerId);
  // Do not revoke after the officer reached the scene or while returning to checkpoint.
  if(!assigned||!['toScene','blockedRoute'].includes(assigned.phase261))continue;
  if(!Number.isFinite(c.blockedSince2611))c.blockedSince2611=now;
  if(now-c.blockedSince2611<8)continue;
  const alternative=qc2611Best(c,qc2611Available().filter(i=>i.id!==assigned.id),d);
  if(!alternative)continue;
  const off=qc2610Cancel(c.id);if(!off.ok)continue;
  const result=qc2611AssignAuto(c,alternative.i);
  if(result.ok){d.stats.blockedTransfers++;delete c.blockedSince2611;qc2610Event(c.id,'blocked-route-safe-transfer',alternative.i.id);}
 }
}
function qc2611Preempt(d,queued,now){
 if(!queued.length||QC2611_ORDER[qc2611Priority(queued[0])]<2)return false;
 const target=queued[0],r=qc2610Data();let choice=null;
 for(const i of r.officers){
  if(i.caseId===null||!['toScene','blockedRoute'].includes(i.phase261))continue;
  const existing=r.cases.find(c=>c.id===i.caseId);if(!existing||existing.status==='cleared')continue;
  if(QC2611_ORDER[qc2611Priority(existing)]>=QC2611_ORDER[qc2611Priority(target)])continue;
  if(Number.isFinite(existing.sceneArrivedAt2611))continue;
  if(Number.isFinite(existing.lastReassignedAt2611)&&now-existing.lastReassignedAt2611<12)continue;
  if((Number(existing.reassigned2611)||0)>=3)continue;
  const route=qc2611Route(i,target);if(!route)continue;
  const score=qc2611Score(i,route,d)+QC2611_ORDER[qc2611Priority(existing)]*100;
  if(!choice||score<choice.score)choice={i,existing,score};
 }
 if(!choice)return false;
 const cancel=qc2610Cancel(choice.existing.id);if(!cancel.ok)return false;
 const result=qc2611AssignAuto(target,choice.i);
 if(result.ok){d.stats.emergencyPreemptions++;qc2610Event(target.id,'higher-priority-response-preempted',choice.i.id);return true;}
 return false;
}
function qc2611Dispatch(force=false){
 const d=qc2611Data(),now=gameTimeAbsolute();
 if(!d.enabled&&!force)return {ok:false,reason:'Automatic dispatch is disabled.',assigned:0};
 if(!force&&now-d.lastRunAt<1)return {ok:true,assigned:0};
 d.lastRunAt=now;
 qc2611HandleBlocked(d,now);
 let queue=qc2611Queue(),free=qc2611Available(),assigned=0;
 for(const c of queue){
  const choice=qc2611Best(c,free,d);if(!choice)continue;
  const result=qc2611AssignAuto(c,choice.i);
  if(!result.ok)continue;
  assigned++;free=free.filter(i=>i.id!==choice.i.id);
  if(!free.length)break;
 }
 if(!free.length){queue=qc2611Queue();if(qc2611Preempt(d,queue,now))assigned++;}
 return {ok:true,assigned};
}
function qc2611Tick(dt){
 if(Number.isFinite(dt)&&dt>0&&qc2611Data().enabled)qc2611Dispatch(false);
}
function qc2611Snapshot(){
 const d=qc2611Data(),r=qc2610Data(),now=gameTimeAbsolute();
 const cases=r.cases.filter(c=>c.status!=='cleared').slice(-80).map(c=>{
  qc2611RegisterCase(c);
  const priority=qc2611Priority(c),wait=Math.max(0,now-(Number.isFinite(c.openedAt)?c.openedAt:now));
  return {id:c.id,boxId:c.boxId,kind:c.evidence,evidenceTier:c.evidenceTier2611,priority,
   requested:c.requestPriority2611||'auto',status:c.status,officerId:c.officerId,sceneKey:c.sceneKey,
   waitSeconds:wait,responseSeconds:Number.isFinite(c.responseSeconds2611)?c.responseSeconds2611:null,
   timeToRecovery:Number.isFinite(c.recoveryCompletedAt2611)?Math.max(0,c.recoveryCompletedAt2611-c.openedAt):null,
   targetSeconds:QC2611_SLA[priority],overdue:!Number.isFinite(c.sceneArrivedAt2611)&&wait>QC2611_SLA[priority],
   physicallyReached:Number.isFinite(c.sceneArrivedAt2611),routeBlocked:c.status==='route-blocked',
   nativeQuarantined:qc2610Quarantined(state.boxes.find(b=>b.id===c.boxId))};
 });
 const waiting=cases.filter(c=>c.officerId==null&&['reported','route-blocked'].includes(c.status));
 const active=cases.filter(c=>c.officerId!=null&&!['awaitingQC','cleared'].includes(c.status));
 return {enabled:d.enabled,strategy:d.strategy,siteId:activeSiteId,now,stats:{...d.stats},
  avgResponseSeconds:d.stats.sceneResponses?Math.round(d.stats.responseSeconds/d.stats.sceneResponses*10)/10:null,
  avgCompletionSeconds:d.stats.completed?Math.round(d.stats.completionSeconds/d.stats.completed*10)/10:null,
  waiting:waiting.length,responding:active.length,overdue:cases.filter(c=>c.overdue).length,
  availableOfficers:qc2611Available().length,priorityCounts:{normal:cases.filter(c=>c.priority==='normal').length,
   high:cases.filter(c=>c.priority==='high').length,emergency:cases.filter(c=>c.priority==='emergency').length},
  cases:cases.sort((a,b)=>QC2611_ORDER[b.priority]-QC2611_ORDER[a.priority]||b.waitSeconds-a.waitSeconds||a.id-b.id),
  officers:r.officers.map(i=>({id:i.id,phase:i.phase261,caseId:i.caseId,assignments:i.assignments2611||0,
   completed:i.completed||0,x:i.x,y:i.y,routeTiles:i.route261?.length||0}))};
}

function qc260Tick(dt){
 const d=qc260Dept();
 // Existing hourly payroll, no duplicate expense or separate settlement.
 state.payrollAccrued=(state.payrollAccrued||0)+qc260HoursRate()*dt/HOUR;
 for(const i of d.inspectors)qc261TickInspector(i,dt);
 qc264Tick(dt);
 qc265Tick(dt);
 qc266Tick(dt);
 qc2610Tick(dt);
 if(typeof qc277Tick==="function")qc277Tick(dt);
}
function qc260Snapshot(){
 const d=qc260Dept(),queue=qc260Queue();
 return {stations:d.stations.filter(s=>qc260ValidStation(s.key)).map(x=>({...x})),
  inspectors:d.inspectors.map(x=>({...x,route261:Array.isArray(x.route261)?x.route261.map(p=>[...p]):[]})),
  queue,history:d.history.slice(0,10).map(x=>({...x})),availablePacking:all('pack').map(x=>K(...x)),
  cash:state.cash,wage:qc260HoursRate(),prices:{bench:QC260_BENCH,hire:QC260_HIRE},siteId:activeSiteId,
  pending:queue.filter(q=>q.status==='awaitingInspector').length,
  walking:d.inspectors.filter(i=>i.phase261&&['arriving','relocating','returningHome','walkingToCarton','walkingToBench','walkingToPacking'].includes(i.phase261)).length};
}
function qc260Draw({ctx,proj,camera}){
 const inspectors=qc260Inspectors(),sc=Math.max(.4,camera.scale);
 for(const st of qc260Dept().stations){if(!qc260ValidStation(st.key))continue;
  const [x,y]=qc261Point(st.key),p=proj(x+.5,y+.5,2);
  const occupied=inspectors.some(i=>i.stationKey===st.key&&i.boxId!==null);
  const queued=state.boxes.filter(b=>b.qualityHold259?.status==='awaitingInspector').length;
  const w=Math.max(7,12*sc),h=Math.max(5,7*sc);
  ctx.save();ctx.fillStyle=occupied?'#d89965':'#3a887b';ctx.strokeStyle='#d6e9d8';ctx.lineWidth=1.2;
  ctx.beginPath();ctx.roundRect(p[0]-w,p[1]-h,2*w,2*h,Math.max(2,3*sc));ctx.fill();ctx.stroke();
  ctx.fillStyle='#0a2e34';ctx.fillRect(p[0]-w*.65,p[1]-h*.55,1.3*w,1.1*h);
  ctx.font=`bold ${Math.max(8,10*sc)}px system-ui`;ctx.textAlign='center';ctx.strokeStyle='#102630';ctx.lineWidth=2.4;
  ctx.strokeText('QC',p[0],p[1]-h-8*sc);ctx.fillStyle='#d6f9c4';ctx.fillText('QC',p[0],p[1]-h-8*sc);
  if(queued){ctx.font=`${Math.max(7,8*sc)}px system-ui`;ctx.fillStyle='#ffdf9b';ctx.fillText(`${queued} ⏳`,p[0],p[1]-h-18*sc);}
  ctx.restore();
 }
 for(const i of inspectors){
  if(!Number.isFinite(i.x)||!Number.isFinite(i.y))continue;
  const x=i.x+.5,y=i.y+.5,feet=proj(x,y,1.5),head=proj(x,y,18);
  const carry=i.carryBox261!==null&&i.carryBox261!==undefined;
  const moving=['walkingToCarton','walkingToBench','walkingToPacking','arriving','relocating','returningHome'].includes(i.phase261);
  const gait=moving?Math.sin(state.time*15+i.id)*2.8*sc:0;
  ctx.save();
  if(i.route261?.length){const route=[[i.x,i.y],...i.route261];ctx.strokeStyle='#e3c66b88';ctx.lineWidth=Math.max(1,1.5*sc);ctx.setLineDash([3*sc,4*sc]);ctx.beginPath();route.forEach(([rx,ry],idx)=>{const p=proj(rx+.5,ry+.5,2);idx?ctx.lineTo(...p):ctx.moveTo(...p);});ctx.stroke();ctx.setLineDash([]);}
  ctx.fillStyle='#0b1a23aa';ctx.beginPath();ctx.ellipse(feet[0],feet[1]+2*sc,Math.max(5,7*sc),Math.max(2,3*sc),0,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#173744';ctx.lineWidth=Math.max(2,2.1*sc);ctx.beginPath();ctx.moveTo(feet[0]-1.7*sc,feet[1]-6*sc);ctx.lineTo(feet[0]-3.5*sc+gait,feet[1]);ctx.moveTo(feet[0]+1.7*sc,feet[1]-6*sc);ctx.lineTo(feet[0]+3.5*sc-gait,feet[1]);ctx.stroke();
  ctx.fillStyle=i.phase261==='decision'?'#cdeca3':'#e1b95a';ctx.strokeStyle='#092b3a';ctx.lineWidth=1.2;
  ctx.beginPath();ctx.roundRect(head[0]-5*sc,head[1]+5*sc,10*sc,12*sc,2*sc);ctx.fill();ctx.stroke();
  ctx.fillStyle='#ffdbb2';ctx.beginPath();ctx.arc(head[0],head[1]+3*sc,4.2*sc,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.fillStyle='#21394a';ctx.fillRect(head[0]-5.5*sc,head[1]-1.5*sc,11*sc,2*sc);
  ctx.font=`bold ${Math.max(7,8*sc)}px system-ui`;ctx.textAlign='center';ctx.lineWidth=2.1;ctx.strokeStyle='#082333';ctx.strokeText(`QI-${i.id}`,head[0],head[1]-7*sc);ctx.fillStyle='#ffecaf';ctx.fillText(`QI-${i.id}`,head[0],head[1]-7*sc);
  if(carry){ctx.fillStyle='#cc995a';ctx.strokeStyle='#ffdf9e';ctx.lineWidth=1;ctx.fillRect(head[0]+5*sc,head[1]+9*sc,8*sc,7*sc);ctx.strokeRect(head[0]+5*sc,head[1]+9*sc,8*sc,7*sc);ctx.fillStyle='#f7e8be';ctx.fillRect(head[0]+7*sc,head[1]+9*sc,3*sc,2*sc);}
  else if(['inspecting','decision','placingAtBench','pickupForReturn'].includes(i.phase261)){const q=proj(x,y,6);ctx.fillStyle='#e9dac0';ctx.fillRect(q[0]+7*sc,q[1]-7*sc,7*sc,10*sc);ctx.fillStyle='#225a64';ctx.fillRect(q[0]+8*sc,q[1]-5*sc,5*sc,1*sc);}
  if(i.phase261==='inspecting'||i.phase261==='decision'){
   const p=proj(x,y,27);const ratio=i.phase261==='decision'?1:Math.max(0,Math.min(1,1-i.remaining/QC260_SECONDS));
   const w=Math.max(18,26*sc);ctx.fillStyle='#142630';ctx.fillRect(p[0]-w/2,p[1]-4*sc,w,Math.max(3,4*sc));ctx.fillStyle=i.phase261==='decision'?'#a8f4ba':'#eec775';ctx.fillRect(p[0]-w/2,p[1]-4*sc,w*ratio,Math.max(3,4*sc));
  }
  ctx.restore();
 }
 // Physical proxy for the same original carton: in handoff, on QC bench, or
 // returning. Carton never becomes a duplicate inventory entity.
 for(const b of state.boxes){const h=b.qualityHold259;if(!h?.inspectorId)continue;
  const i=inspectors.find(x=>x.id===h.inspectorId);if(!i||i.carryBox261===b.id)continue;
  let key=null;
  if(i.phase261==='handoffFromPacking'||i.phase261==='walkingToCarton')key=h.sourceKey261;
  else if(['placingAtBench','inspecting','decision','pickupForReturn'].includes(i.phase261))key=h.stationKey;
  else if(i.phase261==='handoffToPacking')key=h.sourceKey261;
  if(!key)continue;const [x,y]=qc261Point(key),p=proj(x+.75,y+.28,9);
  ctx.save();ctx.fillStyle='#c69051';ctx.strokeStyle='#f7dfaa';ctx.lineWidth=1;ctx.fillRect(p[0]-5*sc,p[1]-6*sc,10*sc,9*sc);ctx.strokeRect(p[0]-5*sc,p[1]-6*sc,10*sc,9*sc);ctx.fillStyle='#f5e5cb';ctx.fillRect(p[0]-1*sc,p[1]-5*sc,3*sc,4*sc);ctx.restore();
 }
}

function pack257Leg(j){
 if(!j||!['retrieve','crossPackage'].includes(j.kind)||j.agentId!==null&&!j.manualPack257)return null;
 const b=state.boxes.find(b=>b.id===j.boxId);if(!b||b.status!=='atPack')return null;
 const leg=jobLegs(j)[j.step];return leg?.stage==='packing'&&leg.stationKey?{j,b,leg}:null;
}
function pack257Reason(j){
 if(j?.manualPack257)return 'manual';
 if(!j||!['retrieve','crossPackage'].includes(j.kind))return 'not-packing';
 if(j.agentId!==null)return 'assigned';
 const b=state.boxes.find(b=>b.id===j.boxId);if(!b||b.status!=='atPack')return 'waiting-arrival';
 const leg=jobLegs(j)[j.step];if(leg?.stage!=='packing'||!leg.stationKey)return 'waiting-station';
 if(state.jobs.some(other=>other!==j&&other.agentId!==null&&other.activeStation===leg.stationKey&&other.activeStage==='packing'))return 'station-busy';
 if(state.agents.some(a=>a.phase==='manualPacking257'))return 'finish-current';
 const operators=state.agents.filter(a=>a.kind==='packer'&&a.stationKey===leg.stationKey&&!a.work&&!a.trafficYield&&staffAvailable(a));
 if(!operators.length)return 'no-operator';
 if(window.DocklineEquipment229?.healthy&&!window.DocklineEquipment229.healthy('pack',leg.stationKey))return 'equipment-down';
 return 'ready';
}
function pack257List(){
 return state.jobs.filter(j=>['retrieve','crossPackage'].includes(j.kind)).map(j=>{
  const b=state.boxes.find(b=>b.id===j.boxId),o=state.orders.find(o=>o.id===b?.orderId);
  if(!b||!o||!['reserved','retrieving','lowered','atPick','atPack','packing','crossDock','crossPicked'].includes(b.status))return null;
  const l=jobLegs(j)[j.step],reason=pack257Reason(j);
  return {id:j.id,boxId:b.id,orderId:o.id,sku:b.sku,qty:b.qty,station:j.packStation||l?.stationKey||null,status:b.status,
   reason,ready:reason==='ready',active:reason==='manual',deadline:o.packDeadlineAt||null,barcode:`DL-${b.id}-${b.sku}`};
 }).filter(Boolean);
}
function pack257Active(){const j=state.jobs.find(j=>j.manualPack257);if(!j)return null;
 const x=pack257List().find(x=>x.id===j.id);return x?{...x,progress:{...j.manualPack257}}:null;
}
function pack257Claim(id){const j=state.jobs.find(j=>j.id===Number(id));const reason=pack257Reason(j);
 if(reason!=='ready')return {ok:false,reason};
 const {b,leg}=pack257Leg(j);
 const a=state.agents.find(a=>a.kind==='packer'&&a.stationKey===leg.stationKey&&!a.work&&!a.trafficYield&&staffAvailable(a));
 if(!a)return {ok:false,reason:'no-operator'};
 if((b.damaged||b.damage||b.qualityHold)&&!b.qualityHold259)cargoQualityRecord259(b,j,b.handlingDamage269?.reason||'existing-damage');
 delete j.packing257AutoRequested;j.agentId=a.id;j.activeRole=a.kind;j.activeStage='packing';j.activeStation=leg.stationKey;
 j.manualPack257={boxId:b.id,step:j.step,sku:b.sku,barcode:`DL-${b.id}-${b.sku}`,scanned:false,verified:false,sealed:false,inspected:false,attempts:0};
 a.work=j.id;a.phase='manualPacking257';a.route=[];a.carrying=false;a.wait=0;
 save();return {ok:true,jobId:j.id,agentId:a.id};
}
/* Dockline v2.7.1 — Original-carton animated recovery at its native packing station.
 * No synthetic carton, route, inspection, QC clearance, transaction or reward.
 * Live safety officer response + native manual packer own the workflow.
 */
/* Dockline v2.7.2 — Per-site beginner recovery coach.
 * UI guidance ONLY. Never controls native carton/stock/cash/shipping/QC state.
 * Additive v:5 metadata within the existing quality department.
 */
/* Dockline 2.7.3 — Optional calibrated recovery instruments on the ORIGINAL carton.
 * NO inventory, cash, shipping or QC mutations. Existing recovery & native QC remain owners.
 * Telemetry-derived game target is a simulated inspection index, not a physical measurement.
 */
/* Dockline 2.7.4: original-carton precision gestures. No independent cargo, inventory,
   finance, shipping or QC mutations. Default optional for backwards compatibility. */
/* Dockline v2.7.5 — RECOVERY QUALITY AUDIT. Observational, append-only per-site
   records linked to ORIGINAL carton / incident / recovery attempt. No mutation of
   cargo ownership, QC status, money, payroll, shipping, or native job completion. */
const QC275_MAX_REPORTS=240;
function qc275Data(){
 const d=qc260Dept();
 if(!d.recoveryQuality275||typeof d.recoveryQuality275!=='object'||Array.isArray(d.recoveryQuality275))
  d.recoveryQuality275={reports:[],next:1};
 const p=d.recoveryQuality275;
 if(!Array.isArray(p.reports))p.reports=[];
 if(p.reports.length>QC275_MAX_REPORTS)p.reports=p.reports.slice(-QC275_MAX_REPORTS);
 if(!Number.isSafeInteger(p.next)||p.next<1)p.next=1;
 return p;
}
function qc275Active(b){
 if(!b||!b.qualityAudit275||b.qualityAudit275.siteId!==activeSiteId)return null;
 const id=b.qualityAudit275.activeId;
 if(typeof id!=='string'||!id)return null;
 return qc275Data().reports.find(r=>r.id===id&&r.boxId===b.id&&r.siteId===activeSiteId)||null;
}
function qc275Start(b){
 const r=b?.recovery271,damage=b?.handlingDamage269;
 if(!r||r.phase!=='inspecting'||!damage||r.incidentId!==damage.incidentId||r.caseId==null)return false;
 const data=qc275Data();const old=qc275Active(b);
 if(old&&['started','awaitingQC'].includes(old.status)){
  // A new native inspection is a different attempt, not a replacement for the old record.
  old.status='interrupted';old.finishedAt=gameTimeAbsolute();old.outcome='interrupted';
 }
 const number=data.next++;
 const id=String(activeSiteId)+'/'+String(b.id)+'/'+String(r.incidentId)+'/'+number;
 const row={id,siteId:activeSiteId,boxId:b.id,sku:String(b.sku??'').slice(0,70),
  caseId:r.caseId,impactId:r.incidentId,damageCategory:String(damage.category??'unknown').slice(0,32),
  incidentEvidence:'recorded-native-forklift-event',jobId:r.jobId,step:r.step,
  startedAt:gameTimeAbsolute(),handoffAt:null,finishedAt:null,status:'started',outcome:null,
  proof:null,notes:[]};
 data.reports.push(row);if(data.reports.length>QC275_MAX_REPORTS)data.reports.shift();
 b.qualityAudit275={siteId:activeSiteId,impactId:r.incidentId,caseId:r.caseId,activeId:id};
 return true;
}
function qc275Proof(b){
 const native=b?.recovery271;const p=b?.tools273;
 const valid=p&&native&&p.impactId===native.incidentId&&p.key===native.key;
 const checks=valid?{
  damage:!!p.damageVerified,gauge:!!p.gaugeVerified,left:!!p.straps?.left,
  right:!!p.straps?.right,seal:!!p.sealVerified
 }:{damage:false,gauge:false,left:false,right:false,seal:false};
 const checked=Object.values(checks).filter(Boolean).length;
 const gestures=b?.gestures274;const gestureValid=gestures&&native&&gestures.impactId===native.incidentId&&gestures.key===native.key;
 return {checks,verifiedCount:checked,possibleCount:5,
  completenessPercent:valid?Math.round(checked*20):null,
  toolAttempts:valid&&Number.isFinite(p.attempts)?Math.max(0,Math.min(1000000,p.attempts)):null,
  gesture:{lens:!!(gestureValid&&gestures.lens?.located),
   left:!!(gestureValid&&gestures.ratchets?.left!=null),
   right:!!(gestureValid&&gestures.ratchets?.right!=null),
   sealSections:gestureValid&&Array.isArray(gestures.seam)?Math.max(0,Math.min(5,gestures.seam.length)):0},
  verificationRequired:qc273Policy().requireVerification,
  gestureRequired:qc274Policy().gestureProofs,
  source:'simulated-tool-state-on-original-carton; not measured repair strength'};
}
function qc275EnsureAtHandoff(b){
 let row=qc275Active(b);
 if(row)return row;
 const r=b?.recovery271,d=b?.handlingDamage269;
 // v2.7.4 saves might resume midway; acknowledge unknown start time explicitly.
 if(!r||!d||r.incidentId!==d.incidentId)return null;
 const data=qc275Data();const id=String(activeSiteId)+'/'+b.id+'/'+r.incidentId+'/'+data.next++;
 row={id,siteId:activeSiteId,boxId:b.id,sku:String(b.sku??'').slice(0,70),
  caseId:r.caseId,impactId:r.incidentId,damageCategory:String(d.category??'unknown').slice(0,32),
  incidentEvidence:'recorded-native-forklift-event',jobId:r.jobId,step:r.step,
  startedAt:null,handoffAt:null,finishedAt:null,status:'started',outcome:null,proof:null,
  notes:['Started before v2.7.5 tracking; start time unknown']};
 data.reports.push(row);if(data.reports.length>QC275_MAX_REPORTS)data.reports.shift();
 b.qualityAudit275={siteId:activeSiteId,impactId:r.incidentId,caseId:r.caseId,activeId:id};
 return row;
}
function qc275Handoff(b){
 const r=b?.recovery271;
 if(!r||!r.handed||r.phase!=='awaitingQC'||b?.qualityHold259?.status!=='awaitingInspector')return false;
 const row=qc275EnsureAtHandoff(b);
 if(!row||row.status!=='started'||row.impactId!==r.incidentId)return false;
 row.status='awaitingQC';row.handoffAt=gameTimeAbsolute();row.proof=qc275Proof(b);return true;
}
function qc275Return(b,kind){
 if(!['approved','rejected','invalidated'].includes(kind))return false;
 const row=qc275Active(b),r=b?.recovery271;
 if(!row||row.status!=='awaitingQC'||!r?.handed||r.incidentId!==row.impactId||r.caseId!==row.caseId)return false;
 // Physical native return must have already changed the original QC hold.
 if(kind==='approved'&&!(b.handlingDamage269?.resolved===true&&!b.qualityHold259))return false;
 if(kind!=='approved'&&b.qualityHold259?.status!=='held')return false;
 row.status='returned';row.outcome=kind;row.finishedAt=gameTimeAbsolute();
 // Only the native inspector physical return calls this; no financial transaction here.
 return true;
}
function qc275Snapshot(filter='all'){
 const data=qc275Data();const all=data.reports.filter(r=>r&&r.siteId===activeSiteId);
 const validOutcomes=all.filter(r=>r.status==='returned');
 const approved=validOutcomes.filter(r=>r.outcome==='approved').length;
 const rejected=validOutcomes.filter(r=>r.outcome==='rejected').length;
 const invalidated=validOutcomes.filter(r=>r.outcome==='invalidated').length;
 // Count distinct original cartons, never duplicate QC attempts or impacts.
 // A carton may have multiple recorded damage categories; count it once per
 // category when comparing patterns, but only once in the total carton count.
 const distinctCartons=new Set(),distinctByCategory=new Map();
 for(const r of all){
  const id=String(r.boxId),type=r.damageCategory||'unknown';distinctCartons.add(id);
  const k=id+'|'+type;if(!distinctByCategory.has(k))distinctByCategory.set(k,r);
 }
 const byType=new Map(),bySku=new Map();
 for(const r of distinctByCategory.values()){
  const type=r.damageCategory||'unknown',sku=r.sku||'unknown';
  byType.set(type,(byType.get(type)||0)+1);
  const key=sku+'|'+type;
  if(!bySku.has(key))bySku.set(key,{sku,category:type,originalCartons:0});
  bySku.get(key).originalCartons++;
 }
 const recurring=[...bySku.values()].filter(r=>r.originalCartons>=2)
  .sort((a,b)=>b.originalCartons-a.originalCartons||a.sku.localeCompare(b.sku)).slice(0,10);
 const repeatRejections=new Map();
 for(const r of validOutcomes)if(r.outcome==='rejected'){
  const k=String(r.boxId)+'|'+String(r.impactId);repeatRejections.set(k,(repeatRejections.get(k)||0)+1);
 }
 const repeatRejects=[...repeatRejections.entries()].filter(([,n])=>n>=2).map(([key,count])=>({
  boxId:Number(key.split('|')[0]),rejections:count
 })).sort((a,b)=>b.rejections-a.rejections).slice(0,10);
 const recommendations=[];
 if(repeatRejects.length)recommendations.push({code:'repeat-qc',evidence:repeatRejects[0].rejections,
  message:'Review the documented packing and repair steps for cartons repeatedly rejected by QC.'});
 for(const v of recurring.slice(0,3))recommendations.push({code:v.category==='impact'?'impact-recurring':v.category==='unstable-load'?'unstable-recurring':'damage-recurring',
  evidence:v.originalCartons,sku:v.sku,category:v.category,
  message:v.category==='impact'?'Review native forklift impact logs and handling checks for this SKU; this does not prove the cause.':
   v.category==='unstable-load'?'Review recorded load-center, restraints and stability for this SKU; causation is not established.':
   'Investigate recurrent recorded damage reports for this SKU; the cause is unconfirmed.'});
 if(rejected>=2&&validOutcomes.length>=3&&rejected/(approved+rejected||1)>=.4)
  recommendations.push({code:'qc-review',evidence:rejected,
   message:'Inspect the native QC rejection history and recovery verification evidence before changing procedures.'});
 const allowed=['all','approved','rejected','awaitingQC','interrupted','invalidated'];
 const selected=allowed.includes(filter)?filter:'all';
 const rows=selected==='all'?all:all.filter(r=>selected==='awaitingQC'?r.status==='awaitingQC':
  selected==='interrupted'?r.status==='interrupted':r.outcome===selected);
 return {version:'2.7.5',siteId:activeSiteId,filter:selected,
  stats:{trackedAttempts:all.length,distinctDamagedCartons:distinctCartons.size,approved,rejected,invalidated,
   awaitingQC:all.filter(r=>r.status==='awaitingQC').length,
   interrupted:all.filter(r=>r.status==='interrupted').length,
   approvalRatePercent:(approved+rejected)>0?Math.round(100*approved/(approved+rejected)):null},
  categoryCounts:[...byType.entries()].map(([category,originalCartons])=>({category,originalCartons})),
  recurring,repeatRejects,recommendations,
  reports:rows.slice(-60).reverse().map(r=>({...r,notes:[...(r.notes||[])],
   proof:r.proof?JSON.parse(JSON.stringify(r.proof)):null})),
  scope:'Reports are observed native recovery attempts. Damage categories are from original forklift events. No inferred causes, financial savings, or retroactive backfill.'};
}
window.DocklineRecords275={snapshot:qc275Snapshot,version:'2.7.5'};
/* Dockline v2.7.6 — Recovery trends & workload planning.
   Read-only aggregation of retained original-carton v2.7.5 records and independently
   observed v2.6.5 native QC telemetry. NO writes to cartons, jobs, cash or settlement. */
const QC276_WINDOWS=[300,900,1800];
function qc276Prefs(){
 const dept=qc260Dept();
 if(!dept.recoveryTrends276||typeof dept.recoveryTrends276!=='object'||Array.isArray(dept.recoveryTrends276))dept.recoveryTrends276={windowSeconds:900};
 const p=dept.recoveryTrends276;
 if(!QC276_WINDOWS.includes(p.windowSeconds))p.windowSeconds=900;
 return p;
}
function qc276Window(seconds){
 if(!QC276_WINDOWS.includes(Number(seconds)))return {ok:false,error:'invalid-window'};
 qc276Prefs().windowSeconds=Number(seconds);save();return {ok:true,windowSeconds:Number(seconds)};
}
const qc276Finite=v=>typeof v==='number'&&Number.isFinite(v);
function qc276Stats(nums){
 const valid=nums.filter(n=>qc276Finite(n)&&n>=0);
 if(!valid.length)return {count:0,mean:null,median:null,p90:null};
 valid.sort((a,b)=>a-b);
 return {count:valid.length,mean:Math.round(valid.reduce((a,b)=>a+b,0)/valid.length*10)/10,
  median:Math.round((valid[Math.floor((valid.length-1)/2)]+valid[Math.ceil((valid.length-1)/2)])/2*10)/10,
  p90:Math.round(valid[Math.ceil(valid.length*.9)-1]*10)/10};
}
function qc276Delta(start,finish){return qc276Finite(start)&&qc276Finite(finish)&&finish>=start?finish-start:null;}
function qc276Snapshot(){
 const seconds=qc276Prefs().windowSeconds,now=gameTimeAbsolute(),start=now-seconds;
 const all=qc275Data().reports.filter(r=>r&&r.siteId===activeSiteId);
 const inWindow=(t)=>qc276Finite(t)&&t>=start&&t<=now;
 const started=all.filter(r=>inWindow(r.startedAt));
 const submitted=all.filter(r=>inWindow(r.handoffAt));
 const finalized=all.filter(r=>r.status==='returned'&&['approved','rejected','invalidated'].includes(r.outcome)&&inWindow(r.finishedAt));
 const approved=finalized.filter(r=>r.outcome==='approved');
 const rejected=finalized.filter(r=>r.outcome==='rejected');
 const repaired=qc276Stats(submitted.map(r=>qc276Delta(r.startedAt,r.handoffAt)));
 const qc=qc276Stats(finalized.map(r=>qc276Delta(r.handoffAt,r.finishedAt)));
 const endToEnd=qc276Stats(finalized.map(r=>qc276Delta(r.startedAt,r.finishedAt)));
 let telemetry={events:[],samples:[],arrivals:[],since:null};
 try{const a=qc265Data();telemetry={events:(a.events||[]).filter(e=>e&&inWindow(e.at)),
  samples:(a.samples||[]).filter(e=>e&&inWindow(e.at)),
  arrivals:(a.arrivals||[]).filter(e=>e&&inWindow(e.at)),since:a.since};}catch(_){/* Older save without QC telemetry. */}
 const nativeCycle=qc276Stats(telemetry.events.map(e=>e.cycle));
 const nativeWait=qc276Stats(telemetry.events.map(e=>e.wait));
 const nativeInspection=qc276Stats(telemetry.events.map(e=>e.examination));
 const bins=Array.from({length:6},(_,i)=>({index:i,from:Math.round(start+seconds*i/6),to:Math.round(start+seconds*(i+1)/6),
  starts:0,handoffs:0,approvals:0,rejections:0,invalidations:0,qcReturns:0}));
 const add=(t,k)=>{if(!inWindow(t))return;const pos=Math.min(5,Math.max(0,Math.floor((t-start)/seconds*6)));bins[pos][k]++;};
 for(const r of started)add(r.startedAt,'starts');
 for(const r of submitted)add(r.handoffAt,'handoffs');
 for(const r of finalized)add(r.finishedAt,r.outcome==='approved'?'approvals':r.outcome==='rejected'?'rejections':'invalidations');
 for(const e of telemetry.events)add(e.at,'qcReturns');
 // Source-specific observed throughput; no extrapolated arrivals or predictions.
 let queue=[],inspectors=[],stations=[];
 try{if(typeof qc260Queue==='function')queue=qc260Queue()||[];}catch(_){}
 try{if(typeof qc260Inspectors==='function')inspectors=qc260Inspectors()||[];}catch(_){}
 try{stations=(qc260Dept().stations||[]).filter(s=>qc260ValidStation(s.key));}catch(_){}
 const waiting=queue.filter(r=>r&&r.status==='awaitingInspector').length;
 const active=queue.filter(r=>r&&r.status!=='awaitingInspector').length;
 const busy=inspectors.filter(i=>i.boxId!==null&&i.boxId!==undefined).length;
 const sampleWaiting=qc276Stats(telemetry.samples.map(s=>s.waiting));
 const sampleOccupied=qc276Stats(telemetry.samples.map(s=>s.occupied));
 const alerts=[],recommendations=[];
 if(waiting>=2&&inspectors.length>0&&busy>=inspectors.length){
  alerts.push({code:'capacity',severity:'warning',count:waiting,source:'live-native-queue-and-staffing'});
  if(telemetry.events.length>=3&&sampleWaiting.count>=2&&sampleWaiting.mean>=1)
   recommendations.push({code:'inspectors',count:waiting,sampleSize:telemetry.events.length,
    cost:typeof QC260_HIRE==='number'?QC260_HIRE:null,source:'observed-qc-returns-and-queue'});
 }
 if(waiting>0&&stations.length===0){
  alerts.push({code:'no-bench',severity:'warning',count:waiting,source:'native-qc-stations'});
  recommendations.push({code:'bench',count:waiting,cost:typeof QC260_BENCH==='number'?QC260_BENCH:null,source:'actual-qc-queue-no-bench'});
 }else if(waiting>0&&stations.length>0&&inspectors.length===0){
  alerts.push({code:'no-inspectors',severity:'warning',count:waiting,source:'native-qc-staffing'});
  recommendations.push({code:'inspectors',count:waiting,cost:typeof QC260_HIRE==='number'?QC260_HIRE:null,source:'actual-qc-queue-no-staff'});
 }
 if(rejected.length>=2&&finalized.length>=3&&rejected.length/finalized.length>=.4){
  alerts.push({code:'rejects',severity:'warning',count:rejected.length,source:'native-physical-return-outcomes'});
  recommendations.push({code:'rework',count:rejected.length,sampleSize:finalized.length,source:'observed-physical-qc-return'});
 }
 if(sampleWaiting.count>=3&&sampleWaiting.mean>=2&&waiting>=2&&stations.length>0&&inspectors.length>0&&!recommendations.some(r=>r.code==='inspectors'))
  recommendations.push({code:'review-capacity',count:waiting,sampleSize:sampleWaiting.count,source:'recorded-native-queue-samples'});
 // Do not present staffing expansion based on zero completed outcomes alone, or claim causation.
 return {version:'2.7.6',siteId:activeSiteId,windowSeconds:seconds,now,from:start,
  recovery:{started:started.length,handedOff:submitted.length,returned:finalized.length,
   approved:approved.length,rejected:rejected.length,invalidated:finalized.length-approved.length-rejected.length,
   activeRetained:all.filter(r=>['started','awaitingQC'].includes(r.status)).length,
   inspectToHandoff:repaired,handoffToReturn:qc,endToEnd,
   completeSamples:finalized.length>=3,retainedReportLimit:QC275_MAX_REPORTS},
  nativeQC:{returns:telemetry.events.length,queueArrivals:telemetry.arrivals.length,cycle:nativeCycle,
   wait:nativeWait,inspection:nativeInspection,source:'native QC telemetry from physical inspector returns'},
  workload:{waiting,active,inspectors:inspectors.length,busy,benches:stations.length,
   sampleCount:sampleWaiting.count,meanObservedWaiting:sampleWaiting.mean,
   meanObservedOccupied:sampleOccupied.mean},
  bins,alerts,recommendations,
  evidence:'Only retained records, native QC events and observed queue samples. Missing start times excluded from duration denominators. No forecast or financial ROI.'};
}
window.DocklineTrends276={snapshot:qc276Snapshot,setWindow:qc276Window,version:'2.7.6'};
/* Dockline v2.7.7 — Intelligent Recovery Queue & Staffing Coordination.
 * Uses ORIGINAL jobs, cartons, packers and incident response. No new cargo, financial
 * settlement, employee simulation, movement, repair completion or QC approvals.
 * Native pack257Claim remains the ONLY way to take ownership of a recovery task.
 */
const QC277_MAX_EVENTS=120,QC277_MODES=['balanced','urgent','nearest'];
function qc277Data(){
 const d=qc260Dept();
 if(!d.coordination277||typeof d.coordination277!=='object'||Array.isArray(d.coordination277))
  d.coordination277={enabled:true,autoClaim:false,mode:'balanced',overrides:{},seen:{},events:[],stats:{claimed:0,manual:0,blocked:0}};
 const p=d.coordination277;
 p.enabled=p.enabled!==false;p.autoClaim=p.autoClaim===true;
 if(!QC277_MODES.includes(p.mode))p.mode='balanced';
 if(!p.overrides||typeof p.overrides!=='object'||Array.isArray(p.overrides))p.overrides={};
 if(!p.seen||typeof p.seen!=='object'||Array.isArray(p.seen))p.seen={};
 if(!Array.isArray(p.events))p.events=[];
 if(p.events.length>QC277_MAX_EVENTS)p.events=p.events.slice(-QC277_MAX_EVENTS);
 if(!p.stats||typeof p.stats!=='object')p.stats={claimed:0,manual:0,blocked:0};
 for(const k of ['claimed','manual','blocked'])if(!Number.isFinite(p.stats[k])||p.stats[k]<0)p.stats[k]=0;
 return p;
}
function qc277Event(kind,j,boxId){
 const p=qc277Data();p.events.push({kind,jobId:j?.id??null,boxId:boxId??null,at:gameTimeAbsolute()});
 if(p.events.length>QC277_MAX_EVENTS)p.events.shift();
}
function qc277Rank(c,override){
 const native=typeof qc2611Priority==='function'?qc2611Priority(c):'normal';
 const levels={normal:1,high:2,urgent:3,emergency:3};
 return Math.max(levels[native]||1,levels[override]||1);
}
function qc277Jobs(){
 const p=qc277Data(),now=gameTimeAbsolute(),rows=[];
 const packers=state.agents.filter(a=>a.kind==='packer');
 for(const j of state.jobs){
  if(!['retrieve','crossPackage'].includes(j.kind))continue;
  const b=state.boxes.find(b=>b.id===j.boxId);
  if(!b?.handlingDamage269||!qc2610Quarantined(b))continue;
  const c=qc271Case(b);
  if(!c||c.impactId!==b.handlingDamage269.incidentId||c.status==='cleared')continue;
  const h=b.qualityHold259;
  if(h&&['awaitingInspector','inspecting','inspected','returning'].includes(h.status))continue;
  const original=pack257Leg(j),leg=original?.leg||jobLegs(j)[j.step];
  const stationKey=leg?.stage==='packing'?leg.stationKey:null;
  const station=stationKey?qc261Point(stationKey):null;
  const owner=j.manualPack257?state.agents.find(a=>a.id===j.agentId&&a.work===j.id&&a.phase==='manualPacking257'):null;
  const nativeReason=pack257Reason(j);
  const available=station?packers.filter(a=>a.stationKey===stationKey&&!a.work&&!a.trafficYield&&staffAvailable(a)).map(a=>{
    const route=qc261Route([a.x,a.y],station);
    return route?{id:a.id,distance:Math.max(0,route.length-1),atStation:Math.hypot(a.x-station[0],a.y-station[1])<=1.25,route}:null;
  }).filter(Boolean).sort((a,b)=>a.distance-b.distance||a.id-b.id):[];
  // The original pack257Claim chooses the FIRST eligible native packer. Never
  // permit an auto-claim that would teleport that particular worker.
  const nativeFirst=packers.find(a=>a.stationKey===stationKey&&!a.work&&!a.trafficYield&&staffAvailable(a));
  const route=nativeFirst?available.find(a=>a.id===nativeFirst.id&&a.atStation)||null:null;
  const caseReady=c.confirmed===true&&c.onSiteRecovered===true;
  const reason=owner?'in-progress':!caseReady?'officer-pending':!station?'await-packing':nativeReason!=='ready'?nativeReason:!route?'worker-walking':'ready';
  const key=String(c.id)+':'+String(b.id);
  const first=Number.isFinite(p.seen[key])?p.seen[key]:now; // Recovery queue age, not entire incident age.
  const priority=qc277Rank(c,p.overrides[key]);
  const stationQueue=state.jobs.filter(q=>q!==j&&q.agentId!==null&&q.activeStage==='packing'&&q.activeStation===stationKey).length;
  rows.push({jobId:j.id,boxId:b.id,sku:String(b.sku||''),caseId:c.id,impactId:c.impactId,stationKey,
   priority,priorityLabel:['','normal','high','urgent'][priority],override:p.overrides[key]||'auto',nativePriority:qc2611Priority(c),
   waitSeconds:Math.max(0,now-first),routeLength:route?.distance??null,workerId:route?.id??null,
   stationLoad:stationQueue,availablePackers:available.length,reason,ready:reason==='ready',
   active:!!owner,ownerId:owner?.id??null,phase:b.recovery271?.phase||'not-started',deadline:state.orders.find(o=>o.id===b.orderId)?.packDeadlineAt||null});
 }
 rows.sort((a,b)=>{
  if(a.active!==b.active)return a.active?-1:1;
  if(a.priority!==b.priority)return b.priority-a.priority;
  if(p.mode==='nearest'&&a.routeLength!==b.routeLength)return (a.routeLength??1e6)-(b.routeLength??1e6);
  if(p.mode==='urgent'&&a.deadline!==b.deadline)return (a.deadline??1e12)-(b.deadline??1e12);
  return (b.waitSeconds-a.waitSeconds)||(a.routeLength??1e6)-(b.routeLength??1e6)||a.jobId-b.jobId;
 });
 return rows;
}
function qc277Snapshot(){
 const p=qc277Data(),jobs=qc277Jobs(),active=state.jobs.find(j=>j.manualPack257),packers=state.agents.filter(a=>a.kind==='packer');
 return {version:'2.7.7',siteId:activeSiteId,enabled:p.enabled,autoClaim:p.autoClaim,mode:p.mode,
  jobs,waiting:jobs.filter(j=>!j.active).length,ready:jobs.filter(j=>j.ready).length,
  activeJob:active?.id??null,available:packers.filter(a=>!a.work&&staffAvailable(a)).length,
  packers:packers.length,stats:{...p.stats},events:p.events.slice(-12).reverse().map(x=>({...x})),
  evidence:'Real original jobs, native route/availability/incident state. No employee teleportation or synthetic packing.'};
}
function qc277Configure(update){
 if(!update||typeof update!=='object'||Array.isArray(update))return {ok:false,reason:'invalid-update'};
 const allowed=['enabled','autoClaim','mode'];if(!Object.keys(update).length||Object.keys(update).some(k=>!allowed.includes(k)))return {ok:false,reason:'invalid-field'};
 if('enabled' in update&&typeof update.enabled!=='boolean'||'autoClaim' in update&&typeof update.autoClaim!=='boolean'||'mode' in update&&!QC277_MODES.includes(update.mode))return {ok:false,reason:'invalid-value'};
 const p=qc277Data();Object.assign(p,update);
 if(!p.enabled)p.autoClaim=false;
 save();return {ok:true,enabled:p.enabled,autoClaim:p.autoClaim,mode:p.mode};
}
function qc277Priority(boxId,priority){
 if(!['auto','normal','high','urgent'].includes(priority))return {ok:false,reason:'invalid-priority'};
 const row=qc277Jobs().find(x=>x.boxId===Number(boxId));if(!row)return {ok:false,reason:'missing-case'};
 const p=qc277Data(),key=String(row.caseId)+':'+String(row.boxId);
 if(priority==='auto')delete p.overrides[key];else p.overrides[key]=priority;
 save();const result=qc277Jobs().find(x=>x.boxId===Number(boxId));return {ok:true,priority:result?.priorityLabel};
}
function qc277Claim(boxId,source='manual'){
 const p=qc277Data();if(!p.enabled)return {ok:false,reason:'coordinator-disabled'};
 const row=qc277Jobs().find(x=>x.boxId===Number(boxId));if(!row)return {ok:false,reason:'missing-original-job'};
 if(row.active){if(source==='manual'){p.autoClaim=false;save();}return {ok:true,alreadyOwned:true,jobId:row.jobId};}
 if(!row.ready||!Number.isInteger(row.workerId))return {ok:false,reason:row.reason};
 if(state.jobs.some(j=>j.manualPack257))return {ok:false,reason:'another-manual-job-active'};
 const job=state.jobs.find(j=>j.id===row.jobId);
 const native=pack257Claim(row.jobId);if(!native?.ok)return {ok:false,reason:native?.reason||'native-claim-refused'};
 // Original pack257Claim must own the same job and worker. Never modify either.
 if(!job?.manualPack257||job.agentId!==native.agentId)return {ok:false,reason:'native-claim-unconfirmed'};
 if(source==='manual'){p.autoClaim=false;p.stats.manual++;}else p.stats.claimed++;
 qc277Event(source==='manual'?'manual-takeover':'native-auto-claim',job,row.boxId);
 save();return {ok:true,jobId:job.id,boxId:row.boxId,agentId:job.agentId,manualActionsRequired:true};
}
function qc277Takeover(boxId){return qc277Claim(boxId,'manual');}
function qc277Dispatch(){const p=qc277Data();if(!p.enabled)return {ok:false,reason:'coordinator-disabled'};
 if(state.jobs.some(j=>j.manualPack257))return {ok:false,reason:'another-manual-job-active'};
 const ready=qc277Jobs().find(j=>j.ready);
 if(!ready)return {ok:false,reason:'no-ready-recovery'};
 return qc277Claim(ready.boxId,'auto');
}
function qc277Tick(dt){
 if(!Number.isFinite(dt)||dt<=0)return;
 const p=qc277Data();if(!p.enabled)return;
 if(!Number.isFinite(p.nextAt))p.nextAt=0;
 const now=gameTimeAbsolute();if(now<p.nextAt)return;p.nextAt=now+2;
 const rows=qc277Jobs(),live=new Set();let changed=false;
 for(const row of rows){
  if(row.reason==='officer-pending'||row.reason==='await-packing')continue;
  const key=String(row.caseId)+':'+String(row.boxId);live.add(key);
  if(!Number.isFinite(p.seen[key])){p.seen[key]=now;changed=true;}
 }
 // Bounded queue markers: QC handoffs and cleared incidents cannot accumulate forever.
 for(const key of Object.keys(p.seen))if(!live.has(key)){delete p.seen[key];changed=true;}
 if(changed)save();
 if(p.autoClaim&&!state.jobs.some(j=>j.manualPack257))qc277Dispatch();
}
window.DocklineDispatch277={snapshot:qc277Snapshot,configure:qc277Configure,priority:qc277Priority,
 takeover:qc277Takeover,dispatch:qc277Dispatch,version:'2.7.7'};
/* Dockline v2.7.8 — observed QC rejection coaching. Additive v:5 per-site records.
 * No independent cargo, staff, shipping, money, QC decision or hold transitions.
 * Inspector decisions are NOT assumed to identify a specific physical cause. */
const QC278_LIMIT=120;
const QC278_FOCI=['barcode','dimensions','defect','seal','restraints','repack','review'];
function qc278Data(){
 const d=qc260Dept();
 if(!d.rejectionCoach278||typeof d.rejectionCoach278!=='object'||Array.isArray(d.rejectionCoach278))
  d.rejectionCoach278={enabled:true,records:[],totalPractice:0,correctPractice:0};
 const p=d.rejectionCoach278;p.enabled=p.enabled!==false;
 if(!Array.isArray(p.records))p.records=[];
 if(p.records.length>QC278_LIMIT)p.records=p.records.slice(-QC278_LIMIT);
 for(const k of ['totalPractice','correctPractice'])if(!Number.isSafeInteger(p[k])||p[k]<0)p[k]=0;
 return p;
}
function qc278CaptureDecision(x){
 if(!x?.b||!x.h||!x.j||!x.m||x.h.status!=='inspected')return false;
 const r=qc275Active(x.b),q=qc262Data(x);
 const recordedStages=q&&Array.isArray(q.penalized)?q.penalized.filter(s=>QC262_STEPS.includes(s)):[];
 const missing=q?.flags&&typeof q.flags==='object'?QC262_STEPS.filter(s=>q.flags[s]!==true):[];
 x.b.qcPending278={siteId:activeSiteId,boxId:x.b.id,jobId:x.j.id,step:x.j.step,
  auditId:r?.id||null,impactId:x.b.handlingDamage269?.incidentId??null,
  observedAt:gameTimeAbsolute(),reportedPriorDamage:String(x.h.reason||'').slice(0,130),
  failedManualQCStages:[...new Set(recordedStages)],incompleteManualQCStages:missing,
  manualQCErrorCount:q?.errors||0,packingAtDecision:{scanned:!!x.m.scanned,verified:!!x.m.verified,sealed:!!x.m.sealed,qualityPassed:!!x.m.qualityPassed259}};
 return true;
}
function qc278Return(b,why){
 const r=qc275Active(b),p=qc278Data();
 if(!b||!r||r.status!=='returned'||!['rejected','invalidated'].includes(r.outcome))return false;
 const id=String(r.id);
 if(p.records.some(x=>x.auditId===id))return false; // replay safe
 const pending=b.qcPending278;
 const matched=pending&&pending.siteId===activeSiteId&&pending.boxId===b.id&&pending.jobId===r.jobId&&pending.step===r.step&&
  (pending.auditId===null||pending.auditId===id)&&pending.impactId===r.impactId;
 const evidence=matched?pending:null;
 const stages=evidence?[...evidence.failedManualQCStages]:[];
 const unchecked=evidence?[...evidence.incompleteManualQCStages]:[];
 // A failed manual subcheck is observed evidence, not proof of why an inspector chose Reject.
 // An invalidated approval explicitly means packing checks changed during physical return.
 const focus=r.outcome==='invalidated'?'barcode':stages[0]||'review';
 const row={auditId:id,siteId:activeSiteId,boxId:b.id,impactId:r.impactId,caseId:r.caseId,
  sku:r.sku,reportedDamage:r.damageCategory,outcome:r.outcome,returnedAt:r.finishedAt,
  recordedReason:r.outcome==='invalidated'?'packing-checks-invalid-on-physical-return':
   'inspector-rejected-without-cause-code',
  failedManualQCStages:stages,uncheckedManualQCStages:unchecked,
  manualQCErrorCount:evidence?.manualQCErrorCount??null,
  originalHoldReason:evidence?.reportedPriorDamage||null,
  focus,reviewed:false,practiceAttempts:0,practiceCorrect:false};
 p.records.push(row);if(p.records.length>QC278_LIMIT)p.records.shift();
 if(matched)delete b.qcPending278;
 // The actual reject/invalidated outcome is already settled by the original physical return.
 save();return true;
}
function qc278Choose(row){
 if(!row)return 'review';
 return row.outcome==='invalidated'?'barcode':
  row.failedManualQCStages.includes('seal')?'seal':
  row.failedManualQCStages.includes('dimensions')?'dimensions':
  row.failedManualQCStages.includes('defect')?'defect':
  row.failedManualQCStages.includes('barcode')?'barcode':'review';
}
function qc278Setting(enabled){
 if(typeof enabled!=='boolean')return {ok:false,reason:'invalid-setting'};
 qc278Data().enabled=enabled;save();return {ok:true,enabled};
}
function qc278Record(auditId){
 if(typeof auditId!=='string'||auditId.length>180)return null;
 return qc278Data().records.find(r=>r.auditId===auditId&&r.siteId===activeSiteId)||null;
}
function qc278Review(auditId){
 const r=qc278Record(auditId);if(!r)return {ok:false,reason:'unknown-observed-return'};
 if(!r.reviewed){r.reviewed=true;save();}
 return {ok:true,reviewed:true};
}
function qc278Practice(auditId,answer){
 const r=qc278Record(auditId),p=qc278Data();
 if(!r)return {ok:false,reason:'unknown-observed-return'};
 if(!p.enabled)return {ok:false,reason:'coach-disabled'};
 if(!QC278_FOCI.includes(answer))return {ok:false,reason:'invalid-answer'};
 if(r.practiceCorrect)return {ok:true,alreadyCompleted:true,correct:true};
 const correct=answer===qc278Choose(r);
 r.practiceAttempts=Math.min(1000000,r.practiceAttempts+1);
 p.totalPractice=Math.min(1000000,p.totalPractice+1);
 if(correct){r.practiceCorrect=true;p.correctPractice=Math.min(1000000,p.correctPractice+1);}
 save();return {ok:true,correct,expected:correct?answer:null,attempts:r.practiceAttempts};
}
function qc278Snapshot(){
 const p=qc278Data();
 const records=p.records.filter(r=>r.siteId===activeSiteId).slice(-60).reverse().map(r=>({
  auditId:r.auditId,boxId:r.boxId,impactId:r.impactId,caseId:r.caseId,sku:r.sku,
  outcome:r.outcome,returnedAt:r.returnedAt,reportedDamage:r.reportedDamage,
  recordedReason:r.recordedReason,originalHoldReason:r.originalHoldReason,
  failedManualQCStages:[...r.failedManualQCStages],uncheckedManualQCStages:[...r.uncheckedManualQCStages],
  focus:qc278Choose(r),reviewed:r.reviewed===true,practiceAttempts:r.practiceAttempts||0,
  practiceCorrect:r.practiceCorrect===true,
  activeGuide:(()=>{const c=qc271Snapshot().cases.find(c=>c.boxId===r.boxId&&c.incidentId===r.impactId);
   if(!c)return {step:'not-active',wait:true};return qc272Guide(r.boxId);})()
 }));
 return {version:'2.7.8',siteId:activeSiteId,enabled:p.enabled,
  stats:{observedRejects:records.filter(r=>r.outcome==='rejected').length,
   invalidated:records.filter(r=>r.outcome==='invalidated').length,
   reviewed:records.filter(r=>r.reviewed).length,completedPractice:records.filter(r=>r.practiceCorrect).length,
   practiceAttempts:p.totalPractice,practiceCorrect:p.correctPractice},records,
  scope:'Observed physical QC returns only. Failed subchecks are evidence, not established rejection causes. Training is informational and does not alter cargo, QC or money.'};
}
window.DocklineRework278={snapshot:qc278Snapshot,setting:qc278Setting,review:qc278Review,
 practice:qc278Practice,version:'2.7.8'};
/* Dockline v2.7.9 — isolated recovery practice. All challenges are simulated;
 * no box, order, QC decision, vehicle, worker, cash or settlement is mutated.
 * Stored additively within each site's existing qualityDepartment260 in v:5. */
const QC279_KINDS=['damage','measurement','restraint'];
const QC279_LEVELS=['beginner','intermediate','expert'];
const QC279_DAMAGE=['impact','unstable','tear','moisture','seal'];
const QC279_MAX_RECORDS=120;
const QC279_TOL={beginner:3,intermediate:1.5,expert:0.5};
const QC279_TENSION_TOL={beginner:12,intermediate:7,expert:3};
const QC279_PASS={beginner:70,intermediate:80,expert:85};
function qc279Data(){
 const dept=qc260Dept();
 if(!dept.training279||typeof dept.training279!=='object'||Array.isArray(dept.training279))
  dept.training279={serial:0,active:null,records:[],best:{beginner:{},intermediate:{},expert:{}},attempts:0};
 const d=dept.training279;
 if(!Number.isSafeInteger(d.serial)||d.serial<0)d.serial=0;
 if(!Array.isArray(d.records))d.records=[];
 if(d.records.length>QC279_MAX_RECORDS)d.records=d.records.slice(-QC279_MAX_RECORDS);
 if(!d.best||typeof d.best!=='object')d.best={};
 for(const lvl of QC279_LEVELS){if(!d.best[lvl]||typeof d.best[lvl]!=='object')d.best[lvl]={};
  for(const kind of QC279_KINDS){if(!Number.isFinite(d.best[lvl][kind])||d.best[lvl][kind]<0)d.best[lvl][kind]=0;}}
 if(!Number.isSafeInteger(d.attempts)||d.attempts<0)d.attempts=0;
 if(d.active&&(!QC279_LEVELS.includes(d.active.level)||!QC279_KINDS.includes(d.active.kind)))d.active=null;
 return d;
}
function qc279Unlocked(level,d=qc279Data()){
 if(level==='beginner')return true;
 if(level==='intermediate')return QC279_KINDS.every(kind=>d.best.beginner[kind]>=QC279_PASS.beginner);
 if(level==='expert')return QC279_KINDS.every(kind=>d.best.intermediate[kind]>=QC279_PASS.intermediate);
 return false;
}
function qc279Targets(n,level,kind){
 const seed=(n*73+(level==='expert'?31:level==='intermediate'?17:3))%101;
 if(kind==='damage')return {defect:QC279_DAMAGE[(seed+n)%QC279_DAMAGE.length],view:(seed%3)};
 if(kind==='measurement')return {dimensions:[30+(seed%17),21+((seed*3)%18),15+((seed*7)%22)],tolerance:QC279_TOL[level]};
 return {left:63+(seed%26),right:62+((seed*7)%27),tolerance:QC279_TENSION_TOL[level]};
}
function qc279Start(kind,level){
 const d=qc279Data();
 if(!QC279_KINDS.includes(kind)||!QC279_LEVELS.includes(level))return {ok:false,reason:'unknown-exercise'};
 if(!qc279Unlocked(level,d))return {ok:false,reason:'locked-level'};
 if(d.active)return {ok:false,reason:'active-exercise'};
 if(d.serial>=1000000)return {ok:false,reason:'training-limit'};
 const serial=++d.serial;
 d.active={id:`${activeSiteId}:train:${serial}`,siteId:activeSiteId,kind,level,attempts:0,
  target:qc279Targets(serial,level,kind),startedAt:gameTimeAbsolute()};
 save();return {ok:true,challenge:qc279Snapshot().active};
}
function qc279Cancel(){const d=qc279Data();if(!d.active)return {ok:false,reason:'no-exercise'};
 d.active=null;save();return {ok:true};}
function qc279Grade(a,answer){
 if(a.kind==='damage'){
  if(!answer||typeof answer!=='object'||!QC279_DAMAGE.includes(answer.defect))return {ok:false,reason:'invalid-input'};
  return {ok:answer.defect===a.target.defect,reason:'damage-mismatch'};
 }
 if(a.kind==='measurement'){
  if(!answer||!Array.isArray(answer.dimensions)||answer.dimensions.length!==3||
   !answer.dimensions.every(v=>typeof v==='number'&&Number.isFinite(v)&&v>=10&&v<=80))return {ok:false,reason:'invalid-input'};
  const errors=answer.dimensions.map((v,i)=>Math.round(Math.abs(v-a.target.dimensions[i])*10)/10);
  return {ok:errors.every(x=>x<=a.target.tolerance+1e-8),reason:'measurement-off',errors};
 }
 if(!answer||typeof answer.left!=='number'||typeof answer.right!=='number'||
  !Number.isFinite(answer.left)||!Number.isFinite(answer.right)||
  answer.left<0||answer.left>100||answer.right<0||answer.right>100)return {ok:false,reason:'invalid-input'};
 const errors=[Math.abs(answer.left-a.target.left),Math.abs(answer.right-a.target.right)];
 return {ok:errors.every(e=>e<=a.target.tolerance),reason:'tension-outside-band',errors};
}
function qc279Submit(id,answer){
 const d=qc279Data(),a=d.active;
 if(!a||id!==a.id||a.siteId!==activeSiteId)return {ok:false,reason:'stale-exercise'};
 const result=qc279Grade(a,answer);
 if(result.reason==='invalid-input')return {ok:false,reason:'invalid-input'};
 a.attempts=Math.min(100,a.attempts+1);d.attempts=Math.min(1000000,d.attempts+1);
 if(!result.ok){save();return {ok:true,correct:false,reason:result.reason,attempts:a.attempts,errors:result.errors||null};}
 const score=Math.max(40,100-10*(a.attempts-1)),passed=score>=QC279_PASS[a.level];
 const row={id:a.id,siteId:activeSiteId,kind:a.kind,level:a.level,score,passed,
  attempts:a.attempts,startedAt:a.startedAt,finishedAt:gameTimeAbsolute()};
 d.records.push(row);if(d.records.length>QC279_MAX_RECORDS)d.records.shift();
 d.best[a.level][a.kind]=Math.max(d.best[a.level][a.kind],score);
 d.active=null;save();return {ok:true,correct:true,score,passed,unlockedIntermediate:qc279Unlocked('intermediate',d),unlockedExpert:qc279Unlocked('expert',d)};
}
function qc279Snapshot(){
 const d=qc279Data(),a=d.active;
 return {version:'2.7.9',siteId:activeSiteId,active:a?{
  id:a.id,kind:a.kind,level:a.level,attempts:a.attempts,startedAt:a.startedAt,
  // Only simulated readings and visual evidence are visible in the exercise.
  image:a.kind==='damage'?{view:a.target.view,sign:a.target.defect}:null,
  dimensions:a.kind==='measurement'?[...a.target.dimensions]:null,
  tension:a.kind==='restraint'?{left:a.target.left,right:a.target.right}:null,
  tolerance:a.target.tolerance||null}:null,
  unlocked:Object.fromEntries(QC279_LEVELS.map(l=>[l,qc279Unlocked(l,d)])),
  levels:Object.fromEntries(QC279_LEVELS.map(l=>[l,{best:{...d.best[l]},passingScore:QC279_PASS[l]}])),
  records:d.records.filter(x=>x.siteId===activeSiteId).slice(-15).reverse().map(x=>({...x})),
  attempts:d.attempts,completions:d.records.filter(x=>x.siteId===activeSiteId).length,
  scope:'Practice-only simulated damage, measurement and restraint exercises. No original cargo or money is altered.'};
}
window.DocklineTraining279={start:qc279Start,submit:qc279Submit,cancel:qc279Cancel,
 snapshot:qc279Snapshot,version:'2.7.9'};





const QC274_SEAM_COUNT=5;
function qc274Data(){
 const d=qc260Dept();
 if(!d.precision274||typeof d.precision274!=='object'||Array.isArray(d.precision274))
  d.precision274={policy:{gestureProofs:false},stats:{lensChecks:0,ratchets:0,seamChecks:0,successfulSweeps:0},history:[]};
 const p=d.precision274;if(!p.policy||typeof p.policy!=='object')p.policy={};
 p.policy.gestureProofs=p.policy.gestureProofs===true;
 if(!p.stats||typeof p.stats!=='object')p.stats={};
 for(const k of ['lensChecks','ratchets','seamChecks','successfulSweeps'])
  if(!Number.isSafeInteger(p.stats[k])||p.stats[k]<0)p.stats[k]=0;
 if(!Array.isArray(p.history))p.history=[];
 if(p.history.length>100)p.history=p.history.slice(-100);
 return p;
}
function qc274Policy(value){const p=qc274Data();
 if(value!==undefined){if(typeof value!=='boolean')return {ok:false,reason:'policy-must-be-boolean'};
  p.policy.gestureProofs=value;save();}
 return {ok:true,gestureProofs:p.policy.gestureProofs};
}
function qc274Target(category){
 // Simulated geometric mark on the diagram, NOT real-world defect coordinates.
 return category==='unstable-load'?{x:37,y:59}:{x:65,y:41};
}
function qc274Case(boxId,create=false){const x=qc273Native(boxId);if(!x||!x.r||!x.allowed)return null;
 let p=x.b.gestures274;
 if(p&&p.key===x.key&&p.impactId===x.c.impactId)return {x,p};
 if(!create)return {x,p:null};
 if(!['inspected','secured','repaired','readyQC'].includes(x.r.phase))return null;
 p={key:x.key,impactId:x.c.impactId,lens:{x:20,y:22,located:false},
  ratchets:{left:null,right:null},seam:[],createdAt:gameTimeAbsolute()};
 x.b.gestures274=p;return {x,p};
}
function qc274Reset(boxId){const x=qc273Native(boxId);if(!x||!x.b.gestures274)return false;
 delete x.b.gestures274;return true;
}
function qc274Event(type,boxId){const p=qc274Data();const k=({lens:'lensChecks',ratchet:'ratchets',seam:'seamChecks',sweep:'successfulSweeps'})[type];
 if(k)p.stats[k]=Math.min(1000000,p.stats[k]+1);
 p.history.push({at:gameTimeAbsolute(),type,boxId});if(p.history.length>100)p.history.shift();
}
function qc274Lens(boxId,x,y){const a=qc274Case(boxId,true);
 if(!a)return {ok:false,reason:'finish-native-inspection-first'};
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>100||y<0||y>100)
  return {ok:false,reason:'lens-out-of-range'};
 if(!['inspected','secured'].includes(a.x.r.phase))return {ok:false,reason:'lens-stage-closed'};
 if(qc273Snapshot(boxId).verified.damage)return {ok:false,reason:'damage-already-verified'};
 a.p.lens.x=Math.round(x);a.p.lens.y=Math.round(y);
 const target=qc274Target(a.x.b.handlingDamage269.category);
 const dx=x-target.x,dy=y-target.y;
 if(dx*dx+dy*dy<=14*14)a.p.lens.located=true;
 qc274Event('lens',boxId);save();return {ok:true,located:a.p.lens.located,x:a.p.lens.x,y:a.p.lens.y};
}
function qc274Ratchet(boxId,side,tension){
 if(side!=='left'&&side!=='right')return {ok:false,reason:'invalid-side'};
 if(!Number.isFinite(tension)||tension<0||tension>100)return {ok:false,reason:'tension-out-of-range'};
 const a=qc274Case(boxId,true);if(!a)return {ok:false,reason:'native-recovery-unavailable'};
 const snap=qc273Snapshot(boxId);
 if(!['inspected','secured'].includes(a.x.r.phase)||!snap.verified.gauge||!snap.verified.damage)
  return {ok:false,reason:'complete-original-inspection-tools-first'};
 if(a.x.r.straps?.[side]||snap.verified[side])return {ok:false,reason:'strap-already-secured'};
 if(tension<65||tension>85)return {ok:false,reason:tension<65?'strap-too-loose':'strap-over-tensioned'};
 a.p.ratchets[side]=Math.round(tension);qc274Event('ratchet',boxId);save();
 return {ok:true,side,tension:a.p.ratchets[side]};
}
function qc274Seam(boxId,index){const a=qc274Case(boxId,true);
 if(!a)return {ok:false,reason:'original-carton-unavailable'};
 if(!Number.isInteger(index)||index<0||index>=QC274_SEAM_COUNT)return {ok:false,reason:'invalid-seam-section'};
 if(a.x.r.phase!=='readyQC'||!a.x.r.sealedDone||!a.x.m?.sealed)
  return {ok:false,reason:'native-reseal-required'};
 if(qc273Snapshot(boxId).verified.seal)return {ok:false,reason:'seal-already-verified'};
 if(a.p.seam.includes(index))return {ok:true,duplicate:true,scanned:a.p.seam.length};
 a.p.seam.push(index);a.p.seam.sort((u,v)=>u-v);qc274Event('seam',boxId);
 if(a.p.seam.length===QC274_SEAM_COUNT)qc274Event('sweep',boxId);
 save();return {ok:true,scanned:a.p.seam.length,total:QC274_SEAM_COUNT};
}
function qc274GateVerify(boxId,tool,reading){
 if(!qc274Data().policy.gestureProofs)return {ok:true};
 const a=qc274Case(boxId,false);if(!a?.p)return {ok:false,reason:'complete-precision-gesture-first'};
 if(tool==='damage'&&!a.p.lens.located)return {ok:false,reason:'move-magnifier-to-mark'};
 if((tool==='left'||tool==='right')&&(a.p.ratchets[tool]===null||Math.abs(a.p.ratchets[tool]-Number(reading))>2))
  return {ok:false,reason:'ratchet-tension-does-not-match'};
 if(tool==='seal'&&a.p.seam.length!==QC274_SEAM_COUNT)return {ok:false,reason:'inspect-every-seal-section'};
 return {ok:true};
}
function qc274Snapshot(boxId){const policy=qc274Policy(),a=qc274Case(boxId,false),p=a?.p;
 const t=a?qc274Target(a.x.b.handlingDamage269.category):null;
 return {version:'2.7.4',policy:{gestureProofs:policy.gestureProofs},boxId:a?.x.b.id??null,
  phase:a?.x.r.phase??null,target:t,record:p?{
   lens:{...p.lens},ratchets:{...p.ratchets},seam:p.seam.slice()}:null,
  stats:{...qc274Data().stats},note:'Optional simulated tactile tools; original native repair and QC remain authoritative.'};
}
window.DocklineTools274={snapshot:qc274Snapshot,policy:qc274Policy,lens:qc274Lens,ratchet:qc274Ratchet,seam:qc274Seam,gate:qc274GateVerify,version:'2.7.4'};

const QC273_TOOL_LIMIT=180;
function qc273Data(){
 const d=qc260Dept();
 if(!d.recoveryTools273||typeof d.recoveryTools273!=='object'||Array.isArray(d.recoveryTools273))
  d.recoveryTools273={policy:{requireVerification:false},stats:{checks:0,passed:0,failed:0,verifiedHandoffs:0,interrupted:0},history:[]};
 const p=d.recoveryTools273;
 if(!p.policy||typeof p.policy!=='object')p.policy={};
 p.policy.requireVerification=p.policy.requireVerification===true;
 if(!p.stats||typeof p.stats!=='object')p.stats={};
 for(const k of ['checks','passed','failed','verifiedHandoffs','interrupted'])
  if(!Number.isSafeInteger(p.stats[k])||p.stats[k]<0)p.stats[k]=0;
 if(!Array.isArray(p.history))p.history=[];
 if(p.history.length>QC273_TOOL_LIMIT)p.history=p.history.slice(-QC273_TOOL_LIMIT);
 return p;
}
function qc273Policy(v){const p=qc273Data();
 if(v!==undefined){if(typeof v!=='boolean')return {ok:false,reason:'policy-must-be-boolean'};
  p.policy.requireVerification=v;save();}
 return {ok:true,requireVerification:p.policy.requireVerification};
}
function qc273Native(boxId){const x=qc271Native(boxId);if(!x||!x.b.handlingDamage269||!x.c||!x.j||!x.j.activeStation)return null;
 if(x.b.handlingDamage269.incidentId!==x.c.impactId)return null;
 const r=qc271Record(x);return {...x,r,key:qc271Key(x)};
}
function qc273Index(d){
 const speed=Number.isFinite(d?.speed)?Math.abs(d.speed):0;
 const stability=Number.isFinite(d?.stability)?d.stability:100;
 const center=Number.isFinite(d?.center)?d.center:100;
 return Math.max(10,Math.min(90,Math.round(28+speed*120+Math.max(0,80-stability)*.3+Math.max(0,75-center)*.25)));
}
function qc273Report(x,create=false){
 if(!x)return null;
 const old=x.b.tools273;
 if(old&&old.key===x.key&&old.impactId===x.c.impactId)return old;
 if(!create)return null;
 // Only a native manual packer with an active damaged carton may begin tools.
 if(!x.allowed||!x.r||!['inspected','securing','secured','repairing','repaired','resealing','readyQC'].includes(x.r.phase))return null;
 x.b.tools273={key:x.key,impactId:x.c.impactId,category:x.b.handlingDamage269.category,
  damageVerified:false,gaugeVerified:false,straps:{left:false,right:false},sealVerified:false,
  focus:null,indexReading:null,leftTension:null,rightTension:null,sealCoverage:null,attempts:0,createdAt:gameTimeAbsolute()};
 return x.b.tools273;
}
function qc273Event(x,kind,success){
 const p=qc273Data();p.stats.checks=Math.min(1000000,p.stats.checks+1);
 p.stats[success?'passed':'failed']=Math.min(1000000,p.stats[success?'passed':'failed']+1);
 p.history.push({at:gameTimeAbsolute(),boxId:x.b.id,impactId:x.c.impactId,kind,ok:!!success});
 if(p.history.length>QC273_TOOL_LIMIT)p.history.shift();
}
function qc273Verify(boxId,tool,value,more){
 const x=qc273Native(boxId);
 if(!x||!x.allowed||!x.r)return {ok:false,reason:'original-carton-or-packing-unavailable'};
 if(['inspecting','securing','repairing','resealing'].includes(x.r.phase))return {ok:false,reason:'native-recovery-timer-running'};
 if(!['inspected','secured','repaired','readyQC'].includes(x.r.phase))return {ok:false,reason:'complete-native-inspection-first'};
 if(!['damage','gauge','left','right','seal'].includes(tool))return {ok:false,reason:'unknown-tool'};
 const g274=qc274GateVerify(boxId,tool,value);if(!g274.ok)return g274;
 const p=qc273Report(x,true);if(!p)return {ok:false,reason:'unavailable-tool-record'};
 const n=Number(value);if(!Number.isFinite(n)||n<0||n>100)return {ok:false,reason:'instrument-out-of-range'};
 const d=x.b.handlingDamage269;
 let ok=false;
 if(tool==='damage'){
  if(x.r.phase!=='inspected'&&x.r.phase!=='secured')return {ok:false,reason:'inspect-before-diagnosis'};
  if(p.damageVerified)return {ok:false,reason:'already-verified'};
  ok=n>=70&&typeof more==='string'&&more===d.category;
  if(ok){p.damageVerified=true;p.focus=n;}
 }else if(tool==='gauge'){
  if(!p.damageVerified)return {ok:false,reason:'verify-damage-first'};
  if(p.gaugeVerified)return {ok:false,reason:'already-verified'};
  ok=Math.abs(n-qc273Index(d))<=8;
  if(ok){p.gaugeVerified=true;p.indexReading=n;}
 }else if(tool==='left'||tool==='right'){
  if(!p.damageVerified||!p.gaugeVerified)return {ok:false,reason:'finish-inspection-tools-first'};
  if(x.r.straps[tool]||p.straps[tool])return {ok:false,reason:'restraint-already-committed'};
  ok=n>=65&&n<=85;
  if(ok){p.straps[tool]=true;p[tool+'Tension']=n;}
 }else if(tool==='seal'){
  if(x.r.phase!=='readyQC'||!x.r.sealedDone||!x.m.sealed)return {ok:false,reason:'native-reseal-required'};
  if(p.sealVerified)return {ok:false,reason:'already-verified'};
  ok=n>=90;
  if(ok){p.sealVerified=true;p.sealCoverage=n;}
 }
 p.attempts=Math.min(1000000,(Number(p.attempts)||0)+1);
 qc273Event(x,tool,ok);save();
 return {ok,tool,reason:ok?'verified':'instrument-check-failed',expected:tool==='gauge'?qc273Index(d):undefined};
}
function qc273Gate(boxId,action){
 if(!qc273Data().policy.requireVerification)return {ok:true};
 const x=qc273Native(boxId);
 // Fail closed only for the original recovery pathway. No other gameplay is changed.
 if(!x||!x.r||!x.allowed)return {ok:false,reason:'original-carton-or-packing-unavailable'};
 const p=qc273Report(x,false);
 if(action==='left'||action==='right'){
  if(!p?.damageVerified||!p?.gaugeVerified)return {ok:false,reason:'verify-damage-and-gauge-first'};
  if(!p.straps[action])return {ok:false,reason:'calibrate-restraint-first'};
 }else if(action==='repair'){
  if(!p?.straps?.left||!p?.straps?.right)return {ok:false,reason:'verify-both-restraints-first'};
 }else if(action==='handoff'){
  if(!p?.sealVerified||!p.damageVerified||!p.gaugeVerified||!p.straps.left||!p.straps.right)
   return {ok:false,reason:'verify-seal-and-tools-before-QC'};
 }
 return {ok:true};
}
function qc273Reset(boxId,kind){
 const x=qc273Native(boxId);if(!x)return false;
 const old=x.b.tools273;
 if(!old||old.impactId!==x.c.impactId)return false;
 delete x.b.tools273;
 qc273Data().stats.interrupted++;
 qc273Data().history.push({at:gameTimeAbsolute(),boxId:x.b.id,impactId:x.c.impactId,kind,ok:false});
 if(qc273Data().history.length>QC273_TOOL_LIMIT)qc273Data().history.shift();
 return true;
}
function qc273Completed(boxId){const x=qc273Native(boxId);if(!x)return false;
 const p=qc273Report(x,false);if(!p||p.counted||!p.sealVerified)return false;
 p.counted=true;qc273Data().stats.verifiedHandoffs++;return true;
}
function qc273Snapshot(boxId){
 const policy=qc273Policy(),data=qc273Data(),x=qc273Native(boxId),p=qc273Report(x,false);
 return {version:'2.7.3',policy:{requireVerification:policy.requireVerification},
  boxId:x?.b?.id??null,impactId:x?.c?.impactId??null,category:x?.b?.handlingDamage269?.category||null,
  impactSpeed:x?.b?.handlingDamage269?.speed??null,stability:x?.b?.handlingDamage269?.stability??null,
  inspectionTarget:x?qc273Index(x.b.handlingDamage269):null,ready:!!x?.allowed,phase:x?.r?.phase||null,
  verified:{damage:!!p?.damageVerified,gauge:!!p?.gaugeVerified,left:!!p?.straps?.left,
   right:!!p?.straps?.right,seal:!!p?.sealVerified},
  readings:p?{focus:p.focus,index:p.indexReading,left:p.leftTension,right:p.rightTension,seal:p.sealCoverage}:null,
  stats:{...data.stats},history:data.history.slice(-18).reverse(),
  note:'Schematic instrument targets derived from recorded forklift impact; not real-world measurements or independent defect evidence.'};
}
window.DocklineTools273={snapshot:qc273Snapshot,policy:qc273Policy,verify:qc273Verify,gate:qc273Gate,version:'2.7.3'};

const QC272_LESSON_COUNT=7;
function qc272Data(){
 const d=qc260Dept();
 if(!d.coach272||typeof d.coach272!=='object'||Array.isArray(d.coach272))
  d.coach272={version:1,enabled:true,tutorialDone:false,tutorialStep:0,helpReads:0,actions:0,blockedActions:0};
 const p=d.coach272;
 p.enabled=p.enabled!==false;p.tutorialDone=p.tutorialDone===true;
 p.tutorialStep=Number.isInteger(p.tutorialStep)?Math.max(0,Math.min(QC272_LESSON_COUNT-1,p.tutorialStep)):0;
 for(const k of ['helpReads','actions','blockedActions'])p[k]=Number.isSafeInteger(p[k])&&p[k]>=0?Math.min(p[k],1000000):0;
 return p;
}
function qc272Snapshot(){const p=qc272Data();return {enabled:p.enabled,tutorialDone:p.tutorialDone,tutorialStep:p.tutorialStep,
 lessonCount:QC272_LESSON_COUNT,helpReads:p.helpReads,actions:p.actions,blockedActions:p.blockedActions,version:'2.7.2'};}
function qc272Settings(enabled){
 if(typeof enabled!=='boolean')return {ok:false,reason:'invalid-mode'};
 const p=qc272Data();p.enabled=enabled;save();return {ok:true,...qc272Snapshot()};
}
function qc272Tutorial(operation){
 const p=qc272Data();
 if(operation==='restart'){p.tutorialDone=false;p.tutorialStep=0;}
 else if(operation==='next'){p.tutorialStep=Math.min(QC272_LESSON_COUNT-1,p.tutorialStep+1);}
 else if(operation==='previous'){p.tutorialStep=Math.max(0,p.tutorialStep-1);p.tutorialDone=false;}
 else if(operation==='finish'||operation==='skip'){p.tutorialDone=true;}
 else return {ok:false,reason:'invalid-tutorial-action'};
 save();return {ok:true,...qc272Snapshot()};
}
function qc272Help(){const p=qc272Data();p.helpReads=Math.min(1000000,p.helpReads+1);save();return qc272Snapshot();}
function qc272ActionOutcome(ok){if(typeof ok!=='boolean')return {ok:false};
 const p=qc272Data();p.actions=Math.min(1000000,p.actions+1);
 if(!ok)p.blockedActions=Math.min(1000000,p.blockedActions+1);
 save();return {ok:true};}
function qc272Guide(boxId){
 const cases=qc271Snapshot().cases;
 const c=cases.find(v=>v.boxId===Number(boxId));
 if(!c)return {step:'noCase',action:null,wait:true,completed:0,total:10,boxId:null};
 const tasks=[
  ['officer',c.officerRecovered],['packing',c.packingReady],['barcode',c.barcodeReady],['sku',c.skuReady],
  ['inspect',c.stage!=='not-started'&&c.stage!=='interrupted'],['left',!!c.straps.left],
  ['right',!!c.straps.right],['repair',c.nativeRepaired],['seal',c.sealed],['handoff',c.handed]
 ];
 // Once native QC has taken custody, do not suggest starting a second recovery.
 if(c.stage==='awaitingQC')return {step:'qcWait',action:null,wait:true,completed:10,total:10,boxId:c.boxId};
 if(c.stage==='qcReturned')return {step:'qcDone',action:null,wait:true,completed:10,total:10,boxId:c.boxId};
 if(['inspecting','securing','repairing','resealing'].includes(c.stage))return {step:'timer',action:null,wait:true,
  completed:tasks.filter(t=>t[1]).length,total:10,boxId:c.boxId,phase:c.stage,remaining:c.remaining};
 const next=tasks.find(t=>!t[1]);
 if(!next)return {step:'qcWait',action:null,wait:true,completed:10,total:10,boxId:c.boxId};
 const action=['inspect','left','right','repair','seal','handoff'].includes(next[0])?next[0]:null;
 return {step:next[0],action,wait:!action,completed:tasks.filter(t=>t[1]).length,total:10,boxId:c.boxId,
  phase:c.stage,remaining:c.remaining};
}
window.DocklineCoach272={snapshot:qc272Snapshot,settings:qc272Settings,tutorial:qc272Tutorial,help:qc272Help,
 outcome:qc272ActionOutcome,guide:qc272Guide,version:'2.7.2'};

const QC271_MAX_HISTORY=180;
function qc271Data(){
 const d=qc260Dept();if(!d.recovery271||typeof d.recovery271!=='object'||Array.isArray(d.recovery271))
  d.recovery271={version:1,policy:{requireRecovery:false},history:[],stats:{inspected:0,secured:0,nativeRepaired:0,resealed:0,handedToQC:0,qcReturned:0,interrupted:0,blocked:0}};
 const p=d.recovery271;if(!p.policy||typeof p.policy!=='object')p.policy={};p.policy.requireRecovery=p.policy.requireRecovery===true;
 if(!Array.isArray(p.history))p.history=[];if(p.history.length>QC271_MAX_HISTORY)p.history=p.history.slice(-QC271_MAX_HISTORY);
 if(!p.stats||typeof p.stats!=='object')p.stats={};
 for(const k of ['inspected','secured','nativeRepaired','resealed','handedToQC','qcReturned','interrupted','blocked'])
  if(!Number.isFinite(p.stats[k])||p.stats[k]<0)p.stats[k]=0;
 return p;
}
function qc271Log(kind,b,caseId,reason=''){
 const p=qc271Data();p.history.push({at:gameTimeAbsolute(),kind,boxId:b?.id??null,caseId:caseId??null,reason:String(reason).slice(0,80)});
 if(p.history.length>QC271_MAX_HISTORY)p.history.shift();
}
function qc271Case(b){const d=b?.handlingDamage269;if(!d||!Number.isFinite(d.incidentId))return null;
 return qc2610Data().cases.find(c=>c.boxId===b.id&&c.impactId===d.incidentId)||null;}
function qc271Native(boxId){
 const b=state.boxes.find(v=>v.id===Number(boxId));if(!b)return null;
 const c=qc271Case(b);if(!c)return null;
 const j=state.jobs.find(v=>v.manualPack257&&v.manualPack257.boxId===b.id);
 const m=j?.manualPack257, a=j&&state.agents.find(v=>v.id===j.agentId);
 const h=b.qualityHold259;
 const valid=!!(j&&m&&a&&a.work===j.id&&a.phase==='manualPacking257'&&
  j.step===m.step&&j.boxId===b.id&&m.boxId===b.id&&b.status==='atPack'&&
  b.sku===m.sku&&j.activeStage==='packing'&&typeof j.activeStation==='string'&&
  h&&h.boxId===b.id&&h.jobId===j.id&&h.step===j.step);
 return {b,c,j,m,a,h,valid,caseReady:c.confirmed===true&&c.onSiteRecovered===true,
  allowed:valid&&c.confirmed===true&&c.onSiteRecovered===true&&qc2610Quarantined(b)};
}
function qc271Key(x){return `${x.b.id}:${x.c.id}:${x.c.impactId}:${x.j.id}:${x.j.step}:${x.j.activeStation}`;}
function qc271Record(x){if(!x?.b||!x?.c||!x?.j||!x.j.activeStation)return null;const r=x.b.recovery271;return r&&r.key===qc271Key(x)?r:null;}
function qc271Policy(on){const p=qc271Data();if(on!==undefined){if(typeof on!=='boolean')return {ok:false,reason:'Policy must be boolean'};p.policy.requireRecovery=on;save();}
 return {ok:true,requireRecovery:p.policy.requireRecovery};}
function qc271GateNativeHandoff(b,j,m){
 if(qc273Data().policy.requireVerification&&b?.handlingDamage269&&qc2610Quarantined(b)&&!qc273Gate(b.id,'handoff').ok)return false;
 const p=qc271Data();if(!p.policy.requireRecovery||!b?.handlingDamage269||!qc2610Quarantined(b))return true;
 const x=qc271Native(b.id),r=x&&qc271Record(x);
 if(!x||x.j!==j||x.m!==m||!r||r.phase!=='readyQC'||!r.sealedDone||!r.nativeRepaired){p.stats.blocked++;qc271Log('QC-handoff-blocked',b,x?.c?.id,'recovery-incomplete');return false;}
 return true;
}
function qc271Inspect(boxId){const x=qc271Native(boxId);
 if(!x||!x.allowed)return {ok:false,reason:!x?'No original linked forklift incident':'Wait for officer scene recovery, native packing ownership and active quarantine.'};
 if(!x.m.scanned||!x.m.verified)return {ok:false,reason:'Verify original barcode and SKU in the native Packing Station first.'};
 if(!['held','repacking'].includes(x.h.status))return {ok:false,reason:'Carton already entered native QC; no second recovery.'};
 const current=qc271Record(x);if(current&&current.phase!=='interrupted')return {ok:false,reason:'Recovery already started. Continue the same original carton.'};
 x.b.recovery271={key:qc271Key(x),caseId:x.c.id,incidentId:x.c.impactId,jobId:x.j.id,step:x.j.step,station:x.j.activeStation,
  phase:'inspecting',remaining:3,duration:3,inspected:false,straps:{left:false,right:false},nativeRepaired:false,
  sealedDone:false,handed:false,qcReturned:false,createdAt:gameTimeAbsolute()};
 qc273Reset(boxId,'new-inspection');qc274Reset(boxId);
 qc271Log('original-carton-inspection-started',x.b,x.c.id);qc275Start(x.b);save();return {ok:true,stage:'inspecting'};
}
function qc271Action(boxId,action){if(action==='inspect')return qc271Inspect(boxId);
 const gate=qc273Gate(boxId,action);if(!gate.ok)return gate;
 const x=qc271Native(boxId);if(!x||!x.allowed)return {ok:false,reason:'Original carton, native packing job or officer recovery unavailable.'};
 const r=qc271Record(x);if(!r)return {ok:false,reason:'Inspect the original carton first.'};
 if(!x.m.scanned||!x.m.verified)return {ok:false,reason:'Native barcode and SKU verification are required.'};
 if(['inspecting','securing','repairing','resealing'].includes(r.phase))return {ok:false,reason:'Physical recovery action is still in progress.'};
 const p=qc271Data();
 if(action==='left'||action==='right'){
  if(!['inspected','secured'].includes(r.phase))return {ok:false,reason:'Finish inspection before securing.'};
  if(r.straps[action])return {ok:false,reason:'This side is already secured.'};
  r.side=action;r.phase='securing';r.duration=2;r.remaining=2;
  qc271Log('restraint-applying',x.b,x.c.id,action);save();return {ok:true,stage:r.phase};
 }
 if(action==='repair'){
  if(r.phase!=='secured'||!r.straps.left||!r.straps.right)return {ok:false,reason:'Inspect and secure both sides first.'};
  if(x.h.status==='held'){
   const result=pack257Action('repair');if(!result.ok)return result;
   r.nativeRepaired=true;p.stats.nativeRepaired++;qc271Log('native-repack-initiated',x.b,x.c.id);
  }else if(x.h.status==='repacking'&&x.m.reworked259){r.nativeRepaired=true;}else return {ok:false,reason:'Native QC hold is not repairable.'};
  r.phase='repairing';r.duration=5;r.remaining=5;save();return {ok:true,stage:r.phase};
 }
 if(action==='seal'){
  if(r.phase!=='repaired'||!r.nativeRepaired||x.h.status!=='repacking')return {ok:false,reason:'Native repacking must finish first.'};
  const result=pack257Action('seal');if(!result.ok)return result;
  r.phase='resealing';r.duration=3;r.remaining=3;qc271Log('original-carton-native-reseal',x.b,x.c.id);save();return {ok:true,stage:r.phase};
 }
 if(action==='handoff'){
  if(r.phase!=='readyQC'||!r.nativeRepaired||!r.sealedDone||!x.m.sealed||x.h.status!=='repacking')return {ok:false,reason:'Complete native repair, restraints and resealing first.'};
  const result=pack257Action('inspect','pass');if(!result.ok)return result;
  if(x.b.qualityHold259?.status!=='awaitingInspector')return {ok:false,reason:'Native QC queue refused the original carton.'};
  r.phase='awaitingQC';r.handed=true;r.remaining=0;p.stats.handedToQC++;qc273Completed(boxId);
  qc271Log('original-carton-native-QC-handoff',x.b,x.c.id);qc275Handoff(x.b);save();return {ok:true,awaitingInspector:true,boxId:x.b.id};
 }
 return {ok:false,reason:'Unknown recovery action.'};
}
function qc271Tick(dt){if(!Number.isFinite(dt)||dt<=0)return;
 for(const b of state.boxes){const r=b.recovery271;if(!r||!['inspecting','securing','repairing','resealing'].includes(r.phase))continue;
  const x=qc271Native(b.id);
  if(!x||!x.allowed||!qc271Record(x)||!x.m.scanned||!x.m.verified||
    (r.phase==='repairing'&&x.h.status!=='repacking')||
    (r.phase==='resealing'&&(!x.m.sealed||x.h.status!=='repacking'))){
   r.phase='interrupted';r.remaining=0;qc271Data().stats.interrupted++;qc271Log('recovery-interrupted',b,r.caseId);continue;
  }
  r.remaining=Math.max(0,(Number(r.remaining)||0)-Math.max(0,dt));if(r.remaining>0)continue;
  if(r.phase==='inspecting'){
   r.inspected=true;r.phase='inspected';qc271Data().stats.inspected++;qc271Log('impact-evidence-inspected',b,r.caseId);
  }else if(r.phase==='securing'){
   r.straps[r.side]=true;delete r.side;r.phase=r.straps.left&&r.straps.right?'secured':'inspected';
   if(r.phase==='secured'){qc271Data().stats.secured++;qc271Log('original-carton-secured',b,r.caseId);}
  }else if(r.phase==='repairing'){
   r.phase='repaired';qc271Log('native-repack-visual-completed',b,r.caseId);
  }else if(r.phase==='resealing'){
   r.phase='readyQC';r.sealedDone=true;qc271Data().stats.resealed++;qc271Log('original-carton-sealed-QC-ready',b,r.caseId);
  }
 }
}
function qc271OnReturnFailure(b,why){
 const r=b?.recovery271;if(!r||!r.handed||r.qcReturned)return false;
 const c=qc271Case(b);if(!c||c.id!==r.caseId||c.impactId!==r.incidentId)return false;
 // Record outcome BEFORE the original tools and seals are reset.
 qc275Return(b,why==='inspector-rejected'?'rejected':'invalidated');
 if(typeof qc278Return==='function')qc278Return(b,why);
 // Native QC rejected or invalidated packing during physical return.
 // Reset only the optional recovery procedure; native hold, repair costs,
 // inspector queue and original carton remain owned by the older engine.
 qc273Reset(b.id,'QC-rejection');qc274Reset(b.id);
 r.phase='interrupted';r.remaining=0;r.handed=false;r.sealedDone=false;
 r.nativeRepaired=false;r.straps={left:false,right:false};r.inspected=false;
 qc271Data().stats.interrupted++;qc271Log('native-QC-return-needs-rework',b,c.id,why);
 return true;
}
function qc271AfterQC(b){const r=b?.recovery271;if(!r||!r.handed||r.qcReturned)return false;
 const c=qc271Case(b);if(!c||c.id!==r.caseId||c.impactId!==r.incidentId)return false;
 qc275Return(b,'approved');
 r.qcReturned=true;r.phase='qcReturned';r.remaining=0;qc271Data().stats.qcReturned++;
 qc271Log('native-QC-physically-returned',b,c.id);return true;}
function qc271Snapshot(){const p=qc271Data(),cases=qc2610Data().cases.filter(c=>c.status!=='cleared').slice(-40).reverse().map(c=>{
 const b=state.boxes.find(b=>b.id===c.boxId),x=b&&qc271Native(b.id),r=x&&qc271Record(x);
 return {caseId:c.id,boxId:c.boxId,incidentId:c.impactId,evidence:c.evidence,officerRecovered:!!c.onSiteRecovered,
  status:c.status,quarantined:!!qc2610Quarantined(b),packingReady:!!x?.valid,
  barcodeReady:!!x?.m?.scanned,skuReady:!!x?.m?.verified,nativeHold:b?.qualityHold259?.status||null,
  stage:r?.phase||'not-started',progress:r&&r.duration?Math.round(100*(1-Math.max(0,r.remaining||0)/r.duration)):0,
  remaining:r?.remaining||0,straps:r?.straps?{...r.straps}:{left:false,right:false},nativeRepaired:!!r?.nativeRepaired,
  sealed:!!r?.sealedDone,handed:!!r?.handed,qcReturned:!!r?.qcReturned,operator:x?.a?.id??null,station:x?.j?.activeStation||null};});
 return {version:'2.7.1',siteId:activeSiteId,policy:{...p.policy},stats:{...p.stats},cases,history:p.history.slice(-24).reverse(),
  scope:'Native original-carton manual packing only; officer investigation and inspector QC are independent.'};}
function qc271Draw({ctx,proj,camera}){
 if(!ctx||typeof proj!=='function')return;
 const scale=Math.max(.55,Math.min(1.5,camera?.scale||1));
 for(const b of state.boxes){const r=b.recovery271;if(!r||!['inspecting','inspected','securing','secured','repairing','repaired','resealing','readyQC','awaitingQC'].includes(r.phase))continue;
  const x=qc271Native(b.id);if(!x?.valid||!qc271Record(x))continue;
  const a=x.a,at=proj(a.x+.5,a.y+.5,13);if(!at||!Number.isFinite(at[0]))continue;
  const pulse=(Math.sin(gameTimeAbsolute()*3)+1)/2;ctx.save();
  ctx.translate(at[0],at[1]);ctx.globalAlpha=.93;ctx.fillStyle='#3b281b';ctx.fillRect(-12*scale,-6*scale,24*scale,16*scale);
  ctx.fillStyle=r.phase==='awaitingQC'?'#61b9a6':'#dbac69';ctx.fillRect(-11*scale,-8*scale,22*scale,15*scale);
  ctx.strokeStyle=r.straps.left?'#70efda':'#e6b5a0';ctx.lineWidth=Math.max(1,2*scale);
  ctx.beginPath();ctx.moveTo(-5*scale,-9*scale);ctx.lineTo(-5*scale,8*scale);ctx.stroke();
  ctx.strokeStyle=r.straps.right?'#70efda':'#e6b5a0';ctx.beginPath();ctx.moveTo(5*scale,-9*scale);ctx.lineTo(5*scale,8*scale);ctx.stroke();
  if(['inspecting','securing','repairing','resealing'].includes(r.phase)){
   ctx.strokeStyle='#fce49c';ctx.lineWidth=2*scale;ctx.beginPath();ctx.arc(0,0,(16+3*pulse)*scale,0,Math.PI*2*Math.min(1,1-(r.remaining||0)/(r.duration||1)));ctx.stroke();
  }
  ctx.textAlign='center';ctx.font=`bold ${Math.max(8,9*scale)}px system-ui`;ctx.fillStyle='#f5ffff';ctx.strokeStyle='#092435';ctx.lineWidth=3;
  ctx.strokeText('REC #'+b.id,0,-16*scale);ctx.fillText('REC #'+b.id,0,-16*scale);ctx.restore();
 }
}
window.DocklineRecovery271={snapshot:qc271Snapshot,policy:qc271Policy,action:qc271Action,version:'2.7.1'};

function pack257Action(action,value){const j=state.jobs.find(j=>j.manualPack257),m=j?.manualPack257;
 if(!j||!m)return {ok:false,reason:'no-active'};
 const b=state.boxes.find(b=>b.id===m.boxId),a=state.agents.find(a=>a.id===j.agentId);
 if(!b||!a||a.work!==j.id||a.phase!=='manualPacking257'||b.status!=='atPack'||j.step!==m.step||b.sku!==m.sku)return {ok:false,reason:'stale-native-job'};
 const fail=reason=>{m.attempts++;save();return {ok:false,reason};};
 if(action==='inspect'&&value==='pass'&&!qc271GateNativeHandoff(b,j,m))return fail('cargo-recovery-required');
 if(action==='damage'){
  if(!m.scanned||!m.verified)return fail('verify-first');
  if(cargoQualityHeld259(b))return fail('already-on-hold');
  cargoQualityRecord259(b,j,value||'carton damage');m.inspected=false;m.sealed=false;m.damageSeen259=true;
  save();return {ok:true,held:true};
 }else if(action==='repair'){
  const h=b.qualityHold259;
  if(!h||h.jobId!==j.id||h.step!==j.step||h.boxId!==b.id)return fail('no-quality-hold');
  if(!m.scanned||!m.verified)return fail('verify-first');
  if(['repacking','awaitingInspector','inspecting','inspected'].includes(h.status))return fail('already-repaired');
  m.preflight267=null;h.repairs=(h.repairs||0)+1;h.status='repacking';
  m.sealed=false;m.inspected=false;m.reworked259=true;
  // Keep this original carton held until BOTH new sealing and inspection pass.
  save();return {ok:true,reworked:true};
 }else if(action==='scan'){
  if(String(value||'').trim().toUpperCase()!==m.barcode.toUpperCase())return fail('barcode-mismatch');
  m.scanned=true;qc267Trace(b,'scan',{stage:'packing',role:'manual',station:j.activeStation});
 }else if(action==='verify'){
  if(!m.scanned)return fail('scan-first');
  if(String(value||'')!==b.sku)return fail('sku-mismatch');m.verified=true;qc267Trace(b,'verify',{stage:'packing',role:'manual',station:j.activeStation});
 }else if(action==='seal'){
  if(!m.scanned||!m.verified)return fail('verify-first');m.sealed=true;m.preflight267=null;qc267Trace(b,'seal',{stage:'packing',role:'manual',station:j.activeStation});
 }else if(action==='inspect'){
  if(!m.sealed)return fail('seal-first');
  if(value!=='pass'){
   // A failed rework inspection may return to 'held' for another repair.
   // But it cannot revoke an inspector's existing queued/active ownership.
   if(b.qualityHold259&&['awaitingInspector','inspecting','inspected','returning'].includes(b.qualityHold259.status))
    return fail('already-on-hold');
   cargoQualityRecord259(b,j,'inspection-failed');m.inspected=false;m.sealed=false;m.damageSeen259=true;
   return fail('inspection-rejected');
  }
  const h=b.qualityHold259;
  if(h){
   if(h.jobId!==j.id||h.step!==j.step||h.boxId!==b.id)return fail('no-quality-hold');
   if(h.status!=='repacking')return fail('repair-first');
   // Repacking checks are complete, but only a staffed inspection can release the hold.
   h.status='awaitingInspector';h.inspectorId=null;h.stationKey=null;qc261QueueStamp(h);
   m.qualityPassed259=true;m.inspected=false;
   save();return {ok:true,awaitingInspector:true};
  }else if(b.damaged||b.damage||b.qualityHold)return fail('damaged-cargo');
  m.inspected=true;
 }else if(action==='complete'){
  if(cargoQualityHeld259(b))return fail('damaged-cargo');
  if(!m.scanned||!m.verified||!m.sealed||!m.inspected)return fail('checklist-incomplete');
  if(qc267Policy().requirePreflight&&!qc267ValidSignoff(b,j,m))return fail('preflight-required');
  if(pack257Leg(j)?.b!==b)return {ok:false,reason:'stale-native-job'};
  if(window.DocklineEquipment229?.healthy&&!window.DocklineEquipment229.healthy('pack',j.activeStation))return {ok:false,reason:'equipment-down'};
  // finishLeg performs native order stage progression and exact one job-step increment.
  qc267ManualPack(b,j,m,qc267ValidSignoff(b,j,m));
  delete j.manualPack257;
  window.DocklineEquipment229?.worked?.('pack',j.activeStation);
  finishLeg(a);save();return {ok:true,settled:true,boxId:b.id,jobId:j.id};
 }else return {ok:false,reason:'unknown-action'};
 save();return {ok:true,progress:{...m}};
}
function pack257Release(){const j=state.jobs.find(j=>j.manualPack257);if(!j)return {ok:false,reason:'no-active'};
 const a=state.agents.find(a=>a.id===j.agentId&&a.work===j.id&&a.phase==='manualPacking257');
 if(!a)return {ok:false,reason:'owner-missing'};
 if(cargoQualityHeld259(state.boxes.find(b=>b.id===j.boxId)))return {ok:false,reason:'damaged-cargo'};
 delete j.manualPack257;j.packing257AutoRequested=true;j.agentId=null;j.activeRole=null;j.activeStage=null;j.activeStation=null;
 idleAgent(a);save();return {ok:true,handback:'native'};
}
window.DocklineQuality260={snapshot:qc260Snapshot,buy:qc260Buy,hire:qc260Hire,transfer:qc260Transfer,release:qc260ReleaseStaff,assign:qc260Assign,decision:qc260Decision,version:'2.6.1'};
window.DocklineQuality261=window.DocklineQuality260;
window.DocklineQuality264={snapshot:qc264Snapshot,setAuto:qc264SetAuto,setMode:qc264SetMode,setPriority:qc264SetPriority,dispatch:qc264DispatchNow,reassign:qc264Reassign,version:'2.6.4'};
window.DocklineQuality265={snapshot:qc265Estimate,version:'2.6.5'};
window.DocklineQuality266={snapshot:qc266Snapshot,invest:qc266Invest,version:'2.6.6'};
window.DocklineQuality267={snapshot:qc267Snapshot,preflight:qc267Preflight,correct:qc267Correct,policy:qc267Policy,version:'2.6.7'};
window.DocklineQuality268={snapshot:qc268Snapshot,policy:qc268Policy,dock:qc268CheckDock,transfer:qc268CheckTransfer,fork:qc268CheckFork,correct:qc268CorrectFork,version:'2.6.8'};
window.DocklineQuality269={snapshot:qc269Snapshot,protection:qc269SetProtection,version:'2.6.9'};
window.DocklineIncident2610={snapshot:qc2610Snapshot,hire:qc2610Hire,releaseStaff:qc2610ReleaseStaff,dispatch:qc2610Assign,reassign:qc2610Cancel,clear:qc2610Clear,version:'2.6.10'};
window.DocklineSafetyDispatch2611={snapshot:qc2611Snapshot,configure:qc2611Configure,priority:qc2611SetPriority,dispatch:qc2611Dispatch,version:'2.6.11'};
window.DocklineQuality262={inspectStart:qc262InspectStart,inspectSnapshot:qc262InspectSnapshot,inspectCheck:qc262InspectCheck,inspectDecision:qc262InspectDecision,version:'2.6.3'};
window.DocklineQuality263={snapshot:qc263Snapshot,measureSet:qc263MeasureSet,tapeSegment:qc263TapeSegment,tool:qc263Tool,inspectStart:qc262InspectStart,inspectDecision:qc262InspectDecision,version:'2.6.3'};
window.DocklineQuality259={hold:(boxId)=>state.boxes.find(b=>b.id===Number(boxId))?.qualityHold259||null,held:()=>state.boxes.filter(b=>b.qualityHold259).map(b=>({boxId:b.id,...b.qualityHold259})),version:'2.5.9'};
window.DocklinePackingNative257={list:pack257List,active:pack257Active,claim:pack257Claim,action:pack257Action,release:pack257Release,mode:()=>!!state.packing257ManualMode,setMode:on=>{state.packing257ManualMode=!!on;save();return state.packing257ManualMode;},version:'2.5.7'};
window.DocklineReceiving330={version:'3.3.9',snapshot:dl330Snapshot,assignCrew:dl330AssignCrew,assignShipment:dl330AssignShipment,applyCrew:dl330ApplyCrew};
window.DocklineQA={bookFreight400,startRelocation372:(id,k,l,c)=>startRelocation372(id,k,l,c),cancelRelocation373,validateSave:validate,advanceElapsed:(dt)=>{if(!dl369FastForwardBusy&&!dl369ImportBusy&&Number.isFinite(dt)&&dt>0&&dt<=1)advanceCompany(dt);},operationBusy:()=>dl369FastForwardBusy||dl369ImportBusy,cartonCount:dl330CartonCount,reconcileWorkerJobs:dl314ReconcileWorkerJobs,maintenanceWorkerPath:(from,to)=>path(from,to,'worker'),supplierRoute:(from,to,kind)=>path(from,to,kind),focusAt:(x,y,zoom)=>{if(zoom)camera.scale=Math.max(camera.scale,zoom);center(x,y);},fitMap:fitCamera,facilityBuild,facilityLimits,facilityLot,facilityState:ensureFacility,interiorState,interiorSolid,interiorAt,interiorRoomAt,interiorConnectivity,placeInteriorRoom,placeInteriorObject,moveWarehouseStation,replaceInteriorWall,moveInteriorEntity,removeInteriorEntity,rotateInteriorEntity,interiorBuildAt,renderInteriorEditor,lifeRoom,lifeEntry,lifePosition,lifeTarget,lifeFollow,lifeTick,lifeMetrics,visitLifeFacility,drawRoomFurniture,drawPatrols,settleAutomationPower,automationState,automationTech,automationPrice,automationHourlyCost,automationTick,installAutomation,automationStatus,setAutomationMode,toggleAutomation,renderAutomation,ensureWorkers,employeeDefaults,shiftActive,staffAvailable,staffEfficiency,staffExpenseRate,staffCounts,workforceTick,setStaffShift,setStaffFocus,setStaffAutoBreak,sendStaffBreak,trainStaff,renderWorkers,staffStatus,workplaceState,workplaceTick,workplaceSpend,employeeWage,siteWageBreakdown,rawShiftActive,overtimeActive,promoteEmployee,toggleOvertime,recruitWorker,buildWorkplace,recruitSupervisor,triggerSafetyIncident,createCrossWarehouseOrder,receiveCrossWarehouseShipment,notifyCrossPacking,completeCrossWarehouseOrder,exportCompany,refreshSiteUI:renderSiteSelector,currentSiteId,siteState,switchSite,registerNewSite,receiveRegionalShipment,createRegionalOrder,withSite,advanceCompany,cameraState:()=>({...camera}),handlingPose,handlingCartonColor,mapTool:()=>state.tool,state:()=>state,worldCreateOrder,worldStock:stockBySku,persist:save,ensureStationControl,stationCode,stationWorkers,stationJobs,hireStationOperator,releaseStationOperator,leastBusyStation,redistributeNewJobs,selectForkliftDrop,dropRoute,dropLoad,makeDockAction,dockActionDone,advanceConveyors,gameTimeAbsolute,gameClockAt,orderDeadlineDurations,applyOrderDeadlines,progressOrderStage,checkStageDeadlines,stageDeadlineText,storageReachability,storageFailureMessage,rackHandoff,canHelpDock,dockHasLocalWork,autoFlowStep,flowSnapshot,shelfBox,heldReturnBox,plannedBox,renderFlowStats,toggleAutoReceiving,trafficPassingBay,requestTrafficYield,trafficAlternative,advanceAgent,agvTile,robotOccupier,returnWithOriginalCarrier,releasePickingCarrier,awaitPickingHandoff,wallTile,vehiclePosition,migrateExteriorDocks,expand,requestExtraTruck,extraTruckWait,nextInboundSchedule,autoStartDockUnloading,stockColorCounts,availableTallyGroups,queueTally,queueCount,queueAllCounts,advanceAudit,renderAudit,auditRouteStatus,assignAuditQueues,finishAuditProcessing,buyForklift,buyPackingMachine,vehicleFor,advanceVehicles,scheduleOutboundTruck,dockActionDone,scaleOccupancy,scaleFree,scaleIncoming,clockTime,upgradeRobotSpeed,rdState,rdTier,startRobotResearch,buildResearchLab,progressRobotResearch,upgradeRobotTier,agvTileOccupied,renderTasks,simulate,storageSummary,stored,avail,finishLeg,conveyorPath,deliveryDockBusy,advanceConveyors,nearestScale,rebalanceDockStaff,dockStaff,setRobotTarget,chooseAgentForLeg,assignTasks,pickingStatus,refreshTrucks,dockOccupancy,dockFree,beltPath,stageBelt,requestPickingOffer,buildPickingOffer,offerLines,advanceStageConveyors,repackDelivery,acceptTruck,unload,weigh,weighOne,splitBox,autoAssign,assignBox,putawayEligible:(id,k,l,c)=>{const b=state.boxes.find(x=>x.id===id);return !!(b&&b.status==='sorted'&&putawayLegal(b,k,l,c));},upgradeRack,buyRobot,hire,generateOffers,takeOrder,pickAddressBox,runLiftTest,routeRepair,liftStatus,jobLegs,cacheOwner,firstFreeColumn,columnBoxes,dismiss,advanceSeconds:fastForward,metrics:()=>({jobs:state.jobs.length,high:liftStatus().highJobs.length,blocked:liftStatus().blocked.length}),step:(n=1)=>fastForward(n*SHIFT/8),finishDay:()=>fastForward(Math.max(.01,SHIFT-state.time+.01)),paint:(x,y,t)=>{state.tool=t;paint(x,y);},network:(k)=>!!accessPath(k,'agv',all('sort')[0]),activeBoxes:dl99ActiveBoxes,boxWorld:(id)=>dl99BoxWorld(dl99FindBox(+id)||dl99FindBox(Number(String(id).split(':')[1]))),selectJourneyBox:(id)=>{dl99Auto=false;dl99Target=String(id).startsWith('box:')?String(id):`box:${id}`;dl99Refresh(true);return dl99Target;},journeyState:()=>({target:dl99Target,following:dl99Following,auto:dl99Auto}),roofMode:()=>dl200RoofMode,setRoofMode:(m)=>{if(['auto','open','closed'].includes(m)){dl200RoofMode=m;dl200RoofSync();render();}},roofOpenFactor:dl200RoofOpenFactor,flowOverlay:()=>dl201FlowOn,toggleFlowOverlay:()=>{dl201FlowToggle();return dl201FlowOn;},stationFlow:()=>dl201StationInfo(),layoutAssess:dl203Assess,layoutSuggest:dl203Suggest,layoutPrice:(type)=>TILE[type]?.[1]||0,blueprintTypes:()=>Object.keys(DL204_TYPES),blueprintSuggest:dl204Suggest,blueprintAssess:dl204Assess,blueprintCommit:dl204Commit,blueprintDiagnostics:dl204Diagnostics,conveyorBypassAssess,conveyorBypassCommit};
function migrateColumns(s){
 // Preserve all old v5.3 inventory and assigned jobs. C01 is a temporary cache,
 // C02/C03/C04 provide 3/3/2 capacity per rack level.
 const grouped=new Map();
 for(const b of s.boxes){
  if(b.cacheRack===undefined)b.cacheRack=null;
  const loc=(b.target&&['assigned','moving','cached'].includes(b.status))?b.target:(b.location&&['stored','reserved','retrieving','lowered'].includes(b.status)?b.location:null);
  if(!loc)continue;
  const key=loc.rack+'|'+loc.level;
  if(!grouped.has(key))grouped.set(key,[]);
  grouped.get(key).push({b,loc});
  if(b.relocation372&&b.target){const t=b.target,tk=t.rack+'|'+t.level;if(!grouped.has(tk))grouped.set(tk,[]);grouped.get(tk).push({b,loc:t});}
 }
 for(const members of grouped.values()){
  const allocated={2:0,3:0,4:0};
  for(const {loc} of members){if(COL_CAP[loc.column]&&allocated[loc.column]<COL_CAP[loc.column])allocated[loc.column]++;else loc.column=null;}
  for(const {loc} of members){if(loc.column)continue;const c=[2,3,4].find(c=>allocated[c]<COL_CAP[c]);if(c){loc.column=c;allocated[c]++;}else loc.column=4;}
 }
 for(const j of s.jobs){
  if(j.kind==='liftTest')continue;
  const b=s.boxes.find(b=>b.id===j.boxId);
  if(!b)continue;
  if(j.step>0&&j.kind==='putaway'&&['assigned','moving','cached'].includes(b.status)){b.status='cached';b.cacheRack=b.target?.rack||null;}
  if(j.step>0&&j.kind==='retrieve'&&['retrieving','lowered'].includes(b.status))b.cacheRack=b.location?.rack||null;
 }
 return s;
}
function migrateTiming(s){
 // Import 48-second early days or v5.8's 480-second days by preserving the shift fraction.
 if(s.clockVersion!==2){
  const old=Number(s.shiftLength)||48;
  s.time=cap((Number(s.time)||0)/old*SHIFT,0,SHIFT-.001);
  s.shiftLength=SHIFT;s.clockVersion=2;
  s.payrollAccrued=0;s.payrollPaid=Number(s.payrollPaid)||0;
  let fallback=null;
  for(let y=0;y<s.h&&!fallback;y++)for(let x=0;x<s.w;x++)if(s.grid[y][x]==='sort'){fallback=[x,y];break;}
  for(const b of s.boxes){
   const atScale=['atScale','overweight','sorted','assigned','moving'].includes(b.status);
   if(atScale&&!b.scaleLocation&&fallback)b.scaleLocation=[...fallback];
   if(b.scaleBuffered===undefined)b.scaleBuffered=atScale&&!!b.scaleLocation;
   if(b.scaleTarget===undefined)b.scaleTarget=null;
  }
  for(const j of s.jobs){
   if(j.kind==='receive'&&j.agentId!==null){
    const b=s.boxes.find(b=>b.id===j.boxId);
    const assigned=s.agents.find(a=>a.id===j.agentId);
    if(b&&b.status==='toScale'&&!b.scaleTarget){
     const p=assigned?.to||fallback;
     if(p)b.scaleTarget=K(...p);
    }
   }
  }
 }
 s.speed=[.5,1,2,4].includes(s.speed)?s.speed:1;
 return s;
}
function migrateItemQuantities(s){
 if(s.itemVersion===2)return s;
 // Previously stored cartons could contain as many as 10 items. Keep the first
 // four at the original address; stage additional cartons for normal putaway.
 let repacked=0;
 const active=new Set(s.jobs.filter(j=>j.boxId!=null).map(j=>j.boxId));
 const scale=[];for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++)if(s.grid[y][x]==='sort')scale.push([x,y]);
 for(const b of [...s.boxes]){
  const max=Math.min(4,Math.floor((WEIGHT_CAP-.6)/PRODUCTS[b.sku].unit));
  if(b.isPickPackage||!Number.isInteger(b.qty)||b.qty<=max)continue;
  if(active.has(b.id)||!['stored','sorted','atScale','assigned'].includes(b.status))continue;
  let remaining=b.qty-max;b.qty=max;
  b.gross=Math.round((max*PRODUCTS[b.sku].unit+.6)*10)/10;
  if(b.scan){b.scan.qty=max;b.scan.gross=b.gross;}
  while(remaining>0){
   const q=Math.min(max,remaining);remaining-=q;repacked++;
   const gross=Math.round((q*PRODUCTS[b.sku].unit+.6)*10)/10;
   s.boxes.push({id:s.nextId++,sku:b.sku,qty:q,gross,deliveryId:b.deliveryId||null,
    inboundDock:b.inboundDock||null,status:'sorted',location:null,target:null,orderId:null,
    scaleLocation:scale[0]||null,scaleBuffered:false,
    scan:{unitKg:PRODUCTS[b.sku].unit,qty:q,gross,time:s.day},legacyRepack:true});
  }
 }
 s.itemVersion=2;
 // Regenerate unaccepted manifests under the new 4-unit-per-carton rule.
 s.trucks=[];s.truckScheduleDay=null;
 if(repacked)s.events.unshift({day:s.day,title:'Legacy stock repacked',msg:`${repacked} additional cartons staged for sorting and putaway, preserving all imported item quantities. Assign these cartons to free rack addresses.`});
 return s;
}
state=load()||importCompany(fresh());refreshTrucks();state.putawayMode=state.putawayMode||'balanced';state.assignmentCounter=state.assignmentCounter||0;state.running=false;bind();sizeCanvas();render();new ResizeObserver(sizeCanvas).observe($('scene'));requestAnimationFrame(frame);
})();


