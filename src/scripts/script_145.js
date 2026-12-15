/* Dockline 3.7.4 — persistent wave membership and native fulfillment exceptions. */
(()=>{'use strict';
const validId=n=>Number.isSafeInteger(n)&&n>0;
const validClock=n=>Number.isFinite(n)&&n>=0;
function records(s){return Array.isArray(s.waves374)?s.waves374.filter(w=>w&&validId(w.id)&&validClock(w.clock)&&Array.isArray(w.orders)&&w.orders.length<=12&&w.orders.every(validId)&&Array.isArray(w.failed)&&w.failed.length<=12&&w.failed.every(validId)).slice(-100):[];}
function status(o,clock){
 if(!o)return {stage:'missing',exceptions:['order-record-missing']};
 if(!Number.isFinite(o.qty)||o.qty<=0||!Number.isFinite(o.shipped)||o.shipped<0||o.shipped>o.qty)return {stage:'unknown',exceptions:['invalid-quantity']};
 const stage=o.shipped===o.qty?'shipped':o.shipped>0?'partially-shipped':validClock(o.packedAt)?'packed':validClock(o.pickedAt)?'picked':'released';
 const exceptions=[];
 if(o.deadlineVersion===1)for(const [name,deadline,done] of [['pick',o.pickDeadlineAt,o.pickedAt],['pack',o.packDeadlineAt,o.packedAt]]){
 if(!validClock(deadline))continue;
 if(validClock(done)?done>deadline:stage!=='shipped'&&validClock(clock)&&clock>=deadline)exceptions.push(name+'-late');
 }
 return {stage,exceptions};
}
function inspect(s,clock){
 const byId=new Map((s.orders||[]).map(o=>[o.id,o]));
 return records(s).map(w=>{
 const orders=w.orders.map(id=>({id,...(!byId.has(id)&&Array.isArray(w.cancelled375)&&w.cancelled375.includes(id)?{stage:'cancelled',exceptions:[]}:status(byId.get(id),clock))}));
 return {...w,orders,status:orders.length===0?'failed':orders.some(o=>o.stage==='missing'||o.stage==='unknown')?'attention':orders.every(o=>['shipped','cancelled'].includes(o.stage))?'complete':orders.some(o=>o.exceptions.length)?'attention':'active'};
 }).reverse();
}
function release(q,max=5){
 if(q.operationBusy?.())return {ok:false,reason:'busy'};
 const s=q.state(),site=q.currentSiteId(),clock=q.gameTimeAbsolute();
 if(!validClock(clock))return {ok:false,reason:'clock'};
 const api=window.DocklineWMS,plan=api.plan(s.outOffers,q.worldStock(),max);
 if(!plan.selected.length)return {ok:false,reason:'no-feasible-orders'};
 const old=records(s),id=Math.max(0,...old.map(w=>w.id),Number.isSafeInteger(s.waveSequence374)?s.waveSequence374:0)+1;
 if(!validId(id))return {ok:false,reason:'sequence-exhausted'};
 // Never silently evict an active wave. Archive only fully shipped waves or failed attempts.
 if(old.length>=100){const reports=inspect(s,clock),removable=new Set(reports.filter(w=>['complete','failed'].includes(w.status)).map(w=>w.id));const index=old.findIndex(w=>removable.has(w.id));if(index<0)return {ok:false,reason:'history-full'};old.splice(index,1);}
 const w={id,clock,orders:[],failed:[]};s.waves374=[...old,w];s.waveSequence374=id;
 // Persist membership before native acceptance: native takeOrder itself saves.
 for(const orderId of plan.selected){
 if(q.operationBusy?.()||q.state()!==s||q.currentSiteId()!==site)break;
 if(!validId(orderId)||!s.outOffers.some(o=>o.id===orderId))continue;
 w.orders.push(orderId);
 let threw=false;try{q.takeOrder(orderId);}catch(_){threw=true;}
 const accepted=s.orders.some(o=>o.id===orderId);
 if(!accepted){w.orders.pop();w.failed.push(orderId);}
 if(threw)break;
 }
 if(q.state()===s&&q.currentSiteId()===site)q.persist();
 return {ok:true,id,released:w.orders.slice(),failed:w.failed.slice(),blocked:plan.blocked};
}
window.DocklineWaves={version:'3.7.4',records,status,inspect,release};
function init(){
 const pane=document.getElementById('dispatchPane');if(!pane||document.getElementById('dl374Waves'))return;
 const el=(tag,t)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;return n;};
 const root=el('details');root.id='dl374Waves';root.className='dl222-box';
 const limit=el('select');limit.setAttribute('aria-label','Tracked wave size');
 for(const n of [1,3,5,10,12]){const o=el('option',String(n));o.value=String(n);limit.append(o);}limit.value='5';
 const msg=el('p'),body=el('div');let identity=null;
 function render(){const q=window.DocklineQA,s=q?.state?.();if(!s)return;if(identity!==s){identity=s;msg.textContent='';}
 body.replaceChildren();const rows=inspect(s,q.gameTimeAbsolute());
 body.append(el('p','Site '+q.currentSiteId()+' · '+rows.length+' tracked waves'));
 for(const w of rows){const card=el('div');card.className='dl229-item';card.append(el('strong','Wave #'+w.id+' · '+w.status+' · '+q.gameClockAt(w.clock)));
 for(const o of w.orders)card.append(el('p','Order #'+o.id+' · '+o.stage+(o.exceptions.length?' · '+o.exceptions.join(', '):'')));
 if(w.failed.length)card.append(el('p','Not accepted: '+w.failed.join(', ')));body.append(card);}
 }
 const b=el('button','Release tracked wave');b.type='button';b.onclick=()=>{const q=window.DocklineQA;if(!q)return;render();const r=release(q,Number(limit.value));msg.textContent=r.ok?'Wave #'+r.id+' · accepted '+r.released.length+' · failed '+r.failed.length:'Not released: '+r.reason;render();};
 root.append(el('summary','Tracked waves & fulfillment exceptions'),el('p','Native orders remain authoritative. Track release, picking, packing, physical shipment and deadline exceptions. No automatic cancellation.'),limit,b,msg,body);
 pane.querySelector('.panehead')?.after(root);root.addEventListener('toggle',()=>{if(root.open)render();});setInterval(()=>{if(root.open)render();},2000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
