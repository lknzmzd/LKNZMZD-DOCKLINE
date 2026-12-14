/* Dockline 3.7.2 — reserve-to-forward native relocation workstation. */
(()=>{'use strict';
function candidates(s,sku){
 const api=window.DocklineSlotting,r=api?.rule(s,sku);
 if(!r)return {reason:'No SKU policy',ids:[]};
 if(s.jobs.some(j=>j.kind==='relocate372'))return {reason:'Relocation already active',ids:[]};
 const v=api.stock(s,sku),gap=r.max-v.projected;
 if(v.projected>=r.min)return {reason:'Minimum satisfied',ids:[]};
 const ids=s.boxes.filter(b=>b.sku===sku&&b.status==='stored'&&!b.unknown&&!b.isPickPackage&&!b.target&&b.orderId==null&&b.location?.level>2&&Number.isSafeInteger(b.qty)&&b.qty>0&&b.qty<=gap&&!s.jobs.some(j=>j.boxId===b.id)).sort((a,b)=>b.qty-a.qty||a.id-b.id).map(b=>b.id);
 return {reason:ids.length?'Ready':'No eligible whole reserve carton',ids};
}
function request(q,sku){
 if(q.operationBusy?.())return {ok:false,reason:'Warehouse busy'};
 const s=q.state(),p=candidates(s,sku);
 for(const id of p.ids){
  const b=s.boxes.find(x=>x.id===id);
  for(const k of Object.keys(s.racks)){
   if(k===b.location.rack)continue;
   for(const l of [1,2])for(const c of [2,3,4]){
    if(q.startRelocation372(id,k,l,c))return {ok:true,id,rack:k,level:l,column:c};
   }
  }
 }
 return {ok:false,reason:p.ids.length?'No reachable free forward slot with both caches clear':p.reason};
}
window.DocklineRelocation={version:'3.7.2',candidates,request};
function init(){
 const pane=document.getElementById('storagePane');if(!pane||document.getElementById('dl372Relocation'))return;
 const el=(tag,t)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;return n;};
 const root=el('details');root.id='dl372Relocation';root.className='dl222-box';
 const sku=el('input');sku.placeholder='Configured SKU, e.g. APP';sku.setAttribute('aria-label','Replenishment SKU');
 const msg=el('p'),body=el('div'),refresh=()=>{
  const q=window.DocklineQA,s=q?.state?.();if(!s)return;
  body.replaceChildren();const active=s.jobs.find(j=>j.kind==='relocate372');
  if(active){const b=s.boxes.find(x=>x.id===active.boxId);body.append(el('p','Carton #'+active.boxId+' · '+(b?.sku||'?')+' · '+['Reserved / lower','Transfer','Putaway'][active.step]+' · '+(active.agentId==null?'Queued':'Agent #'+active.agentId)+' · '+(b?.location?.rack||'?')+' → '+(b?.target?.rack||'?')));}
  else body.append(el('p','No active relocation'));
 };
 const b=el('button','Request reserve replenishment');b.type='button';b.onclick=()=>{try{const r=request(window.DocklineQA,sku.value.trim().toUpperCase());msg.textContent=r.ok?'Carton #'+r.id+' scheduled to '+r.rack+' / L'+r.level:r.reason;refresh();}catch(e){msg.textContent=String(e.message||e);}};
 root.append(el('summary','Physical reserve replenishment'),el('p','One whole carton per warehouse; different base racks only. Requires configured SKU below minimum, reachable forward address and native transport. No stock or cash is created.'),sku,b,msg,body);
 pane.querySelector('.panehead')?.after(root);root.addEventListener('toggle',()=>{if(root.open)refresh();});setInterval(()=>{if(root.open)refresh();},1500);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
