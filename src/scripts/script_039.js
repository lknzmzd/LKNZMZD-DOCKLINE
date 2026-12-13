
/* Dockline v6.24 — strictly visual/audio presentation. No inventory, cash, jobs or simulation writes. */
(()=>{'use strict';
const KEY='dockline-cinematic-v624';
const $=id=>document.getElementById(id);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const reduceMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false;
const phone=window.matchMedia?.('(max-width: 640px)').matches||false;
const defaults={effects:!reduceMotion,weather:'clear',audio:false,follow:false};
let pref={...defaults};
try{const saved=JSON.parse(localStorage.getItem(KEY)||'null');if(saved&&typeof saved==='object'){
 if(typeof saved.effects==='boolean')pref.effects=saved.effects;
 if(['clear','rain','haze'].includes(saved.weather))pref.weather=saved.weather;
 // Sound is always opt-in on each page load; never auto-start audio.
}}catch{}
let ctxAudio=null,ambientOsc=null,ambientGain=null,lastChime=0,lastEvent=null,lastSite=null,visualSeconds=0,lastUi=0;
const locations=new Map();
function persist(){try{localStorage.setItem(KEY,JSON.stringify({effects:pref.effects,weather:pref.weather}));}catch{}}
function effectsOn(){return !!pref.effects&&!reduceMotion;}
function agentPosition(a,siteId,running){
 const key=String(siteId)+':'+String(a.id),targetX=Number(a.x)||0,targetY=Number(a.y)||0;
 const prev=locations.get(key);
 if(!prev||Math.hypot(prev.x-targetX,prev.y-targetY)>3||!running||!effectsOn()){
  locations.set(key,{x:targetX,y:targetY,last:visualSeconds});return [targetX,targetY];
 }
 // Continuous smoothing is render-only; actual robot occupancy and pathfinding stay authoritative.
 const age=clamp(visualSeconds-prev.last,.008,.08),blend=1-Math.exp(-age*22);
 prev.x+=(targetX-prev.x)*blend;prev.y+=(targetY-prev.y)*blend;prev.last=visualSeconds;
 return [prev.x,prev.y];
}
function manualCamera(){if(pref.follow){pref.follow=false;syncButtons();}}
function movingTarget(state,vehiclePosition){
 // Follow an active internal vehicle first, then an active AGV; do not follow another site's equipment.
 const v=(state.vehicles||[]).find(v=>['arriving','departing'].includes(v.phase));
 if(v)return vehiclePosition(v);
 const agv=(state.agents||[]).find(a=>a.kind==='agv'&&a.route?.length&&['toStart','toEnd'].includes(a.phase));
 if(agv)return [agv.x+.5,agv.y+.5];
 const worker=(state.agents||[]).find(a=>a.route?.length&&['toStart','toEnd'].includes(a.phase));
 if(worker)return [worker.x+.5,worker.y+.5];
 const truck=(state.vehicles||[]).find(v=>v.phase!=='gone');
 return truck?vehiclePosition(truck):null;
}
function update({dt,now,camera,state,proj,siteId,vehiclePosition}){
 visualSeconds=now/1000;
 if(lastSite!==siteId){locations.clear();lastSite=siteId;}
 if(pref.follow&&state.running){const target=movingTarget(state,vehiclePosition);if(target){
  const [px,py]=proj(target[0],target[1]);const ease=1-Math.exp(-clamp(dt,0,.1)*2.6);
  camera.ox+=(camera.W*.52-px)*ease;camera.oy+=(camera.H*.53-py)*ease;
 }}
 const first=state.events?.[0],signature=first&&[first.day,first.title,first.msg].join('|');
 if(signature&&signature!==lastEvent){if(lastEvent!==null&&state.running&&pref.audio)playEvent(first.title);lastEvent=signature;}
 // Ambient tone is silent when paused; audio is entirely optional.
 if(ctxAudio&&ambientGain){const active=pref.audio&&state.running&&!document.hidden;
  ambientGain.gain.setTargetAtTime(active?.012:0,ctxAudio.currentTime,.16);
 }
 if(now-lastUi>650){lastUi=now;const hour=((state.time||0)/300)%24;
  const phase=hour>=6&&hour<9?'SUNRISE':hour>=9&&hour<18?'DAYLIGHT':hour>=18&&hour<21?'DUSK':'NIGHT SHIFT';
  const el=$('cinTime');if(el)el.textContent=phase+' · '+pref.weather.toUpperCase()+(pref.follow?' · CAMERA FOLLOW':'');
 }
}
function createGradient(ctx,x,y,r,col){const g=ctx.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'#00000000');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);}
function paint({ctx,camera,state,proj,siteId,clockHour}){
 const W=camera.W,H=camera.H;if(!W||!H)return;
 const hour=((clockHour%24)+24)%24;
 const night=hour<6||hour>=20,twilight=hour>=18&&hour<20||hour>=6&&hour<8;
 ctx.save();
 // Time-of-day illumination: preserve selectable tiles, incident markers and task labels.
 const alpha=night?.22:twilight?.10:.025;
 ctx.fillStyle=night?`rgba(6,15,36,${alpha})`:twilight?`rgba(37,24,48,${alpha})`:'rgba(33,63,72,.025)';ctx.fillRect(0,0,W,H);
 if(effectsOn()){
  // Warehouse area lights become prominent during the evening shift.
  if(night||twilight){ctx.globalCompositeOperation='screen';
   const lights=[];
   for(let y=0;y<state.h;y+=5)for(let x=0;x<state.w;x+=6)lights.push([x+.5,y+.5]);
   const strength=night?'.15':'.09';
   for(const [x,y] of lights){const [sx,sy]=proj(x,y,25);if(sx < -125||sy < -125||sx > W+125||sy>H+125)continue;
    createGradient(ctx,sx,sy,Math.max(40,65*camera.scale),'rgba(246,216,140,'+strength+')');
   }
   for(const a of state.agents){if(!['agv','lift','forklift'].includes(a.kind))continue;
    const [x,y]=agentPosition(a,siteId,state.running),[sx,sy]=proj(x+.5,y+.5,4);
    if(sx < -100||sx>W+100||sy < -100||sy>H+100)continue;
    createGradient(ctx,sx,sy,Math.max(12,23*camera.scale),'rgba(194,248,128,.18)');
   }
   ctx.globalCompositeOperation='source-over';
  }
  if(pref.weather==='rain'){
   const count=phone?36:85,seed=visualSeconds*170;
   ctx.strokeStyle='rgba(154,206,235,.24)';ctx.lineWidth=1;
   ctx.beginPath();for(let i=0;i<count;i++){
    const x=((i*91.73+seed*.31)%(W+90))-40,y=((i*127.31+seed)%(H+100))-50;
    ctx.moveTo(x,y);ctx.lineTo(x-7,y+17);
   }ctx.stroke();
   ctx.fillStyle='rgba(16,54,73,.07)';ctx.fillRect(0,0,W,H);
  }
  if(pref.weather==='haze'){
   const pulse=.05+Math.sin(visualSeconds*.28)*.02;
   const g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,`rgba(162,190,193,${pulse})`);g.addColorStop(.55,'rgba(145,173,180,.015)');g.addColorStop(1,`rgba(150,185,192,${pulse})`);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
   for(let i=0;i<(phone?10:24);i++){const x=(i*181.47+visualSeconds*8)%(W+80)-40,y=(i*73.81+Math.sin(visualSeconds*.21+i)*18)%H;createGradient(ctx,x,y,24,'rgba(206,225,222,.04)');}
  }
  // Soft depth vignette; intentionally subtle so controls and floor remain legible.
  const v=ctx.createRadialGradient(W*.5,H*.44,Math.min(W,H)*.17,W*.5,H*.5,Math.max(W,H)*.76);
  v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(4,15,27,.20)');ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
 }
 ctx.restore();
}
function sound({frequency=390,duration=.16,type='sine',volume=.035,sweep=0}={}){
 if(!pref.audio||!ctxAudio)return;
 try{if(ctxAudio.state==='suspended')ctxAudio.resume();const t=ctxAudio.currentTime,o=ctxAudio.createOscillator(),g=ctxAudio.createGain();o.type=type;o.frequency.setValueAtTime(frequency,t);if(sweep)o.frequency.exponentialRampToValueAtTime(Math.max(50,frequency+sweep),t+duration);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.017);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g);g.connect(ctxAudio.destination);o.start(t);o.stop(t+duration+.015);}catch{}
}
function playEvent(title){if(performance.now()-lastChime<950)return;lastChime=performance.now();const label=(title||'').toLowerCase();if(/fault|break|jam|blocked|incident|failed/.test(label))sound({frequency:260,duration:.34,type:'sawtooth',volume:.015,sweep:-115});else if(/ship|delivered|complete|unload|stored/.test(label))sound({frequency:520,duration:.14,type:'sine',volume:.023,sweep:120});else sound({frequency:330,duration:.09,volume:.013});}
function setAudio(on){
 pref.audio=!!on;
 if(on){try{const Context=window.AudioContext||window.webkitAudioContext;if(!Context)throw Error('Web Audio unsupported');ctxAudio=ctxAudio||new Context();ctxAudio.resume();if(!ambientOsc){ambientOsc=ctxAudio.createOscillator();ambientGain=ctxAudio.createGain();const filter=ctxAudio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=115;ambientOsc.type='triangle';ambientOsc.frequency.value=58;ambientGain.gain.value=0;ambientOsc.connect(filter);filter.connect(ambientGain);ambientGain.connect(ctxAudio.destination);ambientOsc.start();}sound({frequency:540,duration:.18,volume:.018});}catch(e){pref.audio=false;}
 }else if(ambientGain&&ctxAudio){ambientGain.gain.setTargetAtTime(0,ctxAudio.currentTime,.08);}
 syncButtons();
}
function syncButtons(){
 const controls=[['cinFollow',pref.follow,'◉ Follow'+(pref.follow?' ON':'')],['cinWeather',pref.weather!=='clear',pref.weather==='clear'?'☁ Clear':pref.weather==='rain'?'☂ Rain':'≋ Haze'],['cinQuality',pref.effects,'✧ Effects '+(effectsOn()?'on':'off')],['cinAudio',pref.audio,'♫ Audio '+(pref.audio?'on':'off')]];
 for(const [id,on,label] of controls){const b=$(id);if(!b)continue;b.textContent=label;b.setAttribute('aria-pressed',String(on));b.classList.toggle('cin-active',on);}
}
function mount(){
 $('cinFollow')?.addEventListener('click',()=>{pref.follow=!pref.follow;syncButtons();});
 $('cinWeather')?.addEventListener('click',()=>{pref.weather={clear:'rain',rain:'haze',haze:'clear'}[pref.weather];persist();syncButtons();});
 $('cinQuality')?.addEventListener('click',()=>{pref.effects=!pref.effects;persist();syncButtons();});
 $('cinAudio')?.addEventListener('click',()=>setAudio(!pref.audio));
 $('cinReplay')?.addEventListener('click',()=>window.DocklineCinematicIntro?.replay());
 document.addEventListener('visibilitychange',()=>{if(ctxAudio&&document.hidden)ctxAudio.suspend();else if(ctxAudio&&pref.audio)ctxAudio.resume();});
 syncButtons();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
window.DocklineGraphics={paint,update,agentPosition,manualCamera,effectsOn,prefs:()=>({...pref}),setAudio};
})();

