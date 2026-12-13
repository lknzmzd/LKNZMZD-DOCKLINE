
/* Dockline v6.54 — passenger timetable & network planner.
 * Additive world.passenger52.network54; existing passenger trains, passenger52
 * ticket settlement, railway topology, finance and freight manifests remain authoritative.
 * All income is recorded by the existing passenger engine AFTER arrival.
 */
(()=>{'use strict';
const P=window.DocklinePassengers;if(!P||P._v654)return;
const W=()=>window.DocklineWorld,Q=()=>window.DocklineQA;
const prev={state:P.state,dispatch:P.dispatch,tick:P.tick,panel:P.panel,bind:P.bind};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),num=(v,d=0)=>Number.isFinite(+v)?+v:d;
const safe=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const eur=n=>'€'+Math.round(n||0).toLocaleString('en-US');
const clock=()=>num(prev.state()?.clock);
let plannerDispatch=false,draft={stops:[],editing:0};
function state(){const s=prev.state();if(!s)return null;
 if(!s.network54)s.network54={version:1,routes:[],nextId:1,ledger:[],guaranteesHeld:0,guaranteesMet:0,guaranteesMissed:0,scheduledDepartures:0,delays:0};
 const a=s.network54;a.version=1;a.routes=Array.isArray(a.routes)?a.routes:[];a.ledger=Array.isArray(a.ledger)?a.ledger:[];
 a.nextId=Math.max(1,num(a.nextId,1),...a.routes.map(r=>num(r.id)+1));
 for(const r of a.routes){r.stops=Array.isArray(r.stops)?r.stops.map(String):[];r.enabled=!!r.enabled;
  r.index=clamp(Math.floor(num(r.index)),0,Math.max(0,r.stops.length-1));r.direction=r.direction===-1?-1:1;
  r.headway=[1,2,4,6,12].includes(+r.headway)?+r.headway:2;r.dwell=clamp(num(r.dwell,35),12,180);
  r.start=clamp(num(r.start,6),0,23);r.end=clamp(num(r.end,23),0,23);
  r.guarantee=clamp(num(r.guarantee,60),0,240);r.nextAt=num(r.nextAt,clock()+1);
  for(const k of ['completed','boarded','revenue','costs','delays','held','missed','guaranteesMet','guaranteesMissed'])r[k]=num(r[k]);
 }
 return a;
}
function event(s){const a=state();if(!a)return;a.ledger.unshift({when:Math.floor(num(W()?.read()?.hours)),text:String(s).slice(0,200)});a.ledger.length=Math.min(a.ledger.length,80);}
function persist(){Q()?.persist?.();}
function stationIds(){return Object.keys(prev.state()?.stations||{});}
function routeByTrain(id){return state()?.routes.find(r=>r.enabled&&r.trainId===+id)||null;}
function legTime(from,to,train){const tiles=P.route(from,to);if(!tiles||tiles.length<2)return null;
 const klass=P.classes?.[train?.classId]||P.classes?.commuter||{speed:1,expense:1,fare:1};
 const speed=.12*klass.speed;const travel=(tiles.length-1)/speed,boarding=18+(.32*Math.min(train?.capacity||64,64)),alight=16+(.2*Math.min(train?.capacity||64,64));
 return {tiles:tiles.length,travel,seconds:travel+boarding+alight,minutes:(travel+boarding+alight)/5,expense:Math.round((78+tiles.length*.95)*klass.expense)};
}
function forecast(stops,train,headway){let riders=0,revenue=0,costs=0,minutes=0;const klass=P.classes?.[train?.classId]||P.classes?.commuter||{fare:1};
 for(let i=0;i<stops.length-1;i++){const t=legTime(stops[i],stops[i+1],train);if(!t)return null;
  const st=P.station(stops[i]);const expected=clamp(Math.round((st?P.demand(st):0)*Math.max(1,headway)*.75),0,train?.capacity||64);
  const subscribed=P.networkState?.()?.passEnabled?Math.min(.35,.08+(P.networkState()?.subscribers||0)/Math.max(100,W()?.read()?.population||100)):0;
  riders+=expected;revenue+=Math.round(expected*(1-subscribed)*num(prev.state()?.ticketPrice,14)*klass.fare);costs+=t.expense;minutes+=t.minutes;
 }
 return {riders,revenue,costs,margin:revenue-costs,minutes};
}
function validateStops(stops){if(!Array.isArray(stops)||stops.length<2||stops.length>6)return 'Select 2–6 stations.';
 if(stops.some(id=>!P.station(id)))return 'Build all passenger stations before creating the route.';
 for(let i=0;i<stops.length-1;i++){if(String(stops[i])===String(stops[i+1]))return 'Consecutive stops must be different.';
  if(!P.route(stops[i],stops[i+1]))return 'No railway connection between '+P.name(stops[i])+' and '+P.name(stops[i+1]);}
 return '';
}
function scheduleWindow(route){const hour=(Math.floor(num(W()?.read()?.hours))%24+24)%24;
 return route.start<=route.end?hour>=route.start&&hour<=route.end:hour>=route.start||hour<=route.end;
}
function minuteToNextWindow(route){if(scheduleWindow(route))return 0;
 const w=W()?.read(),hr=((Math.floor(num(w?.hours))%24)+24)%24;
 return ((route.start-hr+24)%24)*300-clamp(num(w?.elapsed),0,299);
}
function planRoute(options){const s=prev.state(),a=state();if(!s||!a)return {ok:false,reason:'Passenger railway unavailable'};
 const stops=(options.stops||[]).map(String),invalid=validateStops(stops);if(invalid)return {ok:false,reason:invalid};
 const trainId=+options.trainId,t=s.trains.find(t=>t.id===trainId);if(!t)return {ok:false,reason:'Purchase a passenger train first'};
 const id=+options.id||0,r=id?a.routes.find(x=>x.id===id):null;
 if(id&&!r)return {ok:false,reason:'Route not found'};
 if(r?.leg&&(r.trainId!==trainId||JSON.stringify(r.stops)!==JSON.stringify(stops)))return {ok:false,reason:'Cannot change an active route until its current train arrives'};
 if(t.status!=='idle'&&(r?.trainId!==trainId||JSON.stringify(r?.stops)!==JSON.stringify(stops)))return {ok:false,reason:'Wait until the selected train completes its journey before reassigning the route'};
 if(a.routes.some(x=>x.id!==id&&x.enabled&&x.trainId===trainId))return {ok:false,reason:'That train already operates an enabled passenger route'};
 const start=+options.start,end=+options.end,headway=+options.headway,dwell=+options.dwell,guarantee=+options.guarantee;
 if(!Number.isInteger(start)||start<0||start>23||!Number.isInteger(end)||end<0||end>23)return {ok:false,reason:'Operating hours must be between 00 and 23'};
 if(![1,2,4,6,12].includes(headway))return {ok:false,reason:'Choose a supported departure headway'};
 if(!Number.isFinite(dwell)||dwell<12||dwell>180||!Number.isFinite(guarantee)||guarantee<0||guarantee>240)return {ok:false,reason:'Invalid platform dwell or connection guarantee'};
 let target=r;if(!target){target={id:a.nextId++,completed:0,boarded:0,revenue:0,costs:0,delays:0,held:0,missed:0,guaranteesMet:0,guaranteesMissed:0,index:0,direction:1,leg:null};a.routes.push(target);}
 const changed=JSON.stringify(target.stops)!==JSON.stringify(stops)||target.trainId!==trainId;
 Object.assign(target,{name:String(options.name||'Passenger service').trim().slice(0,48)||'Passenger service',trainId,stops,headway,start,end,dwell,guarantee,enabled:options.enabled!==undefined?!!options.enabled:(r?r.enabled:true)});
 if(changed){target.index=0;target.direction=1;target.leg=null;target.nextAt=clock()+2;}
 if(!target.nextAt||target.nextAt<clock()-3600)target.nextAt=clock()+2;
 // The legacy heuristic automatic scheduler must not hijack a route-managed train.
 event((r?'Updated':'Created')+' '+target.name+' · '+stops.map(P.name).join(' → '));persist();return {ok:true,id:target.id};
}
function modifyRoute(id,patch){const r=state()?.routes.find(r=>r.id===+id);if(!r)return {ok:false,reason:'Unknown route'};
 const train=prev.state()?.trains.find(t=>t.id===r.trainId);
 if(patch.enabled===false){r.enabled=false;event('Paused route '+r.name);persist();return {ok:true};}
 if(patch.enabled===true){if(state().routes.some(v=>v.id!==r.id&&v.enabled&&v.trainId===r.trainId))return {ok:false,reason:'Train already assigned to another service'};
 r.enabled=true;r.nextAt=Math.max(clock()+1,r.nextAt||0);event('Resumed route '+r.name);persist();return {ok:true};}
 if(patch.delete){if(train?.status!=='idle'||r.leg)return {ok:false,reason:'Wait for the current train to finish before removing its route'};
 state().routes=state().routes.filter(v=>v.id!==r.id);event('Deleted '+r.name);persist();return {ok:true};}
 return {ok:false,reason:'Unsupported action'};
}
function nextIndex(route){const i=route.index+route.direction;if(i>=0&&i<route.stops.length)return i;return route.index-route.direction;}
function connectionsFor(r,from,to){if(r.guarantee<=0||P.station(from)?.design!=='interchange')return {hold:false};const a=state(),s=prev.state(),now=clock();
 // Guarantee only a matching inbound service at the departing station with an
 // onward passenger transfer to this departure's destination. Never hold forever.
 for(const other of a.routes){if(other.id===r.id||!other.enabled||!other.leg||other.leg.to!==from)continue;
  const t=s.trains.find(t=>t.id===other.trainId);if(!t||t.status==='idle')continue;
  const prior=other.leg.from;
  // A source need not be the same as this route's destination; transfers are for onward journeys.
  if(prior===to)continue;
  const eta=t.status==='moving'?(Math.max(0,t.path.length-1-t.progress)/(.12*(P.classes?.[t.classId]?.speed||1))+16+Math.ceil(t.boarded*.2))
   :t.status==='boarding'?t.stageTimer+(Math.max(0,t.path.length-1)/(.12*(P.classes?.[t.classId]?.speed||1)))+20
   :t.status==='alighting'?t.stageTimer:30;
  if(eta>r.guarantee+60)continue; // Too far away to promise a connection.
  if(!r.holdStarted)r.holdStarted=now;
  if(now-r.holdStarted<r.guarantee){return {hold:true,from:prior,eta:Math.round(eta)};}
  if(!r.holdExpired){r.missed++;r.guaranteesMissed++;a.guaranteesMissed++;r.holdExpired=true;event('Connection guarantee expired: '+r.name+' at '+P.name(from));}
 }
 return {hold:false};
}
function dispatchRoute(r){const s=prev.state(),t=s.trains.find(t=>t.id===r.trainId);if(!t||t.status!=='idle'||r.leg)return;
 if(r.stops.length<2)return;
 const from=r.stops[r.index],target=nextIndex(r),to=r.stops[target];if(!to)return;
 const now=clock();if(now+1e-6<r.nextAt)return;
 if(r.index===0||r.index===r.stops.length-1){const wait=minuteToNextWindow(r);if(wait>0){r.nextAt=now+wait;return;}}
 const connection=connectionsFor(r,from,to);if(connection.hold){if(!r.holdCounted){r.held++;state().guaranteesHeld++;r.holdCounted=true;}r.nextAt=now+3;return;}
 // If a prior connecting service reached the platform, the remaining outgoing
 // passenger queue is handled by the actual v6.53 P.dispatch reservation logic.
 const late=Math.max(0,now-r.nextAt);plannerDispatch=true;let result;
 try{result=prev.dispatch(t.id,from,to);}finally{plannerDispatch=false;}
 if(!result?.ok){r.lastBlock=result?.reason||'Departure unavailable';r.nextAt=now+Math.min(30,Math.max(8,r.dwell));return;}
 const revenue=num(t.ticketAmount),costs=num(t.serviceCost);r.leg={from,to,toIndex:target,startedAt:now,boarded:t.boarded,revenue,costs,journeyBefore:t.journeys||0};
 if(r.pendingGuarantee&&t.transferTravelers>0){r.guaranteesMet++;state().guaranteesMet++;event(r.name+': '+t.transferTravelers+' guaranteed connecting passengers boarded');}r.pendingGuarantee=false;
 r.lastBlock='';r.holdStarted=0;r.holdExpired=false;r.holdCounted=false;r.lastDeparture=now;r.lastLate=late;
 if(late>30){r.delays++;state().delays++;}state().scheduledDepartures++;
 event(r.name+': '+t.label+' departed '+P.name(from)+' → '+P.name(to)+' ('+t.boarded+' passengers)');persist();
}
function settleRoute(r){const t=prev.state()?.trains.find(t=>t.id===r.trainId);const leg=r.leg;if(!t||!leg||t.status!=='idle'||(t.journeys||0)<=leg.journeyBefore)return false;
 r.completed++;r.boarded+=leg.boarded;r.revenue+=leg.revenue;r.costs+=leg.costs;
 const s=state();
 // Transfer a subset of through passengers into a REAL waiting queue at an
 // interchange. Onward ticket settlement remains owned by v6.53 dispatch.
 const hub=P.station(leg.to);if(hub?.design==='interchange'){
  const onward=s.routes.find(other=>other.enabled&&other.id!==r.id&&other.stops[other.index]===leg.to&&other.stops[other.index+other.direction]&&other.stops[other.index+other.direction]!==leg.from);
  if(onward){const count=Math.floor(leg.boarded*.25);if(count>0){hub.waiting+=count;P.networkState().transfers.push({hub:leg.to,final:onward.stops[onward.index+onward.direction],waiting:count,sourceRoute:r.id});P.networkState().transfersQueued+=count;onward.pendingGuarantee=!!onward.holdStarted;event(count+' passengers transferring at '+P.name(leg.to)+' to '+onward.name);}}
 }
 s.ledger.unshift({when:Math.floor(num(W()?.read()?.hours)),route:r.name,routeId:r.id,trainId:r.trainId,boarded:leg.boarded,revenue:leg.revenue,cost:leg.costs,from:leg.from,to:leg.to,text:r.name+' · '+leg.boarded+' passengers · '+eur(leg.revenue-leg.costs)});s.ledger.length=Math.min(s.ledger.length,80);
 r.index=leg.toIndex;r.direction=r.index===r.stops.length-1?-1:r.index===0?1:r.direction;
 r.leg=null;r.nextAt=clock()+((r.index===0||r.index===r.stops.length-1)?r.headway*300:r.dwell);
 r.holdStarted=0;r.holdExpired=false;r.holdCounted=false;persist();return true;
}
P.dispatch=function(id,from,to){if(!plannerDispatch&&routeByTrain(+id))return {ok:false,reason:'This train belongs to a recurring route. Pause its timetable before manual dispatch.'};return prev.dispatch(id,from,to);};
P.tick=function(dt){prev.tick(dt);const a=state();if(!a||!Number.isFinite(dt)||dt<=0)return;
 // Do not create an alternative passenger or finance tick. Existing dispatch
 // and settlement are called exactly once by v6.53; the planner only schedules.
 for(const r of a.routes){if(r.leg)settleRoute(r);if(!r.enabled||r.leg)continue;dispatchRoute(r);}
};
function routeInfo(r){const t=prev.state()?.trains.find(t=>t.id===r.trainId);const f=forecast(r.stops,t,r.headway);return {...f,train:t};}
function timetable(){const a=state(),s=prev.state(),now=clock();return a.routes.map(r=>({id:r.id,name:r.name,trainId:r.trainId,trainLabel:s.trains.find(t=>t.id===r.trainId)?.label||'Unavailable',enabled:r.enabled,stops:[...r.stops],nextDepartureSeconds:Math.max(0,r.nextAt-now),status:r.leg?'In service':r.lastBlock||'Scheduled',revenue:r.revenue,costs:r.costs,net:r.revenue-r.costs,completed:r.completed}));}
function demandBoard(){const s=prev.state(),stations=Object.values(s.stations),hour=Math.floor(num(W()?.read()?.hours))%24;
 const rush=(hour>=6&&hour<=9)||(hour>=16&&hour<=19);const multiplier=rush?1.8:hour>=23||hour<=4?.35:1;
 return stations.map(st=>{const current=P.demand(st),neutral=Math.max(0,Math.round(current/multiplier)),peak=Math.round(neutral*1.8),night=Math.round(neutral*.35);
 const design=P.stationDesigns?.[st.design],capacity=(design?.capacity||95)+st.platforms*45+st.staff*15;
 return {id:st.id,name:P.name(st.id),now:current,peak,night,waiting:Math.floor(st.waiting),capacity,pressure:Math.min(999,Math.round(100*(st.waiting+peak)/Math.max(1,capacity)))};});
}
function opt(items,selected){return items.map(x=>`<option value="${safe(x[0])}" ${String(x[0])===String(selected)?'selected':''}>${safe(x[1])}</option>`).join('');}
function getDraft(){if(!draft.stops.length)draft.stops=stationIds().slice(0,2);return draft;}
function stopsView(stops){return `<div class="ps54-stopline">${stops.map((st,i)=>`<span><b>${i+1}</b>${safe(P.name(st))}</span>${i<stops.length-1?'<i>→</i>':''}`).join('')}</div>`;}
function routeMap(stops){if(stops.length<2)return '';
 const points=[];for(let i=0;i<stops.length-1;i++){const segment=P.route(stops[i],stops[i+1])||[];
  for(const tile of segment){const [x,y]=String(tile).split(',').map(Number);if(Number.isFinite(x)&&Number.isFinite(y))points.push(`${(11+x*2.6).toFixed(1)},${(10+y*1.45).toFixed(1)}`);}}
 const terminals=P.terminals?.()||[];
 const dots=stops.map((id,i)=>{const t=terminals.find(t=>String(t.id)===String(id));if(!t)return '';
 const x=11+num(t.x)*2.6,y=10+num(t.y)*1.45;
 return `<circle cx="${x}" cy="${y}" r="4.5" fill="#b9ffb6" stroke="#183d39" stroke-width="1.7"/><text x="${x+6}" y="${y-5}" fill="#d9fbf3" font-size="8">${safe(String(i+1)+'. '+P.name(id).slice(0,16))}</text>`;}).join('');
 return `<svg class="ps54-map" viewBox="0 0 340 140" role="img" aria-label="Railway route on the actual regional track network"><rect width="340" height="140" rx="8" fill="#0c232e"/>${Array.from({length:6},(_,i)=>`<path d="M0 ${i*25} H340" stroke="#25434c" stroke-width=".7"/>`).join('')}<polyline points="${points.join(' ')}" fill="none" stroke="#80d7ae" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${dots}</svg>`;
}
function trainSummary(){const a=state(),s=prev.state();return `<div class="ps54-train-table"><div class="ps54-train-row ps54-train-head"><span>Train</span><span>Seats filled</span><span>Ticket €</span><span>Costs €</span><span>Net €</span></div>${s.trains.map(t=>{const r=a.routes.find(r=>r.trainId===t.id),fill=r?.completed?Math.round(100*r.boarded/(r.completed*Math.max(1,t.capacity))):0;return `<div class="ps54-train-row"><span title="${safe(t.label)}">${safe(t.label)}</span><span>${r?fill+'%':'—'}</span><span>${r?eur(r.revenue):'—'}</span><span>${r?eur(r.costs):'—'}</span><span>${r?eur(r.revenue-r.costs):'—'}</span></div>`}).join('')}</div><p class="ps54-note">Train profitability covers completed managed services only. Station payroll, infrastructure depreciation and unscheduled services remain in company-wide finance.</p>`;}
function fieldHour(id,selected){return `<select id="${id}">${Array.from({length:24},(_,i)=>`<option value="${i}" ${i===selected?'selected':''}>${String(i).padStart(2,'0')}:00</option>`).join('')}</select>`;}
function panel(){const a=state(),s=prev.state();if(!a||!s)return '';
 const d=getDraft(),editing=a.routes.find(r=>r.id===d.editing),chosen={name:'Regional Line',start:Math.floor(num(W()?.read()?.hours))%24,end:23,headway:2,dwell:35,guarantee:60,trainId:s.trains.find(t=>t.status==='idle')?.id||s.trains[0]?.id,enabled:true,...(editing||{}),...(d.form||{})};
 const options=stationIds().map(id=>[id,P.name(id)]),classes=s.trains.map(t=>[t.id,t.label+' · '+(P.classes?.[t.classId]?.label||'Commuter')+' · '+t.status]);
 const f=s.trains.length?forecast(d.stops,s.trains.find(t=>t.id===+chosen.trainId),chosen.headway):null;
 return `<div id="ps54Planner" class="world-card passenger-dashboard passenger-v654"><h3>🗺️ v6.54 · Passenger Network Planner</h3><p>Plan recurring multi-stop services on your real connected railway. Train dispatch, tickets and cargo separation remain managed by the existing simulation.</p>
 <div class="ps54-tabs"><button type="button" class="ps54-tab selected" data-ps54-view="routes">Route editor</button><button type="button" class="ps54-tab" data-ps54-view="timetable">Timetable &amp; earnings</button><button type="button" class="ps54-tab" data-ps54-view="demand">Demand forecasts</button></div>
 <section class="ps54-view" data-view="routes"><h4>${editing?'Edit Route #'+editing.id:'Create a multi-stop service'}</h4><label>Route name</label><input id="ps54Name" type="text" maxlength="48" placeholder="Regional Line A" value="${safe(chosen.name)}"/><label>Assigned train</label><select id="ps54Train">${opt(classes,chosen.trainId)}</select>
 <label>Ordered stops (2–6)</label><div id="ps54Stops">${d.stops.map((st,i)=>`<div class="ps54-stop"><b>${i+1}</b><select data-stop="${i}">${opt(options,st)}</select><button type="button" data-move="${i}" data-dir="-1" title="Move up">↑</button><button type="button" data-move="${i}" data-dir="1" title="Move down">↓</button><button type="button" data-remove="${i}" title="Remove stop">×</button></div>`).join('')}</div>
 <button type="button" id="ps54AddStop">＋ Add stop</button><div class="ps54-preview">${stopsView(d.stops)}${routeMap(d.stops)}<small>Train runs through each stop, then reverses at the end of the line. Map traces existing railway tiles.</small></div>
 <div class="ps54-grid"><label>Service starts${fieldHour('ps54Start',chosen.start)}</label><label>Service ends${fieldHour('ps54End',chosen.end)}</label><label>End-terminal headway<select id="ps54Headway">${opt([1,2,4,6,12].map(i=>[i,'Every '+i+' game hour'+(i===1?'':'s')]),chosen.headway)}</select></label><label>Intermediate stop dwell<select id="ps54Dwell">${opt([20,35,60,90,120].map(i=>[i,i+' simulated seconds']),chosen.dwell)}</select></label><label>Connection protection<select id="ps54Guarantee">${opt([[0,'Off'],[30,'30 s'],[60,'60 s'],[120,'120 s'],[180,'180 s'],[240,'240 s']],chosen.guarantee)}</select></label></div>
 <p class="ps54-note">Time is based on Dockline game hours (300 simulated seconds per hour). Connections hold only when an inbound passenger train is approaching; normal signal and platform safety still applies.</p>
 ${f?`<div class="passenger-metrics"><span><small>One-way route ETA</small><b>${Math.round(f.minutes)} min</b></span><span><small>Projected margin</small><b>${eur(f.margin)}</b></span><span><small>Potential boardings</small><b>${f.riders}</b></span><span><small>Estimated service cost</small><b>${eur(f.costs)}</b></span></div>`:'<p class="ps54-warn">Add connected stations and a train to preview the route.</p>'}
 <div class="passenger-actions"><button id="ps54Save" class="primary">${editing?'Save timetable':'Create recurring service'}</button><button id="ps54Reset" type="button">New route</button></div></section>
 <section class="ps54-view" data-view="timetable" hidden><h4>Recurring route dashboard</h4><p class="ps54-note">Revenue and costs below come from completed real train journeys, not forecasts. Station payroll is reported separately in company finance.</p>
 <div class="passenger-metrics"><span><small>Active services</small><b>${a.routes.filter(r=>r.enabled).length}</b></span><span><small>Completed route legs</small><b>${a.routes.reduce((n,r)=>n+r.completed,0)}</b></span><span><small>Recorded ticket revenue</small><b>${eur(a.routes.reduce((n,r)=>n+r.revenue,0))}</b></span><span><small>Train operating margin</small><b>${eur(a.routes.reduce((n,r)=>n+r.revenue-r.costs,0))}</b></span></div>
 <div class="ps54-routes">${a.routes.map(r=>{const stats=routeInfo(r),seconds=Math.round(Math.max(0,r.nextAt-clock()));return `<article class="ps54-route"><header><strong>${safe(r.name)}</strong><em>${r.enabled?'● Active':'○ Paused'}</em></header>${stopsView(r.stops)}<div class="ps54-kpis"><span>${safe(stats.train?.label||'No train')}</span><span>${r.leg?'On route':r.lastBlock?safe(r.lastBlock):'Next in '+Math.ceil(seconds/60)+' min'}</span><span>${r.completed} legs · ${r.boarded} passengers</span><span>${eur(r.revenue)} sales / ${eur(r.costs)} costs</span><strong>Operating margin ${eur(r.revenue-r.costs)}</strong></div><div class="passenger-actions"><button data-edit="${r.id}">Edit</button><button data-toggle="${r.id}" data-enabled="${r.enabled?'0':'1'}">${r.enabled?'Pause':'Resume'}</button><button data-delete="${r.id}">Delete</button></div></article>`}).join('')||'<p>No recurring lines yet. Use the Route Editor to create the first service.</p>'}</div>
 <h4>Per-train profitability</h4>${trainSummary()}<h4>Recent completed train journeys</h4><div class="ps54-ledger">${a.ledger.filter(x=>x.routeId&&x.boarded!==undefined).slice(0,12).map(x=>`<div><b>${safe(x.route)}</b><small>${safe(P.name(x.from))} → ${safe(P.name(x.to))} · ${x.boarded} passengers · ${eur(x.revenue)} revenue / ${eur(x.cost)} cost</small></div>`).join('')||'<small>No completed routes yet.</small>'}</div><button id="ps54Export">Export route report CSV</button></section>
 <section class="ps54-view" data-view="demand" hidden><h4>Station passenger-demand forecast</h4><p class="ps54-note">Estimates based on current city population, station location, staff, satisfaction and game-hour commuting patterns. Not guaranteed sales.</p>
 ${demandBoard().map(st=>`<div class="ps54-demand"><header><strong>${safe(st.name)}</strong><small>${st.waiting}/${st.capacity} waiting capacity</small></header><div class="ps54-bars"><label>Current <b>${st.now}/h</b><i style="width:${Math.min(100,st.now*100/Math.max(1,st.peak))}%"></i></label><label>Peak commute <b>${st.peak}/h</b><i style="width:100%"></i></label><label>Night <b>${st.night}/h</b><i style="width:${Math.min(100,st.night*100/Math.max(1,st.peak))}%"></i></label></div><small>${st.pressure>90?'⚠ Potential overcrowding at peak':st.pressure>65?'Moderate platform demand':'Capacity available'}</small></div>`).join('')||'<p>Open a passenger station to see projected demand.</p>'}
 <h4>Connection protection</h4><div class="ps54-kpis"><span>Protected departure holds: ${a.guaranteesHeld}</span><span>Connections made: ${a.guaranteesMet}</span><span>Expired connections: ${a.guaranteesMissed}</span><span>Departures: ${a.scheduledDepartures}</span></div></section></div>`;
}
function exportCSV(){const a=state();const rows=[['Route ID','Route','Train','Stops','Completed legs','Passengers','Ticket revenue EUR','Traction & crew EUR','Operating margin EUR','Delays','Guaranteed holds','Missed connections']];for(const r of a.routes)rows.push([r.id,r.name,r.trainId,r.stops.map(P.name).join(' > '),r.completed,r.boarded,r.revenue,r.costs,r.revenue-r.costs,r.delays,r.held,r.guaranteesMissed]);return rows.map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');}
function bind(root,refresh){const node=root.querySelector('#ps54Planner');if(!node)return;
 const $=id=>node.querySelector('#'+id);let active='routes';let pendingRefresh=false;const deferRefresh=(view='routes')=>{if(pendingRefresh)return;pendingRefresh=true;requestAnimationFrame(()=>{pendingRefresh=false;refresh();document.querySelector('#ps54Planner [data-ps54-view="'+view+'"]')?.click();});};
 function show(view){active=view;node.querySelectorAll('.ps54-view').forEach(e=>e.hidden=e.dataset.view!==view);node.querySelectorAll('.ps54-tab').forEach(e=>e.classList.toggle('selected',e.dataset.ps54View===view));}
 node.querySelectorAll('[data-ps54-view]').forEach(b=>b.addEventListener('click',()=>show(b.dataset.ps54View)));
 const alertResult=r=>{if(!r?.ok){window.alert?.(r?.reason||'Operation unavailable');return;}if(r.id&&draft.editing===0)draft.editing=r.id;deferRefresh();};
 const updateDraft=()=>{draft.stops=Array.from(node.querySelectorAll('[data-stop]')).map(x=>x.value);draft.form={name:$('ps54Name')?.value,trainId:$('ps54Train')?.value,start:+$('ps54Start')?.value,end:+$('ps54End')?.value,headway:+$('ps54Headway')?.value,dwell:+$('ps54Dwell')?.value,guarantee:+$('ps54Guarantee')?.value};};
 node.querySelectorAll('[data-stop]').forEach(el=>el.addEventListener('change',e=>{draft.stops[+e.target.dataset.stop]=e.target.value;deferRefresh();}));
 $('ps54AddStop')?.addEventListener('click',()=>{updateDraft();if(draft.stops.length<6){const ids=stationIds();draft.stops.push(ids.find(id=>id!==draft.stops.at(-1))||ids[0]||'port');deferRefresh();}});
 node.querySelectorAll('[data-remove]').forEach(b=>b.addEventListener('click',()=>{updateDraft();if(draft.stops.length>2){draft.stops.splice(+b.dataset.remove,1);deferRefresh();}}));
 node.querySelectorAll('[data-move]').forEach(b=>b.addEventListener('click',()=>{updateDraft();const i=+b.dataset.move,j=i+(+b.dataset.dir);if(j>=0&&j<draft.stops.length){[draft.stops[i],draft.stops[j]]=[draft.stops[j],draft.stops[i]];deferRefresh();}}));
 $('ps54Save')?.addEventListener('click',()=>{updateDraft();alertResult(planRoute({id:draft.editing,stops:draft.stops,trainId:$('ps54Train').value,name:$('ps54Name').value,start:$('ps54Start').value,end:$('ps54End').value,headway:$('ps54Headway').value,dwell:$('ps54Dwell').value,guarantee:$('ps54Guarantee').value}));});
 $('ps54Reset')?.addEventListener('click',()=>{draft={stops:stationIds().slice(0,2),editing:0};deferRefresh();});
 node.querySelectorAll('[data-edit]').forEach(b=>b.addEventListener('click',()=>{const r=state().routes.find(r=>r.id===+b.dataset.edit);if(!r)return;draft={stops:[...r.stops],editing:r.id,form:null};deferRefresh();}));
 node.querySelectorAll('[data-toggle]').forEach(b=>b.addEventListener('click',()=>alertResult(modifyRoute(+b.dataset.toggle,{enabled:b.dataset.enabled==='1'}))));
 node.querySelectorAll('[data-delete]').forEach(b=>b.addEventListener('click',()=>alertResult(modifyRoute(+b.dataset.delete,{delete:true}))));
 $('ps54Export')?.addEventListener('click',()=>{const csv=exportCSV(),blob=new Blob([csv],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Dockline_v654_Passenger_Routes.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);});
}
P.panel=function(){return panel()+prev.panel().replace('Passenger railway · v6.53','Passenger railway · v6.54');};
P.bind=function(root,refresh){prev.bind(root,refresh);bind(root,refresh);};
P.networkPlanner={state,planRoute,modifyRoute,forecast,legTime,timetable,demandBoard,exportCSV,validateStops,dispatchRoute};
P._v654=true;
})();

