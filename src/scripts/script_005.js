
/* Dockline 6.31 — industrial controller, stored per warehouse in existing save. */
(()=>{'use strict';
const Q=()=>window.DocklineQA,V=()=>window.DocklineVertical,A=()=>window.DocklineArchitecture;
const fmt=n=>'€'+Math.round(n).toLocaleString('en-US');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function site(){return Q()?.state()||null;}
function data(s=site()){
 if(!s)return null;
 if(!s.industrial||s.industrial.version!==1)s.industrial={version:1,policy:'balanced',energy:'balanced',autoRepair:false,technicians:0,serviced:0,failures:0,collisionsAvoided:0,priorityMoves:0,junctionReroutes:0,energyUsed:0,energyCost:0,conveyorMoves:0,pallets:0,repairs:0,history:[],equipment:{},traffic:{},lastTick:0};
 const d=s.industrial;d.history=Array.isArray(d.history)?d.history:[];d.equipment=d.equipment||{};d.traffic=d.traffic||{};return d;
}
function connectors(){const xs=[];for(let floor=2;floor<=(A()?.allowedFloors?.()||1);floor++)for(const o of V()?.objects?.(floor)||[])if(['freightLift','verticalConveyor'].includes(o.type))xs.push({...o,floor});return xs;}
function key(o){return `${o.floor}:${o.id}`;}
function health(o){const d=data();if(!d)return null;const k=key(o);if(!d.equipment[k])d.equipment[k]={condition:100,down:0,wear:0,repairs:0};return d.equipment[k];}
function connectorAt(x,y,floor){return connectors().find(o=>o.floor===floor&&o.x===x&&o.y===y);}
function isOpen(x,y,floor){const o=connectorAt(x,y,floor);return !o||health(o).down<=0;}
function record(message){const d=data();d.history.unshift({day:site()?.day||1,message});d.history.length=Math.min(20,d.history.length);}
function spend(amount,category,label,capex=false){const s=site();if(!s||s.cash<amount||window.DocklineFinance?.canInvest?.()===false&&capex)return false;s.cash-=amount;s.expenses+=amount;
 (capex?window.DocklineFinance?.tagCapex:window.DocklineFinance?.tagExpense)?.(amount,Q()?.currentSiteId?.(),category,label);Q()?.persist?.();return true;}
function setPriority(id,priority){const j=V()?.data()?.jobs.find(j=>j.id===+id);if(!j||!['urgent','normal','economy'].includes(priority))return {ok:false,error:'Job or priority unavailable'};j.priority=priority;Q()?.persist?.();render();return {ok:true};}
const priorityScore=j=>({urgent:0,normal:1,economy:2}[j.priority||'normal']??1);
function orderJobs(jobs){const mode=data()?.policy||'balanced';jobs.sort((a,b)=>{
  const p=priorityScore(a)-priorityScore(b);if(mode==='priority'&&p)return p;
  if(mode==='shortest'){
   const len=j=>((j.route||[]).length||((j.from||j.stops||[]).length*10));const q=len(a)-len(b);if(q)return q;
  }
  return p||a.id-b.id;
 });}
function travelFactor(){return data()?.energy==='eco'?.72:data()?.energy==='performance'?1.3:1;}
function powerFactor(){return data()?.energy==='eco'?.62:data()?.energy==='performance'?1.6:1;}
function beforeVertical(dt){const d=data(),s=site();if(!d||!s||!s.running)return;d.lastTick+=dt;
 for(const o of connectors()){
  const h=health(o);if(h.down>0){h.down=Math.max(0,h.down-dt);if(h.down===0){h.condition=Math.max(42,h.condition);d.serviced++;record(`${o.type} #${o.id} L${o.floor} restored after downtime`);}continue;}
  const used=V()?.data()?.carriers.some(c=>c.pos[2]===o.floor&&c.pos[0]===o.x&&c.pos[1]===o.y&&c.jobId)||false;
  if(used){h.wear+=dt*.017;h.condition=Math.max(0,100-h.wear);}
  if(h.condition<=15){h.down=240;d.failures++;record(`${o.type} #${o.id} failed on level ${o.floor}; cargo traffic suspended`);}
  if(d.autoRepair&&h.condition<45&&h.down===0&&s.cash>=175){spend(175,'industrial.preventive','Freight elevator preventive servicing');h.wear=Math.max(0,h.wear-35);h.condition=100-h.wear;d.repairs++;}
 }
 // Electricity is charged through the vertical freight fleet and the finance journal;
 // this counter measures its policy-adjusted consumption without charging it twice.
 d.energyUsed+=dt*(V()?.data()?.carriers.length||0)*.0015*powerFactor();
 if(d.lastTick>6){d.lastTick=0;render();}
}
function beforeMove(carrier,next,elapsed){const d=data();if(!d)return true;
 if(next[2]!==carrier.pos[2]){const upper=Math.max(next[2],carrier.pos[2]);if(!isOpen(next[0],next[1],upper))return false;}
 const occupancy=V()?.data()?.carriers.some(other=>other.id!==carrier.id&&other.pos.join(',')===next.join(',')&&other.jobId!=null);if(occupancy){d.collisionsAvoided++;return false;}
 const k=next.join(',');const claim=d.traffic[k];if(claim&&claim.carrierId!==carrier.id&&claim.until>elapsed){d.collisionsAvoided++;return false;}
 d.traffic[k]={carrierId:carrier.id,until:elapsed+1.1};
 if(next[2]===carrier.pos[2]&&(V()?.objects(next[2],'cargoBelt')||[]).some(o=>o.x===next[0]&&o.y===next[1]))d.conveyorMoves++;
 return true;
}
function detour(carrier,blocked,neighbors,pathfinder,elapsed){
 const d=data(),goal=carrier.route?.at(-1);if(!goal||!carrier.route?.length)return false;
 const match=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
 const options=[];
 for(const first of neighbors(carrier.pos)){
  if(match(first,blocked))continue;
  const claim=d.traffic[first.join(',')];if(claim&&claim.carrierId!==carrier.id&&claim.until>elapsed)continue;
  if(V()?.data()?.carriers.some(other=>other.id!==carrier.id&&match(first,other.pos)))continue;
  const candidate=pathfinder(first,goal);
  if(!candidate||candidate.some(p=>match(p,blocked))||candidate.length>carrier.route.length+7)continue;
  options.push([first,...candidate.slice(1)]);
 }
 options.sort((a,b)=>a.length-b.length);
 if(!options.length)return false;
 carrier.route=options[0];d.junctionReroutes++;record('Smart junction rerouted freight AGV #'+carrier.id+' around a blocked tile');return true;
}
function repair(id){const o=connectors().find(o=>key(o)===String(id));if(!o)return {ok:false,error:'Connector unavailable'};const h=health(o),cost=Math.round((650+(100-h.condition)*35+(h.down>0?1200:0))*(window.DocklineHQ?.repairMultiplier?.()||1));if(!spend(cost,'industrial.repair',`Freight machinery #${o.id} repaired`))return {ok:false,error:'Insufficient cash or investments restricted'};h.condition=100;h.wear=0;h.down=0;h.repairs++;data().repairs++;record(`Technicians restored ${o.type} #${o.id} for ${fmt(cost)}`);Q()?.persist?.();render();return {ok:true};}
function induceFailure(id){const o=connectors().find(o=>key(o)===String(id));if(!o)return {ok:false};const h=health(o);h.condition=12;h.wear=88;h.down=240;data().failures++;record(`Emergency stop: ${o.type} #${o.id}`);Q()?.persist?.();render();return {ok:true};}
function setPolicy(k,v){const d=data();if(k==='policy'&&['balanced','priority','shortest'].includes(v))d.policy=v;else if(k==='energy'&&['balanced','eco','performance'].includes(v))d.energy=v;else return {ok:false};Q()?.persist?.();render();return {ok:true};}
function setAuto(on){data().autoRepair=!!on;Q()?.persist?.();render();}
function palletize(ids,floor,rackId){const chosen=[...new Set(ids.map(Number))].slice(0,4);if(chosen.length<2)return {ok:false,error:'Select at least two source cartons'};
 const target=V()?.rackById?.(+rackId);if(!target||target.z!==+floor||V().busyRack(target.id)+chosen.length>16)return {ok:false,error:'Destination rack has insufficient carton capacity'};
 for(const id of chosen){const ready=V().validateUp(site()?.boxes.find(b=>b.id===id),+floor,+rackId);if(!ready.ok)return ready;}
 const d=data(),palletId=d.pallets+1;let created=[];
 for(const id of chosen){const r=V().queueUp(id,floor,rackId);if(!r.ok){record(`Pallet batch stopped after ${created.length} of ${chosen.length} queued: ${r.error}`);return {ok:false,error:r.error,queued:created};}created.push(r.jobId);const j=V().data().jobs.find(j=>j.id===r.jobId);if(j){j.palletId=palletId;j.priority='urgent';}}
 d.pallets++;record(`Pallet batch #${palletId} queued ${created.length} real cartons independently`);Q()?.persist?.();render();return {ok:true,jobs:created};}
function metrics(){const d=data(),v=V()?.data(),es=connectors();return {available:es.filter(o=>health(o).down<=0).length,total:es.length,faults:es.filter(o=>health(o).down>0).length,condition:es.length?Math.round(es.reduce((a,o)=>a+health(o).condition,0)/es.length):100,queued:v?.jobs.length||0,busy:v?.carriers.filter(c=>c.jobId).length||0,carriers:v?.carriers.length||0,energy:d?.energyUsed||0,delivered:v?.done||0,traffic:d?.collisionsAvoided||0};}
function render(){const root=document.getElementById('industrialControl');if(!root||!site()||!V()?.data())return;const d=data(),m=metrics(),jobs=V().data().jobs,es=connectors(),ground=(site()?.boxes||[]).filter(b=>b.status==='stored'&&!b.unknown&&b.qty>0).slice(0,16),racks=[2,3].flatMap(z=>(V()?.objects(z,'cargoRack')||[]).map(o=>({...o,z}))).filter(o=>V().busyRack(o.id)<16);
 root.innerHTML=`<div class="industrial-ui"><h3>🏭 Industrial Control Center · v6.32</h3><p class="hint">Live multi-floor machinery, safe freight traffic, job priorities, power modes, preventive maintenance and pallet batches.</p><div class="architecture-compact"><div><strong>${m.available}/${m.total}</strong><span>Operational lifts</span></div><div><strong>${m.queued}</strong><span>Freight jobs</span></div><div><strong>${m.busy}/${m.carriers}</strong><span>AGVs occupied</span></div><div><strong>${m.condition}%</strong><span>Machine condition</span></div></div>
 <label>Dispatch routing <select id="indPolicy"><option value="balanced">Balanced / FIFO</option><option value="priority">Emergency jobs first</option><option value="shortest">Shortest travel first</option></select></label><label>Electricity & performance <select id="indEnergy"><option value="balanced">Balanced</option><option value="eco">Energy saver · slower, less electricity</option><option value="performance">Maximum throughput · higher electricity</option></select></label>
 <label class="ind-check"><input type="checkbox" id="indAuto"/> Auto preventive repairs when condition low</label>
 <div class="vertical-control"><strong>Elevator / vertical conveyor health</strong>${es.map(o=>{const h=health(o);return `<div class="split"><span>${o.type==='freightLift'?'Lift':'Conveyor'} #${o.id} · L${o.floor} · ${Math.round(h.condition)}% ${h.down>0?'⚠ DOWN '+Math.ceil(h.down)+'s':'✓ Online'}</span><button class="small" data-ind-repair="${key(o)}">Repair</button></div>`}).join('')||'<p class="hint">Construct industrial lifts on upper floors first.</p>'}</div>
 <div class="vertical-control"><strong>Pending job priorities</strong>${jobs.slice(0,12).map(j=>`<div class="split"><span>#${j.id} · ${esc(j.kind)} · carton ${j.boxId} ${j.blocked?'· '+esc(j.blocked):''}</span><select data-ind-job="${j.id}"><option value="normal">Normal</option><option value="urgent">Urgent</option><option value="economy">Economy</option></select></div>`).join('')||'<p class="hint">No freight tasks pending.</p>'}</div>
 <div class="vertical-control"><strong>Robotic pallet staging · up to 4 real cartons</strong><p class="hint">Each carton keeps its original ID and quantity; pallet groups are scheduling batches, not duplicate inventory.</p><select id="indPalletRack"><option value="">Choose upper rack</option>${racks.map(r=>`<option value="${r.z}:${r.id}">L${r.z} rack #${r.id}</option>`).join('')}</select>${ground.map(b=>`<label class="ind-check"><input type="checkbox" data-ind-box="${b.id}"/> #${b.id} ${esc(b.sku)} × ${b.qty}</label>`).join('')||'<p class="hint">No stored cartons available.</p>'}<button type="button" id="indPallet" class="small">Schedule pallet batch</button></div>
 <div class="split"><span>Smart conveyor / aisle reroutes</span><b>${d.junctionReroutes||0}</b></div><div class="split"><span>Traffic conflicts avoided</span><b>${d.collisionsAvoided}</b></div><div class="split"><span>Power index (game units)</span><b>${d.energyUsed.toFixed(2)}</b></div><div class="split"><span>Faults / repairs / pallet batches</span><b>${d.failures} / ${d.repairs} / ${d.pallets}</b></div>${d.history.slice(0,5).map(x=>`<p class="hint">Day ${x.day}: ${esc(x.message)}</p>`).join('')}</div>`;
 root.querySelector('#indPolicy').value=d.policy;root.querySelector('#indEnergy').value=d.energy;root.querySelector('#indAuto').checked=d.autoRepair;
 root.querySelector('#indPolicy').onchange=e=>setPolicy('policy',e.target.value);root.querySelector('#indEnergy').onchange=e=>setPolicy('energy',e.target.value);root.querySelector('#indAuto').onchange=e=>setAuto(e.target.checked);
 root.querySelectorAll('[data-ind-job]').forEach(el=>{el.value=jobs.find(j=>j.id===+el.dataset.indJob)?.priority||'normal';el.onchange=e=>setPriority(+el.dataset.indJob,e.target.value)});
 root.querySelectorAll('[data-ind-repair]').forEach(el=>el.onclick=()=>{const r=repair(el.dataset.indRepair);if(!r.ok)alert(r.error)});
 root.querySelector('#indPallet').onclick=()=>{const [z,r]=(root.querySelector('#indPalletRack').value||'').split(':').map(Number);const ids=[...root.querySelectorAll('[data-ind-box]:checked')].map(x=>+x.dataset.indBox);const res=palletize(ids,z,r);if(!res.ok)alert(res.error);render()};
}
window.DocklineIndustrial={data,connectors,health,connectorAt,isOpen,beforeMove,detour,beforeVertical,orderJobs,travelFactor,powerFactor,metrics,repair,induceFailure,setPolicy,setAuto,palletize,render};
A()?.renderPanel?.();
})();

