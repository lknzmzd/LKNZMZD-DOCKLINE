
/* Dockline v6.38 — global cargo assets, maritime scheduling, yard capacity,
   weather, vessel maintenance and insurance. A manifest remains the sole stock
   owner: these records are traceability metadata, never extra inventory. */
(()=>{'use strict';
const G=()=>window.DocklineGlobal,Q=()=>window.DocklineQA,F=()=>window.DocklineFinance,W=()=>window.DocklineWorld;
const COST={yard:14500,craneService:7200,forecast:9800};
const fmt=n=>'€'+Math.round(+n||0).toLocaleString('en-US');
const round=n=>Math.round((+n||0)*100)/100;
const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const hours=()=>Number(W()?.read()?.hours)||0;
const day=()=>Math.floor(hours()/24)+1;
const active=j=>!['delivered','cancelled','failed'].includes(j.status);
function state(){const g=G()?.state();if(!g)return null;
 if(!g.maritime||g.maritime.version!==1)g.maritime={version:1,containers:{},equipment:{yard:0,craneService:0,forecast:0},insurance:'none',departure:'standard',nextContainer:1,statistics:{premiums:0,claims:0,repairs:0,weatherDelay:0,departures:0,craneCycles:0},history:[],lastWeather:null};
 const s=g.maritime;s.containers=s.containers&&typeof s.containers==='object'&&!Array.isArray(s.containers)?s.containers:{};
 s.equipment=s.equipment||{yard:0,craneService:0,forecast:0};for(const k of Object.keys(COST))s.equipment[k]=Math.max(0,Math.min(3,Math.floor(+s.equipment[k]||0)));
 s.statistics=s.statistics||{};for(const k of ['premiums','claims','repairs','weatherDelay','departures','craneCycles'])s.statistics[k]=Number(s.statistics[k])||0;
 s.history=Array.isArray(s.history)?s.history:[];s.insurance=['none','basic','premium'].includes(s.insurance)?s.insurance:'none';s.departure=['standard','priority','economy'].includes(s.departure)?s.departure:'standard';s.nextContainer=Math.max(1,Math.floor(+s.nextContainer||1));return s;
}
function persist(){Q()?.persist?.();}
function log(message){const s=state();s.history.unshift({day:day(),message:String(message).slice(0,160)});s.history.length=Math.min(35,s.history.length);}
function premium(job){const p=state().insurance;if(p==='none')return 0;return Math.max(25,Math.round(job.value*(p==='premium'?.035:.018)));}
function estimatePremium(kind,market,sku,qty){const s=state();if(s.insurance==='none')return 0;const m=G().MARKETS[market],v=G().baseQuote(market,sku,kind)*qty;
 return Math.max(25,Math.round(v*(s.insurance==='premium'?.035:.018)));}
function inventoryCount(job){return Math.ceil(job.qty/(job.mode==='sea'?10:5));}
function yardCapacity(mode){return mode==='sea'?12+state().equipment.yard*8:16+state().equipment.yard*8;}
function yardUsed(mode){const g=G().state();return g.shipments.filter(j=>active(j)&&j.mode===mode&&['customs','customs_held'].includes(j.status)||active(j)&&j.mode===mode&&['loading_queue','loading'].includes(j.terminal?.phase)).reduce((n,j)=>n+(j.terminal?.containers||inventoryCount(j)),0);}
function canBook(mode,qty){const requested=Math.ceil(qty/(mode==='sea'?10:5));const capacity=yardCapacity(mode);return yardUsed(mode)+requested<=capacity?{ok:true}:{ok:false,reason:`Bonded ${mode==='sea'?'container':'air cargo'} yard full: ${yardUsed(mode)}/${capacity} slots occupied. Expand yard capacity or complete loading first.`};}
function track(c,place,phase){if(c.location===place&&c.status===phase)return; c.location=place;c.status=phase;c.history=c.history||[];c.history.push({day:day(),location:place,status:phase});c.history=c.history.slice(-16);}
function ensure(job){const s=state();if(!s||!job)return[];
 const id=String(job.id);if(s.containers[id])return s.containers[id];
 // Backwards compatibility for v6.36/v6.37 saved manifests. Nothing is charged twice.
 const count=inventoryCount(job),unit=job.mode==='sea'?10:5;
 const list=[];for(let i=0;i<count;i++){const amount=Math.min(unit,job.qty-i*unit);const serial='DL-'+String(s.nextContainer++).padStart(6,'0');
  const c={id:serial,shipmentId:job.id,sku:job.sku,units:amount,mode:job.mode,location:'Bonded terminal yard',status:'booked',insured:job.insurancePolicy||'none',history:[]};track(c,'Bonded terminal yard','booked');list.push(c);}
 s.containers[id]=list;return list;}
function register(job){const s=state();if(!s)return;job.insurancePolicy=s.insurance;job.maritime={version:1,condition:100,weatherChecked:false,delayRemaining:0,breakdown:false,repairPaid:0,claimPaid:false,repairCount:0,departureWait:0,departed:false,scheduled:false,weather:'clear',insurancePremium:0,insuredValue:job.value};
 const units=ensure(job);job.maritime.loadPlan='balanced';units.forEach((c,i)=>{c.deckSlot=(i%4)+1;c.craneSequence=i+1;});const p=premium(job);if(p){if(!G().charge(p,'global.insurance',`Cargo insurance premium · manifest #${job.id}`,job.siteId))return {ok:false,reason:'Insurance premium could not be paid'};job.maritime.insurancePremium=p;s.statistics.premiums=round(s.statistics.premiums+p);G().state().spent=round(G().state().spent+p);}
 log(`Manifest #${job.id} registered: ${units.map(c=>c.id).join(', ')}`);return {ok:true};}
function weather(job){const period=Math.floor(day()/8);const key=(job.id*13+period*11+(job.market?.charCodeAt(0)||0)*3)%17;
 return key===0||key===4?'storm':key===2||key===8||key===12?'rough':key===5||key===14?'fog':'clear';}
function departureWait(job){const s=state(),cycle=job.mode==='sea'?150:90;
 const cadence=s.departure==='priority'?.55:s.departure==='economy'?1.6:1;
 return Math.max(10,Math.round((28+((job.id*37+day()*17)%cycle))*cadence));}
function completed(job){const s=state(),m=job.maritime;if(!m)return;
 if(!m.arrivalLogged){m.arrivalLogged=true;s.statistics.departures++;const entries=ensure(job);for(const c of entries)track(c,job.kind==='import'?'Inland warehouse receiving dock':'Overseas destination terminal','terminal_release');
 log(`Manifest #${job.id} reached its destination: ${entries.length} tracked units`);}}
function setLoadPlan(id,policy){const j=G()?.state()?.shipments.find(x=>x.id===Number(id));if(!j||!['balanced','rapid'].includes(policy))return {ok:false,reason:'Unknown loading plan'};if(!['customs','customs_held'].includes(j.status)&&!['loading_queue','pending_customs'].includes(j.terminal?.phase))return {ok:false,reason:'Plan is locked once crane loading begins'};const m=j.maritime||(j.maritime={});if(m.loadPlan===policy)return {ok:true};const extra=policy==='rapid'?180:0;if(extra&&!G().charge(extra,'global.crane_overtime',`Rapid loading plan · manifest #${j.id}`,j.siteId))return {ok:false,reason:'Not enough cash for priority crane team'};if(extra)G().state().spent=round(G().state().spent+extra);m.loadPlan=policy;const all=ensure(j);all.forEach((c,i)=>{c.craneSequence=policy==='rapid'?all.length-i:i+1;c.deckSlot=(i%4)+1;});if(j.terminal?.loadingTotal&&policy==='rapid')j.terminal.loadingTotal=Math.max(12,Math.round(j.terminal.loadingTotal*.86));log(`Manifest #${j.id} loading plan changed to ${policy}`);persist();return {ok:true};}
function onProgress(job){if(!job?.terminal)return;const m=job.terminal,phase=m.phase,items=ensure(job),cMax=items.length;
 let count=0,where='Bonded terminal yard',status=phase;
 if(phase==='loading'){count=Math.min(cMax,Math.floor((m.processed||0)*cMax+1e-6));where='Quayside / cargo gate';}
 if(phase==='loading_queue'){where='Bonded terminal yard';status='awaiting_crane';}
 if(phase==='scheduled_departure'){count=cMax;where='Loaded carrier / scheduled departure';status='awaiting_vessel_slot';}
 if(phase==='voyage'){count=cMax;where=job.mode==='sea'?'At sea aboard vessel':'In flight aboard aircraft';status=job.maritime?.breakdown?'carrier_broken':'in_transit';}
 if(phase==='unloading_queue'||phase==='unloading'){count=cMax;where='Destination terminal unloading area';status='unloading';}
 if(phase==='complete'){count=cMax;where='Terminal released';status='terminal_release';}
 if(job.status==='customs_held'){where='Bonded yard / customs hold';status='customs_hold';}
 items.forEach((c,i)=>{if(phase==='loading'&&i<count)track(c,'Loaded carrier / bay','loaded');else if(i>=count&&phase==='loading')track(c,'Bonded loading yard','pending_crane');else track(c,where,status);});
 if(phase==='loading'||phase==='unloading'){
  const cycles=Math.floor((m.processed||0)*cMax+1e-6);const key=phase==='loading'?'loadCycles':'unloadCycles';const prior=Number(m[key]||0);if(cycles>prior){state().statistics.craneCycles+=cycles-prior;m[key]=cycles;}
 }
}
function beforeTransit(job,dt){const m=job.maritime||(job.maritime={version:1,condition:100,weatherChecked:job.terminal?.phase==='voyage',delayRemaining:0,breakdown:false,repairPaid:0,claimPaid:false,repairCount:0,weather:'clear',legacy:true});
 const s=state(),phase=job.terminal?.phase;if(phase!=='voyage'){onProgress(job);return true;}
 if(m.breakdown){onProgress(job);return false;}
 if(!m.weatherChecked){m.weatherChecked=true;m.weather=weather(job);
  const delay=m.weather==='storm'?165:m.weather==='rough'?90:m.weather==='fog'?45:0;
  m.delayRemaining=s.equipment.forecast?Math.round(delay*(1-.20*s.equipment.forecast)):delay;job.remaining+=m.delayRemaining;
  s.statistics.weatherDelay+=m.delayRemaining;
  if(m.delayRemaining)log(`Manifest #${job.id} delayed by ${m.weather}: ${m.delayRemaining} game seconds`);
  // Deterministic fleet wear/failure is evaluated once per trip. Stored per job.
  const seed=(job.id*17+Math.floor(day()/5)*13+job.market.length*7)%41;
  m.condition=Math.max(12,Math.round(100-job.qty*.12-(job.mode==='sea'?8:4)-(seed%13)));
  if(seed===3){m.breakdown=true;m.failureReason=job.mode==='sea'?'Main engine cooling fault':'Cargo-aircraft hydraulic fault';
   m.repairCost=job.mode==='sea'?1850:2300;log(`Carrier fault on #${job.id}: ${m.failureReason}. Manual repair required.`);onProgress(job);return false;}
 }
 if(m.delayRemaining>0){const consumed=Math.min(dt,m.delayRemaining);m.delayRemaining=Math.max(0,m.delayRemaining-consumed);job.remaining=Math.max(0,job.remaining-consumed);onProgress(job);return false;}
 onProgress(job);return true;
}
function repairedCost(job){return Math.max(400,Math.round((job.maritime?.repairCost||1850)*(1-state().equipment.craneService*.08)));}
function repair(id){const job=G()?.state()?.shipments.find(j=>j.id===Number(id));if(!job||!job.maritime?.breakdown)return {ok:false,reason:'No carrier breakdown requiring repair'};
 const n=repairedCost(job);if(!G().charge(n,'global.vessel_maintenance',`Carrier repair · manifest #${job.id}`,job.siteId))return {ok:false,reason:`Need ${fmt(n)} for carrier repair`};
 const s=state(),m=job.maritime;m.breakdown=false;m.repairCount++;m.repairPaid+=n;s.statistics.repairs+=n;G().state().spent=round(G().state().spent+n);
 const coverage=job.insurancePolicy==='premium'?.75:job.insurancePolicy==='basic'?.35:0;
 let refund=0;if(coverage&&!m.claimPaid){refund=Math.round(n*coverage);const r=F()?.nonOperatingCash?.(refund,'maritime.claim',`Documented carrier breakdown claim #${job.id}`);if(r?.ok){m.claimPaid=true;s.statistics.claims+=refund;}else refund=0;}
 log(`Carrier #${job.id} repaired for ${fmt(n)}${refund?` · insurance recovered ${fmt(refund)}`:''}.`);persist();return {ok:true,cost:n,insuranceRefund:refund};}
function invest(kind){const s=state();if(!COST[kind])return {ok:false,reason:'Unknown yard equipment'};if(s.equipment[kind]>=3)return {ok:false,reason:'Already at maximum upgrade level'};
 if(kind==='yard'&&!G()?.state()?.ports.seaport&&!G()?.state()?.ports.airport)return {ok:false,reason:'Build a port or airport first'};
 const price=COST[kind]*(s.equipment[kind]+1);if(!G().charge(price,'capex',`Cargo operations upgrade: ${kind}`))return {ok:false,reason:`Need ${fmt(price)} cash`};
 s.equipment[kind]++;G().state().spent=round(G().state().spent+price);log(`${kind} level ${s.equipment[kind]} commissioned for ${fmt(price)}`);persist();return {ok:true,cost:price};}
function setInsurance(p){if(!['none','basic','premium'].includes(p))return {ok:false,reason:'Unknown policy'};state().insurance=p;persist();return {ok:true};}
function setDeparture(p){if(!['standard','priority','economy'].includes(p))return {ok:false,reason:'Unknown schedule policy'};state().departure=p;persist();return {ok:true};}
const row=(a,b)=>`<div class="world-bar"><span>${a}</span><strong>${b}</strong></div>`;
function panel(){const s=state(),g=G()?.state();if(!g)return '';
 const jobs=g.shipments.slice(0,12),assets=jobs.flatMap(j=>ensure(j).map(c=>({...c,job:j}))),tracked=Object.values(s.containers).reduce((n,x)=>n+x.length,0);
 return `<section class="world-card maritime-control" id="maritimeControl"><div class="maritime-head"><h3>📦 Advanced Maritime Operations · v6.38</h3><p>Tracked cargo assets, bonded yards, vessel schedules, crane cycles, weather, repairs and multimodal shipment history.</p></div>
 <div class="maritime-kpis"><div><b>${tracked}</b><small>Tracked cargo units</small></div><div><b>${yardUsed('sea')}/${yardCapacity('sea')}</b><small>Sea yard occupied</small></div><div><b>${s.statistics.craneCycles}</b><small>Crane cycles</small></div><div><b>${s.statistics.departures}</b><small>Terminal releases</small></div></div>
 <div class="maritime-controls"><label>Shipment insurance <select id="maritimeInsurance"><option value="none" ${s.insurance==='none'?'selected':''}>No cover · €0</option><option value="basic" ${s.insurance==='basic'?'selected':''}>Basic · 1.8% · 35% repair refund</option><option value="premium" ${s.insurance==='premium'?'selected':''}>Comprehensive · 3.5% · 75% refund</option></select></label>
 <label>Departure schedule <select id="maritimeDeparture"><option value="standard" ${s.departure==='standard'?'selected':''}>Standard timetable</option><option value="priority" ${s.departure==='priority'?'selected':''}>Priority departures</option><option value="economy" ${s.departure==='economy'?'selected':''}>Economy sailings</option></select></label></div>
 ${row('Air cargo yard occupancy',`${yardUsed('air')}/${yardCapacity('air')}`)}${row('Insurance premiums paid',fmt(s.statistics.premiums))}${row('Insurance recoveries (non-revenue)',fmt(s.statistics.claims))}${row('Vessel repair expenses',fmt(s.statistics.repairs))}${row('Weather delay accumulated',s.statistics.weatherDelay+' game seconds')}
 <h4>Yards & maritime infrastructure</h4><div class="maritime-upgrades">${Object.keys(COST).map(k=>`<button type="button" data-maritime-upgrade="${k}" ${s.equipment[k]>=3?'disabled':''}>${({yard:'Expand bonded yard',craneService:'Crane maintenance team',forecast:'Marine weather forecast'}[k])} · L${s.equipment[k]}/3 <b>${s.equipment[k]>=3?'MAX':fmt(COST[k]*(s.equipment[k]+1))}</b></button>`).join('')}</div>
 <h4>Live voyage schedules & cargo assets</h4><div class="maritime-shipments">${jobs.map(j=>{const mm=j.maritime||{},cs=ensure(j);return `<details class="maritime-manifest"><summary><b>#${j.id} · ${j.mode==='sea'?'🚢':'✈'} ${esc(j.sku)} × ${j.qty}</b> <span>${esc(j.terminal?.phase||j.status)}</span></summary>
 <p>${esc(j.kind.toUpperCase())} · ${esc(j.market.toUpperCase())} · ${cs.length} individually numbered ${j.mode==='sea'?'containers':'air cargo pallets'} · Weather: ${esc(mm.weather||'unassessed')} · Carrier condition: ${Number(mm.condition??100)}%</p>
 <p>Loading plan: <strong>${esc(mm.loadPlan||'balanced')}</strong> · ${cs.length} crane cycle(s) per handling leg</p>${(['customs','customs_held'].includes(j.status)||['loading_queue','pending_customs'].includes(j.terminal?.phase))?`<div class="maritime-plan"><button data-maritime-plan="${j.id}:balanced">Balanced plan</button><button data-maritime-plan="${j.id}:rapid">Rapid plan · €180</button></div>`:''}
 ${mm.breakdown?`<p class="maritime-warning">⚠ ${esc(mm.failureReason||'Vessel failure')} — cargo paused, no goods lost</p><button type="button" data-maritime-repair="${j.id}">Repair carrier · ${fmt(repairedCost(j))}</button>`:''}
 <div class="maritime-asset-list">${cs.map(c=>`<details class="maritime-asset-detail"><summary><b>${esc(c.id)}</b><span>${c.units} × ${esc(c.sku)} · ${esc(c.location)}</span></summary><small>${esc(c.status)} · crane sequence ${c.craneSequence||1} · deck bay ${c.deckSlot||1}</small><ol>${(c.history||[]).slice().reverse().map(e=>`<li>Day ${e.day} · ${esc(e.location)} — ${esc(e.status)}</li>`).join('')}</ol></details>`).join('')}</div></details>`;}).join('')||'<p>Book an import or export to create serial-numbered cargo assets.</p>'}</div>
 <p class="statement-note">Cargo IDs are tracing records, not extra inventory. Customs, shipping, import receiving, and export sales remain owned by the existing freight manifests. Weather and carrier failures are fictional simulation events.</p></section>`;
}
function bind(root,refresh){root.querySelector('#maritimeInsurance')?.addEventListener('change',e=>{setInsurance(e.target.value);refresh();});root.querySelector('#maritimeDeparture')?.addEventListener('change',e=>{setDeparture(e.target.value);refresh();});root.querySelectorAll('[data-maritime-upgrade]').forEach(b=>b.addEventListener('click',()=>{const r=invest(b.dataset.maritimeUpgrade);if(!r.ok)alert(r.reason);refresh();}));root.querySelectorAll('[data-maritime-plan]').forEach(b=>b.addEventListener('click',()=>{const [id,policy]=b.dataset.maritimePlan.split(':');const r=setLoadPlan(+id,policy);if(!r.ok)alert(r.reason);refresh();}));root.querySelectorAll('[data-maritime-repair]').forEach(b=>b.addEventListener('click',()=>{const r=repair(+b.dataset.maritimeRepair);if(!r.ok)alert(r.reason);refresh();}));}
window.DocklineMaritime={state,ensure,register,canBook,setLoadPlan,premium,estimatePremium,yardCapacity,yardUsed,weather,departureWait,onProgress,beforeTransit,completed,repair,invest,setInsurance,setDeparture,panel,bind};
})();

