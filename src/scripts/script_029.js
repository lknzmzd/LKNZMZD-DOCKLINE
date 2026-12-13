
/* Dockline v6.47 — Live railway traffic control. All rolling stock and cargo remain
 * owned by the v6.40–44 national rail and global trade modules; this layer adds
 * operational constraints and a live signalling/dispatch visualization. */
(()=>{'use strict';
const N=window.DocklineNationalRail,D=window.DocklineDispatch,G=()=>window.DocklineGlobal,W=()=>window.DocklineWorld,Q=()=>window.DocklineQA;
if(!N||!D)return;
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const services=()=>D.live().filter(j=>j.inland?.network);
const find=id=>services().find(j=>String(j.id)===String(id));
const current=()=>W()?.read()?.hours||0;
const persist=()=>Q()?.persist?.();
const F=(n,d=0)=>Number.isFinite(+n)?+n:d;
const SHIFT={flexible:[0,24],early:[6,14],late:[14,22],night:[22,30]};
function state(){const s=N.state();if(!s)return null;
 if(!s.traffic45||typeof s.traffic45!=='object')s.traffic45={version:1,signalMode:'automatic',headway:28,approachLimit:45,simClock:0,lastDeparture:{},stops:{},driverShifts:{},recoveryEvents:[],events:[],holds:0,emergencies:0,lateDepartures:0,selectedId:'',scheduleMode:'balanced',visualMode:'diagram',cameraView:'trackside'};
 const t=s.traffic45;t.version=1;t.signalMode=['automatic','caution','manual'].includes(t.signalMode)?t.signalMode:'automatic';t.headway=Math.min(120,Math.max(0,F(t.headway,28)));t.approachLimit=Math.min(100,Math.max(25,F(t.approachLimit,45)));t.simClock=Math.max(0,F(t.simClock));t.lastDeparture=t.lastDeparture&&typeof t.lastDeparture==='object'?t.lastDeparture:{};t.stops=t.stops&&typeof t.stops==='object'?t.stops:{};t.driverShifts=t.driverShifts&&typeof t.driverShifts==='object'?t.driverShifts:{};t.events=Array.isArray(t.events)?t.events:[];t.holds=F(t.holds);t.emergencies=F(t.emergencies);t.lateDepartures=F(t.lateDepartures);t.scheduleMode=['balanced','express','first-come'].includes(t.scheduleMode)?t.scheduleMode:'balanced';t.visualMode=['diagram','train'].includes(t.visualMode)?t.visualMode:'diagram';t.cameraView=['trackside','cab'].includes(t.cameraView)?t.cameraView:'trackside';return t;}
function record(message){const t=state();t.events.unshift({hour:Math.round(current()*10)/10,text:String(message).slice(0,175)});t.events=t.events.slice(0,36);}
function driverFor(j){const d=D.state(),a=d?.authorities?.[String(j.id)];return a?.driverId?d.drivers.find(x=>+x.id===+a.driverId):null;}
function shiftFor(id){return state().driverShifts[String(id)]||{shift:'flexible',duty:0,rest:0};}
function working(id){const v=shiftFor(id),hour=(current()%24+24)%24,range=SHIFT[v.shift]||SHIFT.flexible;return v.shift==='flexible'||(range[1]<=24?hour>=range[0]&&hour<range[1]:hour>=range[0]||hour<range[1]-24);}
function setShift(id,shift){const driver=D.driver(id);if(!driver)return {ok:false,reason:'Select an existing driver'};if(!SHIFT[shift])return {ok:false,reason:'Unknown driver shift'};
 if(services().some(j=>j.inland.network.stage==='moving'&&+driverFor(j)?.id===+id))return {ok:false,reason:'Reassign this driver after the train has stopped safely'};
 const t=state();t.driverShifts[String(id)]={...shiftFor(id),shift};record(`${driver.name}: ${shift} shift assigned`);persist();return {ok:true};}
function setPolicy(key,val){const t=state();if(key==='signalMode'&&['automatic','caution','manual'].includes(val))t[key]=val;
 else if(key==='scheduleMode'&&['balanced','express','first-come'].includes(val))t[key]=val;
 else if(key==='headway'&&[0,15,28,45,60].includes(+val))t[key]=+val;
 else if(key==='approachLimit'&&[25,45,65,100].includes(+val))t[key]=+val;
 else return {ok:false,reason:'Invalid signalling or timetable policy'};
 record(`Dispatch configuration: ${key} ${t[key]}`);persist();return {ok:true};}
function stop(id,reason='Dispatcher emergency stop'){const t=state(),j=find(id);if(!j)return {ok:false,reason:'Train is not in service'};const n=j.inland.network;
 if(!['moving','queue','loading'].includes(n.stage))return {ok:false,reason:'Train is not in an active movement stage'};
 if(t.stops[String(id)]?.active)return {ok:false,reason:'Emergency stop already active'};
 t.stops[String(id)]={active:true,reason:String(reason),since:t.simClock,position:F(n.position),driverId:driverFor(j)?.id||null};t.emergencies++;n.faultMessage='EMERGENCY STOP — '+reason;record(`TRAIN #${id} emergency stop at tile ${Math.floor(n.position||0)}`);persist();return {ok:true};}
function stopAll(){const jobs=services().filter(j=>['moving','queue','loading'].includes(j.inland.network.stage));let count=0;for(const j of jobs)if(stop(j.id,'Network-wide emergency stop').ok)count++;return count?{ok:true,count}:{ok:false,reason:'No active trains to stop'};}
function restart(id){const j=find(id),t=state(),entry=t.stops[String(id)];if(!j||!entry?.active)return {ok:false,reason:'No active emergency stop for that train'};
 const n=j.inland.network,s=N.state();if(n.broken||s.faults.some(x=>n.path.slice(Math.floor(n.position||0),Math.ceil((n.position||0)+7)).includes(x.tile)))return {ok:false,reason:'Repair the train or track before releasing the emergency stop'};
 const d=driverFor(j);if(D.state().mode==='manual'&&(!D.state().authorities[String(id)]||D.routeHeld(id)))return {ok:false,reason:'Reinstate driver and valid movement authority before restarting'};
 if(d&&!working(d.id))return {ok:false,reason:'Assigned driver is off shift; arrange crew relief or overtime'};
 entry.active=false;entry.clearedAt=t.simClock;n.faultMessage='';record(`TRAIN #${id} emergency stop released by dispatcher`);persist();return {ok:true};}
function relieve(id,newDriverId){const j=find(id),d=D.driver(newDriverId),t=state();if(!j||!d?.qualified)return {ok:false,reason:'Choose an active train and qualified replacement driver'};
 const n=j.inland.network;if(!['moving','queue'].includes(n.stage))return {ok:false,reason:'Crew relief requires a train at a signal or stopped on the line'};
 if(n.stage==='moving'&&!t.stops[String(id)]?.active)return {ok:false,reason:'Apply emergency stop before a mid-route crew change'};
 if(!working(d.id))return {ok:false,reason:'Replacement driver is off shift'};
 if(services().some(other=>other.id!==j.id&&+driverFor(other)?.id===+d.id&&['moving','queue'].includes(other.inland.network.stage)))return {ok:false,reason:'Replacement driver is assigned to another train'};
 const a=D.state()?.authorities[String(id)];if(!a||a.status!=='cleared')return {ok:false,reason:'The train has no active dispatch authority'};
 const former=a.driverId;a.driverId=d.id;record(`Train #${id} crew relief: driver ${former||'unassigned'} → ${d.name}`);persist();return {ok:true};}
function key(j){const n=j.inland.network;return n.path?.[0]||'';}
function priority(j){if(state().scheduleMode==='first-come')return 1;
 if(state().scheduleMode==='balanced'&&F(j.inland.network.blocked)>300)return 0;
 const p=j.inland.network.timetable||N.state().timetable;
 return p==='express'?0:p==='economy'?2:1;}
function queueHold(j,dt=0){const n=j.inland.network,t=state();if(n.stage!=='queue'||F(n.departureWait)>0)return '';
 const dep=key(j);const last=t.lastDeparture[dep];if(last){last.remaining=Math.max(0,F(last.remaining,t.headway)-Math.max(0,F(dt)));if(last.remaining>0)return `Departure separation: ${Math.ceil(last.remaining)} s`;}
 const competing=services().filter(x=>x.id!==j.id&&x.inland.network.stage==='queue'&&F(x.inland.network.departureWait)<=0&&key(x)===dep);
 if(competing.some(x=>priority(x)<priority(j)||(priority(x)===priority(j)&&String(x.id)<String(j.id))))return 'Timetable conflict: higher-priority service ahead';
 if(t.signalMode==='manual'&&D.state().mode!=='manual')return 'Automatic signal policy disabled — enable Manual Dispatch';
 return '';
}
function blocks(path){return D.routeSections(path||[]);}
function aspectFor(j){const n=j.inland.network,t=state(),idx=Math.min(n.path.length-1,Math.max(0,Math.floor(F(n.position))));
 const sec=blocks(n.path),bi=Math.max(0,sec.findIndex(s=>s.includes(n.path[idx])));const near=sec.slice(bi,bi+2).flat();
 if(t.stops[String(j.id)]?.active)return {color:'red',message:'Emergency stop'};
 if(n.broken||N.state().faults.some(f=>near.includes(f.tile)))return {color:'red',message:'Track or traction fault'};
 const collisions=services().filter(other=>other.id!==j.id&&other.inland.network.stage==='moving');
 const occupied=collisions.some(other=>{const on=other.inland.network,oi=Math.min(on.path.length-1,Math.floor(F(on.position)));const theirs=blocks(on.path).find(s=>s.includes(on.path[oi]))||[];
 const common=near.some(k=>theirs.includes(k));return common&&!near.filter(k=>theirs.includes(k)).every(k=>N.state().doubleTracks.includes(k)&&N.preferredLane(n.path)!==N.preferredLane(on.path));});
 if(occupied)return {color:'red',message:'Protected block occupied'};
 if(D.state().mode==='manual'&&D.routeHeld(j.id))return {color:'red',message:'Movement authority required'};
 const next=sec[bi+1]||[];if(next.some(k=>N.state().signals.includes(k)))return {color:'yellow',message:'Approach signal — caution'};
 return {color:'green',message:'Proceed'};
}
function trainRemaining(j){const n=j.inland.network;return Math.max(0,(n.path?.length||1)-1-F(n.position));}
const originalAdvance=N.advance,originalTick=N.tick,originalPanel=N.panel,originalBind=N.bind;
function advance(j,dt){const n=j?.inland?.network;if(!n)return originalAdvance(j,dt);const t=state(),entry=t.stops[String(j.id)];
 if(entry?.active){n.faultMessage='EMERGENCY STOP — '+entry.reason;t.holds++;return false;}
 if(n.stage==='moving'){
  const drv=driverFor(j);if(drv&&!working(drv.id)){stop(j.id,'Driver shift ended — crew relief required');t.holds++;return false;}
 }
 if(n.stage==='queue'){
  const drv=driverFor(j);if(D.state().mode==='manual'&&drv&&!working(drv.id)){n.faultMessage='Driver off shift';t.holds++;return false;}
  const hold=queueHold(j,dt);if(hold){n.faultMessage=hold;t.holds++;return false;}
 }
 const stage=n.stage,old=F(n.position),remain=trainRemaining(j),approach=n.stage==='moving'&&remain<=12;
 // 2.5D movement model: slow the simulation's actual position advancement near a terminal.
 const signal=aspectFor(j);const caution=t.signalMode==='caution'&&signal.color==='yellow';const factor=approach?Math.min(t.approachLimit/100,caution?.5:1):(caution?.65:1);
 const result=originalAdvance(j,Math.max(0,F(dt))*factor);
 if(stage==='queue'&&n.stage==='moving'){t.lastDeparture[key(j)]={time:t.simClock,id:j.id,remaining:t.headway};record(`Train #${j.id} departed · ${n.timetable||'standard'} · ${n.wagonIds?.length||0} wagons`);}
 if(n.stage==='moving'&&F(n.position)<old)n.position=old;
 if(n.stage==='moving'&&approach)n.approachSpeed=factor;
 if(n.stage==='complete'&&entry?.active)entry.active=false;
 return result;
}
function tick(dt){const t=state(),elapsed=Math.min(900,Math.max(0,F(dt)));
 t.simClock+=elapsed;originalTick(dt);
 for(const j of services()){
  const n=j.inland.network;if(!n||!['moving','queue'].includes(n.stage))continue;
  const drv=driverFor(j);if(drv&&n.stage==='moving'){
   const v=shiftFor(drv.id);v.duty=F(v.duty)+elapsed/3600;t.driverShifts[String(drv.id)]=v;
  }
 }
 const overlay=document.getElementById('railTrafficOverlay');if(overlay&&!overlay.hidden&&t.simClock-(F(t.lastRender))>2){t.lastRender=t.simClock;renderOverlay();}
}
function setSelect(id){if(id&&find(id)){state().selectedId=String(id);persist();return {ok:true}}return {ok:false,reason:'Select an active service'};}
function svg(){const jobs=services().slice(0,8),s=N.state(),selected=find(state().selectedId)||jobs[0];const width=1050,base=55,rowH=46;
 let parts=[`<svg viewBox="0 0 ${width} ${Math.max(180,base+jobs.length*rowH+24)}" class="rail45-svg" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live railway signalling diagram with train positions and protected block indicators">`];
 if(!jobs.length)parts.push('<text x="26" y="75" fill="#a9bac8" font-size="18">No active national rail trains. Book freight in Global Trade.</text>');
 jobs.forEach((j,i)=>{const n=j.inland.network,path=n.path||[],y=base+i*rowH,at=F(n.position),percent=Math.min(1,at/Math.max(1,path.length-1)),x=185+percent*760,signal=aspectFor(j),isSelected=j.id===selected?.id;
 parts.push(`<text x="12" y="${y+5}" fill="${isSelected?'#d6f98c':'#aabecd'}" font-size="13" font-weight="700">#${safe(j.id)} ${safe(j.kind)}</text><line x1="185" y1="${y}" x2="945" y2="${y}" stroke="#547181" stroke-width="5" stroke-linecap="round"/>`);
 const sections=blocks(path),last=path.length;let total=0;sections.forEach((part,k)=>{total+=part.length;const bx=185+760*total/Math.max(1,last);const occupied=services().some(other=>other.id!==j.id&&other.inland.network.stage==='moving'&&part.includes(other.inland.network.path[Math.min(other.inland.network.path.length-1,Math.floor(F(other.inland.network.position)))]));
 parts.push(`<line x1="${bx.toFixed(1)}" y1="${y-11}" x2="${bx.toFixed(1)}" y2="${y+11}" stroke="${occupied?'#fe7b70':'#64d8ca'}" stroke-width="2"/><text x="${Math.max(190,bx-21).toFixed(1)}" y="${y-15}" fill="#8caaad" font-size="9">B${k+1}</text>`);});
 parts.push(`<circle cx="${x.toFixed(1)}" cy="${y}" r="9" fill="${signal.color==='green'?'#a4e37d':signal.color==='yellow'?'#f4c16d':'#f47672'}" stroke="#12232d" stroke-width="3"/>`);
 parts.push(`<text x="968" y="${y+5}" font-size="12" fill="#f0f5f6">${safe(Math.round(percent*100))}%</text>`);
 });
 parts.push('</svg>');return parts.join('');}

/* The train camera follows actual manifest path/position. No fictional route or cargo is generated. */
function trainView(j,camera='trackside'){
 if(!j)return `<div class="rail45-train-empty"><div class="rail45-train-icon">🚆</div><strong>No train to watch</strong><p>Commission a railway terminal, connect track to a port and book a National Railway shipment in Global Trade. Then select its train here.</p></div>`;
 const n=j.inland.network,path=n.path||[],pos=Math.max(0,Math.min(path.length-1,F(n.position))),s=N.state(),stop=state().stops[String(j.id)]?.active;
 const aspect=aspectFor(j),signalColor=aspect.color==='green'?'#b9ed86':aspect.color==='yellow'?'#ffd17c':'#ff7777';
 const loco=s.locomotives.find(x=>+x.id===+n.locomotiveId),wagons=Math.min(10,(n.wagonIds||[]).length),pct=Math.round(pos/Math.max(1,path.length-1)*100);
 const location=path[Math.min(path.length-1,Math.floor(pos))]||'0,0';
 const note=`TRAIN #${safe(j.id)} · ${safe(loco?.label||'Awaiting locomotive')} · ${safe(n.stage.toUpperCase())}`;
 const metrics=`<div class="rail45-train-stats"><span>Route <b>${pct}%</b></span><span>Track tile <b>${Math.floor(pos)+1} / ${path.length}</b></span><span>Cargo <b>${F(j.qty)} units</b></span><span>Wagons <b>${wagons}</b></span><span>Signal <b style="color:${signalColor}">${safe(aspect.color.toUpperCase())}</b></span><span>Movement <b>${stop?'EMERGENCY STOP':safe(n.stage.toUpperCase())}</b></span></div>`;
 const parse=k=>String(k||'0,0').split(',').map(x=>F(x));
 const pxy=i=>parse(path[Math.max(0,Math.min(path.length-1,i))]);
 const a=pxy(Math.floor(pos)),b=pxy(Math.min(path.length-1,Math.floor(pos)+1)),fraction=pos-Math.floor(pos),px=a[0]+(b[0]-a[0])*fraction,py=a[1]+(b[1]-a[1])*fraction;
 const last=pxy(Math.max(0,Math.floor(pos)-1)),next=pxy(Math.min(path.length-1,Math.floor(pos)+2));
 const angle=Math.atan2(next[1]-last[1],next[0]-last[0]);
 let scene='';
 if(camera==='cab'){
   const ties=Array.from({length:17},(_,i)=>{const t=(i+((pos%1)+1)%1)/17,y=158+220*t*t,half=10+174*t*t;return `<line x1="${550-half}" y1="${y}" x2="${550+half}" y2="${y}" stroke="#baa68e" stroke-width="${1+9*t}" opacity="${.5+.5*t}"/>`;}).join('');
   const signalX=733,signalY=190;
   scene=`<defs><linearGradient id="rail45Sky" x2="0" y2="1"><stop stop-color="#173750"/><stop offset="1" stop-color="#7b9a92"/></linearGradient><linearGradient id="rail45Ground" x2="0" y2="1"><stop stop-color="#385d51"/><stop offset="1" stop-color="#152f30"/></linearGradient></defs>
   <rect width="1100" height="430" fill="url(#rail45Sky)"/><path d="M0 168L110 119 240 158 395 117 510 158 610 142 744 119 855 153 964 130 1100 151V255H0Z" fill="#203d48"/><path d="M0 175H1100V430H0Z" fill="url(#rail45Ground)"/>
   <path d="M538 166L205 430M562 166L895 430" stroke="#c2c9c2" stroke-width="6" fill="none"/><path d="M538 166L205 430M562 166L895 430" stroke="#293a42" stroke-width="2" fill="none"/>${ties}
   <g><path d="M${signalX} ${signalY+40}v-86" stroke="#89999a" stroke-width="8"/><rect x="${signalX-15}" y="${signalY-58}" width="30" height="56" rx="7" fill="#101c25" stroke="#9aacaf"/><circle cx="${signalX}" cy="${signalY-42}" r="9" fill="${signalColor}"/><circle cx="${signalX}" cy="${signalY-17}" r="7" fill="#313f40"/></g>
   <path d="M0 430V359L245 325 282 380 818 380 855 325 1100 359V430Z" fill="#172630" stroke="#5c7882" stroke-width="4"/>
   <circle cx="390" cy="391" r="19" fill="#101b21" stroke="#637d83" stroke-width="4"/><text x="550" y="414" fill="#cce4e2" font-size="15" text-anchor="middle">DRIVER VIEW · LIVE ROUTE</text><circle cx="710" cy="391" r="19" fill="#101b21" stroke="#637d83" stroke-width="4"/>
   <text x="25" y="36" font-size="19" font-weight="700" fill="#edf5ef">${note}</text><text x="25" y="61" font-size="13" fill="#d0e5df">Coordinate ${safe(location)} · ${Math.max(0,Math.floor(path.length-1-pos))} tiles to terminal</text><text x="25" y="89" font-size="14" fill="${signalColor}">● ${safe(aspect.message)}</text>`;
 }else{
   const scale=30,cx=550,cy=217,co=Math.cos(angle),si=Math.sin(angle);
   const transform=(x,y)=>[cx+(x-px)*co*scale+(y-py)*si*scale,cy-(x-px)*si*scale+(y-py)*co*scale];
   let route=[];for(let i=Math.max(0,Math.floor(pos)-22);i<=Math.min(path.length-1,Math.ceil(pos)+22);i++){const pt=pxy(i);route.push(transform(...pt));}
   const poly=route.map(([x,y])=>`${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
   const track=`<polyline points="${poly}" fill="none" stroke="#1e343b" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${poly}" fill="none" stroke="#9c9e92" stroke-width="15" stroke-dasharray="4 12" stroke-linecap="butt" stroke-linejoin="round"/><polyline points="${poly}" fill="none" stroke="#c3d0c4" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${poly}" fill="none" stroke="#314752" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
   const cars=[];for(let i=wagons;i>=0;i--){const cp=Math.max(0,pos-i*.85),aa=pxy(Math.floor(cp)),bb=pxy(Math.min(path.length-1,Math.floor(cp)+1)),ff=cp-Math.floor(cp),[x,y]=transform(aa[0]+(bb[0]-aa[0])*ff,aa[1]+(bb[1]-aa[1])*ff);
    if(x<-80||x>1180||y<-80||y>510)continue;
    cars.push(`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><rect x="-16" y="-10" width="32" height="20" rx="4" fill="${i===0?'#e4c36a':'#569eaf'}" stroke="#152630" stroke-width="3"/>${i===0?'<rect x="6" y="-7" width="8" height="14" rx="2" fill="#b4e9e9"/>':'<rect x="-11" y="-6" width="20" height="12" fill="#d6bd8a"/>'}</g>`);
   }
   const mark=path.slice(Math.max(0,Math.floor(pos)-15),Math.min(path.length,Math.ceil(pos)+15)).map((k,i)=>{if(!s.signals.includes(k))return '';const [x,y]=transform(...parse(k));if(x<0||x>1100||y<0||y>430)return '';return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><line y1="0" y2="-27" stroke="#acb9b0" stroke-width="4"/><circle cy="-29" r="7" fill="${signalColor}" stroke="#172730" stroke-width="3"/></g>`;}).join('');
   const grasses=Array.from({length:25},(_,i)=>{const x=(i*197+31)%1100,y=(i*137+47)%430;return `<path d="M${x} ${y}l-5 -9m5 9l5 -8" stroke="#75986c" stroke-width="2" opacity=".35"/>`;}).join('');
   scene=`<defs><linearGradient id="rail45Yard" x2="0" y2="1"><stop stop-color="#254a46"/><stop offset="1" stop-color="#172d30"/></linearGradient></defs><rect width="1100" height="430" fill="url(#rail45Yard)"/>${grasses}${track}${mark}${cars.join('')}<g fill="#0e2228" stroke="#79caba" stroke-width="1.5"><rect x="12" y="12" width="347" height="61" rx="7"/></g><text x="24" y="36" fill="#ecf4e6" font-size="18" font-weight="700">${note}</text><text x="24" y="58" fill="#a8cfca" font-size="13">Real rail geometry · tile ${safe(location)}</text><rect x="870" y="18" width="210" height="45" rx="8" fill="#10262d" stroke="#4c7377"/><text x="980" y="38" text-anchor="middle" fill="${signalColor}" font-weight="bold" font-size="14">${safe(aspect.color.toUpperCase())} SIGNAL</text><text x="980" y="54" text-anchor="middle" fill="#c1d9d8" font-size="11">${Math.max(0,Math.floor(path.length-1-pos))} tiles remaining</text>`;
 }
 if(window.DocklineRailPhysics){scene=camera==='cab'?window.DocklineRailPhysics.cabScene(j):window.DocklineRailPhysics.tracksideScene(j);}
 if(window.DocklineRail3D?.webglAvailable()){return `<div class="rail45-train-view">${window.DocklineRail3D.view()}${metrics}${window.DocklineRailDriving?.controls(j)||''}${window.DocklineRailPhysics?.instruments(j)||''}<div class="rail45-train-progress"><div style="width:${pct}%"></div></div><p class="rail45-train-caption">Real WebGL 3D railway world. Live train position, track path, switches and signals come from the existing rail engine. Mouse/touch moves the camera; the locomotive's manual and automatic driving still control actual freight movements.</p></div>`;}
 return `<div class="rail45-train-view"><svg class="rail45-train-scene" viewBox="0 0 1100 430" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Train fallback visual">${scene}</svg>${metrics}${window.DocklineRailDriving?.controls(j)||''}${window.DocklineRailPhysics?.instruments(j)||''}</div>`;
}
function switchView(view){const t=state();if(!['diagram','train'].includes(view))return {ok:false,reason:'Unknown display view'};t.visualMode=view;persist();return {ok:true};}
function setCamera(view){const t=state();if(!['trackside','cab'].includes(view))return {ok:false,reason:'Unknown train camera'};t.cameraView=view;persist();return {ok:true};}
function platformBoard(){const s=N.state(),jobs=services(),platforms=s.platforms||[];return platforms.map((p,i)=>{const site=typeof p==='object'?p.id??p.siteId??p.terminal:p;const trains=jobs.filter(j=>String(j.siteId)===String(site));const occupied=trains.filter(j=>['loading','unloading','queue'].includes(j.inland.network.stage));return `<div class="rail45-platform"><strong>Platform ${i+1} · ${safe(N.terminal(site)?.name||'Rail terminal')}</strong><span>${occupied.length?'OCCUPIED · '+occupied.map(j=>'#'+j.id).join(', '):'AVAILABLE'}</span><small>${trains.map(j=>'#'+j.id+' '+j.inland.network.stage).join(' · ')||'No booked freight'}</small></div>`;}).join('')||'<p class="rail45-empty">No station platforms built. Construct one in the Rail Network panel.</p>';}
function rows(){const jobs=services();return jobs.map(j=>{const n=j.inland.network,d=driverFor(j),signal=aspectFor(j),stop=state().stops[String(j.id)]?.active;
 return `<tr><td><button type="button" data-rail45-select="${safe(j.id)}">#${safe(j.id)}</button></td><td>${safe(n.locomotiveId||'—')}</td><td>${safe(n.stage)}</td><td>${Math.round(F(n.position))}/${Math.max(0,n.path.length-1)}</td><td><span class="rail45-aspect ${signal.color}">${safe(signal.message)}</span></td><td>${safe(d?.name||'Auto crew')}</td><td>${stop?'HALTED':safe(n.timetable||'Standard')}</td><td>${stop?`<button data-rail45-resume="${safe(j.id)}">Release stop</button>`:`<button data-rail45-stop="${safe(j.id)}">Emergency stop</button>`}</td></tr>`;}).join('')||'<tr><td colspan="8">No active national-rail freight.</td></tr>';}
function dashboard(full=false){const t=state(),jobs=services(),d=D.state(),drivers=d.drivers||[];const status=j=>j.inland.network.stage;
 const driversUi=drivers.map(dr=>{const sh=shiftFor(dr.id);return `<div class="rail45-driver"><span><strong>${safe(dr.name)}</strong><small>Duty ${F(sh.duty).toFixed(1)}h · ${working(dr.id)?'On shift':'Off shift'}</small></span><select data-rail45-shift="${dr.id}" aria-label="Shift for ${safe(dr.name)}">${Object.keys(SHIFT).map(v=>`<option value="${v}" ${sh.shift===v?'selected':''}>${v==='flexible'?'Flexible 24h':v==='early'?'Early 06–14':v==='late'?'Late 14–22':'Night 22–06'}</option>`).join('')}</select></div>`;}).join('')||'<p>Hire qualified drivers using the v6.44 dispatcher controls.</p>';
 return `<div class="rail45-head"><div><div class="rail45-kicker">DOCKLINE RAILWAY · LIVE OPERATIONS · v6.50</div><h3>🚦 Railway Traffic & Train Driving Center</h3><p>Live train positions, signal aspects, station approaches, crew duties and departure priorities.</p></div><div class="rail45-primary-actions">${full?'<button type="button" id="rail45Close">✕ Close workstation</button>':'<button type="button" id="rail45Open">⛶ Dispatch diagram</button><button type="button" id="rail45Watch">🚆 Watch train</button>'}<button type="button" id="rail45StopAll" class="rail45-danger">EMERGENCY STOP ALL</button></div></div>
 <div class="rail45-metrics"><div><strong>${jobs.filter(j=>status(j)==='moving').length}</strong><span>Moving</span></div><div><strong>${jobs.filter(j=>status(j)==='queue').length}</strong><span>At signal</span></div><div><strong>${Object.values(t.stops).filter(x=>x.active).length}</strong><span>Emergency stops</span></div><div><strong>${t.holds}</strong><span>Safety holds</span></div></div>
 ${full?`<div class="rail45-view-switch" aria-label="Railway display mode"><button type="button" data-rail45-view="diagram" class="${t.visualMode==='diagram'?'selected':''}">🚦 Signalling diagram</button><button type="button" data-rail45-view="train" class="${t.visualMode==='train'?'selected':''}">🌍 3D Railway World</button></div><div class="rail45-camera-controls"><label>Follow train<select id="rail45ViewTrain">${jobs.map(j=>`<option value="${safe(j.id)}" ${String(t.selectedId)===String(j.id)?'selected':''}>Train #${safe(j.id)} · ${safe(j.inland.network.stage)} · ${safe(j.inland.network.locomotiveId||'unassigned')}</option>`).join('')}</select></label>${t.visualMode==='train'&&!window.DocklineRail3D?`<label>Camera<select id="rail45Camera"><option value="trackside" ${t.cameraView==='trackside'?'selected':''}>Trackside follow</option><option value="cab" ${t.cameraView==='cab'?'selected':''}>Driver cab</option></select></label>`:''}</div>`:''}
 <div class="rail45-diagram">${full&&t.visualMode==='train'?trainView(find(t.selectedId)||jobs[0],t.cameraView):svg()}</div>
 <div class="rail45-settings"><label>Signal operation<select data-rail45-policy="signalMode"><option value="automatic" ${t.signalMode==='automatic'?'selected':''}>Automatic block signals</option><option value="caution" ${t.signalMode==='caution'?'selected':''}>Cautious automatic</option><option value="manual" ${t.signalMode==='manual'?'selected':''}>Manual authority only</option></select></label>
 <label>Departure separation<select data-rail45-policy="headway">${[0,15,28,45,60].map(n=>`<option value="${n}" ${t.headway===n?'selected':''}>${n} simulated seconds</option>`).join('')}</select></label>
 <label>Terminal approach speed<select data-rail45-policy="approachLimit">${[25,45,65,100].map(n=>`<option value="${n}" ${t.approachLimit===n?'selected':''}>${n}% of line speed</option>`).join('')}</select></label>
 <label>Dispatch conflict priority<select data-rail45-policy="scheduleMode">${[['balanced','Balanced (Express first)'],['express','Express first'],['first-come','First in queue']].map(([n,label])=>`<option value="${n}" ${t.scheduleMode===n?'selected':''}>${label}</option>`).join('')}</select></label></div>
 <h4>Live departure & position board</h4><div class="rail45-scroll"><table class="rail45-table"><thead><tr><th>Service</th><th>Engine</th><th>Stage</th><th>Position</th><th>Aspect</th><th>Driver</th><th>Schedule</th><th>Control</th></tr></thead><tbody>${rows()}</tbody></table></div>
 <h4>Station platform departure boards</h4><div class="rail45-platforms">${platformBoard()}</div><h4>Driver rosters & duty shifts</h4><div class="rail45-drivers">${driversUi}</div>
 <div class="rail45-relief"><label>Selected service<select id="rail45Manifest">${jobs.map(j=>`<option value="${safe(j.id)}" ${String(t.selectedId)===String(j.id)?'selected':''}>#${safe(j.id)} · ${safe(j.kind)} · ${safe(j.inland.network.stage)}</option>`).join('')}</select></label><label>Replacement driver<select id="rail45ReliefDriver">${drivers.map(dr=>`<option value="${dr.id}">${safe(dr.name)}</option>`).join('')}</select></label><button type="button" id="rail45Relieve" ${jobs.length&&drivers.length?'':'disabled'}>Crew relief at stop</button></div>
 <h4>Dispatch messages</h4><div class="rail45-journal">${t.events.slice(0,8).map(e=>`<div>H${e.hour}: ${safe(e.text)}</div>`).join('')||'<p>No railway operations events yet.</p>'}</div>`;}
function bindUI(root,refresh){if(!root)return;const run=fn=>{const r=fn();if(!r?.ok)window.alert?.(r?.reason||'Rail instruction rejected');refresh();};
 root.querySelectorAll('[data-rail45-policy]').forEach(el=>el.addEventListener('change',()=>run(()=>setPolicy(el.dataset.rail45Policy,el.value))));
 root.querySelectorAll('[data-rail45-shift]').forEach(el=>el.addEventListener('change',()=>run(()=>setShift(+el.dataset.rail45Shift,el.value))));
 root.querySelectorAll('[data-rail45-stop]').forEach(el=>el.addEventListener('click',()=>run(()=>stop(el.dataset.rail45Stop))));
 root.querySelectorAll('[data-rail45-resume]').forEach(el=>el.addEventListener('click',()=>run(()=>restart(el.dataset.rail45Resume))));
 root.querySelectorAll('[data-rail45-select]').forEach(el=>el.addEventListener('click',()=>run(()=>setSelect(el.dataset.rail45Select))));
 root.querySelector('#rail45Relieve')?.addEventListener('click',()=>run(()=>relieve(root.querySelector('#rail45Manifest')?.value,root.querySelector('#rail45ReliefDriver')?.value)));
 root.querySelector('#rail45StopAll')?.addEventListener('click',()=>run(stopAll));
 root.querySelectorAll('[data-rail45-view]').forEach(el=>el.addEventListener('click',()=>run(()=>switchView(el.dataset.rail45View))));
 root.querySelector('#rail45ViewTrain')?.addEventListener('change',e=>run(()=>setSelect(e.target.value)));
 root.querySelector('#rail45Camera')?.addEventListener('change',e=>run(()=>setCamera(e.target.value)));
 root.querySelector('#rail45Open')?.addEventListener('click',()=>openOverlay('diagram'));
 root.querySelector('#rail45Watch')?.addEventListener('click',()=>openOverlay('train'));
 root.querySelector('#rail45Close')?.addEventListener('click',closeOverlay);
 window.DocklineRailDriving?.bindUI(root,refresh);window.DocklineRailPhysics?.bindUI(root,refresh);
}
function renderOverlay(){const root=document.getElementById('railTrafficOverlay');if(!root||root.hidden)return;const pane=root.querySelector('.rail45-body');if(!pane)return;pane.innerHTML=dashboard(true);bindUI(pane,renderOverlay);window.DocklineRail3D?.mount(pane);}
function openOverlay(view){if(['train','diagram'].includes(view))switchView(view);let root=document.getElementById('railTrafficOverlay');if(!root){root=document.createElement('div');root.id='railTrafficOverlay';root.className='rail45-overlay';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Railway traffic control workstation');root.innerHTML='<div class="rail45-window"><div class="rail45-body"></div></div>';document.body.appendChild(root);root.addEventListener('click',e=>{if(e.target===root)closeOverlay();});}
 root.hidden=false;renderOverlay();}
function closeOverlay(){const el=document.getElementById('railTrafficOverlay');if(el)el.hidden=true;window.DocklineRail3D?.detach();window.DocklineRailPhysics?.stopAudio();}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.getElementById('railTrafficOverlay')&&!document.getElementById('railTrafficOverlay').hidden)closeOverlay();});
N.advance=advance;N.tick=tick;N.panel=function(){return originalPanel().replace('National Railway Traffic Control · v6.44','National Railway Traffic Control · v6.50')+`<section class="world-card rail45-panel" id="rail45Panel">${dashboard()}</section>`};
N.bind=function(root,refresh){originalBind(root,refresh);const el=root.querySelector('#rail45Panel');if(el&&el.dataset.bound!=='yes'){el.dataset.bound='yes';bindUI(el,refresh);}};
window.DocklineRailTraffic={state,services,driverFor,shiftFor,working,setShift,setPolicy,stop,restart,stopAll,relieve,aspectFor,queueHold,blocks,svg,trainView,switchView,setCamera,dashboard,openOverlay,closeOverlay,renderOverlay};
})();

