
/* Dockline v6.36 — fictional international freight, customs and trade.
   Money comes from actual company cash; overseas shipments keep one manifest owner.
   Exports are collected from unreserved stored cartons or factory finished goods;
   imports enter the existing physical inbound dock and require real warehouse handling. */
(()=>{'use strict';
const Q=()=>window.DocklineQA,W=()=>window.DocklineWorld,F=()=>window.DocklineFinance,E=()=>window.DocklineEquity;
const SKUS={APP:'Apparel',ELE:'Electronics',TOO:'Tools',HOM:'Homeware',PAR:'Auto parts',KIT:'Kitchen',COS:'Cosmetics',MED:'Medical',OFF:'Office supplies'};
const MARKETS={
 uk:{name:'United Kingdom',code:'GB',sea:650,air:260,tariff:.07,exportBase:225,importBase:98,demand:['APP','HOM','MED']},
 usa:{name:'United States',code:'US',sea:1080,air:420,tariff:.11,exportBase:265,importBase:112,demand:['ELE','PAR','TOO']},
 jp:{name:'Japan',code:'JP',sea:1370,air:520,tariff:.09,exportBase:295,importBase:127,demand:['ELE','COS','MED']},
 ae:{name:'United Arab Emirates',code:'AE',sea:820,air:325,tariff:.05,exportBase:280,importBase:120,demand:['HOM','KIT','COS']}
};
const MODES={sea:{title:'Ocean cargo ship',port:'seaport',asset:'ship',capacity:100,freight:1900,perUnit:11,clearance:150},air:{title:'Air freight',port:'airport',asset:'aircraft',capacity:40,freight:3600,perUnit:29,clearance:95}};
const CAPEX={seaport:28000,airport:55000,ship:38000,aircraft:72000,permit:8000,subsidiary:44000};
const round=n=>Math.round((Number(n)||0)*100)/100,fmt=n=>'€'+Math.round(Number(n)||0).toLocaleString('en-US');
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const day=()=>Math.floor((W()?.read()?.hours||0)/24)+1;
function state(){const w=W()?.read();if(!w)return null;
 if(!w.globalTrade||w.globalTrade.version!==1)w.globalTrade={version:1,ports:{seaport:false,airport:false},assets:{ship:0,aircraft:0},permits:[],subsidiaries:[],shipments:[],nextId:1,spent:0,revenue:0,duties:0,freight:0,imports:0,exports:0,history:[],policies:[],lastPolicyHour:-1};
 const s=w.globalTrade;s.ports=s.ports||{seaport:false,airport:false};s.assets=s.assets||{ship:0,aircraft:0};
 for(const k of ['permits','subsidiaries','shipments','history','policies'])s[k]=Array.isArray(s[k])?s[k]:[];
 for(const k of ['spent','revenue','duties','freight','imports','exports'])s[k]=Number.isFinite(Number(s[k]))?Number(s[k]):0;
 s.quotas=s.quotas&&typeof s.quotas==='object'&&!Array.isArray(s.quotas)?s.quotas:{};s.nextId=Math.max(Number(s.nextId)||1,1,...s.shipments.map(x=>Number(x.id)+1));return s;
}
function persist(){Q()?.persist?.();}
function history(msg){const s=state();s.history.unshift({day:day(),message:String(msg).slice(0,180)});s.history=s.history.slice(0,45);persist();}
function spend(amount,kind,label,siteId=0){amount=round(amount);const c=Q()?.state();if(!c||!Number.isFinite(amount)||amount<=0||c.cash<amount)return false;
 F()?.reconcile?.();c.cash=round(c.cash-amount);c.expenses=round(c.expenses+amount);
 (kind==='capex'?F()?.tagCapex:F()?.tagExpense)?.(amount,siteId,kind==='capex'?'global.infrastructure':kind,label);F()?.reconcile?.();return true;}
function earn(amount,label,siteId=0){const c=Q()?.state();amount=round(amount);if(!c||amount<=0)return false;
 F()?.reconcile?.();c.cash=round(c.cash+amount);c.earned=round(c.earned+amount);F()?.tagRevenue?.(amount,siteId,'global.exports',label);F()?.reconcile?.();return true;}
function invest(what){const s=state(),cost=CAPEX[what];if(!cost)return {ok:false,reason:'Unknown infrastructure'};
 if(F()?.canInvest?.()===false)return {ok:false,reason:'Receivership prevents capital investments'};
 if(what==='seaport'||what==='airport'){if(s.ports[what])return {ok:false,reason:'Facility already commissioned'};}
 else if(what==='ship'||what==='aircraft'){if(!s.ports[what==='ship'?'seaport':'airport'])return {ok:false,reason:'Build the matching port or airport first'};
 if(s.assets[what]>=4)return {ok:false,reason:'Maximum four vehicles of this type'};}
 else return {ok:false,reason:'Use a market permit or subsidiary action'};
 if(!spend(cost,'capex','Global infrastructure: '+what))return {ok:false,reason:'Insufficient company cash'};
 if(what==='seaport'||what==='airport')s.ports[what]=true;else s.assets[what]++;
 s.spent=round(s.spent+cost);history(`${what} commissioned for ${fmt(cost)}`);return {ok:true};}
function permit(market){const s=state();if(!MARKETS[market])return {ok:false,reason:'Unknown international market'};
 if(s.permits.includes(market))return {ok:false,reason:'Market already licensed'};
 if(F()?.canInvest?.()===false)return {ok:false,reason:'Receivership blocks market expansion'};
 if(!spend(CAPEX.permit,'capex',`International market license: ${MARKETS[market].name}`))return {ok:false,reason:'Insufficient cash for trade license'};
 s.permits.push(market);s.spent=round(s.spent+CAPEX.permit);history('International market opened: '+MARKETS[market].name);return {ok:true};}
function subsidiary(market){const s=state();if(!s.permits.includes(market))return {ok:false,reason:'Acquire market access first'};
 if(s.subsidiaries.includes(market))return {ok:false,reason:'Subsidiary already operating here'};
 if(F()?.canInvest?.()===false)return {ok:false,reason:'Capital investment restricted'};
 const group=E()?.state();if(group&&group.subsidiaries.length>=12)return {ok:false,reason:'Corporate subsidiary ownership limit reached'};
 if(!spend(CAPEX.subsidiary,'capex',`Foreign commercial subsidiary: ${MARKETS[market].name}`))return {ok:false,reason:'Insufficient cash'};
 // Link to existing controlled-company registry; do not materialize fictional warehouse/stock.
 const q=E()?.state();if(q&&q.subsidiaries.length>=12){const c=Q().state();c.cash+=CAPEX.subsidiary;c.expenses-=CAPEX.subsidiary;F()?.reconcile?.();return {ok:false,reason:'Corporate subsidiary ownership limit reached'};}
 const name=`Dockline ${MARKETS[market].code} International`;if(q){q.subsidiaries.push({id:q.nextSubsidiary++,name,sector:'logistics',kind:'international',country:market,day:day(),startupCost:CAPEX.subsidiary,sites:[],commercialSites:0,active:true});}
 s.subsidiaries.push(market);s.spent=round(s.spent+CAPEX.subsidiary);history('Established foreign subsidiary in '+MARKETS[market].name);return {ok:true};}
function baseQuote(market,sku,kind){const m=MARKETS[market];const match=m.demand.includes(sku)?1.22:1;const season=Math.floor((day()-1)/30)%4;
 const seasonFactor=[1.04,1.10,0.98,1.15][season];const tradeFactor=1+.055*Math.sin((day()+Object.keys(SKUS).indexOf(sku)*7+Object.keys(MARKETS).indexOf(market)*13)/12);
 return Math.max(25,Math.round((kind==='export'?m.exportBase:m.importBase)*(sku==='ELE'||sku==='MED'?1.25:sku==='OFF'?.85:1)*match*seasonFactor*tradeFactor));}
function routeCost(mode,qty,market){const x=MODES[mode],m=MARKETS[market];return Math.round(x.freight+x.perUnit*qty+(market==='jp'?220:market==='usa'?160:0));}
function dutyEstimate(kind,market,sku,qty){const unit=baseQuote(market,sku,kind);return Math.round(unit*qty*MARKETS[market].tariff*(kind==='export'?.45:1));}
function activeFleet(mode){return state().shipments.filter(j=>j.mode===mode&&!['delivered','cancelled'].includes(j.status)&&j.status!=='failed').length;}
function ownedFacilities(){return W()?.read()?.sites.filter(s=>s.constructed&&['warehouse','packing','factory'].includes(s.type))||[];}
function eligibleUnits(site,sku){if(site.type==='factory')return Number(site.factory?.finished?.[sku]||0);
 return (Q()?.siteState(site.id)?.boxes||[]).filter(b=>['stored'].includes(b.status)&&!b.unknown&&!b.orderId&&!b.isPickPackage&&b.sku===sku&&b.qty>0).reduce((n,b)=>n+b.qty,0);
}
function deductActualStock(site,sku,qty){if(site.type==='factory'){const f=window.DocklineFactory?.init?.(site)||site.factory;if(!f||f.finished[sku]<qty)return false;f.finished[sku]-=qty;f.shipped=(f.shipped||0)+qty;return true;}
 const items=(Q()?.siteState(site.id)?.boxes||[]).filter(b=>b.sku===sku&&b.status==='stored'&&!b.unknown&&!b.orderId&&!b.isPickPackage&&b.qty>0);
 if(items.reduce((n,b)=>n+b.qty,0)<qty)return false;
 let left=qty;for(const b of items){const taken=Math.min(left,b.qty);b.qty-=taken;left-=taken;
 if(!b.qty){b.status='depleted';b.location=null;b.target=null;b.cacheRack=null;b.orderId=null;b.gross=0;}else{const unit=(b.gross-.6)/(b.qty+taken);b.gross=round(b.qty*unit+.6);}
 if(!left)break;}
 return true;
}
function book(kind,market,mode,siteId,sku,qty,inlandMode="direct"){const s=state(),m=MARKETS[market],route=MODES[mode],site=W()?.read()?.sites.find(x=>x.id===Number(siteId));qty=Number(qty);
 if(!['import','export'].includes(kind)||!m||!route||!SKUS[sku])return {ok:false,reason:'Invalid trade selection'};
 if(!Number.isInteger(qty)||qty<1||qty>route.capacity)return {ok:false,reason:`Choose 1–${route.capacity} units for this freight mode`};
 if(!s.permits.includes(market))return {ok:false,reason:'Acquire access to this international market first'};
 if(!s.ports[route.port]||s.assets[route.asset]<1)return {ok:false,reason:`Commission a ${route.port} and ${route.asset} first`};
 if(activeFleet(mode)>=s.assets[route.asset])return {ok:false,reason:'All matching carriers are occupied'};
 if(!site||!['warehouse','packing','factory'].includes(site.type)||!site.constructed)return {ok:false,reason:'Choose an operating warehouse or factory'};
 if(kind==='import'&&site.type==='factory')return {ok:false,reason:'Imported products must be received at a physical warehouse dock'};
 if(kind==='export'&&eligibleUnits(site,sku)<qty)return {ok:false,reason:'Insufficient unreserved physical stock or finished factory inventory'};
 const freight=routeCost(mode,qty,market),unit=baseQuote(market,sku,kind),purchase=kind==='import'?unit*qty:0;
 const booked=freight+purchase,customs=dutyEstimate(kind,market,sku,qty)+route.clearance;
 const month=Math.floor((day()-1)/30),period=String(month)+':'+market+':'+sku;
 const demandLimit=m.demand.includes(sku)?180:90;
 s.quotas=s.quotas||{};if(kind==='export'&&(s.quotas[period]||0)+qty>demandLimit)return {ok:false,reason:'Overseas customer demand exhausted for this 30-day period'};
 const yardCheck=window.DocklineMaritime?.canBook?.(mode,qty);if(yardCheck&&!yardCheck.ok)return yardCheck;
 const inlandQuote=window.DocklineRail?.quote?.(inlandMode,qty,kind,mode,siteId)||{ok:true,cost:0,mode:"direct"};if(!inlandQuote.ok)return inlandQuote;
 const terminalPrepay=window.DocklineTransport?.bookingCost?.(mode,qty,kind)||0;
 const insurancePrepay=window.DocklineMaritime?.estimatePremium?.(kind,market,sku,qty)||0;
 if(Q().state().cash<booked+terminalPrepay+insurancePrepay+inlandQuote.cost)return {ok:false,reason:`Need ${fmt(booked)} to book freight and ${kind==='import'?'purchase goods':'release export stock'}`};
 if(!spend(booked,kind==='import'?'global.imports':'global.freight',`International ${kind} ${market} ${mode} ${sku} × ${qty}`,site.id))return {ok:false,reason:'Freight payment failed'};
 // All validation occurs before the inventory mutation. One actual set of units is moved into the bonded shipment manifest.
 if(kind==='export'&&!deductActualStock(site,sku,qty))return {ok:false,reason:'Physical stock changed before export booking'};
 const job={id:s.nextId++,kind,market,mode,siteId:site.id,sku,qty,unitPrice:unit,freight,costOfGoods:purchase,customsDue:customs,customsPaid:0,received:0,status:'customs',remaining:route.clearance,routeTime:m[mode],createdDay:day(),asset:route.asset,eta:route.clearance+m[mode],value:qty*unit};
 job.terminal=window.DocklineTransport?.createManifest?.(job)||null;
 if(job.terminal)window.DocklineTransport?.prepay?.(job);
 s.shipments.unshift(job);window.DocklineMaritime?.register?.(job);
 if(inlandQuote.cost){window.DocklineGlobal?.charge?.(inlandQuote.cost,"global.inland",`Inland ${inlandMode} carriage · manifest #${job.id}`,job.siteId);s.spent=round(s.spent+inlandQuote.cost);window.DocklineRail.state().spent=round(window.DocklineRail.state().spent+inlandQuote.cost);}
 window.DocklineRail?.register?.(job,inlandQuote.mode);if(kind==='export')s.quotas[period]=(s.quotas[period]||0)+qty;s.freight=round(s.freight+freight);if(kind==='import')s.imports=round(s.imports+purchase);s.spent=round(s.spent+booked);
 history(`${kind==='import'?'Imported':'Exported'} ${qty} ${SKUS[sku]} ${kind==='export'?'from':'to'} ${site.name} · ${m.name} · ${route.title}. Customs pending.`);
 return {ok:true,id:job.id,cost:booked+terminalPrepay+insurancePrepay+inlandQuote.cost,customs};
}
function tickSlice(dt){const s=state();if(!s||!Number.isFinite(dt)||dt<=0)return;
 let changed=false;for(const job of s.shipments){if(['delivered','cancelled','failed'].includes(job.status))continue;
 if(job.status==='inland_outbound'){window.DocklineRail?.outbound?.(job,dt);continue;}
 if(job.status==='inland_inbound'){window.DocklineRail?.inbound?.(job,dt);continue;}
 if(job.status==='customs_held'){if(Q().state().cash>=job.customsDue){job.status='customs';job.remaining=0;}else continue;}
 if(job.status==='customs'){
 job.remaining-=dt;if(job.remaining>0)continue;
 if(Q().state().cash<job.customsDue){job.status='customs_held';job.remaining=0;changed=true;continue;}
 if(!spend(job.customsDue,'global.customs',`${job.kind} customs duties and clearance · ${job.market}`,job.siteId)){job.status='customs_held';job.remaining=0;changed=true;continue;}
 job.customsPaid=job.customsDue;s.duties=round(s.duties+job.customsDue);s.spent=round(s.spent+job.customsDue);job.status='transit';if(window.DocklineTransport?.startTransit){window.DocklineTransport.startTransit(job);}else job.remaining=job.routeTime;changed=true;continue;
 }
 if(job.status==='transit'){if(window.DocklineTransport?.advanceTransit){if(!window.DocklineTransport.advanceTransit(job,dt))continue;}else{job.remaining-=dt;if(job.remaining>0)continue;}
 if(job.kind==='export'){const payout=round(job.value*(s.subsidiaries.includes(job.market)?1.10:1));earn(payout,`Export sale ${job.market}: ${job.qty} ${job.sku}`,job.siteId);job.received=payout;job.status='delivered';window.DocklineMaritime?.completed?.(job);s.exports+=job.qty;s.revenue=round(s.revenue+payout);history(`Export #${job.id} delivered abroad: ${fmt(payout)} sales revenue`);changed=true;}
 else {if(!window.DocklineRail?.startInbound?.(job)){job.status='waiting_dock';job.remaining=0;}changed=true;}
 }
 if(job.status==='waiting_dock'){
  const receipt=Q()?.receiveRegionalShipment?.(job.siteId,{id:100000+job.id,from:'overseas '+MARKETS[job.market].code,sku:job.sku,qty:job.qty,method:'truck',manifest:[{sku:job.sku,qty:job.qty}]});
  if(receipt?.ok){job.status='delivered';window.DocklineMaritime?.completed?.(job);job.received=job.qty;s.imports+=0;history(`Import #${job.id} arrived at physical dock of site #${job.siteId} (${receipt.cartons} cartons).`);changed=true;}
 }
 }
 const hour=W()?.read()?.hours;if(s.lastPolicyHour!==hour){s.lastPolicyHour=hour;for(const p of s.policies){if(!p.enabled)continue;
 const dest=W()?.read()?.sites.find(x=>x.id===p.siteId);if(!dest||!['warehouse','packing'].includes(dest.type))continue;
 const physical=(Q()?.siteState(dest.id)?.boxes||[]).filter(b=>['stored','upperStored'].includes(b.status)&&!b.unknown&&!b.orderId&&!b.isPickPackage&&b.sku===p.sku).reduce((n,b)=>n+Math.max(0,b.qty||0),0);
 const pending=s.shipments.filter(j=>j.kind==='import'&&j.siteId===dest.id&&j.sku===p.sku&&j.status!=='delivered').reduce((n,j)=>n+j.qty,0);
 if(physical+pending<p.threshold&&s.permits.includes(p.market)&&s.ports[MODES[p.mode]?.port]){
 const qty=Math.min(MODES[p.mode].capacity,p.target-physical-pending);
 if(qty>0)book('import',p.market,p.mode,p.siteId,p.sku,qty);
 }
 }}
 if(changed)persist();
}
// Time-slice active international terminals so fast-forward cannot bypass limited berths or gates.
function tick(dt){const s=state();if(!s||!Number.isFinite(dt)||dt<=0)return;
 if(!window.DocklineTransport||!s.shipments.some(j=>!['delivered','failed','cancelled'].includes(j.status))){tickSlice(dt);return;}
 let remaining=dt;while(remaining>0){const step=Math.min(15,remaining);tickSlice(step);remaining-=step;}
}
function policy(siteId,sku,market,mode,threshold,target,enabled){const s=state();siteId=Number(siteId);threshold=Number(threshold);target=Number(target);
 if(!ownedFacilities().some(x=>x.id===siteId&&x.type!=='factory')||!SKUS[sku]||!MARKETS[market]||!MODES[mode]||!Number.isInteger(threshold)||!Number.isInteger(target)||threshold<0||target<=threshold||target>100)return {ok:false,reason:'Invalid replenishment policy or warehouse'};
 let p=s.policies.find(p=>p.siteId===siteId&&p.sku===sku);if(!p){p={siteId,sku};s.policies.push(p);}Object.assign(p,{market,mode,threshold,target,enabled:!!enabled});persist();return {ok:true};
}
const row=(key,val)=>`<div class="world-bar"><span>${esc(key)}</span><strong>${esc(val)}</strong></div>`;
const opts=(items)=>items.map(([v,t])=>`<option value="${esc(v)}">${esc(t)}</option>`).join('');
function panel(){const s=state(),fac=ownedFacilities(),storage=fac.filter(x=>x.type!=='factory'),active=s.shipments.filter(x=>x.status!=='delivered').length;
 const marketOpts=opts(Object.entries(MARKETS).map(([k,v])=>[k,v.name]));const skuOpts=opts(Object.entries(SKUS));const facOpts=opts(fac.map(x=>[x.id,x.name]));const whOpts=opts(storage.map(x=>[x.id,x.name]));
 return `<div class="world-card global-header"><h3>🌐 Global Logistics · v6.39</h3><p>Operate fictional international shipping networks. Imports enter a real warehouse receiving dock; exports consume existing unreserved goods. Freight, duties and overseas sales use company cash and financial accounts.</p>
 <div class="global-stats"><div><b>${s.permits.length}/4</b><span>Markets open</span></div><div><b>${active}</b><span>Active bookings</span></div><div><b>${fmt(s.revenue)}</b><span>Export sales</span></div><div><b>${fmt(s.duties)}</b><span>Customs paid</span></div></div>
 ${row('Net trade cash movement (including infrastructure)',fmt(s.revenue-s.spent))}${row('Foreign subsidiaries',String(s.subsidiaries.length))}</div>
 ${window.DocklineTransport?.panel?.()||''}
 ${window.DocklineMaritime?.panel?.()||''}
 ${window.DocklineNationalRail?.panel?.()||''}${window.DocklineRail?.panel?.()||''}
 <div class="world-card"><h3>⚓ Ports, airports & carriers</h3><p>Each carrier handles one shipment at a time. Ocean freight is cheaper but slower; air freight moves smaller loads faster.</p>
 ${row('Seaport',s.ports.seaport?'Operating':'Not built')}${row('Airport',s.ports.airport?'Operating':'Not built')}${row('Cargo ships',`${s.assets.ship} · ${activeFleet('sea')} busy`)}${row('Cargo aircraft',`${s.assets.aircraft} · ${activeFleet('air')} busy`)}
 <div class="global-grid"><button data-global-invest="seaport" ${s.ports.seaport?'disabled':''}>Build port · ${fmt(CAPEX.seaport)}</button><button data-global-invest="airport" ${s.ports.airport?'disabled':''}>Build airport · ${fmt(CAPEX.airport)}</button><button data-global-invest="ship" ${!s.ports.seaport||s.assets.ship>=4?'disabled':''}>Buy ship · ${fmt(CAPEX.ship)}</button><button data-global-invest="aircraft" ${!s.ports.airport||s.assets.aircraft>=4?'disabled':''}>Buy aircraft · ${fmt(CAPEX.aircraft)}</button></div></div>
 <div class="world-card"><h3>🌍 International markets</h3><p>All tariffs and exchange factors are fictional game mechanics. Trade permits unlock cross-border shipping; subsidiaries improve export sales by 10% and join the existing corporate registry.</p>
 ${Object.entries(MARKETS).map(([k,m])=>`<div class="global-market"><strong>${esc(m.name)}</strong><small>Tariff ${(m.tariff*100).toFixed(0)}% · Top demand: ${m.demand.join(', ')}</small><div class="global-grid"><button data-global-permit="${k}" ${s.permits.includes(k)?'disabled':''}>${s.permits.includes(k)?'✓ Licensed':'Open market · '+fmt(CAPEX.permit)}</button><button data-global-sub="${k}" ${!s.permits.includes(k)||s.subsidiaries.includes(k)?'disabled':''}>${s.subsidiaries.includes(k)?'✓ Subsidiary':'Subsidiary · '+fmt(CAPEX.subsidiary)}</button></div></div>`).join('')}</div>
 <div class="world-card"><h3>📦 Book import or export</h3>${!fac.length?'<p>No operating facilities.</p>':''}
 <label>Trade direction</label><select id="globalKind">${opts([['import','Import → local warehouse'],['export','Export → overseas customer']])}</select>
 <label>Market</label><select id="globalMarket">${marketOpts}</select><label>Transport</label><select id="globalMode">${opts([['sea','Ocean shipping (up to 100 units)'],['air','Air freight (up to 40 units)']])}</select>
 <label>Warehouse / factory</label><select id="globalSite">${facOpts}</select><label>Product</label><select id="globalSKU">${skuOpts}</select><label>Quantity</label><input id="globalQty" type="number" min="1" max="100" value="8"/>
 <label>Inland intermodal leg</label><select id="globalInlandMode"><option value="direct">Direct terminal → warehouse (legacy)</option><option value="road">Dedicated container truck</option><option value="rail">Rail terminal → inland depot → truck</option><option value="national">🚆 National Railway · constructed track network</option></select>
 <div id="globalQuote" class="global-quote" aria-live="polite"></div><button class="primary" id="globalBook" ${!fac.length?'disabled':''}>Confirm international shipment</button>
 <p class="statement-note">Exports collect existing stored cartons or manufactured finished goods into a bonded shipment manifest; local staff picking is not yet animated. Imports wait for a free receiving dock and require normal unloading, scanning and putaway.</p></div>
 <div class="world-card"><h3>♻ Cross-border replenishment</h3><p>Optional imports trigger when actual warehouse stock plus incoming shipments drops below the threshold. One product policy per warehouse.</p>
 <label>Destination warehouse</label><select id="globalPolicySite">${whOpts}</select><label>Product</label><select id="globalPolicySKU">${skuOpts}</select><label>Market</label><select id="globalPolicyMarket">${marketOpts}</select><label>Freight mode</label><select id="globalPolicyMode">${opts([['sea','Sea'],['air','Air']])}</select>
 <label>Reorder threshold</label><input id="globalThreshold" type="number" min="0" max="99" value="8"/><label>Target quantity</label><input id="globalTarget" type="number" min="1" max="100" value="24"/>
 <label><input id="globalPolicyEnabled" type="checkbox" checked style="width:auto"/> Automatic imports enabled</label><button id="globalPolicySave" ${!storage.length?'disabled':''}>Save import policy</button>
 ${s.policies.map(p=>row(`${SKUS[p.sku]} · site ${p.siteId}`,`${p.enabled?'ON':'OFF'} · ${MARKETS[p.market]?.code||'?'} · below ${p.threshold} → ${p.target}`)).join('')||'<p>No import policies configured.</p>'}</div>
 <div class="world-card"><h3>🚢 International cargo tracking</h3>${s.shipments.slice(0,20).map(j=>`<div class="global-shipment"><b>#${j.id} · ${j.kind.toUpperCase()} · ${SKUS[j.sku]} × ${j.qty}</b><span>${MARKETS[j.market]?.name||'?'} · ${j.mode==='sea'?'🚢 Sea':'✈ Air'} · <strong>${esc(j.status.replace('_',' '))}</strong></span><small>${j.status==='customs_held'?'Requires '+fmt(j.customsDue)+' for customs release':j.status==='waiting_dock'?'Waiting for physical receiving-dock capacity':j.status==='delivered'?(j.kind==='export'?'Revenue '+fmt(j.received):'Cartons delivered for unloading'):'Inland: '+(j.inland?.phase||'direct')+' · remaining '+Math.max(0,Math.ceil((j.inland?.remaining??j.remaining)/300*60))+' in-game minutes'} · Customs ${fmt(j.customsPaid||0)} / ${fmt(j.customsDue)}</small></div>`).join('')||'<p>No international shipments booked.</p>'}
 </div><div class="world-card"><h3>Trade activity</h3>${s.history.slice(0,8).map(h=>`<p class="global-log">Day ${h.day} · ${esc(h.message)}</p>`).join('')||'<p>No overseas trade yet.</p>'}</div>`;
}
function bind(root,refresh){const $=id=>root.querySelector('#'+id);
 const run=fn=>{const result=fn();if(!result?.ok)alert(result?.reason||'Transaction unavailable');refresh();};
 root.querySelectorAll('[data-global-invest]').forEach(b=>b.addEventListener('click',()=>run(()=>invest(b.dataset.globalInvest))));
 root.querySelectorAll('[data-global-permit]').forEach(b=>b.addEventListener('click',()=>run(()=>permit(b.dataset.globalPermit))));
 root.querySelectorAll('[data-global-sub]').forEach(b=>b.addEventListener('click',()=>run(()=>subsidiary(b.dataset.globalSub))));
 window.DocklineTransport?.bind?.(root,refresh);window.DocklineMaritime?.bind?.(root,refresh);window.DocklineRail?.bind?.(root,refresh);window.DocklineNationalRail?.bind?.(root,refresh);
 function quote(){const kind=$('globalKind')?.value,m=$('globalMarket')?.value,mode=$('globalMode')?.value,sku=$('globalSKU')?.value,qty=Number($('globalQty')?.value)||0;
 const market=MARKETS[m],route=MODES[mode];if(!market||!route)return;
 const source=W()?.read()?.sites.find(s=>s.id===Number($('globalSite')?.value));const unit=baseQuote(m,sku,kind),freight=routeCost(mode,qty,m),duties=dutyEstimate(kind,m,sku,qty)+route.clearance;
 $('globalQuote').innerHTML=`${row('Commodity rate',fmt(unit)+'/unit')}${row('Freight booking',fmt(freight))}${row('Goods purchase',fmt(kind==='import'?unit*qty:0))}${row('Port / airport handling (prepaid)',fmt(window.DocklineTransport?.bookingCost?.(mode,qty,kind)||0))}${row('Inland transport',(()=>{const q=window.DocklineRail?.quote?.($('globalInlandMode')?.value,qty,kind,mode,$('globalSite')?.value);return q?.ok?fmt(q.cost):q?.reason||'Select a route'})())}${row('Customs payable later',fmt(duties))}${row('Expected export sales',fmt(kind==='export'?unit*qty*(state().subsidiaries.includes(m)?1.1:1):0))}${row('Available export goods',source?String(eligibleUnits(source,sku)):'—')}${row('Expected voyage',Math.round(m[mode]/300*60)+' game minutes')}`;
 }
 for(const id of ['globalKind','globalMarket','globalMode','globalSite','globalSKU','globalQty','globalInlandMode'])$(id)?.addEventListener('change',()=>{if(id==='globalKind'){const current=$('globalSite')?.value,kind=$('globalKind').value;const facilities=ownedFacilities().filter(x=>kind==='export'||x.type!=='factory');$('globalSite').innerHTML=opts(facilities.map(x=>[x.id,x.name]));if(facilities.some(x=>String(x.id)===current))$('globalSite').value=current;}quote();});
 $('globalBook')?.addEventListener('click',()=>run(()=>book($('globalKind').value,$('globalMarket').value,$('globalMode').value,$('globalSite').value,$('globalSKU').value,$('globalQty').value,$('globalInlandMode').value)));
 $('globalPolicySave')?.addEventListener('click',()=>run(()=>policy($('globalPolicySite').value,$('globalPolicySKU').value,$('globalPolicyMarket').value,$('globalPolicyMode').value,$('globalThreshold').value,$('globalTarget').value,$('globalPolicyEnabled').checked)));
 quote();}
window.DocklineGlobal={state,charge:spend,log:history,invest,permit,subsidiary,book,tick,policy,baseQuote,dutyEstimate,routeCost,eligibleUnits,MARKETS,MODES,panel,bind};
})();

