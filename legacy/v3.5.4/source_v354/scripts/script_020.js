
/* Dockline v6.34 Financial Management: tax cycles, management statements, optional discretionary budgets. */
(()=>{'use strict';
const Q=()=>window.DocklineQA,W=()=>window.DocklineWorld,F=()=>window.DocklineFinance,H=()=>window.DocklineHQ;
const round=n=>Math.round((Number(n)||0)*100)/100;
const money=n=>new Intl.NumberFormat('en-IE',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(n||0);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const day=()=>Math.floor((W()?.read()?.hours||0)/24)+1;
const departments={operations:'Warehouse operations',fleet:'Fleet & freight',manufacturing:'Manufacturing',retail:'Retail',people:'Workforce',research:'Research & automation',other:'Corporate & finance'};
function state(w=W()?.read()){
 if(!w)return null;
 if(!w.financials||w.financials.version!==1){const current=F()?.summary();w.financials={version:1,activated:day(),assessedBase:round(current?.profit||0),assessedAt:day(),nextAssessment:day()+30,taxRate:.18,taxDue:0,taxPaid:0,taxAssessed:0,assessments:[],budgetCaps:{},cashReserve:10000,notes:['Tax settlements start after this version was installed; previous income is not taxed retroactively.']};}
 const s=w.financials;s.assessments=Array.isArray(s.assessments)?s.assessments:[];s.budgetCaps=s.budgetCaps||{};return s;
}
function preTaxProfit(){const f=F()?.summary();return round((f?.profit||0)+(state()?.taxPaid||0));}
function assess(override=false){const s=state();if(!s)return {ok:false,reason:'Financial state unavailable'};const d=day();if(!override&&d<s.nextAssessment)return {ok:false,reason:'Not yet due'};
 const taxable=Math.max(0,round(preTaxProfit()-s.assessedBase)),newDue=round(taxable*s.taxRate);
 s.assessedBase=round(Math.max(s.assessedBase,preTaxProfit()));s.taxDue=round(s.taxDue+newDue);s.taxAssessed=round(s.taxAssessed+newDue);s.assessedAt=d;s.nextAssessment=d+30;
 s.assessments.unshift({day:d,taxable,assessed:newDue});s.assessments=s.assessments.slice(0,80);Q()?.persist?.();return {ok:true,taxable,assessed:newDue};
}
function payTax(amount){const s=state(),c=Q()?.state();amount=round(Number(amount));if(!s||!c||!Number.isFinite(amount)||amount<=0)return {ok:false,reason:'Enter a positive payment'};
 if(s.taxDue<=0)return {ok:false,reason:'No tax payable'};
 if(c.cash<=0)return {ok:false,reason:'Insufficient cash'};
 const pay=round(Math.min(amount,s.taxDue,Math.max(0,c.cash)));c.cash=round(c.cash-pay);c.expenses=round(c.expenses+pay);F()?.tagExpense?.(pay,0,'finance.tax','Corporate income tax settlement');F()?.reconcile?.();s.taxDue=round(s.taxDue-pay);s.taxPaid=round(s.taxPaid+pay);Q()?.persist?.();return {ok:true,amount:pay,due:s.taxDue};
}
function tick(hours){const s=state();if(!s)return;const d=Math.floor(hours/24)+1;if(hours%24===0&&d>=s.nextAssessment)assess();}
function setReserve(value){value=Number(value);if(!Number.isFinite(value)||value<0||value>10000000)return {ok:false,reason:'Invalid cash reserve'};state().cashReserve=Math.round(value);Q()?.persist?.();return {ok:true};}
function cap(dept,on){if(!departments[dept])return {ok:false,reason:'Unknown department'};state().budgetCaps[dept]=!!on;Q()?.persist?.();return {ok:true};}
function actualSpend(dept,days=30){const h=H()?.state(),f=F()?.state();if(!h||!f)return 0;const start=day()-days+1;
 return round(f.journal.filter(t=>t.day>=start&&['expense','capex'].includes(t.kind)&&H().categoryGroup(t.category)===dept).reduce((n,t)=>n+t.amount,0));
}
function approveInvestment(dept,amount){const s=state(),h=H()?.state();if(!s?.budgetCaps[dept])return true;
 const target=Number(h?.budgets?.[dept]||0);return target>0&&round(actualSpend(dept)+Number(amount||0))<=target;
}
function assetEstimate(){const w=W()?.read();let units=0;
 for(const site of w?.sites||[]){if(!site.constructed)continue;const floor=Q()?.siteState?.(site.id);
  if(floor?.boxes){units+=floor.boxes.filter(x=>!x.isPickPackage&&!['shipped','delivered','sold','discarded'].includes(x.status)).reduce((n,x)=>n+Math.max(0,Number(x.qty)||0),0);}
  else units+=Object.values(site.stock||{}).reduce((n,v)=>n+Math.max(0,Number(v)||0),0);
  if(site.type==='supermarket'){const inventory=site.market?.stock||site.supermarket?.stock;if(inventory&&typeof inventory==='object')units+=Object.values(inventory).reduce((n,v)=>n+(Number(v)||0),0);}
 }
 return {units,proxy:round(units*22)}; // Standard costing proxy, not measured inventory book value.
}
function statements(){const sum=F()?.summary(),f=F()?.state(),s=state(),w=W()?.read();if(!sum||!f||!s)return null;
 const inv=assetEstimate(),t=s.taxDue,notes=(w?.equity?.notes||[]).filter(n=>!n.closed);const noteDebt=round(notes.reduce((n,x)=>n+(Number(x.balance)||0)+(Number(x.interestDue)||0),0)),debt=round(sum.debt+noteDebt);
 // Cost-based management proxy: purchased capital assets have no depreciation recorded.
 const assets=round(sum.cash+sum.invested+inv.proxy),liabilities=round(debt+t),equity=round(assets-liabilities);
 const eq=W()?.read()?.equity;const raised=round(eq?.equityRaised||0),distributed=round(eq?.dividendsPaid||0),repurchased=round(eq?.buybacksPaid||0);const ledger=f.categoryTotals||{},noteIssues=round(ledger['financing:long_term_note']||0),noteRepaid=round(ledger['financing:note_repayment']||0);const changes=round(sum.cash-f.openingBalance);
 const operating=round(sum.revenue-sum.operating),investment=-sum.invested,financing=round(sum.financingIn-sum.financingOut+raised-distributed-repurchased+noteIssues-noteRepaid);
 const extra=round(changes-operating-investment-financing);
 return {day:day(),cash:sum.cash,opening:f.openingBalance,revenue:sum.revenue,operating:sum.operating,operatingProfit:operating,capital:sum.invested,debt,taxDue:t,taxPaid:s.taxPaid,inventoryUnits:inv.units,inventoryProxy:inv.proxy,assets,liabilities,equity,equityRaised:raised,dividendsPaid:distributed,buybacksPaid:repurchased,noteDebt,noteIssues,noteRepaid,investment,financing,otherCash:extra,cashChange:changes,netAfterTax:operating,receivership:sum.receivership,forecast:H()?.forecast?.(7)};
}
const table=entries=>`<table class="statement-table"><tbody>${entries.map(([a,b])=>`<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</tbody></table>`;
function panel(){const p=statements(),s=state();if(!p)return '<p>Financial statements unavailable.</p>';const h=H()?.state(),loans=F()?.state()?.loans||[];
 const deptRows=Object.entries(departments).map(([key,title])=>{const spending=actualSpend(key),budget=h?.budgets[key]||0,hard=!!s.budgetCaps[key];return `<div class="management-row"><strong>${esc(title)}</strong><p>Recorded 30-day expense + capital: ${money(spending)} · Budget: ${money(budget)}</p><div class="management-controls"><button type="button" data-fin-cap="${key}">${hard?'🔒 Discretionary cap ON':'Advisory only'}</button></div></div>`;}).join('');
 return `<div class="world-card"><h3>📊 Financial Management & Statements · v6.34</h3><p>Management accounting for the entire Dockline group. Loans and capital costs are classified separately. Taxes apply prospectively in 30-day game periods.</p><div class="statement-grid"><div><b>${money(p.cash)}</b><span>Cash</span></div><div><b>${money(p.operatingProfit)}</b><span>Cash operating contribution</span></div><div><b>${money(p.debt)}</b><span>Debt outstanding</span></div><div><b>${money(p.taxDue)}</b><span>Corporate tax payable</span></div></div>${p.receivership?'<div class="management-alert">Receivership in progress. Existing credit restrictions still apply.</div>':''}</div>
 <div class="world-card"><h3>Income and expenditure statement</h3>${table([['Recorded sales / operating receipts',money(p.revenue)],['Operating costs including paid interest and taxes','−'+money(p.operating)],['Operating cash contribution',money(p.operatingProfit)],['Capital purchases (outside operating profit)',money(p.capital)],['Tax payable (assessed, not yet paid)',money(p.taxDue)]])}<p class="statement-note">Cash-based, not accrual GAAP. Outstanding tax is recorded as a management liability; no historical transaction reconstruction or depreciation is invented.</p></div>
 <div class="world-card"><h3>Cash-flow reconciliation</h3>${table([['Opening cash at finance activation',money(p.opening)],['Net operating cash flow',money(p.operatingProfit)],['Investment cash outflows',money(p.investment)],['Net financing cash flow (incl. shares and dividends)',money(p.financing)],['Other cash / recovery / reconciliations',money(p.otherCash)],['Net cash movement',money(p.cashChange)],['Closing company cash',money(p.cash)]])}<p class="statement-note">Other cash includes adjustments, insurance recoveries and any historic unclassified changes. It is not automatically revenue.</p></div>
 <div class="world-card"><h3>Balance sheet · management estimate</h3>${table([['Cash and cash equivalents',money(p.cash)],['Recorded gross capital expenditures (cost proxy)',money(p.capital)],['Inventory (${p.inventoryUnits} units × €22 standard proxy)',money(p.inventoryProxy)],['Indicative assets',money(p.assets)],['Share capital issued (cumulative cash proceeds)',money(p.equityRaised)],['Dividends distributed (cumulative cash)',money(p.dividendsPaid)],['Share buybacks (cumulative cash)',money(p.buybacksPaid)],['Long-term note principal issued / repaid',money(p.noteIssues)+' / '+money(p.noteRepaid)],['Outstanding bank loans + corporate notes + interest',money(p.debt)],['Unpaid corporate tax',money(p.taxDue)],['Indicative liabilities',money(p.liabilities)],['Residual equity / legacy opening capital',money(p.equity)]])}<p class="statement-note">Not a statutory balance sheet: construction/assets are represented by historical capital cash spending with no depreciation, and inventory uses a simplified standard cost rather than audited stock valuation. Negative cash is retained rather than hidden.</p></div>
 <div class="world-card"><h3>Corporate income tax</h3>${table([['In-game tax rate',(s.taxRate*100)+'%'],['Assessment cycle','Every 30 game days'],['Next assessment','Day '+s.nextAssessment],['Tax paid to date',money(s.taxPaid)],['Tax outstanding',money(s.taxDue)]])}<p class="statement-note">18% fictional in-game tax on positive incremental operating profit before tax since activation. Losses roll into later periods. Loan proceeds and principal repayments are excluded. This is not a real-world jurisdictional tax calculation.</p><div class="management-controls"><button id="taxPayPartial" ${s.taxDue<=0||p.cash<=0?'disabled':''}>Pay up to €2,500</button><button id="taxPayAll" ${s.taxDue<=0||p.cash<=0?'disabled':''}>Pay all affordable tax</button></div></div>
 <div class="world-card"><h3>Department operating budgets</h3><p class="statement-note">Budgets remain advisory for existing payroll, energy and repairs. Optional hard limits apply only to new HQ discretionary investments, never to automatic worker wages or emergency repairs.</p>${deptRows}</div>
 <div class="world-card"><h3>Investment analysis & treasury</h3>${table([['Capital invested to date',money(p.capital)],['Recorded contribution / capital ROI',p.capital?(100*p.operatingProfit/p.capital).toFixed(1)+'%':'Not available'],['Company loan facilities',String(loans.filter(l=>l.balance>0).length)],['7-day baseline forecast',money(p.forecast?.projectedCash)],['Liquidity reserve target',money(s.cashReserve)],['Headroom above reserve',money(p.cash-s.cashReserve)]])}<div class="management-controls"><input id="finReserve" type="number" min="0" step="1000" value="${s.cashReserve}" aria-label="Target cash reserve EUR"/><button id="finReserveSave">Set reserve</button><button id="finExport">Export statements CSV</button></div><p class="statement-note">Forecasts are historical extrapolations and do not guarantee future cash. Reserve targets are alerts, not fabricated blocked transactions.</p></div>`;
}
function csv(){const x=statements();if(!x)return '';const lines=[['metric','EUR or units'],...Object.entries(x).filter(([,v])=>typeof v==='number')];return lines.map(row=>row.map(t=>'"'+String(t).replaceAll('"','""')+'"').join(',')).join('\r\n');}
function bind(root,refresh){const action=r=>{if(!r?.ok)alert(r?.reason||'Unable to complete action');refresh();};
 root.querySelector('#taxPayPartial')?.addEventListener('click',()=>action(payTax(2500)));
 root.querySelector('#taxPayAll')?.addEventListener('click',()=>action(payTax(state().taxDue)));
 root.querySelector('#finReserveSave')?.addEventListener('click',()=>action(setReserve(root.querySelector('#finReserve').value)));
 root.querySelectorAll('[data-fin-cap]').forEach(b=>b.onclick=()=>action(cap(b.dataset.finCap,!state().budgetCaps[b.dataset.finCap])));
 root.querySelector('#finExport')?.addEventListener('click',()=>{const blob=new Blob([csv()],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='dockline-financial-statements-v6.34.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
}
window.DocklineFinancials={state,statements,assetEstimate,preTaxProfit,assess,payTax,tick,cap,approveInvestment,actualSpend,setReserve,panel,bind,csv};
// Establish a prospective tax baseline when the upgraded game opens, not on first panel visit.
state();
})();

