
/* Dockline v3.3.9 — cross-system monitoring and approachable company home.
   This module reads authoritative subsystem state; it never creates inventory,
   books shipments, awards money, or silently purchases upgrades. */
(()=>{'use strict';
const Q=()=>window.DocklineQA,W=()=>window.DocklineWorld?.read(),F=()=>window.DocklineFinance;
const $=id=>document.getElementById(id), N=x=>Number.isFinite(+x)?+x:0;
const money=x=>'€'+Math.round(N(x)).toLocaleString('en-US');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY='dockline-simple-mode-v656';
let simple=true,visible=false,focusBefore=null,view='overview',selectedSite='all',lastSignature='',timer=0;
try{simple=localStorage.getItem(KEY)!=='advanced'}catch{}
function sites(){return (W()?.sites||[]).filter(s=>s.constructed&&['warehouse','packing'].includes(s.type));}
function stats(){const w=W(),c=Q()?.state();if(!w||!c)return null;
 const activeSites=sites(),fleet=w.fleet||{},cars=fleet.vehicles||[],shipments=w.shipments||[],global=w.globalTrade||{},imports=global.shipments||[],rail=w.nationalRail||{},trains=rail.locomotives||[],pass=w.passenger52||{},passTrains=pass.trains||[];
 const allSites=activeSites.map(s=>({site:s,data:Q()?.siteState?.(s.id)})).filter(s=>s.data);
 const pendingJobs=allSites.reduce((a,{data})=>a+(data.jobs||[]).length,0);
 const activeFaults=allSites.reduce((a,{data})=>a+(data.maintenance?.incidents||[]).filter(i=>i.status!=='resolved').length,0);
 const waiting=allSites.reduce((a,{data})=>a+(data.boxes||[]).filter(b=>['truck','dock','atScale','sorted','overweight','assigned','toScale'].includes(b.status)).length,0);
 const lowRobots=allSites.reduce((a,{data})=>a+(data.agents||[]).filter(x=>['agv','lift'].includes(x.kind)&&Number.isFinite(x.battery)&&x.battery<15).length,0);
 const queuedTrucks=shipments.filter(x=>['waiting_vehicle','waiting_dock','queued'].includes(x.status)).length;
 const brokenTrucks=cars.filter(x=>x.status==='broken'||N(x.breakdownTime)>0||N(x.condition)<15).length;
 const lateTrucks=shipments.filter(x=>x.late===true||x.waitReason&&x.status==='waiting_vehicle').length;
 const trainFaults=(rail.faults||[]).filter(x=>x.status!=='resolved'&&x.status!=='repaired'&&x.active!==false).length+trains.filter(x=>N(x.condition)<15).length;
 const railQueued=(rail.queueEvents||0),activeRail=imports.filter(x=>!['delivered','failed','cancelled'].includes(x.status)&&(['rail','national','intermodal'].includes(x.inlandMode)||x.nationalRail)).length;
 const maritimeDelayed=imports.filter(x=>!['delivered','failed','cancelled'].includes(x.status)&&(x.carrierFault||x.maritime?.breakdown||x.delayReason||N(x.maritime?.delayRemaining)>0||N(x.weatherDelay)>0||x.status==='customs_hold')).length;
 const maritimeActive=imports.filter(x=>!['delivered','failed','cancelled'].includes(x.status)).length;
 const passengerWaiting=Object.values(pass.stations||{}).reduce((a,s)=>a+N(s.waiting),0);
 const passengerCrowded=Object.values(pass.stations||{}).filter(s=>N(s.waiting)>Math.max(90,N(s.platforms)*80)).length;
 const finance=F()?.summary?.()||null;
 const marketRetail=(w.sites||[]).filter(s=>s.constructed&&s.type==='supermarket').length;
 const running=!!c.running;
 return {cash:N(c.cash),day:N(c.day),running,activeSites,siteData:allSites,pendingJobs,waiting,lowRobots,activeFaults,queuedTrucks,brokenTrucks,lateTrucks,railQueued,trainFaults,activeRail,maritimeDelayed,maritimeActive,passengerWaiting,passengerCrowded,passTrains:passTrains.length,retail:marketRetail,finance,railTerminals:(rail.terminals||[]).length,globalMarkets:(global.permits||[]).length,deliveries:shipments.filter(x=>x.status==='transit'||x.status==='delivering').length};}
function alert(id,kind,headline,detail,action,priority,source,siteId=0){return {id,kind,headline,detail,action,priority,source,siteId};}
function alerts(x){if(!x)return[];const out=[];
 if(x.finance?.receivership)out.push(alert('receivership','critical','Company financing needs attention','Credit restrictions are active. Review repayments or restructuring.','finance',100,'Banking ledger'));
 if(x.cash<5000)out.push(alert('cash','critical','Cash is running low',`${money(x.cash)} available. Avoid buying more buildings or vehicles until income improves.`,'finance',96,'Company cash'));
 else if(x.cash<15000)out.push(alert('cash','warning','Keep an eye on cash',`${money(x.cash)} available. Review your ongoing costs before expanding.`,'finance',55,'Company cash'));
 if(x.activeFaults&&x.queuedTrucks)out.push(alert('warehouse-chain','critical','Truck deliveries may be delayed by warehouse faults',`${x.activeFaults} equipment issue(s) and ${x.queuedTrucks} queued delivery job(s) need coordination.`,'maintenance',97,'Warehouse faults + dispatch queue'));
 if(x.trainFaults&&x.passengerWaiting>0)out.push(alert('rail-passenger','warning','Railway faults could affect passenger service',`${x.trainFaults} rail faults and ${x.passengerWaiting} waiting passengers across connected services.`,'rail',89,'Rail equipment + passenger queues'));
 if(x.maritimeDelayed&&x.activeRail)out.push(alert('port-rail','warning','Check port-to-rail handover',`${x.maritimeDelayed} overseas shipment(s) need review while ${x.activeRail} inland freight job(s) remain active.`,'global',86,'Maritime + inland rail'));
 if(x.activeFaults)out.push(alert('faults','critical',`${x.activeFaults} warehouse equipment issue${x.activeFaults===1?'':'s'}`, 'Robots or conveyors may be paused until repaired.','maintenance',94,'Maintenance incidents'));
 if(x.brokenTrucks)out.push(alert('trucks','warning',`${x.brokenTrucks} truck${x.brokenTrucks===1?' needs':'s need'} attention`,'Check condition, fuel and breakdown recovery before accepting extra loads.','fleet',85,'Fleet condition'));
 if(x.queuedTrucks)out.push(alert('fleet-queue','warning',`${x.queuedTrucks} delivery${x.queuedTrucks===1?' is':'ies are'} waiting for transport`,'A driver, fuel, truck capacity or dispatch assignment may be needed.','fleet',75,'Fleet dispatch'));
 if(x.trainFaults)out.push(alert('track','critical','Railway maintenance needed',`${x.trainFaults} railway or locomotive fault${x.trainFaults===1?'':'s'} detected.`,'rail',91,'Rail equipment'));
 if(x.maritimeDelayed)out.push(alert('ships','warning',`${x.maritimeDelayed} overseas shipment${x.maritimeDelayed===1?' needs':'s need'} review`,'Check customs, vessel condition and delivery progress.','global',71,'International manifests'));
 if(x.passengerCrowded)out.push(alert('crowding','warning','Passenger platforms are crowded',`${x.passengerCrowded} station${x.passengerCrowded===1?' has':'s have'} high waiting demand.`,'passengers',64,'Passenger station queues'));
 if(x.lowRobots)out.push(alert('battery','warning',`${x.lowRobots} robot${x.lowRobots===1?' has':'s have'} low batteries`,'Check the charging system to keep warehouse tasks moving.','automation',61,'Robot battery levels'));
 if(x.waiting>20)out.push(alert('receiving','warning',`${x.waiting} cartons are waiting in receiving`,'Inspect inbound handling, scales and available storage.','receive',62,'Warehouse carton states'));
 if(!x.running)out.push(alert('paused','info','Warehouse is paused','Start the warehouse to let employees, trucks and machines process tasks.','start',48,'Simulation controls'));
 if(!x.activeSites.length)out.push(alert('sites','info','Build your first warehouse','Purchase land and set up a distribution site on the World Map.','world',48,'Regional sites'));
 if(!out.length)out.push(alert('healthy','ok','Your operation looks clear','No high-priority issue detected in the systems currently installed.','tasks',0,'Installed systems'));
 return out.sort((a,b)=>b.priority-a.priority);
}
const PRIORITIES={balanced:{label:'Balanced',transport:'balanced',rail:'standard',sea:'standard',passengers:'advisory',description:'Keep normal handling costs and review suggestions yourself.'},deliver:{label:'Deliver faster',transport:'expedite',rail:'express',sea:'priority',passengers:'assisted',description:'Prioritize new freight bookings and assist passenger connections; higher handling costs may apply.'},save:{label:'Protect cash',transport:'eco',rail:'economy',sea:'economy',passengers:'advisory',description:'Prefer lower-cost handling and fewer automatic passenger adjustments; deliveries may take longer.'}};
function strategy(){const w=W();return PRIORITIES[w?.command56?.priority]?w.command56.priority:'balanced';}
function applyPriority(key){const plan=PRIORITIES[key],w=W();if(!plan||!w)return {ok:false,reason:'Unsupported operating plan'};
 const modules=[['port handling',window.DocklineTransport?.setPolicy?.(plan.transport)],['rail timing',window.DocklineRail?.setSchedule?.(plan.rail)],['maritime departure',window.DocklineMaritime?.setDeparture?.(plan.sea)]];
 const bad=modules.filter(([label,result])=>result?.ok===false);if(bad.length)return {ok:false,reason:bad.map(([label])=>label).join(', ')+' could not be updated'};
 if(window.DocklinePassengers?.networkOptimizer?.state){window.DocklinePassengers.networkOptimizer.state().mode=plan.passengers;}
 w.command56={version:1,priority:key,changedAt:Number(w.hours)||0};Q()?.persist?.();lastSignature='';if(visible)render();return {ok:true,priority:key};}
function focusList(x){const list=[];const issue=alerts(x).find(a=>a.kind==='critical'||a.kind==='warning');if(issue)list.push(issue);
 if(!x.running)list.push(alert('start-guide','info','Start the simulation','Your team can only complete work while the warehouse is running.','start',40,'Beginner guide'));
 if(!x.waiting&&x.pendingJobs<2)list.push(alert('inbound-guide','info','Bring in your first products','Open Inbound and accept a truck. Staff will unload it when the simulation runs.','receive',30,'Beginner guide'));
 if(x.waiting)list.push(alert('storage-guide','info','Turn deliveries into shelf stock','Use Storage to assign scanned cartons to empty shelf positions.','storage',27,'Beginner guide'));
 list.push(alert('orders-guide','info','Earn money from deliveries','Open Orders after products are stored, and ship what customers request.','dispatch',22,'Beginner guide'));
 if(x.activeSites.length===1)list.push(alert('grow-guide','info','Expand when you can afford it','Buy land and add another warehouse only when deliveries are profitable.','world',10,'Beginner guide'));
 const ids=new Set();return list.filter(a=>!ids.has(a.id)&&ids.add(a.id)).slice(0,4);
}
function areas(x){const ok=(category,warn,detail,action,icon)=>({category,warn,detail,action,icon});return [
 ok('Warehouse',x.activeFaults?`${x.activeFaults} fault${x.activeFaults===1?'':'s'}`:x.waiting?`${x.waiting} cartons waiting`:'Operations ready',`${x.activeSites.length} site${x.activeSites.length===1?'':'s'} · ${x.pendingJobs} active jobs`,'tasks','▦'),
 ok('Trucks',x.brokenTrucks?`${x.brokenTrucks} need repair`:x.queuedTrucks?`${x.queuedTrucks} waiting`:'Fleet ready',`${x.deliveries} regional delivery${x.deliveries===1?'':'ies'} on the move`,'fleet','🚚'),
 ok('Rail freight',x.trainFaults?`${x.trainFaults} fault${x.trainFaults===1?'':'s'}`:x.activeRail?`${x.activeRail} active freight job${x.activeRail===1?'':'s'}`:x.railTerminals?'No rail issues reported':'Not built yet',`${x.railTerminals} connected rail terminals`,'rail','🚆'),
 ok('International',x.maritimeDelayed?`${x.maritimeDelayed} delayed`:x.maritimeActive?'Shipments monitored':'Not operating yet',`${x.maritimeActive} active international shipments`,'global','🚢'),
 ok('Passengers',x.passengerCrowded?`${x.passengerCrowded} crowded stations`:x.passTrains?'Services monitored':'Not operating yet',`${x.passengerWaiting} people waiting · ${x.passTrains} trains`,'passengers','🚉'),
 ok('Finance',x.finance?.receivership?'Financial restrictions':x.cash<15000?'Low cash':'Cash available',`${money(x.cash)} available · ${money(x.finance?.debt)} bank debt`,'finance','€') ];}
function openAction(dest){close();const worldTabs={finance:'worldTabFinance',fleet:'worldTabFleet',rail:'worldTabNational',global:'worldTabGlobal',passengers:'worldTabPassengers',maintenance:'worldTabMaintenance',world:'worldTabLand',hq:'worldTabHeadquarters',city:'worldTabCity'};
 if(dest==='quick'){if(!simple)setMode(true);const guide=$('dlBeginnerBoard');if(guide){guide.hidden=false;guide.classList.add('dl240-show-guide');guide.scrollIntoView({behavior:'smooth',block:'start'});}else openAction('receive');return;}
 if(dest==='start'){if(!Q()?.state()?.running)$('run')?.click();return;}
 if(['receive','storage','dispatch','tasks','workers','automation','contracts'].includes(dest)){
  if(['tasks','workers','automation','contracts'].includes(dest)&&simple)setMode(false);
  document.querySelector(`.tabs [data-tab="${dest}"]`)?.click();
  document.querySelector('.right')?.classList.add('mobile-open');
  if(window.innerWidth<=830)document.querySelector('[data-mobile="operations"]')?.click();
  return;
 }
 const id=worldTabs[dest];if(id){window.DocklineWorld?.open?.();$(id)?.click();if(window.innerWidth<=830){$('worldControls')?.classList.remove('world-panel-closed');$('worldPanelToggle')?.setAttribute('aria-expanded','true');}return;}
}
function render(){const x=stats(),root=$('dlCommandContent');if(!x||!root)return;const a=alerts(x),top=focusList(x),one=selectedSite==='all'?x.siteData:x.siteData.filter(z=>String(z.site.id)===selectedSite);
 const summary=`${strategy()}|${x.day}|${x.running}|${x.cash}|${x.waiting}|${x.pendingJobs}|${x.activeFaults}|${x.queuedTrucks}|${x.brokenTrucks}|${x.trainFaults}|${x.maritimeDelayed}|${x.passengerWaiting}|${x.passengerCrowded}|${view}|${selectedSite}|${simple}`;
 if(lastSignature===summary)return;lastSignature=summary;
 const severity=a.some(z=>z.kind==='critical')?'Action needed':a.some(z=>z.kind==='warning')?'Needs attention':'Looking good';
 $('dlHealth').textContent=severity;
 $('dlCommandCash').textContent=money(x.cash);
 $('dlCommandJobs').textContent=String(x.pendingJobs);
 $('dlCommandAlerts').textContent=String(a.filter(z=>['critical','warning'].includes(z.kind)).length);
 $('dlModeToggle').textContent=simple?'Show advanced controls':'Use simple controls';
 $('dlViewOverview').setAttribute('aria-pressed',String(view==='overview'));
 $('dlViewIssues').setAttribute('aria-pressed',String(view==='issues'));
 $('dlViewNetwork').setAttribute('aria-pressed',String(view==='network'));
 const button=(dest,label='Open',secondary=false)=>`<button class="dl-action${secondary?' dl-quiet':''}" data-dl-action="${esc(dest)}" type="button">${esc(label)} →</button>`;
 if(view==='overview')root.innerHTML=`<div class="dl-home-hero"><div><span class="dl-eyebrow">YOUR COMPANY, AT A GLANCE</span><h2>${esc(x.running?'Your business is running':'Your company is ready')}</h2><p>You don't have to learn every system. Start with the next task, then explore when you're ready.</p></div><div class="dl-home-hero-actions">${button('quick',window.DocklineBeginner?.t?.('title')||'Easy warehouse · 4 steps')}${button('start',x.running?'Running ✓':'▶ Start game')}</div></div>
 <div class="dl-home-grid">${top.map((p,i)=>`<article class="dl-step"><span class="dl-number">${String(i+1).padStart(2,'0')}</span><div><strong>${esc(p.headline)}</strong><p>${esc(p.detail)}</p></div>${button(p.action,p.action==='finance'?'Review finances':p.action==='tasks'?'See issue':'Go there')}</article>`).join('')}</div>
 <div class="dl-strategy"><h3>One simple decision: what matters most today?</h3><p>These settings coordinate new sea, rail and terminal departures, plus passenger recovery. They never purchase equipment or create cargo.</p><div class="dl-strategy-options">${Object.entries(PRIORITIES).map(([key,p])=>`<button type="button" class="dl-strategy-choice" data-dl-priority="${key}" aria-pressed="${strategy()===key}"><strong>${esc(p.label)}</strong><span>${esc(p.description)}</span></button>`).join('')}</div><small>Existing shipments continue normally. Faster handling may cost more; cash-saving trips may be slower.</small></div><div class="dl-secondary"><h3>Company overview</h3><div class="dl-area-grid">${areas(x).map(a=>`<button type="button" data-dl-action="${a.action}" class="dl-area"><span class="dl-area-icon">${a.icon}</span><strong>${esc(a.category)}</strong><span>${esc(a.warn)}</span><small>${esc(a.detail)}</small></button>`).join('')}</div></div>`;
 else if(view==='issues')root.innerHTML=`<div class="dl-section-intro"><h2>Needs your attention</h2><p>Only problems detected in your current game are shown here. Nothing is repaired or purchased automatically.</p></div>${a.map(p=>`<article class="dl-alert dl-${p.kind}"><div><strong>${esc(p.headline)}</strong><p>${esc(p.detail)}</p><small>Based on ${esc(p.source)}</small></div>${button(p.action,p.action==='start'?'Start game':'Open controls')}</article>`).join('')}`;
 else root.innerHTML=`<div class="dl-section-intro"><h2>Your whole network</h2><p>Real information from installed sites and the existing freight, passenger, maintenance and finance systems.</p></div><label class="dl-filter">Warehouse <select id="dlSiteFilter"><option value="all">All warehouses</option>${x.siteData.map(z=>`<option value="${z.site.id}" ${String(z.site.id)===selectedSite?'selected':''}>${esc(z.site.name)}</option>`).join('')}</select></label><div class="dl-area-grid">${areas(x).map(a=>`<button type="button" data-dl-action="${a.action}" class="dl-area"><span class="dl-area-icon">${a.icon}</span><strong>${esc(a.category)}</strong><span>${esc(a.warn)}</span><small>${esc(a.detail)}</small></button>`).join('')}</div><h3>Warehouse operations</h3><div class="dl-site-list">${one.map(({site,data})=>`<div class="dl-site-row"><strong>${esc(site.name)}</strong><span>${(data.jobs||[]).length} jobs · ${(data.boxes||[]).filter(b=>b.status==='stored').length} stored cartons · ${(data.maintenance?.incidents||[]).filter(i=>i.status!=='resolved').length} active faults</span>${button('tasks','Inspect')}</div>`).join('')||'<p>No constructed warehouses yet.</p>'}</div>`;
 root.querySelectorAll('[data-dl-action]').forEach(b=>b.addEventListener('click',()=>openAction(b.dataset.dlAction)));
 root.querySelectorAll('[data-dl-priority]').forEach(b=>b.addEventListener('click',()=>{const answer=applyPriority(b.dataset.dlPriority);if(!answer.ok)window.alert?.(answer.reason);}));
 root.querySelector('#dlSiteFilter')?.addEventListener('change',e=>{selectedSite=e.target.value;lastSignature='';render()});
}
function open(){const overlay=$('dlCommandOverlay');if(!overlay)return;focusBefore=document.activeElement;visible=true;lastSignature='';overlay.hidden=false;overlay.setAttribute('aria-hidden','false');document.body.classList.add('dl-center-open');render();$('dlCommandClose')?.focus();}
function close(){visible=false;const overlay=$('dlCommandOverlay');if(!overlay)return;overlay.hidden=true;overlay.setAttribute('aria-hidden','true');document.body.classList.remove('dl-center-open');if(focusBefore?.isConnected)focusBefore.focus({preventScroll:true});}
function setMode(value){simple=!!value;document.body.classList.toggle('dl-simple',simple);document.body.classList.toggle('dl-advanced',!simple);document.querySelector('#dlModeQuick')?.setAttribute('aria-pressed',String(!simple));if($('dlModeQuick'))$('dlModeQuick').textContent=simple?'⚙ Advanced':'✓ Simple';
 try{localStorage.setItem(KEY,simple?'simple':'advanced')}catch{}
 if(simple&&['workers','automation','tasks','contracts'].includes(document.querySelector('.tabs [aria-selected="true"]')?.dataset?.tab||''))document.querySelector('.tabs [data-tab="receive"]')?.click();
 const simpleLabels={receive:'Deliveries',storage:'Shelves',dispatch:'Customer orders',fleet:'Team & machines'};document.querySelectorAll('.tabs [data-tab]').forEach(b=>{if(!b.dataset.originalLabel)b.dataset.originalLabel=b.textContent.trim();b.textContent=simple&&(simpleLabels[b.dataset.tab])?simpleLabels[b.dataset.tab]:b.dataset.originalLabel});
 lastSignature='';if(visible)render();}
function init(){document.body.classList.toggle('dl-simple',simple);document.body.classList.toggle('dl-advanced',!simple);
 $('dlCommandOpen')?.addEventListener('click',open);$('dlQuickOpen')?.addEventListener('click',open);$('dlMobileOpen')?.addEventListener('click',open);
 $('dlCommandClose')?.addEventListener('click',close);$('dlCommandOverlay')?.addEventListener('click',e=>{if(e.target.id==='dlCommandOverlay')close()});
 $('dlModeToggle')?.addEventListener('click',()=>setMode(!simple));$('dlModeQuick')?.addEventListener('click',()=>setMode(!simple));
 for(const key of ['Overview','Issues','Network'])$('dlView'+key)?.addEventListener('click',()=>{view=key.toLowerCase();lastSignature='';render()});
 $('builderToggle')?.addEventListener('click',()=>{if(simple) $('constructionPane')?.classList.toggle('dl-manual-open',$('builderToggle')?.getAttribute('aria-expanded')==='true');});
 $('closeBuilder')?.addEventListener('click',()=>{$('constructionPane')?.classList.remove('dl-manual-open');});
 document.querySelector('[data-mobile="build"]')?.addEventListener('click',()=>{$('constructionPane')?.classList.add('dl-manual-open');});
 $('dlGoNext')?.addEventListener('click',()=>{const x=stats();if(!x)return;const first=focusList(x)[0];if(first)openAction(first.action)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&visible){e.stopPropagation();close();}if(e.key==='F1'){e.preventDefault();open()}});
 // Open the first lesson from the normal intro, without blocking established tests or imports.
 // v2.0.5: do not auto-cover the warehouse after intro; home remains available on demand.
 let lastTick=0;timer=setInterval(()=>{if(visible){render();return;}if(Date.now()-lastTick<9000)return;lastTick=Date.now();const x=stats();if(x){$('dlQuickStatus').textContent=`${alerts(x).filter(z=>['critical','warning'].includes(z.kind)).length} issues to review`; }},1500);
 setMode(simple);
 if(simple&&$('builderToggle')?.getAttribute('aria-expanded')==='true')$('builderToggle').click();
}
window.DocklineCommandCenter={stats,alerts,focusList,areas,open,close,openAction,setMode,applyPriority,strategy,isSimple:()=>simple,isOpen:()=>visible,render};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

