
/* Dockline v6.52 — passenger railway. All financial events mutate the existing
 * company totals; passenger trains are separate assets using the real rail topology.
 * This module does not create, consume or transfer freight inventory. */
(()=>{'use strict';
const N=()=>window.DocklineNationalRail,W=()=>window.DocklineWorld,Q=()=>window.DocklineQA,F=()=>window.DocklineFinance,T=()=>window.DocklineRailTraffic;
const CASH=()=>Q()?.state();const COST={station:24500,platform:9800,train:68500,staff:2400,service:78};
const money=x=>'€'+Math.round(x||0).toLocaleString('en-US'),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));const num=(n,d=0)=>Number.isFinite(+n)?+n:d;
function state(){const world=W()?.read();if(!world)return null;
 if(!world.passenger52)world.passenger52={version:1,stations:{},trains:[],nextTrain:1,ticketPrice:14,auto:false,frequency:6,clock:0,passengers:0,revenue:0,costs:0,departures:0,completed:0,denied:0,events:[],selected:'1'};
 const s=world.passenger52;s.version=1;s.stations=s.stations&&typeof s.stations==='object'?s.stations:{};s.trains=Array.isArray(s.trains)?s.trains:[];s.events=Array.isArray(s.events)?s.events:[];s.clock=num(s.clock);s.ticketPrice=clamp(num(s.ticketPrice,14),6,35);s.frequency=[2,4,6,12].includes(+s.frequency)?+s.frequency:6;s.nextTrain=Math.max(+s.nextTrain||1,1,...s.trains.map(t=>(+t.id||0)+1));
 for(const [id,st] of Object.entries(s.stations)){st.id=String(id);st.platforms=clamp(+st.platforms||1,1,4);st.staff=clamp(+st.staff||0,0,20);st.waiting=Math.max(0,num(st.waiting));st.lastHour=num(st.lastHour,-1);st.totalBoarded=num(st.totalBoarded);st.totalAlighted=num(st.totalAlighted);st.handled=num(st.handled);}
 return s;
}
function terminals(){return N()?.terminals?.()||[];}
function station(id){return state()?.stations[String(id)]||null;}
function log(message){const s=state();s.events.unshift({hour:W()?.read()?.hours||0,text:String(message).slice(0,160)});s.events=s.events.slice(0,35);}
function spend(amount,kind,description,site=0){const c=CASH();if(!c||!Number.isFinite(amount)||amount<=0||c.cash<amount)return false;c.cash-=amount;c.expenses+=amount;
 if(kind==='capex')F()?.tagCapex?.(amount,site,'rail.passenger.infrastructure',description);else F()?.tagExpense?.(amount,site,'rail.passenger.operations',description);state().costs+=kind==='capex'?0:amount;return true;}
function earn(amount,site=0,description='Passenger ticket sales'){const c=CASH();if(!c||amount<=0)return false;c.cash+=amount;c.earned+=amount;F()?.tagRevenue?.(amount,site,'rail.passenger.tickets',description);state().revenue+=amount;return true;}
function buildStation(id){id=String(id);const t=terminals().find(t=>String(t.id)===id);if(!t)return {ok:false,reason:'Commission a railway terminal at this location first'};
 if(station(id))return {ok:false,reason:'Passenger station already operating'};
 if(!spend(COST.station,'capex','Construct passenger station '+t.name,id==='port'?0:+id))return {ok:false,reason:`Need ${money(COST.station)} in company cash`};
 state().stations[id]={id,platforms:1,staff:0,waiting:0,lastHour:Math.floor(W()?.read()?.hours||0)-1,totalBoarded:0,totalAlighted:0,handled:0};log(`Passenger station opened: ${t.name}`);Q()?.persist?.();return {ok:true};}
function platform(id){const st=station(id);if(!st)return {ok:false,reason:'Build a passenger station first'};if(st.platforms>=4)return {ok:false,reason:'Maximum four platforms'};
 if(!spend(COST.platform,'capex','Additional passenger platform',id==='port'?0:+id))return {ok:false,reason:`Need ${money(COST.platform)}`};st.platforms++;log('New platform at '+name(id));Q()?.persist?.();return {ok:true};}
function hire(id){const st=station(id);if(!st)return {ok:false,reason:'Build a station before hiring staff'};if(st.staff>=12)return {ok:false,reason:'Station is fully staffed'};
 if(!spend(COST.staff,'expense','Recruit ticketing and platform staff',id==='port'?0:+id))return {ok:false,reason:`Need ${money(COST.staff)}`};st.staff++;log('Hired passenger station attendant at '+name(id));Q()?.persist?.();return {ok:true};}
function purchaseTrain(){if(!Object.keys(state().stations).length)return {ok:false,reason:'Build a passenger station first'};
 if(!spend(COST.train,'capex','Electric regional passenger train'))return {ok:false,reason:`Need ${money(COST.train)}`};const s=state(),id=s.nextTrain++;s.trains.push({id,label:`DL-P${String(id).padStart(3,'0')}`,capacity:64,status:'idle',origin:'',destination:'',path:[],progress:0,stageTimer:0,boarded:0,alighted:0,journeys:0,lastDeparture:-999999,mode:'auto',ticketAmount:0,serviceCost:0});log(`Regional passenger train DL-P${String(id).padStart(3,'0')} purchased`);Q()?.persist?.();return {ok:true,id};}
function name(id){return terminals().find(t=>String(t.id)===String(id))?.name||'Station '+id;}
function seatsOn(id){return state().trains.filter(t=>t.status!=='idle'&&(String(t.origin)===String(id)||String(t.destination)===String(id))).length;}
function occupancy(id){const s=station(id);return s?state().trains.filter(t=>t.status==='boarding'&&String(t.origin)===String(id)||t.status==='alighting'&&String(t.destination)===String(id)).length:0;}
function route(a,b){const A=terminals().find(t=>String(t.id)===String(a)),B=terminals().find(t=>String(t.id)===String(b));if(!A||!B||String(a)===String(b))return null;return N()?.route?.(A,B,true)||null;}
function demand(st){const w=W()?.read(),population=Math.max(0,num(w?.population,24)),city=window.DocklineCity?.model?.(w)||{};
 const terminal=terminals().find(t=>String(t.id)===String(st.id)),homes=(w?.houses||[]).reduce((n,h)=>{const d=Math.hypot((h.x||0)-(terminal?.x||0),(h.y||0)-(terminal?.y||0));return n+(d<24?2:d<45?1:0);},0);
 const jobs=(w?.sites||[]).filter(x=>x.constructed&&Math.hypot(x.x-(terminal?.x||0),x.y-(terminal?.y||0))<20).length;
 const prosperity=clamp(num(city.prosperity,1),.45,1.35),hour=((w?.hours||0)%24+24)%24,commute=hour>=6&&hour<=9||hour>=16&&hour<=19?1.8:hour>=23||hour<=4?.35:1;
 const service=window.DocklinePassengers?.networkState?.();const stationDesign=window.DocklinePassengers?.stationDesigns?.[st.design];const goodwill=clamp((service?.satisfaction??78)/78,.55,1.18),facilities=1+(stationDesign?.boost||0)/100;const fareFactor=clamp(1-(window.DocklinePassengers?.state()?.ticketPrice-14)*.009,.78,1.08);return clamp(Math.floor((2+population/20+homes*.65+jobs*.8)*prosperity*commute*goodwill*facilities*fareFactor),1,70);
}
function applyHourly(){const s=state(),w=W()?.read();if(!s||!w)return;const hour=Math.floor(w.hours||0);
 for(const st of Object.values(s.stations)){if(st.lastHour===hour)continue;const delta=clamp(hour-st.lastHour,1,24);st.lastHour=hour;st.waiting=clamp(st.waiting+demand(st)*delta,0,400);const payroll=st.staff*18*delta;if(payroll)spend(payroll,'expense','Passenger station hourly wages',st.id==='port'?0:+st.id);}
}
function passengerConflicts(t){if(t.status!=='moving')return false;const tile=t.path[Math.floor(t.progress)]||t.path.at(-1);
 const moving=state().trains.filter(u=>u.id!==t.id&&u.status==='moving');for(const other of moving){const k=other.path[Math.floor(other.progress)]||other.path.at(-1);if(k===tile)return true;const pos=t.path.indexOf(k);if(pos>=0&&Math.abs(pos-t.progress)<6)return true;}
 const freight=T()?.services?.()||[];for(const j of freight){const n=j?.inland?.network;if(n?.stage!=='moving')continue;const k=n.path[Math.floor(n.position)]||n.path.at(-1);const idx=t.path.indexOf(k);if(idx>=0&&Math.abs(idx-t.progress)<8)return true;}
 return false;}
function dispatch(trainId,from,to){const s=state(),train=s.trains.find(t=>t.id===+trainId);from=String(from);to=String(to);
 if(!train||train.status!=='idle')return {ok:false,reason:'Select an idle passenger train'};
 if(!station(from)||!station(to))return {ok:false,reason:'Both stations must be built before dispatch'};
 if(!station(from).staff||!station(to).staff)return {ok:false,reason:'Both stations require at least one attendant'};
 const p=route(from,to);if(!p||p.length<2)return {ok:false,reason:'No connected railway route between these passenger stations'};
 if(occupancy(from)>=station(from).platforms)return {ok:false,reason:'Origin platform is occupied'};
 if(s.trains.some(t=>t.status!=='idle'&&t.status!=='alighting'&&t.path?.some(k=>p.includes(k))))return {ok:false,reason:'Train pathway already reserved; wait for the preceding passenger service'};
 if(station(from).waiting<1)return {ok:false,reason:'No waiting passengers; advance the simulation'};
 if(CASH().cash<COST.service)return {ok:false,reason:'Insufficient cash for railway service startup'};
 const n=Math.min(train.capacity,Math.floor(station(from).waiting));train.status='boarding';train.origin=from;train.destination=to;train.path=p;train.progress=0;train.stageTimer=18+Math.ceil(n*.32);train.boarded=n;train.alighted=0;train.ticketAmount=n*s.ticketPrice;train.serviceCost=COST.service+Math.ceil(p.length*.95);train.lastDeparture=s.clock;
 station(from).waiting-=n;station(from).totalBoarded+=n;s.departures++;log(`${train.label} boarding ${n} passengers at ${name(from)}`);Q()?.persist?.();return {ok:true,boarded:n,path:p.length};}
function setFare(price){if(!Number.isFinite(+price)||+price<6||+price>35)return {ok:false,reason:'Fare must be between €6 and €35'};state().ticketPrice=+price;Q()?.persist?.();return {ok:true};}
function setAutomatic(enabled,frequency){const s=state();if(![2,4,6,12].includes(+frequency))return {ok:false,reason:'Choose a timetable interval of 2, 4, 6 or 12 game hours'};s.auto=!!enabled;s.frequency=+frequency;log(`Automatic passenger timetable ${s.auto?'enabled':'disabled'}`);Q()?.persist?.();return {ok:true};}
function autoService(){const s=state(),hours=(W()?.read()?.hours||0);if(!s.auto||hours<1||hours%s.frequency!==0||s.lastAutoHour===hours)return;s.lastAutoHour=hours;
 const open=Object.keys(s.stations),ready=s.trains.filter(t=>t.status==='idle');for(const t of ready){const candidates=[];for(const a of open)for(const b of open){if(a===b)continue;const p=route(a,b);if(p&&station(a).waiting>0&&station(a).staff&&station(b).staff)candidates.push({a,b,p,score:station(a).waiting-p.length*.025+((window.DocklinePassengers?.networkState?.()?.transfers||[]).some(x=>x.hub===a&&x.final===b&&x.waiting>0)?1000:0)});}candidates.sort((a,b)=>b.score-a.score);if(candidates.length)window.DocklinePassengers?.dispatch?.(t.id,candidates[0].a,candidates[0].b);}
}
function tick(dt){const s=state();if(!s||!Number.isFinite(dt)||dt<=0)return;s.clock+=dt;applyHourly();autoService();let changed=false;
 for(const t of s.trains){let left=dt,loops=0;while(left>0&&loops++<3&&t.status!=='idle'){
  if(t.status==='boarding'||t.status==='alighting'){
   const n=Math.min(left,t.stageTimer);t.stageTimer-=n;left-=n;if(t.stageTimer>.00001)break;
   if(t.status==='boarding'){t.status='moving';log(`${t.label} departed ${name(t.origin)} with ${t.boarded} passengers`);}
   else {if(!t.completedPaid){earn(t.ticketAmount,t.origin==='port'?0:+t.origin,`Passenger service ${t.label}`);t.completedPaid=true;}const dest=station(t.destination);if(dest){dest.totalAlighted+=t.boarded;dest.handled+=t.boarded;}s.passengers+=t.boarded;s.completed++;t.journeys++;log(`${t.label} arrived ${name(t.destination)}; ${t.boarded} tickets settled`);t.status='idle';t.boarded=0;t.origin=t.destination='';t.path=[];t.progress=0;t.stageTimer=0;t.completedPaid=false;}changed=true;continue;
  }
  if(t.status==='moving'){
   const k=t.path[Math.min(t.path.length-1,Math.floor(t.progress))];const fault=(N()?.state()?.faults||[]).some(x=>x.tile===k||x.tile===t.path[Math.ceil(t.progress)]);
   if(fault||passengerConflicts(t))break;
   if(t.progress>=t.path.length-6&&occupancy(t.destination)>=station(t.destination).platforms)break;
   const max=Math.max(0,t.path.length-1-t.progress),tilePerSec=.12*(window.DocklinePassengers?.classes?.[t.classId]?.speed||1);
   const travel=Math.min(left,max/tilePerSec);t.progress=clamp(t.progress+travel*tilePerSec,0,t.path.length-1);left-=travel;
   if(t.progress>=t.path.length-1-.0001){t.status='alighting';t.stageTimer=16+Math.ceil(t.boarded*.20);const cost=t.serviceCost;
    if(!spend(cost,'expense',`${t.label} traction and onboard crew`,t.origin==='port'?0:+t.origin)){// Service debt is not disguised as a free journey; hold at arrival for funds.
     t.status='awaiting_settlement';t.stageTimer=cost;log(`${t.label} arrived, awaiting €${cost} operating settlement`);
    }changed=true;}
   break;
  }
  if(t.status==='awaiting_settlement'){const cost=t.stageTimer;if(spend(cost,'expense',`${t.label} traction and onboard crew`,t.origin==='port'?0:+t.origin)){t.status='alighting';t.stageTimer=16+Math.ceil(t.boarded*.20);changed=true;}break;}
  break;
 }
 }
 if(changed)Q()?.persist?.();
}
function panel(){const s=state();if(!s)return '<p>Passenger system unavailable.</p>';const all=terminals();
 const options=all.map(t=>`<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('');const built=Object.values(s.stations);
 const trainOpts=s.trains.map(t=>`<option value="${t.id}">${esc(t.label)} · ${esc(t.status)}</option>`).join('');
 return `<div class="world-card passenger-dashboard" id="passengerDashboard"><h3>🚉 Passenger railway · v6.52</h3><p>Use actual national-rail tracks. Ticket sales settle after arrival; passengers are generated from the living-city population, local housing, jobs and time of day.</p>
 <div class="passenger-metrics"><span><small>Passengers carried</small><b>${s.passengers.toLocaleString()}</b></span><span><small>Ticket sales</small><b>${money(s.revenue)}</b></span><span><small>Operating expenses</small><b>${money(s.costs)}</b></span><span><small>Net contribution</small><b>${money(s.revenue-s.costs)}</b></span></div>
 <label>Station at commissioned rail terminal</label><select id="psStation">${options}</select><div class="passenger-actions"><button id="psBuild">Build station · ${money(COST.station)}</button><button id="psStaff">Hire attendant · ${money(COST.staff)}</button><button id="psPlatform">Add platform · ${money(COST.platform)}</button></div>
 <button id="psEnter3D" class="primary">🏛 Enter explorable 3D station</button>
 <div class="passenger-station-list">${built.map(st=>`<div class="world-bar"><span>${esc(name(st.id))}<br><small>${st.platforms} platform(s) · ${st.staff} attendant(s)</small></span><strong>${Math.floor(st.waiting)} waiting</strong></div>`).join('')||'<p>Construct your first passenger station at a commissioned rail terminal. The coastal gateway is also available.</p>'}</div></div>
 <div class="world-card passenger-dashboard"><h3>🚆 Passenger services &amp; ticketing</h3><button id="psBuyTrain">Buy regional train · ${money(COST.train)} / 64 seats</button><label>Ticket fare</label><select id="psFare">${[6,8,10,12,14,18,22,28,35].map(v=>`<option value="${v}" ${s.ticketPrice===v?'selected':''}>€${v}</option>`).join('')}</select>
 <label>Train</label><select id="psTrain">${trainOpts||'<option>No trains yet</option>'}</select><label>From</label><select id="psFrom">${options}</select><label>To</label><select id="psTo">${options}</select><button class="primary" id="psDispatch">Dispatch passenger service</button>
 <label><input type="checkbox" id="psAuto" ${s.auto?'checked':''} style="width:auto"/> Automatic departures</label><label>Departure interval</label><select id="psFrequency">${[2,4,6,12].map(v=>`<option value="${v}" ${s.frequency===v?'selected':''}>Every ${v} game hours</option>`).join('')}</select><button id="psSetAuto">Update timetable</button>
 <p class="muted">Next scheduled departure: ${s.auto?'game hour '+(Math.floor((W()?.read()?.hours||0)/s.frequency)+1)*s.frequency:'Manual dispatch'} · Boarding and alighting occupy a station platform.</p><div class="passenger-service-list">${s.trains.map(t=>`<div class="world-bar"><span>${esc(t.label)}<br><small>${t.origin?esc(name(t.origin)+' → '+name(t.destination)):'Ready for service'}</small></span><strong>${esc(t.status)}${t.status==='moving'?` · ${Math.round(100*t.progress/Math.max(1,t.path.length-1))}%`:''}${t.boarded?' · '+t.boarded+' onboard':''}</strong></div>`).join('')||'<p>Purchase a train to start a service.</p>'}</div></div>
 <div class="world-card"><h3>📋 Station activity</h3>${s.events.slice(0,8).map(e=>`<div class="world-bar"><small>H${e.hour}</small><span>${esc(e.text)}</span></div>`).join('')||'<p>No passenger activity yet.</p>'}<p class="muted">Freight inventory is never modified by passenger trips. Platforms are capacity-limited; passenger trains share rail safety checks with live freight services.</p></div>`;
}
function bind(root,refresh){const $=id=>root.querySelector('#'+id);const run=f=>{const result=f();if(!result?.ok)window.alert?.(result?.reason||'Operation unavailable');refresh();};
 $('psBuild')?.addEventListener('click',()=>run(()=>buildStation($('psStation').value)));
 $('psPlatform')?.addEventListener('click',()=>run(()=>platform($('psStation').value)));
 $('psStaff')?.addEventListener('click',()=>run(()=>hire($('psStation').value)));
 $('psBuyTrain')?.addEventListener('click',()=>run(()=>window.DocklinePassengers.purchaseTrain()));
 $('psFare')?.addEventListener('change',e=>run(()=>setFare(+e.target.value)));
 $('psDispatch')?.addEventListener('click',()=>run(()=>window.DocklinePassengers.dispatch($('psTrain').value,$('psFrom').value,$('psTo').value)));
 $('psSetAuto')?.addEventListener('click',()=>run(()=>setAutomatic($('psAuto').checked,+$('psFrequency').value)));
 $('psEnter3D')?.addEventListener('click',()=>window.DocklinePassengerStation3D?.open?.($('psStation').value));
}
window.DocklinePassengers={state,station,terminals,name,demand,route,buildStation,platform,hire,purchaseTrain,dispatch,tick,setFare,setAutomatic,panel,bind,occupancy,passengerConflicts,prices:COST};
})();
/* Passenger station WebGL scene — uses the same offline GPU engine as the train
 * simulator but a separate station walk-through canvas. Live traffic comes from
 * passenger52, not from a second simulation loop. */
(()=>{'use strict';
const P=()=>window.DocklinePassengers,R=()=>window.DocklineRail3D;
const esc=x=>String(x??'').replace(/[&<>\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c]));
let overlay=null,canvas=null,ctx=null,raf=0,stationId='port',last=0,yaw=0,pitch=-.10,x=0,z=10,drag=null,keys=new Set(),staticData=[],stationVersion='',running=false,now=0,highQuality=false;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));const PI=Math.PI;
function person(m,x,y,z,color,phase=0){let swing=Math.sin(now*2.5+phase)*.2;m.box(x,y+1.18,z,.40,.73,.26,color);m.box(x,y+1.75,z,.24,.31,.26,[.84,.69,.55]);m.box(x-.12,y+.54,z+Math.sin(now*2.7+phase)*.13,.14,.58,.17,[.17,.23,.30]);m.box(x+.12,y+.54,z-Math.sin(now*2.7+phase)*.13,.14,.58,.17,[.17,.23,.30]);m.box(x-.30,y+1.12,z+swing,.12,.55,.12,color);m.box(x+.30,y+1.12,z-swing,.12,.55,.12,color);}
function structure(){const M=R()?.Mesh,m=new M(),d=(...a)=>m.box(...a);
 // Concourse, glass façade, waiting room, ramps, platforms and two track corridors.
 d(0,-.19,0,62,.3,64,[.21,.27,.28]);d(-14,.10,-12,33,.19,26,[.35,.40,.41]);d(14,.07,-11,24,.18,28,[.43,.45,.46]);
 d(0,.04,18,63,.12,29,[.37,.44,.45]);d(0,5.5,4,63,.28,39,[.24,.34,.37]);
 for(const px of [-29,-20,-10,0,10,20,29]){d(px,2.7,22,.40,5.3,.40,[.55,.64,.65]);d(px,2.7,-13,.40,5.3,.40,[.55,.64,.65]);}
 // Transparent-looking segmented facade leaves clear walking passage at center.
 for(const wx of [-22,-16,-10,10,16,22]){d(wx,2.8,28,5.2,4.6,.16,[.27,.47,.54]);d(wx,2.8,27.8,.10,4.6,.2,[.76,.84,.80]);}
 // Real platforms, track rails and wooden sleepers.
 for(const trackX of [-9,9]){d(trackX,.05,-23,5,.30,36,[.32,.37,.40]);for(let i=0;i<34;i++){const zz=-39+i*1.05;d(trackX,.21,zz,4.3,.14,.31,[.47,.36,.25]);}for(const side of [-1.0,1.0])d(trackX+side,.35,-22.7,.13,.2,36,[.70,.77,.75]);}
 for(const side of [-19,0,19]){d(side,.12,-17,5.3,.27,40,[.57,.61,.56]);d(side,.32,-17,4.7,.12,39,[.47,.52,.47]);d(side+2.35,.34,-17,.24,.06,39,[.91,.79,.30]);}
 // v6.53: station types have visibly different 3D architecture, not only a management label.
 const stationType=P()?.station?.(stationId)?.design||'basic';
 if(stationType==='commuter'){for(const side of [-1,1])for(let j=0;j<5;j++){d(side*21,5.2,-32+j*10,10,.18,6,[.23,.61,.51]);d(side*26,2.6,-32+j*10,.22,5.1,.22,[.65,.75,.69]);}}
 if(stationType==='interchange'){d(0,7,2,36,.3,30,[.24,.49,.57]);for(let j=-2;j<=2;j++){d(j*7,4.5,5,.3,6,.3,[.75,.77,.65]);d(j*7,5.8,-9,5,.23,12,[.33,.58,.61]);}d(0,6,20,22,.32,3,[.72,.76,.63]);}
 if(stationType==='intercity'){for(let j=-2;j<=2;j++){d(j*11,5.5,-17,8,.28,45,[.26,.38,.50]);d(j*11,4.6,-34,.25,1.7,.25,[.73,.79,.76]);}d(0,6.8,10,30,.24,13,[.43,.55,.63]);}
 // Passenger hall / ticket windows and turnstiles.
 d(-22,1.2,10,11,2.3,3,[.22,.37,.43]);d(-22,2.50,9.9,10,.5,3.1,[.48,.77,.68]);
 for(let k=0;k<4;k++){const tx=-12+k*3.5;d(tx,1.0,3,1.1,1.9,1.2,[.28,.53,.61]);d(tx,1.90,3,.9,.13,1.25,[.87,.73,.34]);d(tx,1.12,2.2,1.7,.1,.1,[.80,.88,.77]);}
 // Station seats, notice board, departure screens, clocks and station planters.
 for(const zz of [14,21])for(const xx of [-24,24]){d(xx,.58,zz,4,.21,.94,[.32,.48,.51]);d(xx,1.07,zz+.39,4,.8,.16,[.38,.56,.58]);for(const leg of [-1.6,1.6])d(xx+leg,.34,zz,.2,.5,.7,[.47,.46,.42]);}
 for(const xx of [-22,17]){d(xx,4.0,5.5,8,2,.25,[.075,.19,.26]);d(xx,4.6,5.4,7.1,.11,.28,[.79,.83,.38]);d(xx,3.75,5.4,7.1,.10,.28,[.36,.80,.65]);}
 for(const xx of [-27,27])for(const zz of [-4,22]){d(xx,.45,zz,1.8,.75,1.8,[.40,.35,.28]);d(xx,1.40,zz,.8,1.5,.8,[.27,.51,.30]);}
 // Platform light poles and schedule monitors.
 for(const px of [-19,0,19])for(const zz of [-29,-11]){d(px,2.7,zz,.2,5.2,.2,[.64,.69,.66]);d(px,5.15,zz,2.5,.15,.55,[.89,.85,.64]);}
 // Station personnel worktops and emergency stair safety rail.
 d(18,1.2,12,7,2.1,3,[.34,.51,.52]);d(18,2.45,12,7,.15,3.1,[.68,.68,.58]);
 d(0,.06,-43,62,.12,11,[.27,.37,.31]);
 return m.a;
}
function dynamic(){const m=new (R()?.Mesh)(),trains=P()?.state()?.trains||[],st=P()?.station?.(stationId);let count=clamp(Math.floor((st?.waiting||0)/10),1,12);
 for(let i=0;i<count;i++){const xx=-23+(i%7)*7,zz=11+Math.floor(i/7)*7;person(m,xx+Math.sin(now*.35+i)*1.9,0,zz+Math.cos(now*.42+i)*1.5,[[.25,.47,.77],[.65,.33,.24],[.42,.64,.43],[.70,.61,.32]][i%4],i);}
 for(let i=0;i<Math.min(4,st?.staff||0);i++)person(m,[-24,-19,20,26][i],0,[9,18,8,13][i],[.69,.78,.30],i*2.1);
 const selected=trains.find(t=>t.status!=='idle'&&(String(t.origin)===String(stationId)||String(t.destination)===String(stationId)));
 if(selected){let rz=-21;if(selected.status==='boarding')rz=-21;if(selected.status==='alighting')rz=-22;
 if(selected.status==='moving'&&String(selected.origin)===String(stationId))rz=-21-Math.min(33,selected.progress*2);else if(selected.status==='moving')rz=-55+Math.min(34,(selected.progress/Math.max(1,selected.path.length-1))*34);
 // Passenger train with three connected carriages, doors and windows.
 for(let k=0;k<3;k++){const cz=rz+k*9.1,car=selected.id%2===0?[.24,.54,.75]:[.27,.62,.48];m.box(-9,1.72,cz,3.8,2.65,8.4,car);m.box(-9,3.1,cz,3.6,.25,7.7,[.72,.78,.79]);for(let side of [-1,1]){for(let n=-2;n<=2;n++)m.box(-9+side*1.95,2.18,cz+n*1.16,.06,.92,.77,[.14,.30,.42]);m.box(-9+side*1.96,1.25,cz+.5,.08,1.45,.8,[.78,.80,.71]);}for(let off of [-2.5,2.5]){m.box(-9,.52,cz+off,4,.24,1.3,[.21,.22,.23]);for(const x of [-10.4,-7.6])m.wheel(x,.51,cz+off,.47,.22,[.18,.20,.20],0,8);}}
 // Boarding passengers pass the station entrance only while doors are open.
 if(selected.status==='boarding'||selected.status==='alighting')for(let i=0;i<Math.min(6,selected.boarded);i++)person(m,-14.8+i*.8,0,-18+Math.sin(now+i)*.75,[.38,.62,.75],i);
 }
 return m.a;
}
function draw(ts){raf=requestAnimationFrame(draw);if(!running||!ctx||!canvas?.isConnected)return;if(ts-last<42)return;const dt=Math.min(.08,(ts-last)/1000||0);last=ts;now+=dt;
 let advance=dt*(keys.has('shift')?9:4.7),fwd=[Math.sin(yaw),Math.cos(yaw)],right=[Math.cos(yaw),-Math.sin(yaw)];
 if(keys.has('w')){x+=fwd[0]*advance;z+=fwd[1]*advance;}if(keys.has('s')){x-=fwd[0]*advance;z-=fwd[1]*advance;}if(keys.has('a')){x-=right[0]*advance;z-=right[1]*advance;}if(keys.has('d')){x+=right[0]*advance;z+=right[1]*advance;}
 x=clamp(x,-28,28);z=clamp(z,-34,26);const gl=ctx.gl;
 const quality=window.innerWidth<700?.8:1.2,ww=Math.max(2,Math.round(canvas.clientWidth*quality)),hh=Math.max(2,Math.round(canvas.clientHeight*quality));if(canvas.width!==ww||canvas.height!==hh){canvas.width=ww;canvas.height=hh;}gl.viewport(0,0,ww,hh);gl.clearColor(.12,.21,.27,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(ctx.program);
 const dir=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];const eye=[x,2.52,z],target=[eye[0]+dir[0]*12,eye[1]+dir[1]*12,eye[2]+dir[2]*12];
 gl.uniformMatrix4fv(ctx.uniforms.pr,false,R().perspective(70*Math.PI/180,ww/hh,.08,800));gl.uniformMatrix4fv(ctx.uniforms.vi,false,R().look(eye,target));gl.uniform3fv(ctx.uniforms.fog,new Float32Array([.17,.26,.30]));gl.uniform1f(ctx.uniforms.distance,400);gl.uniform3fv(ctx.uniforms.sun,new Float32Array([.5,.85,.65]));gl.uniform1f(ctx.uniforms.ambient,.57);
 ctx.draw(staticData,ctx.staticB);ctx.draw(dynamic(),ctx.dynamicB);
 if(overlay&&Math.floor(ts/350)!==Math.floor((ts-42)/350))updateHud();}
function updateHud(){if(!overlay)return;const st=P()?.station(stationId),s=P()?.state();if(!s)return;const train=s.trains.find(t=>t.status!=='idle'&&(String(t.origin)===String(stationId)||String(t.destination)===String(stationId)));
 const el=overlay.querySelector('#ps3dHud');if(el)el.innerHTML=`<div class="line"><span>STATION</span><b>${esc(P().name(stationId))}</b></div><div class="line"><span>Design</span><b>${esc(st?.design||'basic')}</b></div><div class="line"><span>Waiting</span><b>${Math.floor(st?.waiting||0)}</b></div><div class="line"><span>Platforms / staff</span><b>${st?.platforms||0} / ${st?.staff||0}</b></div><div class="line"><span>Next service</span><b>${train?esc(train.label)+' · '+esc(train.status):'No active train'}</b></div><div class="line"><span>Fare / passengers carried</span><b>€${s.ticketPrice} / ${s.passengers}</b></div>`;}
function close(){if(!overlay)return;running=false;keys.clear();cancelAnimationFrame(raf);raf=0;ctx?.dispose?.();ctx=null;canvas=null;overlay.remove();overlay=null;}
function open(id){const st=P()?.station(id);if(!st){window.alert?.('Build a passenger station here first.');return false;}close();stationId=String(id);now=0;last=0;x=0;z=11;yaw=Math.PI;pitch=-.12;
 const container=document.createElement('div');container.className='ps3d-overlay';container.setAttribute('role','dialog');container.setAttribute('aria-modal','true');container.setAttribute('aria-label','3D passenger station');container.innerHTML=`<header class="ps3d-header"><div><strong>🚉 DOCKLINE · 3D PASSENGER STATION</strong><small>${esc(P().name(id))} · Live city passenger operations</small></div><button id="ps3dClose" type="button">✕ Return to railway network</button></header><div class="ps3d-body"><canvas id="ps3dCanvas" tabindex="0" aria-label="Walkable 3D station concourse, platforms, passenger trains and station workers"></canvas><div id="ps3dHud" class="ps3d-hud"></div></div><footer class="ps3d-controls"><span class="ps3d-note">WASD walk · Mouse drag look · Shift faster · Esc exit</span><button class="ps3d-joy" data-key="w">↑</button><button class="ps3d-joy" data-key="a">←</button><button class="ps3d-joy" data-key="s">↓</button><button class="ps3d-joy" data-key="d">→</button><button id="ps3dReset">Reset camera</button><button id="ps3dClose2">Exit station</button></footer>`;
 document.body.append(container);overlay=container;canvas=overlay.querySelector('canvas');ctx=R()?.engine?.(canvas);if(!ctx){overlay.querySelector('.ps3d-body').innerHTML='<p style="padding:30px">WebGL is unavailable. You can manage the same passenger trains through the World Map passenger panel.</p>';return false;}
 staticData=structure();running=true;updateHud();raf=requestAnimationFrame(draw);
 overlay.querySelector('#ps3dClose').onclick=close;overlay.querySelector('#ps3dClose2').onclick=close;overlay.querySelector('#ps3dReset').onclick=()=>{x=0;z=11;yaw=Math.PI;pitch=-.12;canvas.focus()};
 canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture?.(e.pointerId);canvas.focus({preventScroll:true});});canvas.addEventListener('pointermove',e=>{if(!drag)return;yaw-=clamp(e.clientX-drag.x,-45,45)*.005;pitch=clamp(pitch+(drag.y-e.clientY)*.004,-1.1,1.1);drag={x:e.clientX,y:e.clientY};});canvas.addEventListener('pointerup',()=>drag=null);canvas.addEventListener('pointercancel',()=>drag=null);
 for(const button of overlay.querySelectorAll('[data-key]')){const k=button.dataset.key;button.addEventListener('pointerdown',e=>{e.preventDefault();keys.add(k);button.setPointerCapture?.(e.pointerId);});for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,()=>keys.delete(k));}
 canvas.focus({preventScroll:true});return true;}
function keydown(e){if(!overlay)return;if(e.key==='Escape'){close();return;}if(['w','a','s','d','shift','arrowup','arrowdown','arrowleft','arrowright'].includes(e.key.toLowerCase())){keys.add(e.key.toLowerCase().replace('arrowup','w').replace('arrowdown','s').replace('arrowleft','a').replace('arrowright','d'));e.preventDefault();e.stopPropagation();}}
function keyup(e){if(!overlay)return;keys.delete(e.key.toLowerCase().replace('arrowup','w').replace('arrowdown','s').replace('arrowleft','a').replace('arrowright','d'));}
window.addEventListener('keydown',keydown,true);window.addEventListener('keyup',keyup,true);
window.DocklinePassengerStation3D={open,close,active:()=>!!running,metrics:()=>({stationId,x,z,yaw,pitch,staticVertices:staticData.length/9,...(ctx?.metrics?.()||{})})};
})();

