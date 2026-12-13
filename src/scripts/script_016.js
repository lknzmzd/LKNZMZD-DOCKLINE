
(()=>{'use strict';
/* Dockline 6.21 – deterministic, persisted local rival simulation.
   Rival sites are simulated businesses, never player-owned inventory or revenue. */
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const money=n=>'€'+Math.round(n).toLocaleString('en-US');
const Q=()=>window.DocklineQA;
const core=()=>Q()?.siteState?.(1)||Q()?.state?.();
const world=()=>core()?.world;
const SEED_RIVALS=[
 {id:1,name:'Northstar Freight',color:'#f39f70',specialty:'Contract logistics',reputation:48,quality:64,priceIndex:110,capacity:100,facilities:[{x:18,y:28,w:2,h:2,kind:'depot'}],wins:0,earned:0},
 {id:2,name:'BlueRoute Logistics',color:'#bb9bec',specialty:'Retail distribution',reputation:53,quality:71,priceIndex:108,capacity:80,facilities:[{x:94,y:56,w:2,h:2,kind:'hub'}],wins:0,earned:0},
 {id:3,name:'MetroLink Supply',color:'#f5d078',specialty:'Budget transport',reputation:50,quality:60,priceIndex:98,capacity:75,facilities:[{x:37,y:64,w:2,h:2,kind:'depot'}],wins:0,earned:0}
];
const LOTS=[{x:88,y:61},{x:34,y:55},{x:74,y:39},{x:17,y:65},{x:101,y:22},{x:47,y:73},{x:69,y:64},{x:29,y:40},{x:108,y:70},{x:83,y:47},{x:55,y:57},{x:102,y:13}];
function rng(c){let v=c.seed>>>0;v^=v<<13;v^=v>>>17;v^=v<<5;c.seed=v>>>0;return c.seed/4294967296;}
function state(w=world()){
 if(!w)return null;
 if(!w.competition||w.competition.version!==1)w.competition={version:1,seed:0x8ca21731,lastDay:Math.max(0,Math.floor((w.hours||0)/24)),rivals:JSON.parse(JSON.stringify(SEED_RIVALS)),playerWins:0,playerContractRevenue:0,lostBids:0,lostOffers:0,marketingUntil:0,marketingSpent:0,serviceLevel:0,marketShare:0,history:[],pricingPolicy:100};
 const c=w.competition;
 if(!Array.isArray(c.rivals))c.rivals=JSON.parse(JSON.stringify(SEED_RIVALS));
 if(!Array.isArray(c.history))c.history=[];
 for(const [key,val] of Object.entries({playerWins:0,playerContractRevenue:0,lostBids:0,lostOffers:0,marketingUntil:0,marketingSpent:0,serviceLevel:0,pricingPolicy:100,lastDay:0}))if(!Number.isFinite(c[key]))c[key]=val;
 c.pricingPolicy=clamp(Math.round(c.pricingPolicy),75,125);
 c.serviceLevel=clamp(Math.floor(c.serviceLevel),0,5);
 return c;
}
function contracted(){return core()?.contracts||{completed:0,breached:0};}
function performance(w=world()){
 const c=state(w);if(!c)return {reputation:50,service:50,capacity:0,score:1};
 const facilities=w.sites.filter(s=>s.constructed&&['warehouse','packing','factory'].includes(s.type)).length;
 const retail=w.sites.filter(s=>s.constructed&&['supermarket','pharmacy','auto','hardware'].includes(s.type)).length;
 const reputation=clamp(Q()?.state?.()?.rep??50,0,100);
 const contracts=contracted(),history=contracts.history||[],recent=history.slice(0,12);
 const success=recent.length?recent.filter(x=>x.status==='fulfilled').length/recent.length:.76;
 const fleet=w.fleet?.vehicles||[];
 const condition=fleet.length?fleet.reduce((a,v)=>a+clamp(v.condition??100,0,100),0)/fleet.length:55;
 const service=clamp(25+success*36+condition*.16+c.serviceLevel*7,0,100);
 const capacity=35+facilities*40+retail*14+(fleet.length*12);
 const marketing=w.hours<c.marketingUntil?1.2:1;
 const score=(.42+reputation/155+service/205+Math.min(.5,capacity/420))*marketing;
 return {reputation,service,capacity,facilities,retail,score};
}
function rivalScore(r){return (.42+r.reputation/155+r.quality/205+Math.min(.5,r.capacity/420))*clamp(100/r.priceIndex,.75,1.3);}
function marketShare(w=world()){
 const c=state(w);if(!c)return 1;
 const ours=performance(w).score*clamp(104/c.pricingPolicy,.8,1.28);
 const competitorScores=c.rivals.filter(r=>!r.acquired).reduce((sum,r)=>sum+rivalScore(r),0);
 return clamp(ours/(ours+competitorScores),.08,.92);
}
function retailFactor(w,site){
 const own=marketShare(w),c=state(w);
 const distance=Math.hypot((site.x||0)-60,(site.y||0)-40);
 // Captured footfall is smaller when rivals dominate but never zero, and improves with local placement.
 const visibility=clamp(1.12-distance/420,.88,1.12);
 return clamp((.52+own*1.65)*visibility*(w.hours<c.marketingUntil?1.06:1),.43,1.7);
}
function priceResponse(w,sku,playerPct){
 const c=state(w);if(!c)return 1;
 const avg=(c.rivals.filter(r=>!r.acquired).reduce((s,r)=>s+r.priceIndex,0)/Math.max(1,c.rivals.filter(r=>!r.acquired).length)||100);
 return clamp(1+(avg-clamp(+playerPct||100,60,175))/165,.55,1.3);
}
function quote(offer,pct=100,w=world()){
 const c=state(w);if(!c)return null;
 pct=clamp(Math.round(+pct||100),75,125);
 const rep=performance(w);
 const playerPayout=Math.max(1,Math.round(offer.payout*pct/100));
 const reward=(offer.tier==='enterprise'?9:offer.tier==='priority'?6:0);
 // Bid rating: delivery reliability, price, capacity. Size is meaningful; undercapacity rivals cannot bid.
 const score=(rep.reputation*.38+rep.service*.35+Math.min(100,rep.capacity/Math.max(1,offer.qty)*30)*.27)+(100-pct)*.62+reward;
 const bids=c.rivals.filter(r=>!r.acquired&&r.capacity>=offer.qty).map(r=>{
   const spread=(((offer.id*37+r.id*71+Math.max(0,offer.createdDay||1)*11)%29)-14)/10;
   const rivalPct=clamp(Math.round(r.priceIndex+spread),77,123);
   const rating=r.reputation*.38+r.quality*.35+Math.min(100,r.capacity/Math.max(1,offer.qty)*30)*.27+(100-rivalPct)*.62+reward;
   return {id:r.id,name:r.name,pricePct:rivalPct,score:+rating.toFixed(2)};
 }).sort((a,b)=>b.score-a.score||a.id-b.id);
 const winner=bids[0]&&bids[0].score>score+.001?bids[0]:null;
 return {playerPayout,pct,score:+score.toFixed(2),rival:bids[0]||null,bids,winner,win:!winner};
}
function record(c,kind,description,day){c.history.unshift({day,kind,description});c.history=c.history.slice(0,40);}
function bidResult(offer,pct){
 const c=state();if(!c)return {ok:false,error:'Regional competition is unavailable.'};
 const q=quote(offer,pct);if(!q)return {ok:false,error:'No market quote.'};
 if(!q.win){const rival=c.rivals.find(r=>r.id===q.winner.id);rival.wins++;rival.earned+=Math.round(offer.payout*q.winner.pricePct/100);c.lostBids++;record(c,'lost',`${rival.name} won ${offer.buyer} (bid ${q.winner.pricePct}%).`,Q().state().day);return {ok:false,error:`Bid lost: ${rival.name} scored ${q.winner.score.toFixed(1)} vs your ${q.score.toFixed(1)}. Adjust price or improve service.`,lost:true};}
 c.playerWins++;c.playerContractRevenue+=q.playerPayout;record(c,'won',`Won ${offer.buyer} for ${money(q.playerPayout)} (${q.pct}% of posted payout).`,Q().state().day);
 return {ok:true,payout:q.playerPayout,percent:q.pct};
}
function autoBid(offer,w){const c=state(w);if(!c)return false;const competitors=quote(offer,100,w)?.bids||[];if(!competitors.length)return false;const best=competitors[0],r=c.rivals.find(r=>r.id===best.id);
 // Rivals contest unaccepted contracts on the following game day. Their bids do not bill the player.
 if(!r||rng(c)>.64)return false;
 r.wins++;r.earned+=Math.round(offer.payout*best.pricePct/100);c.lostOffers++;
 record(c,'rival',`${r.name} secured ${offer.buyer} while your bid was pending.`,Q().state().day);return true;
}
function expand(w,c,r){const occupied=[...w.sites,...(window.DocklineWorld?.customerDepots?.()||[]),...c.rivals.flatMap(v=>v.facilities)];for(const loc of LOTS){const site={...loc,w:2,h:2};const fits=![loc.x,loc.x+1].some(x=>x%12===0)&&![loc.y,loc.y+1].some(y=>y%9===0)&&!occupied.some(p=>site.x<p.x+p.w&&site.x+site.w>p.x&&site.y<p.y+p.h&&site.y+site.h>p.y)&&!w.houses.some(h=>h.x>=site.x&&h.x<site.x+2&&h.y>=site.y&&h.y<site.y+2);if(!fits)continue;r.facilities.push({...site,kind:r.facilities.length%2?'distribution center':'warehouse'});r.capacity+=45;r.quality=clamp(r.quality+1,35,99);record(c,'expansion',`${r.name} opened a ${r.facilities.at(-1).kind}.`,Q().state().day);return true;}return false;}
function tick(w=world()){
 const c=state(w);if(!c)return;
 const day=Math.floor((w.hours||0)/24);
 if(day<=c.lastDay)return;
 for(let d=c.lastDay+1;d<=day;d++){
   const board=contracted();
   if(Array.isArray(board.offers))board.offers=board.offers.filter(o=>o.createdDay>=d||!autoBid(o,w));
   for(const r of c.rivals){
     if(r.acquired)continue;
     const drift=r.priceIndex<91?2:r.priceIndex>107?-2:0;
     r.priceIndex=clamp(r.priceIndex+drift+(rng(c)<.32?-1:rng(c)>.78?1:0),80,115);
     if(d%5===0){r.reputation=clamp(r.reputation+(rng(c)>.48?1:-1),35,92);r.quality=clamp(r.quality+(rng(c)>.55?1:-1),40,96);}
     if(d%7===0&&r.facilities.length<5&&rng(c)<.65)expand(w,c,r);
   }
   const share=marketShare(w);c.marketShare=share;
   if(d%7===0)record(c,'share',`Market share ${(share*100).toFixed(1)}%; player reputation ${Math.round(performance(w).reputation)}.`,d);
 }
 c.lastDay=day;
}
function campaign(){if(window.DocklineFinance?.canInvest?.()===false)return false;const c=state(),s=Q()?.state?.(),w=world();if(!s||!c)return false;const cost=9500;if(s.cash<cost)return false;s.cash-=cost;s.expenses+=cost;window.DocklineFinance?.tagExpense(cost,0,'marketing','Regional marketing campaign');const start=Math.max(w.hours,c.marketingUntil);c.marketingUntil=start+24*7;c.marketingSpent+=cost;record(c,'campaign','Launched a seven-day regional marketing campaign.',s.day);Q().persist();return true;}
function serviceUpgrade(){const c=state(),s=Q()?.state?.();if(!s||!c||c.serviceLevel>=5)return false;const cost=6500*(c.serviceLevel+1);if(s.cash<cost)return false;s.cash-=cost;s.expenses+=cost;window.DocklineFinance?.tagExpense(cost,0,'quality','Service improvement program');c.serviceLevel++;record(c,'service',`Service-quality program upgraded to level ${c.serviceLevel}.`,s.day);Q().persist();return true;}
function setPolicy(pct){const c=state();if(!c)return false;c.pricingPolicy=clamp(Math.round(+pct||100),75,125);Q().persist();return true;}
function panel(w=world()){
 const c=state(w),p=performance(w),share=marketShare(w),fmt=money;
 const competitive=c.rivals.filter(r=>!r.acquired).map(r=>({r,share:rivalScore(r)}));const total=p.score*clamp(104/c.pricingPolicy,.8,1.28)+competitive.reduce((s,x)=>s+x.share,0);
 const rows=competitive.map(({r,share:x})=>`<div class="competition-rival"><div class="row"><strong style="color:${r.color}">${r.name}</strong><span>${Math.round(x/total*100)}% share</span></div><small>${r.specialty}</small><div class="world-bar"><span>Reputation · Service</span><b>${Math.round(r.reputation)} · ${Math.round(r.quality)}</b></div><div class="world-bar"><span>Bid price index</span><b>${r.priceIndex}%</b></div><div class="world-bar"><span>Facilities · Capacity</span><b>${r.facilities.length} · ${r.capacity} units</b></div><div class="world-bar"><span>Contracts won</span><b>${r.wins}</b></div></div>`).join('');
 return `<div class="world-card competition-dashboard"><h3>⚔ Market Competition</h3><div class="city-metrics"><span>Your share <b>${Math.round(share*100)}%</b></span><span>Company reputation <b>${Math.round(p.reputation)}/100</b></span><span>Service quality <b>${Math.round(p.service)}/100</b></span><span>Company capacity <b>${p.capacity}</b></span><span>Contracts won <b>${c.playerWins}</b></span><span>Lost bids / lost offers <b>${c.lostBids} / ${c.lostOffers}</b></span></div><div class="competition-share"><div style="width:${Math.round(share*100)}%"></div></div><p class="muted">Share changes from facilities, pricing, reputation, on-time deliveries and rival expansion. It changes real store footfall and restock demand; competitors do not take goods from your warehouses.</p><label>Default logistics bid policy<select id="competitionPolicy">${[80,85,90,95,100,105,110,115,120].map(pct=>`<option value="${pct}" ${pct===c.pricingPolicy?'selected':''}>${pct}% · ${pct<100?'Discount':pct>100?'Premium':'Balanced'}</option>`).join('')}</select></label><p class="muted">Lower bids improve win probability but reduce your actual contract payment. Each offer can override this setting.</p><button id="competitionService" ${c.serviceLevel>=5?'disabled':''}>Improve service (${c.serviceLevel}/5) · ${fmt(6500*(c.serviceLevel+1))}</button> <button class="blue" id="competitionCampaign">Marketing · ${fmt(9500)} / 7 days</button><p>${w.hours<c.marketingUntil?`Campaign active · ${Math.ceil((c.marketingUntil-w.hours)/24)} days remaining`:'No active marketing campaign'}</p></div><div class="world-card"><h3>Rival companies</h3>${rows}</div><div class="world-card"><h3>Market events</h3>${c.history.slice(0,12).map(e=>`<p><b>Day ${e.day} · ${e.kind}</b> — ${e.description}</p>`).join('')||'<p>No competitive events yet. Advance game time or bid on a customer contract.</p>'}</div>`;
}
function bind(panel,refresh){const c=state();const sel=panel.querySelector('#competitionPolicy');if(sel)sel.onchange=()=>{setPolicy(+sel.value);refresh();};const service=panel.querySelector('#competitionService');if(service)service.onclick=()=>{if(!serviceUpgrade())alert('Not enough cash, or service upgrade cap reached.');refresh();};const market=panel.querySelector('#competitionCampaign');if(market)market.onclick=()=>{if(!campaign())alert('Not enough cash for marketing.');refresh();};}
window.DocklineCompetition={state,performance,marketShare,retailFactor,priceResponse,quote,bidResult,autoBid,expand,tick,campaign,serviceUpgrade,setPolicy,panel,bind,test:{SEED_RIVALS,LOTS,rivalScore}};
})();

