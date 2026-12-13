
/* Dockline v2.3.8 — preventive maintenance planning and demand-aware service.
 * Uses v2.3.7 supplier physical pallet delivery and warehouse technician jobs;
 * no instant repair, fabrication of inventory, or unapproved cash debits.
 */
(()=>{'use strict';
const Q=()=>window.DocklineQA,E=()=>window.DocklineEquipment229,T=()=>window.DocklineService230,P=()=>window.DocklineParts231;
const HOUR=300,DAY=7200,TYPES=['sort','pack','conveyor','charge'],CODE=t=>t+'_service';
const isActive=o=>o&&!['delivered','failed','cancelled'].includes(o.state);
const NAMES={en:['Weighing','Packing','Conveyor','Charging'],de:['Waage','Packen','Förderband','Laden'],pl:['Waga','Pakowanie','Przenośnik','Ładowanie'],az:['Çəki','Qablaşdırma','Konveyer','Şarj'],ru:['Весы','Упаковка','Конвейер','Зарядка']};
const L={
 en:{title:'Preventive maintenance planner',hint:'Forecasts use observed wear and activity. The failure threshold is NOT a predicted breakdown date.',auto:'Automatically plan due services',cap:'Daily planning budget (€)',window:'Service window',quiet:'Low workload',night:'Night / low workload',any:'First available',head:'Equipment wear outlook',observed:'Observed',unknown:'Insufficient activity data',risk:'Wear level',low:'Low',watch:'Watch',due:'Service due',critical:'High failure exposure',eta:'To service threshold',hours:'game-hours',plan:'Plan physical service',cancel:'Cancel plan',prep:'Prepare service kit',active:'Active technician',ready:'Waiting for quiet window',supplier:'Waiting for physical supplier delivery',stock:'Kit in stock',prep:'Waiting for service kit',staff:'Waiting for technician / route',funds:'Insufficient in-game funds or daily budget',done:'Service completed',current:'Current work',busy:'Warehouse busy',clock:'Outside preferred hours',cash:'Service',comparison:'Financial comparison (illustrative)',cost:'Service cost',repair:'Repair cost',breakEven:'Break-even assumed breakdown chance',uncertainty:'Assumes one prevented repair and 100% prevention effectiveness. Actual probabilities, prevention effectiveness and lost revenue are unknown.',history:'Completed planned services',alert:'Enabling automatic plans authorizes in-game service-kit purchases and technician labor within the chosen daily budget. Physical service is never instant. Continue?',approve:'Schedule physical service for this machine? The game may spend up to the listed service cost as stock and staff become available.',pending:'Already planned',resumed:'Waiting for restart / shift recovery',max:'Spending today',notes:'Parts are purchased once, delivered to a stockroom, collected by a technician, and consumed during service.',scenario:'Hypothetical 25% / 50% repair exposure',estimateCost:'Estimated supplier quote + labor'},
 de:{title:'Vorbeugende Wartungsplanung',hint:'Prognosen nutzen beobachteten Verschleiß. Der Schwellenwert ist KEIN Ausfalldatum.',auto:'Fällige Wartungen automatisch planen',cap:'Tagesbudget für Planung (€)',window:'Wartungsfenster',quiet:'Geringe Auslastung',night:'Nachts / geringe Auslastung',any:'Sobald möglich',head:'Verschleißprognose',observed:'Gemessen',unknown:'Zu wenige Betriebsdaten',risk:'Verschleiß',low:'Niedrig',watch:'Beobachten',due:'Wartung fällig',critical:'Hohes Ausfallrisiko',eta:'Bis zur Wartungsgrenze',hours:'Spielstunden',plan:'Wartung planen',cancel:'Plan entfernen',prep:'Wartungsteil bestellen',active:'Techniker arbeitet',ready:'Wartet auf ruhiges Zeitfenster',supplier:'Wartet auf echte Lieferung',stock:'Teil im Lager',prep:'Wartungsteil fehlt',staff:'Wartet auf Techniker / Route',funds:'Nicht genug Geld oder Tagesbudget',done:'Wartung abgeschlossen',current:'Aktuelle Arbeit',busy:'Lager stark ausgelastet',clock:'Außerhalb des Zeitfensters',cash:'Wartung',comparison:'Finanzieller Vergleich (Beispiel)',cost:'Wartungskosten',repair:'Reparaturkosten',breakEven:'Annahme: Break-even-Ausfallchance',uncertainty:'Annahme: Ein verhinderter Schaden und 100% Wirksamkeit. Tatsächliche Wahrscheinlichkeiten, Wirkung und Umsatzverlust unbekannt.',history:'Erledigte Planwartungen',alert:'Automatische Planung darf Teile und Lohn innerhalb des Tagesbudgets bezahlen. Keine Sofortreparatur. Fortfahren?',approve:'Echte Wartung für diese Maschine planen? Kosten bis zum angegebenen Servicepreis möglich.',pending:'Schon geplant',resumed:'Warten auf Neustart / Schichtübergabe',max:'Heute ausgegeben',notes:'Teile werden einmal gekauft, geliefert, physisch geholt und bei der Wartung verbraucht.',scenario:'Hypothetisch 25% / 50% Reparaturrisiko',estimateCost:'Geschätzte Lieferkosten + Lohn'},
 pl:{title:'Plan konserwacji zapobiegawczej',hint:'Prognozy oparto na zużyciu i pracy urządzeń. Próg NIE wskazuje daty awarii.',auto:'Automatycznie planuj konserwację',cap:'Dzienny limit planowania (€)',window:'Okno serwisu',quiet:'Małe obciążenie',night:'Noc / małe obciążenie',any:'Pierwsza dostępna chwila',head:'Prognoza zużycia',observed:'Pomiar',unknown:'Za mało danych',risk:'Zużycie',low:'Niskie',watch:'Obserwuj',due:'Serwis wymagany',critical:'Wysokie ryzyko',eta:'Do progu serwisu',hours:'godzin gry',plan:'Zaplanuj serwis',cancel:'Anuluj plan',prep:'Zamów część',active:'Technik pracuje',ready:'Czeka na spokojny okres',supplier:'Oczekuje na fizyczną dostawę',stock:'Część w magazynie',prep:'Brakuje części serwisowej',staff:'Czeka na technika / drogę',funds:'Brak pieniędzy lub limitu',done:'Serwis ukończony',current:'Obecna praca',busy:'Duże obciążenie magazynu',clock:'Poza godzinami',cash:'Serwis',comparison:'Porównanie finansowe (szacunek)',cost:'Koszt serwisu',repair:'Koszt naprawy',breakEven:'Zakładany próg opłacalności',uncertainty:'Założenie: jedna uniknięta naprawa, 100% skuteczności. Rzeczywiste ryzyko, skuteczność i utracone przychody nieznane.',history:'Wykonane konserwacje',alert:'Automatyka może kupować części i opłacać techników w ramach budżetu. Bez natychmiastowej naprawy. Kontynuować?',approve:'Zaplanować realny serwis? Możliwe wydatki do podanego limitu.',pending:'Zaplanowano',resumed:'Czeka na restart / zmianę',max:'Wydano dziś',notes:'Części są kupowane, dostarczane, odbierane i zużywane fizycznie.',scenario:'Hipotetyczne ryzyko 25% / 50%',estimateCost:'Dostawa części + robocizna (szacunek)'},
 az:{title:'Profilaktik texniki xidmət planı',hint:'Proqnoz aşınma və real işə əsaslanır. Hədd nasazlıq tarixi DEYİL.',auto:'Vaxtı çatan xidmətləri avtomatik planla',cap:'Günlük xidmət büdcəsi (€)',window:'Xidmət vaxtı',quiet:'Az iş yükü',night:'Gecə / az iş yükü',any:'İlk imkan',head:'Aşınma proqnozu',observed:'Müşahidə',unknown:'İş məlumatı azdır',risk:'Aşınma',low:'Aşağı',watch:'İzlə',due:'Xidmət vaxtıdır',critical:'Yüksək risk',eta:'Xidmət həddinə',hours:'oyun saatı',plan:'Fiziki xidmət planla',cancel:'Planı ləğv et',prep:'Hissəni sifariş et',active:'Texnik işləyir',ready:'Sakit vaxtı gözləyir',supplier:'Fiziki çatdırılmanı gözləyir',stock:'Hissə anbardadır',prep:'Xidmət hissəsi gözlənir',staff:'Texnik / yol gözləyir',funds:'Pul və ya büdcə çatmır',done:'Xidmət bitdi',current:'İş yükü',busy:'Anbar məşğuldur',clock:'Uyğun vaxt deyil',cash:'Xidmət',comparison:'Maliyyə müqayisəsi (təxmini)',cost:'Xidmət xərci',repair:'Təmir xərci',breakEven:'Fərz edilən zərərsizlik həddi',uncertainty:'Bir təmirin 100% qarşısının alındığı fərz olunur. Real ehtimal, təsir və itirilmiş gəlir bilinmir.',history:'Tamamlanan xidmətlər',alert:'Avtoplan büdcə daxilində hissə və əmək xərcləri edə bilər. Ani təmir yoxdur. Davam?',approve:'Bu maşın üçün fiziki xidmət planlaşdırılsın? Göstərilən məbləğə qədər xərc mümkündür.',pending:'Planlaşdırılıb',resumed:'Yenidən başlatma / növbə gözlənir',max:'Bu gün xərclənib',notes:'Hissələr bir dəfə alınır, çatdırılır, texnik tərəfindən götürülür və istifadə edilir.',scenario:'Fərziyyə: 25% / 50% təmir riski',estimateCost:'Təchizatçı və əmək xərci (təxmini)'},
 ru:{title:'План профилактического обслуживания',hint:'Прогноз основан на износе и работе машин. Порог НЕ является датой поломки.',auto:'Автоматически планировать сервис',cap:'Дневной бюджет (€)',window:'Окно обслуживания',quiet:'Низкая нагрузка',night:'Ночь / низкая нагрузка',any:'При первой возможности',head:'Прогноз износа',observed:'Наблюдение',unknown:'Недостаточно данных',risk:'Износ',low:'Низкий',watch:'Наблюдать',due:'Нужен сервис',critical:'Высокий риск',eta:'До порога обслуживания',hours:'игровых часов',plan:'Запланировать сервис',cancel:'Отменить план',prep:'Заказать деталь',active:'Работает техник',ready:'Ожидает низкую нагрузку',supplier:'Ожидает физическую доставку',stock:'Деталь на складе',prep:'Нужна сервисная деталь',staff:'Ожидает техника / маршрут',funds:'Мало денег или бюджета',done:'Сервис завершён',current:'Текущая работа',busy:'Склад перегружен',clock:'Вне окна',cash:'Сервис',comparison:'Финансовое сравнение (пример)',cost:'Цена сервиса',repair:'Цена ремонта',breakEven:'Порог окупаемости (допущение)',uncertainty:'Предполагается одно предотвращение ремонта со 100% эффективностью. Фактическая вероятность, эффект и потерянная выручка неизвестны.',history:'Законченные сервисы',alert:'Автопланирование может оплачивать детали и труд в пределах бюджета. Мгновенного ремонта нет. Продолжить?',approve:'Запланировать физический сервис? Возможна оплата до указанной стоимости.',pending:'Уже запланировано',resumed:'Ожидание запуска / смены',max:'Потрачено сегодня',notes:'Детали покупаются, доставляются, забираются и расходуются физически.',scenario:'Условный риск ремонта 25% / 50%',estimateCost:'Оценка доставки и работы'}
};
const lang=()=>window.DocklineI18n?.getLanguage?.()||'en',words=()=>L[lang()]||L.en;
const now=()=>Number(Q()?.gameTimeAbsolute?.()||0), clamp=(n,l,h)=>Math.max(l,Math.min(h,Number(n)||0));
function db(s=Q()?.state?.()){
 if(!s)return {auto:false,window:'quiet',budget:1600,spent:0,day:0,plans:{},samples:{},history:[],load:{avg:0,count:0,last:0}};
 if(!s.maintenancePlan238||typeof s.maintenancePlan238!=='object'||Array.isArray(s.maintenancePlan238))s.maintenancePlan238={auto:false,window:'quiet',budget:1600,spent:0,day:s.day,plans:{},samples:{},history:[],load:{avg:0,count:0,last:0}};
 const d=s.maintenancePlan238;d.auto=d.auto===true;d.window=['quiet','night','any'].includes(d.window)?d.window:'quiet';d.budget=clamp(d.budget,0,100000);d.spent=clamp(d.spent,0,100000);
 d.plans=d.plans&&typeof d.plans==='object'&&!Array.isArray(d.plans)?d.plans:{};d.samples=d.samples&&typeof d.samples==='object'?d.samples:{};d.history=Array.isArray(d.history)?d.history:[];
 d.load=d.load&&typeof d.load==='object'?d.load:{avg:0,count:0,last:0};if(d.day!==s.day){d.day=s.day;d.spent=0;}
 return d;
}
function equipment(s=Q()?.state?.()){return (E()?.installedList?.(s)||[]).filter(x=>TYPES.includes(x.type));}
function activity(s){const jobs=(s?.jobs||[]).filter(j=>j.state!=='done'&&j.status!=='done').length;
 const boxes=(s?.boxes||[]).filter(b=>b&&['atDock','toScale','toPack','toShelf','toTruck','sorted','picked','packing'].includes(b.status)).length;
 const vehicles=(s?.vehicles||[]).filter(v=>['arriving','parked','departing'].includes(v.phase)).length;
 return jobs+boxes*.4+vehicles*3;
}
function windowStatus(s,d){const load=activity(s),hour=((Number(s.time)||0)/HOUR)%24;const baseline=Number(d.load.avg)||0;
 const low=load<=Math.max(3,Math.min(13,baseline*.78+1));
 if(d.window==='any')return {ok:true,reason:'',load,low};
 if(d.window==='night'&&!(hour>=20||hour<6))return {ok:false,reason:'clock',load,low};
 return {ok:low,reason:low?'':'busy',load,low};
}
function sample(s=Q()?.state?.(),force=false){const d=db(s),clock=now();for(const {type,pos,unit:u} of equipment(s)){
  const key=type+':'+pos;let m=d.samples[key];if(!m||m.serial!==u.serial||clock<m.lastAt){m={serial:u.serial,lastAt:clock,lastCycles:Number(u.cycles)||0,rate:0,count:0,observed:0};d.samples[key]=m;}
  const elapsed=clock-(Number(m.lastAt)||0);if(elapsed<25&&!force)continue;
  const delta=Math.max(0,(Number(u.cycles)||0)-(Number(m.lastCycles)||0));
  if(elapsed>0&&delta>0&&!u.fault){const r=(Number(u.wear)||0)/(Math.max(1,Number(u.cycles)||0));const wearPerCycle=r>0&&r<3?r:({sort:.68,pack:.62,conveyor:.25,charge:.10}[type]||.2);const current=delta*wearPerCycle/elapsed;m.rate=m.count?m.rate*.65+current*.35:current;m.count++;m.observed+=delta;}
  m.lastAt=clock;m.lastCycles=Number(u.cycles)||0;
 }
}
function forecast(s,type,pos,u){const d=db(s),m=d.samples[type+':'+pos],wear=clamp(u.wear,0,100);
 const age=Math.max(0,now()-(Number(u.installedAt)||0)),aggregate=age>=HOUR&&(Number(u.cycles)||0)>=12?Math.max(0,wear/age):0;
 const rate=(m?.count&&m.observed>=3?m.rate:aggregate)||0;
 const to55=wear>=55?0:rate>0?(55-wear)/rate:null;
 const to78=wear>=78?0:rate>0?(78-wear)/rate:null;
 const risk=u.fault||wear>=78?'critical':wear>=55?'due':wear>=38?'watch':'low';
 return {wear,risk,rate,observed:Math.max(Number(m?.observed)||0,Number(u.cycles)||0),to55:Number.isFinite(to55)?Math.round(to55):null,to78:Number.isFinite(to78)?Math.round(to78):null,failures:u.failures||0};
}
function incoming(s,code){return (P()?.db?.(s)?.orders||[]).filter(o=>o.type===code&&isActive(o)).reduce((a,o)=>a+Math.max(0,(Number(o.count)||0)-(Number(o.stored)||0)),0);}
function activePlan(s,key){const plan=db(s).plans[key];return plan&&!['done','cancelled','stale'].includes(plan.status)?plan:null;}
function keyFor(type,pos){return type+':'+pos;}
function planService(type,pos,opts={}){const s=Q()?.state?.();if(!s||!TYPES.includes(type))return {ok:false,reason:'state'};
 const key=keyFor(type,pos),u=E()?.unit?.(type,pos,s),d=db(s);if(!u||u.fault||u.technician230||u.repairUntil!=null||u.wear<1)return {ok:false,reason:'not-needed'};
 if(activePlan(s,key))return {ok:false,reason:'duplicate'};
 const existing=T()?.db?.(s)?.jobs?.some(j=>j.key===key);if(existing)return {ok:false,reason:'busy'};
 if(!opts.auto&&opts.confirm!==false&&!window.confirm(words().approve+' €'+E().price(type,'service')))return {ok:false,reason:'cancel'};
 d.plans[key]={key,type,pos,serial:u.serial||1,created:now(),baselineServices:u.services||0,status:'planned',automatic:!!opts.auto,jobId:null,partOrderId:null,spent:0,attemptAt:-1,lastAttemptAt:-1,lastReason:'',lastProgress:0};Q()?.persist?.();return {ok:true,key};
}
function cancel(type,pos){const s=Q()?.state?.(),d=db(s),key=keyFor(type,pos),p=d.plans[key];if(!p||p.status==='done')return false;
 const j=T()?.db?.(s)?.jobs?.find(j=>j.key===key&&j.kind==='service');if(j&&j.stage!=='queued')return false;
 if(j)T()?.cancelQueued?.(key);p.status='cancelled';p.cancelledAt=now();Q()?.persist?.();return true;
}
function preparation(s,type){const code=CODE(type),p=P()?.db?.(s),unfulfilled=Object.values(db(s).plans).filter(v=>{if(v.type!==type||['done','cancelled','stale'].includes(v.status))return false;const j=T()?.db?.(s)?.jobs?.find(j=>j.key===v.key&&j.kind==='service');return !(j&&(j.stage!=='queued'||j.partReserved||j.partCollected||j.fieldCache||j.workDone));}).length;
 const stocked=P()?.available?.(s,code)||0;return {code,stocked,incoming:incoming(s,code),shortage:Math.max(0,unfulfilled-stocked-incoming(s,code))};
}
function buyKit(type,opts={}){const s=Q()?.state?.(),d=db(s),v=preparation(s,type);if(!s||v.shortage<1)return {ok:false,reason:'covered'};
 const count=Math.min(10,v.shortage),offer=P()?.supplierOffers?.(v.code,count,{express:false})?.[0];if(!offer)return {ok:false,reason:'capacity'};
 if(opts.auto&&d.spent+offer.total>d.budget)return {ok:false,reason:'budget'};
 const result=P()?.order?.(v.code,count,{auto:false,confirm:opts.confirm!==false,express:false,allowAdditional:v.incoming>0});
 if(result?.ok){if(opts.auto)d.spent+=result.cost;for(const plan of Object.values(d.plans).filter(p=>p.type===type&&!['done','cancelled','stale'].includes(p.status))){if(!plan.partOrderId)plan.partOrderId=result.orderId;plan.lastReason='';}Q()?.persist?.();}
 return result||{ok:false,reason:'supplier'};
}
function status(s,plan){if(plan.status==='done'||plan.status==='cancelled'||plan.status==='stale')return plan.status;
 const j=T()?.db?.(s)?.jobs?.find(j=>j.key===plan.key&&j.kind==='service');if(j&&j.stage!=='queued')return j.stage==='handover'?'resumed':'active';
 const check=preparation(s,plan.type),window=windowStatus(s,db(s));if(j?.stage==='queued'&&j.workDone)return 'resumed';
 if(check.stocked<1)return check.incoming>0?'supplier':'prep';
 if(!window.ok)return 'ready';if(!(T()?.candidates?.(s)||[]).length)return 'staff';
 return 'stock';
}
function reconcile(s){const d=db(s);for(const [key,p] of Object.entries(d.plans)){
  if(['done','stale','cancelled'].includes(p.status))continue;
  const u=E()?.unit?.(p.type,p.pos,s);
  if(!u||u.serial!==p.serial){p.status='stale';continue;}
  if((u.services||0)>p.baselineServices){p.status='done';p.finishedAt=now();d.history.unshift({key,type:p.type,pos:p.pos,at:now(),wear:u.wear,cost:E()?.price?.(p.type,'service')||0});d.history.length=Math.min(80,d.history.length);continue;}
  if(u.fault){p.lastReason='failure';continue;}
 }
}
function tick(dt){const s=Q()?.state?.();if(!s?.running||!(dt>0))return;const d=db(s),at=now();sample(s);
 if(at-(Number(d.load.last)||0)>=20){const current=activity(s);d.load.avg=d.load.count?d.load.avg*.75+current*.25:current;d.load.count=(d.load.count||0)+1;d.load.last=at;}
 reconcile(s);
 if(d.auto){for(const row of equipment(s).slice(0,60)){
   const {type,pos,unit:u}=row,fc=forecast(s,type,pos,u);if(u.fault||u.technician230||u.wear<1||activePlan(s,keyFor(type,pos)))continue;
   if(u.wear>=55||(u.wear>=38&&fc.to55!=null&&fc.to55<=450))planService(type,pos,{auto:true,confirm:false});
 }}
 // At most one purchase and one physical technician dispatch per tick.
 let bought=false,started=false;
 const plans=Object.values(d.plans).filter(p=>p.status==='planned'&&p.serial===E()?.unit?.(p.type,p.pos,s)?.serial).sort((a,b)=>{
  const x=E()?.unit?.(a.type,a.pos,s),y=E()?.unit?.(b.type,b.pos,s);return (y?.wear||0)-(x?.wear||0)||a.created-b.created;});
 for(const plan of plans){const u=E()?.unit?.(plan.type,plan.pos,s),fc=forecast(s,plan.type,plan.pos,u);if(u?.fault)continue;
  const prep=preparation(s,plan.type),due=u.wear>=55||(fc.to55!=null&&fc.to55<=70);
  // Prepare in advance, but only for explicit plans; manufacturer parts still use physical inbound jobs.
  if(!bought&&prep.shortage>0&&(u.wear>=38||fc.to55!=null&&fc.to55<=450)&&at-(Number(plan.lastAttemptAt)>=0?Number(plan.lastAttemptAt):-1000)>=25){
   plan.lastAttemptAt=at;const result=buyKit(plan.type,{auto:true,confirm:false});if(result.ok)bought=true;else plan.lastReason=result.reason;
  }
  if(!due||started||!windowStatus(s,d).ok||!(P()?.available?.(s,CODE(plan.type))>0))continue;
  let j=T()?.db?.(s)?.jobs?.find(x=>x.key===plan.key&&x.kind==='service');
  const servicePrice=E()?.price?.(plan.type,'service')||0,kit=P()?.prices?.[CODE(plan.type)]||0,labor=Math.max(0,servicePrice-kit);
  if(!j&&d.spent+labor>d.budget){plan.lastReason='budget';continue;}
  if(s.cash<labor){plan.lastReason='funds';continue;}
  let out;if(!j){out=T()?.requestEquipment?.(plan.type,plan.pos,'service',{confirm:false});j=T()?.db?.(s)?.jobs?.find(x=>x.key===plan.key&&x.kind==='service');}
  else if(j.stage==='queued')out=T()?.dispatch?.(j.id,{confirm:false});
  if(out?.ok){started=true;plan.jobId=j?.id??null;plan.lastReason='';if(!plan.laborCommitted){d.spent+=labor;plan.laborCommitted=true;}}
  else if(out?.reason)plan.lastReason=out.reason;
 }
}
function finance(type){
 const catalogService=E()?.price?.(type,'service')||0,catalogRepair=E()?.price?.(type,'repair')||0;
 const serviceKit=P()?.prices?.[CODE(type)]||0,repairPart=P()?.prices?.[type]||0;
 // Supplier quote includes shipping, discounts, and the currently recommended supplier.
 // The equipment catalog includes a baseline part charge; replace it with the supplier quote.
 const serviceQuote=P()?.supplierOffers?.(CODE(type),1,{express:false})?.[0]?.total;
 const repairQuote=P()?.supplierOffers?.(type,1,{express:false})?.[0]?.total;
 const service=Math.max(0,catalogService-serviceKit)+(Number.isFinite(serviceQuote)?serviceQuote:serviceKit);
 const repair=Math.max(0,catalogRepair-repairPart)+(Number.isFinite(repairQuote)?repairQuote:repairPart);
 return {service,repair,serviceLabor:Math.max(0,catalogService-serviceKit),serviceParts:serviceQuote??serviceKit,breakEven:repair?Math.round(service/repair*100):null};
}
function all(s=Q()?.state?.()){return equipment(s).map(item=>({...item,forecast:forecast(s,item.type,item.pos,item.unit),plan:activePlan(s,keyFor(item.type,item.pos))}));}
let open=false;
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=String(text);if(cls)e.className=cls;return e;};
function render(){const s=Q()?.state?.(),root=document.getElementById('dl238Planner');if(!root||!s)return;const d=db(s),w=words();
 const title=root.querySelector('#dl238Title');title.textContent='🔮 '+w.title;
 const toggle=root.querySelector('#dl238Toggle');toggle.textContent=open?'−':'+';toggle.setAttribute('aria-expanded',String(open));root.querySelector('#dl238Body').hidden=!open;if(!open)return;
 root.querySelector('#dl238Hint').textContent=w.hint+' '+w.notes;
 root.querySelector('#dl238AutoText').textContent=w.auto;root.querySelector('#dl238Auto').checked=d.auto;root.querySelector('#dl238BudgetText').textContent=w.cap;
 if(document.activeElement?.id!=='dl238Budget')root.querySelector('#dl238Budget').value=d.budget;
 root.querySelector('#dl238WindowText').textContent=w.window;
 for(const v of ['quiet','night','any'])root.querySelector(`#dl238Window option[value="${v}"]`).textContent=w[v];root.querySelector('#dl238Window').value=d.window;
 root.querySelector('#dl238Status').textContent=`${w.current}: ${Math.round(activity(s))} · ${w.max}: €${Math.ceil(d.spent)} / €${d.budget} · ${windowStatus(s,d).ok?w.stock:w[windowStatus(s,d).reason]}`;
 root.querySelector('#dl238RowsTitle').textContent=w.head;const rows=root.querySelector('#dl238Rows');rows.replaceChildren();
 for(const item of all(s).slice(0,40)){
  const {type,pos,unit:u,forecast:f,plan:p}=item,m=finance(type),row=el('article',null,'dl238-row');
  const name=(NAMES[lang()]||NAMES.en)[TYPES.indexOf(type)];row.append(el('strong',`${name} · ${pos} · ${w.risk}: ${w[f.risk]}`));
  const eta=f.to55===null?w.unknown:f.to55===0?w.due:`${w.eta}: ≈ ${(f.to55/HOUR).toFixed(1)} ${w.hours}`;
  row.append(el('small',`${w.observed}: ${f.observed} cycles · ${f.wear.toFixed(1)}% · ${eta}`));
  const detail=el('small',`${w.estimateCost}: ${w.cost} €${m.service} · ${w.repair} €${m.repair} · ${w.breakEven}: ${m.breakEven}%`);row.append(detail);
  row.append(el('small',`${w.scenario}: €${Math.round(m.repair*.25)} / €${Math.round(m.repair*.5)} (${w.cost} €${m.service})`));
  if(p)row.append(el('small',`${w.pending}: ${w[status(s,p)]||status(s,p)}${p.lastReason?' · '+(w[p.lastReason]||p.lastReason):''}`));
  const actions=el('div',null,'dl238-actions');if(!p&&u.wear>=1&&!u.fault){const b=el('button',w.plan);b.dataset.dl238Plan=type+'|'+pos;actions.append(b);}if(p){
   if(['prep','supplier'].includes(status(s,p))){const buy=el('button',w.prep);buy.dataset.dl238Buy=type;buy.disabled=preparation(s,type).shortage<1;actions.append(buy);}
   const cancelBtn=el('button',w.cancel);cancelBtn.dataset.dl238Cancel=type+'|'+pos;cancelBtn.disabled=!!T()?.db?.(s)?.jobs?.some(j=>j.key===p.key&&j.stage!=='queued');actions.append(cancelBtn);
  }
  row.append(actions);rows.append(row);
 }
 root.querySelector('#dl238Economics').textContent=w.comparison+': '+w.scenario+'. '+w.uncertainty;
 root.querySelector('#dl238History').textContent=`${w.history}: ${d.history.length}`;
}
function bind(){const host=document.getElementById('dl230Team');if(!host||document.getElementById('dl238Planner'))return;const root=document.createElement('section');root.id='dl238Planner';root.className='dl229-item dl238-planner';
 root.innerHTML='<div class="dl225-head"><div><strong id="dl238Title"></strong><small id="dl238Hint"></small></div><button type="button" id="dl238Toggle" aria-expanded="false">+</button></div><div id="dl238Body" hidden><div class="dl225-controls"><label><span id="dl238AutoText"></span> <input type="checkbox" id="dl238Auto"></label><label><span id="dl238BudgetText"></span> <input type="number" min="0" max="100000" step="100" id="dl238Budget"></label><label><span id="dl238WindowText"></span> <select id="dl238Window"><option value="quiet"></option><option value="night"></option><option value="any"></option></select></label></div><p id="dl238Status" role="status"></p><strong id="dl238RowsTitle"></strong><div id="dl238Rows"></div><small id="dl238Economics"></small><p id="dl238History"></p></div>';
 host.after(root);
 root.querySelector('#dl238Toggle').onclick=()=>{open=!open;render();};
 root.querySelector('#dl238Auto').onchange=e=>{const d=db();if(e.target.checked&&!window.confirm(words().alert)){e.target.checked=false;return;}d.auto=e.target.checked;Q()?.persist?.();render();};
 root.querySelector('#dl238Budget').onchange=e=>{db().budget=clamp(e.target.value,0,100000);Q()?.persist?.();render();};
 root.querySelector('#dl238Window').onchange=e=>{db().window=['quiet','night','any'].includes(e.target.value)?e.target.value:'quiet';Q()?.persist?.();render();};
 root.querySelector('#dl238Rows').onclick=e=>{const b=e.target.closest('button');if(!b)return;const val=b.dataset.dl238Plan||b.dataset.dl238Cancel;if(val){const [type,pos]=val.split('|');if(b.dataset.dl238Plan)planService(type,pos);else cancel(type,pos);}else if(b.dataset.dl238Buy)buyKit(b.dataset.dl238Buy,{auto:false,confirm:true});render();};
 document.addEventListener('change',e=>{if(e.target.id==='languageSelect')render();});setInterval(()=>{if(open&&!document.hidden)render();},1800);render();
}
window.DocklinePredict238={db,sample,forecast,activity,windowStatus,planService,cancel,preparation,buyKit,status,finance,all,tick,render,version:'2.3.8'};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
})();

