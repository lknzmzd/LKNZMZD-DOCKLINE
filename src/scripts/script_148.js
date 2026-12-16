/* Dockline 3.8.0 — WCS priority orchestration, native physical execution. */
(()=>{'use strict';
const finite=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
const modes=['native','deadline','balanced'];
function mode(s){return modes.includes(s.wcs380?.mode)?s.wcs380.mode:'native';}
function configure(s,m){if(!modes.includes(m))return false;s.wcs380={mode:m};return true;}
function rank(s,clock,override){
 const policy=override||mode(s),scores=new Map();
 if(policy==='native'||!finite(clock))return {scores,compare:()=>0};
 const orders=new Map(s.orders.map(o=>[o.id,o])),boxes=new Map(s.boxes.map(b=>[b.id,b]));
 for(const j of s.jobs){
 if(j.kind!=='retrieve'||j.agentId!==null||j.beltActive||j.waitingCarrierId!=null)continue;
 const b=boxes.get(j.boxId),o=orders.get(b?.orderId);
 if(!o||o.deadlineVersion!==1||!finite(o.acceptedAt)||o.acceptedAt>clock||!finite(o.qty)||!finite(o.shipped)||o.shipped>=o.qty)continue;
 const stage=j.flow===4&&j.step<=2?'pick':'pack';
 const deadline=stage==='pick'?o.pickDeadlineAt:o.packDeadlineAt;
 if(!finite(deadline))continue;
 const slack=deadline-clock,age=clock-o.acceptedAt;
 // Preserve native priority classes. In balanced mode old orders gain a bounded
 // urgency boost, without claiming a throughput or starvation guarantee.
 const score=policy==='deadline'?slack:slack-Math.min(age*.5,600);
 scores.set(j.id,score);
 }
 return {scores,compare:(a,b)=>a.kind==='retrieve'&&b.kind==='retrieve'?(scores.get(a.id)??Infinity)===(scores.get(b.id)??Infinity)?0:(scores.get(a.id)??Infinity)<(scores.get(b.id)??Infinity)?-1:1:0};
}
function cycles(agents){
 const byId=new Map(agents.map(a=>[a.id,a])),edges=new Map();
 for(const a of agents){const b=byId.get(a.trafficBlocker);if(a!==b&&b&&['agv','lift'].includes(a.kind)&&['agv','lift'].includes(b.kind)&&finite(a.trafficWait)&&a.trafficWait>=10)edges.set(a.id,b.id);}
 const visited=new Set(),out=[];
 for(const start of edges.keys()){
 let v=start;const path=[],index=new Map();
 while(edges.has(v)&&!visited.has(v)&&!index.has(v)){index.set(v,path.length);path.push(v);v=edges.get(v);}
 if(index.has(v))out.push(path.slice(index.get(v)));
 for(const x of path)visited.add(x);
 }
 return out;
}
function snapshot(s,clock){
 const roles=new Map(),jobs=new Map(s.jobs.map(j=>[j.id,j]));
 for(const a of s.agents){const r=roles.get(a.kind)||{kind:a.kind,total:0,assigned:0,idle:0,other:0};r.total++;
 if(a.work!=null&&jobs.get(a.work)?.agentId===a.id)r.assigned++;else if(a.work==null&&!a.manual250&&!a.trafficYield&&!a.chargeMode)r.idle++;else r.other++;roles.set(a.kind,r);}
 const p=rank(s,clock,mode(s)==='native'?'deadline':mode(s));
 const queue=s.jobs.filter(j=>p.scores.has(j.id)).sort(p.compare).slice(0,20).map(j=>({id:j.id,score:p.scores.get(j.id),step:j.step}));
 return {mode:mode(s),roles:[...roles.values()],queue,cycles:cycles(s.agents)};
}
window.DocklineWCS={version:'3.8.0',mode,configure,rank,cycles,snapshot};
function init(){
 const pane=document.getElementById('tasksPane');if(!pane||document.getElementById('dl380WCS'))return;
 const el=(tag,t)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;return n;};
 const root=el('details');root.id='dl380WCS';root.className='dl222-box';
 const select=el('select');select.setAttribute('aria-label','WCS dispatch policy');
 for(const [k,t] of [['native','Native dispatch'],['deadline','Deadline priority'],['balanced','Deadline + order age']]){const o=el('option',t);o.value=k;select.append(o);}
 const body=el('div'),msg=el('p');let identity=null;
 function render(){const q=window.DocklineQA,s=q?.state?.();if(!s)return;const v=snapshot(s,q.gameTimeAbsolute());if(identity!==s){identity=s;select.value=v.mode;msg.textContent='';}
 body.replaceChildren(el('p','Site '+q.currentSiteId()+' · policy '+v.mode),el('h4','Equipment registry'));
 for(const r of v.roles)body.append(el('p',r.kind+' · '+r.total+' installed · '+r.assigned+' assigned · '+r.idle+' unclaimed · '+r.other+' other'));
 body.append(el('h4','Retrieval priority preview'));
 for(const j of v.queue)body.append(el('p','Task #'+j.id+' · leg '+(j.step+1)+' · score '+Math.round(j.score)+' sim s'));
 body.append(el('h4','Traffic wait cycles'));
 for(const c of v.cycles)body.append(el('p','Potential circular wait: '+c.join(' → ')+' → '+c[0]));
 if(!v.cycles.length)body.append(el('p','No sustained reported wait cycle detected.'));
 }
 const apply=el('button','Apply WCS policy');apply.type='button';apply.onclick=()=>{const q=window.DocklineQA;if(!q||q.operationBusy())return;if(configure(q.state(),select.value)){q.persist();msg.textContent='Policy saved.';}render();};
 root.append(el('summary','Warehouse control system'),el('p','Native mode preserves original dispatch. Deadline policies reorder only retrieval jobs within native priority classes. Equipment unclaimed does not mean available. Traffic cycles are diagnostic, not proof of deadlock.'),select,apply,msg,body);
 pane.querySelector('.panehead')?.after(root);root.addEventListener('toggle',()=>{if(root.open)render();});setInterval(()=>{if(root.open)render();},2000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
