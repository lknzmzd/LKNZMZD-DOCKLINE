
/* Dockline v6.44 — railway dispatching and route interlocking.
 * An authority belongs to an existing freight manifest. Never clone cargo, create a second
 * shipment, or modify inventory. Legacy Automatic mode preserves earlier saved journeys.
 */
(()=>{'use strict';
const N=window.DocklineNationalRail, G=()=>window.DocklineGlobal, Q=()=>window.DocklineQA, W=()=>window.DocklineWorld;
if(!N)return;
const fmt=x=>'€'+Math.round(+x||0).toLocaleString('en-US');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const PRICE={driver:3600,dispatch:240,routeChange:850};
const live=()=>G()?.state()?.shipments?.filter(j=>j.inland?.mode==='national'&&!j.inland.completed&&!['delivered','failed','cancelled'].includes(j.status))||[];
const find=id=>live().find(j=>String(j.id)===String(id));
const now=()=>W()?.read()?.hours||0;
const persist=()=>Q()?.persist?.();
function store(){const s=N.state();if(!s)return null;
 if(!s.dispatch44||typeof s.dispatch44!=='object')s.dispatch44={version:1,mode:'automatic',drivers:[],nextDriver:1,authorities:{},notes:[],driverCosts:0,clearances:0,holds:0,routeChanges:0,selectedManifest:null,clock:0};
 const d=s.dispatch44;d.version=1;d.mode=d.mode==='manual'?'manual':'automatic';d.drivers=Array.isArray(d.drivers)?d.drivers:[];d.authorities=d.authorities&&typeof d.authorities==='object'?d.authorities:{};d.notes=Array.isArray(d.notes)?d.notes:[];d.nextDriver=Math.max(+d.nextDriver||1,...d.drivers.map(x=>x.id+1));
 // Historical operators are grandfathered in: an old save's first locomotive remains operable.
 if(!d.drivers.length&&s.locomotives.length&&!d.grandfathered){d.drivers.push({id:d.nextDriver++,name:'Veteran Rail Operator',qualified:true,legacy:true,condition:'available'});d.grandfathered=true;}
 return d;
}
function note(text){const d=store();if(!d)return;d.notes.unshift({day:Math.floor(now()/24)+1,text:String(text).slice(0,140)});d.notes=d.notes.slice(0,30);}
function charge(amount,type,label){return !!G()?.charge?.(amount,type,'Rail dispatch: '+label);}
function driver(id){return store()?.drivers.find(d=>d.id===+id);}
function hireDriver(){const d=store();if(d.drivers.length>=16)return {ok:false,reason:'Maximum 16 qualified drivers'};
 if(!charge(PRICE.driver,'service','Recruit and certify locomotive driver'))return {ok:false,reason:'Not enough cash for driver certification'};
 const id=d.nextDriver++;d.drivers.push({id,name:`Driver ${String(id).padStart(2,'0')}`,qualified:true,legacy:false,condition:'available'});d.driverCosts+=PRICE.driver;note(`Qualified locomotive driver ${id} recruited`);persist();return {ok:true,id};}
function changeMode(mode){if(!['manual','automatic'].includes(mode))return {ok:false,reason:'Invalid control mode'};
 const d=store();if(d.mode===mode)return {ok:true};d.mode=mode;
 if(mode==='manual')for(const j of live()){const n=j.inland.network;if(n?.stage!=='moving'||d.authorities[String(j.id)]?.status==='cleared')continue;const a=book(j.id).authority;a.status='cleared';a.legacyTransit=true;a.path=n.path.slice();a.switches=lockedSwitches(n.path);a.locomotiveId=n.locomotiveId;a.driverId=d.drivers.find(v=>!driverBusy(v.id,j.id))?.id||null;a.issuedAt=now();note(`Active train #${j.id} accepted into manual control with its existing protected route`);}
 if(mode==='automatic')for(const j of live())if(j.inland.network?.stage!=='moving')release(j.id,'Switched to automatic dispatch',true);
 note(`${mode==='manual'?'Manual interlocking enabled':'Automatic timetable restored'}`);persist();return {ok:true};}
function pathOf(j){return j?.inland?.network?.path||[];}
function section(path,i){const signals=new Set(N.state().signals),arr=[];let n=0;
 for(let x=0;x<path.length;x++){arr.push(path[x]);if(x===path.length-1||signals.has(path[x])||arr.length>=12){if(i>=n&&i<=x)return arr.slice();arr.length=0;n=x+1;}}
 return [];
}
function shared(a,b){const s=new Set(a);return b.some(k=>s.has(k));}
function routeSections(path){const signals=new Set(N.state().signals),out=[],part=[];
 for(const k of path){part.push(k);if(part.length>=12||signals.has(k)){out.push(part.slice());part.length=0;}}if(part.length)out.push(part);return out;}
function lockedSwitches(path){const joints=new Set(N.state().junctions);return [...new Set(path.filter(k=>joints.has(k)))];}
function occupiedBlocks(){const all=live(),out=[];for(const j of all){const n=j.inland.network;if(n?.stage!=='moving')continue;
 const tile=Math.min(n.path.length-1,Math.floor(n.position));const sec=section(n.path,tile);out.push({id:j.id,tiles:sec,lane:n.lane||0,switches:lockedSwitches(sec)});}return out;}
function driverBusy(driverId,except){return Object.values(store().authorities).some(a=>a.driverId===+driverId&&a.status==='cleared'&&String(a.manifestId)!==String(except));}
function book(id){const j=find(id);if(!j||!j.inland?.network)return {ok:false,reason:'Select an active national-rail shipment'};
 const d=store(),key=String(j.id);if(!d.authorities[key])d.authorities[key]={manifestId:j.id,status:'draft',driverId:null,locomotiveId:null,path:[],switches:[],issuedAt:0,from:j.kind==='export'?String(j.siteId):'port',to:j.kind==='export'?'port':String(j.siteId),via:'direct',cancelReason:'',approach:'yard',clearanceCost:false};return {ok:true,authority:d.authorities[key]};}
function assignDriver(id,driverId){const j=find(id),d=store(),drv=driver(driverId);if(!j)return {ok:false,reason:'Shipment no longer active'};
 if(!drv?.qualified)return {ok:false,reason:'Select a qualified driver'};
 if(driverBusy(drv.id,id))return {ok:false,reason:'Driver is already assigned to a cleared train'};
 const a=book(id).authority;if(j.inland.network.stage==='moving')return {ok:false,reason:'Cannot change a driver while train is moving'};
 if(a.status==='cleared')return {ok:false,reason:'Revoke departure authority before changing the driver'};
 a.driverId=drv.id;note(`Driver ${drv.id} allocated to manifest #${id}`);persist();return {ok:true};}
function program(id,via='direct'){const j=find(id);if(!j)return {ok:false,reason:'Shipment not found'};const a=book(id).authority,s=N.state();
 if(j.inland.network.stage==='moving')return {ok:false,reason:'Train already moving; route changes prohibited'};
 if(a.status==='cleared')return {ok:false,reason:'Cancel existing clearance first'};
 const from=N.terminal(a.from),to=N.terminal(a.to);if(!from||!to)return {ok:false,reason:'Departure and arrival terminal unavailable'};
 let path=null;
 if(via==='direct')path=N.route(from,to,true);
 else{const waypoint=N.terminal(+via);if(!waypoint||String(waypoint.id)===String(from.id)||String(waypoint.id)===String(to.id))return {ok:false,reason:'Choose another commissioned terminal as the waypoint'};
 const a1=N.route(from,waypoint,true),a2=N.route(waypoint,to,true);if(a1&&a2)path=a1.concat(a2.slice(1));}
 if(!path?.length)return {ok:false,reason:'No continuous constructed railway route for this selection'};
 if(s.faults.some(f=>path.includes(f.tile)))return {ok:false,reason:'Requested route includes a closed track'};
 a.path=path;a.via=via;a.switches=lockedSwitches(path);a.status='prepared';a.cancelReason='';
 j.inland.network.path=path.slice();j.inland.network.distance=path.length;
 dSelection(id);note(`Programmed manifest #${id}: ${path.length-1} track tiles, ${a.switches.length} switches`);persist();return {ok:true,path:path.length};}
function dSelection(id){store().selectedManifest=String(id);}
function clearanceConflicts(j,a){const s=N.state(),d=store(),n=j.inland.network;if(window.DocklineRailVehicles298?.blockTrain?.(a.path))return 'Maintenance railcar occupies protected route';
 if(s.faults.some(f=>a.path.includes(f.tile)))return 'Track fault within requested route';
 if(a.path.some(k=>!s.tracks.includes(k)))return 'Route contains removed track';
 for(const [id,other] of Object.entries(d.authorities)){
  if(id===String(j.id)||other.status!=='cleared'||!find(id))continue;
  const common=a.switches.find(k=>other.switches?.includes(k));if(common)return `Switch ${common} is locked by shipment #${id}`;
 }
 // Movement occupancy uses the same physical signal sections as the railway engine.
 for(const o of occupiedBlocks())if(String(o.id)!==String(j.id)){
  const relevant=section(a.path,j.inland.network.stage==='moving'?Math.min(a.path.length-1,Math.floor(j.inland.network.position||0)):0);const same=shared(relevant,o.tiles);
  if(same){const both=relevant.filter(k=>o.tiles.includes(k));const separated=both.length&&both.every(k=>s.doubleTracks.includes(k))&&N.preferredLane(a.path)!==o.lane;
   if(!separated)return `Protected block occupied by train #${o.id}`;}
 }
 if(N.blockedDirectionalSignal(n))return `Directional signal facing against train near ${N.blockedDirectionalSignal(n)}`;
 return '';
}
function handover(id){const j=find(id);if(!j)return {ok:false,reason:'Select an active freight manifest'};const a=book(id).authority;const yard=j.inland?.yard;if(!yard)return {ok:false,reason:'This train does not have a commissioned yard; no separate yard release needed'};if(!yard.finished)return {ok:false,reason:'Finish yard shunting and crane handling before authorizing yard exit'};a.handover=true;a.approach='mainline departure track';note(`Yard-to-mainline handover completed for shipment #${id}`);persist();return {ok:true};}
function clearance(id,locoId){const j=find(id);if(!j)return {ok:false,reason:'Select active national-rail manifest'};
 const n=j.inland.network,d=store(),a=book(id).authority;
 if(d.mode!=='manual')return {ok:false,reason:'Enable Manual Dispatch first'};
 if(n.stage==='moving'||n.stage==='unloading'||n.stage==='truck')return {ok:false,reason:'Departure authority is only granted before mainline entry'};
 if(!['prepared','held'].includes(a.status))return {ok:false,reason:'Program the railway route before requesting clearance'};
 if(!driver(a.driverId)?.qualified)return {ok:false,reason:'Assign a qualified locomotive driver'};
 if(window.DocklineRailTraffic&&!window.DocklineRailTraffic.working(a.driverId))return {ok:false,reason:'Driver is off shift; assign a driver on duty'};
 if(j.inland?.yard&&!a.handover)return {ok:false,reason:'Rail-yard exit has not been released to the mainline dispatcher'};
 if(driverBusy(a.driverId,id))return {ok:false,reason:'Assigned driver is already on another train'};
 const s=N.state(),l=s.locomotives.find(v=>v.id===+locoId);if(!l||l.condition<20)return {ok:false,reason:'Select a serviceable locomotive'};
 const wagons=N.assignedWagons(l.id);if(wagons.reduce((n,v)=>n+v.capacity,0)<j.qty)return {ok:false,reason:'Locomotive lacks coupled wagon capacity for this manifest'};
 if(window.DocklineRailFreight290?.domesticLocos?.().includes(l.id)||wagons.some(v=>window.DocklineRailFreight290?.busyWagon?.(v.id)))return {ok:false,reason:'Selected rolling stock is already committed to domestic freight'};
 if(l.id!==n.locomotiveId&&live().some(o=>String(o.id)!==String(id)&&o.inland.network?.locomotiveId===l.id&&['moving','queue','loading','unloading'].includes(o.inland.network.stage)))return {ok:false,reason:'Selected locomotive is already committed to another service'};
 const issue=clearanceConflicts(j,a);if(issue)return {ok:false,reason:issue};
 // A locked switch cannot be thrown manually until the train has cleared it.
 a.locomotiveId=l.id;a.status='cleared';a.issuedAt=now();a.switches=lockedSwitches(a.path);a.approach=j.inland?.yard&&!j.inland.yard.finished?'yard assembly':n.stage==='loading'?'terminal loading':'departure platform';
 n.locomotiveId=l.id;
 n.wagonIds=wagons.slice(0,Math.ceil(j.qty/10)).map(w=>w.id);d.clearances++;
 note(`GREEN departure: #${id}, ${l.label}, Driver ${a.driverId} · ${a.path.length-1} tiles`);persist();return {ok:true};}
function release(id,reason='Route released',force=false){const j=find(id),d=store(),a=d.authorities[String(id)];if(!a)return {ok:false,reason:'No route authority'};
 if(!force&&j?.inland.network?.stage==='moving')return {ok:false,reason:'Cannot revoke authority while train is moving; use the existing railway protection system'};
 a.status='released';a.cancelReason=reason;a.switches=[];
 if(j?.inland.network?.stage==='queue'){j.inland.network.locomotiveId=null;j.inland.network.wagonIds=[];}
 note(`Manifest #${id}: ${reason}`);persist();return {ok:true};}
function cycleSignal(x,y){const tile=`${x},${y}`;for(const [id,a] of Object.entries(store().authorities))if(a.status==='cleared'&&find(id)&&a.path.includes(tile))return {ok:false,reason:`Signal ${tile} protects cleared route #${id}`};return originalCycleSignal(x,y);}
function toggleSwitch(tile){if(window.DocklineRailVehicles298?.junctionHeld?.(tile))return {ok:false,reason:'Switch locked by maintenance vehicle'};const d=store();for(const [id,a] of Object.entries(d.authorities))if(a.status==='cleared'&&find(id)&&a.switches.includes(tile))return {ok:false,reason:`Switch ${tile} interlocked for manifest #${id}; cannot throw`};return originalSwitch(tile);}
function routeHeld(id){const j=find(id),d=store(),a=d.authorities[String(id)];if(!j)return '';
 if(d.mode==='automatic')return '';
 if(!a||a.status!=='cleared')return 'Dispatcher clearance required';
 if(!a.legacyTransit&&!driver(a.driverId)?.qualified)return 'Driver unavailable';
 if(!a.path.length||a.path.some((k,i)=>k!==j.inland.network.path[i])||a.path.length!==j.inland.network.path.length)return 'Route changed after clearance';
 const broken=clearanceConflicts(j,a);if(broken)return broken;
 return '';
}
function advance(j,dt){const n=j?.inland?.network;if(!n||store().mode!=='manual')return originalAdvance(j,dt);
 // Do not let the old loading-stage loop cross straight into departure without a clearance.
 if(n.stage==='loading'){const left=Math.max(0,+j.inland.remaining||0);if(left<=0){n.stage='queue';j.inland.phase='national_queue';n.departureWait=N.state().timetable==='express'?12:N.state().timetable==='economy'?110:36;return false;}return originalAdvance(j,Math.min(+dt||0,left));}
 if(['queue','moving'].includes(n.stage)){
  const hold=routeHeld(j.id);if(hold){n.faultMessage=hold;store().holds++;return false;}
 }
 // Prevent a large global tick from jumping over multiple signal blocks or switches.
 if(n.stage==='moving'){
  let left=Math.max(0,+dt||0),res=false;while(left>0){const step=Math.min(left,6);left-=step;
   const hold=routeHeld(j.id);if(hold){n.faultMessage=hold;store().holds++;return false;}
   res=originalAdvance(j,step);if(res||n.stage!=='moving')break;
   if(n.faultMessage&&/closed|signal|occupied|wear|requires|failure/i.test(n.faultMessage))break;
  }
  if(res&&store().authorities[String(j.id)])release(j.id,'Arrival authority released',true);
  return res;
 }
 const permitted=n.stage==='queue'?Math.min(Math.max(0,+dt||0),Math.max(0,n.departureWait||0)+6):dt;const r=originalAdvance(j,permitted);if(n.stage==='complete'&&store().authorities[String(j.id)])release(j.id,'Arrival authority released',true);return r;
}
function tick(dt){originalTick(dt);const d=store();if(!d)return;
 for(const [id,a] of Object.entries(d.authorities)){
  const j=find(id);if(!j||j.inland?.network?.stage==='complete'){if(a.status==='cleared')release(id,'Route cleared and returned to dispatcher',true);continue;}
  if(a.status==='cleared'&&j.inland.network.stage==='moving'){
   // Drop locks for point machines already physically cleared by the whole formation.
   const rear=Math.max(0,Math.floor(j.inland.network.position)-Math.max(1,j.inland.network.wagonIds?.length||0));
   a.switches=a.switches.filter(k=>j.inland.network.path.indexOf(k)>=rear);
  }
 }
 // Paid duty hours track only engines actually moving; avoids charging the player while paused.
 const active=live().filter(j=>j.inland.network?.stage==='moving');
 if(active.length&&dt>0){d.clock+=Math.min(900,+dt||0)*active.length;const blocks=Math.floor(d.clock/3600);if(blocks>0){d.clock-=blocks*3600;const amt=blocks*48;if(charge(amt,'wages','Qualified locomotive driver duty'))d.driverCosts+=amt;}}
}
function setSelected(id){if(!find(id))return {ok:false,reason:'Shipment unavailable'};dSelection(id);persist();return {ok:true};}
function diagram(j){if(!j)return '<p class="statement-note">Book a National Railway shipment to activate the signalling diagram.</p>';
 const path=pathOf(j),a=store().authorities[String(j.id)],n=j.inland.network,segments=routeSections(path);
 const at=Math.floor(n.position||0);let offset=0;
 return `<div class="dispatch-schematic" role="img" aria-label="Railway route block occupancy and dispatcher signal indications">${segments.map((tiles,i)=>{const start=offset;offset+=tiles.length;const cur=n.stage==='moving'&&at>=start&&at<offset;const occupied=occupiedBlocks().some(o=>String(o.id)!==String(j.id)&&shared(o.tiles,tiles));const failed=N.state().faults.some(f=>tiles.includes(f.tile));const granted=a?.status==='cleared';const color=failed||occupied?'danger':cur?'train':granted?'green':'dark';
  return `<div class="dispatch-block ${color}" title="${esc(tiles[0])} — ${esc(tiles.at(-1))}"><span class="dispatch-light"></span><b>B${i+1}</b><small>${cur?'TRAIN':failed?'CLOSED':occupied?'OCCUPIED':granted?'CLEAR':'STOP'}</small></div>`;}).join('')}</div>`;}
function panel(){const d=store(),s=N.state(),jobs=live(),selected=jobs.find(j=>String(j.id)===String(d.selectedManifest))||jobs[0]||null;
 const a=selected?d.authorities[String(selected.id)]:null,drivers=d.drivers;
 const manifestOptions=jobs.map(j=>`<option value="${j.id}" ${selected?.id===j.id?'selected':''}>#${j.id} · ${esc(j.kind)} ${esc(j.sku)} × ${j.qty} · ${esc(j.inland.network?.stage)}</option>`).join('');
 const viaOpts=N.terminals().filter(t=>t.id!=='port'&&String(t.id)!==String(selected?.siteId)).map(t=>`<option value="${esc(t.id)}" ${a?.via===String(t.id)?'selected':''}>Via ${esc(t.name)}</option>`).join('');
 const authority=a?.status||'unprogrammed';
 return `<section class="world-card dispatch44" id="dispatch44Panel"><div class="dispatch44-head"><div><div class="dispatch44-kicker">DOCKLINE RAILWAY · CENTRAL INTERLOCKING</div><h3>🚦 Dispatcher Workstation · v6.46</h3><p>Operate train routes, driving crews, point locks, mainline clearances and yard exit handovers.</p></div><span class="dispatch44-status">${d.mode==='manual'?'MANUAL CONTROL':'AUTO CONTROL'}</span></div>
 <div class="dispatch44-metrics"><div><b>${jobs.filter(j=>j.inland.network?.stage==='moving').length}</b><small>Moving</small></div><div><b>${jobs.filter(j=>j.inland.network?.stage==='queue').length}</b><small>At signal</small></div><div><b>${Object.values(d.authorities).filter(a=>a.status==='cleared'&&find(a.manifestId)).length}</b><small>Cleared</small></div><div><b>${d.holds}</b><small>Safety holds</small></div></div>
 <label for="dispatchMode">Dispatch authority mode</label><select id="dispatchMode"><option value="automatic" ${d.mode==='automatic'?'selected':''}>Automatic · legacy-compatible</option><option value="manual" ${d.mode==='manual'?'selected':''}>Manual · dispatcher clearance required</option></select>
 <p class="statement-note">Manual mode holds trains before departure until you program a route, allocate a certified driver and approve their clearance. Active moving trains retain protection.</p>
 <div class="dispatch44-grid"><div><label for="dispatchManifest">Train / freight manifest</label><select id="dispatchManifest">${manifestOptions||'<option value="">No booked rail freight</option>'}</select></div><div><label for="dispatchVia">Programmable route</label><select id="dispatchVia"><option value="direct">Shortest existing route</option>${viaOpts}</select></div></div>
 <div class="dispatch44-actions"><button type="button" id="dispatchProgram" ${selected?'':'disabled'}>Program route</button><button type="button" id="dispatchYardExit" ${selected?.inland?.yard?'':'disabled'}>Authorize yard exit</button><button type="button" id="dispatchRevoke" ${a?.status==='cleared'?'':'disabled'}>Release / cancel route</button></div>
 ${diagram(selected)}
 <div class="dispatch44-strip"><span><b>STATUS</b> ${esc(authority.toUpperCase())}</span><span><b>MAINLINE</b> ${selected?esc(selected.inland.network?.stage?.toUpperCase()||'PENDING'):'NO TRAIN'}</span><span><b>POINT LOCKS</b> ${a?.switches?.length||0}</span></div>
 <div class="dispatch44-grid"><div><label for="dispatchDriver">Qualified locomotive driver</label><select id="dispatchDriver">${drivers.map(v=>`<option value="${v.id}" ${a?.driverId===v.id?'selected':''}>${esc(v.name)} · D${v.id}${driverBusy(v.id,selected?.id)?' (in service)':''}</option>`).join('')||'<option value="">Hire a locomotive driver</option>'}</select></div>
 <div><label for="dispatchLocomotive">Assigned locomotive</label><select id="dispatchLocomotive">${s.locomotives.map(v=>`<option value="${v.id}" ${a?.locomotiveId===v.id?'selected':''}>${esc(v.label)} · ${Math.round(v.condition)}% · ${N.assignedWagons(v.id).length} wagons</option>`).join('')||'<option value="">Purchase a locomotive</option>'}</select></div></div>
 <div class="dispatch44-actions"><button type="button" id="dispatchHire">Hire certified driver · ${fmt(PRICE.driver)}</button><button type="button" id="dispatchAssign" ${selected&&drivers.length?'':'disabled'}>Assign driver</button><button type="button" id="dispatchClear" class="dispatch44-primary" ${selected&&d.mode==='manual'?'':'disabled'}>Grant departure clearance</button></div>
 <h4>Point interlocking &amp; yard-to-mainline control</h4><p class="statement-note">A cleared route locks its junctions and prevents conflicting clearances. A yard freight formation must finish shunting and loading before entering the national railway. Other routes can be programmed but cannot override occupied signal blocks.</p>
 <div class="dispatch44-points">${s.junctions.slice(0,16).map(k=>{const locked=Object.entries(d.authorities).find(([id,a])=>a.status==='cleared'&&find(id)&&a.switches?.includes(k));return `<div><span>SW ${esc(k)} · route ${(s.switches[k]?.selected||0)+1}</span><b>${locked?'LOCKED #'+locked[0]:'FREE'}</b><button type="button" data-dispatch-switch="${esc(k)}" ${locked?'disabled':''}>Throw</button></div>`;}).join('')||'<span class="statement-note">Install three-way junction points on the regional railway map to control interlocking.</span>'}</div>
 <h4>Live movement authority &amp; departure board</h4><div class="dispatch44-departures">${jobs.slice(0,14).map(j=>{const b=d.authorities[String(j.id)],n=j.inland.network;return `<div><strong>#${j.id} · ${esc(j.kind)} · ${esc(j.sku)} × ${j.qty}</strong><span>${esc(n.stage)} · ${Math.round(100*(n.position||0)/Math.max(1,n.path.length-1))}% · ${esc(b?.status||'automatic')}</span><small>${esc(n.faultMessage||'Route clear')} ${n.departureWait>0?'· departure in '+Math.ceil(n.departureWait)+'s':''}</small></div>`;}).join('')||'<p class="statement-note">No active rail freight. Book a national-rail cargo movement to display dispatch opportunities.</p>'}</div>
 <h4>Dispatch incident and clearance journal</h4>${d.notes.slice(0,7).map(x=>`<p class="global-log">Day ${x.day} · ${esc(x.text)}</p>`).join('')||'<p class="statement-note">Control center online. No dispatch instructions issued yet.</p>'}
 </section>`;}
function bind(root,refresh){const section=root.querySelector('#dispatch44Panel');if(!section||section.dataset.bound==='yes')return;section.dataset.bound='yes';
 const $=id=>section.querySelector('#'+id);
 const act=fn=>{const r=fn();if(!r?.ok)window.alert?.(r?.reason||'Dispatch instruction rejected');refresh();};
 $('dispatchMode')?.addEventListener('change',e=>act(()=>changeMode(e.target.value)));
 $('dispatchManifest')?.addEventListener('change',e=>act(()=>setSelected(e.target.value)));
 $('dispatchProgram')?.addEventListener('click',()=>act(()=>program($('dispatchManifest').value,$('dispatchVia').value)));
 $('dispatchYardExit')?.addEventListener('click',()=>act(()=>handover($('dispatchManifest').value)));
 $('dispatchHire')?.addEventListener('click',()=>act(hireDriver));
 $('dispatchAssign')?.addEventListener('click',()=>act(()=>assignDriver($('dispatchManifest').value,$('dispatchDriver').value)));
 $('dispatchClear')?.addEventListener('click',()=>act(()=>clearance($('dispatchManifest').value,$('dispatchLocomotive').value)));
 $('dispatchRevoke')?.addEventListener('click',()=>act(()=>release($('dispatchManifest').value)));
 section.querySelectorAll('[data-dispatch-switch]').forEach(el=>el.addEventListener('click',()=>act(()=>toggleSwitch(el.dataset.dispatchSwitch))));
}
function draw(ctx,sx,sy,scale){originalDraw(ctx,sx,sy,scale);const d=store();if(!d)return;ctx.save();for(const [id,a] of Object.entries(d.authorities)){
 if(a.status!=='cleared'||!find(id))continue;for(const k of a.switches){const [x,y]=k.split(',').map(Number);ctx.strokeStyle='#d9f776';ctx.lineWidth=Math.max(1,scale*.1);ctx.strokeRect(sx(x+.5)-scale*.45,sy(y+.5)-scale*.45,scale*.9,scale*.9);}
 }ctx.restore();}
const originalAdvance=N.advance,originalTick=N.tick,originalSwitch=N.toggleSwitch,originalCycleSignal=N.cycleSignal,originalPanel=N.panel,originalBind=N.bind,originalDraw=N.draw;
N.advance=advance;N.tick=tick;N.toggleSwitch=toggleSwitch;N.cycleSignal=cycleSignal;
N.panel=function(){return originalPanel().replace('National Railway Traffic Control · v6.43','National Railway Traffic Control · v6.44')+panel();};
N.bind=function(root,refresh){originalBind(root,refresh);bind(root,refresh);};
N.draw=draw;
window.DocklineDispatch={state:store,live,hireDriver,changeMode,setSelected,book,assignDriver,program,clearance,release,handover,toggleSwitch,cycleSignal,routeHeld,routeSections,occupiedBlocks,driver,prices:PRICE,panel};
})();

