/* Dockline 3.7.5 — conservative untouched order cancellation. */
(()=>{'use strict';
const id=n=>Number.isSafeInteger(n)&&n>0;
const reject=reason=>({ok:false,reason});
function assess(s,orderId,clock){
 if(s.running)return reject('pause-warehouse');
 if(!id(orderId)||!Number.isFinite(clock)||clock<0)return reject('invalid-request');
 const matches=s.orders.filter(o=>o.id===orderId),o=matches[0];
 if(matches.length!==1||!o||o.cancellable375!==true||o.itemPicking!==true||o.deadlineVersion!==1||o.worldDestination!=null||o.worldSource!=null||o.crossPackSiteId!=null||o.crossReceiving||o.crossSourceSiteId!=null)return reject('unsupported-order');
 if(o.shipped!==0||o.pickDoneJobs!==0||o.packDoneJobs!==0||o.pickedAt!=null||o.packedAt!=null||o.pickPenaltyCharged!==false||o.packPenaltyCharged!==false||!Number.isFinite(o.pickDeadlineAt)||!Number.isFinite(o.packDeadlineAt)||clock>=Math.min(o.pickDeadlineAt,o.packDeadlineAt))return reject('order-progress-or-deadline');
 if((s.vehicles||[]).some(v=>v.orderId===orderId)||(s.outOffers||[]).some(v=>v.id===orderId))return reject('external-custody');
 const boxes=s.boxes.filter(b=>b.orderId===orderId),ids=new Set(boxes.map(b=>b.id));
 const jobs=s.jobs.filter(j=>ids.has(j.boxId)||j.orderId===orderId);
 if(!boxes.length||ids.size!==boxes.length||jobs.length!==boxes.length||jobs.length!==o.pickTotalJobs||new Set(jobs.map(j=>j.id)).size!==jobs.length)return reject('reservation-mismatch');
 const expected=window.DocklineWMS.normalize(o.lines),actual=[];
 if(!expected)return reject('invalid-manifest');
 for(const b of boxes){
 const related=jobs.filter(j=>j.boxId===b.id),j=related[0],p=j?.origin375,l=b.location;
 if(related.length!==1||!id(b.id)||s.boxes.filter(x=>x.id===b.id).length!==1||b.status!=='reserved'||b.unknown||b.isPickPackage||b.target||b.cacheRack||b.relocation372||!l||!s.racks[l.rack]||!Number.isInteger(l.level)||l.level<1||l.level>s.racks[l.rack].levels||![2,3,4].includes(l.column)||!j||!id(j.id)||s.jobs.filter(x=>x.id===j.id).length!==1||j.kind!=='retrieve'||j.flow!==4||j.step!==0||j.agentId!==null||j.waitingCarrierId!=null||j.beltActive||j.conveyorActive||j.manualPack257||!p||p.orderId!==orderId||p.sku!==b.sku||p.qty!==b.qty||p.pickQty!==j.pickQty||p.rack!==l.rack||p.level!==l.level||p.column!==l.column||!id(j.pickQty)||!id(b.qty)||j.pickQty>b.qty||s.agents.some(a=>a.work===j.id||a.manual250?.jobId===j.id))return reject('custody-not-proven');
 actual.push({sku:b.sku,qty:j.pickQty});
 }
 const tally=window.DocklineWMS.normalize(actual);
 if(!tally||tally.length!==expected.length||tally.some(l=>!expected.some(e=>e.sku===l.sku&&e.qty===l.qty))||expected.reduce((n,l)=>n+l.qty,0)!==o.qty)return reject('manifest-mismatch');
 return {ok:true,boxes,jobs,order:o};
}
function cancel(q,orderId){
 if(q.operationBusy?.())return reject('busy');
 const s=q.state(),clock=q.gameTimeAbsolute(),r=assess(s,orderId,clock);if(!r.ok)return r;
 const jobIds=new Set(r.jobs.map(j=>j.id)),record={orderId,clock,units:r.order.qty,cartons:r.boxes.length};
 const history=Array.isArray(s.cancelHistory375)?s.cancelHistory375.slice(-99):[];
 // Store wave outcome independently of the bounded cancellation journal.
 for(const w of window.DocklineWaves.records(s))if(w.orders.includes(orderId)){w.cancelled375=[...new Set([...(Array.isArray(w.cancelled375)?w.cancelled375:[]),orderId])].filter(x=>w.orders.includes(x));}
 for(const b of r.boxes){b.status='stored';b.orderId=null;}
 s.jobs=s.jobs.filter(j=>!jobIds.has(j.id));s.orders=s.orders.filter(o=>o!==r.order);
 s.cancelHistory375=[...history,record];q.persist();
 return {ok:true,...record};
}
function exceptions(s,clock){
 const byId=new Map(s.agents.map(a=>[a.id,a])),rows=[];
 for(const j of s.jobs){if(j.kind!=='retrieve')continue;const a=byId.get(j.agentId);
 if(j.agentId!=null&&(!a||a.work!==j.id))rows.push({id:j.id,reason:'custody-mismatch',priority:1});
 else if(j.agentId==null&&!j.beltActive&&j.waitingCarrierId==null)rows.push({id:j.id,reason:'unassigned',priority:3});}
 return rows.sort((a,b)=>a.priority-b.priority||a.id-b.id).slice(0,50);
}
window.DocklineRecovery={version:'3.7.5',assess,cancel,exceptions};
function init(){
 const pane=document.getElementById('dispatchPane');if(!pane||document.getElementById('dl375Recovery'))return;
 const el=(tag,t)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;return n;};
 const root=el('details');root.id='dl375Recovery';root.className='dl222-box';
 const body=el('div'),msg=el('p');let identity=null;
 function render(){const q=window.DocklineQA,s=q?.state?.();if(!s)return;if(identity!==s){identity=s;msg.textContent='';}
 body.replaceChildren();const clock=q.gameTimeAbsolute();
 for(const o of s.orders.filter(o=>o.cancellable375===true&&o.shipped===0).slice(0,50)){
 const check=assess(s,o.id,clock),row=el('div'),b=el('button','Cancel untouched order #'+o.id);b.type='button';b.disabled=!check.ok;
 b.onclick=()=>{if(q.state()!==s||!confirm('Cancel order #'+o.id+' and release its untouched reservations?'))return;const r=cancel(q,o.id);msg.textContent=r.ok?'Cancelled · '+r.units+' units released':'Refused: '+r.reason;render();};
 row.append(b,el('small',check.ok?' Eligible':' '+check.reason));body.append(row);}
 for(const r of exceptions(s,clock))body.append(el('p','Task #'+r.id+' · '+r.reason));
 for(const h of (Array.isArray(s.cancelHistory375)?s.cancelHistory375:[]).slice(-10).reverse())if(h)body.append(el('p','Cancelled order #'+h.orderId+' · '+h.units+' units · '+h.cartons+' cartons'));
 }
 const refresh=el('button','Refresh exceptions');refresh.type='button';refresh.onclick=render;
 root.append(el('summary','Order exception & recovery'),el('p','Pause before cancellation. Only new, never-assigned base-rack customer orders before deadlines are eligible. No automatic task reassignment or fee adjustment.'),refresh,msg,body);
 pane.querySelector('.panehead')?.after(root);root.addEventListener('toggle',()=>{if(root.open)render();});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
