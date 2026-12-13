
/* Dockline v2.2.6 — Automatic Maintenance Teams & Repair Operations.
   Existing paid workers physically walk to a reachable merge service point.
   A repair remains blocked until actual inspection/service completes; faults
   continue to hold incoming cartons while technicians travel or work.
 */
(()=>{'use strict';
const $=id=>document.getElementById(id), Q=()=>window.DocklineQA, M=()=>window.DocklineMaintenance225;
const PART={signal:{name:'Signal controller',cost:450,labor:200},gate:{name:'Diverter mechanism',cost:650,labor:250},sensor:{name:'Scanner sensor',cost:220,labor:130},service:{name:'Lubricant kit',cost:80,labor:100}};
const I={
 en:{title:'🧰 Maintenance Teams & Repair Operations',sub:'Real workers inspect, repair and return from conveyor junctions.',show:'Show teams',hide:'Hide teams',auto:'Automatic repair approval',budget:'Automatic daily budget (€)',interval:'Preventive interval (game hours)',on:'On — limited by budget',off:'Off — confirm each repair',available:'Available technicians',tasks:'Active maintenance jobs',none:'No active maintenance visits.',parts:'Spare parts',stock:'in stock',buy:'Buy part',summary:'{workers} technicians available · {jobs} active repairs · €{used} / €{budget} auto budget used today',hint:'All technicians are existing paid employees. Part purchases charge immediately; service fees are charged after actual repair. Existing faults are never cleared early.',sent:'Technician dispatched',travel:'Travelling to machine',inspect:'Inspecting machine',repair:'Repairing',return:'Returning to duty',funds:'Waiting for service funds',offshift:'Waiting for assigned shift',route:'No reachable technician route',busy:'No on-shift free employee',missing:'Machine is no longer available',confirm:'Dispatch employee #{id} to {key}? Total repair cost €{total} (part now €{part}, service after completion €{labor}).',confirmPart:'Purchase {name} for €{price}?',confirmAuto:'Enable automatic maintenance up to your daily budget? Eligible repairs will purchase parts without additional prompts.',budgetWarn:'Insufficient budget or cash. No automatic purchase made.',noFunds:'Insufficient cash for repair.',saved:'Auto budget updated',pending:'Machine already has an assigned technician',status:'Machine',worker:'Employee',stage:'Progress',cost:'Cost',complete:'Completed',noNeed:'No service required',healthy:'Ready',preventive:'Preventive service',paused:'No automatic approval. Review the faults panel to dispatch.',restart:'Machine restarted',reached:'At the machine'},
 de:{title:'🧰 WARTUNGSTEAMS & REPARATUREN',sub:'Echte Mitarbeiter gehen zur Maschine, prüfen und reparieren sie.',show:'Teams zeigen',hide:'Teams schließen',auto:'Automatische Reparaturfreigabe',budget:'Automatisches Tagesbudget (€)',interval:'Wartungsintervall (Spielstunden)',on:'Ein — Budget begrenzt',off:'Aus — manuell bestätigen',available:'Verfügbare Techniker',tasks:'Aktive Wartungsaufträge',none:'Keine aktiven Wartungsbesuche.',parts:'Ersatzteile',stock:'auf Lager',buy:'Teil kaufen',summary:'{workers} Techniker frei · {jobs} Aufträge · €{used} / €{budget} Tagesbudget genutzt',hint:'Bestehende Mitarbeiter mit normalem Lohn. Teile beim Kauf, Arbeit bei Abschluss bezahlt. Fehler bleiben bis dahin bestehen.',sent:'Techniker entsandt',travel:'Unterwegs',inspect:'Maschine prüfen',repair:'Reparatur',return:'Zurück zur Arbeit',funds:'Wartet auf Geld',offshift:'Wartet auf Schicht',route:'Keine zugängliche Route',busy:'Kein freier Mitarbeiter',missing:'Maschine fehlt',confirm:'Mitarbeiter #{id} zu {key} schicken? Gesamtkosten €{total}, Teil €{part} jetzt, Arbeit €{labor} später.',confirmPart:'{name} für €{price} kaufen?',confirmAuto:'Automatische Reparaturen bis zum Tagesbudget erlauben?',budgetWarn:'Budget oder Geld zu niedrig.',noFunds:'Zu wenig Geld.',saved:'Budget aktualisiert',pending:'Techniker bereits zugewiesen',status:'Maschine',worker:'Mitarbeiter',stage:'Status',cost:'Kosten',complete:'Fertig',noNeed:'Keine Wartung nötig',healthy:'Bereit',preventive:'Vorbeugende Wartung',paused:'Automatik aus. Störungen manuell bearbeiten.',restart:'Maschine neu gestartet',reached:'An der Maschine'},
 pl:{title:'🧰 ZESPOŁY SERWISOWE I NAPRAWY',sub:'Pracownicy dochodzą do urządzeń, kontrolują je i naprawiają.',show:'Pokaż zespoły',hide:'Ukryj zespoły',auto:'Automatyczne naprawy',budget:'Dzienny budżet automatu (€)',interval:'Okres przeglądów (godziny gry)',on:'Wł. — w granicach budżetu',off:'Wył. — potwierdzaj',available:'Dostępni technicy',tasks:'Aktywne zadania serwisowe',none:'Brak zadań.',parts:'Części zamienne',stock:'na magazynie',buy:'Kup część',summary:'{workers} dostępnych · {jobs} zadań · €{used} / €{budget} budżetu',hint:'Wykorzystuje obecnych pracowników. Zakup części jest natychmiastowy, praca płatna po naprawie.',sent:'Wysłano technika',travel:'Idzie do maszyny',inspect:'Kontroluje',repair:'Naprawia',return:'Wraca',funds:'Brak środków',offshift:'Czeka na zmianę',route:'Brak dostępnej trasy',busy:'Brak dostępnego pracownika',missing:'Brak maszyny',confirm:'Wysłać pracownika #{id} do {key}? Koszt €{total}: część teraz €{part}, praca potem €{labor}.',confirmPart:'Kupić {name} za €{price}?',confirmAuto:'Włączyć automatyczne naprawy do dziennego limitu?',budgetWarn:'Brak budżetu lub gotówki.',noFunds:'Za mało pieniędzy.',saved:'Budżet zapisany',pending:'Technik już przydzielony',status:'Maszyna',worker:'Pracownik',stage:'Etap',cost:'Koszt',complete:'Gotowe',noNeed:'Serwis zbędny',healthy:'Gotowe',preventive:'Konserwacja',paused:'Tryb auto wyłączony.',restart:'Maszyna działa',reached:'Na miejscu'},
 az:{title:'🧰 TEXNİKİ XİDMƏT QRUPLARI',sub:'Real işçilər maşına gedir, yoxlayır və təmir edir.',show:'Qrupları göstər',hide:'Qrupları gizlət',auto:'Avtomatik təmir icazəsi',budget:'Günlük avtomatik büdcə (€)',interval:'Xidmət aralığı (oyun saatı)',on:'Açıq — büdcə limitli',off:'Bağlı — təsdiqlə',available:'Mövcud texniklər',tasks:'Aktiv təmir tapşırıqları',none:'Aktiv təmir yoxdur.',parts:'Ehtiyat hissələri',stock:'anbarda',buy:'Hissə al',summary:'{workers} mövcud · {jobs} təmir · €{used} / €{budget} büdcə',hint:'Mövcud maaşlı işçilər işləyir. Hissə indi, iş isə təmir bitəndə ödənilir.',sent:'Texnik göndərildi',travel:'Maşına gedir',inspect:'Yoxlayır',repair:'Təmir edir',return:'İşə qayıdır',funds:'Ödəniş gözləyir',offshift:'Növbəni gözləyir',route:'Yol yoxdur',busy:'Boş işçi yoxdur',missing:'Maşın yoxdur',confirm:'#{id} işçisini {key} üçün göndərək? Ümumi €{total}, hissə indi €{part}, iş sonra €{labor}.',confirmPart:'{name} €{price} alınsın?',confirmAuto:'Günlük limitlə avtomatik təmirləri açmaq?',budgetWarn:'Büdcə və ya pul çatmır.',noFunds:'Pul çatmır.',saved:'Büdcə saxlanıldı',pending:'Texnik artıq təyin edilib',status:'Maşın',worker:'İşçi',stage:'Mərhələ',cost:'Qiymət',complete:'Bitdi',noNeed:'Təmir lazım deyil',healthy:'Hazır',preventive:'Profilaktika',paused:'Avtomatik icazə bağlıdır.',restart:'Maşın yenidən işləyir',reached:'Maşının yanında'},
 ru:{title:'🧰 БРИГАДЫ РЕМОНТА И ОБСЛУЖИВАНИЕ',sub:'Сотрудники подходят к машинам, осматривают и ремонтируют их.',show:'Показать бригады',hide:'Скрыть бригады',auto:'Автоматическое согласование',budget:'Автобюджет за день (€)',interval:'Период обслуживания (игровые часы)',on:'Вкл. — в пределах бюджета',off:'Выкл. — подтверждать',available:'Доступные техники',tasks:'Работы по обслуживанию',none:'Нет активных работ.',parts:'Запчасти',stock:'на складе',buy:'Купить',summary:'{workers} доступно · {jobs} задач · €{used} / €{budget} лимита',hint:'Используются текущие сотрудники. За детали платим сейчас, за работу — после ремонта.',sent:'Техник назначен',travel:'Идёт к машине',inspect:'Осмотр',repair:'Ремонт',return:'Возвращается',funds:'Ожидание оплаты',offshift:'Ожидание смены',route:'Нет доступного пути',busy:'Нет свободного сотрудника',missing:'Машина отсутствует',confirm:'Направить работника #{id} к {key}? Всего €{total}, деталь €{part} сейчас, работа €{labor} после.',confirmPart:'Купить {name} за €{price}?',confirmAuto:'Включить автоматический ремонт в пределах дневного лимита?',budgetWarn:'Недостаточно бюджета или средств.',noFunds:'Недостаточно денег.',saved:'Бюджет сохранён',pending:'Техник уже назначен',status:'Машина',worker:'Работник',stage:'Этап',cost:'Стоимость',complete:'Готово',noNeed:'Обслуживание не требуется',healthy:'Готово',preventive:'Профилактика',paused:'Автоматическое согласование выключено.',restart:'Машина снова работает',reached:'У машины'}
};
const PART_NAMES={
 en:['Signal controller','Diverter mechanism','Scanner sensor','Lubricant kit'],
 de:['Signalsteuerung','Weichenmechanik','Scannersensor','Schmiermittelset'],
 pl:['Sterownik sygnału','Mechanizm rozdzielacza','Czujnik skanera','Zestaw smarów'],
 az:['Siqnal idarəedicisi','Yönləndirici mexanizm','Skaner sensoru','Yağlama dəsti'],
 ru:['Сигнальный контроллер','Механизм отвода','Датчик сканера','Комплект смазки']
};
const partName=kind=>(PART_NAMES[window.DocklineI18n?.getLanguage?.()]||PART_NAMES.en)[['signal','gate','sensor','service'].indexOf(kind)]||PART[kind]?.name||kind;
const lang=()=>I[window.DocklineI18n?.getLanguage?.()]||I.en;
const text=(s,args={})=>s.replace(/\{(\w+)\}/g,(_,k)=>String(args[k]??''));
const errorText=(reason)=>({funds:lang().noFunds,route:lang().route,busy:lang().busy,missing:lang().missing,'not-needed':lang().noNeed,pending:lang().pending,budget:lang().budgetWarn,stale:lang().missing}[reason]||reason);
const state=()=>Q()?.state?.(); const finite=(v,d=0)=>Number.isFinite(+v)?+v:d;
const cost=(kind)=>PART[kind]?.cost||0; const labor=(kind)=>PART[kind]?.labor||0;
let open=false,renderSig='',lastTickBySite=new WeakMap();
function db(s=state()){if(!s)return {auto:false,budget:1200,used:0,day:1,parts:{},jobs:[],history:[],next:1,interval:8,lastService:{}};
 if(!s.maintenanceTeams226||typeof s.maintenanceTeams226!=='object')s.maintenanceTeams226={auto:false,budget:1200,used:0,day:s.day,parts:{},jobs:[],history:[],next:1,interval:8,lastService:{}};
 const d=s.maintenanceTeams226;
 d.parts=d.parts&&typeof d.parts==='object'&&!Array.isArray(d.parts)?d.parts:{};
 d.jobs=Array.isArray(d.jobs)?d.jobs:[];d.history=Array.isArray(d.history)?d.history:[];
 d.budget=Math.min(100000,Math.max(0,finite(d.budget,1200)));d.interval=Math.max(1,Math.min(72,finite(d.interval,8)));d.lastService=d.lastService&&typeof d.lastService==='object'?d.lastService:{};
 if(typeof d.auto!=='boolean')d.auto=false;
 if(d.day!==s.day){d.day=s.day;d.used=0;}
 d.used=Math.max(0,finite(d.used));d.next=Math.max(1,Math.floor(finite(d.next,1)));
 for(const k of Object.keys(PART))d.parts[k]=Math.max(0,Math.floor(finite(d.parts[k])));
 return d;
}
function candidates(s=state()){return (s?.agents||[]).filter(a=>['worker','picker','packer'].includes(a.kind)&&!a.work&&!a.trafficYield&&!Q()?.employeeDefaults(a)?.maintenance226&&Q()?.staffAvailable?.(a)&&!window.DocklineArchitecture?.isVisiting?.(a.id)&&!window.DocklineUpperLabor211?.assignmentFor?.(a.id));}
function nearest(a,key,s=state()){
 const [x,y]=key.split(',').map(Number),pos=Q()?.lifePosition?.(a)||[a.x,a.y];
 const options=[[x+1,y],[x-1,y],[x,y+1],[x,y-1]];
 let found=null;
 for(const dest of options){if(dest[0]<0||dest[1]<0||dest[1]>=s.h||dest[0]>=s.w)continue;
  const route=Q()?.maintenanceWorkerPath?.([Math.round(pos[0]),Math.round(pos[1])],dest);
  if(!route?.length)continue;
  if(!found||route.length<found.route.length)found={dest,route};
 }
 return found;
}
function quote(key,s=state()){
 const entry=M()?.unit(key,s);if(!entry)return null;
 const kind=entry.fault||'service';if(!entry.fault&&finite(entry.wear)<1)return null;
 const p=PART[kind],d=db(s);return {kind,part:p.cost,labor:p.labor,total:p.cost+p.labor,needed:d.parts[kind]===0};
}
function spend(s,amount,reason){if(!amount)return;
 s.cash-=amount;s.expenses+=amount;window.DocklineFinance?.tagExpense?.(amount,Q()?.currentSiteId?.()||1,'warehouse.maintenance.parts',reason);
}
function buyPart(kind,confirm=true){const s=state(),d=db(s),p=PART[kind];if(!s||!p)return {ok:false,reason:'unknown'};
 if(s.cash<p.cost)return {ok:false,reason:'funds'};
 if(confirm&&!window.confirm(text(lang().confirmPart,{name:partName(kind),price:p.cost})))return {ok:false,reason:'cancel'};
 if(s.cash<p.cost)return {ok:false,reason:'funds'};
 spend(s,p.cost,partName(kind)+' spare part');d.parts[kind]++;Q()?.persist?.();render(true);return {ok:true,spent:p.cost};
}
function request(key,opt={}){
 const s=state(),d=db(s),t=lang(),q=quote(key,s);if(!q)return {ok:false,reason:'not-needed'};
 if(d.jobs.some(j=>j.key===key))return {ok:false,reason:'pending'};
 const chosen=candidates(s).map(a=>({a,path:nearest(a,key,s)})).filter(r=>r.path).sort((a,b)=>a.path.route.length-b.path.route.length)[0];
 if(!chosen)return {ok:false,reason:candidates(s).length?'route':'busy'};
 const partDue=q.needed?q.part:0, laborDue=q.labor, total=partDue+laborDue;
 if(s.cash<total)return {ok:false,reason:'funds'};
 if(opt.auto){if(!d.auto||d.used+total>d.budget)return {ok:false,reason:'budget'};}
 else if(opt.confirm!==false&&!window.confirm(text(t.confirm,{id:chosen.a.id,key,total,part:partDue,labor:laborDue})))return {ok:false,reason:'cancel'};
 if(!M()?.unit(key,s)||quote(key,s)?.kind!==q.kind||s.cash<total||d.jobs.some(j=>j.key===key)||Q()?.employeeDefaults(chosen.a)?.maintenance226)return {ok:false,reason:'stale'};
 if(q.needed){spend(s,q.part,partName(q.kind)+' spare part');d.parts[q.kind]++;}
 d.parts[q.kind]--;if(opt.auto)d.used+=total;
 const job={id:d.next++,key,kind:q.kind,workerId:chosen.a.id,stage:'travel',target:chosen.path.dest,origin:[chosen.a.x,chosen.a.y],remaining:20,totalRemaining:20,partCredit:q.part,laborDue,automatic:!!opt.auto,startedDay:s.day};
 d.jobs.push(job);
 const h=Q()?.employeeDefaults(chosen.a);h.maintenance226=job.id;const l=h.life;l.x=chosen.a.x;l.y=chosen.a.y;l.transit=true;l.arrived=false;l.kind='maintenance';l.route=[];
 Q()?.persist?.();render(true);return {ok:true,workerId:chosen.a.id,partSpent:partDue,total,jobId:job.id};
}
function tick(dt){const s=state();if(!s||!s.running)return; const d=db(s);
 for(const job of [...d.jobs]){
  const a=s.agents.find(a=>a.id===job.workerId);if(!a){job.stage='missing';continue;}
  const h=Q()?.employeeDefaults(a),l=h.life;
  if(job.stage==='travel'||job.stage==='return'){
   const dest=job.stage==='travel'?job.target:job.origin;
   l.transit=true;l.kind=job.stage==='return'?'return':'maintenance';
   const arrived=Q()?.lifeFollow?.(l,dest,dt);
   if(arrived){l.arrived=true;job.stage=job.stage==='travel'?'inspect':'done';job.remaining=job.stage==='inspect'?20:0;
    if(job.stage==='done'){h.maintenance226=null;l.transit=false;l.route=[];l.kind='work';l.arrived=false;d.jobs=d.jobs.filter(j=>j.id!==job.id);d.history.unshift({key:job.key,kind:job.kind,workerId:a.id,day:s.day,at:Q()?.gameTimeAbsolute?.()||0,result:'completed'});d.lastService[job.key]=Q()?.gameTimeAbsolute?.()||0;d.history.length=Math.min(20,d.history.length);Q()?.persist?.();}
   }
  }else if(job.stage==='inspect'){
   if(!Q()?.shiftActive?.(a)){job.blocked='offshift';continue;}job.blocked='';job.remaining=Math.max(0,job.remaining-dt);
   if(job.remaining<=0){job.stage='repair';job.remaining=job.kind==='service'?48:95;job.totalRemaining=job.remaining;}
  }else if(job.stage==='repair'||job.stage==='funds'){
   if(!Q()?.shiftActive?.(a)){job.blocked='offshift';continue;}job.blocked='';
   if(job.stage==='funds'&&s.cash>=job.laborDue)job.stage='repair';
   if(job.stage==='funds')continue;
   job.remaining=Math.max(0,job.remaining-dt);
   if(job.remaining>0)continue;
   if(s.cash<job.laborDue){job.stage='funds';job.blocked='funds';continue;}
   const fault=M()?.unit(job.key,s)?.fault;
   if((job.kind==='service'&&!fault)||(fault===job.kind)){
    const result=M()?.service?.(job.key,false,{credit:job.partCredit});
    if(!result?.ok){job.stage=result?.reason==='funds'?'funds':'return';if(job.stage==='funds')job.blocked='funds';}
    else job.stage='return';
   }else{d.parts[job.kind]++;job.stage='return';} // Retain unused part if machinery changed.
  }
 }
 if(d.auto){const time=Q()?.gameTimeAbsolute?.()||0;const queued=M()?.units?.(s).filter(x=>x.unit.fault||x.unit.wear>=60||(x.unit.wear>=20&&time-finite(d.lastService[x.key])>=d.interval*300))||[];
  for(const u of queued.slice(0,3)){if(d.jobs.some(j=>j.key===u.key))continue;const r=request(u.key,{auto:true,confirm:false});if(r.ok)break;}
 }
}
function labelStage(job){const t=lang();return t[job.stage]||job.stage;}
function render(force=false){const s=state(),root=$('dl226Teams');if(!root||!s)return;const d=db(s),t=lang(),available=candidates(s).length;
 const sig=JSON.stringify([window.DocklineI18n?.getLanguage?.(),open,s.day,s.cash,d.auto,d.budget,d.interval,d.used,d.parts,d.jobs.map(j=>[j.id,j.stage,Math.floor(j.remaining),j.blocked]),available]);if(sig===renderSig&&!force)return;renderSig=sig;
 $('dl226Title').textContent=t.title;$('dl226Subtitle').textContent=t.sub;$('dl226Toggle').textContent=open?t.hide:t.show;$('dl226Toggle').setAttribute('aria-expanded',String(open));$('dl226Body').hidden=!open;
 if(!open)return;
 $('dl226AutoLabel').textContent=t.auto;$('dl226BudgetLabel').textContent=t.budget;$('dl226IntervalLabel').textContent=t.interval;
 const sel=$('dl226Auto');sel.replaceChildren(new Option(t.off,'off'),new Option(t.on,'on'));sel.value=d.auto?'on':'off';
 $('dl226Budget').value=String(d.budget);$('dl226Interval').value=String(d.interval);
 $('dl226Summary').textContent=text(t.summary,{workers:available,jobs:d.jobs.length,used:d.used,budget:d.budget});$('dl226Hint').textContent=t.hint;
 const parts=$('dl226Parts');parts.replaceChildren();const heading=document.createElement('h4');heading.textContent=t.parts;parts.append(heading);
 for(const [kind,p] of Object.entries(PART)){const row=document.createElement('div');row.className='dl226-row';const desc=document.createElement('span');desc.textContent=`${partName(kind)} · ${d.parts[kind]} ${t.stock} · €${p.cost}`;const b=document.createElement('button');b.type='button';b.dataset.part=kind;b.textContent=t.buy;row.append(desc,b);parts.append(row);}
 const jobs=$('dl226Jobs');jobs.replaceChildren();const jhead=document.createElement('h4');jhead.textContent=t.tasks;jobs.append(jhead);
 if(!d.jobs.length){const p=document.createElement('p');p.textContent=t.none;jobs.append(p);}
 for(const j of d.jobs){const row=document.createElement('div');row.className='dl226-row';const data=document.createElement('div');const strong=document.createElement('strong');strong.textContent=`${t.status} ${j.key} · ${t.worker} #${j.workerId}`;const small=document.createElement('small');small.textContent=`${labelStage(j)} · ${j.stage==='repair'?Math.ceil(j.remaining)+'s · ':''}€${j.laborDue} ${t.cost}`;data.append(strong,small);const focus=document.createElement('button');focus.type='button';focus.dataset.focus=j.key;focus.textContent='⌖';row.append(data,focus);jobs.append(row);}
}
function drawMap({ctx,camera,proj,state:s}){if(!ctx||!camera||!proj||!s)return;
 const sc=camera.scale||1,d=db(s),anim=performance.now()/180;
 for(const done of (d.history||[]).slice(0,5)){if(done.result!=='completed'||!Number.isFinite(done.at)||((Q()?.gameTimeAbsolute?.()||0)-done.at)>15)continue;const [x,y]=done.key.split(',').map(Number),pt=proj(x+.5,y+.5,16);ctx.save();ctx.strokeStyle='#80f9a9';ctx.lineWidth=Math.max(1,2*sc);ctx.beginPath();ctx.arc(pt[0],pt[1],(11+3*Math.sin(anim/2))*sc,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#d5ffe1';ctx.font=`bold ${Math.max(9,9*sc)}px system-ui`;ctx.textAlign='center';ctx.fillText('✓',pt[0],pt[1]-13*sc);ctx.restore();}
 for(const j of d.jobs){const [x,y]=j.key.split(',').map(Number),p=proj(x+.5,y+.5,15);
  ctx.save();ctx.strokeStyle=j.stage==='repair'?'#8ee5ff':'#ffcf82';ctx.lineWidth=Math.max(1,1.6*sc);ctx.setLineDash([3*sc,3*sc]);ctx.beginPath();ctx.arc(p[0],p[1],13*sc,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
  const a=s.agents.find(a=>a.id===j.workerId);if(a){const l=Q()?.employeeDefaults(a)?.life||{},where=l.transit?[l.x,l.y]:[a.x,a.y];const w=proj(where[0]+.5,where[1]+.5,10);
    ctx.fillStyle='#d29a55';ctx.strokeStyle='#f4dba3';ctx.lineWidth=Math.max(.7,sc*.8);ctx.fillRect(w[0]+4*sc,w[1]-9*sc,7*sc,6*sc);ctx.strokeRect(w[0]+4*sc,w[1]-9*sc,7*sc,6*sc);
    if(j.stage==='repair'||j.stage==='inspect'){ctx.strokeStyle='#a5eeff';ctx.lineWidth=2*sc;ctx.beginPath();ctx.moveTo(w[0]+10*sc,w[1]-10*sc);ctx.lineTo(w[0]+12*sc+Math.sin(anim)*3*sc,w[1]-18*sc);ctx.stroke();}
  }
  ctx.fillStyle='rgba(12,31,43,.9)';ctx.fillRect(p[0]-18*sc,p[1]-28*sc,36*sc,12*sc);ctx.fillStyle='#fff1b5';ctx.font=`bold ${Math.max(8,8*sc)}px system-ui`;ctx.textAlign='center';ctx.fillText(j.stage==='repair'?'🔧':'⚠',p[0],p[1]-19*sc);ctx.restore();
 }
}
function bind(){if(!$('dl226Teams'))return;
 $('dl226Toggle').addEventListener('click',()=>{open=!open;render(true);});
 $('dl226Auto').addEventListener('change',e=>{const d=db();if(e.target.value==='on'){if(!window.confirm(lang().confirmAuto)){render(true);return;}d.auto=true;}else d.auto=false;Q()?.persist?.();render(true);});
 $('dl226Budget').addEventListener('change',e=>{db().budget=Math.max(0,Math.min(100000,finite(e.target.value,1200)));Q()?.persist?.();render(true);});
 $('dl226Interval').addEventListener('change',e=>{db().interval=Math.max(1,Math.min(72,finite(e.target.value,8)));Q()?.persist?.();render(true);});
 $('dl226Parts').addEventListener('click',e=>{const btn=e.target.closest('[data-part]');if(!btn)return;const r=buyPart(btn.dataset.part,true);if(!r.ok&&r.reason==='funds')window.alert(lang().noFunds);});
 $('dl226Jobs').addEventListener('click',e=>{const btn=e.target.closest('[data-focus]');if(!btn)return;const [x,y]=btn.dataset.focus.split(',').map(Number);if(innerWidth<=830)$('mobileCloseOps')?.click();window.DocklineFloors205?.selectFloor?.(1);window.DocklineGraphics?.manualCamera?.();Q()?.focusAt?.(x+.5,y+.5,1.9);});
 setInterval(()=>{if(open)render();},1400);render(true);
}
window.DocklineMaintenanceTeams226={db,candidates,nearest,quote,buyPart,request,tick,drawMap,errorText,refresh:()=>render(true)};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
})();

