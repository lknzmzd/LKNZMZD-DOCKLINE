
/* Dockline v6.55: conservative, explainable passenger network optimization.
 * Advisory by default. No synthetic revenues, no ticket double-settlement and no
 * unrelated freight/inventory mutations. Live trains are owned by v6.52–v6.54.
 */
(()=>{'use strict';
const P=window.DocklinePassengers, O=P?.networkPlanner, W=()=>window.DocklineWorld?.read(), Q=()=>window.DocklineQA;
if(!P||!O||P.networkOptimizer)return;
const prev={panel:P.panel,bind:P.bind,tick:P.tick};
const n=(v,d=0)=>Number.isFinite(+v)?+v:d,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const esc=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const euro=v=>'€'+Math.round(n(v)).toLocaleString('en-US');
const HEADWAYS=[1,2,4,6,12];
const routes=()=>O.state()?.routes||[],passenger=()=>P.state(),now=()=>n(passenger()?.clock);
function state(){const p=passenger();if(!p)return null;
 const o=p.optimizer55||(p.optimizer55={version:1,mode:'advisory',lastRun:-1,recovered:0,cancelled:0,rotations:0,changes:0,log:[],lastMissed:{},lastRecovery:{}});
 o.version=1;o.mode=['advisory','assisted','autotune'].includes(o.mode)?o.mode:'advisory';o.log=Array.isArray(o.log)?o.log:[];
 o.lastMissed=o.lastMissed&&typeof o.lastMissed==='object'?o.lastMissed:{};
 o.lastRecovery=o.lastRecovery&&typeof o.lastRecovery==='object'?o.lastRecovery:{};
 return o;}
function persist(){Q()?.persist?.();}
function log(msg){const s=state();if(!s)return;s.log.unshift({at:Math.floor(n(W()?.hours)),message:String(msg).slice(0,180)});s.log.length=Math.min(s.log.length,60);persist();}
function measurements(r){const tr=passenger()?.trains?.find(t=>t.id===r.trainId),a=O.demandBoard(),current=r.stops[r.index]||r.stops[0];
 const st=P.station(current),stationDemand=a.find(x=>String(x.id)===String(current));
 const service=O.forecast(r.stops,tr,r.headway),actual=r.completed?Math.round((r.revenue-r.costs)/r.completed):null;
 const load=tr?clamp(n(st?.waiting)/Math.max(1,n(tr.capacity,64)),0,3):0;
 const conflicts=passenger().trains.filter(t=>t.id!==r.trainId&&t.status!=='idle').length;
 const score=r.completed?clamp(n(r.delays)/Math.max(1,r.completed),0,1):0;
 const delay=clamp(Math.round((r.lastBlock?24:0)+conflicts*5+score*30+(stationDemand?.pressure>95?13:0)+(r.leg?3:0)),0,120);
 const probability=clamp(Math.round(100*(.08+score*.52+Math.min(conflicts,5)*.035+(r.lastBlock?.length? .15:0))),3,95);
 return {train:tr,forecast:service,actualMargin:actual,load,stationDemand,expectedDelay:delay,delayRisk:probability,waiting:n(st?.waiting)};
}
function recommend(r){const m=measurements(r),tr=m.train;if(!tr||!m.forecast)return {routeId:r.id,kind:'none',reason:'No available train or route path'};
 const wait=Math.max(0,m.waiting),seat=Math.max(1,n(tr.capacity,64));
 // Schedule optimization balances service margin against passenger wait time,
 // abandoned queues, and operating frequency; no invented ticket revenue.
 let best=null;
 for(const hw of HEADWAYS){const f=O.forecast(r.stops,tr,hw);if(!f)continue;
  const trips=12/hw,projectedIncome=f.revenue*trips,projectedCosts=f.costs*trips;
  const lost=Math.max(0,wait+Math.max(0,n(m.stationDemand?.peak))*hw-seat*trips);
  const waitPenalty=hw*3*Math.min(200,n(m.stationDemand?.now)),crowdingPenalty=lost*4;
  const dataWeight=r.completed>=3?.75:r.completed>=1?.4:0;
  const perTrip=(f.revenue-f.costs)*(1-dataWeight)+(m.actualMargin??0)*dataWeight;
  const adjustedNet=perTrip*trips;
  const score=adjustedNet-waitPenalty-crowdingPenalty;
  if(!best||score>best.score)best={headway:hw,score,projectedIncome,projectedCosts,adjustedNet,lost};
 }
 if(!best)return {routeId:r.id,kind:'none',reason:'Insufficient connected tracks'};
 const enoughData=r.completed>=3;
 const risk=m.delayRisk;
 const shouldChange=best.headway!==r.headway;
 return {routeId:r.id,kind:shouldChange?'headway':'hold',headway:best.headway,current:r.headway,
  estimatedScore:Math.round(best.score),netForecast:Math.round(best.adjustedNet),
  expectedDelay:m.expectedDelay,delayRisk:risk,confidence:enoughData?'Medium (actual trip history)':'Low (demand model only)',
  reason:shouldChange?`Suggest ${best.headway}-hour headway using ${r.completed?'observed trip margins plus':'estimated'} demand, operating cost and crowding`:'Current headway is the best-scoring available setting',
  actualMargin:m.actualMargin};}
function recommendAll(){return routes().map(recommend);}
function networkForecast(){const plans=routes().filter(r=>r.enabled).map(r=>({r,rec:recommend(r)})).filter(p=>Number.isFinite(p.rec.netForecast));
 // This is an indicative, per-12-game-hour portfolio comparison, not an
 // accounting balance or a globally solved dispatch timetable.
 const estimatedOptimizedNet=plans.reduce((sum,p)=>sum+p.rec.netForecast,0);
 const currentEstimatedNet=plans.reduce((sum,{r})=>{const m=measurements(r),f=m.forecast;if(!f)return sum;
  const trips=12/Math.max(1,r.headway),weight=r.completed>=3?.75:r.completed>=1?.4:0;
  return sum+Math.round(trips*((f.revenue-f.costs)*(1-weight)+(m.actualMargin??0)*weight));},0);
 return {routes:plans.length,estimatedOptimizedNet,estimatedCurrentNet:currentEstimatedNet,estimatedDifference:estimatedOptimizedNet-currentEstimatedNet};
}
function optimize(routeId){const r=routes().find(x=>x.id===+routeId);if(!r)return {ok:false,reason:'Route not found'};
 if(r.leg)return {ok:false,reason:'Wait until the active leg completes before changing its timetable'};
 const rec=recommend(r);if(!HEADWAYS.includes(rec.headway))return {ok:false,reason:rec.reason};
 if(r.headway===rec.headway)return {ok:true,unchanged:true};
 r.headway=rec.headway;r.nextAt=Math.max(now()+1,n(r.nextAt));state().changes++;log(`${r.name}: timetable changed to ${r.headway}-hour headway`);return {ok:true};}
function rotate(routeId,trainId){const r=routes().find(x=>x.id===+routeId),p=passenger();if(!r||!p)return {ok:false,reason:'Route unavailable'};
 const current=p.trains.find(t=>t.id===r.trainId),replacement=p.trains.find(t=>t.id===+trainId);
 if(!replacement||replacement.status!=='idle'||replacement.id===r.trainId)return {ok:false,reason:'Choose a different idle passenger train'};
 if(r.leg||current?.status!=='idle')return {ok:false,reason:'Both trains must be idle with no active journey'};
 if(routes().some(other=>other.id!==r.id&&other.enabled&&other.trainId===replacement.id))return {ok:false,reason:'Replacement train already owns an active line'};
 const r0=O.planRoute({id:r.id,name:r.name,trainId:replacement.id,stops:r.stops.slice(),start:r.start,end:r.end,headway:r.headway,dwell:r.dwell,guarantee:r.guarantee,enabled:r.enabled});
 if(!r0.ok)return r0;state().rotations++;log(`${r.name}: rolling stock rotated ${current?.label||'?'} → ${replacement.label}`);return {ok:true};}
function cancelLowDemand(routeId){const r=routes().find(x=>x.id===+routeId);if(!r)return {ok:false,reason:'Route unavailable'};
 if(r.leg)return {ok:false,reason:'Cannot cancel a train carrying passengers'};
 const current=P.station(r.stops[r.index]),other=passenger().trains.find(t=>t.id===r.trainId);
 const tr=P.networkState?.()?.transfers||[];
 if(tr.some(x=>String(x.hub)===String(r.stops[r.index])&&x.waiting>0))return {ok:false,reason:'Connecting passengers are waiting; departure protected'};
 if(n(current?.waiting)>=Math.max(4,Math.floor(n(other?.capacity,64)*.08)))return {ok:false,reason:'Demand is too high to cancel this departure'};
 r.nextAt=Math.max(r.nextAt,now()+r.headway*300);state().cancelled++;log(`${r.name}: low-demand departure skipped; no passengers or money were removed`);return {ok:true};}
function missedConnectionsRecovery(){const s=state(),p=P.networkState?.();if(!s||!p)return;
 for(const r of routes()){
  const misses=n(r.guaranteesMissed),old=n(s.lastMissed[r.id]);s.lastMissed[r.id]=misses;
  if(misses<=old)continue;
  const loc=String(r.stops[r.index]),dest=String(r.stops[r.index+r.direction]||'');
  const pending=p.transfers?.some(x=>String(x.hub)===loc&&String(x.final)===dest&&x.waiting>0);
  if(!pending||r.leg||!r.enabled)continue;
  const train=passenger().trains.find(t=>t.id===r.trainId);
  if(train?.status!=='idle')continue;
  // Expedited *real* departure, not a fabricated refund or second booking.
  r.nextAt=Math.min(r.nextAt,now()+5);s.recovered++;log(`${r.name}: missed-connection recovery scheduled for waiting passengers`);
 }
}
function autoTick(){const s=state();if(!s)return;
 if(s.mode==='advisory')return;missedConnectionsRecovery();
 const hour=Math.floor(n(W()?.hours));if(hour===s.lastRun)return;s.lastRun=hour;
 for(const r of routes()){
  if(!r.enabled||r.leg)continue;
  // Assist mode does not silently change permanent timetables or buy trains.
  // It only skips genuinely empty departures and accelerates waiting transfers.
  if(n(r.nextAt)<=now()+1&&n(P.station(r.stops[r.index])?.waiting)===0)cancelLowDemand(r.id);
  if(s.mode==='autotune'&&hour%6===0&&r.completed>=3){const suggestion=recommend(r);if(suggestion.kind==='headway')optimize(r.id);}
 }
}
function journeyChoices(origin,destination){origin=String(origin);destination=String(destination);if(origin===destination||!P.station(origin)||!P.station(destination))return [];
 const out=[],train=passenger()?.trains?.[0]||{classId:'commuter',capacity:64};
 const direct=O.legTime(origin,destination,train);if(direct)out.push({stops:[origin,destination],minutes:Math.round(direct.minutes),transfers:0,estimatedCost:direct.expense});
 for(const [hub,st] of Object.entries(passenger().stations)){
  if(hub===origin||hub===destination||st.design!=='interchange')continue;
  const first=O.legTime(origin,hub,train),second=O.legTime(hub,destination,train);
  if(!first||!second)continue;const buffer=5;
  out.push({stops:[origin,hub,destination],minutes:Math.round(first.minutes+second.minutes+buffer),transfers:1,estimatedCost:first.expense+second.expense});
 }
 return out.sort((a,b)=>a.minutes-b.minutes||a.transfers-b.transfers).slice(0,5);
}
let selection={from:'',to:''};
function panel(){const a=state(),rr=routes(),p=passenger();if(!a||!p)return '';
 const stations=Object.values(p.stations),opts=stations.map(st=>`<option value="${esc(st.id)}">${esc(P.name(st.id))}</option>`).join('');
 if(!selection.from||!P.station(selection.from))selection.from=stations[0]?.id||'';
 if(!selection.to||!P.station(selection.to))selection.to=stations.find(st=>String(st.id)!==String(selection.from))?.id||'';
 const journeys=journeyChoices(selection.from,selection.to),whole=networkForecast();
 return `<div class="world-card ps55" id="ps55Optimizer"><h3>🧠 v6.55 · Intelligent Railway Scheduling</h3><p>Recommendations combine current demand, completed-trip margins and train conflicts. Forecast scores are estimates, not recorded earnings. Train movements still follow the existing signalling rules.</p>
 <div class="ps55-metrics"><span><small>Active routes</small><b>${rr.filter(r=>r.enabled).length}</b></span><span><small>Protected recoveries</small><b>${a.recovered}</b></span><span><small>Low-demand skips</small><b>${a.cancelled}</b></span><span><small>Rolling stock changes</small><b>${a.rotations}</b></span></div>
 <div class="ps55-options"><label>Operating policy<select id="ps55Mode"><option value="advisory" ${a.mode==='advisory'?'selected':''}>Advisory only (default)</option><option value="assisted" ${a.mode==='assisted'?'selected':''}>Assisted: empty-service skips & missed-connection recovery</option><option value="autotune" ${a.mode==='autotune'?'selected':''}>Auto-optimize: also revise headways after 3+ trips</option></select></label><p class="ps55-muted">Advisory mode never changes service schedules. Assisted mode only skips empty departures and recovers transfers. Auto-optimize additionally changes headways after three completed legs; rolling-stock rotation always needs your confirmation. No mode issues extra tickets or bypasses signal clearance.</p></div>
 <div class="ps55-summary"><strong>Modeled network contribution / 12 game hours</strong><div class="ps55-metrics"><span><small>Current timetable</small><b>${euro(whole.estimatedCurrentNet)}</b></span><span><small>Suggested timetables</small><b>${euro(whole.estimatedOptimizedNet)}</b></span></div><small>Scenario comparison only: overlapping route conflicts and unscheduled capital expenses are excluded. Not realized profit.</small></div><h4>Schedule and delay recommendations</h4>${rr.map(r=>{const rec=recommend(r),m=measurements(r),idle=p.trains.filter(t=>t.status==='idle'&&t.id!==r.trainId&&!rr.some(x=>x.enabled&&x.id!==r.id&&x.trainId===t.id));return `<article class="ps55-line"><header><b>${esc(r.name)}</b><small>${r.enabled?'Active':'Paused'} · ${esc(m.train?.label||'No train')}</small></header><div class="ps55-metrics"><span><small>Predicted delay</small><b>${rec.expectedDelay||0}s</b></span><span><small>Delay risk</small><b>${rec.delayRisk||0}%</b></span><span><small>Recorded trip margin</small><b>${rec.actualMargin==null?'Not enough data':euro(rec.actualMargin)}</b></span><span><small>Suggested headway</small><b>${rec.headway||'—'}h</b></span></div><small>${esc(rec.reason)} · ${esc(rec.confidence||'Low confidence')}</small><div class="ps55-actions"><button type="button" data-ps55-apply="${r.id}" ${rec.kind!=='headway'||!!r.leg?'disabled':''}>Apply timetable change</button><button type="button" data-ps55-cancel="${r.id}" ${r.leg?'disabled':''}>Skip empty departure</button></div><div class="ps55-rotate"><select data-ps55-rotate-select="${r.id}"><option value="">Select idle replacement train</option>${idle.map(t=>`<option value="${t.id}">${esc(t.label)} · ${t.capacity} seats</option>`).join('')}</select><button type="button" data-ps55-rotate="${r.id}" ${!idle.length||!!r.leg?'disabled':''}>Rotate train</button></div></article>`}).join('')||'<p>Construct a recurring route in the v6.54 planner first.</p>'}
 <h4>Passenger route selection</h4><div class="ps55-options"><label>Origin<select id="ps55From">${opts}</select></label><label>Destination<select id="ps55To">${opts}</select></label></div><div id="ps55Choices">${journeys.map((j,i)=>`<div class="ps55-choice"><b>${i+1}. ${esc(j.stops.map(P.name).join(' → '))}</b><small>${j.minutes} simulated min · ${j.transfers} transfer(s) · cost indication ${euro(j.estimatedCost)} per service</small></div>`).join('')||'<p>No connected passenger itinerary exists.</p>'}</div><p class="ps55-muted">Journey suggestions use existing tracks and built interchange stations; they do not automatically create trains or issue tickets.</p>
 <h4>Recent optimization decisions</h4><div class="ps55-events">${a.log.slice(0,6).map(x=>`<div><small>Hour ${x.at}</small> ${esc(x.message)}</div>`).join('')||'<small>No decisions yet.</small>'}</div></div>`;
}
function bind(root,refresh){const el=root.querySelector('#ps55Optimizer');if(!el)return;
 const run=f=>{const r=f();if(!r?.ok){window.alert?.(r?.reason||'Unavailable');return;}refresh();};
 el.querySelector('#ps55Mode')?.addEventListener('change',e=>{state().mode=['assisted','autotune'].includes(e.target.value)?e.target.value:'advisory';log('Passenger optimizer policy: '+state().mode);refresh();});
 el.querySelectorAll('[data-ps55-apply]').forEach(b=>b.addEventListener('click',()=>run(()=>optimize(+b.dataset.ps55Apply))));
 el.querySelectorAll('[data-ps55-cancel]').forEach(b=>b.addEventListener('click',()=>run(()=>cancelLowDemand(+b.dataset.ps55Cancel))));
 el.querySelectorAll('[data-ps55-rotate]').forEach(b=>b.addEventListener('click',()=>{const id=+b.dataset.ps55Rotate,choice=el.querySelector(`[data-ps55-rotate-select="${id}"]`)?.value;run(()=>rotate(id,choice));}));
 const f=el.querySelector('#ps55From'),t=el.querySelector('#ps55To');if(f)f.value=selection.from;if(t)t.value=selection.to;
 const update=()=>{selection={from:f.value,to:t.value};const journeys=journeyChoices(selection.from,selection.to);el.querySelector('#ps55Choices').innerHTML=journeys.map((j,i)=>`<div class="ps55-choice"><b>${i+1}. ${esc(j.stops.map(P.name).join(' → '))}</b><small>${j.minutes} simulated min · ${j.transfers} transfer(s) · cost indication ${euro(j.estimatedCost)} per service</small></div>`).join('')||'<p>No connected passenger itinerary exists.</p>';};
 f?.addEventListener('change',update);t?.addEventListener('change',update);
}
P.tick=function(dt){
 if(Number.isFinite(+dt)&&dt>0&&state()?.mode!=='advisory'){
  for(const r of routes())if(r.enabled&&!r.leg&&n(r.nextAt)<=now()+n(dt)+1&&n(P.station(r.stops[r.index])?.waiting)===0)cancelLowDemand(r.id);
 }
 prev.tick(dt);if(Number.isFinite(+dt)&&dt>0)autoTick();
};
P.panel=function(){return panel()+prev.panel().replace('Passenger railway · v6.54','Passenger railway · v6.55');};
P.bind=function(root,refresh){prev.bind(root,refresh);bind(root,refresh);};
P.networkOptimizer={state,measurements,recommend,recommendAll,networkForecast,optimize,rotate,cancelLowDemand,journeyChoices,missedConnectionsRecovery,autoTick};
})();

