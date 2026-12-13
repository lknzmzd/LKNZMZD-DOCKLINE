
/* Dockline v6.37 — simulated visible container and airport cargo terminal.
   The original global-trade job remains the single inventory owner. Terminal stages
   consume game time and paid services; they never create or destroy warehouse goods. */
(()=>{'use strict';
const G=()=>window.DocklineGlobal, Q=()=>window.DocklineQA, W=()=>window.DocklineWorld;
const LIMITS={crane:3,tractor:4,loader:3,tug:3,berth:3,gate:3,solar:3};
const COSTS={crane:19000,tractor:6500,loader:14500,tug:7300,berth:22000,gate:26000,solar:12800};
const NAME={crane:'Gantry crane',tractor:'Container yard tractor',loader:'Airport cargo loader',tug:'Aircraft tug',berth:'Additional ship berth',gate:'Additional cargo gate',solar:'Terminal solar array'};
const fmt=n=>'€'+Math.round(Number(n)||0).toLocaleString('en-US');
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function state(){const g=G()?.state();if(!g)return null;
 if(!g.terminal||g.terminal.version!==1)g.terminal={version:1,equipment:{crane:1,tractor:1,loader:1,tug:1,berth:1,gate:1,solar:0},policy:'balanced',handlingSpent:0,demurrageSpent:0,energySpent:0,handled:0,handledUnits:0,waitSeconds:0,incidents:[],activeScene:'sea'};
 const t=g.terminal;t.equipment=t.equipment||{};for(const k of Object.keys(LIMITS))t.equipment[k]=clamp(Number(t.equipment[k])||0,k==='solar'?0:1,LIMITS[k]);
 if(!['balanced','expedite','eco'].includes(t.policy))t.policy='balanced';
 for(const k of ['handlingSpent','demurrageSpent','energySpent','handled','handledUnits','waitSeconds'])t[k]=Number(t[k])||0;
 t.incidents=Array.isArray(t.incidents)?t.incidents:[];return t;
}
function log(m){const t=state();t.incidents.unshift({day:Math.floor((W()?.read()?.hours||0)/24)+1,text:m});t.incidents.length=Math.min(20,t.incidents.length);G()?.log?.(m);}
function invest(kind){const t=state(),g=G()?.state();if(!t||!COSTS[kind])return {ok:false,reason:'Unknown equipment'};
 if(t.equipment[kind]>=LIMITS[kind])return {ok:false,reason:'Maximum installed units'};
 const portKind=['crane','tractor','berth'].includes(kind)?'seaport':['loader','tug','gate'].includes(kind)?'airport':null;
 if(portKind&&!g.ports[portKind])return {ok:false,reason:'Build the matching terminal first'};
 if(window.DocklineFinance?.canInvest?.()===false)return {ok:false,reason:'Receivership blocks construction'};
 const paid=G().charge(COSTS[kind],'capex',`International terminal infrastructure: ${NAME[kind]}`);
 if(!paid)return {ok:false,reason:`Insufficient cash: ${fmt(COSTS[kind])} required`};
 t.equipment[kind]++;g.spent+=COSTS[kind];log(`${NAME[kind]} commissioned · ${fmt(COSTS[kind])}`);Q()?.persist?.();return {ok:true};
}
function setPolicy(mode){const t=state();if(!['balanced','expedite','eco'].includes(mode))return {ok:false,reason:'Invalid handling policy'};t.policy=mode;Q()?.persist?.();return {ok:true};}
function createManifest(job){return {version:1,phase:'pending_customs',policy:state().policy,containerUnits:job.mode==='sea'?10:5,units:job.qty,containers:Math.ceil(job.qty/(job.mode==='sea'?10:5)),loadingTotal:0,unloadingTotal:0,processed:0,waiting:0,handlingCost:0,energyCost:0,feePaid:false,unloadPaid:false,slot:false,phaseRemaining:0,progress:0,departed:false,arrived:false};}
function makeLegacy(job){const x=createManifest(job);x.phase='voyage';x.phaseRemaining=Math.max(0,Number(job.remaining)||0);x.departed=true;x.feePaid=true;return x;}
function duration(job,stage){const t=state(),e=t.equipment,sea=job.mode==='sea';const teams=sea?e.crane*0.70+e.tractor*0.30:e.loader*0.72+e.tug*0.28;
 const jobPolicy=job.terminal?.policy||t.policy;const factor=jobPolicy==='expedite'?.72:jobPolicy==='eco'?1.35:1;
 return Math.max(12,Math.round((sea?28:18)+(sea?job.terminal.containers*23:job.terminal.containers*16)*factor/Math.max(.6,teams)*(stage==='unloading'?.85:1)));
}
function bookingCost(mode,qty,kind){const t=state(),sea=mode==='sea',count=Math.ceil(qty/(sea?10:5)),mult=t.policy==='expedite'?1.4:t.policy==='eco'?.78:1;
 const energy=Math.max(5,Math.round(count*(sea?11:19)*mult*(1-.12*t.equipment.solar)));
 const each=Math.round(((sea?140:200)+(sea?48:64)*count)*mult+energy);
 return each*(kind==='import'?2:1);}
function prepay(job){if(!job.terminal)return true;
 if(!chargeOnce(job,'loading'))return false;
 if(job.kind==='import'&&!chargeOnce(job,'unloading'))return false;
 return true;}
function chargeOnce(job,stage){const t=state(),m=job.terminal;if(stage==='loading'&&m.feePaid||stage==='unloading'&&m.unloadPaid)return true;
 const count=m.containers,base=(job.mode==='sea'?140:200)+(job.mode==='sea'?48:64)*count;
 const chosen=m.policy||t.policy;const mult=chosen==='expedite'?1.4:chosen==='eco'?.78:1;
 const energy=Math.max(5,Math.round(count*(job.mode==='sea'?11:19)*mult*(1-0.12*t.equipment.solar)));
 const total=Math.round(base*mult+energy);
 if(!G().charge(total,'global.terminal',`Terminal ${stage} · ${job.mode} manifest #${job.id}`,job.siteId))return false;
 t.handlingSpent+=total;t.energySpent+=energy;G().state().spent+=total;
 m.handlingCost+=total;m.energyCost+=energy;
 if(stage==='loading')m.feePaid=true;else m.unloadPaid=true;
 return true;
}
function startTransit(job){if(!job.terminal)job.terminal=makeLegacy(job);
 const m=job.terminal;
 if(m.phase==='pending_customs'){m.phase='loading_queue';m.phaseRemaining=0;m.loadingTotal=duration(job,'loading');m.unloadingTotal=duration(job,'unloading');job.remaining=m.loadingTotal+job.routeTime+(job.kind==='import'?m.unloadingTotal:0);}
 else if(m.phase==='voyage'){m.phaseRemaining=Math.max(0,Number(job.remaining)||job.routeTime);}
}
function activeSlots(mode){const g=G()?.state();return g.shipments.filter(j=>j.mode===mode&&j.status==='transit'&&['loading','unloading'].includes(j.terminal?.phase)&&j.terminal?.slot).length;}
function takeSlot(job){const e=state().equipment,n=job.mode==='sea'?e.berth:e.gate;
 if(job.terminal.slot)return true;if(activeSlots(job.mode)>=n)return false;
 job.terminal.slot=true;return true;}
function releaseSlot(job){job.terminal.slot=false;}
function waiting(job,dt){const t=state(),m=job.terminal;m.waiting+=dt;t.waitSeconds+=dt;
 // Charge demurrage once per 600 game-seconds of actual queue time; don't charge on a failed attempt twice.
 const previous=Math.floor((m.waiting-dt)/600),current=Math.floor(m.waiting/600);
 if(current>previous){for(let i=previous;i<current;i++){
  if(G().charge(120,'global.congestion',`Terminal congestion for shipment #${job.id}`,job.siteId)){t.demurrageSpent+=120;G().state().spent+=120;}
 }}return false;}
function advanceTransit(job,dt){const m=job.terminal||(job.terminal=makeLegacy(job));const t=state();if(!t)return false;
 if(window.DocklineMaritime?.beforeTransit?.(job,dt)===false)return false;
 if(m.phase==='pending_customs')startTransit(job);
 let left=dt,loops=0;
 while(left>=0&&loops++<8){
  if(m.phase==='loading_queue'||m.phase==='unloading_queue'){
   if(!takeSlot(job))return waiting(job,left);
   const next=m.phase==='loading_queue'?'loading':'unloading';
   if(!chargeOnce(job,next)){releaseSlot(job);m.waiting+=left;return false;}
   m.phase=next;m.phaseRemaining=next==='loading'?m.loadingTotal:m.unloadingTotal;continue;
  }
  if(m.phase==='scheduled_departure'){const used=Math.min(left,Math.max(0,m.phaseRemaining||0));m.phaseRemaining=Math.max(0,m.phaseRemaining-used);job.remaining=Math.max(0,job.remaining-used);left-=used;if(m.phaseRemaining>0){window.DocklineMaritime?.onProgress?.(job);return false;}m.phase='voyage';m.phaseRemaining=job.routeTime;job.maritime&&(job.maritime.departed=true);window.DocklineMaritime?.onProgress?.(job);continue;}
  if(['loading','voyage','unloading'].includes(m.phase)){
   const remaining=Math.max(0,Number(m.phaseRemaining)||0),consumed=Math.min(left,remaining);
   m.phaseRemaining=Math.max(0,remaining-consumed);left=Math.max(0,left-consumed);
   if(m.phase==='loading'||m.phase==='unloading')m.processed=clamp(1-m.phaseRemaining/Math.max(1,m.phase==='loading'?m.loadingTotal:m.unloadingTotal),0,1);
   job.remaining=Math.max(0,m.phaseRemaining+(m.phase==='loading'?job.routeTime+(job.kind==='import'?m.unloadingTotal:0):m.phase==='voyage'&&job.kind==='import'?m.unloadingTotal:0));
   if(m.phaseRemaining>0){window.DocklineMaritime?.onProgress?.(job);return false;}
   if(m.phase==='loading'){window.DocklineMaritime?.onProgress?.(job);releaseSlot(job);m.departed=true;m.phase='scheduled_departure';m.phaseRemaining=window.DocklineMaritime?.departureWait?.(job)||0;job.remaining+=m.phaseRemaining;m.processed=0;log(`Manifest #${job.id}: ${m.containers} cargo unit(s) loaded and carrier departed.`);continue;}
   if(m.phase==='voyage'){
    m.arrived=true;window.DocklineMaritime?.onProgress?.(job);
    if(job.kind==='import'){m.phase='unloading_queue';m.phaseRemaining=0;continue;}
    m.phase='complete';t.handled++;t.handledUnits+=job.qty;log(`Manifest #${job.id} arrived at destination terminal.`);return true;
   }
   if(m.phase==='unloading'){window.DocklineMaritime?.onProgress?.(job);releaseSlot(job);m.phase='complete';t.handled++;t.handledUnits+=job.qty;log(`Manifest #${job.id}: cargo unloaded and transferred to inland receiving.`);return true;}
  }
  window.DocklineMaritime?.onProgress?.(job);return m.phase==='complete';
 }
 return m.phase==='complete';
}
function live(){const s=G()?.state(),t=state();return {active:s.shipments.filter(j=>!['delivered','failed','cancelled'].includes(j.status)),queue:s.shipments.filter(j=>['loading_queue','unloading_queue'].includes(j.terminal?.phase)),equipment:t.equipment};}
const row=(a,b)=>`<div class="world-bar"><span>${a}</span><strong>${b}</strong></div>`;
function panel(){const t=state(),e=t.equipment,s=G()?.state(),d=live();return `<section class="world-card transport-terminal" id="transportTerminal"><div class="transport-title"><div><h3>🚢 International cargo terminal · v6.38</h3><p>Live container handling, sea berths, aircraft loading and real shipment movements. Facilities and delays affect actual freight jobs.</p></div><span class="transport-live"><i></i> LIVE NETWORK</span></div>
<button type="button" class="transport-expand" id="transportExpand">⛶ Open cinematic terminal view</button><div class="transport-tabs" role="group" aria-label="Transport terminal view"><button type="button" data-terminal-view="sea" class="${t.activeScene==='sea'?'selected':''}">⚓ Container port</button><button type="button" data-terminal-view="air" class="${t.activeScene==='air'?'selected':''}">✈ Airport cargo</button></div>
<div class="transport-scene-frame"><canvas id="transportCanvas" aria-label="Animated international terminal with gantry cranes, cargo containers, trucks, ships and aircraft"></canvas><div class="transport-canvas-footer"><span id="transportCaption">OPERATIONS CONTROL</span><span>SIMULATED PHYSICAL CARGO</span></div></div>
<div class="transport-kpis"><div><b>${d.active.length}</b><small>Active shipments</small></div><div><b>${d.queue.length}</b><small>Queued for handling</small></div><div><b>${t.handledUnits}</b><small>Units handled</small></div><div><b>${fmt(t.handlingSpent)}</b><small>Terminal expenses</small></div></div>
<div class="transport-policy"><label for="terminalPolicy">Terminal operating policy</label><select id="terminalPolicy"><option value="balanced" ${t.policy==='balanced'?'selected':''}>Balanced · normal energy</option><option value="expedite" ${t.policy==='expedite'?'selected':''}>Priority handling · faster, higher cost</option><option value="eco" ${t.policy==='eco'?'selected':''}>Energy saver · slower, cheaper</option></select></div>
${row('Port berths / airport gates',e.berth+' / '+e.gate)}${row('Gantry cranes / yard tractors',e.crane+' / '+e.tractor)}${row('Aircraft loaders / tugs',e.loader+' / '+e.tug)}${row('Solar energy upgrades',e.solar+' / 3')}${row('Port demurrage paid',fmt(t.demurrageSpent))}
<h4>Terminal capacity & machinery</h4><div class="transport-upgrades">${Object.keys(COSTS).map(k=>`<button type="button" data-terminal-buy="${k}" ${e[k]>=LIMITS[k]?'disabled':''}>${e[k]>=LIMITS[k]?'✓ MAX':'+ '} ${NAME[k]} <b>${fmt(COSTS[k])}</b></button>`).join('')}</div>
<p class="statement-note">Cargo capacity remains tied to purchased ships and aircraft. Terminal congestion restricts concurrent loading/unloading; maintenance, handling and energy are paid from company cash. This is a 2.5D terminal visualization, not a walkable 3D port.</p>
<h4>Handling manifest</h4><div class="transport-manifest">${s.shipments.slice(0,8).map(j=>`<div class="transport-manifest-row"><b>#${j.id} · ${j.mode==='sea'?'SHIP':'AIR'} · ${j.kind.toUpperCase()}</b><span>${j.terminal?.containers||Math.ceil(j.qty/(j.mode==='sea'?10:5))} ${j.mode==='sea'?'containers':'cargo pallets'} · ${j.sku} × ${j.qty}</span><strong>${String(j.terminal?.phase||j.status).replace(/_/g,' ')}</strong></div>`).join('')||'<p>No cargo manifests yet. Book a shipment below to activate the terminal.</p>'}</div></section>`;}
function bind(root,refresh){const t=state();root.querySelectorAll('[data-terminal-buy]').forEach(b=>b.addEventListener('click',()=>{const r=invest(b.dataset.terminalBuy);if(!r.ok)alert(r.reason);refresh();}));
 root.querySelector('#terminalPolicy')?.addEventListener('change',e=>{setPolicy(e.target.value);refresh();});
 root.querySelectorAll('[data-terminal-view]').forEach(b=>b.addEventListener('click',()=>{t.activeScene=b.dataset.terminalView;refresh();}));
 root.querySelector('#transportExpand')?.addEventListener('click',()=>openImmersive());
 const canvas=root.querySelector('#transportCanvas');if(!canvas)return;
 let raf=0;
 function draw(ts){if(!canvas.isConnected){cancelAnimationFrame(raf);return;}const ctx=canvas.getContext('2d');if(!ctx)return;
 const width=canvas.clientWidth||840,height=canvas.clientHeight||326,dpr=Math.min(devicePixelRatio||1,2);
 if(canvas.width!==Math.round(width*dpr)||canvas.height!==Math.round(height*dpr)){canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);}
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
 render(ctx,width,height,ts*.001,t.activeScene,G().state(),state());
 const jobs=G().state().shipments.filter(j=>j.mode===t.activeScene&&!['delivered','failed'].includes(j.status));const cap=root.querySelector('#transportCaption');if(cap)cap.textContent=jobs.length?`#${jobs[0].id} · ${(jobs[0].terminal?.phase||jobs[0].status).replace('_',' ').toUpperCase()} · ${jobs[0].qty} UNITS`:'TERMINAL STANDBY · BOOK TRADE BELOW';
 raf=requestAnimationFrame(draw);
 }
 if(typeof requestAnimationFrame==='function')raf=requestAnimationFrame(draw);
}
function openImmersive(){
 const existing=document.getElementById('docklineTerminalImmersive');if(existing)existing.remove();
 const modal=document.createElement('div');modal.id='docklineTerminalImmersive';modal.className='transport-immersive';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label','Dockline cargo terminal cinematic view');
 modal.innerHTML=`<div class="transport-immersive-header"><div><b>DOCKLINE / GLOBAL TRANSPORT NETWORK</b><small>LIVE CARGO TERMINAL · v6.38</small></div><button id="transportImmersiveClose" type="button">✕ Close terminal</button></div>
 <div class="transport-immersive-tools"><button data-full-mode="sea">⚓ Container Port</button><button data-full-mode="air">✈ Cargo Airport</button><span id="transportFullStatus">Terminals linked to live global freight</span></div>
 <div class="transport-immersive-canvas"><canvas id="transportFullCanvas" aria-label="Large animated port or airport with live shipment activity"></canvas></div>
 <div class="transport-immersive-info"><p>Freight movement reflects actual shipments. Cargo handling, customs, congestion, and energy expenses use your company's accounts.</p><div id="transportFullManifest"></div></div>`;
 document.body.append(modal);const canvas=modal.querySelector('#transportFullCanvas'),label=modal.querySelector('#transportFullStatus');
 let running=true,raf=0,onKey=null;const close=()=>{running=false;cancelAnimationFrame(raf);if(onKey)document.removeEventListener('keydown',onKey,true);modal.remove();};
 modal.querySelector('#transportImmersiveClose').addEventListener('click',close);
 modal.addEventListener('click',e=>{if(e.target===modal)close();});
 modal.querySelectorAll('[data-full-mode]').forEach(b=>b.addEventListener('click',()=>{state().activeScene=b.dataset.fullMode;Q()?.persist?.();}));
 function frame(ts){if(!running||!modal.isConnected)return;const c=canvas.getContext('2d');if(c){const dp=Math.min(devicePixelRatio||1,2),w=canvas.clientWidth||920,h=canvas.clientHeight||380;
 if(canvas.width!==Math.round(w*dp)||canvas.height!==Math.round(h*dp)){canvas.width=Math.round(w*dp);canvas.height=Math.round(h*dp);}
 c.setTransform(dp,0,0,dp,0,0);render(c,w,h,ts*.001,state().activeScene,G().state(),state());}
 modal.querySelectorAll('[data-full-mode]').forEach(b=>b.classList.toggle('selected',b.dataset.fullMode===state().activeScene));
 const jobs=G().state().shipments.filter(j=>j.mode===state().activeScene&&!['cancelled','failed'].includes(j.status));const active=jobs.find(j=>j.status!=='delivered');
 label.textContent=active?`MANIFEST #${active.id} · ${(active.terminal?.phase||active.status).replaceAll('_',' ').toUpperCase()} · ${active.qty} UNITS`:'NO ACTIVE SHIPMENTS · TERMINAL STANDBY';
 modal.querySelector('#transportFullManifest').textContent=jobs.slice(0,5).map(j=>`#${j.id} ${j.kind.toUpperCase()} ${j.sku} ×${j.qty} · ${(j.terminal?.phase||j.status).replaceAll('_',' ')}`).join('  |  ')||'Build port or airport infrastructure and book an international shipment.';
 raf=requestAnimationFrame(frame);}
 raf=requestAnimationFrame(frame);
 onKey=e=>{if(e.key==='Escape')close();};
 document.addEventListener('keydown',onKey,true);
 const oldClose=close;modal.querySelector('#transportImmersiveClose').focus();
}
function box(c,x,y,w,h,fill,stroke){c.fillStyle=fill;c.fillRect(x,y,w,h);if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.strokeRect(x+.5,y+.5,w-1,h-1);}}
function txt(c,x,y,text,color='#d9e9ef',font='11px monospace'){c.fillStyle=color;c.font=font;c.fillText(text,x,y);}
function poly(c,points,fill,stroke){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.stroke();}}
function container(c,x,y,w,h,palette,index){box(c,x,y,w,h,palette[index%palette.length],'#142c39');c.strokeStyle='rgba(255,255,255,.17)';for(let i=5;i<w-3;i+=6){c.beginPath();c.moveTo(x+i,y+3);c.lineTo(x+i,y+h-3);c.stroke();}}
function render(c,w,h,t,mode,g,s){const sea=mode==='sea',e=s.equipment;const k=w/920,sy=h/340;c.save();c.scale(k,sy);
 const sky=c.createLinearGradient(0,0,0,340);sky.addColorStop(0,'#081521');sky.addColorStop(1,sea?'#19353d':'#23313b');box(c,0,0,920,340,sky);
 // Glowing distant skyline
 for(let i=0;i<35;i++){const x=i*32+((i*7)%15),height=18+(i*11)%46;box(c,x,112-height,21,height,'#122631');for(let j=0;j<4;j++)box(c,x+4+j*4,119-height+((i+j)%3)*7,2,3,'#39504c');}
 box(c,0,122,920,8,'#2e4852');const surface=sea?'#122b39':'#29343e';box(c,0,132,920,208,surface);
 const jobs=g.shipments.filter(j=>j.mode===mode&&!['failed','cancelled'].includes(j.status)),active=jobs.find(j=>j.status!=='delivered')||jobs[0];
 const phase=active?.terminal?.phase||active?.status||'idle';const progress=active?.terminal?.processed||0;
 // Terminal grid and animated cargo flow
 c.strokeStyle='rgba(194,220,215,.11)';c.lineWidth=1;for(let x=0;x<920;x+=42){c.beginPath();c.moveTo(x,153);c.lineTo(x,318);c.stroke();}
 txt(c,25,30,sea?'DOCKLINE / CONTAINER TERMINAL':'DOCKLINE / AIR CARGO OPERATIONS','#d9faf0','bold 15px monospace');
 txt(c,25,50,sea?'BERTHS '+e.berth+'  |  CRANES '+e.crane+'  |  YARD UNITS '+e.tractor:'GATES '+e.gate+'  |  LOADERS '+e.loader+'  |  TUGS '+e.tug,'#9dc8bf','11px monospace');
 box(c,753,17,144,27,'#15392e','#3d806a');txt(c,768,35,g.ports[sea?'seaport':'airport']?'● TERMINAL ONLINE':'○ NOT CONSTRUCTED','#a8f1ba','bold 10px monospace');
 const palette=['#d99b50','#78b9b1','#6579af','#bf7176','#b6b97a'];
 if(sea){
  // water with moving bands, bulkhead, moored ship
  box(c,0,222,920,118,'#092934');for(let i=0;i<19;i++){const x=((i*79+t*7)%1050)-65,y=240+(i%5)*19;box(c,x,y,55,2,'#245766');}
  box(c,0,207,920,17,'#56656b');for(let i=0;i<14;i++)box(c,i*69,210,4,12,'#ffcf7e');
  // Container stacks behind
  for(let row=0;row<3;row++)for(let i=0;i<8;i++)container(c,42+i*58,165-row*23,53,20,palette,i+row);
  // Animated truck & container yard handler
  const tx=370+(Math.sin(t*.6)*85);box(c,tx,176,75,21,'#a2ad9e');box(c,tx+73,181,24,16,'#456c70');for(const xx of [tx+16,tx+59,tx+83]){c.beginPath();c.arc(xx,200,6,0,Math.PI*2);c.fillStyle='#152731';c.fill();}container(c,tx+7,162,60,16,palette,3);
  // Gantry crane frames with moving spreader and cables
  for(let j=0;j<e.crane;j++){const cx=520+j*122;
   box(c,cx,94,7,113,'#d6c49a');box(c,cx+86,94,7,113,'#d6c49a');box(c,cx-8,86,111,9,'#b9c8ba');box(c,cx-27,105,152,6,'#c4b589');
   const slider=24+Math.sin(t*.8+j)*21,hoist=28+Math.sin(t*1.1+j)*9;box(c,cx+slider,101,20,8,'#f2d898');box(c,cx+slider+8,109,2,hoist,'#a8c3bb');box(c,cx+slider-3,109+hoist,32,5,'#eec97f');
  }
  // Cargo ship: movement based on voyage stage
  let sx=470;if(phase==='voyage')sx=470+((Math.sin(t*.35)+1)/2)*110;
  poly(c,[[sx,270],[sx+310,270],[sx+282,303],[sx+27,303]],'#344e62','#87a6ad');box(c,sx+38,252,72,18,'#dce2cf');box(c,sx+110,252,72,18,'#e0a66b');box(c,sx+182,252,72,18,'#79b4b3');
  box(c,sx+23,231,70,20,'#d6d3bb');box(c,sx+26,215,46,16,'#eee4c5');box(c,sx+75,213,4,38,'#b9e4df');
  txt(c,sx+106,291,'DOCKLINE / '+(active?'#'+active.id:'GLOBAL'),'#a8c6d4','bold 12px monospace');
  txt(c,36,326,'SEA BERTH · CONTAINER CRANE · YARD TRACTOR','#7da9b1');
 }else{
  // Tarmac and cargo building
  box(c,0,128,920,112,'#303c45');box(c,0,238,920,102,'#24323e');box(c,0,241,920,5,'#45525a');
  for(let i=0;i<10;i++)box(c,i*103+18,258,58,4,'#e5b861');
  box(c,18,92,330,122,'#3f5360');box(c,18,91,330,15,'#c1d0ca');
  for(let i=0;i<7;i++)box(c,32+i*43,125,34,79,'#2a3f4d','#82999b');txt(c,35,111,'CARGO TERMINAL · BONDED HANDLING','#0d2b35','bold 10px monospace');
  // conveyor and unit-load pallets
  box(c,90,220,280,12,'#708080');for(let i=0;i<12;i++)box(c,98+i*22,223,15,6,'#172e39');
  for(let i=0;i<4;i++)container(c,80+i*63+(Math.sin(t*.55+i)*3),204,48,17,palette,i);
  // aircraft with wing, tail, fuselage + cargo door
  const aircraftX=570+(phase==='voyage'?Math.sin(t*.24)*55:Math.sin(t*.35)*6);
  poly(c,[[aircraftX-84,200],[aircraftX+140,198],[aircraftX+176,211],[aircraftX+144,226],[aircraftX-89,222]],'#d9e3df','#96b8c1');
  poly(c,[[aircraftX+18,206],[aircraftX-25,263],[aircraftX+19,259],[aircraftX+96,215]],'#9cb6bb');
  poly(c,[[aircraftX+4,205],[aircraftX-23,162],[aircraftX+8,165],[aircraftX+62,209]],'#9cb6bb');
  poly(c,[[aircraftX-80,202],[aircraftX-109,155],[aircraftX-89,164],[aircraftX-51,210]],'#a9baba');
  box(c,aircraftX+95,207,13,6,'#3f819b');txt(c,aircraftX-22,215,'DOCKLINE AIR','#304a52','bold 11px monospace');
  // lifting loader drives between loading bay and cargo door
  const lx=440+Math.sin(t*.7)*27;box(c,lx,234,75,12,'#dbc16c');box(c,lx+13,221,32,13,'#9abbb5');box(c,lx+52,216,28,5,'#cfd9cd');for(const dx of [lx+13,lx+57]){c.beginPath();c.arc(dx,246,5,0,7);c.fillStyle='#192b32';c.fill();}
  txt(c,29,325,'AIR CARGO GATE · PALLET LOADER · AIRCRAFT TUG','#8dacbd');
 }
 // Status readout and progress block
 box(c,16,64,247,46,'rgba(5,21,30,.82)','#315361');
 txt(c,27,81,'CURRENT MANIFEST', '#95d6c3','bold 10px monospace');
 txt(c,27,98,active?`#${active.id}  ${active.kind.toUpperCase()}  ${active.qty} UNITS`:'NO ACTIVE MANIFEST','#dce8e4','bold 12px monospace');
 const queue=g.shipments.filter(j=>j.mode===mode&&['loading_queue','unloading_queue'].includes(j.terminal?.phase));
 box(c,16,113,247,28,'rgba(5,21,30,.8)','#315361');txt(c,27,131,`PHASE ${phase.toUpperCase().replaceAll('_',' ')}  /  QUEUE ${queue.length}`,'#e8bd80','10px monospace');
 if(['loading','unloading'].includes(phase)){box(c,17,147,246,7,'#1a3744');box(c,18,148,244*progress,5,'#7cdeb1');}
 // Weather and carrier health are tied to current actual manifest state.
 if(active?.maritime?.weather==='storm'||active?.maritime?.weather==='rough'){c.strokeStyle='rgba(147,198,227,.33)';c.lineWidth=1;for(let n=0;n<26;n++){const xx=(n*91+t*24)%930,yy=44+(n*37)%245;c.beginPath();c.moveTo(xx,yy);c.lineTo(xx-10,yy+18);c.stroke();}}
 if(active?.maritime?.breakdown){box(c,610,68,280,30,'rgba(99,40,30,.92)','#cf8a65');txt(c,625,88,'CARRIER FAILURE · REPAIR REQUIRED','#ffdbc1','bold 12px monospace');}
 const mc=g.maritime;if(mc){txt(c,555,326,`TRACKED ${Object.values(mc.containers||{}).reduce((n,cs)=>n+cs.length,0)}  ·  YARD L${mc.equipment?.yard||0}`,'#91d1b9','10px monospace');}
 // shoreline title and small real motion indicator
 if(!g.ports[sea?'seaport':'airport']){box(c,310,21,330,40,'rgba(9,18,24,.85)','#8b7f54');txt(c,325,46,sea?'BUILD A SEAPORT TO OPEN TERMINAL':'BUILD AN AIRPORT TO OPEN CARGO GATE','#f0cd8d','bold 12px monospace');}
 c.restore();
}
window.DocklineTransport={state,invest,setPolicy,createManifest,bookingCost,prepay,startTransit,advanceTransit,panel,bind,render,duration,live};
})();

