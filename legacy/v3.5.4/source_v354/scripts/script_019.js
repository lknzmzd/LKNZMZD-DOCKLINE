
/* Dockline v6.33: company-wide enterprise organization; persisted within world. */
(()=>{'use strict';
const Q=()=>window.DocklineQA,W=()=>window.DocklineWorld,F=()=>window.DocklineFinance;
const cash=()=>Q()?.state(),world=()=>W()?.read();
const fmt=n=>new Intl.NumberFormat('en-IE',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(Number(n)||0);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const round=n=>Math.round((Number(n)||0)*100)/100;
const DEPARTMENTS={logistics:'Logistics division',production:'Industrial manufacturing',commerce:'Retail & commercial'};
const EXECUTIVES={coo:{name:'Chief Operations Officer',cost:12000,wage:95,benefit:'5% faster corporate freight AGVs'},hr:{name:'Chief People Officer',cost:10000,wage:75,benefit:'Employee transfer fees discounted 50%'},risk:{name:'Risk & Compliance Director',cost:9000,wage:80,benefit:'Safety insurance premiums discounted 15%'},cfo:{name:'Chief Financial Officer',cost:12500,wage:100,benefit:'Financial risk oversight and reporting'}};
const POLICIES={equipment:{name:'Industrial machinery',premium:155,deductible:400,cover:.70,benefit:'Covers documented robot and conveyor repairs'},safety:{name:'Workplace safety',premium:95,deductible:200,cover:.60,benefit:'Covers documented workplace incident response'}};
const GOALS={facilities:{name:'Regional expansion',target:4,days:360,info:'Operate four facilities by the end of the plan'},employment:{name:'People & development',target:12,days:360,info:'Employ 12 human workers across warehouses'},reputation:{name:'Service excellence',target:90,days:360,info:'Build company reputation to 90'},profit:{name:'Sustainable cash operations',target:100000,days:360,info:'Reach €100,000 cumulative cash operating contribution'}};
function day(){return Math.floor((world()?.hours||0)/24)+1;}
function state(w=world()){
 if(!w)return null;
 if(!w.enterprise||w.enterprise.version!==1)w.enterprise={version:1,divisions:{},executives:{},policies:{},claims:[],goals:[],expansion:null,compliance:{},lastPremiumDay:day(),lastPayrollDay:day(),logs:[],nextGoalId:1,transferCount:0,paidPremiums:0,paidWages:0,claimed:0};
 const s=w.enterprise;s.divisions=s.divisions||{};s.executives=s.executives||{};s.policies=s.policies||{};s.claims=Array.isArray(s.claims)?s.claims:[];s.goals=Array.isArray(s.goals)?s.goals:[];s.logs=Array.isArray(s.logs)?s.logs:[];s.compliance=s.compliance||{};return s;
}
function record(message){const s=state();s.logs.unshift({day:day(),message:String(message).slice(0,160)});s.logs=s.logs.slice(0,40);Q()?.persist?.();}
function debit(amount,category,label,capital=false){const c=cash();if(!c||!Number.isFinite(amount)||amount<0||c.cash<amount)return false;
 if(amount){c.cash=round(c.cash-amount);c.expenses=round(c.expenses+amount);if(capital)F()?.tagCapex?.(amount,0,category,label);else F()?.tagExpense?.(amount,0,category,label);F()?.reconcile?.();}
 return true;
}
function sites(){return (world()?.sites||[]).filter(s=>s.constructed);}
function divisionOf(site){return state()?.divisions[site.id]||({warehouse:'logistics',packing:'logistics',factory:'production',supermarket:'commerce',pharmacy:'commerce',auto:'commerce',hardware:'commerce'}[site.type]||'logistics');}
function division(id,key){const lot=sites().find(x=>x.id===Number(id));if(!lot||!DEPARTMENTS[key])return {ok:false,reason:'Choose an operating facility and a valid division'};state().divisions[lot.id]=key;record(`${lot.name} assigned to ${DEPARTMENTS[key]}`);return {ok:true};}
function executive(role){const x=EXECUTIVES[role],s=state();if(!x||!s||s.executives[role])return {ok:false,reason:'Invalid or already filled executive role'};
 if(F()?.canInvest?.()===false)return {ok:false,reason:'Investment restricted in receivership'};
 if(!debit(x.cost,'enterprise.recruiting','Executive recruitment: '+x.name))return {ok:false,reason:'Insufficient company cash'};
 s.executives[role]={since:day()};record(x.name+' hired');return {ok:true};
}
function policy(name,enabled){const cfg=POLICIES[name],s=state();if(!cfg||!s)return {ok:false,reason:'Unknown insurance policy'};
 if(enabled){if(s.policies[name]?.active)return {ok:false,reason:'Already insured'};
  if(!debit(cfg.premium,'enterprise.insurance','First insurance premium: '+cfg.name))return {ok:false,reason:'Insufficient funds for first premium'};
  s.policies[name]={active:true,since:day(),renewed:day(),lapses:0};s.paidPremiums+=cfg.premium;
 }else{if(!s.policies[name]?.active)return {ok:false,reason:'Policy not active'};s.policies[name].active=false;}
 record(cfg.name+(enabled?' coverage activated':' coverage cancelled'));return {ok:true};
}
function workerLocations(){return sites().filter(x=>['warehouse','packing'].includes(x.type)&&!!Q()?.siteState?.(x.id));}
function transfer(from,to,id){from=Number(from);to=Number(to);id=Number(id);const s=state(),origin=Q()?.siteState?.(from),dest=Q()?.siteState?.(to);
 if(!origin||!dest||from===to)return {ok:false,reason:'Transfers require two operational warehouses'};
 const a=origin.agents?.find(x=>x.id===id&&x.kind==='worker');if(!a)return {ok:false,reason:'Only warehouse handlers can transfer; pickers and packers remain assigned to stations'};
 if(a.work||a.carrying||a.route?.length||a.phase!=='idle'||a.human?.life?.transit)return {ok:false,reason:'Finish the handler’s active movement or job first'};
 if(origin.agents.filter(x=>x.kind==='worker').length<=1)return {ok:false,reason:'Sending warehouse needs at least one handler'};
 const fee=s.executives.hr?350:700;if(!debit(fee,'enterprise.transfer','Internal staff relocation'))return {ok:false,reason:'Insufficient relocation budget'};
 origin.agents.splice(origin.agents.indexOf(a),1);
 const tile=()=>{for(let y=0;y<(dest.grid||[]).length;y++)for(let x=0;x<(dest.grid[y]||[]).length;x++){if(dest.grid[y][x]==='sort'||dest.grid[y][x]==='floor'&&x>=2&&y>=2)return {x,y};}return {x:2,y:2};};
 const start=tile();a.id=dest.nextId++;a.x=start.x;a.y=start.y;a.homeDock=null;a.work=null;a.route=[];a.phase='idle';a.trafficTile=null;a.trafficWait=0;a.from=null;a.to=null;a.wait=0;a.carrying=false;
 if(a.human?.life)a.human.life={...a.human.life,transit:null,visit:null};
 dest.agents.push(a);s.transferCount++;record(`Handler transferred from site #${from} to site #${to} (${fmt(fee)})`);Q()?.refreshSiteUI?.();return {ok:true,fee,newId:a.id};
}
function measure(goal){const w=world();if(goal==='facilities')return sites().length;if(goal==='employment')return workerLocations().reduce((n,lot)=>n+Q().siteState(lot.id).agents.filter(a=>['worker','packer','picker'].includes(a.kind)).length,0);if(goal==='reputation')return Number(cash()?.rep)||0;if(goal==='profit')return Math.max(0,F()?.summary?.()?.profit||0);return 0;}
function startGoal(key){const config=GOALS[key],s=state();if(!config||!s||s.goals.some(g=>g.key===key&&!g.completed&&!g.failed))return {ok:false,reason:'Unknown or already active objective'};
 s.goals.push({id:s.nextGoalId++,key,start:day(),deadline:day()+config.days,target:config.target,completed:false,failed:false});record(`Strategic objective activated: ${config.name}`);return {ok:true};}
function expansion(target,budget){target=Number(target);budget=Number(budget);const s=state();if(!Number.isInteger(target)||target<sites().length+1||target>25||!Number.isFinite(budget)||budget<0||budget>1e7)return {ok:false,reason:'Set a future facility target (max 25) and a nonnegative planned budget'};
 s.expansion={target,budget,started:day(),deadline:day()+360};record(`Expansion plan set: ${target} facilities, ${fmt(budget)} indicative budget`);return {ok:true};}
function compliance(siteId){const id=Number(siteId),lot=workerLocations().find(x=>x.id===id);if(!lot)return null;const floor=Q().siteState(id),m=floor.maintenance,w=floor.workplace;
 const technicians=m?.technicians||0,bays=m?.bays||0,injuries=w?.accidents||0,active=m?.incidents?.filter(e=>e.status!=='resolved').length||0;
 const severity=Math.max(0,100-(technicians?0:18)-(bays?0:12)-Math.min(36,injuries*5)-Math.min(25,active*7));return {id,name:lot.name,score:severity,technicians,bays,injuries,active,compliant:severity>=75};}
function claim(siteId,incidentId,kind='equipment'){
 const s=state(),plan=POLICIES[kind],insured=s?.policies?.[kind];if(!plan||!insured?.active)return {ok:false,reason:'Active insurance policy required'};
 siteId=Number(siteId);incidentId=Number(incidentId);const src=Q()?.siteState?.(siteId),event=kind==='equipment'?src?.maintenance?.incidents?.find(e=>e.id===incidentId):src?.workplace?.incidents?.find(e=>e.worker===incidentId&&!s.claims.some(c=>c.kind==='safety'&&c.siteId===siteId&&c.incidentId===incidentId&&c.incidentDay===e.day));
 if(!event)return {ok:false,reason:'Documented incident not found'};
 const activeDate=Number(insured.since||day()),occurred=Number(event.createdDay||event.day||day());if(occurred<activeDate)return {ok:false,reason:'Incident predates insurance cover'};
 if(kind==='equipment'&&event.status!=='resolved')return {ok:false,reason:'Repair must be completed before a claim'};
 const cost=kind==='equipment'?Number(event.repairCost||0):Number(event.cost||0);
 if(kind==='equipment'&&!['robot','conveyor'].includes(event.kind))return {ok:false,reason:'Traffic delays are not insured'};
 if(s.claims.some(x=>x.kind===kind&&x.siteId===siteId&&x.incidentId===incidentId&&(kind!=='safety'||x.incidentDay===occurred)))return {ok:false,reason:'Already reimbursed'};
 const amount=round(Math.max(0,(cost-plan.deductible)*plan.cover));if(amount<=0)return {ok:false,reason:'Repair below deductible or no documented payment'};
 F()?.nonOperatingCash?.(amount,'insurance.'+kind,`Insurance reimbursement for incident #${incidentId}`);
 s.claims.unshift({kind,siteId,incidentId,incidentDay:occurred,day:day(),amount});s.claimed=round(s.claimed+amount);record('Insurer reimbursed '+fmt(amount)+' for incident #'+incidentId);return {ok:true,amount};
}
function tick(hours){const s=state();if(!s)return;const d=Math.floor(hours/24)+1;if(hours%24!==0)return;
 if(s.lastPremiumDay>=d&&s.lastPayrollDay>=d)return;
 for(let at=Math.min(s.lastPremiumDay||d,d-1)+1;at<=d&&at<=Math.min((s.lastPremiumDay||d)+60,d);at++){
  for(const [key,p] of Object.entries(s.policies)){if(!p.active)continue;let premium=POLICIES[key].premium;if(key==='safety'&&s.executives.risk)premium=Math.round(premium*.85);
   if(!debit(premium,'enterprise.insurance','Daily '+POLICIES[key].name+' coverage')){p.active=false;p.lapses=(p.lapses||0)+1;record('Insurance lapsed due to insufficient cash');continue;}
   s.paidPremiums=round(s.paidPremiums+premium);p.renewed=at;
  }
 }
 s.lastPremiumDay=d;
 const due=Object.entries(s.executives).reduce((n,[key])=>n+(EXECUTIVES[key]?.wage||0)*24,0);
 if(d>s.lastPayrollDay&&due>0){const amt=round(due*(d-s.lastPayrollDay));if(debit(amt,'enterprise.executives','Executive payroll'))s.paidWages=round(s.paidWages+amt);else record('Executive payroll due; company lacks liquidity');}
 s.lastPayrollDay=d;
 for(const g of s.goals){if(g.completed||g.failed)continue;const current=measure(g.key);if(current>=g.target){g.completed=true;g.completedDay=d;record(`Objective completed: ${GOALS[g.key].name}`);}else if(d>g.deadline){g.failed=true;record(`Objective expired: ${GOALS[g.key].name}`);}}
}
function bonus(){return state()?.executives?.coo?1.05:1;}
const options=(entries,selected)=>entries.map(([value,label])=>`<option value="${esc(value)}" ${String(value)===String(selected)?'selected':''}>${esc(label)}</option>`).join('');
function panel(){const s=state();if(!s)return '<p>No enterprise state.</p>';const lots=sites(),operational=workerLocations();const overview=Object.entries(DEPARTMENTS).map(([k,name])=>{const members=lots.filter(l=>divisionOf(l)===k);return `<div class="management-row"><strong>${esc(name)} · ${members.length} locations</strong><p>${esc(members.map(l=>l.name).join(', ')||'No facilities assigned')}</p></div>`;}).join('');
 const transferRows=operational.map(l=>{const idle=Q().siteState(l.id).agents.filter(a=>a.kind==='worker'&&!a.work&&!a.carrying&&!a.route?.length&&a.phase==='idle');return `<option value="${l.id}">${esc(l.name)} (${idle.length} idle handlers)</option>`;}).join('');
 const executiveRows=Object.entries(EXECUTIVES).map(([key,x])=>`<div class="management-row"><strong>${esc(x.name)}</strong><p>${esc(x.benefit)} · ${fmt(x.wage)}/game hour</p><div><button data-exec="${key}" ${s.executives[key]||cash().cash<x.cost?'disabled':''}>${s.executives[key]?'✓ Appointed':'Recruit '+fmt(x.cost)}</button></div></div>`).join('');
 const safety=operational.map(l=>{const a=compliance(l.id);return `<div class="management-row"><strong>${esc(a.name)} · ${a.score}/100 ${a.compliant?'✓':'⚠'}</strong><p>${a.technicians} technicians · ${a.bays} bays · ${a.injuries} safety incidents · ${a.active} active equipment faults</p></div>`;}).join('');
 const policies=Object.entries(POLICIES).map(([key,c])=>`<div class="management-row"><strong>${esc(c.name)} insurance</strong><p>${esc(c.benefit)} · ${fmt(c.premium)}/day · €${c.deductible} deductible</p><button data-policy="${key}" data-active="${s.policies[key]?.active?'1':'0'}">${s.policies[key]?.active?'Cancel cover':'Activate cover'}</button></div>`).join('');
 const goals=Object.entries(GOALS).map(([key,c])=>{const g=s.goals.findLast(x=>x.key===key);const n=measure(key),rate=Math.min(100,Math.max(0,100*n/c.target));return `<div class="management-row"><strong>${esc(c.name)} · ${n}/${c.target}</strong><p>${esc(c.info)} · ${g?(g.completed?'Complete':g.failed?'Expired':'Due on day '+g.deadline):'Not started'}</p><div class="management-progress"><i style="width:${rate}%"></i></div><button data-goal="${key}" ${g&&!g.completed&&!g.failed?'disabled':''}>${g&&!g.completed&&!g.failed?'In progress':'Start 360-day plan'}</button></div>`;}).join('');
 const claims=operational.map(l=>{const m=Q().siteState(l.id).maintenance;const eligible=(m?.incidents||[]).filter(i=>i.status==='resolved'&&['robot','conveyor'].includes(i.kind)&&i.repairCost>POLICIES.equipment.deductible&&!s.claims.some(x=>x.kind==='equipment'&&x.siteId===l.id&&x.incidentId===i.id));return eligible.slice(0,8).map(i=>`<div class="management-row"><strong>${esc(l.name)} · Incident #${i.id}</strong><p>Repair ${fmt(i.repairCost)} · ${esc(i.kind)}</p><button data-claim="${l.id}:${i.id}:equipment" ${!s.policies.equipment?.active?'disabled':''}>File equipment claim</button></div>`).join('')+(Q().siteState(l.id).workplace?.incidents||[]).filter(i=>Number(i.cost)>POLICIES.safety.deductible&&!s.claims.some(c=>c.kind==='safety'&&c.siteId===l.id&&c.incidentId===i.worker&&c.incidentDay===i.day)).slice(0,5).map(i=>`<div class="management-row"><strong>${esc(l.name)} · Workplace incident (day ${i.day})</strong><p>Worker #${i.worker} · Documented response cost ${fmt(i.cost)}</p><button data-claim="${l.id}:${i.worker}:safety" ${!s.policies.safety?.active?'disabled':''}>File safety claim</button></div>`).join('');}).join('');
 return `<div class="world-card"><h3>🏛 Enterprise Operations · v6.33</h3><p>Corporate divisions, staffing relocation, insured risk, leadership and long-term strategic targets. Company-wide decisions are stored in your save.</p><div class="enterprise-grid"><div><b>${lots.length}</b><span>Operating facilities</span></div><div><b>${Object.keys(s.executives).length}</b><span>Executive appointments</span></div><div><b>${s.transferCount}</b><span>Staff transfers</span></div><div><b>${fmt(s.claimed)}</b><span>Insurance reimbursements</span></div></div></div>
 <div class="world-card"><h3>Corporate divisions</h3>${overview}<div class="management-controls"><select id="enterpriseSite">${options(lots.map(l=>[l.id,l.name]),lots[0]?.id)}</select><select id="enterpriseDivision">${options(Object.entries(DEPARTMENTS),'logistics')}</select><button id="enterpriseAssign">Assign division</button></div></div>
 <div class="world-card"><h3>Central staffing transfers</h3><p class="statement-note">Idle warehouse handlers only. Pickers and packers stay at their physical workstations. Source warehouse must retain one handler. Transfer charges real relocation costs.</p><div class="management-controls"><select id="enterpriseSource">${transferRows}</select><select id="enterpriseTarget">${transferRows}</select><select id="enterpriseWorker"></select><button id="enterpriseTransfer">Transfer handler</button></div></div>
 <div class="world-card"><h3>Executive management</h3>${executiveRows}</div>
 <div class="world-card"><h3>Industrial safety compliance</h3><p class="statement-note">Oversight score reflects technicians, repair bays, unresolved machinery incidents and recorded workplace accidents.</p>${safety||'<p>Build a warehouse to view safety oversight.</p>'}</div>
 <div class="world-card"><h3>Insurance and documented claims</h3>${policies}${claims||'<p class="statement-note">No eligible repaired equipment incidents.</p>'}<p class="statement-note">Premiums are operating costs. Claim reimbursements are non-operating cash receipts, not sales. Incidents predating cover cannot be claimed.</p></div>
 <div class="world-card"><h3>Company expansion plan</h3><p class="statement-note">A 360-day target and proposed budget; construction is still purchased through the regional map, not generated automatically.</p><div class="management-controls"><input type="number" id="enterpriseExpansionTarget" value="${s.expansion?.target||Math.min(25,lots.length+2)}" min="2" max="25" aria-label="Target facilities"/><input type="number" id="enterpriseExpansionBudget" value="${s.expansion?.budget||100000}" min="0" step="10000" aria-label="Planned investment EUR"/><button id="enterpriseExpansionSave">Save plan</button></div>${s.expansion?`<p class="statement-note">${lots.length}/${s.expansion.target} facilities · Indicative budget ${fmt(s.expansion.budget)} · Deadline day ${s.expansion.deadline}</p>`:''}</div>
 <div class="world-card"><h3>Multi-year strategic objectives</h3><p class="statement-note">One strategic year is 360 game days. Progress uses actual locations, employed staff, reputation and recorded operating profit.</p>${goals}</div>
 <div class="world-card"><h3>Board activity</h3>${s.logs.slice(0,8).map(x=>`<div class="management-row"><small>Day ${x.day} · ${esc(x.message)}</small></div>`).join('')||'<p>Awaiting decisions.</p>'}</div>`;
}
function bind(root,refresh){const action=(r)=>{if(!r?.ok)alert(r?.reason||'Action unavailable');refresh();};
 const source=root.querySelector('#enterpriseSource'),worker=root.querySelector('#enterpriseWorker');const staff=()=>{const q=Q()?.siteState?.(Number(source?.value));if(worker)worker.innerHTML=(q?.agents||[]).filter(a=>a.kind==='worker'&&!a.work&&!a.carrying&&!a.route?.length&&a.phase==='idle').map(a=>`<option value="${a.id}">Handler #${a.id}</option>`).join('');};source?.addEventListener('change',staff);staff();
 root.querySelector('#enterpriseAssign')?.addEventListener('click',()=>action(division(root.querySelector('#enterpriseSite').value,root.querySelector('#enterpriseDivision').value)));
 root.querySelector('#enterpriseTransfer')?.addEventListener('click',()=>action(transfer(source.value,root.querySelector('#enterpriseTarget').value,worker.value)));
 root.querySelectorAll('[data-exec]').forEach(b=>b.onclick=()=>action(executive(b.dataset.exec)));
 root.querySelectorAll('[data-policy]').forEach(b=>b.onclick=()=>action(policy(b.dataset.policy,b.dataset.active!=='1')));
 root.querySelectorAll('[data-goal]').forEach(b=>b.onclick=()=>action(startGoal(b.dataset.goal)));
 root.querySelectorAll('[data-claim]').forEach(b=>b.onclick=()=>{const [site,id,kind]=b.dataset.claim.split(':');action(claim(site,id,kind));});
 root.querySelector('#enterpriseExpansionSave')?.addEventListener('click',()=>action(expansion(root.querySelector('#enterpriseExpansionTarget').value,root.querySelector('#enterpriseExpansionBudget').value)));
}
window.DocklineEnterprise={state,divisionOf,division,executive,policy,transfer,claim,compliance,measure,startGoal,expansion,tick,bonus,panel,bind,EXECUTIVES,POLICIES,GOALS};
})();

