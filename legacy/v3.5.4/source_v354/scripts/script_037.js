
/* Dockline v6.55: Retail & warehouse inventory intelligence inside HQ.
 * Uses existing supply-chain policies, real delivered stock, pending orders,
 * observed retail sales; only writes threshold/target on explicit confirmation.
 */
(()=>{'use strict';
const H=window.DocklineHQ,S=window.DocklineSupply,M=window.DocklineMarket,W=()=>window.DocklineWorld?.read(),Q=()=>window.DocklineQA;
if(!H||!S||!M||H.operationsOptimizer)return;
const original={panel:H.panel,bind:H.bind};const SKUS=['APP','HOM','KIT','COS','OFF'];
const names={APP:'Apparel',HOM:'Homeware',KIT:'Kitchen',COS:'Cosmetics',OFF:'Office supplies'};
const n=(v,d=0)=>Number.isFinite(+v)?+v:d,limit=(v,a,b)=>Math.min(b,Math.max(a,v));
const esc=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
function state(){const w=W();if(!w)return null;const x=w.operations55||(w.operations55={version:1,samples:{},events:[],lastCheckHour:-1});x.version=1;x.samples=x.samples||{};x.events=Array.isArray(x.events)?x.events:[];return x;}
function stores(){return (W()?.sites||[]).filter(s=>s.constructed&&s.type==='supermarket');}
function observe(force=false){const s=state(),hour=Math.floor(n(W()?.hours));if(!s||!force&&s.lastCheckHour===hour)return;
 s.lastCheckHour=hour;
 for(const store of stores()){
  const market=M.initStore(store),snapshot=s.samples[store.id]||(s.samples[store.id]={hour,units:n(market.sales),rate:0,observations:0});
  if(hour>snapshot.hour){const span=hour-snapshot.hour,measured=Math.max(0,(n(market.sales)-n(snapshot.units))/span);
   snapshot.rate=snapshot.observations?(.65*n(snapshot.rate)+.35*measured):measured;
   snapshot.observations++;snapshot.hour=hour;snapshot.units=n(market.sales);
  }
 }
}
function forecast(storeId,sku){const store=stores().find(x=>x.id===+storeId);if(!store||!SKUS.includes(sku))return null;
 observe();const market=M.initStore(store),hist=state().samples[store.id]||{},shelved=(market.fixtures||[]).filter(f=>f.kind==='shelf'&&f.sku===sku),stock=S.locationStock(store,sku),incoming=S.pendingFor(store.id,sku),projected=S.projection(store,sku);
 // Total-sales rate is allocated only among actually installed SKU shelves.
 const active=Array.from(new Set((market.fixtures||[]).filter(f=>f.kind==='shelf').map(f=>f.sku))),count=Math.max(1,active.length);
 const demandRate=(n(hist.observations)>0?n(hist.rate):Math.min(16,n(market.visitorsLatest,0)*.45)) / count;
 const season=limit(n(window.DocklineCity?.factor?.(W(),store,sku),1),.35,1.9);
 const dailyRate=limit(Math.round(demandRate*24*season),0,120);
 const predicted3day=dailyRate*3;const policy=S.policy(market).settings[sku];
 // Target <=200 as required by v6.15. No orders are booked by this function.
 const buffer=limit(Math.round(dailyRate*.3),4,30);
 const threshold=limit(Math.round(dailyRate*1.1)+buffer,5,149);
 const target=limit(Math.max(threshold+1,Math.round(dailyRate*2)+buffer),threshold+1,200);
 const source= (W()?.sites||[]).filter(s=>s.constructed&&['warehouse','packing'].includes(s.type)&&s.id!==store.id)
    .map(s=>({id:s.id,stock:S.physicalAvailable(s.id,sku)})).sort((a,b)=>b.stock-a.stock)[0]||null;
 return {storeId:store.id,sku,product:names[sku],stock,incoming,projected,dailyRate,predicted3day,threshold,target,
  source,configured:policy,hasShelf:!!shelved.length,confidence:n(hist.observations)>=3?'Observed trend':'Low: limited sales history',
  shortage:Math.max(0,threshold-projected),suggestedOrder:limit(target-projected,0,100)};
}
function recommendations(){return stores().flatMap(store=>SKUS.map(sku=>forecast(store.id,sku)).filter(Boolean));}
function apply(storeId,sku){const f=forecast(storeId,sku);if(!f)return {ok:false,reason:'Store or SKU unavailable'};
 const market=M.initStore(stores().find(s=>s.id===+storeId)),settings=S.policy(market).settings[sku];
 // Use normal validation; if a target is already below the new threshold,
 // ensure the target rises before final threshold assignment.
 if(f.threshold>=settings.target&&!S.update(+storeId,sku,'target',Math.max(settings.threshold+1,f.threshold+1)))return {ok:false,reason:'Could not update target'};
 if(!S.update(+storeId,sku,'threshold',f.threshold)||!S.update(+storeId,sku,'target',f.target))return {ok:false,reason:'Policy update rejected'};
 const st=state();st.events.unshift({hour:Math.floor(n(W()?.hours)),text:`${f.product} at ${stores().find(s=>s.id===+storeId).name}: threshold ${f.threshold}, target ${f.target}`});st.events.length=Math.min(st.events.length,30);
 Q()?.persist?.();return {ok:true};}
function panel(){const list=recommendations();return `<div class="world-card ps55" id="ps55Restock"><h3>📦 v6.55 · Warehouse & Retail Replenishment Intelligence</h3><p>Second upgrade area: forecast shortages using sold units, shelf availability, incoming transfers and seasonal demand. Applying a recommendation edits the existing supply policy; real warehouse stock and the transport fleet still fulfill every order.</p>
 <div class="ps55-scroll"><table class="ps55-table"><thead><tr><th>Store / SKU</th><th>Projected stock</th><th>Estimated 3-day demand</th><th>Warehouse stock</th><th>Reorder point</th><th>Target</th><th>Action</th></tr></thead><tbody>${list.map(f=>`<tr><td><strong>${esc(stores().find(s=>s.id===f.storeId)?.name||'Store')}</strong><small>${esc(f.product)}${!f.hasShelf?' · no shelf installed':''}</small></td><td>${f.projected} <small>(${f.incoming} incoming)</small></td><td>${f.predicted3day} <small>${esc(f.confidence)}</small></td><td>${f.source?.stock||0}</td><td>${f.threshold}</td><td>${f.target}</td><td><button type="button" data-ps55-restock="${f.storeId}:${f.sku}" ${!f.hasShelf?'disabled title="Install a matching shelf first"':''}>Apply target</button></td></tr>`).join('')||'<tr><td colspan="7">Build a supermarket to get real inventory recommendations.</td></tr>'}</tbody></table></div>
 <p class="ps55-muted">No inventory is created, transferred, reserved or sold by these forecasts. They are indicative, particularly until retail sales history accumulates. To place automatic orders, enable the SKU in that supermarket’s original Replenishment settings.</p><h4>Recent policy decisions</h4><div class="ps55-events">${state()?.events.slice(0,5).map(x=>`<div><small>Hour ${x.hour}</small> ${esc(x.text)}</div>`).join('')||'<small>No policies applied yet.</small>'}</div></div>`;}
function bind(root,refresh){root.querySelectorAll('[data-ps55-restock]').forEach(b=>b.addEventListener('click',()=>{const [id,sku]=b.dataset.ps55Restock.split(':');const result=apply(+id,sku);if(!result.ok)window.alert?.(result.reason);else refresh();}));}
H.panel=function(){return original.panel()+panel();};
H.bind=function(root,refresh){original.bind(root,refresh);bind(root,refresh);};
H.operationsOptimizer={state,observe,forecast,recommendations,apply};
})();

