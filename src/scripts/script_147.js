/* Dockline 3.7.6 — bounded pre-pick task recovery, native dispatch remains authoritative. */
(()=>{'use strict';
const finite=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
const id=n=>Number.isSafeInteger(n)&&n>0;
const interval=5,stall=60,cooldown=120,maxRetries=3;
function data(s){let d=s.taskRecovery376;if(!d||typeof d!=='object'||Array.isArray(d))d=s.taskRecovery376={};if(!Array.isArray(d.history))d.history=[];if(d.history.length>100)d.history=d.history.slice(-100);return d;}
function assigned(s,j,b,a,clock){
 delete j.prePick376;
 if(j.kind!=='retrieve'||j.flow!==4||j.step!==0||!b||b.status!=='reserved'||b.isPickPackage||b.unknown||b.cacheRack||b.target||b.relocation372||!b.location||!['worker','lift'].includes(a.kind)||!finite(clock))return;
 j.prePick376={agent:a.id,box:b.id,order:b.orderId,sku:b.sku,qty:b.qty,rack:b.location.rack,level:b.location.level,column:b.location.column,at:clock};
}
function excluded(j,a,clock){return j.retry376?.agent===a.id&&finite(j.retry376.until)&&clock<j.retry376.until;}
function safe(s,j,b,a){
 const p=j.prePick376,l=b?.location;
 return !!(p&&j.kind==='retrieve'&&j.flow===4&&j.step===0&&id(j.id)&&id(b?.id)&&id(a?.id)&&j.agentId===a.id&&a.work===j.id&&p.agent===a.id&&p.box===b.id&&id(p.order)&&p.order===b.orderId&&p.sku===b.sku&&p.qty===b.qty&&Number.isSafeInteger(b.qty)&&b.qty>0&&Number.isSafeInteger(j.pickQty)&&j.pickQty>0&&j.pickQty<=b.qty&&l&&p.rack===l.rack&&p.level===l.level&&p.column===l.column&&s.racks[l.rack]&&Number.isInteger(l.level)&&l.level>=1&&l.level<=s.racks[l.rack].levels&&[2,3,4].includes(l.column)&&b.status==='reserved'&&!b.unknown&&!b.isPickPackage&&!b.cacheRack&&!b.target&&!b.relocation372&&!j.pickLocation&&!j.beltActive&&!j.conveyorActive&&!j.manualPack257&&j.waitingCarrierId==null&&!a.carrying&&!a.manual250&&!a.trafficYield&&!a.trafficTile&&['worker','lift'].includes(a.kind)&&Math.abs(a.x-Math.round(a.x))<.001&&Math.abs(a.y-Math.round(a.y))<.001&&(a.phase==='toStart'||(a.phase==='routeBlocked'&&a.blockedPhase==='toStart'))&&s.jobs.filter(x=>x.id===j.id).length===1&&s.jobs.filter(x=>x.boxId===b.id).length===1&&s.boxes.filter(x=>x.id===b.id).length===1&&s.agents.filter(x=>x.work===j.id).length===1&&s.agents.filter(x=>x.id===a.id).length===1&&s.orders.filter(o=>o.id===b.orderId&&o.shipped===0&&!o.worldDestination&&!o.crossPackSiteId&&!o.crossReceiving).length===1);
}
function tick(s,clock,ops){
 if(s.taskRecovery376?.enabled!==true||!finite(clock))return false;
 const d=data(s);if(finite(d.next)&&clock<d.next)return false;d.next=clock+interval;
 const agents=new Map(s.agents.map(a=>[a.id,a])),boxes=new Map(s.boxes.map(b=>[b.id,b]));
 for(const j of s.jobs){
 if(!j.prePick376||j.step!==0||j.agentId==null)continue;
 const a=agents.get(j.agentId),b=boxes.get(j.boxId);
 if(!safe(s,j,b,a)){delete j.blockedSince376;continue;}
 const reason=ops.blocked(a)?'equipment-blocked':a.phase==='routeBlocked'?'route-blocked':null;
 if(!reason){delete j.blockedSince376;continue;}
 if(!finite(j.blockedSince376)||j.blockedSince376>clock){j.blockedSince376=clock;continue;}
 if(clock-j.blockedSince376<stall)continue;
 const count=Number.isSafeInteger(j.retry376?.count)&&j.retry376.count>=0?j.retry376.count:0;
 if(count>=maxRetries)continue;
 const l=ops.leg(j);if(!l||!Array.isArray(l.roles))continue;
 const replacement=s.agents.find(x=>x!==a&&x.work==null&&!x.manual250&&!x.trafficYield&&l.roles.includes(x.kind)&&ops.available(x)&&ops.reachable(x,l));
 if(!replacement)continue;
 // Only abandon a trip to the shelf; cargo has never left its address.
 ops.idle(a);delete a.blockedPhase;
 j.agentId=null;j.activeRole=null;j.activeStage=null;j.activeStation=null;
 delete j.origin375;delete j.prePick376;delete j.blockedSince376;
 j.retry376={count:count+1,agent:a.id,until:clock+cooldown};
 d.history.push({jobId:j.id,boxId:b.id,agent:a.id,clock,reason,attempt:count+1});if(d.history.length>100)d.history.shift();
 return true;
 }
 return false;
}
function inspect(s,clock){
 const byId=new Map(s.agents.map(a=>[a.id,a]));
 return s.jobs.filter(j=>j.kind==='retrieve'&&j.agentId!=null).map(j=>{const a=byId.get(j.agentId);return {id:j.id,agent:j.agentId,phase:a?.phase??'missing',wait:finite(j.blockedSince376)?Math.max(0,clock-j.blockedSince376):null,retries:j.retry376?.count||0,traffic:finite(a?.trafficWait)?a.trafficWait:0};}).filter(r=>r.phase==='routeBlocked'||r.phase==='missing'||r.wait!==null||r.traffic>=10||r.retries>0).slice(0,50);
}
window.DocklineTaskRecovery={version:'3.7.6',assigned,excluded,safe,tick,inspect};
function init(){
 const pane=document.getElementById('tasksPane');if(!pane||document.getElementById('dl376TaskRecovery'))return;
 const el=(tag,t)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;return n;};
 const root=el('details');root.id='dl376TaskRecovery';root.className='dl222-box';
 const body=el('div'),toggle=el('button','Enable safe pre-pick recovery');toggle.type='button';
 function render(){const q=window.DocklineQA,s=q?.state?.();if(!s)return;const d=s.taskRecovery376;toggle.textContent=d?.enabled?'Disable safe pre-pick recovery':'Enable safe pre-pick recovery';
 body.replaceChildren(el('p','Site '+q.currentSiteId()+' · '+(d?.enabled?'Enabled':'Disabled')));
 for(const r of inspect(s,q.gameTimeAbsolute()))body.append(el('p','Task #'+r.id+' · '+r.phase+' · retries '+r.retries+(r.wait===null?'':' · blocked '+Math.floor(r.wait)+' sim s')+(r.traffic>=10?' · traffic wait '+Math.floor(r.traffic)+' sim s':'')));
 for(const h of (Array.isArray(d?.history)?d.history:[]).slice(-10).reverse())if(h)body.append(el('p','Requeued #'+h.jobId+' · '+h.reason+' · attempt '+h.attempt));
 }
 toggle.onclick=()=>{const q=window.DocklineQA;if(!q||q.operationBusy())return;const d=data(q.state());d.enabled=!d.enabled;d.next=0;q.persist();render();};
 root.append(el('summary','Intelligent task recovery'),el('p','Opt-in: requeue an untouched first retrieval leg after 60 simulated seconds of confirmed route or equipment blockage, only with a reachable replacement. Maximum three retries; prior owner excluded for 120 simulated seconds. No in-flight cargo recovery or deadlock clearance.'),toggle,body);
 pane.querySelector('.panehead')?.after(root);root.addEventListener('toggle',()=>{if(root.open)render();});setInterval(()=>{if(root.open)render();},2000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
