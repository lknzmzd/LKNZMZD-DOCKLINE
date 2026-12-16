/* Dockline 3.8.2 — opt-in AGV energy reserve and charger reservations. */
(()=>{'use strict';
const finite=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
const enabled=s=>s.energy382?.enabled===true;
function data(s){if(!s.energy382||typeof s.energy382!=='object'||Array.isArray(s.energy382))s.energy382={};return s.energy382;}
function configure(s,on){if(typeof on!=='boolean')return false;data(s).enabled=on;if(!on)for(const a of s.agents)delete a.chargeTarget382;return true;}
const distance=r=>Array.isArray(r)&&r.length? r.length-1:Infinity;
function required(empty,loaded,returns,drain){if(!finite(drain)||!Array.isArray(returns)||!returns.length)return Infinity;return 15+(distance(empty)+distance(loaded)+Math.min(...returns.map(distance)))*drain;}
function eligible(a,empty,loaded,returns,drain){return finite(a.battery)&&a.battery>=required(empty,loaded,returns,drain);}
function opportunity(s,a){return finite(a.battery)&&a.battery<65&&a.battery>=30&&!a.chargeNext&&!s.jobs.some(j=>j.agentId==null)&&!s.agents.some(b=>b!==a&&b.kind==='agv'&&!b.work&&b.battery<30);}
function choose(s,a,options){
 const free=options.filter(x=>!s.agents.some(b=>b!==a&&b.kind==='agv'&&!b.work&&b.chargeMode&&b.chargeTarget382===x.key));
 const current=free.find(x=>x.key===a.chargeTarget382);
 // Finish an existing partial tile before changing destination. Never create a new route or teleport.
 if(a.chargeNext&&!current)return null;
 const chosen=current||free[0];
 if(chosen)a.chargeTarget382=chosen.key;else delete a.chargeTarget382;
 return chosen||null;
}
function record(s,key,delta){if(!['charged','used'].includes(key)||!finite(delta)||delta===0)return;const d=data(s);d[key]=(finite(d[key])?d[key]:0)+delta;}
function snapshot(s){const d=s.energy382||{};return {enabled:enabled(s),used:finite(d.used)?d.used:0,charged:finite(d.charged)?d.charged:0,robots:s.agents.filter(a=>a.kind==='agv').map(a=>({id:a.id,battery:a.battery,mode:a.work?'working':a.chargeMode||'idle',target:a.chargeTarget382||null}))};}
window.DocklineEnergy382={version:'3.8.2',enabled,configure,required,eligible,opportunity,choose,record,snapshot};
function init(){
 const pane=document.getElementById('tasksPane');if(!pane||document.getElementById('dl382Energy'))return;
 const el=(tag,t)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;return n;};
 const root=el('details');root.id='dl382Energy';root.className='dl222-box';
 const toggle=el('button','Enable energy management');toggle.type='button';const body=el('div');
 function render(){const q=window.DocklineQA,s=q?.state?.();if(!s)return;const v=snapshot(s);toggle.textContent=v.enabled?'Disable energy management':'Enable energy management';
 body.replaceChildren(el('p','Site '+q.currentSiteId()+' · '+(v.enabled?'Managed':'Native')+' · native automation must be enabled'),el('p','Recorded native task drain: '+v.used.toFixed(2)+' percentage points · charge restored: '+v.charged.toFixed(2)+' percentage points'));
 for(const r of v.robots)body.append(el('p','AGV #'+r.id+' · '+Math.round(r.battery)+'% · '+r.mode+(r.target?' · charger '+r.target:'')));
 }
 toggle.onclick=()=>{const q=window.DocklineQA;if(!q||q.operationBusy())return;configure(q.state(),!enabled(q.state()));q.persist();render();};
 root.append(el('summary','Intelligent battery management'),el('p','Opt-in native dispatch reserve: approach + transport + shortest healthy charger route + 15 percentage points. Idle opportunity charging below 65% when no unassigned jobs. Charger targets exclusive among managed seekers. Estimates do not guarantee battery safety.'),toggle,body);
 pane.querySelector('.panehead')?.after(root);root.addEventListener('toggle',()=>{if(root.open)render();});setInterval(()=>{if(root.open)render();},2000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
