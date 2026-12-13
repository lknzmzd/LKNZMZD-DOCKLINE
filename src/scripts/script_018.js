
/* Dockline v6.32 — Headquarters financial intelligence and company strategy. */
(()=>{'use strict';
const Q=()=>window.DocklineQA,W=()=>window.DocklineWorld,F=()=>window.DocklineFinance;
const money=n=>new Intl.NumberFormat('en-IE',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(n||0);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const departments={operations:'Warehouse operations',fleet:'Fleet & freight',manufacturing:'Factories',retail:'Retail',people:'Employees & safety',research:'R&D and automation',other:'Corporate & finance'};
const plans={dispatch:{name:'Logistics optimization',cost:28000,detail:'8% faster freight AGVs across warehouses',group:'operations'},service:{name:'Predictive machinery service',cost:22000,detail:'20% lower industrial freight repair costs',group:'research'},retail:{name:'Retail expansion campaign',cost:35000,detail:'Increase supermarket demand by 10% where shelf stock is available',group:'retail'}};
const round=n=>Math.round((Number(n)||0)*100)/100;
function world(){return W()?.read();}function company(){return Q()?.state();}
function state(w=world()){
 if(!w)return null;
 if(!w.hq||w.hq.version!==1)w.hq={version:1,budgets:{operations:20000,fleet:15000,manufacturing:18000,retail:10000,people:14000,research:18000,other:10000},investments:{},snapshots:[],decisions:[],startDay:Math.floor((w.hours||0)/24)+1};
 const s=w.hq;s.budgets=s.budgets||{};s.investments=s.investments||{};s.snapshots=Array.isArray(s.snapshots)?s.snapshots:[];s.decisions=Array.isArray(s.decisions)?s.decisions:[];
 return s;
}
function categoryGroup(category){const c=String(category||'').toLowerCase();if(c.startsWith('fleet')||c.includes('truck')||c.includes('freight'))return 'fleet';if(c.startsWith('retail')||c.startsWith('supermarket')||c.startsWith('market'))return 'retail';if(c.startsWith('factory')||c.startsWith('manufactur')||c.startsWith('material'))return 'manufacturing';if(c.includes('staff')||c.includes('workforce')||c.includes('safety')||c.includes('payroll')||c.includes('supervisor')||c.includes('employee'))return 'people';if(c.includes('robot')||c.includes('research')||c.includes('automation')||c.includes('industrial'))return 'research';if(c.startsWith('warehouse')||c.startsWith('facilities'))return 'operations';return 'other';}
function date(){return Math.floor((world()?.hours||0)/24)+1;}
function transactions(days=30){const f=F()?.state(),start=date()-days+1;return (f?.journal||[]).filter(x=>x.day>=start&&x.day<=date());}
function departmentSpend(days=30){const amount={};for(const k of Object.keys(departments))amount[k]=0;
 for(const t of transactions(days))if(t.kind==='expense')amount[categoryGroup(t.category)]+=t.amount;
 return amount;}
function daySnapshot(){const w=world(),s=state(w);if(!s||!F()?.summary())return;const day=date();if(s.snapshots.some(x=>x.day===day))return;const f=F().summary();s.snapshots.push({day,cash:round(f.cash),revenue:round(f.revenue),operating:round(f.operating),capital:round(f.invested),debt:round(f.debt),profit:round(f.profit)});s.snapshots=s.snapshots.slice(-90);}
function tick(){daySnapshot();}
function forecast(horizon=7){const f=F()?.summary(),s=state();if(!f||!s)return null;
 const entries=s.snapshots.slice(-9),pairs=[];
 for(let i=1;i<entries.length;i++){
  const a=entries[i-1],b=entries[i],span=Math.max(1,b.day-a.day);
  pairs.push({rev:(b.revenue-a.revenue)/span,opex:(b.operating-a.operating)/span,capex:(b.capital-a.capital)/span});
 }
 let rev=0,opex=0,capex=0,source='Insufficient historical daily snapshots';
 if(pairs.length){const sample=pairs.slice(-7);rev=sample.reduce((n,x)=>n+x.rev,0)/sample.length;opex=sample.reduce((n,x)=>n+x.opex,0)/sample.length;capex=sample.reduce((n,x)=>n+x.capex,0)/sample.length;source=`Trailing ${sample.length} daily interval(s)`;}
 else {const elapsed=Math.max(1,date()-(F().state()?.openedDay||date())+1),f=F().summary();rev=f.revenue/elapsed;opex=f.operating/elapsed;capex=f.invested/elapsed;source='Cumulative average since finance activation (low confidence)';}
 return {days:horizon,rev:round(rev),opex:round(opex),capex:0,historicalCapexRate:round(capex),cash:round(f.cash),projectedCash:round(f.cash+horizon*(rev-opex)),projectedProfit:round(horizon*(rev-opex)),source};
}
function employeeMetrics(site){const s=Q()?.siteState?.(site.id),agents=s?.agents||[];const humans=agents.filter(a=>['handler','picker','packer','worker','human'].includes(a.kind)),supervisors=s?.workplace?.supervisors?.length||0;return {staff:humans.length,supervisors,robots:agents.length-humans.length,active:humans.filter(a=>a.work).length,stored:(s?.boxes||[]).filter(b=>['stored','upperStored'].includes(b.status)).reduce((n,b)=>n+(b.qty||0),0),jobs:s?.jobs?.length||0};}
function rankedSites(){const sum=F()?.summary(),w=world();return (w?.sites||[]).filter(s=>s.constructed).map(s=>{
 const t=sum?.siteTotals?.[s.id]||{revenue:0,expenses:0,capex:0};const profit=round((t.revenue||0)-(t.expenses||0));const performance={...employeeMetrics(s)};return {id:s.id,name:s.name,type:s.type,profit,revenue:t.revenue||0,expenses:t.expenses||0,capex:t.capex||0,roi:t.capex>0?profit/t.capex:null,...performance};
 }).sort((a,b)=>b.profit-a.profit);}
function budget(department,amount){const s=state(),n=Number(amount);if(!Object.keys(departments).includes(department)||!Number.isFinite(n)||n<0||n>5e6)return {ok:false,error:'Choose a department and budget between €0 and €5m.'};s.budgets[department]=Math.round(n);Q()?.persist?.();return {ok:true};}
function investmentAvailable(key){return !!state()?.investments?.[key];}
function invest(key){const plan=plans[key],s=state(),c=company();if(!plan||!s||!c)return {ok:false,error:'Investment unavailable'};if(s.investments[key])return {ok:false,error:'Already purchased'};if(F()?.canInvest?.()===false)return {ok:false,error:'Investment prohibited during receivership'};if(c.cash<plan.cost)return {ok:false,error:'Insufficient funds'};if(window.DocklineFinancials?.approveInvestment?.(plan.group,plan.cost)===false)return {ok:false,error:'Hard discretionary budget cap reached. Increase the department budget or switch off the cap.'};
 // Department plans are advisory budgets, while cash and bank restrictions are enforced.
 c.cash-=plan.cost;c.expenses+=plan.cost;F()?.tagCapex?.(plan.cost,0,'hq.'+plan.group,'Headquarters strategic investment: '+plan.name);
 s.investments[key]={day:date(),cost:plan.cost};s.decisions.unshift({day:date(),text:`${plan.name} commissioned for ${money(plan.cost)}`});s.decisions=s.decisions.slice(0,20);Q()?.persist?.();return {ok:true};}
function speedMultiplier(){return (investmentAvailable('dispatch')?1.08:1)*(window.DocklineEnterprise?.bonus?.()||1);}
function repairMultiplier(){return investmentAvailable('service')?.8:1;}
function demandMultiplier(){return investmentAvailable('retail')?1.10:1;}
function revenueTrend(){const s=F()?.summary();return {profit:s?.profit||0,debt:s?.debt||0,cash:s?.cash||0};}
function panel(){daySnapshot();const h=state(),s=F()?.summary(),pred=forecast(7);if(!h||!s)return '<div class="world-card">Headquarters requires financial data.</div>';
 const spends=departmentSpend(30),sites=rankedSites();const noteDebt=(window.DocklineEquity?.state?.()?.notes||[]).filter(x=>!x.closed).reduce((n,x)=>n+x.balance+x.interestDue,0);const row=(n,v)=>`<div class="world-bar"><span>${esc(n)}</span><b>${esc(v)}</b></div>`;
 const budgetRows=Object.entries(departments).map(([key,label])=>{const limit=h.budgets[key]||0,spent=spends[key]||0,percent=limit?Math.min(100,100*spent/limit):spent?100:0;return `<div class="hq-budget"><div class="world-bar"><span>${esc(label)}</span><b>${money(spent)} / ${money(limit)}</b></div><div class="hq-bar"><div style="width:${percent}%;background:${spent>limit?'#f2a39e':'#b8ed80'}"></div></div><div class="hq-budget-control"><input type="number" min="0" max="5000000" step="500" value="${limit}" aria-label="${esc(label)} 30 day budget" data-hq-budget="${key}"/><button type="button" data-hq-save="${key}">Set budget</button></div></div>`;}).join('');
 const sitesHTML=sites.map((x,i)=>`<div class="hq-site"><div class="world-bar"><span>${i+1}. ${esc(x.name)} <small>(${esc(x.type||'warehouse')})</small></span><b>${money(x.profit)}</b></div><small>Revenue ${money(x.revenue)} · Operating ${money(x.expenses)} · ROI ${x.roi===null?'n/a':(x.roi*100).toFixed(1)+'%'}</small><small>${x.staff} staff · ${x.supervisors} supervisors · ${x.robots} robots · ${x.stored} stored items · ${x.jobs} cargo tasks</small></div>`).join('');
 return `<div class="world-card hq-panel"><h3>🏢 Corporate Headquarters · v6.32</h3><p>Company-wide operating intelligence using the actual banking ledger, warehouses, fleet, and workforce. Historical transactions before v6.22 remain unavailable.</p><div class="hq-metrics"><div><b>${money(s.cash)}</b><span>Company cash</span></div><div><b>${money(s.profit)}</b><span>Operating cash profit</span></div><div><b>${money(s.debt+noteDebt)}</b><span>Outstanding debt</span></div><div><b>${sites.length}</b><span>Operating facilities</span></div></div></div>
 <div class="world-card"><h3>7-day financial projection</h3>${row('Expected revenue',money(pred.rev*7))}${row('Expected operating cost',money(pred.opex*7))}${row('Unscheduled future investments',money(0))}${row('Forecast cash after 7 days',money(pred.projectedCash))}${row('Forecast operating contribution',money(pred.projectedProfit))}<p class="muted">${esc(pred.source)}. This is an extrapolation of actual recorded cash flows—not a guarantee, and not a balance-sheet forecast. One-time capital purchases are not projected to recur; loan principal payments, future investments and shocks are excluded and can change outcomes.</p></div>
 <div class="world-card"><h3>Department budgets · rolling 30 game days</h3><p class="muted">Budgets are oversight targets; existing automatic payroll, fuel, and repairs keep operating when over budget. No transactions are fabricated to meet targets.</p>${budgetRows}</div>
 <div class="world-card"><h3>Regional location rankings</h3>${sitesHTML||'<p>No operating facilities yet.</p>'}<p class="muted">Ranking is cumulative recorded operating cash contribution, not same-period normalized profit. Corporate overhead and shared cash are shown separately.</p></div>
 <div class="world-card"><h3>Strategic investment board</h3>${Object.entries(plans).map(([key,p])=>`<div class="hq-plan"><strong>${esc(p.name)}</strong><p>${esc(p.detail)}</p><button type="button" data-hq-invest="${key}" ${h.investments[key]||s.cash<p.cost||s.receivership?'disabled':''}>${h.investments[key]?'✓ Purchased':`Invest ${money(p.cost)}`}</button></div>`).join('')}</div>
 <div class="world-card"><h3>Recent board decisions</h3>${h.decisions.slice(0,8).map(x=>row('Day '+x.day,esc(x.text))).join('')||'<p>No strategic investments yet.</p>'}</div>`;
}
function bind(root,refresh){root.querySelectorAll('[data-hq-save]').forEach(btn=>btn.onclick=()=>{const key=btn.dataset.hqSave,val=root.querySelector(`[data-hq-budget="${key}"]`)?.value;const r=budget(key,val);if(!r.ok)alert(r.error);refresh()});root.querySelectorAll('[data-hq-invest]').forEach(btn=>btn.onclick=()=>{const r=invest(btn.dataset.hqInvest);if(!r.ok)alert(r.error);refresh()});}
window.DocklineHQ={state,date,tick,categoryGroup,departmentSpend,employeeMetrics,rankedSites,forecast,budget,plans,invest,investmentAvailable,speedMultiplier,repairMultiplier,demandMultiplier,revenueTrend,panel,bind};
})();

