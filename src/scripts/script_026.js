
/* Dockline v6.42 — national railway operations and traffic control. Original manifest is the sole owner of cargo.
   Track construction, routing and traction assets are stored with the regional world save. */
(()=>{'use strict';
const Q=()=>window.DocklineQA,W=()=>window.DocklineWorld,G=()=>window.DocklineGlobal,F=()=>window.DocklineFinance,M=()=>window.DocklineMaritime;
const PORT={id:'port',name:'Coastal Cargo Gateway',x:109,y:8};
const PRICE={terminal:12500,locomotive:52000,wagon:8500,signal:2400,junction:3800,depot:28000,loop:17500,crossing:6200,trackRepair:2200,engineRepair:4200,double:720,platform:11800,serviceVehicle:16400,coupling:450};
const TRACK_COST=540,MAX_X=120,MAX_Y=80;
const cell=(x,y)=>`${x},${y}`,parse=k=>k.split(',').map(Number),fmt=n=>'€'+Math.round(+n||0).toLocaleString('en-US');
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const active=j=>!['cancelled','failed','delivered'].includes(j.status);
const log=(message)=>{const s=state();if(!s)return;s.events.unshift({day:Math.floor((W()?.read()?.hours||0)/24)+1,message});s.events=s.events.slice(0,30);};
function state(){const w=W()?.read();if(!w)return null;if(!w.nationalRail||typeof w.nationalRail!=='object')w.nationalRail={version:1,tracks:[],terminals:[],signals:[],junctions:[],locomotives:[],wagons:0,wagonAssets:[],nextWagon:1,nextLoco:1,spent:0,transits:0,queueEvents:0,events:[],mapTool:'inspect'};
 const s=w.nationalRail;for(const key of ['tracks','terminals','signals','junctions','locomotives','events'])if(!Array.isArray(s[key]))s[key]=[];
 for(const key of ['wagons','spent','transits','queueEvents'])s[key]=Number.isFinite(+s[key])?+s[key]:0;
 s.version=3;s.doubleTracks=Array.isArray(s.doubleTracks)?s.doubleTracks:[];s.platforms=Array.isArray(s.platforms)?s.platforms:[];s.signalFacing=s.signalFacing&&typeof s.signalFacing==='object'?s.signalFacing:{};s.switches=s.switches&&typeof s.switches==='object'?s.switches:{};s.maintenanceVehicles=Array.isArray(s.maintenanceVehicles)?s.maintenanceVehicles:[];s.couplingJobs=Array.isArray(s.couplingJobs)?s.couplingJobs:[];s.nextServiceId=+s.nextServiceId||1;s.doubleTrackSpent=+s.doubleTrackSpent||0;s.depots=Array.isArray(s.depots)?s.depots:[];s.loops=Array.isArray(s.loops)?s.loops:[];s.crossings=Array.isArray(s.crossings)?s.crossings:[];s.faults=Array.isArray(s.faults)?s.faults:[];s.trackWear=s.trackWear&&typeof s.trackWear==='object'?s.trackWear:{};s.timetable=['express','standard','economy'].includes(s.timetable)?s.timetable:'standard';s.safetyHolds=+s.safetyHolds||0;s.repairs=+s.repairs||0;s.operatingCosts=+s.operatingCosts||0;s.nextDeparture=Number.isFinite(+s.nextDeparture)?+s.nextDeparture:0;s.trainHours=+s.trainHours||0;
 s.wagonAssets=Array.isArray(s.wagonAssets)?s.wagonAssets:[];if(s.wagons>s.wagonAssets.length){for(let i=s.wagonAssets.length;i<s.wagons;i++)s.wagonAssets.push({id:i+1,label:`DL-W${String(i+1).padStart(3,'0')}`,capacity:10,condition:100});}s.wagons=s.wagonAssets.length;for(const l of s.locomotives){l.condition=Math.max(0,Math.min(100,+l.condition||0));l.runningHours=+l.runningHours||0;}for(const v of s.wagonAssets){v.condition=Math.max(0,Math.min(100,+v.condition||0));if(v.assignedLoco===undefined)v.assignedLoco=s.locomotives[0]?.id||null;}s.nextWagon=Math.max(+s.nextWagon||1,1,...s.wagonAssets.map(v=>(+v.id||0)+1));s.nextLoco=Math.max(+s.nextLoco||1,1,...s.locomotives.map(v=>(+v.id||0)+1));return s;}
function sites(){return (W()?.read()?.sites||[]).filter(x=>x.constructed&&['warehouse','packing','factory'].includes(x.type));}
function terminal(id){if(id==='port')return PORT;const site=sites().find(s=>s.id===+id);if(!site||!state().terminals.includes(site.id))return null;return {id:site.id,name:site.name,x:Math.min(119,site.x+site.w),y:Math.min(79,site.y+Math.floor(site.h/2))};}
function terminals(){return [PORT,...state().terminals.map(terminal).filter(Boolean)];}
function inside(x,y){return x>=0&&x<MAX_X&&y>=0&&y<MAX_Y;}
function obstacle(x,y){return (W()?.read()?.sites||[]).some(site=>x>=site.x&&x<site.x+site.w&&y>=site.y&&y<site.y+site.h)|| (W()?.customerDepots?.()||[]).some(d=>x>=d.x&&x<d.x+d.w&&y>=d.y&&y<d.y+d.h);}
function neighbors(k){const [x,y]=parse(k);return [[x+1,y],[x-1,y],[x,y+1],[x,y-1]].filter(([a,b])=>inside(a,b)).map(([a,b])=>cell(a,b));}
function route(start,end,onlyExisting=true){const a=cell(start.x,start.y),b=cell(end.x,end.y),built=new Set(state().tracks);
 if(onlyExisting&&(!built.has(a)||!built.has(b)))return null;
 const dist=new Map([[a,0]]),prev=new Map(),queue=[[0,a]];let hops=0;
 while(queue.length&&hops++<25000){queue.sort((x,y)=>y[0]-x[0]);const [cost,node]=queue.pop();if(cost!==dist.get(node))continue;if(node===b){const out=[b];let c=b;while(c!==a){c=prev.get(c);if(!c)return null;out.unshift(c);}return out;}
 for(const next of neighbors(node)){const [nx,ny]=parse(next);if(obstacle(nx,ny)&&next!==a&&next!==b)continue;if(onlyExisting&&!built.has(next))continue;
 // Auto-routers reuse track where possible, and prefer shorter new paths.
 const step=onlyExisting?1:built.has(next)?.12:1;
 const nd=cost+step;if(nd< (dist.get(next)??Infinity)){dist.set(next,nd);prev.set(next,node);queue.push([nd,next]);}}
 }
 return null;}
function pay(value,type,label){if(F()?.canInvest?.()===false)return false;const ok=G()?.charge?.(value,'capex',`National railway: ${label}`);if(ok){const s=state();s.spent+=value;}return !!ok;}
function buildTerminal(id){const site=sites().find(s=>s.id===+id),s=state();if(!site)return {ok:false,reason:'Choose an operating logistics site'};
 if(s.terminals.includes(site.id))return {ok:false,reason:'This site already has a railway terminal'};
 const t={x:site.x+site.w,y:site.y+Math.floor(site.h/2)};if(!inside(t.x,t.y)||obstacle(t.x,t.y))return {ok:false,reason:'No free terminal entrance immediately east of the facility'};
 if(!pay(PRICE.terminal,'capex',`Rail terminal at ${site.name}`))return {ok:false,reason:`Need ${fmt(PRICE.terminal)} company cash`};
 s.terminals.push(site.id);s.tracks=[...new Set([...s.tracks,cell(t.x,t.y),cell(PORT.x,PORT.y)])];log(`Commissioned rail terminal at ${site.name}`);Q()?.persist?.();return {ok:true};}
function buildLine(a,b){const start=terminal(a),end=terminal(b),s=state();if(!start||!end||start.id===end.id)return {ok:false,reason:'Select two different commissioned terminals'};
 const planned=route(start,end,false);if(!planned)return {ok:false,reason:'No legal railway corridor around existing buildings'};
 const existing=new Set(s.tracks),added=planned.filter(k=>!existing.has(k)),price=added.length*TRACK_COST;
 if(!added.length)return {ok:false,reason:'A railway corridor already connects these points'};
 if(!pay(price,'capex',`${added.length} track tiles ${start.name}–${end.name}`))return {ok:false,reason:`Need ${fmt(price)} for ${added.length} track tiles`};
 s.tracks.push(...added);log(`Built ${added.length} railway tiles: ${start.name} → ${end.name}`);Q()?.persist?.();return {ok:true,cost:price,tiles:added.length,path:planned};}
function routeBetween(siteId,kind){const t=terminal(siteId);if(!t)return null;return kind==='import'?route(PORT,t,true):route(t,PORT,true);}
function invest(kind){const s=state();if(kind==='locomotive'){
 if(s.locomotives.length>=12)return {ok:false,reason:'Locomotive depot is full (12 engines)'};
 if(!pay(PRICE.locomotive,'capex','Locomotive'))return {ok:false,reason:`Need ${fmt(PRICE.locomotive)}`};
 const id=s.nextLoco++;s.locomotives.push({id,label:`DL-R${String(id).padStart(3,'0')}`,condition:100,runningHours:0});log('Purchased locomotive '+id);Q()?.persist?.();return {ok:true,id};}
 if(kind==='wagon'){
 if(s.wagons>=72)return {ok:false,reason:'Maximum 72 wagons'};
 if(!pay(PRICE.wagon,'capex','Container wagon'))return {ok:false,reason:`Need ${fmt(PRICE.wagon)}`};const id=s.nextWagon++;s.wagonAssets.push({id,label:`DL-W${String(id).padStart(3,'0')}`,capacity:10,condition:100,assignedLoco:s.locomotives[0]?.id||null});s.wagons=s.wagonAssets.length;log('Purchased container wagon #'+id);Q()?.persist?.();return {ok:true,id};}
 return {ok:false,reason:'Unknown traction asset'};}
function investmentCell(type,x,y){const s=state(),k=cell(x,y);if(!s.tracks.includes(k))return {ok:false,reason:'Select an existing railway track tile'};
 if(type==='signal'){
 if(s.signals.includes(k))return {ok:false,reason:'Signal already installed'};
 if(!pay(PRICE.signal,'capex','Rail signal '+k))return {ok:false,reason:`Need ${fmt(PRICE.signal)}`};s.signals.push(k);s.signalFacing[k]='both';
 } else if(type==='junction'){
 if(s.junctions.includes(k))return {ok:false,reason:'Junction already controlled'};
 const degree=neighbors(k).filter(n=>s.tracks.includes(n)).length;
 if(degree<3)return {ok:false,reason:'Junction controls require three connected track directions'};
 if(!pay(PRICE.junction,'capex','Rail junction '+k))return {ok:false,reason:`Need ${fmt(PRICE.junction)}`};s.junctions.push(k);s.switches[k]={selected:0,lastChanged:0};
 }else return {ok:false,reason:'Choose signal or junction placement'};
 log(`Installed ${type} at ${k}`);Q()?.persist?.();return {ok:true};}
function removeTrack(x,y){const s=state(),k=cell(x,y);if(!s.tracks.includes(k))return {ok:false,reason:'No rail to remove'};
 if(terminals().some(t=>cell(t.x,t.y)===k))return {ok:false,reason:'Cannot remove a terminal connection'};
 if(inProgress().some(j=>j.inland?.network?.path?.includes(k))||window.DocklineRailFreight290?.protectTrack?.(k))return {ok:false,reason:'A train is assigned to this corridor'};
 s.tracks=s.tracks.filter(v=>v!==k);s.signals=s.signals.filter(v=>v!==k);s.junctions=s.junctions.filter(v=>v!==k);s.loops=s.loops.filter(v=>v!==k);s.doubleTracks=s.doubleTracks.filter(v=>v!==k);delete s.signalFacing[k];delete s.switches[k];s.crossings=s.crossings.filter(v=>v!==k);s.faults=s.faults.filter(v=>v.tile!==k);delete s.trackWear[k];log(`Removed track at ${k} (no refund)`);Q()?.persist?.();return {ok:true};}
function setTool(tool){if(!['inspect','signal','junction','remove','loop','crossing','double','facing'].includes(tool))return false;state().mapTool=tool;Q()?.persist?.();return true;}
function mapTap(x,y){const tool=state()?.mapTool;if(!tool||tool==='inspect')return false;const r=tool==='remove'?removeTrack(x,y):tool==='double'?buildDoubleTrack(x,y):tool==='facing'?window.DocklineNationalRail.cycleSignal(x,y):['loop','crossing'].includes(tool)?buildTrackAsset(tool,x,y):investmentCell(tool,x,y);if(!r.ok)window.alert?.(r.reason);return true;}
// v6.42 railway operations. No operation creates cargo; only the existing manifest owns inventory.
function assignedWagons(locoId){return state().wagonAssets.filter(v=>v.assignedLoco===locoId&&v.condition>=20);}
function r325locoBusy(id){return id!=null&&(inProgress().some(j=>j.inland?.network?.locomotiveId===id&&['moving','queue','loading','unloading'].includes(j.inland.network.stage))||window.DocklineRailFreight290?.domesticLocos?.().includes(id)===true);}
function assignment(locoId,wagonId){const s=state(),l=s.locomotives.find(x=>x.id===+locoId),v=s.wagonAssets.find(x=>x.id===+wagonId);if(!l||!v)return {ok:false,reason:'Choose a registered engine and wagon'};
 if(r325locoBusy(l.id))return {ok:false,reason:'Wait for the current train to complete its trip before changing its wagons'};
 if(!idleWagon(v.id)||r325locoBusy(v.assignedLoco))return {ok:false,reason:'Wagon is on an active service'};
 if(s.couplingJobs.some(j=>j.wagonId===v.id))return {ok:false,reason:'Wagon has a paid shunting job pending'};
 v.assignedLoco=l.id;log(`${v.label} assigned to ${l.label}`);Q()?.persist?.();return {ok:true};}
function setTimetable(mode){if(!['express','standard','economy'].includes(mode))return {ok:false,reason:'Unknown departure timetable'};state().timetable=mode;log(`National rail timetable changed to ${mode}`);Q()?.persist?.();return {ok:true};}
function repairCharge(value,text){if(!G()?.charge?.(value,'service',`Railway maintenance: ${text}`))return false;state().operatingCosts+=value;return true;}
function buildDepot(id){const s=state(),t=terminal(id);if(!t||t.id==='port')return {ok:false,reason:'Commission a warehouse railway terminal first'};if(s.depots.includes(t.id))return {ok:false,reason:'This terminal already has a locomotive depot'};
 if(!pay(PRICE.depot,'capex',`Rail maintenance depot at ${t.name}`))return {ok:false,reason:`Need ${fmt(PRICE.depot)}`};s.depots.push(t.id);log(`Maintenance depot built at ${t.name}`);Q()?.persist?.();return {ok:true};}
function repairEngine(id){const s=state(),l=s.locomotives.find(x=>x.id===+id);if(!l)return {ok:false,reason:'Locomotive not found'};if(!s.depots.length)return {ok:false,reason:'Build a locomotive maintenance depot first'};if(l.condition>=99)return {ok:false,reason:'Locomotive is already in serviceable condition'};
 const activeJobs=inProgress().filter(j=>j.inland?.network?.locomotiveId===l.id&&['moving','queue','loading','unloading'].includes(j.inland.network.stage)),domesticActive=window.DocklineRailFreight290?.domesticLocos?.().includes(l.id)===true,active=activeJobs.length>0||domesticActive;
 const cost=PRICE.engineRepair+(active?2400:0);if(!repairCharge(cost,`${l.label} ${active?'emergency rescue':'depot overhaul'}`))return {ok:false,reason:`Need ${fmt(cost)} company cash`};l.condition=100;l.runningHours=0;for(const j of activeJobs){j.inland.network.broken=false;j.inland.network.faultMessage='';}s.repairs++;log(`${l.label} repaired${active?' and freight service recovered':''}`);Q()?.persist?.();return {ok:true,cost};}
function repairWagon(id){const s=state(),v=s.wagonAssets.find(x=>x.id===+id);if(!v)return {ok:false,reason:'Container wagon not found'};
 if(!s.depots.length)return {ok:false,reason:'Build a locomotive maintenance depot first'};
 if(v.condition>=99)return {ok:false,reason:'Wagon already serviceable'};
 if(inProgress().some(j=>j.inland?.network?.wagonIds?.includes(v.id)&&['moving','queue','loading','unloading'].includes(j.inland.network.stage))||window.DocklineRailFreight290?.busyWagon?.(v.id))return {ok:false,reason:'The wagon is attached to an active cargo service'};
 const cost=1350;if(!repairCharge(cost,`Wagon ${v.label} overhaul`))return {ok:false,reason:`Need ${fmt(cost)}`};v.condition=100;s.repairs++;log(`${v.label} serviced at depot`);Q()?.persist?.();return {ok:true,cost};}
function buildTrackAsset(kind,x,y){const s=state(),k=cell(x,y),built=new Set(s.tracks);if(!built.has(k))return {ok:false,reason:'Build track at this map tile first'};
 if(kind==='loop'){if(s.loops.includes(k))return {ok:false,reason:'Passing loop already exists'};if(neighbors(k).filter(v=>built.has(v)).length<2)return {ok:false,reason:'Passing loops require at least two connected track directions'};
 if(!pay(PRICE.loop,'capex',`Passing loop ${k}`))return {ok:false,reason:`Need ${fmt(PRICE.loop)}`};s.loops.push(k);}
 else if(kind==='crossing'){if(s.crossings.includes(k))return {ok:false,reason:'Level crossing already protected'};if(!(x%12===0||y%9===0))return {ok:false,reason:'Rail crossings must intersect an existing regional road'};
 if(!pay(PRICE.crossing,'capex',`Protected railway crossing ${k}`))return {ok:false,reason:`Need ${fmt(PRICE.crossing)}`};s.crossings.push(k);}
 else return {ok:false,reason:'Unknown track construction'};
 log(`${kind==='loop'?'Passing loop':'Protected level crossing'} commissioned at ${k}`);Q()?.persist?.();return {ok:true};}
function induceTrackFault(x,y){const s=state(),k=cell(x,y);if(!s.tracks.includes(k))return {ok:false,reason:'No railway track at that location'};if(s.faults.some(f=>f.tile===k))return {ok:false,reason:'Track already closed for repairs'};s.faults.push({tile:k,reason:'Track defect',since:W()?.read()?.hours||0});log(`TRACK CLOSED: fault at ${k}`);Q()?.persist?.();return {ok:true};}
function repairTrack(tile){const s=state(),fault=s.faults.find(f=>f.tile===tile);if(fault?.source==='r295')return {ok:false,reason:'Protected maintenance work order requires assigned crew'};if(!fault)return {ok:false,reason:'No track fault at this location'};if(!s.depots.length)return {ok:false,reason:'A maintenance depot is required to dispatch track engineers'};
 if(!repairCharge(PRICE.trackRepair,`Track defect ${tile}`))return {ok:false,reason:`Need ${fmt(PRICE.trackRepair)}`};s.faults=s.faults.filter(f=>f!==fault);s.trackWear[tile]=0;s.repairs++;log(`Track ${tile} repaired and reopened`);Q()?.persist?.();return {ok:true};}
function signalBlocks(path){const s=state(),markers=new Set(s.signals),blocks=[],group=[];for(const tile of path){group.push(tile);if(group.length>=12||markers.has(tile)){blocks.push([...group]);group.length=0;}}if(group.length)blocks.push([...group]);return blocks;}
function potentialConflict(j,other){const a=j.inland.network,b=other.inland.network;if(!sharedCorridor(a.path,b.path))return false;
 const shared=a.path.filter(k=>b.path.includes(k));if(shared.length&&shared.every(k=>state().doubleTracks.includes(k))&&(a.lane??preferredLane(a.path))!==(b.lane??preferredLane(b.path)))return false;
 const s=state(),common=new Set(a.path.filter(k=>b.path.includes(k)));
 const sameDirection=a.path[0]===b.path[0]&&a.path.at(-1)===b.path.at(-1);
 const passing=s.loops.some(k=>common.has(k));
 const controlled=s.signals.some(k=>common.has(k));
 // Unsignalled and unlooped single-track route: reserve conservatively end-to-end.
 if(!passing&&!(sameDirection&&controlled))return true;
 // Signals divide a same-direction route into protected sections. Reserve the current
 // and next section while the train is moving; others may occupy later sections.
 function section(n){const idx=Math.min(n.path.length-1,Math.floor(n.position));let start=0,end=n.path.length-1;
 for(let i=0;i<n.path.length;i++){if(!s.signals.includes(n.path[i]))continue;if(i<idx)start=i+1;else if(i>=idx){end=i;break;}}
 return n.path.slice(start,Math.min(n.path.length,end+1));}
 const occupied=new Set(section(b));return section(a).some(k=>occupied.has(k));} 
function inspectBlocks(){const s=state(),jobs=inProgress().filter(j=>j.inland.network?.stage==='moving');return {sections:Math.max(0,Math.ceil(s.tracks.length/12)+s.signals.length),active:jobs.map(j=>({id:j.id,loco:j.inland.network.locomotiveId,tile:j.inland.network.path[Math.floor(j.inland.network.position)]})),closures:s.faults.map(v=>v.tile)};}
function inProgress(){return (G()?.state()?.shipments||[]).filter(j=>active(j)&&j.inland?.mode==='national'&&!j.inland.completed);}
function quote(qty,kind,siteId){const s=state(),path=routeBetween(siteId,kind);if(!path)return {ok:false,reason:'Commission a site terminal and build a continuous rail line to the coastal gateway'};
 if(!s.locomotives.length)return {ok:false,reason:'Purchase a locomotive for national rail'};
 if(!s.locomotives.some(l=>l.condition>=20&&assignedWagons(l.id).reduce((n,v)=>n+v.capacity,0)>=qty))return {ok:false,reason:`No serviceable locomotive has ${qty} units of assigned wagon capacity. Assign more wagons or repair traction.`};
 return {ok:true,mode:'national',cost:Math.round(450+path.length*11+qty*4),distance:path.length};}
function register(j){const x=j.inland,path=routeBetween(j.siteId,j.kind);if(!x||!path)return false;
 x.mode='national';x.network={version:1,path,position:0,elapsed:0,locomotiveId:null,queued:false,blocked:0,stage:'loading',distance:path.length,departureWait:0,broken:false,faultMessage:'',crossingDelay:0,wearOdometer:0};
 if(j.kind==='export'){x.phase='national_loading';x.remaining=35+Math.ceil(j.qty/10)*10;}
 else {x.phase='awaiting_sea_or_air';x.remaining=0;}
 Q()?.persist?.();return true;}
function startInbound(j){const x=j.inland;if(!x||x.mode!=='national')return false;
 j.status='inland_inbound';x.phase='national_loading';x.remaining=35+Math.ceil(j.qty/10)*10;x.completed=false;x.network.stage='loading';return true;}
function sharedCorridor(a,b){const other=new Set(b);return a.some(t=>other.has(t));}
function reserve(j){const n=j.inland.network,s=state();n.lane=preferredLane(n.path);const busy=inProgress().filter(o=>o.id!==j.id&&o.inland?.network?.stage==='moving');
 const order={express:0,standard:1,economy:2};
 const waiting=inProgress().filter(o=>o.id!==j.id&&o.inland?.network?.stage==='queue'&&(o.inland.network.departureWait||0)<=0&&sharedCorridor(o.inland.network.path,n.path));
 if(waiting.some(o=>(order[o.inland.network.timetable]??1)<(order[n.timetable]??1)))return false;
 if(s.faults.some(f=>n.path.includes(f.tile))||window.DocklineRailFreight290?.trackOccupied?.(n.path))return false;
 if(busy.some(other=>potentialConflict(j,other)))return false;
 const taken=new Set([...inProgress().filter(o=>o.id!==j.id&&['moving','queue','loading','unloading'].includes(o.inland?.network?.stage)).map(o=>o.inland.network.locomotiveId).filter(Boolean),...(window.DocklineRailFreight290?.domesticLocos?.()||[])]);
 const available=s.locomotives.find(l=>l.condition>=20&&!taken.has(l.id)&&assignedWagons(l.id).reduce((total,v)=>total+v.capacity,0)>=j.qty&&(n.locomotiveId===null||n.locomotiveId===l.id));
 if(!available)return false;n.locomotiveId=available.id;n.lane=preferredLane(n.path);n.wagonIds=assignedWagons(available.id).slice(0,Math.ceil(j.qty/10)).map(v=>v.id);return true;}
function containerLocation(j,phase){const items=M()?.ensure?.(j)||[];const n=j.inland.network;
 let place=phase==='moving'?`Train ${n.locomotiveId} · rail tile ${n.path[Math.min(n.path.length-1,Math.floor(n.position))]}`:phase==='queue'?'Rail terminal waiting for route authority':phase==='loading'?'Rail terminal crane loading':phase==='unloading'?'Rail terminal unloading':phase==='truck'?'Final-mile container transfer':j.kind==='export'?'Export bonded terminal':'Warehouse receiving approach';
 for(const c of items){if(c.location===place&&c.status===phase)continue;c.location=place;c.status=phase;c.history=Array.isArray(c.history)?c.history:[];c.history.push({day:Math.floor((W()?.read()?.hours||0)/24)+1,location:place,status:phase});c.history=c.history.slice(-16);}}
function advance(j,dt){const x=j.inland,n=x?.network;if(!x||!n)return false;
 const s=state();let remaining=Math.max(0,Math.min(3600,+dt||0)),loops=0;
 while(remaining>0&&loops++<10){
 if(n.stage==='loading'||n.stage==='unloading'||n.stage==='truck'){
  const step=Math.min(remaining,Math.max(0,x.remaining));x.remaining=Math.max(0,x.remaining-step);remaining-=step;
  if(x.remaining>0){containerLocation(j,n.stage);return false;}
  if(n.stage==='loading'){n.stage='queue';x.phase='national_queue';n.departureWait=s.timetable==='express'?12:s.timetable==='economy'?110:36;n.timetable=s.timetable;x.remaining=0;containerLocation(j,'queue');continue;}
  if(n.stage==='unloading'){n.stage='truck';x.phase='national_final_mile';x.remaining=42;containerLocation(j,'truck');continue;}
  n.stage='complete';x.phase='complete';x.completed=true;s.transits++;containerLocation(j,'complete');log(`National rail manifest #${j.id} delivered by locomotive ${n.locomotiveId}`);Q()?.persist?.();return true;
 }
 if(n.stage==='queue'){
  if(n.departureWait>0){const wait=Math.min(remaining,n.departureWait);remaining-=wait;n.departureWait-=wait;if(n.departureWait>0)return false;}
  if(window.DocklineRailVehicles298?.blockTrain?.(n.path.slice(Math.floor(n.position||0),Math.floor(n.position||0)+3))||!reserve(j)){if(!n.queued){s.queueEvents++;n.queued=true;}n.blocked=(n.blocked||0)+remaining;s.safetyHolds++;containerLocation(j,'queue');return false;}
  n.stage='moving';x.phase='national_transit';n.renderPosition=n.position;n.queued=false;log(`Rail authority granted for shipment #${j.id} · ${n.timetable||'standard'} service · ${n.wagonIds?.length||0} wagons`);continue;
 }
 if(n.stage==='moving'){
  const loco=s.locomotives.find(l=>l.id===n.locomotiveId);
  if(!loco||loco.condition<15){n.broken=true;n.faultMessage=`Locomotive ${n.locomotiveId} requires depot repair`;containerLocation(j,'queue');s.safetyHolds++;return false;}
  if(n.broken){s.safetyHolds++;return false;}
  const ahead=n.path.slice(Math.max(0,Math.floor(n.position)),Math.min(n.path.length,Math.ceil(n.position)+8));
  if(s.faults.some(f=>ahead.includes(f.tile))){n.faultMessage='Track closed ahead; await engineer repair';s.safetyHolds++;containerLocation(j,'queue');return false;}
  const vehicleHold=window.DocklineRailVehicles298?.blockTrain?.(n.path.slice(Math.max(0,Math.floor(n.position))));if(vehicleHold){n.faultMessage='Maintenance railcar in protected route';s.safetyHolds++;return false;}
  const dirHold=blockedDirectionalSignal(n);if(dirHold){n.faultMessage=`Signal ${dirHold} is set against this direction`;s.safetyHolds++;return false;}
  const moving=inProgress().filter(other=>other.id!==j.id&&other.inland?.network?.stage==='moving');
  if(moving.some(other=>potentialConflict(j,other))){n.faultMessage='Signal block occupied; awaiting movement authority';s.safetyHolds++;return false;}
  n.faultMessage='';
  if(n.crossingDelay>0){const crossingStep=Math.min(remaining,n.crossingDelay);remaining-=crossingStep;n.crossingDelay-=crossingStep;
   if(remaining<=0)return false;}
  const speed=(n.timetable==='express'?.18:n.timetable==='economy'?.115:.14)+(s.signals.length?.015:0);
  const before=n.position,travel=(n.path.length-1-n.position)/speed,step=Math.min(remaining,Math.max(0,travel));remaining-=step;n.position=Math.min(n.path.length-1,n.position+step*speed);n.renderPosition=n.position;
  const advanced=Math.max(0,n.position-before);loco.runningHours+=step/300;loco.condition=Math.max(0,loco.condition-advanced*.009);
  for(const v of s.wagonAssets.filter(v=>n.wagonIds?.includes(v.id)))v.condition=Math.max(15,v.condition-advanced*.003);
  const from=Math.floor(before),to=Math.floor(n.position);
  for(let i=from;i<=to&&i<n.path.length;i++){
   const k=n.path[i];s.trackWear[k]=Math.min(100,(+s.trackWear[k]||0)+.04);
   if(s.trackWear[k]>=99.98&&!s.faults.some(f=>f.tile===k)){s.faults.push({tile:k,reason:'Heavy track wear',since:W()?.read()?.hours||0});log(`Railway wear fault at ${k}`);}
   if(s.crossings.includes(k)&&n.lastCrossing!==k){n.lastCrossing=k;n.crossingDelay=6;}
  }
  if(n.crossingDelay>0){n.crossingDelay=Math.max(0,n.crossingDelay-step);}
  containerLocation(j,'moving');if(loco.condition<15){n.broken=true;n.faultMessage=`${loco.label} stopped due to mechanical wear`;log(`LOCOMOTIVE FAILURE ${loco.label} · shipment #${j.id}`);return false;}
  if(n.position<n.path.length-1-.0001)return false;
  n.stage='unloading';x.phase='national_unloading';x.remaining=30+Math.ceil(j.qty/10)*6;continue;
 }
 return false;
 }
 return x.completed;
}
// v6.42 infrastructure: individually stored upgrades; no cargo or revenue is created here.
function preferredLane(path){if(!path?.length)return 0;const a=parse(path[0]),b=parse(path[path.length-1]);return a[0]!==b[0]?(b[0]>a[0]?0:1):(b[1]>a[1]?0:1);}
function buildDoubleTrack(x,y){const s=state(),k=cell(x,y);if(!s.tracks.includes(k))return {ok:false,reason:'Double track must be installed on an existing corridor'};
 if(s.doubleTracks.includes(k))return {ok:false,reason:'This tile already has two tracks'};
 if(!pay(PRICE.double,'capex',`Parallel track at ${k}`))return {ok:false,reason:`Need ${fmt(PRICE.double)}`};s.doubleTracks.push(k);s.doubleTrackSpent+=PRICE.double;log(`Double-track segment installed at ${k}`);Q()?.persist?.();return {ok:true};}
function buildDoubleCorridor(from,to){const a=terminal(from),b=terminal(to),s=state();if(!a||!b||a.id===b.id)return {ok:false,reason:'Select two distinct railway terminals'};
 const path=route(a,b,true);if(!path)return {ok:false,reason:'Connect the terminals with existing tracks first'};
 const missing=path.filter(k=>!s.doubleTracks.includes(k));if(!missing.length)return {ok:false,reason:'This route already has two tracks'};
 const cost=missing.length*PRICE.double;if(!pay(cost,'capex',`${missing.length} parallel track tiles`))return {ok:false,reason:`Need ${fmt(cost)}`};
 s.doubleTracks.push(...missing);s.doubleTrackSpent+=cost;log(`Upgraded ${missing.length} tiles to two-direction railway traffic`);Q()?.persist?.();return {ok:true,cost,tiles:missing.length};}
function buildPlatform(siteId){const s=state(),t=terminal(siteId);if(!t||t.id==='port')return {ok:false,reason:'Choose a commissioned warehouse railway terminal'};if(s.platforms.includes(t.id))return {ok:false,reason:'Platform already built at this station'};
 if(!pay(PRICE.platform,'capex',`Station platform ${t.name}`))return {ok:false,reason:`Need ${fmt(PRICE.platform)}`};s.platforms.push(t.id);log(`Passenger-safe railway operating platform added at ${t.name}`);Q()?.persist?.();return {ok:true};}
const FACING=['both','east','south','west','north'];
function cycleSignal(x,y){const s=state(),k=cell(x,y);if(!s.signals.includes(k))return {ok:false,reason:'Select an installed railway signal'};
 const current=s.signalFacing[k]||'both';s.signalFacing[k]=FACING[(FACING.indexOf(current)+1)%FACING.length];log(`Signal ${k} now ${s.signalFacing[k].toUpperCase()} facing`);Q()?.persist?.();return {ok:true,facing:s.signalFacing[k]};}
function blockedDirectionalSignal(n){if(!n.path?.length)return null;const s=state(),i=Math.floor(n.position);for(let idx=i+1;idx<=Math.min(n.path.length-1,i+2);idx++){
 const k=n.path[idx],dir=s.signalFacing[k]||'both';if(!s.signals.includes(k)||dir==='both')continue;
 const a=parse(n.path[idx-1]),b=parse(k),travel=b[0]>a[0]?'east':b[0]<a[0]?'west':b[1]>a[1]?'south':'north';if(dir!==travel)return k;
 }return null;}
function toggleSwitch(k){if(window.DocklineRailMaintenance295?.isClosed?.(k))return {ok:false,reason:'Switch closed for track maintenance'};const s=state(),sw=s.switches[k];if(!sw||!s.junctions.includes(k))return {ok:false,reason:'Build a controlled rail junction first'};
 const activeAtJunction=inProgress().some(j=>j.inland?.network?.stage==='moving'&&j.inland.network.path.slice(Math.max(0,Math.floor(j.inland.network.position)-1),Math.ceil(j.inland.network.position)+2).includes(k));
 if(activeAtJunction||window.DocklineRailFreight290?.tileOccupied?.(k))return {ok:false,reason:'A train is currently crossing this switch'};sw.selected=(sw.selected+1)%2;sw.lastChanged=W()?.read()?.hours||0;sw.uiChangedAt=Date.now();log(`Switch at ${k} aligned to route ${sw.selected+1}`);Q()?.persist?.();return {ok:true};}
function idleWagon(wagonId){return !window.DocklineRailFreight290?.busyWagon?.(wagonId)&&!inProgress().some(j=>j.inland?.network?.wagonIds?.includes(+wagonId)&&['moving','queue','loading','unloading'].includes(j.inland.network.stage));}
function couple(locoId,wagonId,disconnect=false){const s=state(),l=s.locomotives.find(x=>x.id===+locoId),v=s.wagonAssets.find(x=>x.id===+wagonId);
 if(!l||!v)return {ok:false,reason:'Select a locomotive and wagon'};if(!s.depots.length)return {ok:false,reason:'A locomotive depot is required to couple wagons'};
 if(!idleWagon(v.id)||r325locoBusy(l.id)||r325locoBusy(v.assignedLoco))return {ok:false,reason:'Rolling stock must be idle for coupling'};
 const source=s.locomotives.find(x=>x.id===v.assignedLoco);
 if(l.condition<15||v.condition<20||(source&&source.condition<15))return {ok:false,reason:'Repair unavailable rolling stock before shunting'};
 if(s.couplingJobs.some(j=>j.wagonId===v.id))return {ok:false,reason:'This wagon is already being shunted'};
 if(disconnect&&v.assignedLoco!==l.id)return {ok:false,reason:'Wagon is not attached to the selected engine'};
 if(!disconnect&&v.assignedLoco===l.id)return {ok:false,reason:'Already attached to this locomotive'};
 if(!repairCharge(PRICE.coupling,`${disconnect?'Uncouple':'Couple'} wagon ${v.label}`))return {ok:false,reason:`Need ${fmt(PRICE.coupling)}`};
 s.couplingJobs.push({wagonId:v.id,locoId:l.id,fromLoco:v.assignedLoco??null,disconnect,remaining:40});log(`Shunting crew started ${disconnect?'decoupling':'coupling'} ${v.label}`);Q()?.persist?.();return {ok:true};}
function dispatchMaintenance(tile){const s=state(),fault=s.faults.find(f=>f.tile===tile);if(fault?.source==='r295')return {ok:false,reason:'Track already protected by siding work crew'};if(!fault)return {ok:false,reason:'Select a closed rail section'};
 if(!s.depots.length)return {ok:false,reason:'Construct a maintenance depot first'};if(s.maintenanceVehicles.some(v=>v.tile===tile&&v.phase!=='complete'))return {ok:false,reason:'A rail maintenance unit is already assigned'};
 if(s.maintenanceVehicles.length>=8)return {ok:false,reason:'Maximum eight maintenance vehicle assignments'};
 const cost=PRICE.serviceVehicle+PRICE.trackRepair;if(!repairCharge(cost,`Maintenance vehicle response ${tile}`))return {ok:false,reason:`Need ${fmt(cost)}`};
 const origin=terminal(s.depots[0]);const target=parse(tile),dist=origin?Math.abs(origin.x-target[0])+Math.abs(origin.y-target[1]):20;
 const v={id:s.nextServiceId++,tile,origin:origin?cell(origin.x,origin.y):'port',remaining:Math.max(30,dist*1.6)+60,travel:Math.max(30,dist*1.6),phase:'driving',cost};
 s.maintenanceVehicles.push(v);log(`Maintenance road-rail unit #${v.id} dispatched to ${tile}`);Q()?.persist?.();return {ok:true,id:v.id};}
function tick(dt){const s=state();if(!s)return;const delta=Math.max(0,Math.min(900,+dt||0));let mutated=false;
 for(const v of s.maintenanceVehicles){if(v.phase==='complete')continue;v.remaining=Math.max(0,v.remaining-delta);v.phase=v.remaining>60?'driving':'repairing';if(v.remaining===0){const f=s.faults.find(f=>f.tile===v.tile);if(f){s.faults=s.faults.filter(x=>x!==f);s.trackWear[v.tile]=0;s.repairs++;log(`Maintenance vehicle #${v.id} reopened track ${v.tile}`);}v.phase='complete';mutated=true;}}
 for(const j of [...s.couplingJobs]){j.remaining=Math.max(0,j.remaining-delta);if(j.remaining!==0)continue;
  const v=s.wagonAssets.find(v=>v.id===j.wagonId),l=s.locomotives.find(l=>l.id===j.locoId);
  const hasSource=Object.prototype.hasOwnProperty.call(j,'fromLoco'),sourceId=hasSource?j.fromLoco:null;
  const source=hasSource&&sourceId!=null?s.locomotives.find(l=>l.id===sourceId):s.locomotives.find(l=>l.id===v?.assignedLoco);
  // Old paid work is never allowed to recreate deleted stock or overwrite a newer owner.
  if(!v||!l||(hasSource&&sourceId!=null&&!source)||(hasSource&&(v.assignedLoco??null)!==(sourceId??null))||(j.disconnect&&v.assignedLoco!==j.locoId)){
   log(`Retired invalid pending shunt for wagon ${j.wagonId} (no stock or settlement changes)`);
   s.couplingJobs.splice(s.couplingJobs.indexOf(j),1);mutated=true;continue;
  }
  if(!j.disconnect&&v.assignedLoco===j.locoId){s.couplingJobs.splice(s.couplingJobs.indexOf(j),1);mutated=true;continue;}
  // A charged shunt waits for repair or release; it never charges a second time.
  if(v.condition<20||l.condition<15||(source&&source.condition<15)||!idleWagon(v.id)||r325locoBusy(j.locoId)||r325locoBusy(v.assignedLoco))continue;
  v.assignedLoco=j.disconnect?null:j.locoId;
  log(`Wagon ${v.label} ${j.disconnect?'uncoupled':'coupled to R'+j.locoId}`);
  s.couplingJobs.splice(s.couplingJobs.indexOf(j),1);mutated=true;
 }
 if(mutated){if(s.maintenanceVehicles.length>40)s.maintenanceVehicles=s.maintenanceVehicles.slice(-30);Q()?.persist?.();}}
function dispatchBoard(){const s=state(),jobs=inProgress().filter(j=>j.inland?.network),block=inspectBlocks();return {running:jobs.filter(j=>j.inland.network.stage==='moving').length,waiting:jobs.filter(j=>j.inland.network.stage==='queue').length,closed:s.faults.length,signalSections:block.sections,departures:jobs.map(j=>({id:j.id,kind:j.kind,loco:j.inland.network.locomotiveId||null,status:j.inland.network.stage,departurePolicy:j.inland.network.timetable||s.timetable,wait:Math.ceil(j.inland.network.departureWait||0),progress:Math.round(100*(j.inland.network.position||0)/Math.max(1,j.inland.network.path.length-1)),authority:j.inland.network.faultMessage||'clear'}))};}
function panel(){const s=state(),available=terminals(),railTrips=inProgress();const opts=available.map(t=>`<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('');
 const buildable=sites().filter(t=>!s.terminals.includes(t.id));
 return `<section class="world-card national-rail" id="nationalRailPanel"><div class="national-rail-head"><h3>🚆 National Railway Traffic Control · v6.42</h3><span>TRACK NETWORK LIVE</span></div><p>Build continuous tracks on the regional map. Engines and wagons are purchased separately; international national-rail manifests must have a valid path and available freight capacity.</p>
 <div class="national-stats"><div><strong>${s.tracks.length}</strong><small>Track tiles</small></div><div><strong>${s.locomotives.length}</strong><small>Locomotives</small></div><div><strong>${s.wagons}</strong><small>Wagons (10 units each)</small></div><div><strong>${railTrips.filter(j=>j.inland.network?.stage==='moving').length}</strong><small>Trains moving</small></div></div>
 <div class="world-bar"><span>Connected terminals</span><b>${s.terminals.length} + port</b></div><div class="world-bar"><span>Signal installations / junctions</span><b>${s.signals.length} / ${s.junctions.length}</b></div><div class="world-bar"><span>Rail queue events</span><b>${s.queueEvents}</b></div><div class="world-bar"><span>Capital invested in track & traction</span><b>${fmt(s.spent)}</b></div>
 <h4>1 · Commission a terminal</h4><select id="nationalSite">${buildable.map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select><button id="nationalTerminal" ${buildable.length?'':'disabled'}>Construct site terminal · ${fmt(PRICE.terminal)}</button><p class="statement-note">Coastal Cargo Gateway is the existing fixed port connection at the eastern edge of the regional map.</p>
 <h4>2 · Lay connected railway corridor</h4><label>From terminal</label><select id="nationalFrom">${opts}</select><label>To terminal</label><select id="nationalTo">${opts}</select><button id="nationalLine" ${available.length>1?'':'disabled'}>Auto-route & build track · ${fmt(TRACK_COST)}/tile</button><p class="statement-note" id="nationalEstimate">Select two terminals to estimate track costs.</p>
 <h4>3 · Railway rolling stock</h4><div class="national-actions"><button data-national-invest="locomotive">+ Locomotive · ${fmt(PRICE.locomotive)}</button><button data-national-invest="wagon">+ Container wagon · ${fmt(PRICE.wagon)}</button></div>
 <h4>4 · Railway signals, junctions & removal</h4><select id="nationalTool"><option value="inspect" ${s.mapTool==='inspect'?'selected':''}>Inspect / normal map</option><option value="signal" ${s.mapTool==='signal'?'selected':''}>Place rail signal · ${fmt(PRICE.signal)}</option><option value="junction" ${s.mapTool==='junction'?'selected':''}>Place junction control · ${fmt(PRICE.junction)}</option><option value="remove" ${s.mapTool==='remove'?'selected':''}>Remove unused rail tile (no refund)</option><option value="loop" ${s.mapTool==='loop'?'selected':''}>Build passing loop · ${fmt(PRICE.loop)}</option><option value="crossing" ${s.mapTool==='crossing'?'selected':''}>Protect railway crossing · ${fmt(PRICE.crossing)}</option><option value="double" ${s.mapTool==='double'?'selected':''}>Add second rail line · ${fmt(PRICE.double)}</option><option value="facing" ${s.mapTool==='facing'?'selected':''}>Cycle directional signal</option></select><p class="statement-note">Choose a tool, then tap a visible railway tile on the regional map. Route-conflicting trains wait for clearance. Junction controls require three adjacent track directions.</p>
 <div class="rail-realism-panel"><h4>🚦 Realistic rail infrastructure · v6.42</h4>
 <p class="statement-note">Upgrade live corridors to double track, build platform sidings and align directional signals. Each map tile represents 10 metres.</p>
 <div class="national-actions"><button id="railDoubleCorridor" ${available.length>1?'':'disabled'}>Double selected corridor · ${fmt(PRICE.double)}/tile</button><button id="railPlatform" ${available.some(t=>t.id!=='port'&&!s.platforms.includes(t.id))?'':'disabled'}>Station platform · ${fmt(PRICE.platform)}</button></div>
 <label>Platform location</label><select id="railPlatformSite">${available.filter(t=>t.id!=='port'&&!s.platforms.includes(t.id)).map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select>
 <p class="statement-note">Map tools: place individual parallel-track tiles, cycle signal facing, and inspect junction switch animation.</p>
 <div class="world-bar"><span>Parallel rail / platforms / junction switches</span><b>${s.doubleTracks.length} / ${s.platforms.length} / ${Object.keys(s.switches).length}</b></div>
 <h4>🚃 Coupling yard & track maintenance vehicles</h4><div class="national-actions"><button id="railCouple" ${s.wagonAssets.length&&s.locomotives.length?'':'disabled'}>Couple selected wagon · ${fmt(PRICE.coupling)}</button><button id="railUncouple" ${s.wagonAssets.length&&s.locomotives.length?'':'disabled'}>Uncouple selected wagon · ${fmt(PRICE.coupling)}</button></div>
 <p class="statement-note">Coupling takes 40 simulated seconds, requires a depot, and cannot move wagons on active cargo services. Maintenance units drive to closed sections and repair them after arrival.</p>
 <div class="world-bar"><span>Maintenance vehicles / coupling movements</span><b>${s.maintenanceVehicles.filter(v=>v.phase!=='complete').length} / ${s.couplingJobs.length}</b></div>
 ${s.maintenanceVehicles.filter(v=>v.phase!=='complete').map(v=>`<p class="global-log">🚚 Repair vehicle #${v.id} → ${esc(v.tile)} · ${esc(v.phase)} · ${Math.ceil(v.remaining)}s</p>`).join('')}
 <h4>🗓 Central train dispatch timetable</h4>
 <div class="rail-dispatch"><div class="rail-dispatch-head">Train / duty <span>Progress</span><span>Departure / authority</span></div>${dispatchBoard().departures.slice(0,10).map(j=>`<div class="rail-dispatch-row"><b>#${j.id} · ${esc(j.kind)} / R${esc(j.loco||'–')}</b><span>${j.progress}% · ${esc(j.status)}</span><small>${esc(j.departurePolicy)}${j.wait?' · '+j.wait+'s':''} · ${esc(j.authority)}</small></div>`).join('')||'<p class="statement-note">No national railway dispatches. Cargo bookings appear here when you choose National Railway.</p>'}</div>
 </div>
 <h4>5 · Operations, depot & service timetables</h4>
 <div class="world-bar"><span>Traffic authority / blocked events</span><b>${s.safetyHolds}</b></div>
 <div class="world-bar"><span>Maintenance spending / repairs</span><b>${fmt(s.operatingCosts)} / ${s.repairs}</b></div>
 <div class="world-bar"><span>Track faults / passing loops / protected crossings</span><b>${s.faults.length} / ${s.loops.length} / ${s.crossings.length}</b></div>
 <label>Departure timetable</label><select id="nationalTimetable"><option value="express" ${s.timetable==='express'?'selected':''}>Express · short turnaround</option><option value="standard" ${s.timetable==='standard'?'selected':''}>Standard · regular departures</option><option value="economy" ${s.timetable==='economy'?'selected':''}>Economy · lower priority</option></select>
 <label>Build locomotive maintenance depot</label><select id="nationalDepotSite">${available.filter(t=>t.id!=='port'&&!s.depots.includes(t.id)).map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select><button id="nationalDepot" ${available.some(t=>t.id!=='port'&&!s.depots.includes(t.id))?'':'disabled'}>Build depot · ${fmt(PRICE.depot)}</button>
 <p class="statement-note">A maintenance depot is required for locomotive rescue and track repairs. Emergencies temporarily suspend cargo but never duplicate shipments.</p>
 <h4>6 · Rolling-stock assignments & maintenance</h4><label>Wagon</label><select id="nationalWagon">${s.wagonAssets.map(v=>`<option value="${v.id}">${esc(v.label)} · assigned ${v.assignedLoco||'none'}</option>`).join('')}</select>
 <label>Assign to locomotive</label><select id="nationalLoco">${s.locomotives.map(l=>`<option value="${l.id}">${esc(l.label)} · ${Math.round(l.condition)}% condition · ${assignedWagons(l.id).length} wagons</option>`).join('')}</select>
 <button id="nationalAssign" ${s.wagonAssets.length&&s.locomotives.length?'':'disabled'}>Assign selected wagon</button>
 <button id="nationalRepairWagon" ${s.wagonAssets.length?'':'disabled'}>Service selected wagon · €1,350</button>
 <button id="nationalRepairLoco" ${s.locomotives.length?'':'disabled'}>Repair selected locomotive · from ${fmt(PRICE.engineRepair)}</button>
 <h4>7 · Signal blocks, passing loops, railway crossings & failures</h4>
 <p class="statement-note">Map tools: choose Passing loop or Protected crossing below, then tap a rail tile. Protected crossings must intersect public roads. Click a fault to repair it.</p>
 ${s.faults.map(f=>`<div class="world-bar"><span>⛔ ${esc(f.reason)} at ${esc(f.tile)}</span><button data-national-repair-track="${esc(f.tile)}">Immediate repair · ${fmt(PRICE.trackRepair)}</button><button data-rail-service="${esc(f.tile)}">Dispatch maintenance vehicle</button></div>`).join('')||'<p class="statement-note">All railway tracks currently open.</p>'}
 <h4>Junction point machines</h4>${s.junctions.slice(0,12).map(k=>`<div class="world-bar"><span>Switch ${esc(k)} · route ${s.switches[k]?.selected===1?2:1}</span><button data-rail-switch="${esc(k)}">Throw switch</button></div>`).join('')||'<p class="statement-note">No controlled junctions yet.</p>'}<h4>Registered rolling stock</h4><div class="national-roster">${s.locomotives.map(l=>`<span>🚆 ${esc(l.label)} · ${Math.round(l.condition)}% condition · ${assignedWagons(l.id).length} assigned wagons</span>`).join('')||'<span>No locomotives</span>'}${s.wagonAssets.map(v=>`<span>▣ ${esc(v.label)} · ${v.capacity} units · ${v.assignedLoco?'R'+v.assignedLoco:'unassigned'}</span>`).join('')}</div><h4>Railway routes and live vehicles</h4>${railTrips.slice(0,8).map(j=>`<div class="world-bar"><span>#${j.id} · ${esc(j.kind.toUpperCase())} · ${esc(j.sku)} × ${j.qty}<small style="display:block">${esc(j.inland.network.stage)} · ${Math.round(j.inland.network.position)}/${j.inland.network.path.length-1} tiles · Locomotive ${j.inland.network.locomotiveId||'pending'}</small></span><b>${esc(j.status)}</b></div>`).join('')||'<p>No national-rail shipments in progress. Commission the site terminal and connect to the coastal gateway, then select National Railway on an international booking.</p>'}
 <h4>Network activity</h4>${s.events.slice(0,5).map(e=>`<p class="global-log">Day ${e.day} · ${esc(e.message)}</p>`).join('')||'<p>No railway construction yet.</p>'}</section>`;}
const recentUiAction=new Map();
function bind(root,refresh){const panel=root.querySelector('#nationalRailPanel');if(panel?.dataset.nationalBound==='yes')return;if(panel)panel.dataset.nationalBound='yes';const $=id=>root.querySelector('#'+id);const run=(fn,key='action')=>{const now=Date.now();if(now-(recentUiAction.get(key)||0)<600)return;recentUiAction.set(key,now);const r=fn();if(!r?.ok)window.alert?.(r?.reason||'Operation rejected');setTimeout(refresh,350);};
 $('nationalDepot')?.addEventListener('click',()=>run(()=>buildDepot(+$('nationalDepotSite').value),'depot'));
 $('nationalAssign')?.addEventListener('click',()=>run(()=>assignment(+$('nationalLoco').value,+$('nationalWagon').value),'assign'));
 $('nationalRepairWagon')?.addEventListener('click',()=>run(()=>repairWagon(+$('nationalWagon').value),'repair-wagon'));
 $('nationalRepairLoco')?.addEventListener('click',()=>run(()=>repairEngine(+$('nationalLoco').value),'repair-engine'));
 $('nationalTimetable')?.addEventListener('change',e=>run(()=>setTimetable(e.target.value),'schedule'));
 $('railDoubleCorridor')?.addEventListener('click',()=>run(()=>buildDoubleCorridor($('nationalFrom').value,$('nationalTo').value),'double-corridor'));
 $('railPlatform')?.addEventListener('click',()=>run(()=>buildPlatform($('railPlatformSite').value),'platform'));
 $('railCouple')?.addEventListener('click',()=>run(()=>couple(+$('nationalLoco').value,+$('nationalWagon').value,false),'couple'));
 $('railUncouple')?.addEventListener('click',()=>run(()=>couple(+$('nationalLoco').value,+$('nationalWagon').value,true),'uncouple'));
 root.querySelectorAll('[data-rail-service]').forEach(b=>b.addEventListener('click',()=>run(()=>dispatchMaintenance(b.dataset.railService),'service-vehicle')));
 root.querySelectorAll('[data-rail-switch]').forEach(b=>b.addEventListener('click',()=>run(()=>window.DocklineNationalRail.toggleSwitch(b.dataset.railSwitch),'switch')));
 root.querySelectorAll('[data-national-repair-track]').forEach(b=>b.addEventListener('click',()=>run(()=>repairTrack(b.dataset.nationalRepairTrack),'repair-track')));
 $('nationalTerminal')?.addEventListener('click',()=>run(()=>buildTerminal(+$('nationalSite').value),'terminal'));
 $('nationalLine')?.addEventListener('click',()=>run(()=>buildLine($('nationalFrom').value,$('nationalTo').value),'line'));
 root.querySelectorAll('[data-national-invest]').forEach(b=>b.addEventListener('click',()=>run(()=>invest(b.dataset.nationalInvest),b.dataset.nationalInvest)));
 $('nationalTool')?.addEventListener('change',e=>{setTool(e.target.value);refresh();});
 const update=()=>{const a=terminal($('nationalFrom')?.value),b=terminal($('nationalTo')?.value),planned=a&&b&&a.id!==b.id?route(a,b,false):null;
 const newTiles=planned?.filter(k=>!state().tracks.includes(k)).length||0;
 if($('nationalEstimate'))$('nationalEstimate').textContent=!planned?'Choose two distinct connected terminals':`${planned.length-1} tiles · ${newTiles} new tiles · ${fmt(newTiles*TRACK_COST)} estimated construction cost`;};
 $('nationalFrom')?.addEventListener('change',update);$('nationalTo')?.addEventListener('change',update);update();}
function draw(ctx,sx,sy,scale){const s=state();if(!s?.tracks?.length)return;
 const built=new Set(s.tracks),double=new Set(s.doubleTracks),signals=new Set(s.signals),faults=new Set(s.faults.map(f=>f.tile));
 const P=k=>{const [x,y]=parse(k);return [sx(x+.5),sy(y+.5)]};
 function edge(a,b,parallel){const [x,y]=P(a),[xx,yy]=P(b),dx=xx-x,dy=yy-y,len=Math.max(1,Math.hypot(dx,dy)),px=-dy/len,py=dx/len;
 const offs=parallel?[-scale*.13,scale*.13]:[0];for(const o of offs){const ox=px*o,oy=py*o;ctx.strokeStyle='#182c34';ctx.lineWidth=Math.max(3,scale*.24);ctx.beginPath();ctx.moveTo(x+ox,y+oy);ctx.lineTo(xx+ox,yy+oy);ctx.stroke();ctx.strokeStyle='#ccd4c8';ctx.lineWidth=Math.max(1,scale*.07);ctx.beginPath();ctx.moveTo(x+ox,y+oy);ctx.lineTo(xx+ox,yy+oy);ctx.stroke();}
 ctx.strokeStyle='#9c8e76';ctx.lineWidth=Math.max(1,scale*.09);for(let t=.14;t<1;t+=.24){let cx=x+dx*t,cy=y+dy*t;ctx.beginPath();ctx.moveTo(cx+px*scale*.21,cy+py*scale*.21);ctx.lineTo(cx-px*scale*.21,cy-py*scale*.21);ctx.stroke();}}
 ctx.save();ctx.lineCap='round';for(const k of s.tracks){const [x,y]=parse(k);for(const nb of neighbors(k)){if(!built.has(nb))continue;const [nx,ny]=parse(nb);if(nx<x||ny<y)continue;edge(k,nb,double.has(k)&&double.has(nb));}}
 for(const k of s.loops){const [x,y]=P(k),r=scale*.4;ctx.strokeStyle='#42c7ee';ctx.lineWidth=Math.max(1,scale*.1);ctx.strokeRect(x-r,y-r,r*2,r*2);}
 for(const k of s.junctions){const [x,y]=P(k),sw=s.switches[k]||{selected:0};const age=Math.min(1,Math.max(0,(Date.now()-(sw.uiChangedAt||0))/650)),old=1-sw.selected;const side=(sw.uiChangedAt&&age<1)?(old+(sw.selected-old)*age):sw.selected;ctx.strokeStyle=sw.selected?'#f7b66e':'#a5e8fb';ctx.lineWidth=Math.max(2,scale*.13);ctx.beginPath();ctx.moveTo(x-scale*.24,y+scale*.2);ctx.lineTo(x+(side*2-1)*scale*.21,y-scale*.15);ctx.stroke();}
 for(const k of s.crossings){const [x,y]=P(k);ctx.fillStyle='#ebaa64';ctx.font=`bold ${Math.max(8,scale*.65)}px system-ui`;ctx.textAlign='center';ctx.fillText('×',x,y+scale*.21);}
 const occupied=inProgress().filter(j=>j.inland?.network?.stage==='moving');for(const k of s.signals){const [x,y]=P(k);const dir=s.signalFacing[k]||'both';const blocking=occupied.some(j=>j.inland.network.path.slice(Math.max(0,Math.floor(j.inland.network.position)-1),Math.floor(j.inland.network.position)+3).includes(k));
 ctx.fillStyle=blocking||faults.has(k)?'#ff6568':'#9ee59c';ctx.beginPath();ctx.arc(x+scale*.24,y-scale*.22,Math.max(2.5,scale*.18),0,Math.PI*2);ctx.fill();if(scale>9){ctx.fillStyle='#e7eaf4';ctx.font=`${Math.max(8,scale*.45)}px sans-serif`;ctx.fillText(({east:'→',west:'←',north:'↑',south:'↓',both:'•'})[dir]||'•',x+scale*.24,y-scale*.43);}}
 for(const f of s.faults){const [x,y]=P(f.tile);ctx.fillStyle='#ff4f77';ctx.beginPath();ctx.arc(x,y,Math.max(3,scale*.3),0,Math.PI*2);ctx.fill();}
 for(const t of terminals()){const [x,y]=[sx(t.x+.5),sy(t.y+.5)],platform=s.platforms.includes(t.id);if(platform){ctx.fillStyle='#b6b7ba';ctx.fillRect(x-scale*.42,y+scale*.2,scale*.85,scale*.22);ctx.fillStyle='#f0d47b';ctx.fillRect(x-scale*.42,y+scale*.2,scale*.85,Math.max(1,scale*.05));}ctx.fillStyle='#b3efcb';ctx.beginPath();ctx.arc(x,y,Math.max(3,scale*.25),0,Math.PI*2);ctx.fill();if(scale>8){ctx.fillStyle='#162931';ctx.font='bold 10px sans-serif';ctx.textAlign='center';ctx.fillText(t.id==='port'?'PORT':'R'+t.id,x,y+3);}}
 // Draw full articulated trains: interpolate the actual route progress; one wagon trails along each completed route tile.
 for(const j of occupied){const n=j.inland.network,path=n.path;if(!path?.length)continue;const p=+n.position||0;const engine=s.locomotives.find(l=>l.id===n.locomotiveId);const count=Math.min(10,n.wagonIds?.length||0);
 for(let car=count;car>=0;car--){const travel=Math.max(0,p-car*.78),i=Math.min(path.length-1,Math.floor(travel)),k=path[i],next=path[Math.min(i+1,path.length-1)],fraction=travel-i;
 if(!k)continue;const a=P(k),b=P(next),dx=b[0]-a[0],dy=b[1]-a[1],len=Math.max(1,Math.hypot(dx,dy)),side=double.has(k)?(n.lane===1?1:-1)*scale*.13:0;
 const x=a[0]+dx*fraction-dy/len*side,y=a[1]+dy*fraction+dx/len*side;
 ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx));ctx.fillStyle='#142934';ctx.fillRect(-scale*.35,-scale*.24,scale*.7,scale*.48);ctx.fillStyle=car===0?'#f2d169':'#65acc5';ctx.fillRect(-scale*.33,-scale*.18,scale*.66,scale*.36);if(car===0){ctx.fillStyle='#caf3ff';ctx.fillRect(scale*.08,-scale*.13,scale*.19,scale*.25);}else{ctx.fillStyle='#ffd28a';ctx.fillRect(-scale*.19,-scale*.09,scale*.36,scale*.18);}ctx.restore();}}
 // Track maintenance units follow a ground approach and become stationary on the closed section.
 for(const v of s.maintenanceVehicles.filter(v=>v.phase!=='complete')){const a=P(v.origin),b=P(v.tile),progress=v.phase==='driving'?1-Math.max(0,v.remaining-60)/Math.max(1,v.travel):1,x=a[0]+(b[0]-a[0])*progress,y=a[1]+(b[1]-a[1])*progress;
 ctx.fillStyle='#e4a85e';ctx.fillRect(x-scale*.24,y-scale*.18,scale*.5,scale*.35);ctx.fillStyle='#e6f3fb';ctx.fillRect(x+scale*.04,y-scale*.14,scale*.13,scale*.12);}
 ctx.restore();}
window.DocklineNationalRail={state,terminal,terminals,route,routeBetween,buildTerminal,buildLine,invest,investmentCell,removeTrack,setTool,mapTap,quote,register,startInbound,advance,panel,bind,draw,PRICE,assignedWagons,assignment,setTimetable,buildDepot,repairEngine,repairWagon,buildTrackAsset,induceTrackFault,repairTrack,signalBlocks,inspectBlocks,potentialConflict,buildDoubleTrack,buildDoubleCorridor,buildPlatform,cycleSignal,blockedDirectionalSignal,toggleSwitch,couple,dispatchMaintenance,dispatchBoard,tick,preferredLane};
})();

