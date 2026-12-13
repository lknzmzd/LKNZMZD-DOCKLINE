
/* Dockline v6.47: actual train-control layer. The underlying national rail manifest
 * remains the single source of truth for position, route, cargo and settlement.
 * Driver controls affect ONLY motion on the existing rail path. */
(()=>{'use strict';
const N=window.DocklineNationalRail,T=window.DocklineRailTraffic,D=window.DocklineDispatch,Q=()=>window.DocklineQA;
if(!N||!T)return;
const num=(x,f=0)=>Number.isFinite(+x)?+x:f;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const safely=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const jobs=()=>T.services();
const find=id=>jobs().find(j=>String(j.id)===String(id));
const key=id=>String(id);
const persist=()=>Q()?.persist?.();
const BASE=0.14,CRUISE=60,ACCEL=0.72,BRAKE=1.75,EMERGENCY=3.8;
function root(){const s=N.state();if(!s)return null;if(!s.trainDriving46||typeof s.trainDriving46!=='object')s.trainDriving46={version:1,units:{},events:[]};
 const x=s.trainDriving46;x.version=1;x.units=x.units&&typeof x.units==='object'?x.units:{};x.events=Array.isArray(x.events)?x.events:[];return x;}
function state(id){const r=root();if(!r)return null;const k=key(id);if(!r.units[k])r.units[k]={mode:'auto',throttle:0,brake:0,speed:0,limit:80,stationDwell:0,stationStops:0,overspeedEvents:0,safetyInterventions:0,hornCount:0,lastPosition:0,updatedAt:0};
 const d=r.units[k];d.mode=d.mode==='manual'?'manual':'auto';d.throttle=clamp(num(d.throttle),0,100);d.brake=clamp(num(d.brake),0,100);d.speed=clamp(num(d.speed),0,120);d.limit=clamp(num(d.limit,80),0,100);d.stationDwell=Math.max(0,num(d.stationDwell));d.lastPosition=Math.max(0,num(d.lastPosition));return d;}
function event(message){const r=root();if(!r)return;r.events.unshift({time:Math.round(num(N.state()?.traffic45?.simClock)/10)/10,message:String(message).slice(0,120)});r.events=r.events.slice(0,40);}
function nextTrain(){const id=T.state()?.selectedId;return find(id)||jobs()[0]||null;}
function signal(j){return T.aspectFor(j);}
function limitFor(j){const n=j?.inland?.network,path=n?.path||[];if(!path.length)return {limit:0,reason:'No active path'};
 let limit=80,reason='Open line',at=Math.max(0,Math.floor(num(n.position))),remaining=path.length-1-num(n.position),s=N.state();
 if(remaining<12){limit=35;reason='Terminal approach';}
 if(remaining<5){limit=25;reason='Station stopping zone';}
 const next=path.slice(at,at+4);
 if(next.some(k=>s.crossings?.includes(k))&&limit>45){limit=45;reason='Level crossing';}
 if(next.some(k=>s.junctions?.includes(k))&&limit>45){limit=45;reason='Junction / points';}
 if(next.some(k=>s.signals?.includes(k))&&limit>55){limit=55;reason='Signal approach';}
 const p=(k)=>String(k||'0,0').split(',').map(Number);
 if(at+2<path.length){const a=p(path[at]),b=p(path[at+1]),c=p(path[at+2]);if((b[0]-a[0])!==(c[0]-b[0])||(b[1]-a[1])!==(c[1]-b[1]))if(limit>45){limit=45;reason='Track curve';}}
 const directional=N.blockedDirectionalSignal?.(n);if(directional)return {limit:0,reason:'Red directional signal at '+directional};
 const aspect=signal(j);if(aspect.color==='yellow'&&limit>35){limit=35;reason='Caution signal';}
 if(aspect.color==='red')return {limit:0,reason:aspect.message};
 if(n.broken)return {limit:0,reason:n.faultMessage||'Locomotive failure'};
 return {limit,reason};}
function setMode(id,mode){const j=find(id);if(!j)return {ok:false,reason:'Select an active freight train'};
 if(!['auto','manual'].includes(mode))return {ok:false,reason:'Unknown driving mode'};
 const d=state(id);if(d.mode===mode)return {ok:true};
 d.mode=mode;d.throttle=mode==='manual'?0:d.throttle;d.brake=0;d.stationDwell=0;d.dwellStarted=false;
 if(mode==='manual'&&j.inland.network.stage==='moving'&&d.speed<1)d.speed=35;
 event(`Train #${id}: ${mode==='manual'?'driver takeover':'automatic driving enabled'}`);persist();return {ok:true};}
function adjust(id,type,value){const j=find(id);if(!j)return {ok:false,reason:'No active train'};const d=state(id);if(d.mode!=='manual')return {ok:false,reason:'Select Manual Driving first'};
 if(!['throttle','brake'].includes(type))return {ok:false,reason:'Invalid control'};
 d[type]=clamp(Math.round(num(value)/10)*10,0,100);
 // Independent levers. Brake takes priority over traction when both are set.
 persist();return {ok:true};}
function emergencyBrake(id){const j=find(id);if(!j)return {ok:false,reason:'No active train'};const d=state(id);if(d.mode!=='manual')return {ok:false,reason:'Select Manual Driving first'};
 d.brake=100;d.throttle=0;event(`Train #${id}: emergency brake applied`);persist();return {ok:true};}
function horn(id){const j=find(id);if(!j)return {ok:false,reason:'No active train'};state(id).hornCount++;event(`Train #${id}: horn`);
 // Original synthesized horn, subject to the existing optional game audio setting.
 if(window.DocklineGraphics?.prefs?.().audio){try{const C=window.AudioContext||window.webkitAudioContext;if(C){const ctx=new C(),volume=ctx.createGain();volume.gain.setValueAtTime(.0001,ctx.currentTime);volume.gain.exponentialRampToValueAtTime(.08,ctx.currentTime+.06);volume.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+.6);volume.connect(ctx.destination);for(const hz of [175,233]){const osc=ctx.createOscillator();osc.type='sawtooth';osc.frequency.value=hz;osc.connect(volume);osc.start();osc.stop(ctx.currentTime+.62);}setTimeout(()=>ctx.close(),950);}}catch(_){}}
 persist();return {ok:true};}
function trainStatus(id){const j=find(id),d=j?state(id):null;if(!j)return null;const l=limitFor(j);
 return {mode:d.mode,speed:Math.round(d.speed*10)/10,limit:l.limit,reason:l.reason,throttle:d.throttle,brake:d.brake,dwell:Math.ceil(d.stationDwell),stops:d.stationStops,violations:d.overspeedEvents,interventions:d.safetyInterventions,position:num(j.inland.network.position),stage:j.inland.network.stage};}
const originalAdvance=N.advance;
function advance(j,dt){const n=j?.inland?.network;if(!n)return originalAdvance(j,dt);const d=state(j.id),delta=clamp(num(dt),0,900);
 if(d.mode==='auto'){
  const start=num(n.position),stage=n.stage,r=originalAdvance(j,dt);
  if(stage==='moving'&&n.stage==='moving'&&delta>0){const measured=Math.max(0,num(n.position)-start);d.speed=clamp(measured/delta/BASE*CRUISE,0,100);}else if(n.stage!=='moving')d.speed=0;
  d.lastPosition=num(n.position);d.limit=limitFor(j).limit;return r;
 }
 // Queue departure, yard loading, customs, and final-mile handling stay under the original logistics engine.
 if(n.stage!=='moving'){
  d.speed=0;d.lastPosition=num(n.position);
  // Prevent a large queue tick from granting clearance AND advancing hundreds of meters before driver takes control.
  if(n.stage==='queue')return originalAdvance(j,Math.min(delta,Math.max(0,num(n.departureWait))+0.001));
  return originalAdvance(j,dt);
 }
 if(T.state()?.stops?.[key(j.id)]?.active||n.broken){d.speed=0;d.limit=0;return false;}
 // Fail-safe checks execute via the original engine, including dispatch route locks and equipment faults.
 // Do not use its position integrator when the player has no throttle.
 const route=n.path||[],end=Math.max(0,route.length-1);
 if(!route.length)return originalAdvance(j,dt);
 const full=limitFor(j);d.limit=full.limit;
 if(full.limit===0){d.speed=0;d.safetyInterventions+=d.lastSignalStop===full.reason?0:1;d.lastSignalStop=full.reason;n.faultMessage=full.reason;return false;}
 d.lastSignalStop='';
 if(num(n.position)>=end-.085){
  d.speed=0;d.throttle=0;d.brake=Math.max(d.brake,30);
  if(!d.dwellStarted){d.dwellStarted=true;d.stationDwell=14;d.stationStops++;event(`Train #${j.id}: stopped at destination platform`);}
  d.stationDwell=Math.max(0,d.stationDwell-delta);
  if(d.stationDwell>0)return false;
  // Let the original national-rail transition to unloading/receiving and preserve financial settlement.
  const r=originalAdvance(j,Math.max(2,0.12/BASE));d.speed=0;return r;
 }
 let left=delta,steps=0,finished=false;
 while(left>0&&steps++<550&&n.stage==='moving'){
  const h=Math.min(2,left);left-=h;
  const now=limitFor(j);d.limit=now.limit;
  if(now.limit===0){d.speed=0;d.safetyInterventions++;n.faultMessage=now.reason;break;}
  const remain=Math.max(0,end-num(n.position));
  // Required terminal stop: physically decelerate toward the end instead of teleporting into unloading.
  const stoppingDistance=d.speed*d.speed/(2*EMERGENCY)*(BASE/CRUISE);
  const terminalBrake=remain<Math.max(0.4,stoppingDistance+0.32);
  const platformCreep=remain<0.85&&d.speed<=7&&d.throttle>0&&d.brake===0;
  const overspeed=d.speed>now.limit;
  const traction=d.brake>0?0:(d.throttle/100)*ACCEL;
  const decel=terminalBrake&&!platformCreep?EMERGENCY:d.brake/100*BRAKE;
  let nextSpeed=clamp(d.speed+(traction-decel)*h,0,100);
  if(platformCreep)nextSpeed=Math.min(7,nextSpeed);
  if(overspeed){nextSpeed=Math.max(0,d.speed-Math.max(BRAKE,EMERGENCY*.7)*h);if(!d.overLimit){d.overspeedEvents++;event(`Train #${j.id}: speed protection applied (${now.limit} km/h)`);}d.overLimit=true;}
  else d.overLimit=false;
  if(nextSpeed>now.limit)nextSpeed=now.limit;
  let requestedTiles=(d.speed+nextSpeed)/2/CRUISE*BASE*h;
  // Limit the approach to within 0.08 tile of the terminal before measured platform dwell.
  requestedTiles=Math.max(0,Math.min(requestedTiles,Math.max(0,remain-.08)));
  const previous=num(n.position);d.speed=nextSpeed;
  if(requestedTiles>0){
   const effectiveTime=Math.min(15,requestedTiles/(BASE+((N.state()?.signals?.length||0)>0?0.015:0)));
   finished=originalAdvance(j,effectiveTime);
   if(n.stage!=='moving')break;
   if(num(n.position)<previous)n.position=previous;
   d.lastPosition=num(n.position);
   if(n.faultMessage&&/track|signal|authority|closed|occupied|wear|requires|failure|driver/i.test(n.faultMessage)){d.speed=0;break;}
  }
  if(end-num(n.position)<=.085){d.speed=0;d.throttle=0;break;}
  // Max time step guard: normal control tick is short; expensive pathological ticks should remain bounded.
 }
 return finished;
}
N.advance=advance;
function controls(j){const d=state(j.id),n=j.inland.network,limit=limitFor(j),manual=d.mode==='manual',halt=!!T.state()?.stops?.[key(j.id)]?.active;
 const reading=Math.round(d.speed),speedPct=clamp(reading,0,100);
 return `<section class="rail46-cab" aria-label="Interactive locomotive driving controls" data-rail46-service="${safely(j.id)}">
 <div class="rail46-title"><div><span class="rail46-eyebrow">DOCKLINE TRAIN SIMULATOR v6.48</span><h4>🎛 Locomotive driving console · #${safely(j.id)}</h4></div><div class="rail46-drive-badge ${manual?'is-manual':'is-auto'}">${manual?'● MANUAL DRIVER':'● AUTOPILOT'}</div></div>
 <div class="rail46-instruments"><div class="rail46-speed" style="--v:${speedPct}%"><span>SPEEDOMETER</span><strong>${reading}</strong><small>km/h · simulated</small></div>
 <div class="rail46-gauge"><small>TRACK SPEED LIMIT</small><strong>${limit.limit} <em>km/h</em></strong><span>${safely(limit.reason)}</span></div>
 <div class="rail46-gauge"><small>NEXT STATION</small><strong>${Math.max(0,(n.path||[]).length-1-num(n.position)).toFixed(1)} <em>tiles</em></strong><span>${d.stationDwell>0?'Platform dwell: '+Math.ceil(d.stationDwell)+' s':safely(n.stage)}</span></div>
 <div class="rail46-gauge"><small>OPERATION</small><strong>${halt?'STOPPED':manual?'DRIVER':'AUTOMATIC'}</strong><span>Station stops ${d.stationStops} · safety interventions ${d.safetyInterventions}</span></div></div>
 <div class="rail46-modes"><button type="button" data-rail46-mode="manual" class="${manual?'selected':''}">🎮 Take controls</button><button type="button" data-rail46-mode="auto" class="${!manual?'selected':''}">🤖 Automatic driving</button><button type="button" data-rail46-horn="1">📣 Horn</button></div>
 <div class="rail46-levers"><label>Throttle · ${d.throttle}%<input type="range" min="0" max="100" step="10" value="${d.throttle}" data-rail46-lever="throttle" ${manual?'':'disabled'}/></label><label>Service brake · ${d.brake}%<input type="range" min="0" max="100" step="10" value="${d.brake}" data-rail46-lever="brake" ${manual?'':'disabled'}/></label><button type="button" class="rail46-emergency" data-rail46-emergency="1" ${manual?'':'disabled'}>⛔ Full brake</button></div>
 <div class="rail46-tip">${manual?'Keyboard: W / ↑ throttle · S / ↓ brake · Space full brake · H horn · A autopilot.':'Autopilot is managing train motion. Take controls to drive using the live route.'} Red signals, route locks, track faults and dispatcher emergency stops override driving input.</div>
 </section>`;}
function bindUI(container,refresh){container.querySelectorAll('[data-rail46-mode]').forEach(b=>b.addEventListener('click',()=>{const section=b.closest('[data-rail46-service]'),id=section?.dataset.rail46Service,r=setMode(id,b.dataset.rail46Mode);if(!r.ok)window.alert?.(r.reason);refresh();}));
 container.querySelectorAll('[data-rail46-lever]').forEach(x=>x.addEventListener('change',()=>{const id=x.closest('[data-rail46-service]')?.dataset.rail46Service,r=adjust(id,x.dataset.rail46Lever,x.value);if(!r.ok)window.alert?.(r.reason);refresh();}));
 container.querySelectorAll('[data-rail46-emergency]').forEach(b=>b.addEventListener('click',()=>{const id=b.closest('[data-rail46-service]')?.dataset.rail46Service,r=emergencyBrake(id);if(!r.ok)window.alert?.(r.reason);refresh();}));
 container.querySelectorAll('[data-rail46-horn]').forEach(b=>b.addEventListener('click',()=>{const id=b.closest('[data-rail46-service]')?.dataset.rail46Service;horn(id);refresh();}));}
document.addEventListener('keydown',e=>{
 const overlay=document.getElementById('railTrafficOverlay');if(!overlay||overlay.hidden||T.state()?.visualMode!=='train'||e.altKey||e.ctrlKey||e.metaKey)return;
 if(['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName)||e.target?.isContentEditable)return;
 const j=nextTrain();if(!j)return;const d=state(j.id),code=e.code;
 if(!['KeyW','KeyS','ArrowUp','ArrowDown','Space','KeyH','KeyA'].includes(code))return;
 e.preventDefault();if(code==='KeyA'){setMode(j.id,d.mode==='manual'?'auto':'manual');T.renderOverlay();return;}
 if(code==='KeyH'){horn(j.id);return;}
 if(d.mode!=='manual')return;
 if(code==='KeyW'||code==='ArrowUp')adjust(j.id,'throttle',d.throttle+10);
 if(code==='KeyS'||code==='ArrowDown')adjust(j.id,'brake',d.brake+10);
 if(code==='Space')emergencyBrake(j.id);
 T.renderOverlay();
});
window.DocklineRailDriving={root,state,jobs,find,nextTrain,limitFor,trainStatus,setMode,adjust,emergencyBrake,horn,advance,controls,bindUI};
})();

