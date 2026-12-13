
/* Dockline v6.53 — passenger network, train classes, transfers, station operations.
 * Extends v6.52 authoritative world.passenger52 + finance; never mutates freight inventory.
 * Historic train records default to commuter class, older station records remain usable. */
(()=>{'use strict';
const P=window.DocklinePassengers;if(!P)return;
const W=()=>window.DocklineWorld,Q=()=>window.DocklineQA,F=()=>window.DocklineFinance;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const eur=n=>'€'+Math.round(n||0).toLocaleString('en-US');const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const CLASSES={commuter:{label:'Commuter EMU',capacity:64,cost:68500,speed:1,expense:1,fare:1},regional:{label:'Regional Intercity',capacity:112,cost:124000,speed:1.23,expense:1.55,fare:1.45},express:{label:'Express Rail',capacity:88,cost:159000,speed:1.55,expense:2.1,fare:1.8}};
const DESIGNS={basic:{label:'Local station',cost:0,capacity:95,boost:0},commuter:{label:'Commuter hub',cost:12500,capacity:180,boost:3},interchange:{label:'Interchange terminal',cost:28500,capacity:290,boost:7},intercity:{label:'Intercity station',cost:36000,capacity:230,boost:5}};
const originals={state:P.state,purchaseTrain:P.purchaseTrain,dispatch:P.dispatch,tick:P.tick,panel:P.panel,bind:P.bind,buildStation:P.buildStation,platform:P.platform};
const num=(x,d=0)=>Number.isFinite(+x)?+x:d;
function state(){const s=originals.state();if(!s)return null;
 if(!s.network53)s.network53={version:2,satisfaction:78,overcrowding:0,denied:0,transfers:[],transfersCompleted:0,transfersQueued:0,subscribers:0,passPrice:39,passesSold:0,passRevenue:0,passMonth:-1,passTrips:0,passEnabled:false,lastHour:-1,ledger:[],platformHolds:{},ticketPolicy:'balanced'};
 const a=s.network53;a.version=2;a.satisfaction=clamp(num(a.satisfaction,78),0,100);a.transfers=Array.isArray(a.transfers)?a.transfers:[];a.ledger=Array.isArray(a.ledger)?a.ledger:[];a.passPrice=clamp(num(a.passPrice,39),18,120);a.subscribers=Math.max(0,num(a.subscribers));a.passMonth=num(a.passMonth,-1);
 for(const st of Object.values(s.stations)){if(!DESIGNS[st.design])st.design='basic';st.quality=clamp(num(st.quality,75),0,100);st.queueLost=Math.max(0,num(st.queueLost));st.id=String(st.id);}
 for(const t of s.trains){if(!CLASSES[t.classId])t.classId='commuter';if(!Number.isFinite(+t.capacity)||t.capacity<=0)t.capacity=CLASSES[t.classId].capacity;if(!t.platformFrom)t.platformFrom=0;if(!t.platformTo)t.platformTo=0;}
 return a;
}
function record(message){const a=state();a.ledger.unshift({at:Math.floor(W()?.read()?.hours||0),message});a.ledger=a.ledger.slice(0,36);}
function debit(amount,category,description,site=0,capex=false){const cash=Q()?.state();if(!cash||amount<=0||cash.cash<amount)return false;cash.cash-=amount;cash.expenses+=amount;
 if(capex)F()?.tagCapex?.(amount,site,category,description);else F()?.tagExpense?.(amount,site,category,description);
 if(!capex)P.state().costs+=amount;return true;}
function credit(amount,category,description){const cash=Q()?.state();if(!cash||amount<=0)return false;cash.cash+=amount;cash.earned+=amount;F()?.tagRevenue?.(amount,0,category,description);P.state().revenue+=amount;return true;}
function persist(){Q()?.persist?.();}
function locationValue(id){return String(id)==='port'?0:(Number(id)||0);}
P.state=function(){originals.state();state();return originals.state();};
P.buildStation=function(id){const r=originals.buildStation(id);if(r?.ok)state();return r;};
P.purchaseTrain=function(kind='commuter'){if(!CLASSES[kind])return {ok:false,reason:'Unknown passenger train class'};const c=CLASSES[kind],cash=Q()?.state();if(!cash||cash.cash<c.cost)return {ok:false,reason:'Need '+eur(c.cost)+' for '+c.label};
 const r=originals.purchaseTrain();if(!r?.ok)return r;const diff=c.cost-68500;if(diff){cash.cash-=diff;cash.expenses+=diff;F()?.tagCapex?.(diff,0,'rail.passenger.rollingstock',c.label+' premium');}
 const t=P.state().trains.find(t=>t.id===r.id);t.classId=kind;t.capacity=c.capacity;t.label=(kind==='commuter'?'DL-P':kind==='regional'?'DL-IC':'DL-X')+String(t.id).padStart(3,'0');
 record('Purchased '+c.label+' '+t.label);persist();return {...r,kind};};
P.upgradeStation=function(id,design){const a=state(),st=P.station(id),d=DESIGNS[design];if(!st||!d)return {ok:false,reason:'Build a station and choose a valid design'};
 if(st.design===design)return {ok:false,reason:'This design is already installed'};const cost=d.cost;if(!debit(cost,'rail.passenger.stationdesign','Redesign '+P.name(id)+' as '+d.label,locationValue(id),true))return {ok:false,reason:'Need '+eur(cost)};
 st.design=design;st.quality=clamp(st.quality+6,0,100);record(P.name(id)+' upgraded to '+d.label);persist();return {ok:true};};
P.setPassPrice=function(amount){amount=num(amount,0);if(amount<18||amount>120)return {ok:false,reason:'Choose €18–€120 for a 30-day pass'};state().passPrice=amount;persist();return {ok:true};};
P.setPassEnabled=function(value){state().passEnabled=!!value;persist();return {ok:true};};
P.sellMonthlyPasses=function(){const a=state(),w=W()?.read(),month=Math.floor(Math.max(0,num(w?.hours))/720);if(!a.passEnabled)return {ok:false,reason:'Enable passenger subscriptions first'};if(a.passMonth===month)return {ok:false,reason:'Commuter passes have already been issued this billing month'};
 const stations=Object.values(P.state().stations);if(!stations.length)return {ok:false,reason:'Build a passenger station first'};
 const pop=Math.max(0,num(w?.population,24)),avgQ=stations.reduce((n,s)=>n+num(s.quality,75),0)/stations.length;
 const purchasers=clamp(Math.floor(pop*.065*stations.length*.28*(avgQ/75)),1,Math.max(1,Math.floor(pop*.22)));
 const amount=purchasers*a.passPrice;if(!credit(amount,'rail.passenger.subscriptions','30-day passenger season passes'))return {ok:false,reason:'Cannot settle subscriptions'};
 a.passMonth=month;a.subscribers=purchasers;a.passesSold+=purchasers;a.passRevenue+=amount;record(`${purchasers} season passes issued for ${eur(amount)} (month ${month+1})`);persist();return {ok:true,passengers:purchasers,amount};};
function platformsInUse(id,excludeId){return P.state().trains.filter(t=>t.id!==excludeId&&((t.status==='boarding'&&String(t.origin)===String(id))||((t.status==='alighting'||t.status==='moving')&&String(t.destination)===String(id)))).map(t=>t.status==='boarding'&&String(t.origin)===String(id)?num(t.platformFrom):num(t.platformTo)).filter(x=>x>0);}
function availablePlatform(id,excludeId){const st=P.station(id);if(!st)return 0;const used=platformsInUse(id,excludeId);for(let n=1;n<=st.platforms;n++)if(!used.includes(n))return n;return 0;}
P.dispatch=function(id,from,to){state();const a=state(),s=P.state(),t=s.trains.find(t=>t.id===+id);from=String(from);to=String(to);
 if(!t)return {ok:false,reason:'Select a passenger train'};const kind=CLASSES[t.classId]||CLASSES.commuter;
 if(kind!==CLASSES.commuter&&((P.station(from)?.staff||0)<2||(P.station(to)?.staff||0)<2))return {ok:false,reason:'Regional and Express services require two attendants at both stations'};
 if(kind===CLASSES.express&&((P.station(from)?.platforms||0)<2||(P.station(to)?.platforms||0)<2))return {ok:false,reason:'Express services require two platforms at each end'};
 const pf=availablePlatform(from,t.id),pt=availablePlatform(to,t.id);if(!pf||!pt)return {ok:false,reason:'No free platform for this service'};
 const originStation=P.station(from);const reservedOther=a.transfers.filter(x=>x.hub===from&&x.final!==to).reduce((sum,x)=>sum+x.waiting,0);
 if(originStation.waiting-reservedOther<1)return {ok:false,reason:'Only reserved connecting passengers are waiting for other destinations'};
 originStation.waiting-=reservedOther;
 let result;try{result=originals.dispatch(id,from,to);}finally{originStation.waiting+=reservedOther;}
 if(!result?.ok){a.denied++;return result;}
 t.platformFrom=pf;t.platformTo=pt;t.transferPlan=null;t.transferTravelers=0;t.transferArrival=0;
 const transfer=a.transfers.find(x=>x.hub===from&&x.final===to&&x.waiting>0);if(transfer){const count=Math.min(t.boarded,transfer.waiting);transfer.waiting-=count;t.transferTravelers=count;if(!transfer.waiting)a.transfers=a.transfers.filter(x=>x.waiting>0);record(`${count} connecting passengers boarded ${t.label} via ${P.name(from)}`);}
 const subscriptionShare=a.passEnabled&&a.subscribers>0?Math.min(t.boarded,Math.round(t.boarded*Math.min(.55,a.subscribers/Math.max(5,(W()?.read()?.population||25))))):0;
 t.subscriberCount=subscriptionShare;a.passTrips+=subscriptionShare;
 t.ticketAmount=Math.round((t.boarded-subscriptionShare)*s.ticketPrice*kind.fare);
 t.serviceCost=Math.round(t.serviceCost*kind.expense);
 t.speedFactor=kind.speed;
 record(`${t.label} assigned platforms ${pf} → ${pt}; ${t.boarded} passengers`);persist();return {...result,platformFrom:pf,platformTo:pt};};
P.bookTransfer=function(trainId,from,via,final){if(String(from)===String(via)||String(final)===String(via)||String(final)===String(from))return {ok:false,reason:'Choose three different stations'};
 if(P.station(via)?.design!=='interchange')return {ok:false,reason:'The connecting station needs an Interchange terminal upgrade'};
 if(!P.route(via,final))return {ok:false,reason:'No connected onward route from interchange to destination'};
 const r=P.dispatch(trainId,from,via);if(!r?.ok)return r;
 const t=P.state().trains.find(t=>t.id===+trainId);t.transferPlan={hub:String(via),final:String(final),count:t.boarded,active:true};record(`${t.boarded} passengers booked ${P.name(from)} → ${P.name(via)} → ${P.name(final)}`);persist();return {...r,transfer:true};};
P.tick=function(dt){state();const a=state(),s=P.state();originals.tick(dt);
 let touched=false;
 for(const t of s.trains){if(t.status!=='idle')continue;
  if(t.transferPlan?.active){const plan=t.transferPlan,hub=P.station(plan.hub);if(hub){hub.waiting+=plan.count;a.transfers.push({hub:plan.hub,final:plan.final,waiting:plan.count});a.transfersQueued+=plan.count;record(`${plan.count} passengers now waiting to transfer at ${P.name(plan.hub)}`);}t.transferPlan=null;touched=true;}
  if(t.transferTravelers>0){a.transfersCompleted+=t.transferTravelers;record(`${t.transferTravelers} connecting passengers completed journey at ${P.name(t.destination||'destination')}`);t.transferTravelers=0;touched=true;}
 }
 // Improve the running average after actual rail journeys; process crowding once per simulated hour.
 const hour=Math.floor(W()?.read()?.hours||0);
 if(hour!==a.lastHour){const delta=a.lastHour<0?1:clamp(hour-a.lastHour,1,24);a.lastHour=hour;
  for(const st of Object.values(s.stations)){const design=DESIGNS[st.design]||DESIGNS.basic;const capacity=design.capacity+st.platforms*45+st.staff*15;
   if(st.waiting>capacity){const lost=Math.floor(st.waiting-capacity);st.waiting=capacity;st.queueLost+=lost;a.overcrowding+=lost;a.satisfaction=clamp(a.satisfaction-Math.min(4,1+lost/35),0,100);st.quality=clamp(st.quality-1,0,100);record(`${P.name(st.id)} overcrowded: ${lost} passengers abandoned their trips`);touched=true;}
   else {st.quality=clamp(st.quality+(.08+st.staff*.02)*delta,0,100);a.satisfaction=clamp(a.satisfaction+.025*delta,0,100);}
  }
  if(a.passEnabled&&a.passMonth!==Math.floor(hour/720)&&s.stations&&Object.keys(s.stations).length)P.sellMonthlyPasses();
 }
 if(touched)persist();};
function designCards(){const a=state(),s=P.state(),stations=Object.values(s.stations),ts=s.trains,options=stations.map(st=>`<option value="${esc(st.id)}">${esc(P.name(st.id))}</option>`).join('');
 return `<div class="world-card passenger-dashboard passenger-v653"><h3>🚉 v6.53 · Station operations &amp; interchange</h3><div class="passenger-metrics"><span><small>Passenger satisfaction</small><b>${Math.round(a.satisfaction)} / 100</b></span><span><small>Lost to overcrowding</small><b>${Math.floor(a.overcrowding)}</b></span><span><small>Transfers completed</small><b>${a.transfersCompleted}</b></span><span><small>Season-pass members</small><b>${a.subscribers}</b></span></div>
 <label>Upgrade passenger station</label><select id="ps53Station">${options}</select><label>Station architecture</label><select id="ps53Design">${Object.entries(DESIGNS).filter(([id])=>id!=='basic').map(([id,d])=>`<option value="${id}">${esc(d.label)} · ${eur(d.cost)}</option>`).join('')}</select><button id="ps53Upgrade">Build / redesign station</button>
 <div class="ps53-station-cards">${stations.map(st=>{const d=DESIGNS[st.design]||DESIGNS.basic;return `<div class="ps53-station"><b>${esc(P.name(st.id))}</b><small>${esc(d.label)} · ${st.platforms} platforms · ${st.staff} staff</small><small>Waiting ${Math.floor(st.waiting)} · satisfaction ${Math.round(st.quality)}/100 · lost ${Math.floor(st.queueLost)}</small><span class="ps53-occupancy">${Array.from({length:st.platforms},(_,i)=>{const train=ts.find(t=>(t.status==='boarding'&&String(t.origin)===st.id&&t.platformFrom===i+1)||(t.status==='alighting'&&String(t.destination)===st.id&&t.platformTo===i+1));return `<em class="${train?'busy':''}">P${i+1} ${train?esc(train.label):'clear'}</em>`}).join('')}</span></div>`}).join('')||'<p>Build a station first.</p>'}</div>
 <p class="muted">Station catchment, staff and peak-hour queues drive service quality. Interchange stations can transfer passengers between two separate rail journeys.</p></div>
 <div class="world-card passenger-dashboard passenger-v653"><h3>🚆 Multiple train classes</h3><label>Train class</label><select id="ps53Class">${Object.entries(CLASSES).map(([id,c])=>`<option value="${id}">${esc(c.label)} · ${c.capacity} seats · ${eur(c.cost)}</option>`).join('')}</select><button id="ps53BuyTrain">Purchase selected passenger train</button><div class="ps53-stock">${ts.map(t=>`<div><strong>${esc(t.label)}</strong><small>${esc(CLASSES[t.classId]?.label||'Commuter')} · ${t.capacity} seats · ${esc(t.status)} · platform ${t.platformFrom||'–'} → ${t.platformTo||'–'}</small></div>`).join('')||'<small>No passenger trains yet.</small>'}</div>
 <h4>Journey with passenger interchange</h4><label>Train</label><select id="ps53Train">${ts.map(t=>`<option value="${t.id}">${esc(t.label)} · ${esc(t.status)}</option>`).join('')}</select><label>Origin</label><select id="ps53From">${options}</select><label>Interchange</label><select id="ps53Via">${options}</select><label>Final station</label><select id="ps53Final">${options}</select><button id="ps53Transfer" class="primary">Book connecting journey</button><p class="muted">First leg uses the selected train. Passengers wait at the interchange until a second train departs for their final destination; its operator receives the correct connecting passenger count.</p>
 <div class="ps53-stock">${a.transfers.map(v=>`<div><strong>${v.waiting} waiting at ${esc(P.name(v.hub))}</strong><small>Connecting to ${esc(P.name(v.final))}</small></div>`).join('')||'<small>No transfers are currently waiting.</small>'}</div></div>
 <div class="world-card passenger-dashboard passenger-v653"><h3>🎫 Commuter subscriptions &amp; service quality</h3><label><input type="checkbox" id="ps53PassEnabled" ${a.passEnabled?'checked':''} style="width:auto"> Enable subscriber ticketing</label><label>Monthly season pass</label><select id="ps53PassPrice">${[18,25,39,49,65,85,120].map(v=>`<option value="${v}" ${a.passPrice===v?'selected':''}>${eur(v)} / 30 game days</option>`).join('')}</select><button id="ps53SellPass">Issue this month's passes</button><p class="muted">Season passes generate subscription revenue once per billing month. Subscribers are not charged another single-trip fare; completed journeys never settle twice.</p><div class="passenger-metrics"><span><small>Pass revenue</small><b>${eur(a.passRevenue)}</b></span><span><small>Subscriber rides</small><b>${a.passTrips}</b></span></div><h4>Operations journal</h4><div class="ps53-stock">${a.ledger.slice(0,8).map(e=>`<div><small>Hour ${Math.floor(e.at)}</small><strong>${esc(e.message)}</strong></div>`).join('')||'<small>No v6.53 operations yet.</small>'}</div></div>`;}
P.panel=function(){return originals.panel().replace('Passenger railway · v6.52','Passenger railway · v6.53')+designCards();};
P.bind=function(root,refresh){originals.bind(root,refresh);const $=id=>root.querySelector('#'+id),run=f=>{const r=f();if(!r?.ok)window.alert?.(r?.reason||'Action not available');refresh();};
 $('ps53Upgrade')?.addEventListener('click',()=>run(()=>P.upgradeStation($('ps53Station').value,$('ps53Design').value)));
 $('ps53BuyTrain')?.addEventListener('click',()=>run(()=>P.purchaseTrain($('ps53Class').value)));
 $('ps53Transfer')?.addEventListener('click',()=>run(()=>P.bookTransfer($('ps53Train').value,$('ps53From').value,$('ps53Via').value,$('ps53Final').value)));
 $('ps53PassEnabled')?.addEventListener('change',e=>run(()=>P.setPassEnabled(e.target.checked)));
 $('ps53PassPrice')?.addEventListener('change',e=>run(()=>P.setPassPrice(e.target.value)));
 $('ps53SellPass')?.addEventListener('click',()=>run(P.sellMonthlyPasses));};
P.networkState=state;P.classes=CLASSES;P.stationDesigns=DESIGNS;P.availablePlatform=availablePlatform;P._v653=true;
})();

