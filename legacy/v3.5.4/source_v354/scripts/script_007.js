
/* Dockline v6.9.2 — presentation, language support and cinematic intro only. No gameplay logic changes. */
(() => {
'use strict';
const $=id=>document.getElementById(id);
const tabs=['receive','storage','dispatch','fleet','workers','automation','tasks','contracts'];
const guide={
 receive:['Inbound operations','Book deliveries, unload trucks, then move cartons from dock to scale.'],
 storage:['Storage & putaway','Assign cartons to empty reachable shelves. The slot is occupied only after physical putaway.'],
 dispatch:['Orders & deadlines','Create orders, set picking and packing deadlines, and follow each stage to dispatch.'],
 fleet:['People & automation','Staff each operation before investing in expensive AGVs, forklifts and lift robots.'],
 workers:['Workforce operations','Manage shift rosters, training, fatigue and breaks to keep the warehouse productive.'],
 automation:['Smart warehouse infrastructure','Install researched picking arms, sorting stations and smart charging. Equipment draws real operating costs.'],
 tasks:['Live bottlenecks','Find out why a worker, vehicle or carton is waiting and what is needed to resume.'],
 contracts:['Customer contracts','Accept contracts, manage deadlines, monitor reputation and receive payment after final outbound loading.']
};
let tab='receive',lastSummary='',lastValue='',lastSearch='',filterQueued=false;
const groups=[
 ['Inspect & navigate',['inspect','erase']],
 ['Warehouse & storage',['rack','sort','pick','pack','tally','inventory']],
 ['Movement & automation',['road','conveyor','forkdrop','charge']],
 ['Truck doors',['inbound','outbound']]
];
const $tool=$('tools'),search=$('toolSearch'),panelSearch=$('panelSearch');

function mountIntro(force=false){
 if(document.getElementById('docklineIntro'))return;
 // Telegram can recreate the webview on resume. Show the cinematic intro only
 // once per session instead of obscuring an ongoing game repeatedly.
 try{if(!force&&sessionStorage.getItem('dockline-intro-seen-v625'))return;sessionStorage.setItem('dockline-intro-seen-v625','1');}catch{}
 const overlay=document.createElement('section');
 overlay.id='docklineIntro';
 overlay.className='dockline-intro';
 overlay.setAttribute('aria-label','Opening shift');
 overlay.innerHTML=`<div class="intro-backdrop"></div>
 <div class="intro-window">
   <div class="intro-brand">
     <div class="intro-kicker">A LOGISTICS GAME FOR EVERYONE · v3.3.9</div>
     <h2>DOCKLINE <b>WAREHOUSE</b></h2>
     <p>Follow trucks from the regional routes into a living warehouse. Watch the night shift come online.</p>
   </div>
   <div class="intro-panels">
     <article class="intro-panel active"><div class="intro-panel-tag">01</div><h3>Every delivery has a story</h3><p>Small AGVs scout the route while the high-bay robot moves in behind them.</p></article>
     <article class="intro-panel"><div class="intro-panel-tag">02</div><h3>People. Machines. Motion.</h3><p>Handlers run, conveyors wake up, and the network starts moving product.</p></article>
     <article class="intro-panel"><div class="intro-panel-tag">03</div><h3>The next shift begins</h3><p>Follow trucks from the regional routes into a living warehouse. Watch the night shift come online.</p></article>
   </div>
   <div class="intro-stage" aria-hidden="true">
     <div class="intro-road"></div>
     <div class="intro-truck intro-truck-a"><span class="cab"></span><span class="trailer"></span></div>
     <div class="intro-truck intro-truck-b"><span class="cab"></span><span class="trailer"></span></div>
     <div class="intro-robot agv agv-a"></div>
     <div class="intro-robot agv agv-b"></div>
     <div class="intro-robot agv agv-c"></div>
     <div class="intro-lift"></div>
     <div class="intro-worker worker-a"></div>
     <div class="intro-worker worker-b"></div>
     <div class="intro-worker worker-c"></div>
     <div class="intro-worker worker-d"></div>
     <div class="intro-conveyor"></div>
   </div>
   <div class="intro-actions">
     <button class="primary" id="enterIntro" type="button">Enter operations</button>
     <button id="skipIntro" type="button">Skip intro</button>
   </div>
 </div>`;
 document.body.prepend(overlay);
 overlay.querySelector('.intro-stage').insertAdjacentHTML('beforeend',`<div class="cin-intro-beacons" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="cin-intro-caption"><span>OPERATIONS NETWORK ONLINE</span><strong>EUROPEAN LOGISTICS COMMAND</strong></div>`);
 overlay.querySelector('.intro-actions').insertAdjacentHTML('beforebegin','<div class="cin-film-progress" aria-hidden="true"><span></span></div>');
 let idx=0;
 const panels=[...overlay.querySelectorAll('.intro-panel')];
 const advance=()=>{idx=(idx+1)%panels.length;panels.forEach((p,i)=>p.classList.toggle('active',i===idx));};
 const timer=setInterval(advance,2300);
 let closed=false;
 const close=()=>{if(closed)return;closed=true;clearInterval(timer);overlay.classList.add('closing');setTimeout(()=>overlay.remove(),420);};
 overlay.querySelector('#enterIntro').addEventListener('click',close);
 overlay.querySelector('#skipIntro').addEventListener('click',close);
 overlay.addEventListener('click',e=>{if(e.target===overlay||e.target.classList.contains('intro-backdrop'))close();});
 document.addEventListener('keydown',e=>{if(!closed&&e.key==='Escape')close();},{once:true});
 setTimeout(close,11900);
 window.DocklineI18n?.refresh?.();
}
window.DocklineCinematicIntro={replay:()=>mountIntro(true)};

function enhanceTools(){
 if(!$tool)return;
 const original=new Map([...$tool.querySelectorAll('button[data-tool]')].map(el=>[el.dataset.tool,el]));
 if(!original.size)return;
 const active=document.activeElement?.dataset?.tool;
 $tool.innerHTML='';
 for(const [title,keys] of groups){
   const wrap=document.createElement('section');wrap.className='tool-group';wrap.dataset.group=title;
   const h=document.createElement('h3');h.textContent=title;wrap.append(h);
   const grid=document.createElement('div');grid.className='tool-grid';
   for(const key of keys){const tool=original.get(key);if(tool){tool.title=(tool.querySelector('strong')?.textContent||key).trim();tool.setAttribute('aria-pressed',String(tool.classList.contains('selected')));grid.append(tool);}}
   wrap.append(grid);$tool.append(wrap);
 }
 if(active){const el=$tool.querySelector(`[data-tool="${active}"]`);el?.focus({preventScroll:true});}
 filterTools();
}
function filterTools(){
 const term=(search?.value||'').toLocaleLowerCase().trim();
 for(const group of $tool.querySelectorAll('.tool-group')){
  let n=0;
  for(const button of group.querySelectorAll('[data-tool]')){
   const found=button.textContent.toLowerCase().includes(term);
   button.hidden=!found;if(found)n++;
  }
  group.hidden=n===0;
 }
}
function setTab(){
 const el=document.querySelector('.tabs button.active');
 const next=el?.dataset?.tab||'receive';
 if(next!==tab){tab=next;panelSearch.value='';lastSearch='';}
 for(const b of document.querySelectorAll('.tabs button'))b.setAttribute('aria-selected',String(b.dataset.tab===tab));
 for(const b of document.querySelectorAll('.workflow-step'))b.classList.toggle('active',b.dataset.openTab===tab);
 const [title,copy]=guide[tab];
 document.querySelector('.right')?.classList.toggle('show-contracts',tab==='contracts');
 const context=tab==='contracts'?'<strong>'+String(window.DocklineContracts?.translate('heading')||title)+'</strong>'+String(window.DocklineContracts?.translate('intro')||copy):'<strong>'+title+'</strong>'+copy;
 if(context!==lastSummary){$('contextSummary').innerHTML=context;lastSummary=context;}
 $('panelSearch').placeholder=tab==='receive'?'Search trucks or docks…':tab==='dispatch'?'Search orders or products…':tab==='fleet'?'Search equipment…':tab==='workers'?'Search workers or shifts…':tab==='automation'?'Search automation equipment…':tab==='tasks'?'Search jobs, robots or blockers…':'Search racks or inventory…';
}
function filterPanel(){
 const val=(panelSearch?.value||'').trim().toLocaleLowerCase();
 const pane=$(tab+'Pane');if(!pane)return;
 const candidates=tab==='receive'?pane.querySelectorAll('#inboundOffers > .card, #receivingList > .card'):
 tab==='dispatch'?pane.querySelectorAll('#dispatchOffers > .card, #dispatchActive > .card'):
 tab==='fleet'?pane.querySelectorAll('#fleetCards > .card'):
 tab==='workers'?pane.querySelectorAll('.worker-card'):
 tab==='automation'?pane.querySelectorAll('#automationBoard > .card'):
 tab==='tasks'?pane.querySelectorAll('#taskInspector > .card'):
 tab==='contracts'?pane.querySelectorAll('#contractsBoard > .card'):
 pane.querySelectorAll('#storageOverview > .card, #inventoryOps > .card');
 let visible=0;
 for(const card of candidates){const hit=!val||card.textContent.toLocaleLowerCase().includes(val);card.hidden=!hit;if(hit)visible++;}
 const was=$('filterResult');if(was)was.textContent=val&&candidates.length?visible+' matching sections':'';
}
function syncStatus(){
 const api=window.DocklineQA;if(!api)return;
 const s=api.state();if(!s)return;
 const status=$('operationStatus');
 status.classList.toggle('live',Boolean(s.running));
 const text=s.running?'● Warehouse operating':'Ⅱ Warehouse paused';if(status.textContent!==text)status.textContent=text;
 const h=$('healthSummary');if(!h)return;
 let message='All systems ready',severity='';
 const fail=api.storageFailureMessage?.();
 const jobs=Array.isArray(s.jobs)?s.jobs:[];
 const workers=s.agents?.filter(a=>a.kind==='worker').length||0;
 const backlog=jobs.length;
 const blocked=s.agents?.filter(a=>a.trafficWait>=6).length||0;
 if(blocked){message=`⚠ ${blocked} robots waiting in traffic · Check Tasks`;severity='critical';}
 else if(!s.running){message='Warehouse paused · Press Start to move workers and cartons';severity='warning';}
 else if(workers===0){message='No handlers hired · Receive and storage work may wait';severity='warning';}
 else if(backlog>20){message=`${backlog} active jobs · Review bottlenecks if throughput slows`;severity='warning';}
 else {message=`● Operating · ${backlog} tasks in the system`;}
 if(h.textContent!==message)h.textContent=message;
 h.className='health-pill '+severity;
}
function scheduleFilter(){if(filterQueued)return;filterQueued=true;requestAnimationFrame(()=>{filterQueued=false;filterPanel();});}
function init(){
 const guideDialog=$('gameGuide');
 $('openGuide').addEventListener('click',()=>guideDialog.showModal());
 $('closeGuide').addEventListener('click',()=>guideDialog.close());
 guideDialog.addEventListener('click',e=>{if(e.target===guideDialog)guideDialog.close();});
 const toggle=$('builderToggle');
 function builder(open){document.body.classList.toggle('builder-hidden',!open);toggle.setAttribute('aria-expanded',String(open));toggle.textContent=open?'✕  Hide tools':'☷  Build tools';}
 let open=window.innerWidth>1160;
 try{const old=sessionStorage.getItem('dockline-ux-builder');if(old!=null)open=old==='open';}catch(e){}
 builder(open);
 toggle.addEventListener('click',()=>{open=!open;builder(open);try{sessionStorage.setItem('dockline-ux-builder',open?'open':'closed');}catch(e){}});
 $('closeBuilder').addEventListener('click',()=>{open=false;builder(false);toggle.focus();});
 $tool.addEventListener('click',e=>{if(e.target.closest('[data-tool]')&&window.innerWidth<=830){open=false;builder(false);}});
 search.addEventListener('input',filterTools);
 panelSearch.addEventListener('input',filterPanel);
 $('jumpTasks').addEventListener('click',()=>document.querySelector('[data-tab="tasks"]').click());
 document.querySelectorAll('.workflow-step').forEach(b=>b.addEventListener('click',()=>document.querySelector(`.tabs button[data-tab="${b.dataset.openTab}"]`)?.click()));
 document.querySelectorAll('.tabs button').forEach(b=>b.addEventListener('click',()=>{setTab();scheduleFilter();}));
 window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.target.closest('input,select,textarea,dialog'))return;
  if(e.key==='b'||e.key==='B'){toggle.click();}
  if(/^[1-5]$/.test(e.key)){document.querySelector(`.tabs button[data-tab="${tabs[Number(e.key)-1]}"]`)?.click();}
 });
 // Existing game updates its construction tool DOM after builds and upgrades.
 let busy=false;
 const obs=new MutationObserver(()=>{
   if(busy||$tool.querySelector('.tool-group'))return;
   busy=true;enhanceTools();busy=false;
 });obs.observe($tool,{childList:true});
 mountIntro();enhanceTools();setTab();filterPanel();syncStatus();
 const fresult=document.createElement('div');fresult.id='filterResult';fresult.className='filter-result';fresult.setAttribute('aria-live','polite');$('panelSearch').insertAdjacentElement('afterend',fresult);
 // Search filtering only changes presentation, and never changes jobs or state.
 const paneContainers=['inboundOffers','receivingList','dispatchOffers','dispatchActive','fleetCards','taskInspector','storageOverview','inventoryOps'];
 const panelObs=new MutationObserver(()=>{if(panelSearch.value)scheduleFilter();});
 for(const id of paneContainers){const node=$(id);if(node)panelObs.observe(node,{childList:true});}
 setInterval(()=>{setTab();syncStatus();window.DocklineI18n?.translateNow($('contextSummary'));window.DocklineI18n?.translateNow($('healthSummary'));},1250);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

