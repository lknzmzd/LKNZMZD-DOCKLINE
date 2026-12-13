
/* Dockline v2.3.7 — physical technician handovers, paid-parts custody and repair continuity.
 * Extension of the existing DocklineService230 jobs. No virtual workers, no free
 * repairs or spare parts. The outgoing and incoming technicians must meet on a
 * worker-walkable tile; interrupted custody is saved as an explicit floor cache.
 */
(()=>{'use strict';
const Q=()=>window.DocklineQA,T=()=>window.DocklineService230,P=()=>window.DocklineParts231,E=()=>window.DocklineEquipment229;
const at=()=>Q()?.gameTimeAbsolute?.()||0;
const lang=()=>window.DocklineI18n?.getLanguage?.()||'en';
const L={
 en:{transfer:'Physical shift handover',travel:'Replacement walking to colleague',sign:'Transferring parts and repair notes',waiting:'Awaiting a replacement technician',ground:'Paid part secured on floor',queued:'Continue repair',emergency:'Reassign technician',noStaff:'No available replacement with a walking route',noJob:'Repair is not active',from:'From',to:'To',parts:'Parts custody',carried:'Carried by technician',reserved:'Reserved in stockroom',handoff:'Handed to replacement',stored:'Recoverable floor cache',consumed:'Used in repair',none:'No part collected',recover:'Resuming saved repair progress',history:'Recent handovers',shift:'Shift change',manual:'Emergency reassignment',stranded:'Worker unavailable',need:'Replacement must physically reach the outgoing worker; repair progress and paid parts are retained.'},
 de:{transfer:'Physische Schichtübergabe',travel:'Nachfolger unterwegs',sign:'Übergabe von Teilen und Reparaturbericht',waiting:'Warten auf Ersatztechniker',ground:'Bezahltes Teil sicher am Boden',queued:'Reparatur fortsetzen',emergency:'Techniker neu zuweisen',noStaff:'Kein verfügbarer Ersatz mit Fußweg',noJob:'Keine aktive Reparatur',from:'Von',to:'An',parts:'Teileverbleib',carried:'Techniker trägt Teil',reserved:'Im Lager reserviert',handoff:'An Nachfolger übergeben',stored:'Wiederauffindbar am Boden',consumed:'Bei Reparatur verbraucht',none:'Noch kein Teil geholt',recover:'Gesicherten Fortschritt fortsetzen',history:'Letzte Übergaben',shift:'Schichtwechsel',manual:'Notfall-Neuzuweisung',stranded:'Mitarbeiter fehlt',need:'Der Ersatz muss den Kollegen zu Fuß erreichen. Fortschritt und bezahlte Teile bleiben erhalten.'},
 pl:{transfer:'Fizyczne przekazanie zmiany',travel:'Zastępca idzie do technika',sign:'Przekazanie części i notatek',waiting:'Oczekiwanie na zastępcę',ground:'Opłacona część zabezpieczona',queued:'Kontynuuj naprawę',emergency:'Zmień technika',noStaff:'Brak dostępnego zastępcy z trasą',noJob:'Brak aktywnej naprawy',from:'Od',to:'Do',parts:'Opieka nad częściami',carried:'Technik niesie część',reserved:'Zarezerwowane w magazynie',handoff:'Przekazano zastępcy',stored:'Część do odzyskania',consumed:'Zużyto przy naprawie',none:'Części jeszcze nie pobrano',recover:'Kontynuacja zapisanej naprawy',history:'Ostatnie przekazania',shift:'Zmiana dyżuru',manual:'Przydział awaryjny',stranded:'Niedostępny pracownik',need:'Zastępca musi dojść do technika; postęp i opłacone części są zachowane.'},
 az:{transfer:'Fiziki növbə təhvili',travel:'Əvəzedici texnik yoldadır',sign:'Hissə və təmir qeydləri təhvil verilir',waiting:'Əvəzedici texnik gözlənilir',ground:'Ödənilmiş hissə yerdə saxlanılıb',queued:'Təmiri davam etdir',emergency:'Texniki dəyişdir',noStaff:'Yolu olan boş əvəzedici yoxdur',noJob:'Aktiv təmir yoxdur',from:'Kimdən',to:'Kimə',parts:'Hissə məsuliyyəti',carried:'Texnik daşıyır',reserved:'Anbarda rezerv edilib',handoff:'Əvəzediciyə verilib',stored:'Yerdən götürülə bilər',consumed:'Təmirdə istifadə edilib',none:'Hissə götürülməyib',recover:'Saxlanmış təmiri davam etdirir',history:'Son təhvillər',shift:'Növbə dəyişikliyi',manual:'Təcili dəyişiklik',stranded:'İşçi mövcud deyil',need:'Əvəzedici texnik əvvəlki texnikə piyada çatmalıdır; gediş və ödənilmiş hissələr qorunur.'},
 ru:{transfer:'Физическая передача смены',travel:'Сменщик идёт к технику',sign:'Передача детали и отчёта',waiting:'Ожидание сменщика',ground:'Оплаченная деталь оставлена',queued:'Продолжить ремонт',emergency:'Сменить техника',noStaff:'Нет доступного сменщика с маршрутом',noJob:'Нет активного ремонта',from:'От',to:'Кому',parts:'Учёт деталей',carried:'Техник несёт деталь',reserved:'Зарезервировано на складе',handoff:'Передано сменщику',stored:'Деталь можно забрать',consumed:'Использовано в ремонте',none:'Деталь ещё не взята',recover:'Возобновление ремонта',history:'Последние передачи',shift:'Смена',manual:'Экстренная замена',stranded:'Работник отсутствует',need:'Сменщик должен физически дойти до коллеги. Оплаченные детали и прогресс сохраняются.'}
};
const t=()=>L[lang()]||L.en;
const num=x=>Number.isFinite(Number(x))?Number(x):0;
const point=(a)=>{const xy=Q()?.lifePosition?.(a)||[a.x,a.y];return [Math.round(xy[0]),Math.round(xy[1])];};
function db(s=Q()?.state?.()){
 if(!s)return {history:[],auto:true,serial:1};
 if(!s.technicianContinuity237||typeof s.technicianContinuity237!=='object')s.technicianContinuity237={history:[],auto:true,serial:1};
 const d=s.technicianContinuity237;if(!Array.isArray(d.history))d.history=[];
 if(typeof d.auto!=='boolean')d.auto=true;d.serial=Math.max(1,Math.floor(num(d.serial)||1));return d;
}
function history(s,j,action,fields={}){
 const d=db(s),entry={sequence:d.serial++,at:at(),key:j.key,jobId:j.id,action,...fields};
 d.history.unshift(entry);if(d.history.length>140)d.history.length=140;
 return entry;
}
function ledger(j){
 if(!j)return null;
 if(!j.partCustody237||typeof j.partCustody237!=='object')j.partCustody237={code:j.partCode||(j.kind==='service'?j.type+'_service':j.type),state:'unassigned',holderId:null,point:null,transfers:0};
 const v=j.partCustody237;v.code=j.partCode||v.code;
 return v;
}
function syncCustody(j,s){
 const v=ledger(j);if(j.workDone){v.state='consumed';v.holderId=null;v.point=null;}
 else if(j.fieldCache){v.state='ground';v.holderId=null;v.point=[...j.fieldCache.point];}
 else if(j.partCollected){v.state='carried';v.holderId=j.workerId;v.point=null;}
 else if(j.partReserved){v.state='reserved';v.holderId=null;v.point=j.depot?[...j.depot]:null;}
 else {v.state='unassigned';v.holderId=null;v.point=null;}
 return v;
}
function onDispatch(j,a,s){
 const v=syncCustody(j,s);v.workerAssigned=a.id;
 history(s,j,'assignment',{toId:a.id,partState:v.state});
}
function onCollected(j,s){const v=syncCustody(j,s);v.state='carried';v.holderId=j.workerId;v.point=null;
 history(s,j,'collection',{toId:j.workerId,partCode:v.code});}
function onAbandon(j,s,reason){const h=j.handover237;
 if(h)releasePartner(s,h.toId,j.id);
 j.handover237=null;
 const v=syncCustody(j,s);history(s,j,'interruption',{fromId:j.workerId,reason,partState:v.state,point:v.point?[...v.point]:null});
}
function onRestart(j,s){const v=syncCustody(j,s);v.state='consumed';v.holderId=null;v.point=null;
 history(s,j,'restart',{workerId:j.workerId,partCode:v.code,labourCharged:j.laborCharged===true});}
function releasePartner(s,workerId,jobId){
 if(workerId==null)return;
 const a=(s.agents||[]).find(a=>a.id===workerId);if(!a)return;
 const h=Q()?.employeeDefaults?.(a);if(!h)return;
 if(h.maintenance230===jobId)h.maintenance230=null;
 const l=h.life;if(l){if(l.transit&&Number.isFinite(l.x)&&Number.isFinite(l.y)){a.x=Math.round(l.x);a.y=Math.round(l.y);}l.transit=false;l.route=[];l.arrived=false;l.kind='work';}
}
function pick(s,j,old,preferred){
 const meet=point(old);
 // A new shift normally spends 35 game seconds walking to the staff office.
 // A time-critical physical handover takes precedence over that idle ritual,
 // but never over an assigned job, break, training, injury or another repair.
 const ordinary=T()?.candidates?.(s)||[];
 const newlyOnShift=(s.agents||[]).filter(a=>{
  const h=Q()?.employeeDefaults?.(a);
  return h&&['worker','picker','packer'].includes(a.kind)&&a.id!==old.id&&Q()?.shiftActive?.(a)&&!a.work&&!h.maintenance230&&!h.maintenance226&&
   !h.training&&!h.safetyRemaining&&!h.breakRemaining&&h.fatigue<96&&h.life?.handoverRemaining>0&&
   !window.DocklineUpperLabor211?.assignmentFor?.(a.id)&&!window.DocklineArchitecture?.isVisiting?.(a.id);
 });
 const found=new Map([...ordinary,...newlyOnShift].map(a=>[a.id,a]));
 const choice=[...found.values()].filter(a=>a.id!==old.id&&Q()?.shiftActive?.(a)&&!a.work);
 const arr=choice.map(a=>({a,start:point(a),path:Q()?.maintenanceWorkerPath?.(point(a),meet)})).filter(x=>x.path?.length);
 arr.sort((a,b)=>(preferred!=null&&a.a.id===preferred?-1:preferred!=null&&b.a.id===preferred?1:0)||
  (Q()?.shiftActive?.(b.a,num(s.time)+60)?1:0)-(Q()?.shiftActive?.(a.a,num(s.time)+60)?1:0)||a.path.length-b.path.length||a.a.id-b.a.id);
 return arr[0]||null;
}
function request(id,opts={}){
 const s=Q()?.state?.(),j=T()?.db?.(s)?.jobs?.find(j=>j.id===Number(id));
 if(!s||!j||!['collect','collect-time','travel','inspect','diagnose','repair','restart'].includes(j.stage)||j.handover237||(j.workDone&&j.stage!=='restart'))return {ok:false,reason:'noJob'};
 const old=s.agents.find(a=>a.id===j.workerId);if(!old)return {ok:false,reason:'stranded'};
 const choice=pick(s,j,old,opts.workerId);if(!choice)return {ok:false,reason:'noStaff'};
 const h=Q()?.employeeDefaults?.(choice.a),l=h.life;
 const incoming=[...choice.start],meet=point(old),previous=j.stage;
 h.maintenance230=j.id;l.handoverRemaining=0;l.socialRemaining=0;l.x=incoming[0];l.y=incoming[1];l.route=[];l.transit=true;l.kind='maintenance';l.arrived=false;
 j.handover237={fromId:old.id,toId:choice.a.id,fromStage:previous,fromRemaining:num(j.remaining),meeting:meet,phase:'walking',transferRemaining:7,elapsed:0,retries:0,reason:opts.reason||'manual',incomingOrigin:incoming,createdAt:at(),hadPart:!!j.partCollected,previousResumeStage:j.resumeStage||null};
 j.stage='handover';j.blocked='';j.latestPos237=meet;
 history(s,j,'started',{fromId:old.id,toId:choice.a.id,reason:opts.reason||'manual',meet,hadPart:!!j.partCollected,savedStage:previous});
 Q()?.persist?.();return {ok:true,fromId:old.id,toId:choice.a.id,meet};
}
function parked(j,s,why){
 const h=j.handover237;if(!h)return;
 releasePartner(s,h.toId,j.id);
 j.handover237=null;j.stage=h.fromStage;j.remaining=h.fromRemaining;
 j.resumeStage=h.previousResumeStage;
 // The stockroom reservation remains in stock if the part was never collected.
 j.latestPos237=h.meeting;
 T()?.abandon?.(j,s,why);
 history(s,j,'safe-park',{reason:why,point:j.fieldCache?.point||null,partState:syncCustody(j,s).state});
 Q()?.persist?.();
}
function cancel(j,s,why){const h=j.handover237;if(!h)return;
 releasePartner(s,h.toId,j.id);j.stage=h.fromStage;j.remaining=h.fromRemaining;j.handover237=null;
 history(s,j,'cancelled',{reason:why});}
function advance(j,dt,s){
 const h=j.handover237;if(!h){j.stage=j.resumeStage||'queued';return;}
 const previous=s.agents.find(a=>a.id===h.fromId),incoming=s.agents.find(a=>a.id===h.toId);
 if(!previous){parked(j,s,'stranded');return;}
 if(!incoming){if(Q()?.shiftActive?.(previous))cancel(j,s,'replacement-missing');else parked(j,s,'replacement-missing');return;}
 const hd=Q()?.employeeDefaults?.(incoming),life=hd?.life;
 if(!hd||hd.maintenance230!==j.id||!Q()?.shiftActive?.(incoming)||!life){
  if(Q()?.shiftActive?.(previous)){cancel(j,s,'replacement-unavailable');return;}
  parked(j,s,'replacement-unavailable');return;
 }
 h.elapsed+=dt;
 if(h.phase==='walking'){
  life.transit=true;life.kind='maintenance';const before=[life.x,life.y];
  const done=Q()?.lifeFollow?.(life,h.meeting,dt);
  if(done){h.phase='transfer';h.transferRemaining=7;life.route=[];history(s,j,'met',{fromId:h.fromId,toId:h.toId,point:h.meeting});}
  else if(Math.hypot(before[0]-life.x,before[1]-life.y)<1e-6){h.stalled=(h.stalled||0)+dt;if(h.stalled>18){life.route=[];h.stalled=0;h.retries++;}}
  else h.stalled=0;
  if(h.elapsed>210||h.retries>6){if(Q()?.shiftActive?.(previous))cancel(j,s,'route');else parked(j,s,'route');}
  return;
 }
 if(h.phase==='transfer'){
  h.transferRemaining-=dt;if(h.transferRemaining>0)return;
  const oldHolder=h.fromId;
  // No additional stockroom collection: custody moves directly between people.
  releasePartner(s,oldHolder,j.id);
  j.workerId=h.toId;j.origin=[...h.incomingOrigin];j.stage=h.fromStage;j.remaining=h.fromRemaining;
  j.latestPos237=[...h.meeting];j.handover237=null;j.blocked='';j.stuck=0;j.retries=0;j.resumeStage=h.previousResumeStage||null;
  const v=syncCustody(j,s);if(j.partCollected){v.state='carried';v.holderId=h.toId;v.point=null;}v.transfers=(v.transfers||0)+1;
  history(s,j,'completed',{fromId:oldHolder,toId:h.toId,reason:h.reason,partState:v.state,progress:num(j.elapsedWork),partCode:v.code});
  Q()?.persist?.();
 }
}
function beforeTick(dt,s,d){
 db(s);
 for(const j of d.jobs){
  if(j.stage==='queued'){if(j.fieldCache)syncCustody(j,s);continue;}
  if(j.stage==='handover')continue;
  const a=s.agents.find(a=>a.id===j.workerId);
  if(!a||!['collect','collect-time','travel','inspect','diagnose','repair','restart'].includes(j.stage))continue;
  j.latestPos237=point(a);
  if(j.partCollected||j.partReserved||j.workDone)syncCustody(j,s);
  // Prepare a physical overlap before the shift boundary. This is only about
  // staff continuity; the game never purchases or consumes a part here.
  if(db(s).auto&&Q()?.shiftActive?.(a)&&!Q()?.shiftActive?.(a,num(s.time)+16))request(j.id,{reason:'shift',automatic:true});
 }
}
const activeStage=j=>['collect','collect-time','travel','inspect','diagnose','repair','restart'].includes(j.stage);
function render(){
 const s=Q()?.state?.(),rows=document.getElementById('dl236Rows');if(!s||!rows)return;
 const jobs=T()?.db?.(s)?.jobs||[],v=t();
 // Compact status inside the existing beginner-friendly repair tracker.
 for(let i=0;i<Math.min(8,jobs.length);i++){
  const j=jobs[i],card=rows.children[i];if(!card||!card.matches('article'))continue;
  let extra=card.querySelector('.dl237-continuity');if(!extra){extra=document.createElement('div');extra.className='dl237-continuity';card.append(extra);}extra.replaceChildren();
  const custody=syncCustody(j,s);
  const stat=document.createElement('small');stat.textContent=`${v.parts}: ${custody.state==='carried'?v.carried+' #'+(custody.holderId??j.workerId):custody.state==='reserved'?v.reserved:custody.state==='ground'?v.stored+' ('+custody.point?.join(', ')+')':custody.state==='consumed'?v.consumed:v.none}`;extra.append(stat);
  if(j.stage==='handover'&&j.handover237){const h=j.handover237,say=document.createElement('strong');say.textContent=`${v.transfer}: #${h.fromId} → #${h.toId}`;const detail=document.createElement('small');detail.textContent=h.phase==='walking'?v.travel:v.sign;extra.append(say,detail);const status=card.querySelector('.dl236-status');if(status)status.textContent=v.transfer;}
  else if(j.fieldCache&&j.stage==='queued'){const note=document.createElement('small');note.textContent=v.recover;extra.append(note);}
  if(activeStage(j)){const b=document.createElement('button');b.type='button';b.className='dl237-button';b.dataset.dl237Reassign=j.id;b.textContent=v.emergency;extra.append(b);}
 }
 let recent=document.getElementById('dl237History');if(!recent){recent=document.createElement('small');recent.id='dl237History';recent.className='dl237-history';rows.parentNode.append(recent);}
 const last=db(s).history.find(h=>['completed','safe-park'].includes(h.action));
 recent.textContent=last?`${v.history}: ${last.key} · ${last.action==='completed'?`#${last.fromId} → #${last.toId}`:v.stored}`:v.need;
}
function bind(){
 const chain=window.DocklineChain236;if(!chain)return;
 const baseRender=chain.render.bind(chain);
 chain.render=function(){baseRender();render();};
 const root=document.getElementById('dl236Tracker');if(root){root.addEventListener('click',e=>{
  const btn=e.target.closest('[data-dl237-reassign]');if(!btn)return;
  const res=request(Number(btn.dataset.dl237Reassign),{reason:'manual'});
  if(!res.ok){window.alert(t()[res.reason]||res.reason);}chain.render();
 });}
 chain.render();
}
function drawMap({ctx,camera,proj,state:s}){
 if(!ctx||!proj||!s)return;const scale=camera?.scale||1;
 for(const j of T()?.db?.(s)?.jobs||[]){
  const h=j.handover237;
  if(h){const p=proj(h.meeting[0]+.5,h.meeting[1]+.5,16);ctx.save();ctx.fillStyle='#152d41dc';ctx.fillRect(p[0]-19*scale,p[1]-29*scale,38*scale,16*scale);ctx.fillStyle='#bbf8d1';ctx.font=`bold ${Math.max(8,9*scale)}px sans-serif`;ctx.textAlign='center';ctx.fillText('↔ '+h.fromId+' / '+h.toId,p[0],p[1]-17*scale);ctx.restore();}
  if(j.stage==='queued'&&j.fieldCache?.point){const p=proj(j.fieldCache.point[0]+.5,j.fieldCache.point[1]+.5,10);ctx.save();ctx.fillStyle='#f4c85b';ctx.fillRect(p[0]-5*scale,p[1]-6*scale,10*scale,8*scale);ctx.strokeStyle='#674a1b';ctx.strokeRect(p[0]-5*scale,p[1]-6*scale,10*scale,8*scale);ctx.restore();}
 }
}
window.DocklineHandover237={db,ledger,syncCustody,request,advance,beforeTick,onDispatch,onCollected,onAbandon,onRestart,drawMap,render,cancel,version:'2.3.7'};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
})();

