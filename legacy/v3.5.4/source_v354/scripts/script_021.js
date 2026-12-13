
/* Dockline v6.35 — persisted, cash-grounded enterprise capital markets.
   Company-wide finance is consolidated. No virtual inventory or fabricated sales. */
(()=>{'use strict';
const Q=()=>window.DocklineQA,W=()=>window.DocklineWorld,F=()=>window.DocklineFinance,C=()=>window.DocklineCompetition;
const cash=()=>Q()?.state(),world=()=>W()?.read(),round=n=>Math.round((Number(n)||0)*100)/100;
const euro=n=>new Intl.NumberFormat('en-IE',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(Number(n)||0);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const day=()=>Math.floor((world()?.hours||0)/24)+1;
const SECTORS={logistics:'Logistics',manufacturing:'Manufacturing',retail:'Retail'};
const INVESTORS={growth:'Growth Partners',infra:'Industrial Infrastructure Fund',employees:'Employee Ownership Trust'};
const BONDS=[{principal:75000,rate:.08,term:360},{principal:150000,rate:.10,term:540}];
function state(w=world()){
 if(!w)return null;
 if(!w.equity||w.equity.version!==1)w.equity={version:1,founderShares:10000,authorized:100000,holders:{founder:10000},sharesIssued:10000,equityRaised:0,dividendsPaid:0,buybacksPaid:0,subsidiaries:[],rounds:[],dividends:[],buybacks:[],notes:[],nextNote:1,nextSubsidiary:1,lastDay:day(),history:[],snapshots:[],reputationReserve:0};
 const s=w.equity;s.holders=s.holders||{founder:10000};s.holders.founder=Math.max(0,Math.floor(Number(s.holders.founder)||0));
 for(const k of ['subsidiaries','rounds','dividends','buybacks','notes','history','snapshots'])s[k]=Array.isArray(s[k])?s[k]:[];
 for(const k of ['equityRaised','dividendsPaid','buybacksPaid'])s[k]=Math.max(0,Number(s[k])||0);
 s.sharesIssued=Object.values(s.holders).reduce((n,v)=>n+Math.max(0,Number(v)||0),0);
 if(!Number.isInteger(s.nextNote)||s.nextNote<1)s.nextNote=1;
 if(!Number.isInteger(s.nextSubsidiary)||s.nextSubsidiary<1)s.nextSubsidiary=1;
 return s;
}
function note(event){const s=state();s.history.unshift({day:day(),text:String(event).slice(0,160)});s.history.length=Math.min(70,s.history.length);Q()?.persist?.();}
function financeCash(amount,category,label){return F()?.equityCash?.(round(amount),category,label)||{ok:false,reason:'Finance integration unavailable'};}
function purchase(cost,label){const s=cash();if(!s||s.cash<cost)return {ok:false,reason:'Not enough company cash'};
 if(F()?.canInvest?.()===false)return {ok:false,reason:'New investments blocked during receivership'};
 F()?.reconcile?.();s.cash=round(s.cash-cost);s.expenses=round(s.expenses+cost);F()?.tagCapex?.(cost,0,'equity.acquisition',label);F()?.reconcile?.();return {ok:true};}
function value(){const s=state(),c=cash(),f=F()?.summary(),w=world();if(!s||!c||!f||!w)return null;
 const operatingSites=w.sites?.filter(x=>x.constructed)||[];
 const assets=Number(f.invested||0)*.65+operatingSites.length*12500;
 const revenue=Math.max(0,Number(f.recentRevenue)||0),costs=Math.max(0,Number(f.recentCosts)||0);
 // A conservative game-market approximation. No accounting claim of fair value.
 const normalized=clamp((revenue-costs)*16,-130000,420000);
 const reputation=clamp(Number(c.rep??50),0,100);
 const marketShare=clamp(C()?.marketShare?.(w)??.25,.05,.95);
 const subsidiaries=s.subsidiaries.reduce((n,x)=>n+(x.commercialSites||0)*2800,0); // intangible network proxy; capex counted once above
 const loanDebt=f.debt+s.notes.reduce((n,x)=>n+(x.closed?0:x.balance+x.interestDue),0);
 const base=125000+Math.max(0,c.cash)+assets+normalized+reputation*430+marketShare*43000+subsidiaries-loanDebt;
 const enterprise=round(Math.max(20000,base));
 return {enterprise,perShare:round(enterprise/s.sharesIssued),shares:s.sharesIssued,founderPct:round(s.holders.founder/s.sharesIssued*100),debt:round(loanDebt),operatingSites:operatingSites.length,recentContribution:round(revenue-costs),marketShare:round(marketShare*100)};
}
function issueShares(count,investor='growth'){
 const s=state(),f=F()?.state(),countInt=Number(count);if(!INVESTORS[investor]||![1000,2500,5000].includes(countInt))return {ok:false,reason:'Choose a valid investor and round size'};
 if(!s||!f||F()?.canInvest?.()===false)return {ok:false,reason:'Equity financing unavailable during receivership'};
 if(s.sharesIssued+countInt>s.authorized)return {ok:false,reason:'Authorized share limit reached'};
 const v=value(),price=v.perShare,proceeds=round(price*countInt);
 if(!Number.isFinite(proceeds)||proceeds<=0)return {ok:false,reason:'Share valuation unavailable'};
 const receipt=financeCash(proceeds,'share_issuance','New shares subscribed by '+INVESTORS[investor]);if(!receipt.ok)return receipt;
 s.holders[investor]=(s.holders[investor]||0)+countInt;s.sharesIssued+=countInt;s.equityRaised=round(s.equityRaised+proceeds);
 s.rounds.unshift({day:day(),investor,shares:countInt,price,proceeds});note(`${INVESTORS[investor]} subscribed ${countInt.toLocaleString()} new shares for ${euro(proceeds)}`);
 return {ok:true,shares:countInt,proceeds,price,founderPct:round(s.holders.founder/s.sharesIssued*100)};
}
function dividend(rate){const s=state(),c=cash();rate=Number(rate);if(![.02,.05,.10].includes(rate))return {ok:false,reason:'Choose an authorized distribution rate'};
 if(!s||!c||F()?.canInvest?.()===false)return {ok:false,reason:'Dividends suspended during receivership'};
 const last=s.dividends[0]?.day||-999;if(day()-last<30)return {ok:false,reason:'Dividends may be declared once every 30 game days'};
 const f=F()?.summary();const cashReserve=Math.max(10000,Number(window.DocklineFinancials?.state?.()?.cashReserve||10000)+Number(f?.debt||0)*.05);
 const distributable=round(Math.max(0,c.cash-cashReserve));const amount=round(distributable*rate);
 if(amount<100)return {ok:false,reason:'Not enough distributable cash above the reserve'};
 const result=financeCash(-amount,'shareholder_dividend','Distribution to shareholders');if(!result.ok)return result;
 const distributions={};for(const [holder,shares] of Object.entries(s.holders))distributions[holder]=round(amount*shares/s.sharesIssued);
 s.dividendsPaid=round(s.dividendsPaid+amount);s.dividends.unshift({day:day(),amount,rate,allocations:distributions});note(`Shareholder dividend ${euro(amount)} paid pro rata; founder payout ${euro(distributions.founder||0)}`);
 return {ok:true,amount,allocations:distributions};
}
function buyback(investor,quantity){const s=state(),q=Number(quantity),owned=Number(s?.holders?.[investor]||0);
 if(!INVESTORS[investor]||![250,500,1000].includes(q)||q>owned)return {ok:false,reason:'Select investor shares actually outstanding'};
 if(F()?.canInvest?.()===false)return {ok:false,reason:'Buybacks suspended in receivership'};
 const price=round(value().perShare*1.05),amount=round(price*q);const c=cash(),reserve=Number(window.DocklineFinancials?.state?.()?.cashReserve||10000);
 if(c.cash-amount<reserve)return {ok:false,reason:'Buyback would breach the corporate cash reserve'};
 const payout=financeCash(-amount,'share_buyback','Repurchase and cancel '+q+' investor shares');if(!payout.ok)return payout;
 s.holders[investor]-=q;s.sharesIssued-=q;s.buybacksPaid=round(s.buybacksPaid+amount);s.buybacks.unshift({day:day(),investor,quantity:q,price,amount});note(`Cancelled ${q} investor shares for ${euro(amount)}`);
 return {ok:true,amount};
}
function subsidiary(name,sector){name=String(name||'').trim().slice(0,40);if(!SECTORS[sector]||name.length<3)return {ok:false,reason:'Enter a subsidiary name (3–40 characters) and sector'};
 const s=state();if(s.subsidiaries.length>=12)return {ok:false,reason:'Maximum 12 controlled companies'};
 if(s.subsidiaries.some(x=>x.name.toLowerCase()===name.toLowerCase()))return {ok:false,reason:'Subsidiary name already exists'};
 const startupCost=20000,charged=purchase(startupCost,'Incorporated subsidiary: '+name);if(!charged.ok)return charged;
 const entity={id:s.nextSubsidiary++,name,sector,kind:'incorporated',day:day(),startupCost,sites:[],active:true};s.subsidiaries.push(entity);note(`Established wholly owned ${name} (${SECTORS[sector]}) for ${euro(startupCost)}`);
 return {ok:true,id:entity.id};
}
function assignSite(subId,siteId){const s=state(),sub=s.subsidiaries.find(x=>x.id===Number(subId)),site=world()?.sites?.find(x=>x.constructed&&x.id===Number(siteId));if(!sub||!site)return {ok:false,reason:'Select a real subsidiary and owned operating facility'};
 if(sub.kind==='acquired')return {ok:false,reason:'Acquired rival companies do not own physical player warehouses until separately developed'};
 for(const x of s.subsidiaries)x.sites=x.sites.filter(id=>id!==site.id);
 sub.sites.push(site.id);note(`${site.name} assigned to ${sub.name} for consolidated reporting`);return {ok:true};
}
function mergeSubsidiaries(destinationId,sourceId){
 const s=state(),target=s.subsidiaries.find(x=>x.id===Number(destinationId)),source=s.subsidiaries.find(x=>x.id===Number(sourceId));
 if(!target||!source||target.id===source.id)return {ok:false,reason:'Choose two different controlled subsidiaries'};
 if(target.kind==='acquired')return {ok:false,reason:'Choose an incorporated company as the surviving entity'};
 const fee=5500,charged=purchase(fee,`Integration of ${source.name} into ${target.name}`);if(!charged.ok)return charged;
 target.sites=[...new Set([...target.sites,...source.sites])];
 target.acquisitionCost=round((target.acquisitionCost||0)+(source.acquisitionCost||0));
 target.startupCost=round((target.startupCost||0)+(source.startupCost||0));
 target.commercialSites=(target.commercialSites||0)+(source.commercialSites||0);
 target.mergers=target.mergers||[];target.mergers.push({name:source.name,id:source.id,day:day(),fee});
 s.subsidiaries.splice(s.subsidiaries.indexOf(source),1);
 note(`Merged ${source.name} into ${target.name}; legal integration ${euro(fee)}, no new inventory or sales`);
 return {ok:true,destinationId:target.id};
}
function rivalPrice(r){return round(Math.max(50000,62000+Math.max(0,r.capacity)*420+(r.facilities?.length||0)*18000+Math.max(0,r.wins||0)*1200+(r.quality||50)*130));}
function acquireRival(id){const s=state(),c=C()?.state?.(),r=c?.rivals?.find(x=>x.id===Number(id));if(!r||r.acquired)return {ok:false,reason:'Rival already acquired or unavailable'};
 if(s.subsidiaries.length>=12)return {ok:false,reason:'Subsidiary ownership limit reached'};
 const amount=rivalPrice(r);const result=purchase(amount,'Acquisition of '+r.name);if(!result.ok)return result;
 r.acquired=true;r.acquiredDay=day();const sub={id:s.nextSubsidiary++,name:r.name,sector:r.specialty.includes('Retail')?'retail':'logistics',kind:'acquired',rivalId:r.id,day:day(),acquisitionCost:amount,sites:[],commercialSites:(r.facilities||[]).length,active:true};
 s.subsidiaries.push(sub);c.history.unshift({day:day(),kind:'buyout',description:`${r.name} acquired and exited competing bids.`});c.history=c.history.slice(0,40);
 note(`Acquired ${r.name} for ${euro(amount)}. Its rival bidding and expansion are discontinued.`);
 return {ok:true,price:amount,subsidiaryId:sub.id};
}
function bond(principal){const plan=BONDS.find(x=>x.principal===Number(principal)),s=state();if(!plan||!s)return {ok:false,reason:'Invalid long-term financing plan'};
 if(s.notes.filter(x=>!x.closed).length>=2||F()?.canInvest?.()===false)return {ok:false,reason:'Maximum two notes, or credit restricted'};
 const receipt=financeCash(plan.principal,'long_term_note','Long-term corporate note issued');if(!receipt.ok)return receipt;
 const id=s.nextNote++;s.notes.push({id,principal:plan.principal,balance:plan.principal,rate:plan.rate,term:plan.term,opened:day(),maturity:day()+plan.term,interestDue:0,interestPaid:0,lastAccrued:day(),lastCoupon:day(),closed:false,defaults:0});
 note(`Issued ${euro(plan.principal)} corporate note at ${(plan.rate*100).toFixed(0)}% APR, ${plan.term} game days`);return {ok:true,id};
}
function serviceNote(id,requested){const s=state(),n=s.notes.find(x=>x.id===Number(id)&&!x.closed);if(!n)return {ok:false,reason:'Active note not found'};
 const c=cash(),amount=round(Math.min(Number(requested),Math.max(0,c.cash),n.balance+n.interestDue));if(!Number.isFinite(amount)||amount<=0)return {ok:false,reason:'Insufficient cash to service note'};
 F()?.reconcile?.();const interest=round(Math.min(amount,n.interestDue)),principal=round(Math.min(n.balance,amount-interest));
 if(interest){c.cash=round(c.cash-interest);c.expenses=round(c.expenses+interest);F()?.tagExpense?.(interest,0,'finance.note_interest','Coupon on corporate note #'+n.id);F()?.reconcile?.();n.interestDue=round(n.interestDue-interest);n.interestPaid=round(n.interestPaid+interest);}
 if(principal){const repaid=financeCash(-principal,'note_repayment','Principal repaid note #'+n.id);if(!repaid.ok)return repaid;n.balance=round(n.balance-principal);}
 if(n.balance<=0&&n.interestDue<=0)n.closed=true;
 note(`Serviced note #${id}: interest ${euro(interest)}, principal ${euro(principal)}`);return {ok:true,paid:round(interest+principal),interest,principal};
}
function tick(hours){if(!Number.isFinite(hours))return;const s=state();if(!s)return;const today=Math.floor(hours/24)+1;
 if(today<=s.lastDay)return;
 // Maximum catch-up to prevent corrupted saves from causing unbounded loops.
 for(const n of s.notes){if(n.closed)continue;const until=Math.min(today,n.lastAccrued+3600);const span=Math.max(0,until-n.lastAccrued);n.interestDue=round(n.interestDue+span*n.balance*n.rate/365);n.lastAccrued=until;
 if(today>n.maturity&&n.balance>0)n.defaults=clamp(today-n.maturity,0,999);
 }
 s.lastDay=today;
 if(today%7===0){const v=value();if(v){s.snapshots.push({day:today,valuation:v.enterprise,price:v.perShare});s.snapshots=s.snapshots.slice(-52);}}
}
function ownership(){const s=state();return Object.entries(s.holders).map(([k,v])=>({id:k,name:k==='founder'?'Founder':INVESTORS[k]||k,shares:v,pct:round(v/s.sharesIssued*100)})).filter(x=>x.shares>0);}
function panel(){const s=state(),v=value();if(!s||!v)return '<div class="world-card">Stock market data unavailable.</div>';
 const reps=s.subsidiaries.map(x=>{const totals=x.sites.reduce((a,id)=>{const t=F()?.summary()?.siteTotals?.[id]||{};a.revenue+=Number(t.revenue)||0;a.costs+=Number(t.expenses)||0;return a;},{revenue:0,costs:0});return `<div class="equity-row"><b>${esc(x.name)}</b> · ${esc(SECTORS[x.sector]||x.sector)}<small>${x.kind==='acquired'?'Acquired rival · '+x.commercialSites+' commercial locations (management level)':'Established group subsidiary · '+x.sites.length+' assigned real sites'} · Since day ${x.day}</small><small>Recorded assigned-site revenue ${euro(totals.revenue)} · cost ${euro(totals.costs)} (no duplicate group revenue)</small></div>`;}).join('');
 const rivals=C()?.state?.()?.rivals?.filter(x=>!x.acquired)||[];
 const investorOpts=Object.entries(INVESTORS).map(([id,name])=>`<option value="${id}">${esc(name)}</option>`).join('');
 const siteOpts=(world()?.sites||[]).filter(x=>x.constructed).map(x=>`<option value="${x.id}">${esc(x.name)} #${x.id}</option>`).join('');
 const subOpts=s.subsidiaries.filter(x=>x.kind==='incorporated').map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join('');
 const mergeOpts=s.subsidiaries.map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join('');
 const ownershipRows=ownership().map(x=>`<div class="equity-row"><div class="world-bar"><span>${esc(x.name)}</span><b>${x.pct.toFixed(1)}%</b></div><div class="equity-progress"><div style="width:${x.pct}%"></div></div><small>${x.shares.toLocaleString()} shares outstanding</small></div>`).join('');
 const notes=s.notes.filter(n=>!n.closed).map(n=>`<div class="equity-row"><b>Corporate note #${n.id}</b><small>${euro(n.balance)} principal · ${(n.rate*100).toFixed(0)}% APR · Maturity day ${n.maturity} ${n.defaults?'· OVERDUE '+n.defaults+' days':''}</small><small>Accrued coupon ${euro(n.interestDue)} · Interest paid ${euro(n.interestPaid)}</small><div class="equity-controls"><button data-eq-service="${n.id}" data-amount="2500">Pay up to €2,500</button><button data-eq-service="${n.id}" data-amount="all">Repay available balance</button></div></div>`).join('');
 const trend=s.snapshots.slice(-12),range=Math.max(1,...trend.map(x=>x.price)),spark=trend.length>1?`<svg role="img" aria-label="Weekly estimated share prices" viewBox="0 0 300 60" style="display:block;max-width:100%;width:100%;height:70px;margin:8px 0"><polyline fill="none" stroke="#b9e984" stroke-width="2" points="${trend.map((x,i)=>`${(i/(trend.length-1)*294+3).toFixed(1)},${(55-x.price/range*50).toFixed(1)}`).join(' ')}"/></svg>`:'';
 return `<div class="world-card"><h3>📈 Enterprise Expansion & Stock Market · v6.35</h3><p>A fictional private capital market. Valuation reacts to company cash, debt, location investment, recent operating performance, service reputation, and competitive position—not real-world share prices.</p><div class="equity-kpis"><div><b>${euro(v.enterprise)}</b><span>Estimated group value</span></div><div><b>${euro(v.perShare)}</b><span>Indicative share price</span></div><div><b>${v.founderPct.toFixed(1)}%</b><span>Founder ownership</span></div><div><b>${euro(v.debt)}</b><span>Bank + corporate note debt</span></div></div>${spark}<small>Estimated valuation only · ${s.sharesIssued.toLocaleString()} outstanding shares, ${s.authorized.toLocaleString()} authorized</small></div>
 <div class="world-card"><h3>Shareholders & investor financing</h3>${ownershipRows}<div class="equity-controls"><select class="equity-select" id="equityInvestor" aria-label="New investor">${investorOpts}</select><select class="equity-select" id="equityShares" aria-label="New shares"><option value="1000">1,000 new shares</option><option value="2500">2,500 new shares</option><option value="5000">5,000 new shares</option></select><button id="equityIssue">Raise equity capital</button></div><small>Issuing new shares adds financing cash without booking sales. Existing holders are diluted. The quote is based on valuation immediately before issuance.</small><div class="equity-controls"><select class="equity-select" id="equityBuybackInvestor" aria-label="Investor for buyback">${investorOpts}</select><select class="equity-select" id="equityBuybackQty" aria-label="Shares to buy back"><option value="250">250 shares</option><option value="500">500 shares</option><option value="1000">1,000 shares</option></select><button id="equityBuyback">Buy back shares at 5% premium</button></div></div>
 <div class="world-card"><h3>Dividends & shareholder distributions</h3><p>Every 30 game days, declare a dividend funded only from cash above the operating reserve. The whole amount leaves company cash, including the founder's personal allocation.</p><div class="equity-controls"><button data-eq-dividend="0.02">Distribute 2%</button><button data-eq-dividend="0.05">Distribute 5%</button><button data-eq-dividend="0.10">Distribute 10%</button></div><small>Equity raised ${euro(s.equityRaised)} · Dividends paid ${euro(s.dividendsPaid)} · Share buybacks ${euro(s.buybacksPaid)}</small></div>
 <div class="world-card"><h3>Subsidiary ownership</h3>${reps||'<p>No controlled subsidiaries yet.</p>'}<div class="equity-controls"><input id="equitySubName" placeholder="Subsidiary name" maxlength="40" aria-label="Subsidiary name"/><select class="equity-select" id="equitySubSector">${Object.entries(SECTORS).map(([id,n])=>`<option value="${id}">${n}</option>`).join('')}</select><button id="equitySubCreate">Incorporate · €20,000</button></div><div class="equity-controls"><select id="equitySubAssign" class="equity-select" aria-label="Assign to subsidiary">${subOpts}</select><select id="equitySiteAssign" class="equity-select" aria-label="Select owned site">${siteOpts}</select><button id="equityAssignSite" ${!subOpts||!siteOpts?'disabled':''}>Assign owned site</button></div><small>Site assignment changes reporting ownership only. The original site and its physical cargo remain unchanged.</small>
 <h4>Merge group companies · €5,500 integration</h4><div class="equity-controls"><select class="equity-select" id="equityMergeTarget" aria-label="Surviving subsidiary">${subOpts}</select><select class="equity-select" id="equityMergeSource" aria-label="Subsidiary to merge">${mergeOpts}</select><button id="equityMerge" ${s.subsidiaries.length<2||!subOpts?'disabled':''}>Merge subsidiaries</button></div><small>Consolidates management and historical capital; does not create new warehouses or duplicate stock.</small></div>
 <div class="world-card"><h3>Mergers & competitor buyouts</h3>${rivals.map(r=>`<div class="equity-row"><div class="world-bar"><span><b>${esc(r.name)}</b></span><b>${euro(rivalPrice(r))}</b></div><small>${esc(r.specialty)} · ${r.facilities.length} simulated competitor locations · ${r.capacity} capacity · reputation ${r.reputation}</small><button data-eq-buy-rival="${r.id}">Acquire ${esc(r.name)}</button></div>`).join('')||'<p>All three competitors have been acquired.</p>'}<div class="equity-warning">Buyouts eliminate that company's competing bids and expansion. Acquired locations become group-owned commercial holdings, not instant physical warehouse floors or free stock.</div></div>
 <div class="world-card"><h3>Long-term investment financing</h3><div class="equity-controls">${BONDS.map(n=>`<button data-eq-note="${n.principal}">Issue ${euro(n.principal)} note · ${(n.rate*100).toFixed(0)}% APR · ${n.term} days</button>`).join('')}</div>${notes||'<p>No corporate notes outstanding.</p>'}<small>Coupons accrue daily. Outstanding principal is repayable manually and is due at maturity. Overdue notes are flagged; bank receivership rules remain separate.</small></div>
 <div class="world-card"><h3>Capital events</h3>${s.history.slice(0,14).map(x=>`<p><small>Day ${x.day}</small> · ${esc(x.text)}</p>`).join('')||'<p>No market transactions recorded.</p>'}</div>`;
}
function bind(root,refresh){const action=fn=>{const r=fn();if(!r?.ok)alert(r?.reason||'Capital market transaction failed');refresh();};
 root.querySelector('#equityIssue')?.addEventListener('click',()=>action(()=>issueShares(+root.querySelector('#equityShares').value,root.querySelector('#equityInvestor').value)));
 root.querySelector('#equityBuyback')?.addEventListener('click',()=>action(()=>buyback(root.querySelector('#equityBuybackInvestor').value,+root.querySelector('#equityBuybackQty').value)));
 root.querySelector('#equitySubCreate')?.addEventListener('click',()=>action(()=>subsidiary(root.querySelector('#equitySubName').value,root.querySelector('#equitySubSector').value)));
 root.querySelector('#equityAssignSite')?.addEventListener('click',()=>action(()=>assignSite(+root.querySelector('#equitySubAssign').value,+root.querySelector('#equitySiteAssign').value)));
 root.querySelector('#equityMerge')?.addEventListener('click',()=>action(()=>mergeSubsidiaries(+root.querySelector('#equityMergeTarget').value,+root.querySelector('#equityMergeSource').value)));
 root.querySelectorAll('[data-eq-dividend]').forEach(b=>b.onclick=()=>action(()=>dividend(+b.dataset.eqDividend)));
 root.querySelectorAll('[data-eq-buy-rival]').forEach(b=>b.onclick=()=>{if(confirm('Acquire this simulated competitor using company cash?'))action(()=>acquireRival(+b.dataset.eqBuyRival));});
 root.querySelectorAll('[data-eq-note]').forEach(b=>b.onclick=()=>action(()=>bond(+b.dataset.eqNote)));
 root.querySelectorAll('[data-eq-service]').forEach(b=>b.onclick=()=>action(()=>serviceNote(+b.dataset.eqService,b.dataset.amount==='all'?1e12:+b.dataset.amount)));
}
window.DocklineEquity={state,value,ownership,issueShares,dividend,buyback,subsidiary,assignSite,mergeSubsidiaries,acquireRival,rivalPrice,bond,serviceNote,tick,panel,bind};
})();

