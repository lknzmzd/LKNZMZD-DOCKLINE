
/* Dockline v6.47 — train-mass, adhesion and brake-pipe simulation, plus 3D-style
 * perspective rendering. The existing freight manifest is always authoritative. */
(()=>{'use strict';
const N=window.DocklineNationalRail,T=window.DocklineRailTraffic,D=window.DocklineRailDriving,Q=()=>window.DocklineQA;
if(!N||!T||!D)return;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),num=(x,f=0)=>Number.isFinite(+x)?+x:f;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const TILE_METRES=120,LOCO_KG=84000,WAGON_KG=25000,UNIT_KG=840,GRAVITY=9.81;
const WEATHER={clear:{name:'Dry track',adhesion:.29,brake:1},rain:{name:'Wet rails',adhesion:.17,brake:.83},snow:{name:'Snow / ice',adhesion:.105,brake:.65}};
let sound=null;
const baseAdvance=N.advance;
function profile(id){const d=D.state(id);if(!d)return null;
 if(!d.physics47||typeof d.physics47!=='object')d.physics47={version:1,weather:'auto',brakePipe:5,brakeCylinder:0,traction:0,tractiveEffort:0,gradient:0,massTonnes:0,adhesion:.29,acceleration:0,stoppingMetres:0,slip:false,energyKwh:0,distanceKm:0,sound:false,driveSeconds:0};
 const p=d.physics47;
 p.version=1;if(!['auto','clear','rain','snow'].includes(p.weather))p.weather='auto';
 for(const k of ['brakePipe','brakeCylinder','traction','tractiveEffort','gradient','massTonnes','adhesion','acceleration','stoppingMetres','energyKwh','distanceKm','driveSeconds'])p[k]=num(p[k]);
 p.brakePipe=clamp(p.brakePipe,0,5);p.brakeCylinder=clamp(p.brakeCylinder,0,1);return p;
}
function weather(p){const name=p?.weather==='auto'?(window.DocklineRail3D?.effectiveWeather?.()||window.DocklineGraphics?.prefs?.()?.weather||'clear'):p?.weather;
 return WEATHER[name]||WEATHER.clear;}
function grade(n){const path=n?.path||[],at=Math.max(0,Math.floor(num(n?.position)));if(!path.length)return 0;
 // Procedural railway profile; no external elevation model exists in Dockline's tile map.
 const coords=String(path[at]||'0,0').split(',').map(x=>num(x));
 const x=coords[0]||0,y=coords[1]||0;
 return clamp(.012*Math.sin((x+y*.7)/9)+.006*Math.cos((x-y*.43)/13),-.019,.019);
}
function mass(j){return LOCO_KG+(j?.inland?.network?.wagonIds?.length||0)*WAGON_KG+Math.max(0,num(j?.qty))*UNIT_KG;}
function read(j){const d=D.state(j.id),p=profile(j.id),w=weather(p),v=num(d.speed)/3.6,m=mass(j),adhesion=w.adhesion;
 const brakeDecel=.85*w.brake;const brakingDistance=v*v/(2*Math.max(.18,brakeDecel))+(v*2.4);
 return {massTonnes:m/1000,gradient:grade(j.inland.network)*100,adhesion,weather:w.name,slip:!!p.slip,brakePipe:p.brakePipe,brakeCylinder:p.brakeCylinder,traction:p.traction,tractiveEffort:p.tractiveEffort,acceleration:p.acceleration,stoppingMetres:brakingDistance,distanceKm:p.distanceKm,energyKwh:p.energyKwh,driveSeconds:p.driveSeconds,mode:d.mode,speed:d.speed};
}
function changeWeather(id,value){if(!['auto','clear','rain','snow'].includes(value)||!D.find(id))return {ok:false,reason:'Invalid weather'};
 profile(id).weather=value;Q()?.persist?.();return {ok:true};}
function updateAudio(j,p){if(!sound||sound.id!==String(j.id))return;
 if(!p.sound||!window.DocklineGraphics?.prefs?.()?.audio){stopAudio();return;}
 try{const s=clamp(D.state(j.id).speed/100,0,1),t=sound.ctx.currentTime;
 sound.motor.frequency.setTargetAtTime(43+s*62,t,.1);sound.rail.frequency.setTargetAtTime(4+s*15,t,.1);
 sound.gain.gain.setTargetAtTime(.015+.032*s,t,.12);sound.railGain.gain.setTargetAtTime(.004+.016*s,t,.2);
 }catch(_){}
}
function stopAudio(){if(sound){try{sound.ctx.close()}catch(_){}sound=null;}}
function toggleAudio(id){const j=D.find(id);if(!j)return {ok:false,reason:'No selected service'};
 const p=profile(id);if(p.sound){p.sound=false;stopAudio();return {ok:true};}
 if(!window.DocklineGraphics?.prefs?.()?.audio)return {ok:false,reason:'Enable game Audio in the warehouse cinematic controls first'};
 try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return {ok:false,reason:'Audio unsupported in this browser'};
 stopAudio();const ctx=new AC(),gain=ctx.createGain(),railGain=ctx.createGain(),motor=ctx.createOscillator(),rail=ctx.createOscillator();
 gain.gain.value=.015;railGain.gain.value=.006;motor.type='sawtooth';rail.type='triangle';motor.frequency.value=50;rail.frequency.value=6;
 motor.connect(gain).connect(ctx.destination);rail.connect(railGain).connect(ctx.destination);motor.start();rail.start();sound={ctx,id:String(id),motor,rail,gain,railGain};p.sound=true;return {ok:true};
 }catch(e){return {ok:false,reason:'Could not activate audio'};}}
function advance(j,dt){const n=j?.inland?.network;if(!n)return baseAdvance(j,dt);
 const d=D.state(j.id),p=profile(j.id),delta=clamp(num(dt),0,900);
 if(d.mode!=='manual'||n.stage!=='moving'){
  const start=num(n.position),r=baseAdvance(j,dt),traveled=Math.max(0,num(n.position)-start)*TILE_METRES;
  p.massTonnes=mass(j)/1000;p.gradient=grade(n)*100;p.adhesion=weather(p).adhesion;
  p.stoppingMetres=read(j).stoppingMetres;p.distanceKm+=traveled/1000;
  p.driveSeconds+=delta;updateAudio(j,p);return r;
 }
 const beforePosition=num(n.position),limit=D.limitFor(j),massKg=mass(j),w=weather(p);
 p.massTonnes=massKg/1000;p.adhesion=w.adhesion;p.gradient=grade(n)*100;
 if(T.state()?.stops?.[String(j.id)]?.active||n.broken||limit.limit===0){d.speed=0;p.acceleration=0;p.traction=0;p.tractiveEffort=0;p.brakeCylinder=1;p.brakePipe=0;p.stoppingMetres=0;return baseAdvance(j,0);}
 // Integrate driver effort in 2-second substeps. The v6.46 movement layer remains
 // responsible for route authorization, occupied sections and freight settlement.
 let remaining=delta,loops=0,result=false;
 while(remaining>.0001&&loops++<450&&n.stage==='moving'){
  const h=Math.min(2,remaining);remaining-=h;
  const local=D.limitFor(j);if(local.limit===0){d.speed=0;p.acceleration=0;break;}
  const v=Math.max(0,d.speed/3.6),gradient=grade(n),targetBrake=clamp(d.brake/100,0,1);
  const brakeChange=h/(targetBrake>p.brakeCylinder?3.3:5.8);
  p.brakeCylinder=clamp(p.brakeCylinder+(targetBrake-p.brakeCylinder)*clamp(brakeChange,0,1),0,1);
  p.brakePipe=clamp(5-3.8*p.brakeCylinder,1.2,5);
  const requestedThrottle=clamp(d.throttle/100,0,1);
  p.traction+=(requestedThrottle-p.traction)*clamp(h/3.6,0,1);
  const speedMps=Math.max(2.8,v),tractionPower=2.35e6/speedMps;
  const tractiveDemand=p.traction*Math.min(315000,tractionPower);
  const adhesionLimit=w.adhesion*LOCO_KG*GRAVITY;
  p.slip=tractiveDemand>adhesionLimit*1.02;
  const tractionForce=Math.min(tractiveDemand,adhesionLimit);
  const rolling=1500+massKg*.0027+v*62+v*v*8.2;
  const hillForce=massKg*GRAVITY*gradient;
  // Service brake is weaker on wet or icy rails. Overspeed is a protective
  // intervention, independent of the requested driver's brake position.
  const overspeed=Math.max(0,d.speed-local.limit);
  const protectiveBrake=overspeed>0?Math.min(1,.25+overspeed/20):0;
  const brakeFrac=Math.max(p.brakeCylinder,protectiveBrake);
  const brakingForce=massKg*.84*w.brake*brakeFrac;
  let a=(tractionForce-rolling-hillForce-brakingForce)/massKg;
  const distanceRemaining=Math.max(0,(n.path.length-1-num(n.position))*TILE_METRES);
  const targetMps=Math.max(0,local.limit/3.6);
  const stoppingEstimate=v*v/(2*Math.max(.22,.84*w.brake)) +v*1.7;
  // Approach a low target speed without braking to zero *before* the platform.
  // The underlying route engine owns the last 10 metres and platform dwell.
  const targetApproach=Math.max(3,Math.sqrt(2*.55*Math.max(0,distanceRemaining-11)));
  if(distanceRemaining<stoppingEstimate+42&&distanceRemaining>11&&v>targetApproach){
   a=Math.min(a,-clamp((v-targetApproach)/Math.max(1,h),.26,.92));
  }
  a=clamp(a,-1.25,.8);
  let updated=clamp(v+a*h,0,120/3.6);
  // Safety speed cap is enforced by the old traffic layer as a second guard.
  if(updated>targetMps){updated=Math.max(targetMps,v-Math.max(.1,.95*w.brake)*h);if(v<=targetMps)updated=targetMps;}
  d.speed=updated*3.6;
  p.acceleration=a;p.tractiveEffort=tractionForce/1000;
  p.stoppingMetres=updated*updated/(2*Math.max(.23,.84*w.brake))+updated*1.7;
  p.energyKwh+=Math.max(0,tractionForce*updated*h/3.6e6/.84);
  p.driveSeconds+=h;
  const t=d.throttle,b=d.brake;
  // v6.46's original integrator must not apply *another* acceleration after
  // the force solver. It still checks signals, crossing faults and delivers cargo.
  d.throttle=0;d.brake=0;
  const old=num(n.position);
  result=baseAdvance(j,h)||result;
  d.throttle=t;d.brake=b;
  const traveled=Math.max(0,num(n.position)-old)*TILE_METRES;
  p.distanceKm+=traveled/1000;
  // If a signal or track failure stopped the movement, do not coast through it.
  if(n.stage==='moving'&&traveled===0&&n.faultMessage&&/signal|authority|occupied|closed|failure|track|driver/i.test(n.faultMessage)){d.speed=0;break;}
  if(n.stage!=='moving')break;
 }
 if(beforePosition===num(n.position)&&delta>0&&p.brakeCylinder>.8&&d.speed<1)d.speed=0;
 updateAudio(j,p);return result;
}
N.advance=advance;
function instruments(j){const r=read(j),p=profile(j.id),w=weather(p);
 const value=(n,dec=0)=>Number.isFinite(n)?n.toFixed(dec):'—';
 return `<section class="rail47-panel" data-rail47-service="${esc(j.id)}" aria-label="Advanced locomotive physics and environmental controls">
 <div class="rail47-heading"><div><div class="rail47-eyebrow">ADVANCED TRAIN PHYSICS · v6.48</div><h4>Traction · adhesion · brake systems</h4></div><span class="rail47-weather">${esc(r.weather)}</span></div>
 <div class="rail47-telemetry"><div><small>TRAIN MASS</small><strong>${value(r.massTonnes)} <em>t</em></strong></div><div><small>TRACK GRADIENT</small><strong>${r.gradient>=0?'+':''}${value(r.gradient,1)} <em>%</em></strong></div>
 <div><small>TRACTION</small><strong>${value(r.tractiveEffort)} <em>kN</em></strong></div><div><small>ACCELERATION</small><strong>${value(r.acceleration,2)} <em>m/s²</em></strong></div>
 <div><small>BRAKE PIPE</small><strong>${value(r.brakePipe,1)} <em>bar</em></strong></div><div><small>BRAKE CYLINDER</small><strong>${value(r.brakeCylinder*100)} <em>%</em></strong></div>
 <div><small>STOPPING ESTIMATE</small><strong>${value(r.stoppingMetres)} <em>m</em></strong></div><div><small>WHEEL ADHESION</small><strong>${value(r.adhesion,2)}</strong></div></div>
 <div class="rail47-bar"><span>Brake application</span><div><i style="width:${clamp(r.brakeCylinder*100,0,100).toFixed(0)}%"></i></div><b>${r.slip?'⚠ WHEEL SLIP':'SYSTEM MONITORING'}</b></div>
 <div class="rail47-actions"><label>Rail conditions<select data-rail47-weather aria-label="Track adhesion weather"><option value="auto" ${p.weather==='auto'?'selected':''}>Follow game weather</option><option value="clear" ${p.weather==='clear'?'selected':''}>Dry weather</option><option value="rain" ${p.weather==='rain'?'selected':''}>Rain / wet rails</option><option value="snow" ${p.weather==='snow'?'selected':''}>Snow / icy rails</option></select></label><button type="button" data-rail47-sound>${p.sound?'🔊 Locomotive audio ON':'🔇 Enable locomotive audio'}</button></div>
 <p>Procedural track gradients; calculated adhesion and train mass. Engine audio requires the game's Audio toggle. Weather affects braking and traction, not just appearance.</p></section>`;
}
function bindUI(root,refresh){root.querySelectorAll('[data-rail47-weather]').forEach(el=>el.addEventListener('change',()=>{changeWeather(el.closest('[data-rail47-service]')?.dataset.rail47Service,el.value);refresh();}));
 root.querySelectorAll('[data-rail47-sound]').forEach(el=>el.addEventListener('click',()=>{const r=toggleAudio(el.closest('[data-rail47-service]')?.dataset.rail47Service);if(!r.ok)window.alert?.(r.reason);refresh();}));}
function cabScene(j){const n=j.inland.network,pos=num(n.position),r=read(j),p=profile(j.id),rain=weather(p).name!=='Dry track',signal=T.aspectFor(j),aspect=signal.color==='red'?'#f56b64':signal.color==='yellow'?'#ffcc65':'#a7f59e';
 const shifted=(pos*.86)%1;
 const ties=Array.from({length:25},(_,i)=>{const depth=clamp((i+shifted)/25,.02,1),k=depth*depth,yy=152+213*k,w=6+221*k;return `<line x1="${550-w}" y1="${yy.toFixed(1)}" x2="${550+w}" y2="${yy.toFixed(1)}" stroke="#b3a58f" stroke-width="${(1+k*8).toFixed(1)}" opacity="${(.28+depth*.7).toFixed(2)}"/>`;}).join('');
 const poles=Array.from({length:6},(_,i)=>{const t=(i+shifted)/6,k=t*t;const x=690+330*k,y=153+140*k;return `<g stroke="#657c84" stroke-width="${(1+5*k).toFixed(1)}"><line x1="${x}" y1="${y}" x2="${x}" y2="${y-44-90*k}"/><path d="M${x} ${y-40-86*k}h${-65*k-20}" fill="none" /></g>`;}).join('');
 const upcoming=(n.path||[]).slice(Math.floor(pos),Math.floor(pos)+11);
 const swKey=upcoming.find(k=>N.state()?.junctions?.includes(k));
 const switchAlign=num(N.state()?.switches?.[swKey]?.selected);
 const switchScene=swKey?`<g opacity=".85"><path d="M545 176L${switchAlign?382:716} 310" stroke="#bac6be" stroke-width="4" fill="none"/><path d="M550 177L${switchAlign?715:387} 307" stroke="#5f8580" stroke-width="3" fill="none"/><text x="767" y="276" fill="#e0ebca" font-size="12">SWITCH ${esc(swKey)} · ${switchAlign?'DIVERGING':'STRAIGHT'}</text></g>`:'';
 const rainLines=rain?Array.from({length:48},(_,i)=>{const x=(i*173+Math.floor(pos*41))%1100,y=(i*89+Math.floor(pos*13))%285;return `<path d="M${x} ${y}l-9 20" stroke="#bbd8e5" opacity=".19" stroke-width="1.6"/>`;}).join(''):'';
 const speedAngle=-110+clamp(r.speed/120,0,1)*220;
 return `<defs><linearGradient id="rail47sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${rain?'#253f54':'#244d67'}"/><stop offset="1" stop-color="${rain?'#8ba3ad':'#c7c3a1'}"/></linearGradient><linearGradient id="rail47land" x2="0" y2="1"><stop stop-color="#657970"/><stop offset="1" stop-color="#253e40"/></linearGradient><linearGradient id="rail47console" x2="0" y2="1"><stop stop-color="#243d47"/><stop offset="1" stop-color="#091923"/></linearGradient></defs>
 <rect width="1100" height="430" fill="url(#rail47sky)"/><path d="M0 165L65 140 158 151 231 121 306 145 370 117 451 154 570 146 645 125 730 149 840 114 924 146 1100 123V240H0" fill="#365b60" opacity=".9"/><path d="M0 161H1100V430H0" fill="url(#rail47land)"/><path d="M535 151L230 390M565 151L870 390" stroke="#0f2831" stroke-width="16"/><path d="M535 151L230 390M565 151L870 390" stroke="#bdc5c3" stroke-width="6"/>${ties}${switchScene}${poles}
 <g><path d="M735 280V128" stroke="#627c83" stroke-width="8"/><rect x="721" y="114" width="28" height="76" rx="6" fill="#152630" stroke="#879e9f" stroke-width="2"/><circle cx="735" cy="130" r="9" fill="${aspect}"/><circle cx="735" cy="158" r="8" fill="#243e42"/></g>${rainLines}
 <path d="M0 430V347L100 315 255 334 280 372 820 372 846 334 1000 315 1100 347V430Z" fill="url(#rail47console)" stroke="#759399" stroke-width="5"/><path d="M280 372Q550 354 820 372" fill="none" stroke="#6e9395" stroke-width="2"/>
 <g transform="translate(390 388)"><circle r="38" fill="#0d2029" stroke="#91a9a8" stroke-width="5"/><circle r="29" fill="#192f3b" stroke="#406878" stroke-width="1"/><path d="M0 0l0 -23" stroke="#e4b86b" stroke-width="3" transform="rotate(${speedAngle})"/><text y="12" text-anchor="middle" font-size="18" fill="#e9f9ec" font-weight="700">${Math.round(r.speed)}</text><text y="26" text-anchor="middle" font-size="9" fill="#b0d1c7">KM/H</text></g>
 <g transform="translate(550 393)"><rect x="-95" y="-23" width="190" height="42" rx="7" fill="#0b202a" stroke="#63848a"/><text x="0" y="-5" text-anchor="middle" fill="#b5ddae" font-size="12">TRAIN ${esc(j.id)} · ${esc(j.inland.network.stage.toUpperCase())}</text><text x="0" y="10" text-anchor="middle" fill="#d7eee9" font-size="12">${r.brakePipe.toFixed(1)} bar  · ${r.massTonnes.toFixed(0)} t</text></g>
 <g transform="translate(710 388)"><circle r="37" fill="#0d2029" stroke="#91a9a8" stroke-width="5"/><text y="0" text-anchor="middle" font-size="11" fill="#a9c5c9">GRADIENT</text><text y="18" text-anchor="middle" font-size="17" font-weight="700" fill="#e2eed1">${r.gradient>0?'+':''}${r.gradient.toFixed(1)}%</text></g>
 <path d="M10 10H450V97H10Z" fill="#0d2530" opacity=".83"/><text x="25" y="37" fill="#d8efc0" font-size="20" font-weight="700">LOCOMOTIVE CAB · v6.48</text><text x="25" y="61" fill="#c0d9db" font-size="13">${esc(r.weather)} · mass ${r.massTonnes.toFixed(0)} t · stopping ${r.stoppingMetres.toFixed(0)} m</text><text x="25" y="82" fill="${aspect}" font-size="12">● ${esc(signal.message)}</text>
 <text x="1060" y="34" text-anchor="end" font-size="12" fill="#f0f5dc">TRACK LIMIT ${D.limitFor(j).limit} KM/H</text>`;
}
function tracksideScene(j){const n=j.inland.network,pos=num(n.position),r=read(j),p=profile(j.id),wet=weather(p).name!=='Dry track',wagonCount=Math.min(8,(n.wagonIds||[]).length),aspect=T.aspectFor(j),color=aspect.color==='green'?'#b1ee8e':aspect.color==='yellow'?'#f5c96e':'#ff7c75';
 const offset=(pos*90)%116;
 const ties=Array.from({length:21},(_,i)=>{const x=(i*69-offset+1100)%1100;return `<path d="M${x} 299l24 -10 37 21 -23 11Z" fill="#927e65" stroke="#516567" stroke-width="2"/>`;}).join('');
 const wagons=Array.from({length:wagonCount},(_,i)=>{const x=330-i*87;return `<g transform="translate(${x} 258)"><path d="M0 8l58 -6 18 12 -57 8Z" fill="#89a6a1" stroke="#3d6671" stroke-width="3"/><path d="M12 4v-26h48l4 27Z" fill="${i%2?'#7eaaae':'#bd9665'}" stroke="#233b46" stroke-width="3"/><path d="M15 -20h43" stroke="#d5d5b4" opacity=".6"/><circle cx="16" cy="25" r="9" fill="#14232b" stroke="#a3b6aa" stroke-width="3"/><circle cx="63" cy="19" r="9" fill="#14232b" stroke="#a3b6aa" stroke-width="3"/></g>`;}).join('');
 const trees=Array.from({length:13},(_,i)=>{const x=(i*163+55-offset*.8+1100)%1100;return `<g opacity=".73"><path d="M${x} 220v80" stroke="#415e59" stroke-width="7"/><path d="M${x-22} 254l22 -75 27 75Z" fill="#34685a"/></g>`;}).join('');
 const precipitation=wet?Array.from({length:30},(_,i)=>{const x=(i*191+pos*25)%1100,y=(i*53+pos*33)%300;return `<path d="M${x} ${y}l-8 14" stroke="#c9dce5" opacity=".3"/>`;}).join(''):'';
 return `<defs><linearGradient id="rail47yard" x2="0" y2="1"><stop stop-color="#274e63"/><stop offset="1" stop-color="#a5b3a0"/></linearGradient></defs><rect width="1100" height="430" fill="url(#rail47yard)"/><path d="M0 198L110 174 205 207 285 172 396 195 530 169 645 200 762 170 870 204 995 177 1100 190V430H0" fill="#486b65"/><path d="M0 263H1100V430H0" fill="#304e4c"/>${trees}
 <path d="M0 312L1100 312L1100 342L0 342Z" fill="#273d44"/><path d="M0 292L1100 292" stroke="#c5d2bf" stroke-width="6"/><path d="M0 331L1100 331" stroke="#c5d2bf" stroke-width="6"/>${ties}
 <g transform="translate(425 224)"><path d="M0 12L105 0 145 17 145 59 0 72Z" fill="#d9b05f" stroke="#253d43" stroke-width="5"/><path d="M0 12L0 72L-5 66L-5 21Z" fill="#9c7942"/><rect x="80" y="12" width="44" height="20" fill="#82b3b5" stroke="#2b4b55" stroke-width="3"/><rect x="18" y="12" width="46" height="28" fill="#405e64"/><path d="M12 72H154" stroke="#21333b" stroke-width="10"/><circle cx="31" cy="78" r="14" fill="#152630" stroke="#a9b9aa" stroke-width="4"/><circle cx="116" cy="70" r="14" fill="#152630" stroke="#a9b9aa" stroke-width="4"/></g>
 ${wagons}<g><path d="M895 305v-126" stroke="#9baaaa" stroke-width="7"/><rect x="884" y="171" width="23" height="69" rx="4" fill="#152933" stroke="#738a8a"/><circle cx="895" cy="190" r="8" fill="${color}"/></g>
 <g transform="translate(732 228)"><path d="M0 85v-114h155v114" stroke="#7d979b" stroke-width="7" fill="none"/><path d="M0 -25h155" stroke="#a1b7b6" stroke-width="5"/><path d="M72 -25v30" stroke="#7d979b" stroke-width="3"/><path d="M60 11h25" stroke="#b9b282" stroke-width="7"/></g>${precipitation}
 <rect x="12" y="13" width="380" height="72" rx="8" fill="#09212a" opacity=".91"/><text x="25" y="38" fill="#e5f6de" font-size="19" font-weight="700">TRACKSIDE FOLLOW · TRAIN #${esc(j.id)}</text><text x="25" y="63" fill="#b5d0d1" font-size="13">${r.speed.toFixed(0)} km/h · ${esc(r.weather)} · ${r.gradient.toFixed(1)}% gradient</text>
 <rect x="897" y="16" width="189" height="49" rx="6" fill="#102631" stroke="#47656e"/><text x="991" y="37" text-anchor="middle" fill="${color}" font-size="15" font-weight="700">${esc(aspect.color.toUpperCase())} SIGNAL</text><text x="991" y="53" text-anchor="middle" fill="#d2e6e6" font-size="11">${Math.max(0,Math.floor(n.path.length-1-pos))} route tiles left</text>`;
}
window.DocklineRailPhysics={profile,read,weather,changeWeather,toggleAudio,stopAudio,instruments,bindUI,cabScene,tracksideScene,advance,grade,mass};
})();

