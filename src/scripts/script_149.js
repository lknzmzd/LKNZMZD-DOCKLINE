/* Dockline 3.8.1 — optional fleet scoring inside native equipment role selection. */
(()=>{'use strict';
const numeric=n=>typeof n==='number'&&Number.isFinite(n);
const pct=n=>numeric(n)&&n>=0&&n<=100;
const robot=a=>['agv','lift','packbot'].includes(a?.kind);
const enabled=s=>s.fleet381?.enabled===true;
function data(s){let d=s.fleet381;if(!d||typeof d!=='object'||Array.isArray(d))d=s.fleet381={};if(!d.stats||typeof d.stats!=='object'||Array.isArray(d.stats))d.stats={};return d;}
function configure(s,on){if(typeof on!=='boolean')return false;data(s).enabled=on;return true;}
function distance(route){return Math.max(0,route.length-1);}
function score(s,a,empty,loaded,speed,service,clock){
 const travel=distance(empty)+distance(loaded);
 const eta=travel/Math.max(.1,numeric(speed)?speed:1)+Math.max(0,numeric(service)?service:0);
 const condition=s.maintenance?.version===1?s.maintenance.assets?.['robot:'+a.id]?.condition:null;
 const healthPenalty=pct(condition)?Math.max(0,80-condition)*.15:0;
 const batteryPenalty=a.kind==='agv'&&pct(a.battery)?Math.max(0,35-(a.battery-travel*.16))*.35:0;
 const previous=s.fleet381?.stats?.[a.id]?.last;
 const recent=numeric(previous)&&numeric(clock)&&clock>=previous?Math.max(0,30-(clock-previous))*.1:0;
 const tiles=new Set(empty.slice(1,9).map(p=>p.join(',')));
 let traffic=0;
 for(const other of s.agents){if(other===a||other.id===a.id||!['agv','lift'].includes(other.kind))continue;
 const current=[Math.round(other.x),Math.round(other.y)].join(',');
 if(tiles.has(current))traffic+=1;
 if(Array.isArray(other.trafficTile)&&tiles.has(other.trafficTile.join(',')))traffic+=.5;}
 return eta+healthPenalty+batteryPenalty+recent+Math.min(traffic,6);
}
function record(s,a,route,clock,optimized){
 if(!robot(a)||!Number.isSafeInteger(a.id)||a.id<=0||!numeric(clock)||clock<0)return;
 const d=data(s),key=String(a.id),prev=d.stats[key]||{};
 const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
 d.stats[key]={last:clock,count:count(prev.count)+1,optimized:count(prev.optimized)+(optimized?1:0),plannedEmpty:count(prev.plannedEmpty)+distance(route)};
 if(Object.keys(d.stats).length>256){const installed=new Set(s.agents.map(x=>String(x.id)));for(const k of Object.keys(d.stats))if(!installed.has(k))delete d.stats[k];}
}
function snapshot(s){return s.agents.filter(robot).map(a=>{const r=s.fleet381?.stats?.[a.id];return {id:a.id,kind:a.kind,battery:a.kind==='agv'&&pct(a.battery)?a.battery:null,condition:s.maintenance?.version===1&&pct(s.maintenance.assets?.['robot:'+a.id]?.condition)?s.maintenance.assets['robot:'+a.id].condition:null,assigned:a.work!=null,count:r?.count||0,optimized:r?.optimized||0,plannedEmpty:r?.plannedEmpty||0};});}
window.DocklineFleet381={version:'3.8.1',enabled,configure,score,record,snapshot};
function init(){
 const pane=document.getElementById('tasksPane');if(!pane||document.getElementById('dl381Fleet'))return;
 const el=(tag,t)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;return n;};
 const root=el('details');root.id='dl381Fleet';root.className='dl222-box';
 const toggle=el('button','Enable fleet optimization');toggle.type='button';const body=el('div');
 function render(){const q=window.DocklineQA,s=q?.state?.();if(!s)return;toggle.textContent=enabled(s)?'Disable fleet optimization':'Enable fleet optimization';
 body.replaceChildren(el('p','Site '+q.currentSiteId()+' · '+(enabled(s)?'Optimized':'Native')));
 for(const r of snapshot(s))body.append(el('p',r.kind+' #'+r.id+' · '+(r.assigned?'claimed':'unclaimed')+' · battery '+(r.battery===null?'—':Math.round(r.battery)+'%')+' · condition '+(r.condition===null?'unknown':Math.round(r.condition)+'%')+' · '+r.count+' assignments ('+r.optimized+' optimized) · '+r.plannedEmpty+' planned approach tiles'));
 }
 toggle.onclick=()=>{const q=window.DocklineQA;if(!q||q.operationBusy())return;configure(q.state(),!enabled(q.state()));q.persist();render();};
 root.append(el('summary','Fleet dispatch optimization'),el('p','Opt-in ranking within native eligible AGV, lift and packbot roles. Scores estimate travel plus advisory battery, condition, recent assignment and route congestion penalties. Planned distance is not measured movement. No charging or role-policy override.'),toggle,body);
 pane.querySelector('.panehead')?.after(root);root.addEventListener('toggle',()=>{if(root.open)render();});setInterval(()=>{if(root.open)render();},2000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
