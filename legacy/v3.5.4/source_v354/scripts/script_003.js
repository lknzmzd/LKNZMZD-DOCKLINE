
/* Dockline v6.29 — real traversable mezzanine architecture.
   Does not change ground-floor cargo coordinates or manufacture inventory.
   Floor machines affect workforce support/training, not unimplemented vertical cargo transfers. */
(()=>{'use strict';
 const Q=()=>window.DocklineQA;
 const TYPES={stairs:{name:'Staircase',symbol:'↟',cost:8200,solid:false},elevator:{name:'Freight/personnel elevator',symbol:'⇅',cost:24500,solid:false},partition:{name:'Interior wall',symbol:'▥',cost:260,solid:true},door:{name:'Door',symbol:'▯',cost:420,solid:false},desk:{name:'Office desk',symbol:'▤',cost:920,solid:true},sofa:{name:'Lounge sofa',symbol:'▰',cost:780,solid:true},plant:{name:'Plant',symbol:'✿',cost:190,solid:true},training:{name:'Training simulator',symbol:'🎓',cost:6500,solid:true},control:{name:'Warehouse control console',symbol:'⌘',cost:9400,solid:true},maintenance:{name:'Maintenance workstation',symbol:'⚒',cost:7300,solid:true},freightLift:{name:'Industrial freight elevator',symbol:'⬍',cost:38000,solid:false},verticalConveyor:{name:'Vertical cargo conveyor',symbol:'⇵',cost:26500,solid:false},cargoRack:{name:'Upper cargo rack (16 cartons)',symbol:'▥',cost:6200,solid:true},upperPick:{name:'Upper picking station',symbol:'◇',cost:9000,solid:false},upperPack:{name:'Upper packing station',symbol:'▣',cost:11000,solid:false},cargoBelt:{name:'Powered cargo conveyor',symbol:'═',cost:1800,solid:false},cargoCharge:{name:'Upper AGV charging dock',symbol:'ϟ',cost:4200,solid:false}};
 const ROOMS={office:{name:'Office',cost:3800},breakRoom:{name:'Break room',cost:3200},trainingCenter:{name:'Training room',cost:4200},workshop:{name:'Maintenance workshop',cost:5000}};
 const BLUEPRINTS={office:{name:'Executive office wing',kind:'office',w:6,h:5,fixtures:[['desk',1,1],['plant',4,1]]},lounge:{name:'Staff lounge',kind:'breakRoom',w:7,h:5,fixtures:[['sofa',1,1],['plant',5,1]]},workshop:{name:'Maintenance studio',kind:'workshop',w:8,h:6,fixtures:[['maintenance',1,1],['desk',6,1]]},academy:{name:'Training academy',kind:'trainingCenter',w:7,h:6,fixtures:[['training',1,1],['desk',5,1]]}};
 const SLAB_COST=340,DEMOLISH_REFUND=.20,MAX_CELLS=460;
 let viewing=1,tool='inspect',ghost=null,selected=null,roomW=6,roomH=5,blueprint=false,moving=null;
 const key=(x,y)=>x+','+y,parse=k=>k.split(',').map(Number),clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),esc=x=>String(x).replace(/[&<>"']/g,t=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[t])),money=n=>'€'+Math.round(n).toLocaleString('en-US');
 function state(){return Q()?.state?.();}
 function architecture(s=state()){
  if(!s)return null;
  if(!s.architecture||typeof s.architecture!=='object'||Array.isArray(s.architecture))s.architecture={version:1,levels:{},nextId:1,visits:[],history:[]};
  const a=s.architecture;
  if(!a.levels||typeof a.levels!=='object')a.levels={};
  if(!Array.isArray(a.visits))a.visits=[];
  if(!Array.isArray(a.history))a.history=[];
  a.nextId=Math.max(1,Math.trunc(Number(a.nextId)||1));
  for(const z of [2,3])if(a.levels[z])sanitizeLevel(s,a.levels[z],z);
  return a;
 }
 function allowedFloors(){return Q()?.facilityState?.()?.floors||1;}
 function floor(z=viewing){const a=architecture();if(!a||z<2||z>allowedFloors())return null;return a.levels[z]||null;}
 function sanitizeLevel(s,l,z){
  if(!Array.isArray(l.cells))l.cells=[];
  l.cells=[...new Set(l.cells.filter(k=>typeof k==='string'&&/^\d+,\d+$/.test(k)).filter(k=>{const [x,y]=parse(k);return x>=1&&y>=1&&x<s.w-1&&y<s.h-1;}))].slice(0,MAX_CELLS);
  if(!Array.isArray(l.objects))l.objects=[];if(!Array.isArray(l.rooms))l.rooms=[];
  const cells=new Set(l.cells);
  l.objects=l.objects.filter(o=>o&&TYPES[o.type]&&cells.has(key(o.x,o.y))&&Number.isInteger(o.id)).slice(0,250);
  l.rooms=l.rooms.filter(r=>r&&ROOMS[r.kind]&&r.w>=4&&r.w<=12&&r.h>=4&&r.h<=12&&Number.isInteger(r.x)&&Number.isInteger(r.y)&&Array.from({length:r.w*r.h},(_,i)=>cells.has(key(r.x+i%r.w,r.y+Math.floor(i/r.w)))).every(Boolean)).slice(0,24);
  architectureRawNext(s,l);
 }
 function architectureRawNext(s,l){const a=s.architecture;a.nextId=Math.max(a.nextId,1,...l.objects.map(o=>o.id+1),...l.rooms.map(r=>r.id+1));}
 function initializeLevel(z){
  const s=state(),a=architecture(s);if(z>allowedFloors()||z<2)return null;if(a.levels[z])return a.levels[z];
  const w=Math.min(11,s.w-3),h=Math.min(8,s.h-3),x=2,y=2;
  const cells=[];for(let dy=0;dy<h;dy++)for(let dx=0;dx<w;dx++)cells.push(key(x+dx,y+dy));
  a.levels[z]={cells,rooms:[],objects:[],workers:[],builtDay:s.day};
  return a.levels[z];
 }
 function resetView(){viewing=1;tool='inspect';ghost=null;selected=null;moving=null;blueprint=false;}
 function selectFloor(z){z=Number(z);if(z>allowedFloors()||z<1||z>3)return false;if(z>1)initializeLevel(z);viewing=z;tool='inspect';const s=state();if(s)s.tool='inspect';selected=null;ghost=null;moving=null;Q()?.renderInteriorEditor?.();if(z>1){const l=floor(z),xs=l.cells.map(k=>parse(k)[0]),ys=l.cells.map(k=>parse(k)[1]);Q()?.focusAt?.((Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2,1.15);}else Q()?.fitMap?.();return true;}
 function setGhost(p){ghost=p;}
 function eligibleTile(x,y,z){const s=state();return Number.isInteger(x)&&Number.isInteger(y)&&z<=allowedFloors()&&x>=1&&y>=1&&x<s.w-1&&y<s.h-1;}
 function cell(z,x,y){if(z===1)return state()?.grid?.[y]?.[x];return floor(z)?.cells.includes(key(x,y))?'floor':null;}
 function roomAt(z,x,y){if(z===1)return null;return floor(z)?.rooms.find(r=>x>=r.x&&y>=r.y&&x<r.x+r.w&&y<r.y+r.h)||null;}
 function objectAt(z,x,y){return floor(z)?.objects.find(o=>o.x===x&&o.y===y)||null;}
 function doorway(r){switch(r.side||'south'){case 'north':return [r.x+Math.floor(r.w/2),r.y];case 'east':return [r.x+r.w-1,r.y+Math.floor(r.h/2)];case 'west':return [r.x,r.y+Math.floor(r.h/2)];default:return [r.x+Math.floor(r.w/2),r.y+r.h-1];}}
 function passable(x,y,z){if(!eligibleTile(x,y,z))return false;if(z===1){const t=cell(1,x,y);return !!t&&t!=='rack'&&!Q()?.interiorSolid(x,y);}
  if(!cell(z,x,y))return false;
  const ob=objectAt(z,x,y);if(ob&&TYPES[ob.type]?.solid)return false;
  const r=roomAt(z,x,y);if(!r)return true;
  return (x!==r.x&&x!==r.x+r.w-1&&y!==r.y&&y!==r.y+r.h-1)||key(x,y)===key(...doorway(r));
 }
 function verticalEdges(x,y,z){
  const result=[];
  for(const d of [-1,1]){const target=z+d;if(target<1||target>allowedFloors())continue;
   const upper=Math.max(z,target),a=floor(upper),o=a?.objects.find(o=>o.x===x&&o.y===y&&['stairs','elevator','freightLift','verticalConveyor'].includes(o.type));
   if(o&&passable(x,y,target))result.push([x,y,target]);
  }return result;
 }
 function neighbors([x,y,z]){const result=[];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])if(passable(x+dx,y+dy,z))result.push([x+dx,y+dy,z]);return result.concat(verticalEdges(x,y,z));}
 function route(from,to){const start=from.join(','),target=to.join(',');if(!passable(...from)||!passable(...to))return null;const queue=[from],prev=new Map([[start,null]]);
  for(let i=0;i<queue.length;i++){const p=queue[i],k=p.join(',');if(k===target){const result=[];for(let t=k;t!=null;t=prev.get(t))result.push(t.split(',').map(Number));return result.reverse();}
   for(const n of neighbors(p)){const nk=n.join(',');if(prev.has(nk))continue;prev.set(nk,k);queue.push(n);}
  }return null;
 }
 function footprintCells(r){let list=[];for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++)list.push([x,y]);return list;}
 function roots(){const s=state();return (s.agents||[]).filter(a=>['worker','picker','packer'].includes(a.kind)).map(a=>[Math.round(a.x),Math.round(a.y),1]).filter(p=>passable(...p));}
 function connected(z){const l=floor(z);if(!l)return false;
  // Maintain a single contiguous floor shell, and never strand existing rooms,
  // stairs, elevators, employees, or workstations behind a sealed wall.
  const slabs=l.cells.map(parse),start=slabs.find(([x,y])=>passable(x,y,z));if(!start)return false;
  const reached=new Set([key(...start)]),queue=[start];for(let i=0;i<queue.length;i++){for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=queue[i][0]+dx,y=queue[i][1]+dy,k=key(x,y);if(reached.has(k)||!passable(x,y,z))continue;reached.add(k);queue.push([x,y]);}}
  for(const o of l.objects){if(!TYPES[o.type].solid){if(!reached.has(key(o.x,o.y)))return false;}else if(![[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>reached.has(key(o.x+dx,o.y+dy))))return false;}
  for(const r of l.rooms){const goal=[r.x+Math.floor(r.w/2),r.y+Math.floor(r.h/2)];if(!reached.has(key(...goal)))return false;}
  // Some walls may border unwalkable slab tiles; those are okay only if not hosting equipment.
  for(const v of architecture().visits)if(v.level===z&&!route(v.pos,v.destination))return false;
  return true;
 }
 function verify(){for(let z=2;z<=allowedFloors();z++){const l=floor(z);if(!l)continue;if(!connected(z))return false;}
  // An installed staircase must reach a real reachable ground-level corridor.
  for(const z of [2,3])for(const o of floor(z)?.objects||[]){if(['stairs','elevator','freightLift','verticalConveyor'].includes(o.type)){
    const below=[o.x,o.y,z-1];if(!passable(...below))return false;
    if(z===2&&!roots().some(p=>route(p,below)))return false;
   }}
  if(window.DocklineVertical?.validateLayout?.()===false)return false;
  return true;
 }
 function transaction(mutate,cost,label,category='warehouse.architecture'){
  const s=state(),a=architecture();if(window.DocklineFinance?.canInvest?.()===false)return {ok:false,error:'Construction blocked during receivership'};
  if(s.cash+1e-8<cost)return {ok:false,error:'Insufficient cash: '+money(cost)};
  const before=JSON.stringify(a),oldCash=s.cash;
  try{mutate();if(!verify())throw Error('Construction would isolate rooms, floor equipment, stair access, or employees.');}
  catch(err){s.architecture=JSON.parse(before);return {ok:false,error:err.message};}
  s.cash-=cost;s.expenses+=cost;
  window.DocklineFinance?.tagCapex?.(cost,Q()?.currentSiteId?.(),'warehouse.architecture',label);
  a.history.unshift({day:s.day,level:viewing,label,cost});a.history=a.history.slice(0,30);
  Q()?.persist?.();Q()?.renderInteriorEditor?.();return {ok:true,cost};
 }
 function slabBuild(x,y){const l=initializeLevel(viewing);if(!eligibleTile(x,y,viewing)||l.cells.includes(key(x,y)))return {ok:false,error:'Select an unbuilt tile inside the purchased warehouse footprint'};
  if(![[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>l.cells.includes(key(x+dx,y+dy))))return {ok:false,error:'New floor slabs must touch the existing building footprint'};
  if(l.cells.length>=MAX_CELLS)return {ok:false,error:'Upper floor has reached its structural tile limit'};
  return transaction(()=>l.cells.push(key(x,y)),SLAB_COST,'Structural slab added on level '+viewing);
 }
 function slabRemove(x,y){const l=floor(viewing),k=key(x,y);if(!l||!l.cells.includes(k))return {ok:false,error:'Select an existing slab'};
  if(l.objects.some(o=>o.x===x&&o.y===y)||roomAt(viewing,x,y)||architecture().visits.some(v=>v.pos.join(',')===[x,y,viewing].join(',')))return {ok:false,error:'Cannot demolish occupied rooms, machines, connectors or employee tiles'};
  return transaction(()=>{l.cells=l.cells.filter(t=>t!==k);},0,'Removed unused upper-floor slab');
 }
 function placeObject(type,x,y){const l=floor(viewing),t=TYPES[type],existing=objectAt(viewing,x,y);if(!l||!t||!cell(viewing,x,y)||existing&&type!=='door')return {ok:false,error:'Select empty constructed upper-floor space'};
  if(type==='door'){if(existing?.type!=='partition')return {ok:false,error:'Select a partition wall to convert it to a door'};return transaction(()=>{existing.type='door';},t.cost,'Converted upper-floor partition to door');}
  const r=roomAt(viewing,x,y),edge=r&&(x===r.x||x===r.x+r.w-1||y===r.y||y===r.y+r.h-1);
  
  if(type==='stairs'||type==='elevator'||type==='freightLift'||type==='verticalConveyor'){
   if(r||!passable(x,y,viewing)||!passable(x,y,viewing-1))return {ok:false,error:'A vertical connector needs clear floor on both adjacent levels'};
   if(viewing===2&&!roots().some(p=>route(p,[x,y,1])))return {ok:false,error:'Ground floor staircase is not accessible by warehouse staff'};
  }else if(edge||key(x,y)===key(...(r?doorway(r):[-1,-1])))return {ok:false,error:'Room edges and entrances must remain open'};
  if(type==='partition'&&r)return {ok:false,error:'Place partitions outside furnished rooms'};
  return transaction(()=>{const id=architecture().nextId++;l.objects.push({id,type,x,y,rotation:0});},t.cost,t.name+' installed at level '+viewing);
 }
 function placeRoom(kind,x,y,w=roomW,h=roomH){const l=floor(viewing),cfg=ROOMS[kind];if(!cfg||!l)return {ok:false,error:'Select a valid upper floor and room'};
  if(l.rooms.length>=24)return {ok:false,error:'Maximum 24 rooms per upper level'};
  if(!Number.isInteger(w)||!Number.isInteger(h)||w<4||h<4||w>12||h>12)return {ok:false,error:'Room dimensions must be 4–12 tiles'};
  const r={id:architecture().nextId,kind,x,y,w,h,side:'south'},area=footprintCells(r);
  if(!area.every(([a,b])=>cell(viewing,a,b)&&!objectAt(viewing,a,b)&&!roomAt(viewing,a,b)))return {ok:false,error:'Room needs a continuous, clear structural footprint'};
  const cost=cfg.cost+Math.round(w*h*85);
  return transaction(()=>{l.rooms.push(r);architecture().nextId++;},cost,cfg.name+' '+w+'×'+h+' on floor '+viewing);
 }
 function blueprintBuild(name,x,y){const preset=BLUEPRINTS[name],l=floor(viewing);if(!preset||!l)return {ok:false,error:'Choose a valid upper-floor blueprint'};
  const {kind,w,h,fixtures}=preset,r={id:architecture().nextId,kind,x,y,w,h,side:'south'},cells=footprintCells(r);
  if(l.rooms.length>=24)return {ok:false,error:'Maximum number of rooms reached'};
  if(!cells.every(([a,b])=>cell(viewing,a,b)&&!roomAt(viewing,a,b)&&!objectAt(viewing,a,b)))return {ok:false,error:'Blueprint footprint overlaps unavailable slab, walls or existing machinery'};
  const price=ROOMS[kind].cost+w*h*85+fixtures.reduce((n,[type])=>n+TYPES[type].cost,0);
  return transaction(()=>{const a=architecture(),roomId=a.nextId++;l.rooms.push({...r,id:roomId});for(const [type,dx,dy] of fixtures){const id=a.nextId++;l.objects.push({id,type,x:x+dx,y:y+dy,rotation:0});}},price,BLUEPRINTS[name].name+' blueprint completed');
 }
 function changeEntrance(id){const r=floor(viewing)?.rooms.find(r=>r.id===id);if(!r)return {ok:false,error:'Select a room'};
  const sides=['south','west','north','east'],old=r.side;
  for(let n=1;n<4;n++){r.side=sides[(sides.indexOf(old)+n)%4];if(verify()){Q()?.persist?.();renderPanel();return {ok:true};}}
  r.side=old;return {ok:false,error:'No other entrance keeps the room accessible'};
 }
 function move(id,x,y){const l=floor(viewing),o=l?.objects.find(o=>o.id===id),r=l?.rooms.find(r=>r.id===id);if(!o&&!r)return {ok:false,error:'Select a movable object'};
  if(o){if(window.DocklineVertical?.objectBusy?.(o.id))return {ok:false,error:'Cannot move logistics equipment with inventory or assigned cargo'};if(!cell(viewing,x,y)||objectAt(viewing,x,y)||roomAt(viewing,x,y))return {ok:false,error:'Destination occupied or outside the floor'};
   if(['stairs','elevator','freightLift','verticalConveyor'].includes(o.type)&&!passable(x,y,viewing-1))return {ok:false,error:'Vertical connections must align with clear ground/lower-floor tiles'};
   return transaction(()=>{o.x=x;o.y=y;},220,'Moved '+TYPES[o.type].name);
  }
  const dx=x-r.x,dy=y-r.y,to={...r,x,y},contained=l.objects.filter(o=>o.x>r.x&&o.x<r.x+r.w-1&&o.y>r.y&&o.y<r.y+r.h-1);
  if(!footprintCells(to).every(([a,b])=>cell(viewing,a,b)&&(!roomAt(viewing,a,b)||roomAt(viewing,a,b)?.id===id)&&(!objectAt(viewing,a,b)||contained.includes(objectAt(viewing,a,b)))))return {ok:false,error:'Room relocation requires clear floor area'};
  return transaction(()=>{r.x=x;r.y=y;for(const o of contained){o.x+=dx;o.y+=dy;}},680,'Moved furnished upper-floor room');
 }
 function erase(x,y){const l=floor(viewing),o=objectAt(viewing,x,y),r=roomAt(viewing,x,y);if(!o&&!r)return {ok:false,error:'Select existing furniture, machinery or a room'};if(r&&l.objects.some(v=>window.DocklineVertical?.objectBusy?.(v.id)&&v.x>=r.x&&v.x<r.x+r.w&&v.y>=r.y&&v.y<r.y+r.h))return {ok:false,error:'Room contains active logistics equipment'};
  if(o&&(['stairs','elevator','freightLift','verticalConveyor'].includes(o.type)&&architecture().visits.some(v=>v.level>=viewing)||window.DocklineVertical?.objectBusy?.(o.id)))return {ok:false,error:'Cannot remove this connector or rack while people or cargo need it'};
  return transaction(()=>{if(o)l.objects=l.objects.filter(v=>v.id!==o.id);else{
   l.rooms=l.rooms.filter(v=>v.id!==r.id);l.objects=l.objects.filter(v=>!(v.x>r.x&&v.x<r.x+r.w-1&&v.y>r.y&&v.y<r.y+r.h-1));
  }},0,'Removed upper floor object');
 }
 function configure(name){tool=name;moving=null;const s=state();if(s)s.tool='architecture:'+name;renderPanel();}
 function handlePaint(x,y){if(viewing===1)return false;let res;
  if(moving){res=move(moving,x,y);if(res.ok){moving=null;tool='inspect';state().tool='inspect';}}
  else if(tool==='slab')res=slabBuild(x,y);
  else if(tool==='clear')res=slabRemove(x,y);
  else if(tool==='erase')res=erase(x,y);
  else if(tool.startsWith('room:'))res=placeRoom(tool.slice(5),x,y);
  else if(tool.startsWith('blueprint:'))res=blueprintBuild(tool.slice(10),x,y);
  else if(TYPES[tool])res=placeObject(tool,x,y);
  else {select(x,y);return true;}
  if(!res.ok)window.alert?.(res.error);else selected=[x,y];renderPanel();return true;
 }
 function select(x,y){if(viewing===1)return false;selected=[x,y];tool='inspect';state().tool='inspect';moving=null;renderPanel();return true;}
 function buildFloor(){const s=state(),before=allowedFloors(),lot=Q()?.facilityLot?.(),limits=Q()?.facilityLimits?.();if(!lot?.constructed)return {ok:false,error:'Purchase a warehouse parcel first'};
  if(before>=limits.floors||before>=3)return {ok:false,error:'Larger plots unlock level 2 (2×2 plot) and level 3 (3×3 plot)'};
  const next=before+1,cost=24000*before;
  if(s.cash<cost)return {ok:false,error:'Need '+money(cost)+' to construct an upper floor'};
  Q()?.facilityBuild?.('floor');if(allowedFloors()!==next)return {ok:false,error:'Floor construction could not be completed'};
  initializeLevel(next);selectFloor(next);Q()?.persist?.();return {ok:true,cost};
 }
 function findMachine(z,type){const l=floor(z);return l?.objects.find(o=>o.type===type)||null;}
 function availability(){const s=state(),users=(s?.agents||[]).filter(a=>['worker','picker','packer'].includes(a.kind));return users.filter(a=>!a.work&&Q()?.shiftActive?.(a)&&Q()?.staffAvailable?.(a));}
 function sendWorker(id,z= viewing){const s=state(),a=s?.agents.find(a=>a.id===+id),l=floor(z);if(!a||!l||!availability().includes(a))return {ok:false,error:'Choose an idle, on-shift employee'};
  const t=l.objects.find(o=>['training','control','maintenance'].includes(o.type))||l.rooms.find(r=>r.kind==='office'||r.kind==='trainingCenter');if(!t)return {ok:false,error:'Build an upper-floor training, control or maintenance workstation first'};
  const goal=t.type?[t.x,t.y,z]:[t.x+Math.floor(t.w/2),t.y+Math.floor(t.h/2),z];
  // Machinery is solid: workers stand adjacent to it, never on top of the machine.
  const destinations=t.type?[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[goal[0]+dx,goal[1]+dy,z]).filter(p=>passable(...p)):[goal];
  let best=null;for(const d of destinations){const r=route([Math.round(a.x),Math.round(a.y),1],d);if(r&&(!best||r.length<best.length))best=r;}
  if(!best)return {ok:false,error:'No connected staircase/elevator route from this employee to upstairs'};
  const h=Q()?.employeeDefaults?.(a);if(!h)return {ok:false,error:'Employee unavailable'};
  h.life.transit=true;h.life.kind='upperVisit';h.life.route=[];
  const v={workerId:a.id,level:z,pos:[a.x,a.y,1],home:[Math.round(a.x),Math.round(a.y),1],route:best.slice(1),destination:best[best.length-1],machineId:t.id,mode:'going',remaining:0,completed:0};
  architecture().visits.push(v);Q()?.persist?.();renderPanel();return {ok:true,route:best};
 }
 function isVisiting(id){return architecture()?.visits.some(v=>v.workerId===id)||false;}
 function visitorPosition(id){return architecture()?.visits.find(v=>v.workerId===id)?.pos||null;}
 function tick(dt){const s=state(),a=architecture(s);if(!s||!s.running)return;
  window.DocklineVertical?.tick?.(dt);
  const machines=[2,3].flatMap(z=>floor(z)?.objects||[]).filter(o=>['training','control','maintenance','elevator','freightLift','verticalConveyor','cargoBelt','upperPick','upperPack','cargoCharge'].includes(o.type));
  a.powerAccrued=(a.powerAccrued||0)+dt*machines.reduce((n,o)=>n+(o.type==='freightLift'?13:o.type==='verticalConveyor'?11:o.type==='cargoBelt'?4:o.type==='upperPack'?7:o.type==='upperPick'?5:o.type==='cargoCharge'?3:o.type==='elevator'?5:o.type==='control'?9:6),0)/300;
  if(a.powerAccrued>=2){const amount=Math.floor(a.powerAccrued*100)/100;a.powerAccrued-=amount;s.cash-=amount;s.expenses+=amount;window.DocklineFinance?.tagExpense?.(amount,Q()?.currentSiteId?.(),'warehouse.architecture.power','Upper floor utility expenses');}
  for(const v of [...a.visits]){const worker=s.agents.find(w=>w.id===v.workerId),h=worker&&Q()?.employeeDefaults?.(worker);if(!h){a.visits=a.visits.filter(e=>e!==v);continue;}
   if(v.mode==='working'){v.remaining-=dt;if(v.remaining>0)continue;
     if(!v.completed){v.completed=1;h.morale=Math.min(100,(h.morale||50)+2);a.history.unshift({day:s.day,level:v.level,label:'Employee #'+v.workerId+' completed upstairs workstation session',cost:0});}
     const back=route(v.pos,v.home);if(!back){v.mode='waiting';continue;}v.route=back.slice(1);v.mode='returning';}
   if(v.mode==='waiting'){const back=route(v.pos,v.home);if(!back)continue;v.route=back.slice(1);v.mode='returning';}
   let speed=dt*(v.route?.length?1.2:0),limit=25;
   while(speed>.001&&v.route.length&&limit-->0){const p=v.route[0],old=v.pos,vertical=p[2]!==old[2],dist=vertical?2.6:1;if(speed>=dist){v.pos=[...p];v.route.shift();speed-=dist;}else{if(!vertical){v.pos=[old[0]+(p[0]-old[0])*speed,old[1]+(p[1]-old[1])*speed,old[2]];}speed=0;}}
   if(!v.route.length){if(v.mode==='going'){v.mode='working';v.remaining=80;}
     else if(v.mode==='returning'){h.life.transit=false;h.life.kind='work';h.life.route=[];a.visits=a.visits.filter(e=>e!==v);}
   }
  }
 }
 function activeControl(){return architecture()?.visits.some(v=>v.mode==='working'&&floor(v.level)?.objects.some(o=>o.id===v.machineId&&o.type==='control'))||false;}
 function supportFactor(){return activeControl()?1.06:1;}
 function maintenanceFactor(){for(let z=2;z<=allowedFloors();z++){const o=findMachine(z,'maintenance');if(o&&machineReachable(o,z))return .88;}return 1;}
 function trainingFactor(){for(let z=2;z<=allowedFloors();z++){const o=findMachine(z,'training');if(o&&machineReachable(o,z))return .85;}return 1;}
 function machineReachable(o,z){if(!o)return false;return roots().some(src=>[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>{const p=[o.x+dx,o.y+dy,z];return passable(...p)&&route(src,p);}));}
 function drawUpper({ctx,camera,state:s,proj}){if(viewing===1)return false;const l=floor(viewing);if(!l)return false;
  ctx.setTransform(camera.dpr,0,0,camera.dpr,0,0);ctx.clearRect(0,0,camera.W,camera.H);ctx.fillStyle='#0a202e';ctx.fillRect(0,0,camera.W,camera.H);
  const p=(x,y,z=0)=>proj(x,y,z),polygon=(vertices,fill,stroke)=>{ctx.beginPath();vertices.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}};
  const cellColor='#244653',edge='#4b7883';
  for(const k of l.cells){const [x,y]=parse(k),p1=p(x,y),p2=p(x+1,y),p3=p(x+1,y+1),p4=p(x,y+1);polygon([p1,p2,p3,p4],(x+y)%2?'#254453':'#284b57','#345868');}
  for(const r of l.rooms){const colors={office:'#766da8',breakRoom:'#5a9a89',trainingCenter:'#538db6',workshop:'#9b8058'};for(const [x,y] of footprintCells(r)){const a=p(x+.5,y+.5,2);ctx.fillStyle=colors[r.kind]+'90';ctx.beginPath();ctx.ellipse(a[0],a[1],Math.max(4,12*camera.scale),Math.max(3,6*camera.scale),0,0,2*Math.PI);ctx.fill();}
   for(const [x,y] of footprintCells(r)){if(x!==r.x&&x!==r.x+r.w-1&&y!==r.y&&y!==r.y+r.h-1)continue;if(key(x,y)===key(...doorway(r)))continue;const a=p(x,y,0),b=p(x+1,y,0),top=p(x+1,y,23),top2=p(x,y,23);polygon([a,b,top,top2],'#587989','#81b7c0');}
   const a=p(r.x+r.w/2,r.y+r.h/2,30);ctx.fillStyle='#f1fbef';ctx.font=`bold ${Math.max(8,10*camera.scale)}px system-ui`;ctx.fillText(ROOMS[r.kind].name,a[0]-28,a[1]);
  }
  for(const o of l.objects){const [x,y]=[o.x,o.y],a=p(x+.5,y+.5,17);ctx.save();ctx.shadowColor=o.type==='control'?'#b3f99a':'transparent';ctx.shadowBlur=8;
   ctx.fillStyle=TYPES[o.type].solid?'#688b9b':'#c6e9a0';ctx.beginPath();ctx.ellipse(a[0],a[1]+5,11*camera.scale,6*camera.scale,0,0,2*Math.PI);ctx.fill();ctx.font=`${Math.max(10,16*camera.scale)}px system-ui`;ctx.fillStyle='#ffffff';ctx.fillText(TYPES[o.type].symbol,a[0]-7,a[1]+3);ctx.restore();}
  for(const v of architecture().visits){if(v.pos[2]!==viewing)continue;const a=p(v.pos[0]+.5,v.pos[1]+.5,22);ctx.fillStyle='#d9ecf9';ctx.beginPath();ctx.arc(a[0],a[1]-8*camera.scale,4.5*camera.scale,0,2*Math.PI);ctx.fill();ctx.fillStyle='#91c4b3';ctx.fillRect(a[0]-3*camera.scale,a[1]-6*camera.scale,6*camera.scale,12*camera.scale);ctx.font=`bold ${Math.max(9,11*camera.scale)}px system-ui`;ctx.fillText('#'+v.workerId,a[0]+5,a[1]-14*camera.scale);}
  window.DocklineVertical?.drawUpper?.({ctx,camera,proj,level:viewing});
  if(ghost&&tool!=='inspect'){const [x,y]=ghost,r=tool.startsWith('room:')?{w:roomW,h:roomH}:tool.startsWith('blueprint:')?BLUEPRINTS[tool.slice(10)]:{w:1,h:1},valid=Array.from({length:r.w*r.h},(_,i)=>!!cell(viewing,x+i%r.w,y+Math.floor(i/r.w))).every(Boolean);for(let dy=0;dy<r.h;dy++)for(let dx=0;dx<r.w;dx++){const a=p(x+dx+.5,y+dy+.5,2);ctx.fillStyle=valid?'#b8fa8a66':'#ff5b5477';ctx.beginPath();ctx.ellipse(a[0],a[1],12*camera.scale,6*camera.scale,0,0,2*Math.PI);ctx.fill();}}
  const tag='LEVEL '+viewing+' · '+l.cells.length+' structural tiles · '+l.rooms.length+' rooms · '+l.objects.length+' machines/fixtures';ctx.fillStyle='#d7f3e7';ctx.font='bold 12px system-ui';ctx.fillText(tag,16,Math.max(22,camera.H-22));return true;
 }
 function drawMinimap({canvas,ctx,state:s}){if(viewing===1)return false;const l=floor(viewing);if(!l)return false;
  ctx.fillStyle='#0b1b28';ctx.fillRect(0,0,canvas.width,canvas.height);const sz=Math.min((canvas.width-14)/s.w,(canvas.height-14)/s.h),ox=(canvas.width-s.w*sz)/2,oy=(canvas.height-s.h*sz)/2;
  for(const k of l.cells){const [x,y]=parse(k);ctx.fillStyle=objectAt(viewing,x,y)?'#c4ed95':roomAt(viewing,x,y)?'#638f9e':'#3e6379';ctx.fillRect(ox+x*sz,oy+y*sz,Math.max(1,sz-.2),Math.max(1,sz-.2));}return true;
 }
 function renderPanel(){const node=document.getElementById('architectureEditor');if(!node)return;const l=floor(viewing),a=architecture(),limit=Q()?.facilityLimits?.(),floors=allowedFloors();
  const options=[1,2,3].filter(z=>z<=floors).map(z=>`<button class="small ${viewing===z?'selected':''}" data-arch-floor="${z}">${z===1?'G · Cargo floor':'L'+z+' · Upper floor'}</button>`).join('');
  const selectedObj=selected&&(objectAt(viewing,...selected)||roomAt(viewing,...selected));
  node.innerHTML=`<section class="architecture-panel"><h3>🏗️ Architecture · v6.32</h3><p class="hint">Ground and upper floors share one inventory ledger. Build freight elevators, racks, pickers and packers for vertical logistics.</p><div class="architecture-floor-tabs">${options}</div>
  ${floors<Math.min(3,limit?.floors||1)?`<button class="small arch-build-floor" id="archBuildFloor">+ Build level ${floors+1} · ${money(24000*floors)}</button>`:floors===1?'<p class="hint">A plot of at least 2×2 unlocks an upper floor; 3×3 unlocks three levels.</p>':''}
  <div id="verticalLogistics"></div><div id="industrialControl"></div>${viewing===1?`<p class="hint">Ground: existing receiving, rack and truck operations remain operational. Construct an upper floor and a cargo lift to start vertical storage.</p>`:`<div class="architecture-compact"><div><strong>${l?.cells.length||0}</strong><span>Slab tiles</span></div><div><strong>${l?.rooms.length||0}</strong><span>Rooms</span></div><div><strong>${l?.objects.length||0}</strong><span>Fixtures</span></div><div><strong>${a.visits.filter(v=>v.level===viewing).length}</strong><span>Staff visits</span></div></div>
  <div class="architecture-dim"><label>Width <select id="archWidth">${Array.from({length:9},(_,i)=>i+4).map(n=>`<option ${n===roomW?'selected':''}>${n}</option>`).join('')}</select></label><label>Depth <select id="archHeight">${Array.from({length:9},(_,i)=>i+4).map(n=>`<option ${n===roomH?'selected':''}>${n}</option>`).join('')}</select></label></div>
  <div class="architecture-tool-grid">${[['inspect','↖ Inspect'],['slab','▦ Add slab '+money(SLAB_COST)],['clear','◫ Remove slab'],...Object.entries(ROOMS).map(([k,v])=>['room:'+k,v.name+' '+money(v.cost+roomW*roomH*85)]),...Object.entries(BLUEPRINTS).map(([k,v])=>['blueprint:'+k,'📐 '+v.name]),...Object.entries(TYPES).map(([k,v])=>[k,v.symbol+' '+v.name+' '+money(v.cost)]),['erase','✕ Demolish']].map(([k,name])=>`<button type="button" class="small ${tool===k?'selected':''}" data-arch-tool="${k}">${name}</button>`).join('')}</div>
  <div class="architecture-selection"><strong>${selectedObj?(selectedObj.type?TYPES[selectedObj.type].name:ROOMS[selectedObj.kind].name)+' #'+selectedObj.id:'Tap a room or machine to select'}</strong><div class="quick"><button id="archMove" class="small" ${!selectedObj?'disabled':''}>↔ Relocate</button><button id="archRotate" class="small" ${!selectedObj||selectedObj.type?'disabled':''}>↻ Door side</button><button id="archDelete" class="small" ${!selectedObj?'disabled':''}>✕ Remove</button></div></div>
  <p class="hint">Workforce: ${a.visits.length} upper-floor visits. Cargo moves through commissioned industrial lifts and conveyors.</p>
  <div class="architecture-visit"><select id="archWorker"><option value="">Select available worker</option>${availability().map(w=>`<option value="${w.id}">#${w.id} · ${w.kind}</option>`).join('')}</select><button type="button" class="small" id="archVisit">Send upstairs</button></div>`}</section>`;
  node.querySelectorAll('[data-arch-floor]').forEach(b=>b.onclick=()=>selectFloor(+b.dataset.archFloor));
  node.querySelector('#archBuildFloor')?.addEventListener('click',()=>{const r=buildFloor();if(!r.ok)window.alert?.(r.error);renderPanel();});
  node.querySelectorAll('[data-arch-tool]').forEach(b=>b.onclick=()=>configure(b.dataset.archTool));
  node.querySelector('#archWidth')?.addEventListener('change',e=>{roomW=+e.target.value;renderPanel();});
  node.querySelector('#archHeight')?.addEventListener('change',e=>{roomH=+e.target.value;renderPanel();});
  node.querySelector('#archMove')?.addEventListener('click',()=>{if(selectedObj){moving=selectedObj.id;tool='move';state().tool='architecture:move';renderPanel();}});
  node.querySelector('#archRotate')?.addEventListener('click',()=>{if(selectedObj){const r=changeEntrance(selectedObj.id);if(!r.ok)window.alert?.(r.error);}});
  node.querySelector('#archDelete')?.addEventListener('click',()=>{if(selectedObj){const r=erase(...selected);if(!r.ok)window.alert?.(r.error);renderPanel();}});
  node.querySelector('#archVisit')?.addEventListener('click',()=>{const id=+node.querySelector('#archWorker').value,r=sendWorker(id,viewing);if(!r.ok)window.alert?.(r.error);renderPanel();});
  window.DocklineVertical?.renderPanel?.();
 }
 window.DocklineArchitecture={TYPES,BLUEPRINTS,blueprintBuild,architecture,floor,initializeLevel,allowedFloors,selectFloor,activeFloor:()=>viewing,resetView,renderPanel,setGhost,handlePaint,select,configure,buildFloor,slabBuild,slabRemove,placeObject,placeRoom,move,erase,changeEntrance,route,passable,neighbors,verify,connected,tick,isVisiting,visitorPosition,sendWorker,availability,trainingFactor,maintenanceFactor,supportFactor,drawUpper,drawMinimap,roomAt,objectAt};
 // game.js initializes before this script; populate architecture controls now.
 Q()?.renderInteriorEditor?.();
})();

