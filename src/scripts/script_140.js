/* Dockline 3.6.8 — fixed game-time observation windows, native event telemetry. */
(()=>{'use strict';
const HOUR=300,SAMPLE=5,VERSION='3.6.8',HUMANS=new Set(['worker','picker','packer']);
const finite=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
const count=n=>Number.isSafeInteger(n)&&n>=0;
const ratio=(a,b)=>b>0?a/b:null;
function fingerprint(data){let h=2166136261;for(let i=0;i<data.length;i++){h^=data.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0).toString(16).padStart(8,'0');}
function config(s){
 const racks=Object.entries(s.racks||{}).sort(([a],[b])=>a.localeCompare(b)).map(([k,r])=>[k,r.levels]);
 const agents=(s.agents||[]).map(a=>[String(a.id),a.kind,a.stationKey??null,a.homeDock??null,a.human?.shift??null,a.human?.overtime??false,a.human?.focus??null,a.human?.skills??null]).sort((a,b)=>a[0].localeCompare(b[0]));
 const data=JSON.stringify([s.w,s.h,s.grid,racks,agents,s.robotTarget,s.putawayMode,s.automation?.mode,s.automation?.enabled]);
 return fingerprint(data);
}
function sample(s,storage,maintenance){
 const jobs=s.jobs||[],agents=s.agents||[],byId=new Map(jobs.map(j=>[String(j.id),j])),owned=new Set();
 const assigned=a=>{const j=a.work==null?null:byId.get(String(a.work));return !!j&&j.agentId!=null&&String(j.agentId)===String(a.id);};
 for(const a of agents)if(assigned(a))owned.add(String(a.work));
 const agvs=agents.filter(a=>a.kind==='agv'),humans=agents.filter(a=>HUMANS.has(a.kind));
 const m=maintenance?.counts,known=m&&['failed','repairing','due','watch','healthy'].every(k=>count(m[k]))?m.failed+m.repairing+m.due+m.watch+m.healthy:null;
 return {jobs:jobs.length,unclaimed:jobs.filter(j=>!owned.has(String(j.id))&&j.conveyorActive!==true&&j.beltActive!==true).length,agvs:agvs.length,assignedAgvs:agvs.filter(assigned).length,agvWaiting:agvs.filter(a=>finite(a.trafficWait)&&a.trafficWait>0).length,humans:humans.length,assignedHumans:humans.filter(assigned).length,knownAssets:known,unavailableAssets:known==null?null:m.failed+m.repairing,slots:finite(storage?.total)&&finite(storage?.occupied)&&storage.occupied<=storage.total?storage.total:null,occupied:finite(storage?.total)&&finite(storage?.occupied)&&storage.occupied<=storage.total?storage.occupied:null};
}
const metricKeys=['jobs','unclaimed','agvs','assignedAgvs','agvWaiting','humans','assignedHumans','knownAssets','unavailableAssets','slots','occupied'];
function createRecorder({collect=sample}={}){
 let run=null,identity=null,tick=null,held=null,nextSample=0;
 function active(){return !!run&&['warmup','measuring'].includes(run.status);}
 function invalidate(reason){if(active()){run.status='invalid';run.reason=reason;}tick=null;}
 function start({site,state,clock,hours,warmupHours=0,label='',replication='',routing='optimized'}){
  if(active()||!state||!finite(clock)||!finite(hours)||hours*HOUR<1||hours>24||!finite(warmupHours)||warmupHours>24||!['optimized','native'].includes(routing))return false;
  identity=state;tick=null;held=null;nextSample=0;
  run={schema:1,version:VERSION,gameRelease:document.title?.match(/^Dockline v(\d+\.\d+\.\d+)/)?.[1]||VERSION,routing,site:String(site),label:String(label).slice(0,100),replication:String(replication).slice(0,100),status:warmupHours>0?'warmup':'measuring',reason:null,initialClock:clock,initialSeed:state.seed??null,maintenanceSeed:state.maintenance?.seed??null,initialScenario:fingerprint(JSON.stringify(state)),initialConfig:config(state),endConfig:null,measureConfig:null,requestedHours:hours,warmupHours,startClock:warmupHours>0?null:clock,endClock:null,expectedClock:clock,elapsed:0,samples:0,counts:{inboundCartons:0,basePutawayCartons:0,outboundLoads:0,transferLoads:0,customerItemUnits:0,customerLegacyCartons:0,customerOrdersLoaded:0,cycleOrders:0,cycleSeconds:0},integrals:Object.fromEntries(metricKeys.map(k=>[k,0])),coverage:Object.fromEntries(metricKeys.map(k=>[k,0]))};
  if(run.status==='measuring')run.measureConfig=run.initialConfig;
  return true;
 }
 function before(site,s,clock,dt,read){
  if(!active()||String(site)!==run.site)return false;
  if(s!==identity||tick||!finite(clock)||!finite(dt)||dt<=0||dt>.150001||Math.abs(clock-run.expectedClock)>1e-4){invalidate('clock-or-state-discontinuity');return false;}
  if(run.status==='warmup'&&clock-run.initialClock+1e-7>=run.warmupHours*HOUR){run.status='measuring';run.startClock=clock;run.measureConfig=config(s);}
  const measuring=run.status==='measuring';
  if(measuring&&(!held||clock>=nextSample-1e-7)){
   const data=read?.()||{};held=collect(s,data.storage,data.maintenance);
   nextSample=clock+SAMPLE;run.samples++;
  }
  tick={clock,dt,measuring};return true;
 }
 function event(site,s,type,payload={}){
  if(!active()||String(site)!==run.site)return;
  if(s!==identity||!tick){invalidate('out-of-tick-cargo-event');return;}
  if(!tick.measuring)return;
  const c=run.counts;
  if(type==='inbound'||type==='putaway'){
   if(!count(payload.cartons)){invalidate('invalid-event-count');return;}
   c[type==='inbound'?'inboundCartons':'basePutawayCartons']+=payload.cartons;return;
  }
  if(type!=='outbound'||!count(payload.loads)||!count(payload.units)){invalidate('invalid-event-count');return;}
  c.outboundLoads+=payload.loads;
  if(payload.transfer){c.transferLoads+=payload.loads;return;}
  c[payload.itemPicking?'customerItemUnits':'customerLegacyCartons']+=payload.units;
  if(payload.completed){
   c.customerOrdersLoaded++;
   if(finite(payload.acceptedAt)&&payload.acceptedAt>=run.startClock&&payload.acceptedAt<=tick.clock){
    c.cycleOrders++;c.cycleSeconds+=tick.clock-payload.acceptedAt;
   }
  }
 }
 function after(site,s,clock){
  if(!active()||String(site)!==run.site)return;
  if(s!==identity||!tick||!finite(clock)||Math.abs(clock-tick.clock-tick.dt)>1e-4){invalidate('clock-or-state-discontinuity');return;}
  if(tick.measuring){
   const dt=clock-tick.clock;run.elapsed+=dt;
   for(const k of metricKeys)if(finite(held?.[k])){run.integrals[k]+=held[k]*dt;run.coverage[k]+=dt;}
  }
  run.expectedClock=clock;tick=null;
  if(run.status==='measuring'&&run.elapsed+1e-7>=run.requestedHours*HOUR){
   run.status='complete';run.endClock=clock;run.endConfig=config(s);return true;
  }
 }
 function report(){
  if(!run)return null;
  const r=JSON.parse(JSON.stringify(run)),a=r.integrals,c=r.counts,h=r.elapsed/HOUR;
  const complete=k=>r.elapsed>0&&Math.abs(r.coverage[k]-r.elapsed)<1e-4;
  const mean=k=>complete(k)?ratio(a[k],r.elapsed):null;
  const share=(n,d)=>complete(n)&&complete(d)?ratio(a[n],a[d]):null;
  r.measuredHours=h;r.configEndpointMatch=r.endConfig==null?null:r.initialConfig===r.measureConfig&&r.measureConfig===r.endConfig;
  r.metrics={inboundCartonsPerHour:ratio(c.inboundCartons,h),basePutawayCartonsPerHour:ratio(c.basePutawayCartons,h),outboundLoadsPerHour:ratio(c.outboundLoads,h),customerItemsPerHour:ratio(c.customerItemUnits,h),customerLegacyCartonsPerHour:ratio(c.customerLegacyCartons,h),customerOrdersLoadedPerHour:ratio(c.customerOrdersLoaded,h),meanLoadedOrderCycleHours:ratio(c.cycleSeconds,c.cycleOrders*HOUR),meanJobs:mean('jobs'),meanUnclaimedJobs:mean('unclaimed'),agvAssignmentShare:share('assignedAgvs','agvs'),agvTrafficWaitShare:share('agvWaiting','agvs'),humanAssignmentShare:share('assignedHumans','humans'),knownAssetUnavailableShare:share('unavailableAssets','knownAssets'),baseSlotOccupancyShare:share('occupied','slots')};
  return r;
 }
 return {start,before,event,after,report,active,invalidate,allowOptimizedRouting:(site,s)=>!(active()&&String(site)===run.site&&s===identity&&run.routing==='native'),cancel:()=>invalidate('cancelled')};
}
function comparable(a,b){return !!a&&!!b&&a.status==='complete'&&b.status==='complete'&&a.schema===b.schema&&a.gameRelease===b.gameRelease&&a.site===b.site&&a.requestedHours===b.requestedHours&&a.warmupHours===b.warmupHours&&Math.abs(a.elapsed-b.elapsed)<=.15001;}
function compare(a,b){
 if(!comparable(a,b))return null;
 return Object.fromEntries(Object.keys(b.metrics).map(k=>[k,finite(a.metrics[k])&&finite(b.metrics[k])?b.metrics[k]-a.metrics[k]:null]));
}
const labels={inboundCartonsPerHour:'Inbound cartons unloaded / game h',basePutawayCartonsPerHour:'Base-rack putaway cartons / game h',outboundLoadsPerHour:'Outbound packages/cartons loaded / game h',customerItemsPerHour:'Non-transfer item-order units loaded / game h',customerLegacyCartonsPerHour:'Non-transfer legacy carton units / game h',customerOrdersLoadedPerHour:'Non-transfer orders fully loaded / game h',meanLoadedOrderCycleHours:'Mean accepted-to-loaded cycle (game h)',meanJobs:'Mean open jobs',meanUnclaimedJobs:'Mean unclaimed jobs',agvAssignmentShare:'AGV assignment share',agvTrafficWaitShare:'AGV native traffic-wait share',humanAssignmentShare:'Human assignment share',knownAssetUnavailableShare:'Known asset unavailable share',baseSlotOccupancyShare:'Base-rack slot occupancy'};
const recorder=createRecorder();const history=[];let root,body,button,cancel,exportButton,duration,warmup,label,replication,routing,baseline,last='',stateRef=null;
const el=(tag,val)=>{const n=document.createElement(tag);if(val!=null)n.textContent=String(val);return n;};
function protect(fn){try{return fn();}catch(_){recorder.invalidate('telemetry-error');return false;}}
function before(site,s,clock,dt,readStorage){return protect(()=>recorder.before(site,s,clock,dt,()=>({storage:readStorage?.(),maintenance:window.DocklineV363?.snapshotState?.(s)})));}
function event(site,s,type,payload){return protect(()=>recorder.event(site,s,type,payload));}
function after(site,s,clock){if(!recorder.active())return;return protect(()=>{if(recorder.after(site,s,clock)){history.push(recorder.report());if(history.length>20){history.shift();if(baseline)baseline.value='';}if(baseline)baseline.replaceChildren(new Option('No baseline',''));last='';}});}
function start(opts){
 const q=window.DocklineQA,s=q?.state?.();if(!s)return false;
 const ok=recorder.start({...opts,site:q.currentSiteId(),state:s,clock:q.gameTimeAbsolute()});
 if(ok){stateRef=s;last='';render();}return ok;
}
function checkIdentity(){
 if(!recorder.active())return;
 const q=window.DocklineQA,r=recorder.report();
 if(String(q?.currentSiteId?.())!==r.site||q?.state?.()!==stateRef||Math.abs(q.gameTimeAbsolute()-r.expectedClock)>1e-4)recorder.invalidate('warehouse-or-save-changed');
}
function download(){
 const r=recorder.report();if(!r||r.status!=='complete')return;
 const url=URL.createObjectURL(new Blob([JSON.stringify({report:r,history},null,2)],{type:'application/json'}));
 const a=el('a');a.href=url;a.download='Dockline-benchmark-'+r.site+'-'+r.initialClock.toFixed(0)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function format(k,v){if(v==null)return '—';return k.endsWith('Share')?(v*100).toFixed(2)+'%':v.toFixed(2);}
function render(){
 if(!root)return;
 checkIdentity();const r=recorder.report(),active=recorder.active();
 button.disabled=active;cancel.disabled=!active;exportButton.disabled=r?.status!=='complete';
 for(const c of [duration,warmup,label,replication,routing])c.disabled=active;
 if(!root.open)return;
 const sig=JSON.stringify([r,history.length,baseline.value]);if(sig===last)return;last=sig;
 body.replaceChildren();
 if(!r){body.append(el('p','Choose an observation window, start the benchmark, then run the native simulation.'));return;}
 body.append(el('p',r.status.toUpperCase()+' · '+r.routing+' routing · site '+r.site+' · '+r.measuredHours.toFixed(3)+' / '+r.requestedHours+' game h · '+r.samples+' state samples'+(r.reason?' · '+r.reason:'')));
 if(r.status==='warmup')body.append(el('p','Warm-up: '+((r.expectedClock-r.initialClock)/HOUR).toFixed(3)+' / '+r.warmupHours+' game h'));
 if(r.status==='complete')body.append(el('p','Configuration fingerprints at window endpoints: '+(r.configEndpointMatch?'match (not proof of no intervening changes)':'changed')+' · seed '+(r.initialSeed??'unknown')));
 const selected=history[Number(baseline.value)],delta=selected&&baseline.value!==''?compare(selected,r):null;
 const dl=el('dl');dl.style.cssText='display:grid;grid-template-columns:minmax(0,1fr) auto;gap:5px 12px';
 for(const [k,v] of Object.entries(r.metrics)){const d=el('dd',format(k,v)+(delta&&delta[k]!=null?' (Δ '+format(k,delta[k])+')':''));d.style.cssText='margin:0;text-align:right;font-weight:700';dl.append(el('dt',labels[k]),d);}
 body.append(dl,el('small','Cycle sample: '+r.counts.cycleOrders+' completed orders accepted inside this window. Transfer loads: '+r.counts.transferLoads+'. Counts are native physical events; shares use 5 simulated-second left-held samples. No delivery, steady-state, ROI or causality claim. Native baseline disables only the v3.6.1 tie-break while this site benchmark runs.'));
 if(selected&&baseline.value!==''&&!delta)body.append(el('p','Baseline comparison unavailable: complete runs must share site, requested duration and warm-up.'));
 if(baseline.options.length!==history.length+1){const chosen=baseline.value;baseline.replaceChildren(new Option('No baseline',''));history.forEach((v,i)=>baseline.append(new Option((v.label||'Run '+(i+1))+' · '+v.replication+' · site '+v.site+' · '+v.requestedHours+'h',String(i))));baseline.value=[...baseline.options].some(o=>o.value===chosen)?chosen:'';}
}
function init(){
 const pane=document.getElementById('tasksPane');if(!pane||document.getElementById('dl368Benchmark'))return;
 root=el('details');root.id='dl368Benchmark';root.className='dl222-box';const summary=el('summary','Performance benchmarking');summary.style.cursor='pointer';
 const controls=el('div');controls.style.cssText='display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:8px 0';
 const select=(title,opts)=>{const l=el('label',title+' '),s=el('select');for(const [v,n] of opts)s.append(new Option(n,v));l.append(s);controls.append(l);return s;};
 duration=select('Measurement',[['0.25','15 game min'],['1','1 game h'],['4','4 game h'],['8','8 game h']]);duration.value='1';
 warmup=select('Warm-up',[['0','None'],['0.25','15 game min'],['1','1 game h'],['2','2 game h']]);
 label=el('input');label.placeholder='Scenario label';label.setAttribute('aria-label','Scenario label');label.maxLength=100;
 replication=el('input');replication.placeholder='Replication ID';replication.setAttribute('aria-label','Replication ID');replication.maxLength=100;
 routing=select('AGV routing',[['optimized','Current congestion-aware'],['native','Native shortest path (A/B baseline)']]);controls.append(label,replication);
 button=el('button','Start benchmark');button.type='button';button.onclick=()=>start({hours:Number(duration.value),warmupHours:Number(warmup.value),label:label.value,replication:replication.value,routing:routing.value});
 cancel=el('button','Cancel');cancel.type='button';cancel.onclick=()=>{recorder.cancel();render();};
 exportButton=el('button','Export JSON');exportButton.type='button';exportButton.onclick=download;
 baseline=select('Compare with',[['','No baseline']]);baseline.onchange=()=>{last='';render();};
 controls.append(button,cancel,exportButton);body=el('div');root.append(summary,controls,body);pane.querySelector('.panehead')?.after(root);
 root.addEventListener('toggle',render);document.getElementById('saveFile')?.addEventListener('change',()=>{recorder.invalidate('save-import');render();},{capture:true});
 setInterval(render,700);render();
}
window.DocklineV368={version:VERSION,createRecorder,sample,compare,comparable,config,start,before,event,after,report:()=>recorder.report(),history:()=>JSON.parse(JSON.stringify(history)),allowOptimizedRouting:recorder.allowOptimizedRouting,cancel:()=>recorder.cancel()};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
