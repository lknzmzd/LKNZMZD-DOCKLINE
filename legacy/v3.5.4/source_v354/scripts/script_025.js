
/* Dockline v6.39 — Inland & Intermodal Rail. Each international cargo manifest
   remains the sole inventory owner. The transport leg never creates cartons or
   recognizes revenue; it only changes the route and records prepaid freight. */
(()=>{'use strict';
const G=()=>window.DocklineGlobal,Q=()=>window.DocklineQA,F=()=>window.DocklineFinance,W=()=>window.DocklineWorld,M=()=>window.DocklineMaritime;
const CASH={terminal:48000,depot:26000,train:62000,truck:14800,siding:18500,crane:12500,signals:9500};
const LABEL={terminal:'Intermodal rail terminal',depot:'Inland container depot',train:'Freight locomotive & wagons',truck:'Dedicated container truck',siding:'Additional rail siding',crane:'Intermodal gantry crane',signals:'Traffic signal upgrade'};
const esc=v=>String(v).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const fmt=n=>'€'+Math.round(Number(n)||0).toLocaleString('en-US');
const day=()=>Math.floor((W()?.read()?.hours||0)/24)+1;
const live=j=>!['delivered','failed','cancelled'].includes(j.status);
const round=n=>Math.round((Number(n)||0)*100)/100;
function state(){const g=G()?.state();if(!g)return null;
 if(!g.inland||typeof g.inland!=='object')g.inland={version:1,terminal:false,depot:false,trains:0,trucks:0,sidings:0,cranes:0,signals:0,schedule:'standard',spent:0,capital:0,completed:0,railTrips:0,roadTrips:0,queued:0,events:[]};
 const s=g.inland;for(const k of ['trains','trucks','sidings','cranes','signals','spent','capital','completed','railTrips','roadTrips','queued'])s[k]=Number.isFinite(Number(s[k]))?Number(s[k]):0;
 s.events=Array.isArray(s.events)?s.events:[];s.schedule=['express','standard','economy'].includes(s.schedule)?s.schedule:'standard';return s;
}
function persist(){Q()?.persist?.();}
function log(msg){const s=state();if(!s)return;s.events.unshift({day:day(),text:String(msg).slice(0,175)});s.events=s.events.slice(0,35);G()?.log?.(msg);}
function slots(){const s=state();return Math.min(Math.max(1,s.trains),1+s.sidings);}
function activeRail(){return G()?.state()?.shipments.filter(j=>live(j)&&j.inland?.mode==='rail'&&j.inland.phase==='rail_transit').length||0;}
function yardUsed(){return G()?.state()?.shipments.filter(j=>live(j)&&j.inland?.mode==='rail'&&j.inland.phase!=='complete').reduce((n,j)=>n+Math.ceil(j.qty/(j.mode==='sea'?10:5)),0)||0;}
function yardCapacity(){return state()?.depot?24+state().sidings*12:0;}
function quote(mode,qty,kind,freightMode="sea",siteId=1){if(mode==='national')return window.DocklineNationalRail?.quote?.(qty,kind,siteId)||{ok:false,reason:'National network unavailable'};const s=state();qty=Number(qty)||0;if(mode==='direct'||mode===undefined||mode===null)return {ok:true,cost:0,mode:'direct'};
 if(!Number.isInteger(qty)||qty<1||qty>100)return {ok:false,reason:'Inland cargo quantity must be 1–100 units'};
 if(mode==='rail'){
  if(!s.terminal||!s.depot||s.trains<1||s.trucks<1)return {ok:false,reason:'Build a rail terminal and depot, then buy a train and a container truck for the final mile'};
  const count=Math.ceil(qty/(freightMode==="air"?5:10));if(yardUsed()+count>yardCapacity())return {ok:false,reason:`Inland depot full (${yardUsed()}/${yardCapacity()} container slots). Complete a delivery or add a siding.`};
  return {ok:true,mode,cost:Math.round(640+qty*7+Math.max(0,3-s.cranes)*22)};
 }
 if(mode==='road'){
  if(s.trucks<1)return {ok:false,reason:'Purchase a container truck for inland road hauling'};
  return {ok:true,mode,cost:Math.round(340+qty*13)};
 }
 return {ok:false,reason:'Unknown inland transport mode'};
}
function invest(kind){const s=state(),cost=CASH[kind];if(!cost)return {ok:false,reason:'Unknown intermodal investment'};
 if(F()?.canInvest?.()===false)return {ok:false,reason:'Receivership prevents investments'};
 if(kind==='terminal'&&s.terminal||kind==='depot'&&s.depot)return {ok:false,reason:'This facility is already constructed'};
 if(['train','siding','crane','signals'].includes(kind)&&(!s.terminal||!s.depot))return {ok:false,reason:'Build the rail terminal and inland depot first'};
 if(kind==='train'&&s.trains>=4||kind==='truck'&&s.trucks>=6||['siding','crane','signals'].includes(kind)&&s[kind==='siding'?'sidings':kind==='crane'?'cranes':'signals']>=3)return {ok:false,reason:'Maximum facility equipment reached'};
 if(!G()?.charge?.(cost,'capex','Intermodal infrastructure: '+LABEL[kind]))return {ok:false,reason:`Need ${fmt(cost)} company cash`};
 if(['terminal','depot'].includes(kind))s[kind]=true;else if(kind==='siding')s.sidings++;else if(kind==='crane')s.cranes++;else if(kind==='signals')s.signals++;else s[kind+'s']++; // train->trains, truck->trucks
 s.capital=round(s.capital+cost);G().state().spent=round(G().state().spent+cost);
 log(`${LABEL[kind]} commissioned for ${fmt(cost)}`);persist();return {ok:true,cost};
}
function setSchedule(x){if(!['express','standard','economy'].includes(x))return {ok:false,reason:'Invalid railway timetable'};state().schedule=x;persist();return {ok:true};}
function updateContainers(j,where,phase){const list=M()?.ensure?.(j)||[];for(const c of list){if(c.location===where&&c.status===phase)continue;c.location=where;c.status=phase;c.history=Array.isArray(c.history)?c.history:[];c.history.push({day:day(),location:where,status:phase});c.history=c.history.slice(-16);}}
function legPlan(j,mode,kind){if(mode==='direct')return null;
 const count=Math.ceil(j.qty/(j.mode==='sea'?10:5)),road=mode==='road';
 return {version:1,mode,side:kind==='export'?'outbound':'inbound',phase:'pending',remaining:0,position:0,containerCount:count,fee:quote(mode,j.qty,kind,j.mode).cost,departurePolicy:state().schedule,entered:day(),completed:false,history:[],slot:false,queued:false};
}
function setPhase(j,p){const x=j.inland;if(!x)return;x.phase=p;x.slot=p==='rail_transit';
 const lane=x.side==='outbound'?'to port':'to warehouse';const loc={
  loading:'Inland warehouse container loading zone',rail_loading:'Inland depot / gantry transfer',rail_queue:'Intermodal rail yard / waiting train slot',rail_transit:`Freight train ${lane}`,rail_unload:'Rail terminal / container discharge',road_loading:'Container truck loading yard',road_transit:`Container truck ${lane}`,final_transfer:x.side==='outbound'?'Port customs entrance':'Warehouse inbound approach',complete:x.side==='outbound'?'Export bonded terminal':'Warehouse receiving approach'
 }[p]||'Inland transport';
 x.history.push({day:day(),phase:p,place:loc});x.history=x.history.slice(-14);updateContainers(j,loc,p);
}
function register(j,mode){const national=mode==='national';if(national)mode='rail';const x=legPlan(j,mode,j.kind);if(!x)return;
 j.inland=x;
 if(j.kind==='export'){j.status='inland_outbound';setPhase(j,x.mode==='rail'?'rail_loading':'road_loading');x.remaining=x.mode==='rail'?30+Math.max(0,x.containerCount*7)-state().cranes*3:22+x.containerCount*4;}
 else{x.phase='awaiting_sea_or_air';x.remaining=0;updateContainers(j,'Bonded overseas loading yard','awaiting_sea_or_air');}
 if(national){window.DocklineNationalRail?.register?.(j);x.fee=window.DocklineNationalRail?.quote?.(j.qty,j.kind,j.siteId)?.cost||x.fee;}
 log(`Manifest #${j.id}: ${national?'national railway':x.mode==='rail'?'rail':'container-truck'} inland leg booked, ${x.containerCount} cargo units · ${fmt(x.fee)}`);
}
function startInbound(j){const x=j.inland;if(!x||x.side!=='inbound'||x.completed)return false;if(x.mode==='national')return window.DocklineNationalRail?.startInbound?.(j)||false;
 j.status='inland_inbound';setPhase(j,x.mode==='rail'?'rail_loading':'road_loading');x.remaining=x.mode==='rail'?30+x.containerCount*7-state().cranes*3:22+x.containerCount*4;return true;}
function advance(j,dt){const x=j.inland;if(!x||x.completed)return true;if(x.mode==='national')return window.DocklineNationalRail?.advance?.(j,dt)||false;let left=Math.min(3600,Math.max(0,Number(dt)||0)),steps=0;
 while(left>0&&steps++<12){if(x.phase==='rail_queue'){
    if(activeRail()>=slots()){if(!x.queued){x.queued=true;state().queued++;}updateContainers(j,'Inland rail yard / congestion queue','rail_queue');return false;}
    if(x.remaining>0){const step=Math.min(left,x.remaining);x.remaining-=step;left-=step;if(x.remaining>0)return false;}
    if(activeRail()>=slots())return false;
    setPhase(j,'rail_transit');x.remaining=Math.round(195*(1-.08*state().signals));continue;
   }
   const n=Math.min(left,Math.max(0,x.remaining));left-=n;x.remaining=Math.max(0,x.remaining-n);if(x.remaining>0)return false;
   if(x.phase==='rail_loading'){
     setPhase(j,'rail_queue');x.remaining=Math.max(14,x.departurePolicy==='express'?24:x.departurePolicy==='economy'?135:73);continue;
   }
   if(x.phase==='rail_transit'){
     setPhase(j,'rail_unload');x.remaining=Math.max(16,28+x.containerCount*7-state().cranes*4);continue;
   }
   if(x.phase==='rail_unload'){
     setPhase(j,'final_transfer');x.remaining=55;continue;
   }
   if(x.phase==='road_loading'){
     setPhase(j,'road_transit');x.remaining=Math.max(45,168+Math.ceil(j.qty/15)*9);continue;
   }
   if(x.phase==='road_transit'){
     setPhase(j,'final_transfer');x.remaining=20;continue;
   }
   if(x.phase==='final_transfer'){
     setPhase(j,'complete');x.completed=true;state().completed++;
     if(x.mode==='rail')state().railTrips++;else state().roadTrips++;
     log(`Manifest #${j.id}: inland ${x.mode} transport complete, ${x.containerCount} tracked cargo unit(s)`);persist();return true;
   }
   return false;
 }
 return x.completed;
}
function outbound(j,dt){if(j.status!=='inland_outbound'||!j.inland)return false;if(advance(j,dt)){j.status='customs';j.remaining=G().MODES[j.mode].clearance;updateContainers(j,'Bonded export terminal / awaiting customs','customs');persist();return true;}return false;}
function inbound(j,dt){if(j.status!=='inland_inbound'||!j.inland)return false;if(advance(j,dt)){j.status='waiting_dock';j.remaining=0;persist();return true;}return false;}
function panel(){const s=state(),g=G()?.state();if(!s||!g)return '';
 const inMotion=g.shipments.filter(j=>live(j)&&j.inland&&!j.inland.completed);const records=g.shipments.filter(j=>j.inland).slice(0,12);
 const bar=(a,b)=>`<div class="world-bar"><span>${esc(a)}</span><strong>${esc(b)}</strong></div>`;
 return `<section class="world-card rail-control" id="railControl"><div class="rail-title"><div><h3>🚆 Inland & Intermodal Rail Network · v6.39</h3><p>Real container transfers from inland depots through rail terminals and container trucks. Cargo retains its original manifest and unique serial IDs.</p></div><span class="rail-live">LIVE INLAND NETWORK</span></div>
 <canvas id="railCanvas" aria-label="Animated freight train, intermodal crane, container terminal and truck with live cargo states"></canvas><button type="button" id="railExpand">⛶ Open cinematic intermodal terminal</button>
 <div class="rail-stats"><div><b>${s.trains}</b><span>Freight trains</span></div><div><b>${s.trucks}</b><span>Container trucks</span></div><div><b>${inMotion.length}</b><span>Active legs</span></div><div><b>${activeRail()}/${slots()}</b><span>Rail traffic</span></div></div>
 ${bar('Intermodal terminal',s.terminal?'Operating':'Not built')}${bar('Dry-port container depot',s.depot?'Operating':'Not built')}${bar('Inland container yard',`${yardUsed()} / ${yardCapacity()} slots`)}${bar('Rail queue events',s.queued)}${bar('Completed rail / truck journeys',`${s.railTrips} / ${s.roadTrips}`)}${bar('Inland freight expenses',fmt(s.spent))}${bar('Capital invested',fmt(s.capital))}
 <label for="railSchedule">Train departure timetable</label><select id="railSchedule"><option value="express" ${s.schedule==='express'?'selected':''}>Express · frequent departures</option><option value="standard" ${s.schedule==='standard'?'selected':''}>Standard · balanced</option><option value="economy" ${s.schedule==='economy'?'selected':''}>Economy · fewer departures</option></select>
 <div class="rail-upgrades">${Object.keys(CASH).map(k=>{const n=k==='terminal'?Number(s.terminal):k==='depot'?Number(s.depot):k==='siding'?s.sidings:k==='crane'?s.cranes:k==='signals'?s.signals:s[k+'s'];return `<button data-rail-buy="${k}" ${((k==='terminal'&&s.terminal)||(k==='depot'&&s.depot)||(k==='train'&&s.trains>=4)||(k==='truck'&&s.trucks>=6)||(k==='siding'&&s.sidings>=3)||(k==='crane'&&s.cranes>=3)||(k==='signals'&&s.signals>=3))?'disabled':''}>${esc(LABEL[k])} · ${fmt(CASH[k])}</button>`;}).join('')}</div>
 <h4>Multimodal container tracing</h4>${records.map(j=>{const x=j.inland;const items=M()?.ensure?.(j)||[];return `<details class="rail-manifest"><summary><b>#${j.id} · ${esc(x.mode.toUpperCase())} · ${esc(j.kind.toUpperCase())}</b> ${esc(j.sku)} × ${j.qty} · ${esc(x.completed?'Completed':x.phase.replaceAll('_',' '))}</summary><p>${items.length} tracked container(s)/air pallets. ${esc(x.side==='outbound'?'Warehouse → port':'Destination terminal → inland warehouse')}</p>${items.map(c=>`<div class="rail-unit"><b>${esc(c.id)}</b><span>${c.units} items · ${esc(c.location)}</span></div>`).join('')}</details>`;}).join('')||'<p>Purchase infrastructure, then select Inland Road or Intermodal Rail when booking an international shipment.</p>'}
 <p class="statement-note">Older direct shipments keep their original routes and timers. Rail and truck movements consume real game time; congestion is controlled by purchased trains and sidings. New transport costs are paid once when booking.</p></section>`;
}
function draw(c,w,h,t){const s=state(),g=G()?.state();if(!s||!g)return;c.save();const k=w/900;c.scale(k,h/265);
 const bg=c.createLinearGradient(0,0,0,265);bg.addColorStop(0,'#0a1824');bg.addColorStop(1,'#142d38');c.fillStyle=bg;c.fillRect(0,0,900,265);
 const rect=(x,y,a,b,color)=>{c.fillStyle=color;c.fillRect(x,y,a,b);};
 const text=(x,y,v,col='#a7d3d0',font='11px monospace')=>{c.fillStyle=col;c.font=font;c.fillText(v,x,y);};
 text(20,27,'DOCKLINE  /  INLAND INTERMODAL OPERATIONS','#d3f8e6','bold 14px monospace');text(20,47,`RAIL TERMINAL ${s.terminal?'ONLINE':'OFFLINE'}   ·   DEPOT ${s.depot?'ONLINE':'OFFLINE'}   ·   YARD ${yardUsed()}/${yardCapacity()}`);
 for(let i=0;i<24;i++){rect(i*41,58+(i%5)*4,28,32,'#17313f');rect(i*41+5,68,3,3,'#315c63');}
 rect(0,128,900,12,'#45606b');rect(0,145,900,3,'#8eaaab');rect(0,195,900,4,'#718892');for(let x=0;x<900;x+=25){rect(x,143,14,4,'#364b53');rect(x,192,16,5,'#364b53');}
 // Containers at an inland transfer yard, quantity linked to real manifests.
 const cargo=g.shipments.filter(j=>j.inland&&live(j)).slice(0,5);const unitCount=cargo.reduce((n,j)=>n+(M()?.ensure?.(j)||[]).length,0);
 for(let i=0;i<Math.min(15,Math.max(3,unitCount));i++){const x=27+(i%8)*48,y=95-Math.floor(i/8)*20;rect(x,y,42,17,['#cc9056','#619b9c','#6684b2','#aa7776'][i%4]);for(let z=4;z<39;z+=6)rect(x+z,y+3,1,11,'rgba(255,255,255,.15)');}
 // Container gantry crane with moving spreader.
 rect(312,65,7,111,'#d6bc89');rect(452,65,7,111,'#d6bc89');rect(292,57,191,9,'#d6bc89');rect(336,73,90,6,'#a3b4a7');const craneX=346+Math.sin(t*.65)*34;rect(craneX,78,2,28+Math.sin(t*.9)*8,'#a7d9c2');rect(craneX-12,111+Math.sin(t*.9)*8,26,5,'#e5c97c');
 const moving=cargo.find(j=>j.inland.phase==='rail_transit')||cargo.find(j=>j.inland.mode==='rail');const active=!!moving&&s.terminal&&s.trains>0;
 const tx=active?((t*30)%1060)-185:503;rect(tx,156,170,33,'#294550');rect(tx+6,161,68,23,'#5f9c90');rect(tx+78,161,70,23,'#cc9d64');rect(tx-20,163,25,26,'#b5c6b9');for(let i=0;i<10;i++)rect(tx-7+i*19,188,8,8,'#0c1d28');
 const truckX=40+Math.sin(t*.7)*18;rect(truckX,213,96,24,'#7a9a9a');rect(truckX+85,219,23,18,'#e1bd79');rect(truckX+5,203,77,14,'#b47f67');for(const x of [truckX+17,truckX+72,truckX+93]){c.beginPath();c.arc(x,239,7,0,7);c.fillStyle='#0b1b24';c.fill();}
 text(18,258,active?'● TRAIN IN SERVICE':'○ FREIGHT TRAIN STANDBY','#9ce5b0');text(580,258,`${inMotionSummary(g)}  /  ${s.completed} DELIVERED`,'#bcd1d3');c.restore();}
function inMotionSummary(g){return g.shipments.filter(j=>live(j)&&j.inland&&!j.inland.completed).length+' ACTIVE LEGS';}
function largeView(){const prev=document.getElementById('docklineRailView');if(prev)prev.remove();
 const el=document.createElement('div');el.id='docklineRailView';el.className='rail-modal';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Intermodal railway cinematic view');
 el.innerHTML=`<div class="rail-modal-head"><div><b>DOCKLINE / INTERMODAL RAIL TERMINAL</b><small>LIVE RAIL + ROAD CARGO TRANSFER · V6.39</small></div><button id="railClose" type="button">✕ Close</button></div><canvas id="railBigCanvas" aria-label="Animated freight train, loading crane and container truck"></canvas><p>Each cargo unit remains attached to its original sea or air shipment. Railway traffic, depot capacity and transportation expenses are linked to actual game operations.</p><div id="railBigManifest"></div>`;
 document.body.appendChild(el);let active=true,raf=0;const close=()=>{active=false;cancelAnimationFrame(raf);document.removeEventListener('keydown',escape,true);el.remove();};const escape=e=>{if(e.key==='Escape')close();};document.addEventListener('keydown',escape,true);el.querySelector('#railClose').addEventListener('click',close);el.addEventListener('click',e=>{if(e.target===el)close();});
 const canvas=el.querySelector('#railBigCanvas');function frame(t){if(!active||!el.isConnected)return;const c=canvas.getContext('2d');if(c){const w=canvas.clientWidth||900,h=canvas.clientHeight||350,d=Math.min(devicePixelRatio||1,2);if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);}c.setTransform(d,0,0,d,0,0);draw(c,w,h,t/1000);}
 const jobs=G().state().shipments.filter(j=>j.inland&&!j.inland.completed).slice(0,6);el.querySelector('#railBigManifest').textContent=jobs.map(j=>`#${j.id} ${j.kind.toUpperCase()} · ${j.sku} ×${j.qty} · ${j.inland.mode.toUpperCase()} · ${j.inland.phase.replaceAll('_',' ')}`).join('   |   ')||'No active inland movements. Build infrastructure and book an intermodal shipment.';raf=requestAnimationFrame(frame);}raf=requestAnimationFrame(frame);el.querySelector('#railClose').focus();}
function bind(root,refresh){root.querySelector('#railExpand')?.addEventListener('click',largeView);root.querySelector('#railSchedule')?.addEventListener('change',e=>{setSchedule(e.target.value);refresh();});root.querySelectorAll('[data-rail-buy]').forEach(b=>b.addEventListener('click',()=>{const r=invest(b.dataset.railBuy);if(!r.ok)alert(r.reason);refresh();}));
 const canvas=root.querySelector('#railCanvas');if(!canvas)return;let raf=0;const animate=t=>{if(!canvas.isConnected){cancelAnimationFrame(raf);return;}const ctx=canvas.getContext('2d');if(ctx){const w=canvas.clientWidth||700,h=canvas.clientHeight||220,d=Math.min(window.devicePixelRatio||1,2);if(canvas.width!==Math.floor(w*d)||canvas.height!==Math.floor(h*d)){canvas.width=Math.floor(w*d);canvas.height=Math.floor(h*d);}ctx.setTransform(d,0,0,d,0,0);draw(ctx,w,h,t/1000);}raf=requestAnimationFrame(animate);};if(typeof requestAnimationFrame==='function')raf=requestAnimationFrame(animate);
}
window.DocklineRail={state,quote,invest,setSchedule,register,startInbound,advance,outbound,inbound,yardUsed,yardCapacity,activeRail,slots,panel,bind};
})();

