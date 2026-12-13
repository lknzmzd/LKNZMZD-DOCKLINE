
/* Dockline v2.1.9 — Realistic Conveyor & Sorting Machine Operations
 * Visual-only machine rendering synchronized to the real job stages.
 * Never mutates jobs, inventory, money, staffing or save data.
 */
(()=>{'use strict';
const QA=()=>window.DocklineQA;
const I18N=()=>window.DocklineI18n;
const STR={
 en:{running:'RUN',waiting:'WAIT',jam:'JAM',idle:'IDLE',fault:'FAULT',weighing:'WEIGH',sorting:'SORT',picking:'PICK',packing:'PACK',receiving:'RECV',shipping:'SHIP',queue:'Queue',delay:'Delay',kg:'kg'},
 de:{running:'AKTIV',waiting:'WARTET',jam:'STAU',idle:'LEER',fault:'STÖR.',weighing:'WIEGT',sorting:'SORT',picking:'PICK',packing:'PACK',receiving:'EMPF',shipping:'VERS',queue:'Wart.',delay:'Stau',kg:'kg'},
 pl:{running:'PRACA',waiting:'CZEKA',jam:'ZATOR',idle:'IDLE',fault:'AWAR.',weighing:'WAGA',sorting:'SORT',picking:'KOMPL',packing:'PAKUJ',receiving:'PRZYJ',shipping:'WYSYŁ',queue:'Kolejka',delay:'Opóźn.',kg:'kg'},
 az:{running:'İŞLƏYİR',waiting:'GÖZLƏ',jam:'TIXANMA',idle:'BOŞ',fault:'XƏTA',weighing:'ÇƏKİ',sorting:'ÇEŞİD',picking:'TOPLA',packing:'QABLA',receiving:'QƏBUL',shipping:'GÖND',queue:'Növbə',delay:'Gecikmə',kg:'kq'},
 ru:{running:'РАБОТА',waiting:'ЖДЁТ',jam:'ЗАТОР',idle:'ПРОСТ.',fault:'СБОЙ',weighing:'ВЕС',sorting:'СОРТ',picking:'ОТБОР',packing:'УПАК',receiving:'ПРИЁМ',shipping:'ОТГР',queue:'Очередь',delay:'Задерж.',kg:'кг'}
};
const tr=()=>STR[I18N()?.getLanguage?.()]||STR.en;
const memory={jobs:new Map(),machines:new Map(),cache:{key:'',grid:null}};
const now=()=>performance.now(),simNow=()=>QA()?.gameTimeAbsolute?.()??0;
function scanGrid(grid){
 const key=grid?.length?`${grid.length}x${grid[0]?.length||0}:${grid[0]?.[0]||''}:${grid[Math.max(0,grid.length-1)]?.[Math.max(0,(grid[0]?.length||1)-1)]||''}`:'none';
 // Tiles are mutable through normal construction: rescan to include newly built belts.
 const res={conveyor:[],sort:[],pick:[],pack:[],inbound:[],outbound:[]};
 if(Array.isArray(grid)){
  for(let y=0;y<grid.length;y++)for(let x=0;x<grid[y].length;x++){
   const cell=grid[y][x];
   if(res[cell])res[cell].push([x,y]);
  }
 }
 memory.cache={key,grid:res};
 return res;
}
function key(x,y,type=''){return `${type}${x},${y}`;}
function cell(grid,x,y){return grid?.[y]?.[x]||null;}
function conveyorOrientation(grid,x,y){
 const h=['conveyor','sort','pick','pack','inbound','outbound'].includes(cell(grid,x-1,y))||['conveyor','sort','pick','pack','inbound','outbound'].includes(cell(grid,x+1,y));
 const v=['conveyor','sort','pick','pack','inbound','outbound'].includes(cell(grid,x,y-1))||['conveyor','sort','pick','pack','inbound','outbound'].includes(cell(grid,x,y+1));
 if(h&&!v)return 'h';if(v&&!h)return 'v';return 'h';
}
function jobsUsingTile(state,x,y){
 const out=[];
 for(const j of state.jobs||[]){
  const route=j.beltActive?j.beltRoute:(j.conveyorActive?j.conveyorRoute:null);
  if(route?.some?.(t=>t[0]===x&&t[1]===y))out.push(j);
  else if(j.activeStation===`${x},${y}`||j.pickStation===`${x},${y}`||j.packStation===`${x},${y}`)out.push(j);
 }
 return out;
}
function routeProgress(job){
 return job.beltActive?Number(job.beltProgress||0):job.conveyorActive?Number(job.conveyorProgress||0):null;
}
function trackJobs(state){
 const t=simNow(),seen=new Set();
 for(const j of state.jobs||[]){
  const active=(j.beltActive||j.conveyorActive||j.activeStation||j.pickStation||j.packStation);
  if(!active)continue;
  seen.add(j.id);
  const progress=routeProgress(j);
  const rec=memory.jobs.get(j.id)||{progress:null,changed:t,last:t};
  if(progress==null){rec.progress=null;rec.changed=t;rec.last=t;memory.jobs.set(j.id,rec);continue;}
  if(rec.progress==null||Math.abs(progress-rec.progress)>0.015){rec.progress=progress;rec.changed=t;}
  rec.last=t;
  memory.jobs.set(j.id,rec);
 }
 for(const [id,rec] of [...memory.jobs])if(!seen.has(id)&&t-rec.last>5000)memory.jobs.delete(id);
}
function classifyFromJobs(state,jobs){
 const t=simNow();
 if(!jobs.length)return {state:'idle',queue:0,delay:0};
 let waiting=0,jam=0,running=0,maxDelay=0;
 for(const j of jobs){
  const rec=memory.jobs.get(j.id);
  const age=rec?Math.max(0,t-rec.changed):0;
  maxDelay=Math.max(maxDelay,age);
  if(!state.running){waiting++;continue;}
  if(j.beltActive||j.conveyorActive){
   if(age>10)jam++;
   else if(age>4)waiting++;
   else running++;
  }else{
   const carrier=(state.agents||[]).find(a=>a.id===j.agentId);
   if(carrier?.phase==='service')running++;else waiting++;
  }
 }
 const queue=jobs.length;
 if(jam>0)return {state:'jam',queue,delay:maxDelay};
 if(running>0)return {state:'running',queue,delay:maxDelay};
 if(waiting>0)return {state:'waiting',queue,delay:maxDelay};
 return {state:'idle',queue,delay:maxDelay};
}
function incidentFault(state,label){
 const incidents=state?.incidents||state?.issues||[];
 return incidents.some(v=>new RegExp(label,'i').test(String(v.title||v.name||v.kind||''))&&/fault|jam|break|block|failed|down/i.test(String(v.title||v.name||v.kind||'')));
}
function machineForTile(state,grid,x,y,type){
 const id=key(x,y,type),t=now(),jobs=jobsUsingTile(state,x,y),base=classifyFromJobs(state,jobs),rec=memory.machines.get(id)||{state:'idle',queue:0,delay:0,last:t};
 rec.jobs=jobs;rec.queue=base.queue;rec.delay=base.delay;rec.last=t;
 let mstate=base.state;
 if((type==='sort'&&incidentFault(state,'sort|scale|weigh'))||(type==='conveyor'&&incidentFault(state,'belt|conveyor'))||(type==='pack'&&incidentFault(state,'pack'))||(type==='pick'&&incidentFault(state,'pick')))mstate='fault';
 rec.state=mstate;
 memory.machines.set(id,rec);
 return rec;
}
function statusColors(status){
 return status==='running'?['#dfffe6','#114225','#79e494']:
        status==='waiting'?['#fff2cf','#4e3412','#ffcf6e']:
        status==='jam'?['#ffd8d3','#512020','#ff7b68']:
        status==='fault'?['#ffc8c8','#4a1212','#ff5252']:
        ['#d6e1e8','#203746','#96b0bf'];
}
function shortStatus(status){const s=tr();return s[status]||s.idle;}
function stationName(type){const s=tr();return s[type==='sort'?'weighing':type==='pick'?'picking':type==='pack'?'packing':type==='inbound'?'receiving':type==='outbound'?'shipping':'sorting'];}
function label(ctx,text,x,y,scale,status){
 const [bg,fg]=statusColors(status);ctx.save();ctx.font=`700 ${Math.max(8,10*scale)}px system-ui`;ctx.textAlign='center';ctx.textBaseline='middle';const w=ctx.measureText(text).width+10*scale;ctx.fillStyle=bg;ctx.fillRect(x-w/2,y-7*scale,w,14*scale);ctx.strokeStyle=fg;ctx.lineWidth=Math.max(1,.7*scale);ctx.strokeRect(x-w/2,y-7*scale,w,14*scale);ctx.fillStyle=fg;ctx.fillText(text,x,y);ctx.restore();
}
function meta(ctx,text,x,y,scale){ctx.save();ctx.font=`600 ${Math.max(7,8*scale)}px system-ui`;ctx.textAlign='center';ctx.textBaseline='middle';const w=ctx.measureText(text).width+8*scale;ctx.fillStyle='#0f2330d9';ctx.fillRect(x-w/2,y-6*scale,w,12*scale);ctx.fillStyle='#e9f7ff';ctx.fillText(text,x,y);ctx.restore();}
 function line(ctx,a,b,color,width){ctx.save();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();ctx.restore();}
function weightForJob(state,j){
 const box=(state.boxes||[]).find(b=>b.id===j?.boxId||b.id===j?.waitingCartonId);
 // Only display a measured gross weight, never an invented quantity-based weight.
 return Number.isFinite(Number(box?.gross))&&box?.gross!=null?Number(box.gross).toFixed(1):'—';
}
function drawQueuedCartons(ctx,proj,camera,items,orient,baseX,baseY,count,colorGetter){
 const lim=Math.min(4,count);for(let i=0;i<lim;i++){
  const ox=orient==='h'?(-0.34+i*0.18):0.3, oy=orient==='v'?(-0.34+i*0.18):0.3;
  const p=proj(baseX+0.5+ox,baseY+0.5+oy,10);const s=camera.scale;ctx.fillStyle=colorGetter(i);ctx.fillRect(p[0]-5*s,p[1]-5*s,10*s,9*s);ctx.strokeStyle='#fdf7df';ctx.lineWidth=Math.max(1,.8*s);ctx.strokeRect(p[0]-5*s,p[1]-5*s,10*s,9*s);
 }
}
function defaultBoxColor(i){const colors=['#f7c443','#f28e4b','#59c8b3','#c38bd9','#83bcf3'];return colors[i%colors.length];}
function drawConveyor(ctx,camera,proj,state,grid,x,y){
 const sc=camera.scale||1,p=proj(x+.5,y+.5,8),orient=conveyorOrientation(grid,x,y),m=machineForTile(state,grid,x,y,'conveyor');
 const anim=(now()/55)%30, active=['running','waiting','jam','fault'].includes(m.state), rollerSpeed=m.state==='running'?1:m.state==='waiting'?0.2:0;
 ctx.save();ctx.translate(p[0],p[1]);
 // side rails and base
 ctx.strokeStyle='#43606c';ctx.lineWidth=Math.max(1,1.2*sc);
 if(orient==='h'){
  line(ctx,[-14*sc,-6*sc],[14*sc,-6*sc],'#526d78',1.4*sc);line(ctx,[-14*sc,6*sc],[14*sc,6*sc],'#526d78',1.4*sc);
  for(let i=-3;i<=3;i++){
   const cx=i*4.4*sc+anim*rollerSpeed-15*sc;ctx.fillStyle=active?'#9fbfcc':'#7d919a';ctx.fillRect(cx,-4.3*sc,3.3*sc,8.6*sc);ctx.fillStyle=active?'#d8edf6':'#96aeb7';ctx.fillRect(cx+0.7*sc,-4.3*sc,.8*sc,8.6*sc);
  }
 }else{
  line(ctx,[-6*sc,-14*sc],[-6*sc,14*sc],'#526d78',1.4*sc);line(ctx,[6*sc,-14*sc],[6*sc,14*sc],'#526d78',1.4*sc);
  for(let i=-3;i<=3;i++){
   const cy=i*4.4*sc+anim*rollerSpeed-15*sc;ctx.fillStyle=active?'#9fbfcc':'#7d919a';ctx.fillRect(-4.3*sc,cy,8.6*sc,3.3*sc);ctx.fillStyle=active?'#d8edf6':'#96aeb7';ctx.fillRect(-4.3*sc,cy+0.7*sc,8.6*sc,.8*sc);
  }
 }
 // alignment guides and stop light
 if(active){ctx.strokeStyle=m.state==='running'?'#85f3af':m.state==='waiting'?'#ffd782':'#ff7c73';ctx.lineWidth=Math.max(1,.9*sc);
   if(orient==='h'){ctx.strokeRect(-13*sc,-7.2*sc,26*sc,14.4*sc);}else{ctx.strokeRect(-7.2*sc,-13*sc,14.4*sc,26*sc);}
 }
 ctx.restore();
 if(m.queue>0)drawQueuedCartons(ctx,proj,camera,m.jobs,orient,x,y,m.queue,defaultBoxColor);
 label(ctx,`${shortStatus(m.state)}`,p[0],p[1]-18*sc,sc,m.state);
 if(m.queue>0)meta(ctx,`${tr().queue} ${m.queue}`,p[0],p[1]+17*sc,sc);
}
function drawSort(ctx,camera,proj,state,grid,x,y){
 const sc=camera.scale||1,p=proj(x+.5,y+.5,14),m=machineForTile(state,grid,x,y,'sort'),jobs=m.jobs||[],phase=now()/170;
 const arm=(m.state==='running'||m.state==='waiting')?Math.sin(phase)*9*sc:(m.state==='jam'||m.state==='fault'?10*sc:0);
 const head=(m.state==='running'?((phase*6)%1):m.state==='waiting'?.5:0.1);
 ctx.save();
 ctx.fillStyle='#1b2f3a';ctx.fillRect(p[0]-16*sc,p[1]-8*sc,32*sc,12*sc);
 ctx.fillStyle='#e5f8ff';ctx.fillRect(p[0]-12*sc,p[1]-14*sc,24*sc,5*sc);
 ctx.fillStyle='#1a3945';ctx.fillRect(p[0]-11*sc,p[1]-24*sc,22*sc,7*sc);
 // scanner carriage
 ctx.fillStyle=m.state==='jam'||m.state==='fault'?'#ff8579':'#9ef5ff';ctx.fillRect(p[0]-10*sc+head*20*sc,p[1]-23*sc,4.5*sc,14*sc);
 ctx.strokeStyle='#f0d27f';ctx.lineWidth=Math.max(1,1.1*sc);ctx.beginPath();ctx.moveTo(p[0]+12*sc,p[1]-8*sc);ctx.lineTo(p[0]+19*sc,p[1]-13*sc+arm*.18);ctx.lineTo(p[0]+19*sc,p[1]-1*sc);ctx.stroke();
 // diverter flap
 ctx.strokeStyle=m.state==='running'?'#8cffc5':m.state==='waiting'?'#ffd67a':'#ff7f72';ctx.lineWidth=Math.max(1.2,1.4*sc);ctx.beginPath();ctx.moveTo(p[0]+6*sc,p[1]-4*sc);ctx.lineTo(p[0]+6*sc+arm,p[1]-9*sc);ctx.stroke();
 // weight display
 const weight=jobs.length?`${weightForJob(state,jobs[0])} ${tr().kg}`:'0.0';
 ctx.fillStyle='#0f202d';ctx.fillRect(p[0]-8*sc,p[1]-22*sc,16*sc,4.5*sc);
 ctx.fillStyle=m.state==='running'?'#afffb4':m.state==='waiting'?'#ffe390':'#f8cbc7';ctx.font=`700 ${Math.max(7,7.5*sc)}px system-ui`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(weight,p[0],p[1]-19.7*sc);
 ctx.restore();
 if(m.queue>0)drawQueuedCartons(ctx,proj,camera,jobs,'h',x,y,m.queue,defaultBoxColor);
 label(ctx,`${stationName('sort')} · ${shortStatus(m.state)}`,p[0],p[1]-30*sc,sc,m.state);
 if(m.queue>0)meta(ctx,`${tr().queue} ${m.queue}`,p[0],p[1]+17*sc,sc);
}
function drawProcessStation(ctx,camera,proj,state,grid,x,y,type){
 const sc=camera.scale||1,p=proj(x+.5,y+.5,15),m=machineForTile(state,grid,x,y,type),jobs=m.jobs||[],phase=now()/160;
 ctx.save();
 if(type==='pick'){
  ctx.fillStyle='#173542';ctx.fillRect(p[0]-13*sc,p[1]-8*sc,26*sc,10*sc);
  ctx.fillStyle='#c4f6ff';ctx.fillRect(p[0]-9*sc,p[1]-13*sc,18*sc,4*sc);
  const sweep=m.state==='running'?((phase*10)%1):(m.state==='waiting'?.45:0.05);
  ctx.strokeStyle=m.state==='jam'||m.state==='fault'?'#ff8172':'#9ff4ff';ctx.lineWidth=Math.max(1,1.2*sc);ctx.beginPath();ctx.moveTo(p[0]-8*sc+sweep*16*sc,p[1]-22*sc);ctx.lineTo(p[0]-8*sc+sweep*16*sc,p[1]-6*sc);ctx.stroke();
  ctx.strokeStyle='#ffe89e';ctx.beginPath();ctx.moveTo(p[0]-10*sc,p[1]-1.5*sc);ctx.lineTo(p[0]+10*sc,p[1]-1.5*sc);ctx.stroke();
 }else{
  ctx.fillStyle='#31404b';ctx.fillRect(p[0]-16*sc,p[1]-9*sc,32*sc,12*sc);
  ctx.fillStyle='#ffffff';ctx.fillRect(p[0]-12*sc,p[1]-14*sc,24*sc,6*sc);
  const arm=((Math.sin(phase)+1)/2)*(m.state==='running'?12*sc:m.state==='waiting'?4*sc:0);ctx.fillStyle=m.state==='jam'||m.state==='fault'?'#ff8a78':'#e8c879';ctx.fillRect(p[0]-14*sc+arm,p[1]-18*sc,5*sc,11*sc);
  ctx.strokeStyle='#9ff4ff';ctx.lineWidth=Math.max(1,1.1*sc);ctx.beginPath();ctx.moveTo(p[0]-11*sc,p[1]-13*sc);ctx.lineTo(p[0]+11*sc,p[1]-13*sc);ctx.stroke();
 }
 ctx.restore();
 if(m.queue>0)drawQueuedCartons(ctx,proj,camera,jobs,'h',x,y,m.queue,(i)=>defaultBoxColor(i+1));
 label(ctx,`${stationName(type)} · ${shortStatus(m.state)}`,p[0],p[1]-27*sc,sc,m.state);
 if(m.queue>0||m.delay>1400)meta(ctx,m.delay>1400?`${tr().delay} ${(m.delay/1000).toFixed(1)}s`:`${tr().queue} ${m.queue}`,p[0],p[1]+18*sc,sc);
}
function drawDockQueues(ctx,camera,proj,state,grid,type,tiles){
 const sc=camera.scale||1;
 for(const [x,y] of tiles){
  const m=machineForTile(state,grid,x,y,type); if(!m.queue&&!['waiting','jam','fault'].includes(m.state)) continue;
  const p=proj(x+.5,y+.5,18);label(ctx,`${stationName(type)} · ${shortStatus(m.state)}`,p[0],p[1]-10*sc,sc,m.state);if(m.queue)meta(ctx,`${tr().queue} ${m.queue}`,p[0],p[1]+9*sc,sc);
 }
}
function drawAll({ctx,camera,proj,state}){
 if(!ctx||!camera||!proj||!state?.grid)return;trackJobs(state);const tiles=scanGrid(state.grid);
 for(const [x,y] of tiles.conveyor)drawConveyor(ctx,camera,proj,state,state.grid,x,y);
 for(const [x,y] of tiles.sort)drawSort(ctx,camera,proj,state,state.grid,x,y);
 for(const [x,y] of tiles.pick)drawProcessStation(ctx,camera,proj,state,state.grid,x,y,'pick');
 for(const [x,y] of tiles.pack)drawProcessStation(ctx,camera,proj,state,state.grid,x,y,'pack');
 drawDockQueues(ctx,camera,proj,state,state.grid,'inbound',tiles.inbound);
 drawDockQueues(ctx,camera,proj,state,state.grid,'outbound',tiles.outbound);
 }
window.DocklineConveyor219={drawAll,debug:()=>({jobs:[...memory.jobs.entries()],machines:[...memory.machines.entries()]})};
})();

