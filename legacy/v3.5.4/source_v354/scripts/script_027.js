
/* Dockline v6.43 — physical yard operations. Shipment manifest is the single cargo owner.
   Optional on legacy rail terminals: no retroactive charges or re-booking of older journeys. */
(()=>{'use strict';
const N=window.DocklineNationalRail,G=()=>window.DocklineGlobal,W=()=>window.DocklineWorld,Q=()=>window.DocklineQA,M=()=>window.DocklineMaritime,F=()=>window.DocklineFinance;
if(!N)return;
const COST={yard:36000,crane:18800,shunter:24000,storage:11500,loading:13500,sorting:14500};
const fmt=n=>'€'+Math.round(+n||0).toLocaleString('en-US');
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const persist=()=>Q()?.persist?.();
const now=()=>W()?.read()?.hours||0;
const day=()=>Math.floor(now()/24)+1;
function st(){const s=N.state();if(!s)return null;s.yards=s.yards&&typeof s.yards==='object'&&!Array.isArray(s.yards)?s.yards:{};s.yardLog=Array.isArray(s.yardLog)?s.yardLog:[];s.yardVersion=1;return s;}
function log(msg){const s=st();s.yardLog.unshift({day:day(),text:String(msg).slice(0,150)});s.yardLog=s.yardLog.slice(0,28);}
function sites(){return N.terminals().filter(t=>t.id!=='port');}
function yard(siteId){const y=st()?.yards[String(siteId)]||null;if(y){y.shunterAssets=Array.isArray(y.shunterAssets)?y.shunterAssets:[];while(y.shunterAssets.length<y.shunters){const id=y.shunterAssets.length+1;y.shunterAssets.push({id,label:`YS-${String(siteId)}-${String(id).padStart(2,'0')}`,condition:100});}}return y;}
function active(){return (G()?.state()?.shipments||[]).filter(j=>!['cancelled','failed','delivered'].includes(j.status)&&j.inland?.mode==='national');}
function tasks(id){return active().filter(j=>j.inland?.yard?.siteId===String(id)&&!j.inland.yard.finished);}
function idleWagon(wagonId){return !active().some(j=>j.inland?.network?.wagonIds?.includes(+wagonId)&&['moving','queue','loading','unloading'].includes(j.inland.network.stage));}
function bookCost(v,label,type='capex'){if(type==='capex'&&F()?.canInvest?.()===false)return false;return !!G()?.charge?.(v,type,`Rail yard: ${label}`);}
function build(siteId,kind){const t=N.terminal(siteId),s=st();if(!t||t.id==='port'||!s.terminals.includes(+siteId))return {ok:false,reason:'Commission a warehouse railway terminal first'};
 if(!COST[kind])return {ok:false,reason:'Unknown rail-yard equipment'};
 const id=String(siteId),y=yard(id);if(kind==='yard'&&y)return {ok:false,reason:'Yard already commissioned at this terminal'};if(kind!=='yard'&&!y)return {ok:false,reason:'Build the shunting yard first'};
 if(kind==='crane'&&y.cranes>=3||kind==='shunter'&&y.shunters>=3||kind==='storage'&&y.storage>=4||kind==='loading'&&y.loading>=3||kind==='sorting'&&y.sorting)return {ok:false,reason:'Maximum equipment has been reached'};
 const cost=COST[kind];if(!bookCost(cost,`${kind} at ${t.name}`))return {ok:false,reason:`Need ${fmt(cost)} company cash`};
 if(kind==='yard')s.yards[id]={id,commissionedAt:now(),cranes:0,shunters:0,storage:1,loading:1,sorting:false,completed:0,handled:0,operatingCosts:0,moves:[],nextMove:1,inspection:'',visualPhase:'idle'};
 else if(kind==='crane')y.cranes++;else if(kind==='shunter'){y.shunters++;yard(id);}else if(kind==='storage')y.storage++;else if(kind==='loading')y.loading++;else if(kind==='sorting')y.sorting=true;
 s.spent+=cost;log(`${t.name}: commissioned ${kind} (${fmt(cost)})`);persist();return {ok:true,cost};}
function ensureCargo(j,stage){const list=M()?.ensure?.(j)||[];const loc=N.terminal(j.siteId)?.name||'Regional rail terminal';
 for(const c of list){const place=`${loc} · ${stage}`;if(c.location===place&&c.status==='yard')continue;c.location=place;c.status='yard';c.history=Array.isArray(c.history)?c.history:[];c.history.push({day:day(),location:place,status:'yard'});c.history=c.history.slice(-16);}}
function makeJob(j,direction){const siteId=String(j.siteId),y=yard(siteId);if(!y)return null;const count=Math.max(1,Math.ceil((+j.qty||1)/(j.mode==='air'?5:10)));
 const job={siteId,direction,phase:direction==='export'?'waiting':'awaiting_train',remaining:0,containerCount:count,handled:0,finished:false,costCharged:false,startedAt:now(),log:[],shunterId:null};
 j.inland.yard=job;log(`Manifest #${j.id}: ${direction} allocated to ${N.terminal(siteId)?.name} yard`);return job;}
function resources(j,stage){const y=yard(j.siteId);if(!y)return false;
 const other=tasks(j.siteId).filter(o=>o.id!==j.id&&['shunting','crane'].includes(o.inland.yard.phase));
 if(stage==='shunting')return y.shunters>other.filter(o=>o.inland.yard.phase==='shunting').length;
 if(stage==='crane')return y.cranes>other.filter(o=>o.inland.yard.phase==='crane').length;
 return true;}
function berth(j){const y=yard(j.siteId);if(!y)return false;const other=tasks(j.siteId).filter(o=>o.id!==j.id&&['shunting','crane','crane_wait'].includes(o.inland.yard.phase));return other.length<y.loading;}
function queue(j){const b=j.inland.yard;if(b.phase!=='waiting')return false;const y=yard(j.siteId);
 if(!y||y.cranes<1||y.shunters<1)return false;
 if(!berth(j)||!resources(j,'shunting'))return false;
 if(!b.costCharged){const cost=110+18*b.containerCount;
 if(!bookCost(cost,`manifest #${j.id} yard handling`,'service'))return false;
 y.operatingCosts+=cost;b.costCharged=true;}
 b.phase='shunting';b.remaining=28+5*Math.min(8,b.containerCount);b.shunterId=y.shunterAssets.find(x=>!tasks(j.siteId).some(o=>o.id!==j.id&&o.inland.yard.phase==='shunting'&&o.inland.yard.shunterId===x.id))?.id||1;ensureCargo(j,'shunting arrival track');log(`Manifest #${j.id}: yard shunter assigned`);return true;}
function advanceYard(j,dt){const b=j.inland?.yard;if(!b||b.finished)return true;let left=Math.max(0,Math.min(3600,+dt||0)),iterations=0;const y=yard(b.siteId);if(!y)return true;
 while(left>0&&iterations++<12){
  if(b.phase==='awaiting_train')return false;
  if(b.phase==='waiting'){if(!queue(j)){y.visualPhase='queue';return false;}continue;}
  if(b.phase==='shunting'){
   const used=Math.min(left,Math.max(0,b.remaining));left-=used;b.remaining=Math.max(0,b.remaining-used);y.visualPhase='shunting';ensureCargo(j,'shunting and train assembly');if(b.remaining>0)return false;
   const shunter=y.shunterAssets.find(x=>x.id===b.shunterId);if(shunter)shunter.condition=Math.max(25,shunter.condition-0.15);b.phase='crane_wait';continue;
  }
  if(b.phase==='crane_wait'){
   if(!resources(j,'crane'))return false;
   b.phase='crane';b.remaining=Math.max(10,23-y.cranes*3);ensureCargo(j,'gantry loading siding');continue;
  }
  if(b.phase==='crane'){
   const used=Math.min(left,Math.max(0,b.remaining));left-=used;b.remaining=Math.max(0,b.remaining-used);y.visualPhase='crane';if(b.remaining>0)return false;
   b.handled++;y.handled++;ensureCargo(j,`${b.direction==='export'?'loading':'unloading'} container ${b.handled}/${b.containerCount}`);
   if(b.handled<b.containerCount){b.remaining=Math.max(10,23-y.cranes*3);continue;}
   b.phase='ready';b.remaining=12;continue;
  }
  if(b.phase==='ready'){
   const used=Math.min(left,Math.max(0,b.remaining));left-=used;b.remaining=Math.max(0,b.remaining-used);if(b.remaining>0)return false;
   b.finished=true;b.phase='complete';y.completed++;y.visualPhase='idle';log(`Manifest #${j.id}: ${b.containerCount} containers processed, ${b.direction==='export'?'train assembled':'wagon set unloaded'}`);persist();return true;
  }
  return false;
 }
 return b.finished;
}
// Keep physical manifest lifecycle authoritative; a yard is extra handling time, never a second shipment.
const origRegister=N.register,origInbound=N.startInbound,origAdvance=N.advance,origTick=N.tick,origPanel=N.panel,origBind=N.bind,origDraw=N.draw;
N.register=function(j){const result=origRegister(j);if(result!==false&&j.kind==='export'&&yard(j.siteId))makeJob(j,'export');return result;};
N.startInbound=function(j){const result=origInbound(j);if(result&&yard(j.siteId))makeJob(j,'import');return result;};
N.advance=function(j,dt){const b=j.inland?.yard;
 if(b&&b.direction==='export'&&!b.finished){advanceYard(j,dt);return false;}
 if(b&&b.direction==='import'&&!b.finished&&b.phase!=='awaiting_train'){if(advanceYard(j,dt)){j.inland.completed=true;return true;}return false;}
 const result=origAdvance(j,dt);
 if(b&&b.direction==='import'&&result&&!b.finished){j.inland.completed=false;b.phase='waiting';b.remaining=0;ensureCargo(j,'arrival sorting sidings');return false;}
 return result;};
function moveWagon(siteId,wagonId,target){const y=yard(siteId),s=st(),v=s?.wagonAssets.find(x=>x.id===+wagonId);if(!y||!y.sorting||!y.shunters)return {ok:false,reason:'Build sorting tracks and a yard shunter first'};
 if(!v)return {ok:false,reason:'Unknown wagon'};
 if(!idleWagon(v.id)||s.couplingJobs.some(x=>x.wagonId===v.id)||y.moves.some(x=>x.wagonId===v.id))return {ok:false,reason:'Wagon is busy on a train or in a shunting operation'};
 if(target!=='storage'&&!s.locomotives.some(l=>l.id===+target))return {ok:false,reason:'Select an existing locomotive'};
 if(target==='storage'&&st().wagonAssets.filter(x=>x.yardTrack===`Yard ${siteId} storage`).length+y.moves.filter(m=>m.target==='storage').length>=y.storage*4)return {ok:false,reason:'Storage tracks are full'};
 if(!bookCost(320,`wagon ${v.label} sorting`,'service'))return {ok:false,reason:'Need €320 for wagon shunting'};
 y.operatingCosts+=320;const job={id:y.nextMove++,wagonId:v.id,target,remaining:55,from:v.assignedLoco||'storage'};y.moves.push(job);log(`Wagon ${v.label}: scheduled sorting into ${target==='storage'?'storage siding':'locomotive R'+target}`);persist();return {ok:true,id:job.id};}
function tick(dt){const s=st(),delta=Math.max(0,Math.min(900,+dt||0));if(!s)return;let changed=false;
 for(const y of Object.values(s.yards))for(const m of [...y.moves]){m.remaining=Math.max(0,m.remaining-delta);if(m.remaining!==0)continue;
  const v=s.wagonAssets.find(x=>x.id===m.wagonId);if(v&&idleWagon(v.id)){v.assignedLoco=m.target==='storage'?null:+m.target;v.yardTrack=m.target==='storage'?`Yard ${y.id} storage`:`Yard ${y.id} departure`;log(`${v.label} sorted to ${v.yardTrack}`);}y.moves.splice(y.moves.indexOf(m),1);changed=true;}
 if(changed)persist();}
N.tick=function(dt){origTick(dt);tick(dt);};
function metrics(siteId){const y=yard(siteId),all=tasks(siteId),inUse=all.filter(j=>['shunting','crane'].includes(j.inland.yard.phase));return {yard:y,waiting:all.filter(j=>['waiting','crane_wait'].includes(j.inland.yard.phase)).length,loading:inUse.length,cranes:all.filter(j=>j.inland.yard.phase==='crane').length,shunters:all.filter(j=>j.inland.yard.phase==='shunting').length,traffic:all.length};}
const selectedSite=()=>{const s=st(),sitesArr=sites();const id=String(s.yardSelected||sitesArr[0]?.id||'');if(!sitesArr.some(t=>String(t.id)===id))s.yardSelected=sitesArr[0]?.id||'';return String(s.yardSelected||id);};
function choose(id){if(!sites().some(t=>String(t.id)===String(id)))return false;st().yardSelected=String(id);persist();return true;}
function panel(){const all=sites(),id=selectedSite(),y=yard(id),m=metrics(id),s=st(),t=N.terminal(id),v=s.wagonAssets||[];
 return `<section class="world-card rail-yard" id="railYardPanel"><div class="yard-heading"><div><h3>🏗 Rail Yards & Freight Terminals · v6.43</h3><p>Working container gantries, shunters, sorting tracks and busy loading sidings. Every handled container belongs to an existing freight manifest.</p></div><span class="yard-live">YARD CONTROL ONLINE</span></div>
 <label for="yardSite">Operating railway terminal</label><select id="yardSite">${all.map(x=>`<option value="${x.id}" ${String(x.id)===id?'selected':''}>${esc(x.name)}</option>`).join('')}</select>
 <canvas id="yardScene" width="900" height="344" aria-label="Animated freight yard with locomotives, tracks, gantry crane, stacked containers and working wagon movements"></canvas><button type="button" id="yardExpand">⛶ Open cinematic freight yard</button>
 <div class="yard-metrics"><div><b>${m.traffic}</b><small>Open yard manifests</small></div><div><b>${m.loading}/${y?.loading||0}</b><small>Loading sidings</small></div><div><b>${m.cranes}/${y?.cranes||0}</b><small>Operating cranes</small></div><div><b>${m.shunters}/${y?.shunters||0}</b><small>Shunting engines</small></div></div>
 ${!all.length?'<p class="statement-note">Commission a warehouse railway terminal using the National Railway controls first.</p>':!y?`<button type="button" id="yardBuild" ${all.length?'':'disabled'}>Construct shunting yard · ${fmt(COST.yard)}</button><p class="statement-note">Includes one loading siding and one wagon storage track. Buy a gantry crane and yard locomotive to process newly booked trains.</p>`:
 `<div class="yard-summary"><div><span>Storage tracks</span><strong>${y.storage} · ${y.storage*4} wagon spaces</strong></div><div><span>Gantry crane operations</span><strong>${y.handled} cargo units handled</strong></div><div><span>Completed yard services</span><strong>${y.completed}</strong></div><div><span>Handling expenditure</span><strong>${fmt(y.operatingCosts)}</strong></div></div>
 <h4>Rail-yard construction & rolling stock</h4><div class="yard-purchases">
 ${[['crane','Gantry crane',y.cranes,3],['shunter','Automated shunting locomotive',y.shunters,3],['storage','Storage siding',y.storage,4],['loading','Container-loading siding',y.loading,3],['sorting','Wagon sorting track',Number(y.sorting),1]].map(([type,name,count,max])=>`<button type="button" data-yard-buy="${type}" ${count>=max?'disabled':''}>${name} · ${fmt(COST[type])}<small>${count} / ${max} built</small></button>`).join('')}
 </div><h4>Yard locomotives, wagon sorting & train assembly</h4><div class="yard-roster">${y.shunterAssets.map(sh=>`<span>🚂 ${esc(sh.label)} · ${Math.round(sh.condition)}% condition</span>`).join('')||'<span>No yard shunting locomotive purchased</span>'}</div><div class="yard-sorting"><label for="yardWagon">Wagon</label><select id="yardWagon">${v.map(w=>`<option value="${w.id}">${esc(w.label)} · ${w.assignedLoco?'R'+w.assignedLoco:'storage'}</option>`).join('')}</select><label for="yardTarget">Destination track</label><select id="yardTarget"><option value="storage">Wagon storage siding</option>${s.locomotives.map(l=>`<option value="${l.id}">Assemble with ${esc(l.label)}</option>`).join('')}</select><button type="button" id="yardSort" ${y.sorting&&y.shunters&&v.length?'':'disabled'}>Sort wagon with shunter · €320</button></div>
 <h4>Platform & siding occupancy</h4>${tasks(id).map(j=>`<div class="world-bar"><span>#${j.id} · ${esc(j.kind)} · ${esc(j.sku)} × ${j.qty}<small style="display:block">${esc(j.inland.yard.phase)} · ${j.inland.yard.handled}/${j.inland.yard.containerCount} cargo units</small></span><b>${j.inland.yard.phase==='crane'?'CRANE':j.inland.yard.phase==='shunting'?'SHUNTING':'QUEUED'}</b></div>`).join('')||'<p class="statement-note">No yard jobs currently queued. Book national rail freight to this terminal to see loading and shunting.</p>'}
 ${y.moves.map(v=>`<div class="world-bar"><span>Wagon ${v.wagonId} → ${esc(v.target)} </span><b>${Math.ceil(v.remaining)}s</b></div>`).join('')}
 <p class="statement-note">Yard services apply to new rail manifests after the yard is built. Existing trains continue unchanged. Cargo is never copied into a second inventory ledger.</p>`}
 <h4>Latest yard activity</h4>${s.yardLog.slice(0,5).map(x=>`<p class="global-log">Day ${x.day} · ${esc(x.text)}</p>`).join('')||'<p class="statement-note">No yard activity recorded yet.</p>'}</section>`;}
function scene(canvas,id){if(!canvas||!canvas.isConnected)return;const ctx=canvas.getContext('2d');if(!ctx)return;const w=900,h=344,t=performance.now()/1000,y=yard(id),jobs=tasks(id),cur=jobs[0]?.inland?.yard;
 ctx.clearRect(0,0,w,h);const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#0c2534');g.addColorStop(1,'#172b31');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 // Terminal hall, paved yard and track geometry.
 ctx.fillStyle='#29434a';ctx.fillRect(25,55,850,260);ctx.fillStyle='#172f38';ctx.fillRect(34,70,190,95);ctx.fillStyle='#37565c';ctx.fillRect(40,77,178,8);ctx.fillStyle='#d0dfd7';ctx.font='bold 14px system-ui';ctx.fillText('LOCOMOTIVE DEPOT',49,107);ctx.fillStyle='#a8d4c7';ctx.font='12px system-ui';ctx.fillText(y?'SERVICING • ACTIVE':'NOT BUILT',49,130);
 for(let row=0;row<4;row++){const yy=177+row*39;ctx.fillStyle='#927f69';for(let x=30;x<872;x+=20)ctx.fillRect(x,yy-10,7,25);ctx.strokeStyle='#bbcbd0';ctx.lineWidth=3;for(const off of [-6,6]){ctx.beginPath();ctx.moveTo(20,yy+off);ctx.lineTo(882,yy+off);ctx.stroke();}}
 // Gantry spans real loading siding; hook moves with progress.
 const craneX=430+Math.sin(t*.65)*45;ctx.strokeStyle='#82cee3';ctx.lineWidth=8;ctx.strokeRect(335,44,235,158);ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(320,55);ctx.lineTo(580,55);ctx.stroke();ctx.strokeStyle='#c8dce1';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(craneX,55);ctx.lineTo(craneX,100+(cur?.phase==='crane'?Math.sin(t*2)*16:0));ctx.stroke();ctx.fillStyle='#f2c77e';ctx.fillRect(craneX-18,97+(cur?.phase==='crane'?Math.sin(t*2)*16:0),36,8);
 // Container yard stacks; depict exactly the manifest container count where possible.
 const maxStacks=Math.min(12,jobs.reduce((sum,j)=>sum+j.inland.yard.containerCount,0));for(let i=0;i<Math.max(3,maxStacks);i++){let x=596+(i%5)*54,y0=80+Math.floor(i/5)*30;ctx.fillStyle=['#e3a45e','#64b9c4','#8ec9a7','#bea0cb'][i%4];ctx.fillRect(x,y0,46,23);ctx.strokeStyle='#244251';ctx.strokeRect(x,y0,46,23);ctx.fillStyle='#132e3d';ctx.font='9px monospace';ctx.fillText(`DL-${String(i+1).padStart(3,'0')}`,x+3,y0+15);}
 // Staged locomotive physically shunts wagons on the yard tracks.
 const moving=cur?.phase==='shunting';let shuntX=250+(moving?((t*45)%300):50);ctx.fillStyle=y?.shunters?'#f0be67':'#6b7979';ctx.fillRect(shuntX,170,56,25);ctx.fillStyle='#bde8ff';ctx.fillRect(shuntX+29,172,18,12);ctx.fillStyle='#1c343c';for(const xx of [shuntX+10,shuntX+43]){ctx.beginPath();ctx.arc(xx,195,6,0,Math.PI*2);ctx.fill();}
 const wagons=Math.min(5,Math.max(1,(jobs[0]?.inland?.network?.wagonIds?.length||st().wagonAssets.length||1)));for(let k=0;k<wagons;k++){let x=shuntX-64-k*64;ctx.fillStyle='#799fac';ctx.fillRect(x,176,55,18);ctx.fillStyle=['#77c3b2','#cdb27f','#8ec1d6'][k%3];ctx.fillRect(x+4,164,46,21);ctx.fillStyle='#182c33';for(const wx of [x+10,x+44]){ctx.beginPath();ctx.arc(wx,197,5,0,Math.PI*2);ctx.fill();}}
 // Secondary storage track with visible parked wagons.
 const stored=st().wagonAssets.filter(v=>String(v.yardTrack||'').includes(`Yard ${id} storage`)).slice(0,5);stored.forEach((v,i)=>{const x=70+i*110;ctx.fillStyle='#b6adb0';ctx.fillRect(x,242,78,22);ctx.fillStyle='#5a9fbd';ctx.fillRect(x+6,232,66,18);ctx.fillStyle='#d9f5f2';ctx.font='10px monospace';ctx.fillText('W'+v.id,x+26,247);});
 // Crossing forklift / yard tractor; cosmetic movement only.
 const tractor=620+Math.sin(t*.75)*75;ctx.fillStyle='#dbb36d';ctx.fillRect(tractor,272,36,18);ctx.fillStyle='#243a3f';ctx.fillRect(tractor+24,263,13,13);for(const xx of [tractor+6,tractor+29]){ctx.beginPath();ctx.arc(xx,292,5,0,Math.PI*2);ctx.fill();}
 ctx.font='bold 12px system-ui';ctx.fillStyle='#d9f4e5';ctx.fillText(`RAIL YARD CONTROL  /  ${id?N.terminal(id)?.name||'Uncommissioned':'No terminal'}`,27,29);ctx.fillStyle='#9fe4bc';ctx.fillText(y?`GANTRY ${y.cranes}   SHUNTERS ${y.shunters}   LOADING ${y.loading}/${Math.max(y.loading,1)}   MOVES ${y.moves.length}`:'BUILD THE YARD TO COMMISSION EQUIPMENT',440,29);
 ctx.fillStyle='#d5e4df';ctx.font='12px system-ui';ctx.fillText(`Active service: ${jobs[0]?'#'+jobs[0].id+' · '+cur.phase+' · '+cur.handled+'/'+cur.containerCount+' containers':'none'}  |  Storage tracks ${y?.storage||0}`,28,326);
}
function bind(root,refresh){const section=root.querySelector('#railYardPanel');if(!section||section.dataset.bound==='yes')return;section.dataset.bound='yes';const get=id=>section.querySelector('#'+id);
 const action=(fn)=>{const r=fn();if(!r?.ok)window.alert?.(r?.reason||'Operation failed');refresh();};
 get('yardSite')?.addEventListener('change',e=>{choose(e.target.value);refresh();});
 get('yardBuild')?.addEventListener('click',()=>action(()=>build(selectedSite(),'yard')));
 section.querySelectorAll('[data-yard-buy]').forEach(b=>b.addEventListener('click',()=>action(()=>build(selectedSite(),b.dataset.yardBuy))));
 get('yardSort')?.addEventListener('click',()=>action(()=>moveWagon(selectedSite(),+get('yardWagon').value,get('yardTarget').value)));
 const canvas=get('yardScene');if(!canvas)return;get('yardExpand')?.addEventListener('click',()=>{let dlg=document.getElementById('yardCinematicDialog');if(!dlg){dlg=document.createElement('dialog');dlg.id='yardCinematicDialog';dlg.className='yard-cinematic-dialog';dlg.innerHTML='<div class="yard-dialog-head"><strong>Dockline · Freight Yard Live View</strong><button type="button" id="yardCinematicClose">✕ Close</button></div><canvas width="900" height="344" aria-label="Expanded animated rail freight terminal"></canvas>';document.body.appendChild(dlg);dlg.querySelector('#yardCinematicClose').addEventListener('click',()=>dlg.close());}dlg.showModal();const c=dlg.querySelector('canvas');const loop=()=>{if(!dlg.open)return;scene(c,selectedSite());requestAnimationFrame(loop);};requestAnimationFrame(loop);});let frames=0;const drawLoop=()=>{if(!canvas.isConnected)return;if(frames++%2===0)scene(canvas,selectedSite());requestAnimationFrame(drawLoop);};requestAnimationFrame(drawLoop);
}
N.panel=function(){return origPanel().replace('National Railway Traffic Control · v6.42','National Railway Traffic Control · v6.43')+panel();};
N.bind=function(root,refresh){origBind(root,refresh);bind(root,refresh);};
N.draw=function(ctx,sx,sy,scale){origDraw(ctx,sx,sy,scale);const s=st();ctx.save();for(const [id,y] of Object.entries(s?.yards||{})){const t=N.terminal(id);if(!t)continue;const x=sx(t.x+1.5),yy=sy(t.y+1.2),sc=Math.max(3,scale);ctx.fillStyle='#183d49';ctx.strokeStyle='#e3b56d';ctx.lineWidth=Math.max(1,sc*.12);ctx.fillRect(x-sc*.9,yy-sc*.7,sc*2.3,sc*1.3);ctx.strokeRect(x-sc*.9,yy-sc*.7,sc*2.3,sc*1.3);for(let i=0;i<y.storage;i++){ctx.strokeStyle='#9fbcc5';ctx.beginPath();ctx.moveTo(x-sc*.6,yy-sc*.35+i*sc*.14);ctx.lineTo(x+sc*1.1,yy-sc*.35+i*sc*.14);ctx.stroke();}ctx.fillStyle='#efc580';ctx.font=`bold ${Math.max(8,sc*.7)}px sans-serif`;ctx.textAlign='center';ctx.fillText('YARD',x+sc*.2,yy-sc*.78);if(tasks(id).length){ctx.fillStyle='#83d9bd';ctx.beginPath();ctx.arc(x+sc*1.1,yy-sc*.5,Math.max(2,sc*.13),0,Math.PI*2);ctx.fill();}}ctx.restore();};
window.DocklineRailYards={state:st,yard,build,metrics,moveWagon,tick,advanceYard,makeJob,scene,selectedSite,choose,prices:COST};
})();

