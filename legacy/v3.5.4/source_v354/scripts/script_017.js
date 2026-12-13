
/* Dockline v6.22 — company banking and cash-based management accounting.
   All accounting remains inside the existing persisted world object; older saves
   establish an opening balance instead of inventing historical transactions. */
(()=>{'use strict';
const Q=()=>window.DocklineQA,W=()=>window.DocklineWorld;
const money=n=>new Intl.NumberFormat('en-IE',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(n||0);
const round=n=>Math.round((Number(n)||0)*100)/100;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const OFFERS=[{amount:10000,apr:.12,days:40},{amount:25000,apr:.15,days:60},{amount:50000,apr:.19,days:90}];
function core(){return Q()?.state();}function world(){return W()?.read();}
function day(){return Math.floor((world()?.hours||0)/24)+1;}
function current(){const s=core();return {cash:round(s?.cash),earned:round(s?.earned),expenses:round(s?.expenses)};}
function state(w=world()){
 if(!w)return null;
 if(!w.finance||w.finance.version!==1){w.finance={version:1,openedDay:Math.floor((w.hours||0)/24)+1,openingBalance:round(core()?.cash),snapshot:current(),loans:[],nextLoanId:1,nextEntryId:1,journal:[],categoryTotals:{},siteTotals:{},fleet:{revenue:0,expenses:0},capital:0,defaultDays:0,receivership:false,protectedUntil:0,rescueCount:0,notes:['Accounting starts on the first day this version is opened. Previous transactions cannot be reconstructed.']};}
 const f=w.finance;
 f.loans=Array.isArray(f.loans)?f.loans:[];
 f.journal=Array.isArray(f.journal)?f.journal:[];
 f.categoryTotals=f.categoryTotals||{};f.siteTotals=f.siteTotals||{};f.fleet=f.fleet||{revenue:0,expenses:0};
 f.snapshot=f.snapshot&&Number.isFinite(f.snapshot.cash)?f.snapshot:current();
 if(!Array.isArray(f.pending))f.pending=[];
 // v1.8.9 daily reporting starts at installation; never fabricate older daily figures.
 if(!f.dailyV189||f.dailyV189.version!==1)f.dailyV189={version:1,startedDay:day(),days:{}};
 if(!f.progressV189||f.progressV189.version!==1)f.progressV189={version:1,claimed:{}};

 for(const key of ['nextLoanId','nextEntryId'])if(!Number.isInteger(f[key])||f[key]<1)f[key]=1;
 return f;
}
function add(kind,category,amount,siteId=0,label='',at=day()){
 amount=round(Math.max(0,amount));if(amount<=0)return;
 const f=state();if(!f)return;
 const entry={id:f.nextEntryId++,day:at,kind,category,amount,siteId:Number(siteId)||0,label:String(label||category).slice(0,120)};
 f.journal.unshift(entry);f.journal.length=Math.min(350,f.journal.length);
 const key=kind+':'+category;f.categoryTotals[key]=round((f.categoryTotals[key]||0)+amount);
 if(siteId){const s=f.siteTotals[siteId]||(f.siteTotals[siteId]={revenue:0,expenses:0,capex:0});s[kind==='revenue'?'revenue':kind==='capex'?'capex':'expenses']=round(s[kind==='revenue'?'revenue':kind==='capex'?'capex':'expenses']+amount);}
 // Track ALL new journal entries per game day independently of the bounded journal.
 const tracker=f.dailyV189;
 if(tracker&&at>=tracker.startedDay){
  const bucket=tracker.days[at]||(tracker.days[at]={revenue:0,expense:0,capex:0,adjustment:0,financing:0,byCategory:{}});
  bucket[kind]=round((bucket[kind]||0)+amount);
  const cat=kind+':'+category;
  bucket.byCategory[cat]=round((bucket.byCategory[cat]||0)+amount);
  // Keep up to 60 game days of detailed daily history in the existing company save.
  const days=Object.keys(tracker.days).map(Number).sort((a,b)=>a-b);
  for(const old of days.slice(0,Math.max(0,days.length-60)))delete tracker.days[old];
 }
 if(kind==='capex')f.capital=round(f.capital+amount);
 if(category.startsWith('fleet.')&&kind==='expense')f.fleet.expenses=round(f.fleet.expenses+amount);
 if(category==='fleet.customer_revenue'&&kind==='revenue')f.fleet.revenue=round(f.fleet.revenue+amount);
}
function tag(kind,amount,siteId=0,category='other',label=''){
 if(!Number.isFinite(amount)||amount<=0)return;
 const f=state();if(!f)return;
 f.pending.push({kind,amount:round(amount),siteId:Number(siteId)||0,category,label});
}
function tagExpense(amount,siteId=0,category='operations',label=''){tag('expense',amount,siteId,category,label);}
function tagRevenue(amount,siteId=0,category='contract',label=''){tag('revenue',amount,siteId,category,label);}
function tagCapex(amount,siteId=0,category='facilities',label=''){tag('capex',amount,siteId,category,label);}
// Authoritative changes are state.earned and state.expenses, not cash (which can
// change independently because of fines and financing). Tags only *allocate* an
// observed delta, and can never create income not in the source totals.
function reconcile(){
 const f=state(),now=current();if(!f)return;
 const previous=f.snapshot;
 let earned=round(Math.max(0,now.earned-previous.earned));
 let costs=round(Math.max(0,now.expenses-previous.expenses));
 const pending=f.pending.splice(0);
 const allocate=(type,remaining)=>{
  for(const p of pending){if((type==='revenue'&&p.kind!=='revenue')||(type==='expense'&&p.kind==='revenue'))continue;
   const n=round(Math.min(remaining,p.amount));if(n<=0)continue;
   add(p.kind==='capex'?'capex':type,p.category,n,p.siteId,p.label);
   remaining=round(remaining-n);
  }
  return remaining;
 };
 earned=allocate('revenue',earned);costs=allocate('expense',costs);
 if(earned>0)add('revenue','other_operating',earned,0,'Unattributed sales / contract revenue');
 if(costs>0)add('expense','other_operating',costs,0,'Unattributed operating and investment costs');
 const expected=round((now.earned-previous.earned)-(now.expenses-previous.expenses));
 const unknown=round(now.cash-previous.cash-expected);
 if(unknown>0)add('adjustment','other_cash_in',unknown,0,'Unclassified cash increase (excluded from income)');
 if(unknown<0)add('adjustment','other_cash_out',-unknown,0,'Unclassified cash decrease (excluded from expense totals)');
 f.snapshot=now;
 checkDistress();
}
function transactFinancing(cashChange,kind,category,label,loanId){
 reconcile();const f=state(),s=core();if(!s)return;
 s.cash=round(s.cash+cashChange);
 // An increase/decrease from bank principal is *never* revenue or an expense.
 add(kind,category,Math.abs(cashChange),0,label+(loanId?' #'+loanId:''));
 f.snapshot=current();Q()?.persist?.();
}
function eligibility(amount){
 reconcile();const f=state(),s=core();if(!f||!s)return 'Bank unavailable';
 if(f.receivership)return 'Company in receivership — restructure or repay first';
 if(f.loans.filter(l=>l.balance>0).length>=3)return 'Maximum three active loans';
 if(s.cash< -5000)return 'Negative cash prevents a new loan';
 if(f.loans.reduce((n,l)=>n+l.balance,0)+amount>100000)return 'Combined credit limit €100,000';
 return null;
}
function borrow(amount){
 const offer=OFFERS.find(o=>o.amount===Number(amount));if(!offer)return {ok:false,reason:'Invalid loan product'};
 const reason=eligibility(offer.amount);if(reason)return {ok:false,reason};
 const f=state(),id=f.nextLoanId++,start=day();
 f.loans.push({id,original:offer.amount,balance:offer.amount,apr:offer.apr,days:offer.days,startDay:start,paid:0,interestPaid:0,interestDue:0,missed:0,graceUntil:0,restructures:0,nextDueDay:start+1});
 transactFinancing(offer.amount,'financing','loan_drawdown','Bank loan issued',id);
 return {ok:true,id};
}
function payment(l,amount,manual=false){
 const f=state(),s=core();if(!s||amount<=0)return 0;
 const paid=round(Math.min(Math.max(0,s.cash),amount));if(paid<=0)return 0;
 const interest=round(Math.min(l.interestDue,paid)),principal=round(Math.min(l.balance,paid-interest));
 l.interestDue=round(Math.max(0,l.interestDue-interest));l.balance=round(Math.max(0,l.balance-principal));l.paid=round(l.paid+paid);l.interestPaid=round(l.interestPaid+interest);
 s.cash=round(s.cash-paid);s.expenses=round(s.expenses+interest);
 if(interest)add('expense','finance.interest',interest,0,'Interest paid on loan #'+l.id);
 if(principal)add('financing','loan_repayment',principal,0,'Loan principal '+(manual?'prepaid':'amortized')+' #'+l.id);
 f.snapshot=current();
 if(l.balance<=0&&l.interestDue<=0){l.missed=0;l.closedDay=day();}
 return paid;
}
function repay(id,requested){reconcile();const f=state(),l=f.loans.find(x=>x.id===Number(id)&&x.balance+x.interestDue>0);if(!l)return {ok:false,reason:'Loan not active'};
 const s=core();const amount=round(Math.min(Math.max(0,s.cash),Math.max(0,Number(requested)||0),l.balance+l.interestDue));
 if(amount<=0)return {ok:false,reason:'No available cash for repayment'};
 const before=l.balance+l.interestDue;const paid=payment(l,amount,true);
 checkDistress();Q()?.persist?.();return {ok:true,paid,remaining:round(before-paid)};
}
function checkDistress(){const f=state(),s=core();if(!f||!s)return;
 const overdue=f.loans.some(l=>l.balance+l.interestDue>0&&l.missed>=5)||(world()?.equity?.notes||[]).some(n=>!n.closed&&Number(n.defaults||0)>=15);
 if(overdue||s.cash< -25000)f.receivership=true;
 else if(f.loans.every(l=>l.missed===0||l.balance+l.interestDue<=0)&&s.cash>=0)f.receivership=false;
}
function settleDay(at=day()){
 reconcile();const f=state(),s=core();if(!f||!s)return;
 if(f.lastBankDay!==undefined&&at<=f.lastBankDay)return;
 const first=f.lastBankDay===undefined?at-1:f.lastBankDay;
 // Avoid cascading huge charges if a corrupted save jumps the clock decades.
 for(let d=first+1;d<=Math.min(at,first+120);d++){
  for(const l of f.loans){if(l.balance<=0&&l.interestDue<=0)continue;
   const interest=round(l.balance*l.apr/365);l.interestDue=round(l.interestDue+interest);
   if(d<l.nextDueDay||d<=l.graceUntil)continue;
   const installment=round(Math.min(l.balance,l.original/l.days));
   const due=round(installment+l.interestDue);
   const amount=payment(l,due);
   if(round(amount+0.001)<due){l.missed++;l.shortfall=round((l.shortfall||0)+(due-amount));}
   else {l.missed=0;l.shortfall=0;}
   l.nextDueDay=d+1;
  }
 }
 f.lastBankDay=at;checkDistress();Q()?.persist?.();
}
function restructure(id){
 reconcile();const f=state(),l=f.loans.find(x=>x.id===Number(id)&&x.balance>0);
 if(!l)return {ok:false,reason:'No active loan'};
 if(l.restructures>=2)return {ok:false,reason:'Two restructures per loan maximum'};
 if(f.lastRestructureDay&&day()-f.lastRestructureDay<14)return {ok:false,reason:'Fourteen-day restructuring cooldown'};
 const fee=round(l.balance*.03);
 // Capitalize restructuring fee (no cash fabricated or deducted up front).
 l.balance=round(l.balance+fee);l.original=l.balance;l.days=60;l.apr=round(Math.min(.30,l.apr+.025));
 l.restructures++;l.missed=0;l.shortfall=0;l.graceUntil=day()+3;l.nextDueDay=day()+4;
 f.lastRestructureDay=day();f.rescueCount++;f.receivership=false;
 add('financing','restructure_fee',fee,0,'Restructuring fee capitalized on loan #'+l.id);
 Q()?.persist?.();return {ok:true,fee,grace:3};
}
function summary(){reconcile();const f=state(),s=core();if(!f||!s)return null;
 const list=f.journal;const sum=(kind,filter=()=>true)=>round(list.filter(x=>x.kind===kind&&filter(x)).reduce((n,x)=>n+x.amount,0));
 // Totals are cumulative and survive the bounded 350-entry journal.
 const total=(kind)=>round(Object.entries(f.categoryTotals).filter(([key])=>key.startsWith(kind+':')).reduce((n,[,v])=>n+v,0));
 const revenue=total('revenue'),operating=total('expense'),invested=total('capex');
 const debt=round(f.loans.reduce((n,l)=>n+l.balance+l.interestDue,0));
 const financingIn=round(f.categoryTotals['financing:loan_drawdown']||0),financingOut=round(f.categoryTotals['financing:loan_repayment']||0);
 const otherCash=round((f.categoryTotals['adjustment:other_cash_in']||0)-(f.categoryTotals['adjustment:other_cash_out']||0));
 const d=day();const recent=list.filter(e=>e.day>=d-6&&['revenue','expense','capex'].includes(e.kind));
 const recentRevenue=round(recent.filter(e=>e.kind==='revenue').reduce((n,e)=>n+e.amount,0));
 const recentCosts=round(recent.filter(e=>e.kind==='expense').reduce((n,e)=>n+e.amount,0));
 const recentCapex=round(recent.filter(e=>e.kind==='capex').reduce((n,e)=>n+e.amount,0));
 return {cash:s.cash,debt,equityCash:round(s.cash-debt),revenue,operating,invested,financingIn,financingOut,otherCash,netChange:round(s.cash-f.openingBalance),profit:round(revenue-operating),cashFlow:round(revenue-operating-invested),roi:invested>0?(revenue-operating)/invested:null,runway:recentCosts>recentRevenue?s.cash/Math.max(1,(recentCosts-recentRevenue)/7):null,recentRevenue,recentCosts,recentCapex,receivership:!!f.receivership,siteTotals:f.siteTotals,loans:f.loans,fleet:f.fleet,openedDay:f.openedDay};
}
function panel(){const s=summary(),f=state();if(!s)return '<p>Finance unavailable</p>';
 const line=(a,b)=>`<div class="world-bar"><span>${escape(a)}</span><b>${escape(b)}</b></div>`;
 const ratios=s.roi===null?'Not available yet':(s.roi*100).toFixed(1)+'%';
 const locationRows=(world()?.sites||[]).filter(x=>x.constructed&&['warehouse','packing'].includes(x.type)).map(x=>{
  const t=s.siteTotals[x.id]||{revenue:0,expenses:0,capex:0};
  const profit=round(t.revenue-t.expenses);
  return `<div class="finance-site">${line(x.name,profit>=0?money(profit):'−'+money(-profit))}<small>Revenue ${money(t.revenue)} · Operating expenses ${money(t.expenses)} · Capital spent ${money(t.capex)} · Cash ROI ${t.capex>0?(profit/t.capex*100).toFixed(1)+'%':'n/a'}</small></div>`;
 }).join('');
 const other=(world()?.sites||[]).filter(x=>x.constructed&&['factory','supermarket','pharmacy','auto','hardware'].includes(x.type)).map(x=>{const t=s.siteTotals[x.id]||{revenue:0,expenses:0,capex:0};return `<div class="finance-site">${line(x.name,money(t.revenue-t.expenses))}<small>Revenue ${money(t.revenue)} · Costs ${money(t.expenses)}</small></div>`}).join('');
 const loanRows=f.loans.filter(l=>l.balance+l.interestDue>0).map(l=>`<div class="finance-loan">${line('Loan #'+l.id+' · '+(l.apr*100).toFixed(1)+'% APR',money(l.balance+l.interestDue))}<small>Principal ${money(l.balance)} · Accrued interest ${money(l.interestDue)} · ${l.days}-day amortization · Missed ${l.missed} days</small><div class="finance-actions"><button data-bank-repay="${l.id}">Pay ${money(Math.min(2500,l.balance+l.interestDue))}</button><button data-bank-close="${l.id}" ${s.cash<l.balance+l.interestDue?'disabled':''}>Pay off</button><button data-bank-restructure="${l.id}" ${l.restructures>=2?'disabled':''}>Restructure (${l.restructures}/2)</button></div></div>`).join('');
 const activity=f.journal.slice(0,16).map(e=>line('Day '+e.day+' · '+e.label,(e.kind==='revenue'?'+':e.kind==='expense'||e.kind==='capex'?'−':'')+money(e.amount))).join('');
 return `<div class="world-card finance-dashboard"><h3>🏦 Company finance & banking</h3>${s.receivership?'<div class="finance-alert"><strong>RECEIVERSHIP</strong> · Credit frozen due to unresolved loan arrears or severe negative cash. Pay creditors or restructure to restore banking access.</div>':s.cash<10000?'<div class="finance-warn">Low cash reserves. Consider reducing operating costs before taking additional debt.</div>':''}<div class="finance-kpis"><div><span>Cash</span><strong>${money(s.cash)}</strong></div><div><span>Bank debt</span><strong>${money(s.debt)}</strong></div><div><span>Operating profit</span><strong>${money(s.profit)}</strong></div><div><span>Cash flow after investment</span><strong>${money(s.cashFlow)}</strong></div></div><p class="muted">Management accounting begins on game day ${s.openedDay}. Loans and loan principal are financing cash flows, not sales or operating expenses. Capital purchases are separated from operating costs.</p>${line('Opening cash balance',money(f.openingBalance))}${line('Financing inflows / principal outflows',money(s.financingIn)+' / '+money(s.financingOut))}${line('Other cash adjustments',money(s.otherCash))}${line('Net cash change since v6.22',money(s.netChange))}${line('Operating revenue since tracking',money(s.revenue))}${line('Operating costs incl. paid interest',money(s.operating))}${line('Capital invested since tracking',money(s.invested))}${line('Cash-based operating return / capital spent',ratios)}${line('Last 7 days revenue / operating costs',money(s.recentRevenue)+' / '+money(s.recentCosts))}${line('Approx. cash runway (at recent net burn)',s.runway===null?'No net burn':(s.runway<=0?'Exhausted':s.runway.toFixed(1)+' game days'))}</div>
 <div class="world-card"><h3>Bank offers</h3><p>Interest accrues daily at the stated annual percentage rate. Principal amortizes over game days, with automatic repayments limited by available cash. Missed payments may trigger receivership.</p><div class="finance-offers">${OFFERS.map(o=>`<button data-bank-borrow="${o.amount}" ${eligibilityQuiet(o.amount)?'disabled':''}>Borrow ${money(o.amount)}<small>${(o.apr*100).toFixed(1)}% APR · ${o.days} days</small></button>`).join('')}</div>${loanRows||'<p>No outstanding loans.</p>'}</div>
 <div class="world-card"><h3>Profit by location</h3><p class="muted">Operating cash contribution only. Before v6.22 activity is not reconstructed. Unattributed expenses remain in company overhead rather than being arbitrarily assigned.</p>${locationRows||'<p>No active warehouses.</p>'}${other?'<h4>Other operating facilities</h4>'+other:''}${line('Company overhead / unallocated',money((f.categoryTotals['expense:other_operating']||0)))}</div>
 <div class="world-card"><h3>Fleet economics</h3>${line('Customer freight revenue explicitly assigned',money(s.fleet.revenue))}${line('Fleet fuel, maintenance, wages',money(s.fleet.expenses))}${line('Fleet operating contribution',money(s.fleet.revenue-s.fleet.expenses))}${line('Completed deliveries / breakdowns',(world()?.fleet?.deliveredTrips||0)+' / '+(world()?.fleet?.breakdowns||0))}${line('Fleet operating cost per completed delivery',(world()?.fleet?.deliveredTrips||0)>0?money(s.fleet.expenses/world().fleet.deliveredTrips):'No completed trips')}<p class="muted">Customer delivery contracts allocate 18% of actual received payout to transport and 82% to warehouse handling, without creating extra revenue. Internal transfers generate no sales. Freight operating contribution excludes vehicle purchases and depreciation.</p></div>
 <div class="world-card"><h3>Recent cash activity</h3>${activity||'<p>No transactions recorded yet.</p>'}<button id="bankExport" type="button">Export finance CSV</button></div>`;
}
function eligibilityQuiet(amount){const f=state(),s=core();return !f||!s||f.receivership||f.loans.filter(l=>l.balance>0).length>=3||s.cash< -5000||f.loans.reduce((n,l)=>n+l.balance,0)+amount>100000;}
function exportCSV(){reconcile();const f=state();const header=['id','game_day','type','category','amount_eur','site_id','description'];const rows=f.journal.slice().reverse().map(e=>[e.id,e.day,e.kind,e.category,e.amount,e.siteId,e.label]);return [header,...rows].map(row=>row.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\r\n');}
function bind(panel,refresh){
 const confirmAction=fn=>{const r=fn();if(!r?.ok)alert(r?.reason||'Banking transaction failed.');refresh();};
 panel.querySelectorAll('[data-bank-borrow]').forEach(el=>el.onclick=()=>confirmAction(()=>borrow(+el.dataset.bankBorrow)));
 panel.querySelectorAll('[data-bank-repay]').forEach(el=>el.onclick=()=>confirmAction(()=>repay(+el.dataset.bankRepay,2500)));
 panel.querySelectorAll('[data-bank-close]').forEach(el=>el.onclick=()=>{const id=+el.dataset.bankClose,l=state().loans.find(x=>x.id===id);if(l&&confirm('Pay off loan #'+id+' using available cash?'))confirmAction(()=>repay(id,l.balance+l.interestDue));});
 panel.querySelectorAll('[data-bank-restructure]').forEach(el=>el.onclick=()=>{if(confirm('Restructure this loan? A 3% fee is added to principal, APR increases 2.5 percentage points, and there is a 3-day grace period.'))confirmAction(()=>restructure(+el.dataset.bankRestructure));});
 const dl=panel.querySelector('#bankExport');if(dl)dl.onclick=()=>{const blob=new Blob([exportCSV()],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Dockline_Finance_Day_'+day()+'.csv';document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);};
}
function nonOperatingCash(amount,category='insurance.recovery',label='Non-operating cash receipt'){
 amount=round(Number(amount));if(!Number.isFinite(amount)||amount<=0)return {ok:false};
 reconcile();const f=state(),s=core();if(!f||!s)return {ok:false};
 s.cash=round(s.cash+amount);add('adjustment',category,amount,0,label);f.snapshot=current();Q()?.persist?.();return {ok:true};
}
function equityCash(amount,category,label){
 amount=round(Number(amount));if(!Number.isFinite(amount)||!amount)return {ok:false,reason:'Invalid equity cash flow'};
 reconcile();const f=state(),s=core();if(!f||!s||s.cash+amount<0)return {ok:false,reason:'Insufficient company cash'};
 s.cash=round(s.cash+amount);add('financing',category,Math.abs(amount),0,label);
 f.snapshot=current();Q()?.persist?.();return {ok:true,amount};
}
window.DocklineFinance={state,reconcile,equityCash,tagExpense,tagRevenue,tagCapex,nonOperatingCash,settleDay,borrow,repay,restructure,summary,panel,bind,exportCSV,canInvest:()=>!state()?.receivership,test:{offers:OFFERS,add,payment,current}};
})();

