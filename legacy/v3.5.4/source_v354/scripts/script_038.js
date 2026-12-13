
/* Dockline v6.23 — per-warehouse physical incident and maintenance simulation.
   Existing jobs and inventory remain in place during a breakdown. */
(()=>{'use strict';
const Q=()=>window.DocklineQA, W=()=>window.DocklineWorld;
const HOUR=300, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const money=n=>'€'+Math.round(n).toLocaleString('en-US');
const esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const ROBOTS=new Set(['agv','lift','packbot','packMachine','pickArm','forklift']);
const ROBOT_COST={agv:440,lift:1050,packbot:650,packMachine:620,pickArm:750,forklift:680};
const TECH_HIRE=1600,BAY_COST=8900,TECH_WAGE=32;
let inspectedSite=1;
function location(id){return Q()?.siteState?.(Number(id));}
function current(){return Q()?.state?.();}
function siteId(){return Q()?.currentSiteId?.()||1;}
function seeded(s){let x=s.seed>>>0||0x65a48127;x^=x<<13;x^=x>>>17;x^=x<<5;s.seed=x>>>0;return s.seed/4294967296;}
function state(id=siteId()){
 const s=location(id);if(!s)return null;
 if(!s.maintenance||s.maintenance.version!==1)s.maintenance={version:1,seed:(0x623a11f5^(id*2654435761))>>>0,technicians:0,bays:0,autoDispatch:false,incidents:[],nextId:1,assets:{},elapsed:0,wages:0,repairs:0,upkeep:0,damage:0,downtime:0,created:0,closed:0,congestion:0,paid:0,lastHour:0};
 const m=s.maintenance;
 if(!m.assets||typeof m.assets!=='object')m.assets={};
 if(!Array.isArray(m.incidents))m.incidents=[];
 return m;
}
function assetKey(kind,id){return kind+':'+id;}
function findEquipment(s,key){
 if(key.startsWith('robot:'))return s.agents.find(a=>a.id===+key.slice(6)&&ROBOTS.has(a.kind));
 if(key.startsWith('conveyor:')){const [x,y]=key.slice(9).split(',').map(Number);return s.grid[y]?.[x]==='conveyor'?{x,y}:null;}
 return null;
}
function condition(id,key){const m=state(id);return m?.assets[key]?.condition??100;}
function ensureAsset(m,key){return m.assets[key]||(m.assets[key]={condition:100,clock:0,working:0});}
function liveIncident(m,key){return m.incidents.find(e=>e.key===key&&e.status!=='resolved');}
function makeIncident(id,kind,key,reason,forced=false){
 const s=location(id),m=state(id);if(!m||!s)return {ok:false,reason:'Warehouse unavailable'};
 if(liveIncident(m,key))return {ok:false,reason:'Incident already active'};
 if(kind!=='congestion'&&!findEquipment(s,key))return {ok:false,reason:'Equipment not installed'};
 if(kind!=='congestion'&&!forced&&condition(id,key)>85)return {ok:false,reason:'Equipment is in good condition'};
 const asset=m.assets[key];
 const item={id:m.nextId++,siteId:id,kind,key,reason,createdDay:s.day,createdAt:s.time||0,status:'open',severity:kind==='robot'?'high':kind==='conveyor'?'medium':'low',downtime:0,remaining:0,repairCost:0,penaltyApplied:0,automatic:false};
 if(kind==='robot'){item.robotKind=findEquipment(s,key)?.kind||'agv';item.condition=asset?.condition??100;}
 if(kind==='conveyor')item.condition=asset?.condition??100;
 m.incidents.unshift(item);m.created++;
 // Never discard an unresolved fault merely because the history is full.
 if(m.incidents.length>120){const active=m.incidents.filter(i=>i.status!=='resolved'),history=m.incidents.filter(i=>i.status==='resolved').slice(0,Math.max(0,120-active.length));m.incidents=[...active,...history].sort((a,b)=>b.id-a.id);}
 if(asset)asset.condition=clamp(asset.condition-4,0,100);
 s.events?.unshift({day:s.day,title:'⚠ '+(kind==='robot'?'Robot fault':kind==='conveyor'?'Conveyor jam':'Traffic congestion'),msg:reason});
 if(s.events?.length>40)s.events.length=40;
 return {ok:true,incident:item};
}
function blockedRobot(id,robotId){const m=state(id);return !!m?.incidents.some(e=>e.status!=='resolved'&&e.key==='robot:'+robotId);}
function blockedConveyor(id,route){if(!Array.isArray(route))return false;const m=state(id);if(!m)return false;const failed=new Set(m.incidents.filter(e=>e.status!=='resolved'&&e.kind==='conveyor').map(e=>e.key));return route.some(([x,y])=>failed.has('conveyor:'+x+','+y));}
function robotFactor(id,a){if(!ROBOTS.has(a.kind))return 1;if(blockedRobot(id,a.id))return 0;return clamp(.62+.38*(condition(id,'robot:'+a.id)/100),.55,1);}
function pay(id,amount,category,label,capex=false){
 const company=current(),s=location(id);if(!company||!s)return false;
 amount=Math.round(amount*100)/100;if(amount<0||company.cash+1e-7<amount)return false;
 company.cash-=amount;company.expenses+=amount;
 // The company cash is shared between facilities; all sites are synchronized by
 // the existing company tick, and maintenance actions persist with Q.persist().
 for(const warehouse of (W()?.read()?.sites||[])){
  const local=location(warehouse.id);if(local&&local!==company){local.cash=company.cash;local.expenses=company.expenses;}
 }
 const finance=window.DocklineFinance;
 if(capex)finance?.tagCapex(amount,id,category,label);else finance?.tagExpense(amount,id,category,label);
 return true;
}
function addTech(id){const m=state(id);if(!m)return {ok:false,reason:'Warehouse not available'};if(m.technicians>=12)return {ok:false,reason:'Maximum 12 technicians per warehouse'};if(!pay(id,TECH_HIRE,'maintenance.recruitment','Technician recruitment'))return {ok:false,reason:'Insufficient funds'};m.technicians++;Q()?.persist?.();return {ok:true};}
function addBay(id){const m=state(id);if(!m)return {ok:false,reason:'Warehouse not available'};if(m.bays>=6)return {ok:false,reason:'Maximum six maintenance bays'};if(window.DocklineFinance?.canInvest?.()===false)return {ok:false,reason:'Receivership prevents new capital spending'};if(!pay(id,BAY_COST,'maintenance.bay','Maintenance bay constructed',true))return {ok:false,reason:'Insufficient funds'};m.bays++;Q()?.persist?.();return {ok:true};}
function repairQuote(incident){
 if(incident.kind==='robot')return Math.round((ROBOT_COST[incident.robotKind]||540)*(1+Math.max(0,40-(incident.condition??70))/160));
 if(incident.kind==='conveyor')return 360;
 return 175;
}
function availableTechs(m){return Math.max(0,m.technicians-m.incidents.filter(e=>e.status==='repairing').length);}
function availableBays(m){return Math.max(0,m.bays-m.incidents.filter(e=>e.status==='repairing'&&e.kind==='robot').length);}
function response(id,incidentId,method='technician'){
 const m=state(id),i=m?.incidents.find(e=>e.id===+incidentId),s=location(id);if(!i||!s||i.status==='resolved')return {ok:false,reason:'No active incident'};
 if(i.status==='repairing')return {ok:false,reason:'Repair already in progress'};
 const cost=repairQuote(i);
 if(method==='outsource'){
  const outsourced=Math.round(cost*2.4+750);
  if(!pay(id,outsourced,'maintenance.emergency','Emergency contractor '+i.key))return {ok:false,reason:'Insufficient funds for emergency repair'};
  i.repairCost=outsourced;resolve(id,i,true);Q()?.persist?.();return {ok:true};
 }
 if(method!=='technician')return {ok:false,reason:'Invalid repair method'};
 if(m.technicians<1||availableTechs(m)<1)return {ok:false,reason:'Hire a free technician first'};
 if(i.kind==='robot'&&(m.bays<1||availableBays(m)<1))return {ok:false,reason:'Robot repair requires a free maintenance bay'};
 if(!pay(id,cost,'maintenance.repair','Spare parts for '+i.key))return {ok:false,reason:'Insufficient funds for repair parts'};
 i.repairCost=cost;i.status='repairing';i.remaining=i.kind==='robot'?Math.round(110+Math.max(0,75-i.condition)*1.7):i.kind==='conveyor'?65:30;
 Q()?.persist?.();return {ok:true};
}
function resolve(id,i,outsourced=false){
 const m=state(id),s=location(id);if(!m||!s||i.status==='resolved')return;
 i.status='resolved';i.remaining=0;i.closedDay=s.day;i.automatic=outsourced;
 m.closed++;m.repairs++;m.paid+=i.repairCost;
 if(i.kind!=='congestion'){const a=ensureAsset(m,i.key);a.condition=clamp((outsourced?97:88),0,100);a.clock=0;}
 if(i.kind==='congestion'){const robot=s.agents.find(x=>x.id===+i.key.slice(8));if(robot){robot.trafficWait=0;robot.trafficBlocker=null;}}
 s.events?.unshift({day:s.day,title:'Maintenance completed',msg:i.key+' · '+(outsourced?'emergency contractor':'technician')+' · '+money(i.repairCost)});
}
function preventive(id,key){const m=state(id),s=location(id),a=m&&ensureAsset(m,key);if(!a||!findEquipment(s,key))return {ok:false,reason:'Equipment not found'};
 if(liveIncident(m,key))return {ok:false,reason:'Resolve incident before servicing'};
 if(a.condition>=95)return {ok:false,reason:'Condition already excellent'};
 if(m.technicians<1)return {ok:false,reason:'A maintenance technician is required'};
 const robot=key.startsWith('robot:');if(robot&&m.bays<1)return {ok:false,reason:'A maintenance bay is required for robot servicing'};
 const cost=robot?210:130;if(!pay(id,cost,'maintenance.preventive','Preventive servicing '+key))return {ok:false,reason:'Insufficient funds'};
 a.condition=clamp(a.condition+38,0,100);a.clock=0;m.upkeep++;Q()?.persist?.();return {ok:true};
}
function tickSite(dt,id=siteId()){
 const s=location(id),m=state(id);if(!s||!m||dt<=0)return;
 m.elapsed+=dt;
 const agents=(s.agents||[]).filter(a=>ROBOTS.has(a.kind));
 for(const a of agents){
  const key='robot:'+a.id,asset=ensureAsset(m,key),busy=!!a.work;
  if(!blockedRobot(id,a.id))asset.condition=clamp(asset.condition-dt/HOUR*(busy?2.0:.18)*(window.DocklineArchitecture?.maintenanceFactor?.()||1),0,100);
  asset.clock+=dt;
  if(asset.clock>=30){asset.clock%=30;
   if(!blockedRobot(id,a.id)&&seeded(m)<(.0003+Math.pow(1-asset.condition/100,3)*.075)*(busy?1:.3)){
    const r=makeIncident(id,'robot',key,a.kind.toUpperCase()+' #'+a.id+' fault at '+Math.round(asset.condition)+'% condition',true);
    if(r.ok){r.incident.robotKind=a.kind;r.incident.condition=asset.condition;}
   }
  }
 }
 // A segment is operational only if it is a real conveyor tile. Removing
 // belts from the floor also removes their obsolete wear/incident records.
 const conveyors=[];for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++)if(s.grid[y][x]==='conveyor')conveyors.push([x,y]);
 const used=new Set();for(const j of s.jobs||[])if(j.conveyorActive||j.beltActive)for(const p of j.conveyorRoute||j.beltRoute||[])used.add(p[0]+','+p[1]);
 for(const [x,y] of conveyors){
  const key='conveyor:'+x+','+y,asset=ensureAsset(m,key),active=used.has(x+','+y);
  if(!liveIncident(m,key))asset.condition=clamp(asset.condition-dt/HOUR*(active?1.6:.15)*(window.DocklineArchitecture?.maintenanceFactor?.()||1),0,100);
  asset.clock+=dt;
  if(asset.clock>=45){asset.clock%=45;
   if(active&&!liveIncident(m,key)&&seeded(m)<.0009+Math.pow(1-asset.condition/100,3)*.07){const r=makeIncident(id,'conveyor',key,'Conveyor segment '+x+','+y+' jammed; belt deliveries halted',true);if(r.ok)r.incident.condition=asset.condition;}
  }
 }
 for(const a of agents.filter(a=>a.kind==='agv'||a.kind==='lift')){
  const key='traffic:'+a.id,active=liveIncident(m,key);
  if((a.trafficWait||0)>=8&&!active){const r=makeIncident(id,'congestion',key,'Robot #'+a.id+' blocked in traffic for '+Math.round(a.trafficWait)+'s',true);if(r.ok){r.incident.condition=100;m.congestion++;}}
  if(active&&a.trafficWait<1&&active.status==='open'){active.status='resolved';active.closedDay=s.day;active.automatic=true;m.closed++;}
 }
 const repairs=m.incidents.filter(i=>i.status==='repairing');
 for(const i of repairs){i.remaining-=dt;if(i.remaining<=0)resolve(id,i);}
 for(const i of m.incidents){if(i.status==='resolved')continue;i.downtime+=dt;m.downtime+=dt;
  // Each prolonged incident causes a bounded, observable reputation cost.
  if(i.downtime-i.penaltyApplied>=HOUR*3){i.penaltyApplied+=HOUR*3;
   const core=current();if(core){core.rep=clamp(core.rep-1,0,100);m.damage++;}
  }
 }
 // Technician payroll is paid at the same simulated hourly rate as warehouse wages.
 m.lastHour+=dt;if(m.lastHour>=HOUR){const hours=Math.floor(m.lastHour/HOUR);m.lastHour%=HOUR;
  const amount=hours*m.technicians*TECH_WAGE;
  if(amount>0){const core=current();core.cash-=amount;core.expenses+=amount;m.wages+=amount;window.DocklineFinance?.tagExpense(amount,id,'maintenance.technicians','Maintenance technician payroll');}
 }
 // Remove obsolete asset records if a conveyor has been demolished or robot sold.
 if(Math.floor(m.elapsed)%120===0&&seeded(m)<.05)for(const key of Object.keys(m.assets))if(!findEquipment(s,key)&&!liveIncident(m,key))delete m.assets[key];
 if(m.autoDispatch){
  for(const i of m.incidents.filter(x=>x.status==='open').sort((a,b)=>a.createdDay-b.createdDay||a.id-b.id)){
   if(!availableTechs(m))break;if(i.kind==='robot'&&!availableBays(m))continue;response(id,i.id,'technician');
  }
 }
}
function summary(id=siteId()){const m=state(id);if(!m)return null;
 const open=m.incidents.filter(i=>i.status!=='resolved'),agents=location(id)?.agents.filter(a=>ROBOTS.has(a.kind))||[];
 const assets=[...agents.map(a=>({key:'robot:'+a.id,name:a.kind.toUpperCase()+' #'+a.id})),...Object.keys(m.assets).filter(k=>k.startsWith('conveyor:')).map(k=>({key:k,name:'Conveyor '+k.slice(9)}))];
 return {technicians:m.technicians,bays:m.bays,open:open.length,repairing:open.filter(i=>i.status==='repairing').length,incidents:m.created,resolved:m.closed,damage:m.damage,downtime:m.downtime,expenses:m.wages+m.paid,assets};
}
function panel(){const world=W()?.read(),sites=world?.sites.filter(x=>x.constructed&&['warehouse','packing'].includes(x.type)&&location(x.id))||[];
 if(!sites.some(s=>s.id===inspectedSite))inspectedSite=sites[0]?.id||1;
 const id=inspectedSite,m=state(id),sum=summary(id);if(!m)return '<p>Maintenance systems unavailable.</p>';
 const line=(a,b)=>`<div class="world-bar"><span>${esc(a)}</span><b>${esc(b)}</b></div>`;
 const options=sites.map(s=>`<option value="${s.id}" ${s.id===id?'selected':''}>${esc(s.name)}</option>`).join('');
 const open=m.incidents.filter(i=>i.status!=='resolved');
 const incidents=open.map(i=>`<div class="maint-incident ${i.status==='repairing'?'repairing':'fault'}"><div class="maint-head"><strong>${i.kind==='robot'?'🤖':i.kind==='conveyor'?'⚙':'🚦'} ${esc(i.reason)}</strong><span class="maint-pill">${esc(i.status)}</span></div><small>Incident #${i.id} · Day ${i.createdDay} · Offline ${Math.round(i.downtime)}s · ${i.kind==='robot'?'High':i.kind==='conveyor'?'Medium':'Low'} priority${i.status==='repairing'?' · ETA '+Math.ceil(i.remaining)+'s':''}</small>${i.status==='open'?`<div class="maint-actions"><button data-maint-action="repair" data-maint-id="${i.id}">Dispatch technician · ${money(repairQuote(i))}</button><button data-maint-action="outsource" data-maint-id="${i.id}">Emergency contractor · ${money(Math.round(repairQuote(i)*2.4+750))}</button></div>`:''}</div>`).join('');
 const equipment=sum.assets.sort((a,b)=>condition(id,a.key)-condition(id,b.key)).slice(0,35).map(a=>{const value=condition(id,a.key),bad=open.some(i=>i.key===a.key);return `<div class="maint-asset"><div><b>${esc(a.name)}</b><small>${bad?'OFFLINE / MAINTENANCE':value<35?'Critical wear':value<60?'Service recommended':'Operational'}</small></div><div class="maint-meter"><div style="width:${Math.round(value)}%;background:${bad?'#f78181':value<40?'#f7bb6a':'#a8e9a0'}"></div></div><strong>${Math.round(value)}%</strong><button data-maint-service="${esc(a.key)}" ${bad||value>=95?'disabled':''}>Service</button></div>`}).join('');
 return `<div class="world-card maint-board"><h3>🧰 Incident response center</h3><p>Robots break down as they wear. Conveyor jams stop carton transfers, while gridlock delays robot journeys. Respond quickly: downtime eventually lowers reputation.</p><label for="maintSite">Warehouse</label><select id="maintSite">${options}</select><div class="maint-kpis"><div><small>Active incidents</small><strong>${sum.open}</strong></div><div><small>Technicians</small><strong>${sum.technicians}</strong></div><div><small>Maintenance bays</small><strong>${sum.bays}</strong></div><div><small>Resolved</small><strong>${sum.resolved}</strong></div></div>${line('Total equipment downtime',Math.round(sum.downtime)+' equipment-seconds')}${line('Reputation points lost',sum.damage)}${line('Repairs & technicians paid',money(sum.expenses))}</div>
 <div class="world-card"><h3>Service resources</h3><p>Technicians cost ${money(TECH_WAGE)} per in-game hour. Robot fault repairs need an available bay; jam removal needs a technician. Outsourcing is immediate but expensive.</p><div class="maint-actions"><button id="maintHire">Hire technician · ${money(TECH_HIRE)}</button><button id="maintBay">Build maintenance bay · ${money(BAY_COST)}</button></div><label class="maint-check"><input id="maintAuto" type="checkbox" ${m.autoDispatch?'checked':''}/> Auto-dispatch available technicians to faults</label><small>Automated repairs still purchase spare parts and consume technician/bay capacity. Emergency contractors are manual.</small></div>
 <div class="world-card"><h3>Active incident queue</h3>${incidents||'<p class="maint-good">✓ No outstanding faults. Preventive servicing helps keep it that way.</p>'}</div>
 <div class="world-card"><h3>Equipment condition</h3><p>Maintenance restores condition and decreases future failure probability. Workload increases wear.</p>${equipment||'<p>No robotic equipment or conveyor sections at this warehouse. Install machinery to monitor condition.</p>'}</div>
 <div class="world-card"><h3>Recent incident history</h3>${m.incidents.filter(i=>i.status==='resolved').slice(0,10).map(i=>line('#'+i.id+' · '+i.kind+' · '+i.key,'Day '+i.closedDay)).join('')||'<p>No resolved incidents yet.</p>'}</div>`;
}
function bind(panel,refresh){
 const execute=fn=>{const r=fn();if(!r?.ok)alert(r?.reason||'Action unavailable');refresh();};
 if(panel.querySelector('#maintSite'))panel.querySelector('#maintSite').onchange=e=>{inspectedSite=+e.target.value;refresh()};
 if(panel.querySelector('#maintHire'))panel.querySelector('#maintHire').onclick=()=>execute(()=>addTech(inspectedSite));
 if(panel.querySelector('#maintBay'))panel.querySelector('#maintBay').onclick=()=>execute(()=>addBay(inspectedSite));
 if(panel.querySelector('#maintAuto'))panel.querySelector('#maintAuto').onchange=e=>{state(inspectedSite).autoDispatch=e.target.checked;Q()?.persist?.();refresh()};
 panel.querySelectorAll('[data-maint-action]').forEach(b=>b.onclick=()=>execute(()=>response(inspectedSite,+b.dataset.maintId,b.dataset.maintAction==='outsource'?'outsource':'technician')));
 panel.querySelectorAll('[data-maint-service]').forEach(b=>b.onclick=()=>execute(()=>preventive(inspectedSite,b.dataset.maintService)));
}
window.DocklineIncidents={state,tickSite,blockedRobot,blockedConveyor,robotFactor,addTech,addBay,response,preventive,summary,panel,bind,makeIncident,test:{repairQuote,condition,resolve,ensureAsset,seeded}};
})();

