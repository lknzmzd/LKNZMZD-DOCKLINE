/* Dockline 3.7.0: native WMS wave release and receiving workstation. */
(()=>{'use strict';
function normalize(lines){
 if(!Array.isArray(lines)||!lines.length)return null;
 const totals=new Map();
 for(const l of lines){if(!l||typeof l.sku!=='string'||!l.sku||!Number.isSafeInteger(l.qty)||l.qty<=0)return null;
 const n=(totals.get(l.sku)||0)+l.qty;if(!Number.isSafeInteger(n))return null;totals.set(l.sku,n);}
 return Array.from(totals,([sku,qty])=>({sku,qty}));
}
function plan(offers,stock,max=5){
 if(!Number.isInteger(max)||max<1||max>12)throw Error('Invalid wave limit');
 const remaining=new Map(Object.entries(stock||{})),selected=[],blocked=[],seen=new Set();
 const ranked=[...offers].sort((a,b)=>(a.pickHours??8)-(b.pickHours??8)||(a.packHours??16)-(b.packHours??16)||a.id-b.id);
 for(const o of ranked){if(seen.has(o.id))continue;seen.add(o.id);const lines=normalize(o.lines??[{sku:o.sku,qty:o.qty}]);
 if(!lines||lines.some(l=>!Number.isSafeInteger(remaining.get(l.sku))||remaining.get(l.sku)<l.qty)){blocked.push(o.id);continue;}
 if(selected.length>=max)continue;
 selected.push(o.id);for(const l of lines)remaining.set(l.sku,remaining.get(l.sku)-l.qty);}
 return {selected,blocked,remaining:Object.fromEntries(remaining)};
}
function release(q,max=5){
 if(q.operationBusy?.())return {released:[],failed:[],busy:true};
 const state=q.state(),site=q.currentSiteId(),p=plan(state.outOffers,q.worldStock(),max),released=[],failed=[];
 for(const id of p.selected){
 if(q.operationBusy?.()||q.state()!==state||q.currentSiteId()!==site)break;
 if(!state.outOffers.some(o=>o.id===id))continue;
 try{q.takeOrder(id);}catch(e){failed.push(id);break;}
 if(state.orders.some(o=>o.id===id)&&!state.outOffers.some(o=>o.id===id))released.push(id);else failed.push(id);
 }
 return {released,failed,blocked:p.blocked};
}
function snapshot(s){
 const stages={};for(const b of s.boxes||[]){const k=b.status||'unknown';stages[k]=(stages[k]||0)+1;}
 const shortages=(s.outOffers||[]).flatMap(o=>{const l=normalize(o.lines??[{sku:o.sku,qty:o.qty}]);return l?[{id:o.id,lines:l}]:[];});
 return {stages,shortages,openOrders:(s.orders||[]).filter(o=>o.shipped<o.qty).length,unassigned:(s.jobs||[]).filter(j=>j.agentId==null).length};
}
window.DocklineWMS={version:'3.7.0',normalize,plan,release,snapshot};
function init(){
 const pane=document.getElementById('dispatchPane');if(!pane||document.getElementById('dl370WMS'))return;
 const el=(tag,t)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;return n;};
 const root=el('details');root.id='dl370WMS';root.className='dl222-box';
 const summary=el('summary','Warehouse management · wave release'),body=el('div'),result=el('p'),limit=el('select');
 for(const n of [1,3,5,10,12]){const opt=el('option',String(n));opt.value=String(n);limit.append(opt);}limit.value='5';limit.setAttribute('aria-label','Maximum orders per wave');
 function refresh(){const q=window.DocklineQA,s=q?.state?.();if(!s)return;const p=plan(s.outOffers,q.worldStock(),Number(limit.value)),v=snapshot(s);
 body.replaceChildren(el('p','Site '+q.currentSiteId()+' · '+v.openOrders+' open orders · '+v.unassigned+' unassigned tasks'),el('p','Wave candidates: '+(p.selected.join(', ')||'none')),el('p','Stock-constrained offers: '+(p.blocked.join(', ')||'none')),el('p','Physical cartons by status: '+Object.entries(v.stages).map(([k,n])=>k+': '+n).join(' · ')));
 }
 function button(label,fn){const b=el('button',label);b.type='button';b.onclick=()=>{const q=window.DocklineQA;if(!q||q.operationBusy?.())return;try{fn(q);refresh();}catch(e){result.textContent='Operation interrupted: '+String(e.message||e);}};return b;}
 const releaseButton=button('Release wave',q=>{const r=release(q,Number(limit.value));result.textContent='Accepted: '+r.released.join(', ')+' · Failed: '+r.failed.join(', ')+' · Stock constrained: '+(r.blocked||[]).join(', ');});
 const receive=button('Enable automatic receiving',q=>{if(!q.state().autoReceiving)q.toggleAutoReceiving();result.textContent='Automatic receiving: '+(q.state().autoReceiving?'enabled':'disabled');});
 const putaway=button('Assign scanned cartons',q=>{q.autoAssign();result.textContent='Native putaway assignment requested.';});
 root.append(summary,el('p','Release stock-feasible offers by earliest picking window. Each accepted order uses native reservations, jobs and deadlines. A wave can partially succeed.'),limit,button('Refresh plan',refresh),releaseButton,receive,putaway,result,body);
 pane.querySelector('.panehead')?.after(root);limit.onchange=refresh;root.addEventListener('toggle',()=>{if(root.open)refresh();});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
