
/* Dockline v2.3.1 — intelligent physical spare-parts dispatch for warehouse-wide equipment.
   Equipment failure queues a job; reserved on-shift staff collect a part,
   walk on valid worker paths, inspect, diagnose, repair and restart.
   No fault is cleared until a full, paid, physical repair is completed.
*/
(()=>{'use strict';
const Q=()=>window.DocklineQA,E=()=>window.DocklineEquipment229,P=()=>window.DocklineParts231;
const TYPES={sort:{part:500,servicePart:70,repair:105},pack:{part:620,servicePart:85,repair:135},conveyor:{part:270,servicePart:45,repair:80},charge:{part:380,servicePart:55,repair:115}};
const L={
 en:['Warehouse-wide technician jobs','Jobs are detected automatically. Confirm paid repairs, or opt in to budget-limited dispatch.','Automatic paid dispatch','Daily spending limit (€)','Queued','Collecting part','Walking to machine','Inspecting','Diagnosing','Repairing','Restarting','Returning to duty','Waiting for employee','No walking route','Waiting for funds','Waiting for next shift','Manual dispatch','Buy spare','Spare parts','Repair progress','Estimated time','Repair total','Approve dispatch','Auto dispatch requires explicit confirmation.','A working technician must reach the machine before the fault can be cleared.','Complete','Pending','Repair cost','Already assigned','No current faults'],
 de:['Technikeraufträge im ganzen Lager','Störungen erzeugen Aufträge. Kostenpflichtige Einsätze bestätigen oder Tagesbudget aktivieren.','Automatische kostenpflichtige Einsätze','Tagesbudget (€)','Warteschlange','Teil holen','Zur Maschine unterwegs','Prüfung','Diagnose','Reparatur','Neustart','Zurück zur Arbeit','Kein Mitarbeiter frei','Kein Fußweg','Nicht genug Geld','Schicht abwarten','Manuell zuweisen','Ersatzteil kaufen','Ersatzteile','Fortschritt','Geschätzte Zeit','Reparaturkosten','Einsatz bestätigen','Automatik verursacht bestätigte Kosten.','Defekte bleiben bis zur echten Reparatur bestehen.','Fertig','Wartend','Kosten','Bereits zugewiesen','Keine Störungen'],
 pl:['Zadania techników w magazynie','Usterki tworzą zadania. Zatwierdź naprawy lub włącz limit automatu.','Automatyczne płatne naprawy','Limit dzienny (€)','Kolejka','Pobiera część','Idzie do maszyny','Kontrola','Diagnoza','Naprawa','Uruchamianie','Wraca do pracy','Brak pracownika','Brak trasy','Brak środków','Czeka na zmianę','Wyślij ręcznie','Kup część','Części','Postęp','Szacowany czas','Koszt naprawy','Zatwierdź','Automat wymaga zgody.','Maszyna pozostaje wyłączona aż do zakończenia naprawy.','Gotowe','Oczekuje','Koszt','Przypisany','Brak awarii'],
 az:['Anbar üzrə texnik tapşırıqları','Xətalar avtomatik tapşırıq yaradır. Təmir xərclərini təsdiqləyin və ya büdcə həddi seçin.','Avtomatik ödənişli təmir','Günlük limit (€)','Növbə','Ehtiyat hissəsi götürür','Maşına gedir','Yoxlayır','Diaqnoz','Təmir edir','Yenidən işə salır','İşə qayıdır','İşçi yoxdur','Gediş yolu yoxdur','Pul çatmır','Növbəni gözləyir','Əl ilə göndər','Ehtiyat hissəsi al','Hissələr','İrəliləyiş','Təxmini vaxt','Təmir xərci','Təsdiqlə','Avtomatika ayrıca təsdiq tələb edir.','Real təmir bitənədək maşın blokda qalır.','Hazır','Gözləyir','Xərc','Artıq təyin olunub','Xəta yoxdur'],
 ru:['Задания техников по складу','Поломки создают задания. Подтвердите платный ремонт или включите лимит.','Автоматические платные ремонты','Дневной лимит (€)','Очередь','За деталями','Идёт к машине','Осмотр','Диагностика','Ремонт','Перезапуск','Возвращается','Нет работника','Нет пути','Нет средств','Ожидает смену','Назначить вручную','Купить деталь','Запчасти','Прогресс','Оценка времени','Стоимость','Подтвердить','Автоматическая оплата требует подтверждения.','Оборудование остаётся недоступным до реального окончания ремонта.','Готово','Ожидает','Цена','Уже назначен','Нет поломок']};
const tr=()=>L[window.DocklineI18n?.getLanguage?.()]||L.en;
const activeLang=()=>window.DocklineI18n?.getLanguage?.()||'en';
const NAMES={en:{sort:'Weighing station',pack:'Packing machine',conveyor:'Conveyor motor',charge:'Charging station'},de:{sort:'Waage',pack:'Packmaschine',conveyor:'Fördermotor',charge:'Ladestation'},pl:{sort:'Stanowisko ważenia',pack:'Pakowarka',conveyor:'Silnik przenośnika',charge:'Ładowarka'},az:{sort:'Çəki stansiyası',pack:'Qablaşdırma maşını',conveyor:'Konveyer mühərriki',charge:'Şarj stansiyası'},ru:{sort:'Весы',pack:'Упаковочный аппарат',conveyor:'Мотор конвейера',charge:'Зарядная станция'}};
const name=t=>(NAMES[activeLang()]||NAMES.en)[t]||t;
const CONFIRM={en:(id,t,pos,p,l,c)=>`Send employee #${id} to ${t} at ${pos}? Part €${p} now; labor €${l} on completion (catalog total €${c}).`,de:(id,t,pos,p,l,c)=>`Mitarbeiter #${id} zu ${t} bei ${pos} schicken? Teil €${p} jetzt, Arbeit €${l} nach Abschluss (gesamt €${c}).`,pl:(id,t,pos,p,l,c)=>`Wysłać pracownika #${id} do ${t} na ${pos}? Część €${p} teraz, praca €${l} po zakończeniu (razem €${c}).`,az:(id,t,pos,p,l,c)=>`#${id} işçisini ${pos} ünvanındakı ${t} üçün göndərək? Hissə indi €${p}, iş bitəndə €${l} (cəmi €${c}).`,ru:(id,t,pos,p,l,c)=>`Отправить работника #${id} к ${t} в ${pos}? Деталь €${p} сейчас, работа €${l} после ремонта (всего €${c}).`};
const BUY={en:(t,p)=>`Buy spare part for ${t} for €${p}?`,de:(t,p)=>`Ersatzteil für ${t} zu €${p} kaufen?`,pl:(t,p)=>`Kupić część do ${t} za €${p}?`,az:(t,p)=>`${t} üçün ehtiyat hissəsi €${p} alınsın?`,ru:(t,p)=>`Купить запчасть для ${t} за €${p}?`};

const at=()=>Q()?.gameTimeAbsolute?.()||0;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,Number(n)||0));
const id=(type,pos)=>`${type}:${pos}`;
function db(s=Q()?.state?.()){
 if(!s)return {jobs:[],parts:{},history:[],auto:false,budget:1200,used:0,day:0,next:1};
 if(!s.warehouseTechnicians230||typeof s.warehouseTechnicians230!=='object')s.warehouseTechnicians230={jobs:[],parts:{},history:[],auto:false,budget:1200,used:0,day:s.day,next:1};
 const d=s.warehouseTechnicians230;
 if(!Array.isArray(d.jobs))d.jobs=[];if(!Array.isArray(d.history))d.history=[];
 if(!d.parts||typeof d.parts!=='object')d.parts={};
 d.auto=d.auto===true;d.budget=clamp(d.budget,0,100000);d.used=clamp(d.used,0,100000);d.next=Math.max(1,Math.floor(Number(d.next)||1));
 if(d.day!==s.day){d.day=s.day;d.used=0;}
 for(const type of Object.keys(TYPES))d.parts[type]=Math.max(0,Math.floor(Number(d.parts[type])||0));
 return d;
}
function installed(s,type,pos){const [x,y]=pos.split(',').map(Number);return s.grid?.[y]?.[x]===type;}
function spend(s,value,category){if(value<=0)return;s.cash-=value;s.expenses=(s.expenses||0)+value;window.DocklineFinance?.tagExpense?.(value,Q()?.currentSiteId?.()||1,category,'Technician equipment service');}
function appendJobs(s=Q()?.state?.()){
 if(!s)return;const d=db(s),active=new Set(d.jobs.map(j=>j.key));
 for(const [key,u] of Object.entries(E()?.db(s)?.units||{})){
  if(!u?.fault||!TYPES[u.type]||!installed(s,u.type,u.pos)||active.has(key)||u.repairUntil!=null||u.technician230)continue;
  d.jobs.push({id:d.next++,key,type:u.type,pos:u.pos,serial:u.serial||1,stage:'queued',kind:'repair',workerId:null,blocked:'',createdAt:at(),remaining:0,progress:0,partReserved:false,partPurchased:false,laborCharged:false,workDone:false,automatic:false});active.add(key);
 }
}
function routes(s,a,type,pos,partCode,j){
 const origin=Q()?.lifePosition?.(a)||[a.x,a.y],start=[Math.round(origin[0]),Math.round(origin[1])];
 const [x,y]=pos.split(',').map(Number),destinations=[[x+1,y],[x-1,y],[x,y+1],[x,y-1]].filter(([dx,dy])=>dx>=0&&dy>=0&&dx<s.w&&dy<s.h);
 let best=null;
 for(const dest of destinations){
  if(j?.fieldCache){const stash=j.fieldCache.point,first=Q()?.maintenanceWorkerPath?.(start,stash),second=Q()?.maintenanceWorkerPath?.(stash,dest);
   if(first?.length&&second?.length&&(!best||first.length+second.length<best.length))best={target:dest,depot:stash,origin:[a.x,a.y],workerStart:start,depotId:null,length:first.length+second.length,fieldCache:true};
   continue;
  }
  const stock=P()?.depotFor?.(s,partCode,a,dest);if(!stock)continue;
  const before=Q()?.maintenanceWorkerPath?.(start,stock.point),after=Q()?.maintenanceWorkerPath?.(stock.point,dest);
  if(before?.length&&after?.length&&(!best||before.length+after.length<best.length))best={target:dest,depot:stock.point,origin:[a.x,a.y],workerStart:start,depotId:stock.dep.id,length:before.length+after.length};
 }
 return best;
}
function candidates(s=Q()?.state?.()){
 return (s?.agents||[]).filter(a=>['worker','picker','packer'].includes(a.kind)&&!a.work&&!a.trafficYield&&Q()?.staffAvailable?.(a)&&!Q()?.employeeDefaults?.(a)?.maintenance230&&!Q()?.employeeDefaults?.(a)?.maintenance226&&!window.DocklineArchitecture?.isVisiting?.(a.id)&&!window.DocklineUpperLabor211?.assignmentFor?.(a.id));
}
function price(job){const service=job.kind==='service';const c=E()?.price?.(job.type,service?'service':'repair')||0;const part=Math.min(c,service?TYPES[job.type]?.servicePart||0:TYPES[job.type]?.part||0);return {total:c,part,labor:c-part};}
function dispatch(jobId,opts={}){
 const s=Q()?.state?.(),d=db(s),j=d.jobs.find(x=>x.id===Number(jobId));if(!j)return {ok:false,reason:'missing'};
 if(j.stage!=='queued')return {ok:false,reason:'duplicate'};
 const u=E()?.unit?.(j.type,j.pos,s);if((j.kind!=='service'&&!u?.fault)||(j.kind==='service'&&(!u||u.fault||u.wear<1))||u.serial!==j.serial)return {ok:false,reason:'stale'};
 const partCode=j.partCode||(j.kind==='service'?j.type+'_service':j.type);j.partCode=partCode;
 const paidRestart=!!j.workDone&&j.resumeStage==='restart';
 if(!paidRestart&&!j.fieldCache&&P()?.available?.(s,partCode)<1){j.blocked='stock';return {ok:false,reason:'stock'};}
 const choices=candidates(s).map(a=>{
  if(!paidRestart)return {a,route:routes(s,a,j.type,j.pos,partCode,j)};
  // Part and labor were already consumed/charged. Only the physical restart
  // remains: route directly to the machine, never collect a fictitious part.
  const start=Q()?.lifePosition?.(a)||[a.x,a.y],origin=start.map(Math.round);
  const [x,y]=j.pos.split(',').map(Number);
  let route=null;
  for(const target of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){
    if(target[0]<0||target[1]<0||target[0]>=s.w||target[1]>=s.h)continue;
    const path=Q()?.maintenanceWorkerPath?.(origin,target);
    if(path?.length&&(!route||path.length<route.length))route={target,depot:target,origin,workerStart:origin,depotId:null,length:path.length};
  }
  return {a,route};
 }).filter(c=>c.route).map(c=>{
  const h=Q()?.employeeDefaults?.(c.a)||{},focus=String(h.focus||c.a.focus||'').toLowerCase();
  const skill=Number(h.grade||h.skill||c.a.grade||1),fatigue=Number(h.fatigue||h.life?.fatigue||0);
  const focused=/maint|support|techn|repair/.test(focus)?20:0;
  const skillMatch=skill*3+focused-(fatigue>70?25:0);
  return {...c,score:c.route.length*3-skillMatch};
 }).sort((a,b)=>a.score-b.score||a.a.id-b.a.id);
 if(!choices.length){j.blocked=candidates(s).length?'route':'staff';return {ok:false,reason:j.blocked};}
 const chosen=opts.workerId!=null?choices.find(v=>String(v.a.id)===String(opts.workerId)):choices[0];
 if(!chosen)return {ok:false,reason:'unavailable'};
 const {a,route}=chosen,p=price(j);
 // Stock was prepaid when a delivery order was placed. Only labor remains due.
 const due=j.laborCharged?0:p.labor;
 if(s.cash<due){j.blocked='funds';return {ok:false,reason:'funds'};}
 if(opts.auto){if(!d.auto||d.used+due>d.budget)return {ok:false,reason:'budget'};}
 else if(opts.confirm!==false&&!window.confirm((CONFIRM[activeLang()]||CONFIRM.en)(a.id,name(j.type),j.pos,0,due,p.total)))return {ok:false,reason:'cancel'};
 if(j.stage!=='queued'||(j.kind!=='service'&&u.fault==null)||u.serial!==j.serial||!Q()?.staffAvailable?.(a)||s.cash<due)return {ok:false,reason:'stale'};
 if(!paidRestart&&!j.fieldCache&&!P()?.reserve?.(s,route.depotId,partCode))return {ok:false,reason:'stock'};
 j.workerId=a.id;j.stage=paidRestart?'travel':'collect';j.depot=route.depot;j.depotId=route.depotId;j.target=route.target;j.origin=route.origin;j.remaining=paidRestart?0:8;
 j.totalWork=8+14+12+TYPES[j.type].repair+12;j.elapsedWork=j.elapsedWork||0;
 j.laborDue=due;j.partValue=p.part;j.partPurchased=true;j.partReserved=!paidRestart&&!route.fieldCache;j.partCollected=paidRestart;j.partConsumed=paidRestart;
 j.automatic=!!opts.auto;j.blocked='';j.startedAt=at();j.stuck=0;j.retries=0;
 const h=Q().employeeDefaults(a),l=h.life;h.maintenance230=j.id;l.x=route.workerStart[0];l.y=route.workerStart[1];l.route=[];l.transit=true;l.kind='maintenance';l.arrived=false;
 u.technician230=j.id;if(opts.auto)d.used+=due;
 window.DocklineHandover237?.onDispatch?.(j,a,s);P()?.syncLegacy?.(s);Q()?.persist?.();render();return {ok:true,jobId:j.id,workerId:a.id,spent:0,remaining:due};
}
function releaseWorker(j,s){const a=s.agents.find(a=>a.id===j.workerId);if(!a)return;const h=Q()?.employeeDefaults?.(a);if(!h)return;h.maintenance230=null;const l=h.life;
 // If return walking route disappears, release at the last physically reached tile.
 if(j.stage==='return'&&l?.transit&&Math.hypot(l.x-j.origin[0],l.y-j.origin[1])>.1){a.x=Math.round(l.x);a.y=Math.round(l.y);}
 l.transit=false;l.arrived=false;l.route=[];l.kind='work';
}
function abandon(j,s,reason){
 const u=E()?.unit?.(j.type,j.pos,s);if(u?.technician230===j.id)u.technician230=null;
 const a=s.agents.find(a=>a.id===j.workerId),l=a&&Q()?.employeeDefaults?.(a)?.life;
 if(j.partCollected&&!j.workDone){ // Physically cache only unconsumed paid spare parts.
  const pt=l&&Number.isFinite(l.x)&&Number.isFinite(l.y)?[Math.round(l.x),Math.round(l.y)]:j.latestPos237||j.depot||j.target;
  j.fieldCache={point:pt,partCode:j.partCode};
 }else if(!j.workDone)P()?.release?.(s,j);
 const former=j.stage;window.DocklineHandover237?.onAbandon?.(j,s,reason);releaseWorker(j,s);j.resumeStage=['inspect','diagnose','repair','restart'].includes(former)?former:j.resumeStage||null;j.pausedRemaining=j.remaining;
 j.stage='queued';j.workerId=null;j.blocked=reason;j.stuck=0;j.retries=0;
 // Preserve elapsed time and remaining repair time to avoid free or duplicate work.
}
function preemptEmergency(s,job){
 const d=db(s),rank=P()?.priority?.(s,job)||0;
 if(rank<110||candidates(s).some(a=>routes(s,a,job.type,job.pos,job.partCode||(job.kind==='service'?job.type+'_service':job.type),job)))return false;
 const victim=d.jobs.filter(x=>x.workerId!=null&&['collect','collect-time','travel'].includes(x.stage))
  .filter(x=>!x.partCollected&&!x.workDone&&(P()?.priority?.(s,x)||0)+35<rank)
  .sort((a,b)=>(P()?.priority?.(s,a)||0)-(P()?.priority?.(s,b)||0))[0];
 if(!victim)return false;abandon(victim,s,'preempted');return true;
}
function tick(dt){const s=Q()?.state?.();if(!s?.running||!(dt>0))return;const d=db(s);appendJobs(s);
 window.DocklineHandover237?.beforeTick?.(dt,s,d);
 for(const j of [...d.jobs]){
  const u=E()?.unit?.(j.type,j.pos,s);
  if(!u||u.serial!==j.serial||!installed(s,j.type,j.pos)){
   window.DocklineHandover237?.cancel?.(j,s,'stale');if(j.workerId!=null)abandon(j,s,'stale');d.jobs=d.jobs.filter(x=>x.id!==j.id);continue;
  }
  if(j.stage==='handover'){window.DocklineHandover237?.advance?.(j,dt,s,d);continue;}
  if(j.stage==='queued')continue;
  const a=s.agents.find(a=>a.id===j.workerId);
  if(!a){if(j.workDone&&['return','done'].includes(j.stage)){d.history.unshift({key:j.key,type:j.type,workerId:j.workerId,at:at(),cost:price(j).total});d.jobs=d.jobs.filter(x=>x.id!==j.id);}else abandon(j,s,'staff');continue;}
  const h=Q()?.employeeDefaults?.(a),l=h?.life;
  if(!h||h.maintenance230!==j.id){abandon(j,s,'staff');continue;}
  if(j.stage!=='return'&&!Q()?.shiftActive?.(a)){
    if(['collect','collect-time','travel','inspect','diagnose','repair','restart'].includes(j.stage)) {const hand=window.DocklineHandover237?.request?.(j.id,{reason:'shift',automatic:true});if(hand?.ok)continue;abandon(j,s,'shift');continue;}
    j.blocked='shift';continue;
  }
  if(j.blocked==='shift')j.blocked='';
  const here=Q()?.lifePosition?.(a)||[a.x,a.y];j.latestPos237=[Math.round(here[0]),Math.round(here[1])];
  const walk=(dest,next)=>{
   l.transit=true;l.kind='maintenance';const old=[l.x,l.y];
   const arrived=Q()?.lifeFollow?.(l,dest,dt);
   if(arrived){j.stage=next;j.stuck=0;j.remaining=next==='collect-time'?8:next==='inspect'?14:0;l.route=[];}
   else {const moved=Math.hypot(l.x-old[0],l.y-old[1]);j.stuck=moved>.0001?0:(j.stuck||0)+dt;if(j.stuck>20){l.route=[];j.stuck=0;j.retries=(j.retries||0)+1;if(j.retries>5){if(j.stage==='return'){a.x=Math.round(l.x);a.y=Math.round(l.y);j.stage='done';}else abandon(j,s,'route');}}}
  };
  if(j.stage==='collect')walk(j.depot,'collect-time');
  else if(j.stage==='collect-time'){
   if(!Q()?.shiftActive?.(a)){j.blocked='shift';continue;}j.remaining-=dt;j.elapsedWork=(j.elapsedWork||0)+dt;
   if(j.remaining<=0){
    if(j.fieldCache){j.partCollected=true;j.partConsumed=true;delete j.fieldCache;}
    else if(!P()?.collect?.(s,j)){abandon(j,s,'stock');continue;}
    window.DocklineHandover237?.onCollected?.(j,s);j.stage='travel';j.remaining=0;l.route=[];
  }
  }else if(j.stage==='travel'){
    const resume=j.resumeStage||'inspect';walk(j.target,resume);
    if(j.stage===resume){if(resume!=='inspect')j.remaining=Math.max(0.1,j.pausedRemaining||12);j.resumeStage=null;j.pausedRemaining=null;}
  }
  else if(['inspect','diagnose','repair','restart'].includes(j.stage)){
   if(!Q()?.shiftActive?.(a)){j.blocked='shift';continue;}j.blocked='';
   if(j.stage==='repair'&&s.cash<j.laborDue){j.blocked='funds';continue;}
   j.remaining=Math.max(0,j.remaining-dt);j.elapsedWork=(j.elapsedWork||0)+dt;
   if(j.remaining>0)continue;
   if(j.stage==='inspect'){j.stage='diagnose';j.remaining=12;}
   else if(j.stage==='diagnose'){j.stage='repair';j.remaining=TYPES[j.type].repair;}
   else if(j.stage==='repair'){
     if(s.cash<j.laborDue){j.blocked='funds';continue;}
     spend(s,j.laborDue,'warehouse.technicians.service');j.laborCharged=true;j.workDone=true;
     // The machine may resume only after the additional restart state completes.
     j.stage='restart';j.remaining=12;
   }else if(j.stage==='restart'){
     u.fault=null;u.repairUntil=null;u.technician230=null;u.wear=j.kind==='service'?Math.max(0,u.wear-42):Math.min(12,u.wear);if(j.kind==='service')u.services=(u.services||0)+1;else u.repairs=(u.repairs||0)+1;
     E().db(s).history.push({kind:'technician-repair-completed',type:j.type,pos:j.pos,key:j.key,workerId:a.id,at:at(),cost:price(j).total});
     j.stage='return';j.remaining=0;j.finishedAt=at();l.route=[];window.DocklineHandover237?.onRestart?.(j,s);Q()?.persist?.();
   }
  }else if(j.stage==='return'){
   walk(j.origin,'done');
  }
  if(j.stage==='done'){
   releaseWorker(j,s);d.history.unshift({key:j.key,type:j.type,workerId:j.workerId,at:at(),cost:price(j).total});d.history.length=Math.min(d.history.length,200);d.jobs=d.jobs.filter(x=>x.id!==j.id);Q()?.persist?.();
  }
 }
 if(d.auto){for(const j of d.jobs.filter(j=>j.stage==='queued').sort((a,b)=>(P()?.priority?.(s,b)||0)-(P()?.priority?.(s,a)||0)).slice(0,5)){
   if(dispatch(j.id,{auto:true}).ok)break;
   if(j.blocked==='staff'&&preemptEmergency(s,j)){if(dispatch(j.id,{auto:true}).ok)break;}
  }}
}
let opened=false;
function render(){const root=document.getElementById('dl230Team');if(!root)return;const s=Q()?.state?.();if(!s)return;const d=db(s),v=tr();appendJobs(s);
 document.getElementById('dl230Title').textContent=v[0];document.getElementById('dl230Intro').textContent=v[1];
 document.getElementById('dl230Toggle').textContent=opened?'−':'+';document.getElementById('dl230Body').hidden=!opened;
 document.getElementById('dl230AutoLabel').textContent=v[2];document.getElementById('dl230BudgetLabel').textContent=v[3];document.getElementById('dl230Auto').checked=d.auto;
 if(document.activeElement?.id!=='dl230Budget')document.getElementById('dl230Budget').value=d.budget;
 const rows=document.getElementById('dl230Jobs');rows.replaceChildren();
 if(!d.jobs.length){const msg=document.createElement('p');msg.textContent=v[29];rows.append(msg);}
 const stageIndex={queued:4,collect:5,'collect-time':5,travel:6,inspect:7,diagnose:8,repair:9,restart:10,return:11};
 for(const j of d.jobs.slice(0,45)){
  const p=price(j),row=document.createElement('div');row.className='dl230-row';
  const info=document.createElement('div');const label=document.createElement('strong');
  const handoverLabel={en:'Technician handover',de:'Technikerübergabe',pl:'Przekazanie technika',az:'Texnik təhvili',ru:'Передача технику'}[activeLang()]||'Technician handover';
  label.textContent=`${name(j.type)} ${j.pos} · #${j.workerId??'—'} · ${j.stage==='handover'?handoverLabel:v[stageIndex[j.stage]??4]}`;
  const small=document.createElement('small');const remaining=Math.max(0,(j.totalWork||0)-(j.elapsedWork||0));const pct=j.stage==='queued'?0:j.stage==='return'?100:Math.min(99,Math.round(100*(j.elapsedWork||0)/(j.totalWork||1)));
  small.textContent=`${j.stage==='queued'?'★ '+(P()?.priority?.(s,j)||0)+' · ':''}${v[19]} ${Math.round(pct)}% · ${v[20]} ${['queued','handover'].includes(j.stage)?'—':Math.ceil(remaining)+'s'} · €${p.total}${j.blocked?' · '+({staff:v[12],route:v[13],funds:v[14],shift:v[15],stock:(activeLang()==='de'?'Kein Ersatzteil':activeLang()==='pl'?'Brak części':activeLang()==='ru'?'Нет запчасти':activeLang()==='az'?'Hissə yoxdur':'No spare part'),preempted:'Emergency reassignment'}[j.blocked]||j.blocked):''}`;
  info.append(label,small);row.append(info);
  if(j.stage==='queued'){const opt=document.createElement('select');opt.dataset.workerSelect=j.id;opt.setAttribute('aria-label','Technician');const any=new Option(activeLang()==='de'?'Automatisch':activeLang()==='ru'?'Авто':activeLang()==='pl'?'Automatycznie':activeLang()==='az'?'Avtomatik':'Auto assign','');opt.append(any);for(const a of candidates(s)){opt.append(new Option('#'+a.id,String(a.id)));}row.append(opt);const b=document.createElement('button');b.type='button';b.dataset.dispatch=j.id;b.textContent=v[22];row.append(b);}
  rows.append(row);
 }
 const parts=document.getElementById('dl230Parts');parts.replaceChildren();for(const type of Object.keys(TYPES)){const line=document.createElement('div');line.className='dl230-row';const label=document.createElement('span');label.textContent=`${name(type)}: ${P()?.available?.(s,type)||0} · €${TYPES[type].part}`;const buy=document.createElement('button');buy.type='button';buy.dataset.buy=type;buy.textContent=v[17];line.append(label,buy);parts.append(line);}
 document.getElementById('dl230Note').textContent=v[24]+` €${d.used} / €${d.budget}`;
}
function requestEquipment(type,pos,kind,opt={}){const s=Q()?.state?.(),u=E()?.unit?.(type,pos,s);if(!u)return {ok:false,reason:'missing'};
 const d=db(s),key=id(type,pos);let j=d.jobs.find(x=>x.key===key);
 if(u.technician230||(j&&j.stage!=='queued'))return {ok:false,reason:'busy'};
 if(kind==='repair'&&!u.fault)return {ok:false,reason:'not-needed'};
 if(kind==='service'&&(u.fault||u.wear<1))return {ok:false,reason:'not-needed'};
 if(j&&j.kind!==kind)return {ok:false,reason:'pending'};
 if(!j){j={id:d.next++,key,type,pos,serial:u.serial||1,kind,stage:'queued',workerId:null,blocked:'',createdAt:at(),remaining:0,progress:0,partReserved:false,partPurchased:false,laborCharged:false};d.jobs.push(j);}
 const out=dispatch(j.id,{confirm:opt.confirm!==false});render();return out;
}
function cancelQueued(key){const s=Q()?.state?.(),d=db(s);const item=d.jobs.find(j=>j.key===key);if(item&&item.stage==='queued'){d.jobs=d.jobs.filter(j=>j!==item);return true;}return !item;}
function buyPart(type){const out=P()?.order?.(type,1);render();return out||{ok:false,reason:'unavailable'};}
function drawMap({ctx,camera,proj,state:s}){if(!ctx||!camera||!proj||!s)return;const scale=camera.scale||1,now=performance.now()/220;
 for(const j of db(s).jobs){if(j.stage==='queued')continue;
  const [x,y]=j.pos.split(',').map(Number),p=proj(x+.5,y+.5,23);ctx.save();
  // temporary safety barricade and signal light
  ctx.strokeStyle=j.stage==='restart'?'#82ffc0':'#ffd36a';ctx.setLineDash([4*scale,2*scale]);ctx.lineWidth=1.7*scale;
  ctx.strokeRect(p[0]-15*scale,p[1]-8*scale,30*scale,17*scale);ctx.setLineDash([]);
  const a=s.agents.find(a=>a.id===j.workerId),l=a&&Q()?.employeeDefaults?.(a)?.life;
  if(l){const w=proj(l.x+.5,l.y+.5,12);ctx.fillStyle='#b77b47';ctx.fillRect(w[0]+3*scale,w[1]-9*scale,8*scale,6*scale);if(j.partCollected){ctx.fillStyle='#f2d079';ctx.fillRect(w[0]-8*scale,w[1]-12*scale,7*scale,7*scale);ctx.strokeStyle='#6d5332';ctx.strokeRect(w[0]-8*scale,w[1]-12*scale,7*scale,7*scale);}
   if(['inspect','diagnose','repair','restart'].includes(j.stage)){ctx.strokeStyle='#d7f5ff';ctx.lineWidth=2*scale;ctx.beginPath();ctx.moveTo(w[0]+5*scale,w[1]-10*scale);ctx.lineTo(w[0]+10*scale+Math.sin(now)*3*scale,w[1]-15*scale);ctx.stroke();}}
  ctx.fillStyle='#10232edf';ctx.fillRect(p[0]-20*scale,p[1]-29*scale,40*scale,12*scale);
  ctx.fillStyle='#f5e6b1';ctx.font=`bold ${Math.max(8,8*scale)}px sans-serif`;ctx.textAlign='center';ctx.fillText(j.stage==='restart'?'▶':j.stage==='repair'?'⚒':'!',p[0],p[1]-20*scale);ctx.restore();
 }
}
function bind(){if(!document.getElementById('dl230Team'))return;
 document.getElementById('dl230Toggle').addEventListener('click',()=>{opened=!opened;render();});
 document.getElementById('dl230Auto').addEventListener('change',e=>{const d=db();if(e.target.checked&&!window.confirm(tr()[23])){e.target.checked=false;return;}d.auto=e.target.checked;Q()?.persist?.();render();});
 document.getElementById('dl230Budget').addEventListener('change',e=>{db().budget=clamp(e.target.value,0,100000);Q()?.persist?.();render();});
 document.getElementById('dl230Jobs').addEventListener('click',e=>{const b=e.target.closest('[data-dispatch]');if(!b)return;const choice=document.querySelector(`[data-worker-select="${b.dataset.dispatch}"]`)?.value;const r=dispatch(b.dataset.dispatch,{confirm:true,workerId:choice||undefined});if(!r.ok&&r.reason!=='cancel')window.alert(r.reason);render();});
 document.getElementById('dl230Parts').addEventListener('click',e=>{const b=e.target.closest('[data-buy]');if(b)buyPart(b.dataset.buy);});
 setInterval(()=>{if(opened)render();},1200);render();
}
window.DocklineService230={db,appendJobs,dispatch,requestEquipment,cancelQueued,tick,candidates,drawMap,render,buyPart,abandon};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
})();

