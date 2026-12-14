/* Dockline 3.7.3 — opt-in, site-local replenishment orchestration. */
(()=>{'use strict';
const interval=15,historyLimit=100;
const safeSku=k=>typeof k==='string'&&/^[A-Z0-9_-]{1,32}$/.test(k);
const nonnegative=x=>Number.isFinite(x)&&x>=0;
function data(s){
 let d=s.replenishment373;
 if(!d||typeof d!=='object'||Array.isArray(d))d=s.replenishment373={};
 if(!['off','minmax','demand'].includes(d.mode))d.mode='off';
 if(!nonnegative(d.next))d.next=0;
 if(!d.armed||typeof d.armed!=='object'||Array.isArray(d.armed))d.armed={};
 if(!Array.isArray(d.history))d.history=[];
 if(d.history.length>historyLimit)d.history=d.history.slice(-historyLimit);
 return d;
}
function configure(s,mode){if(!['off','minmax','demand'].includes(mode))return false;const d=data(s);d.mode=mode;d.next=0;d.armed={};return true;}
function delay(s,until){if(nonnegative(until)){const d=data(s);d.next=Math.max(d.next,until);}}
function record(s,j,b,event,clock){
 if(!b||!nonnegative(clock)||!['scheduled','completed','cancelled','recovery-hold'].includes(event))return;
 const d=data(s);
 if(d.history.some(x=>x&&x.jobId===j.id&&x.event===event))return;
 d.history.push({jobId:j.id,boxId:b.id,sku:b.sku,qty:b.qty,source:b.location?.rack??null,destination:b.target?.rack??null,event,clock,automatic:j.automatic373===true});
 if(d.history.length>historyLimit)d.history.splice(0,d.history.length-historyLimit);
}
function priorities(s,d){
 const api=window.DocklineSlotting;if(!api)return [];
 const ranked=[];
 for(const k of Object.keys(s.wmsSlotting?.rules||{}).filter(safeSku).sort()){
  const r=api.rule(s,k);if(!r)continue;
  const v=api.report(s,k),demandTarget=d.mode==='demand'?Math.min(r.max,v.demand):0;
  if(v.projected>=r.max)d.armed[k]=false;
  else if(v.projected<r.min)d.armed[k]=true;
  const target=d.armed[k]===true?r.max:demandTarget;
  const gap=target-v.projected;
  if(gap<=0)continue;
  const ids=s.boxes.filter(b=>b.sku===k&&b.status==='stored'&&!b.unknown&&!b.isPickPackage&&!b.target&&b.orderId==null&&b.location?.level>2&&Number.isSafeInteger(b.qty)&&b.qty>0&&b.qty<=gap&&!s.jobs.some(j=>j.boxId===b.id)).sort((a,b)=>b.qty-a.qty||a.id-b.id).map(b=>b.id);
  if(ids.length)ranked.push({sku:k,ids,gap,priority:v.projected<r.min?0:1,shortage:Math.max(0,r.min-v.projected),demandGap:Math.max(0,demandTarget-v.projected)});
 }
 return ranked.sort((a,b)=>a.priority-b.priority||b.shortage-a.shortage||b.demandGap-a.demandGap||b.gap-a.gap||a.sku.localeCompare(b.sku));
}
function tick(s,clock,start){
 if(!s.replenishment373||!nonnegative(clock))return false;
 const d=data(s);if(d.mode==='off'||clock+1e-7<d.next)return false;
 d.next=clock+interval;
 if(s.jobs.some(j=>j.kind==='relocate372'))return false;
 const ranked=priorities(s,d);let attempts=0;
 // Bound attempts per scan. Rotate unsuccessful scans to avoid repeatedly probing an identical prefix.
 const requests=[];
 for(const row of ranked)for(const id of row.ids){const b=s.boxes.find(x=>x.id===id);if(!b)continue;for(const k of Object.keys(s.racks))if(k!==b.location.rack)for(const l of [1,2])for(const c of [2,3,4])requests.push([id,k,l,c]);if(requests.length>=4096)break;}
 if(!requests.length){d.cursor=0;d.last='No eligible whole-carton demand';return false;}
 const offset=Number.isSafeInteger(d.cursor)&&d.cursor>=0?d.cursor%requests.length:0;
 for(;attempts<Math.min(96,requests.length);attempts++){const args=requests[(offset+attempts)%requests.length];if(start(...args)){d.cursor=0;d.last='Scheduled carton #'+args[0];return true;}}
 d.cursor=(offset+attempts)%requests.length;d.last='No eligible reachable slot in current scan';return false;
}
function inspect(s,clock){
 const d=s.replenishment373,j=s.jobs.find(j=>j.kind==='relocate372');
 const a=j&&s.agents.find(a=>a.id===j.agentId&&a.work===j.id);
 const elapsed=j&&nonnegative(j.lastProgress373)&&nonnegative(clock)?Math.max(0,clock-j.lastProgress373):null;
 return {mode:d?.mode||'off',last:d?.last||'',active:j?{id:j.id,boxId:j.boxId,step:j.step,agent:j.agentId,hold:j.recoveryHold373===true,stalled:elapsed!==null&&elapsed>=60,phase:a?.phase||'queued',elapsed}:null,history:Array.isArray(d?.history)?d.history.slice(-12).reverse():[]};
}
window.DocklineReplenishment={version:'3.7.3',configure,delay,record,priorities,tick,inspect};
function init(){
 const pane=document.getElementById('storagePane');if(!pane||document.getElementById('dl373Replenishment'))return;
 const el=(tag,t)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;return n;};
 const root=el('details');root.id='dl373Replenishment';root.className='dl222-box';
 const mode=el('select');mode.setAttribute('aria-label','Replenishment mode');
 for(const [k,t] of [['off','Manual only'],['minmax','Automatic min-max'],['demand','Min-max + offer demand']]){const o=el('option',t);o.value=k;mode.append(o);}
 const body=el('div'),msg=el('p');let site=null;
 const refresh=()=>{const q=window.DocklineQA,s=q?.state?.();if(!s)return;const v=inspect(s,q.gameTimeAbsolute());if(site!==s){site=s;mode.value=v.mode;}
 body.replaceChildren(el('p','Current policy: '+v.mode+' · '+v.last));
 if(v.active){const a=v.active;body.append(el('p','Job #'+a.id+' · leg '+(a.step+1)+' · '+a.phase+(a.hold?' · RECOVERY HOLD (cargo custody uncertain)':a.stalled?' · NO LEG PROGRESS FOR 12+ GAME MINUTES':'')));}
 else body.append(el('p','No active relocation'));
 for(const h of v.history)if(h)body.append(el('p','#'+h.jobId+' · '+h.sku+' '+h.qty+' · '+h.event+' · '+(h.automatic?'auto':'manual')+' · '+h.source+' → '+h.destination));
 };
 function button(t,fn){const b=el('button',t);b.type='button';b.onclick=()=>{const q=window.DocklineQA;if(!q||q.operationBusy())return;fn(q);refresh();};return b;}
 root.append(el('summary','Automatic replenishment & history'),el('p','Opt-in per warehouse. One physical job at a time; min-max refills toward maximum, offer demand uses largest individual alternative offer, capped at maximum. No automatic purchases. Stalled cargo remains reserved.'),mode,button('Apply policy',q=>{configure(q.state(),mode.value);q.persist();msg.textContent='Policy saved.';}),button('Cancel untouched queued move',q=>{const j=q.state().jobs.find(x=>x.kind==='relocate372');msg.textContent=j&&q.cancelRelocation373(j.id)?'Cancelled; source restored.':'Only never-assigned step-zero moves can be cancelled.';}),msg,body);
 pane.querySelector('.panehead')?.after(root);root.addEventListener('toggle',()=>{if(root.open)refresh();});setInterval(()=>{if(root.open)refresh();},1500);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
