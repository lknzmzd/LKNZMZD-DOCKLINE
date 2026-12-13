
/* Dockline v2.2.7 — Predictive Maintenance & Equipment Reliability Dashboard.
 * Only observed merge crossings and real game-tick fault durations contribute
 * to measurements. Wear threshold ETA is NOT a probability of breakdown.
 * No financial charges or gameplay mutations unless player dispatches via
 * the existing technician approval workflow.
 */
(()=>{'use strict';
const $=id=>document.getElementById(id),Q=()=>window.DocklineQA,M=()=>window.DocklineMaintenance225,Team=()=>window.DocklineMaintenanceTeams226;
const HOUR=300,KEEP_HOURS=48,WINDOW=8,MIN_PASSES=5,PREVENTIVE=180,REPAIR_MIN=350,REPAIR_MAX=900;
const I={
 en:{title:'📊 Equipment Reliability & Maintenance Forecast',sub:'Measured wear, failures and downtime—with clearly labeled assumptions.',show:'Show reliability',hide:'Hide reliability',nothing:'No merge units installed. Connect a conveyor junction to collect machine reliability data.',units:'Machines',priority:'Need attention',downtime:'Recorded fault downtime',passed:'Observed passages',history:'Completed maintenance visits',assumption:'Assumed chance of one breakdown in the next 24 game-hours (%)',optional:'Optional assumption—not a measured failure probability',scenario:'Maintenance economics',scenarioNo:'Enter a probability assumption to compare illustrative expected repair cost against €180 preventive service.',scenarioYes:'Expected repair exposure: €{low}–€{high} vs €180 preventive service. Assumes service prevents that one failure; effectiveness and downtime losses are unknown.',costs:'One breakdown costs €350–€900 to repair, depending on fault type. Downtime is recorded, but lost revenue cannot be estimated reliably.',verified:'Measured',estimated:'Estimate',unknown:'Collecting traffic data',rate:'Cartons/hour',eta:'Hours to 72% wear',risk:'Wear risk',high:'High wear',medium:'Watch',low:'Low',fault:'Fault active',working:'Technician assigned',faultCount:'Observed faults',wear:'Wear',passes:'Cartons passed',priorityRepair:'Repair active fault',priorityService:'Schedule preventive service',priorityObserve:'Continue monitoring',priorityReplace:'Compare repair and replacement',insufficient:'Insufficient observations (need 5 crossings and 1 game-hour).',noFaults:'No faults logged yet.',noHistory:'No completed maintenance jobs recorded.',status:'Current status',repair:'Dispatch technician',view:'View machine',notNeeded:'No maintenance needed yet.',timeUnit:'game-h',machine:'Junction',threshold:'Threshold timing is a wear estimate, NOT a failure date.',repairInfo:'Confirmed repairs use the existing employee, spare-parts and wage systems.',riskHigh:'Above the 72% fault-exposure threshold',riskMid:'Preventive service recommended from 55% wear',riskLow:'Below the preventive threshold',failed:'Repair required',replaceHint:'Repeated breakdowns suggest reviewing replacement options; replacement can be approved below.',observed:'Observed period',events:'History',day:'Day',job:'Job',auto:'Review work',reason:'Technician dispatch was not possible.',note:'Read-only forecast. No charges until you confirm a technician assignment.',notBuilt:'This machine is no longer installed.'},
 de:{title:'📊 ANLAGENZUVERLÄSSIGKEIT & WARTUNGSPROGNOSE',sub:'Gemessener Verschleiß, Ausfälle und Stillstand — Annahmen gekennzeichnet.',show:'Zuverlässigkeit anzeigen',hide:'Zuverlässigkeit schließen',nothing:'Keine Zusammenführungen vorhanden. Erst Förderbandknoten bauen.',units:'Maschinen',priority:'Handlungsbedarf',downtime:'Gemessene Ausfallzeit',passed:'Erfasste Durchläufe',history:'Abgeschlossene Wartungen',assumption:'Angenommene Chance eines Ausfalls in 24 Spielstunden (%)',optional:'Optionale Annahme, keine gemessene Wahrscheinlichkeit',scenario:'Wartungswirtschaftlichkeit',scenarioNo:'Mit einer Wahrscheinlichkeitsannahme Reparaturerwartung und €180 Wartung vergleichen.',scenarioYes:'Erwartete Reparaturbelastung: €{low}–€{high} gegenüber €180 Vorsorge. Unter Annahme, dass ein Ausfall vermieden wird; Wirksamkeit und Stillstandsverluste unbekannt.',costs:'Eine Reparatur kostet €350–€900. Stillstandszeit wird erfasst, Umsatzverlust nicht zuverlässig messbar.',verified:'Gemessen',estimated:'Schätzung',unknown:'Sammle Daten',rate:'Kartons/Stunde',eta:'Stunden bis 72% Verschleiß',risk:'Verschleißrisiko',high:'Hoch',medium:'Beobachten',low:'Niedrig',fault:'Defekt',working:'Techniker zugeteilt',faultCount:'Erfasste Ausfälle',wear:'Verschleiß',passes:'Kartons passiert',priorityRepair:'Defekt reparieren',priorityService:'Vorsorge planen',priorityObserve:'Weiter beobachten',priorityReplace:'Reparatur mit Austausch vergleichen',insufficient:'Zu wenige Daten (5 Durchläufe und 1 Spielstunde).',noFaults:'Noch keine Ausfälle.',noHistory:'Keine abgeschlossenen Wartungen erfasst.',status:'Aktueller Zustand',repair:'Techniker senden',view:'Maschine zeigen',notNeeded:'Noch kein Wartungsbedarf.',timeUnit:'Spiel-Std.',machine:'Knoten',threshold:'Verschleißprognose ist kein Ausfalldatum.',repairInfo:'Reparaturen nutzen bestehende Mitarbeiter, Ersatzteile und Löhne.',riskHigh:'Über dem Schwellenwert von 72%',riskMid:'Vorsorge ab 55% empfohlen',riskLow:'Unter dem Wartungsschwellenwert',failed:'Reparatur nötig',replaceHint:'Wiederholte Defekte sprechen für Austauschplanung; noch nicht verfügbar.',observed:'Messzeitraum',events:'Verlauf',day:'Tag',job:'Auftrag',auto:'Arbeit prüfen',reason:'Techniker konnte nicht entsandt werden.',note:'Nur Prognose. Kosten erst nach bestätigter Zuweisung.',notBuilt:'Maschine nicht mehr installiert.'},
 pl:{title:'📊 NIEZAWODNOŚĆ I PROGNOZA KONSERWACJI',sub:'Zmierzony stan, awarie i przestoje; założenia oznaczone.',show:'Pokaż niezawodność',hide:'Ukryj niezawodność',nothing:'Brak węzłów przenośnika. Zbuduj połączone skrzyżowanie.',units:'Maszyny',priority:'Wymagają uwagi',downtime:'Przestój przy awarii',passed:'Zmierzony ruch',history:'Ukończone naprawy',assumption:'Założone prawdopodobieństwo jednej awarii w 24 godz. gry (%)',optional:'Założenie użytkownika, nie zmierzone prawdopodobieństwo',scenario:'Ekonomia serwisu',scenarioNo:'Podaj założenie prawdopodobieństwa, aby porównać naprawę z €180 konserwacji.',scenarioYes:'Oczekiwany koszt naprawy: €{low}–€{high} wobec €180 konserwacji. Założenie: jedna awaria uniknięta; brak danych o skuteczności i stratach.',costs:'Naprawa kosztuje €350–€900; czas przestoju mierzony, straty przychodu nieznane.',verified:'Zmierzono',estimated:'Szacunek',unknown:'Zbieranie danych',rate:'Kartony/godz.',eta:'Godz. do zużycia 72%',risk:'Ryzyko zużycia',high:'Wysokie',medium:'Uwaga',low:'Niskie',fault:'Awaria',working:'Technik przypisany',faultCount:'Wykryte awarie',wear:'Zużycie',passes:'Przejścia kartonów',priorityRepair:'Napraw awarię',priorityService:'Zaplanuj serwis',priorityObserve:'Kontynuuj pomiar',priorityReplace:'Rozważ wymianę (jeszcze niedostępna)',insufficient:'Za mało danych (5 przejść i 1 godzina gry).',noFaults:'Brak wykrytych awarii.',noHistory:'Brak zakończonych prac.',status:'Stan',repair:'Wyślij technika',view:'Pokaż maszynę',notNeeded:'Serwis jeszcze niepotrzebny.',timeUnit:'godz. gry',machine:'Węzeł',threshold:'Termin zużycia nie jest datą awarii.',repairInfo:'Naprawy używają istniejących pracowników, części i płac.',riskHigh:'Powyżej progu 72%',riskMid:'Serwis od 55% zużycia',riskLow:'Poniżej progu',failed:'Wymaga naprawy',replaceHint:'Wielokrotne awarie sugerują wymianę; niezaimplementowana.',observed:'Okres',events:'Historia',day:'Dzień',job:'Praca',auto:'Sprawdź',reason:'Nie można wysłać technika.',note:'Tylko prognoza. Opłata po zatwierdzeniu.',notBuilt:'Maszyna nie jest już zbudowana.'},
 az:{title:'📊 AVADANLIQ ETİBARLILIĞI VƏ XİDMƏT PROQNOZU',sub:'Ölçülən aşınma, nasazlıqlar və dayanma; fərziyyələr göstərilir.',show:'Etibarlılığı göstər',hide:'Etibarlılığı gizlət',nothing:'Birləşmə qurğusu yoxdur. Konveyer düyünü tik.',units:'Maşınlar',priority:'Diqqət tələb edir',downtime:'Nasazlıq dayanması',passed:'Ölçülmüş keçidlər',history:'Tamamlanan xidmətlər',assumption:'Növbəti 24 oyun saatında bir nasazlıq ehtimalı fərziyyəsi (%)',optional:'İstifadəçi fərziyyəsi, ölçülmüş ehtimal deyil',scenario:'Xidmət iqtisadiyyatı',scenarioNo:'€180 xidmətlə təmir xərclərini müqayisə üçün ehtimal fərziyyəsi yaz.',scenarioYes:'Gözlənən təmir xərci: €{low}–€{high}, profilaktika €180. Bir nasazlığın qarşısı alınması fərz edilir; təsir və itkilər bilinmir.',costs:'Təmir €350–€900; dayanma ölçülür, gəlir itkisi etibarlı hesablanmır.',verified:'Ölçülüb',estimated:'Təxmin',unknown:'Məlumat yığılır',rate:'Qutu/saat',eta:'72% aşınmaya qədər saat',risk:'Aşınma riski',high:'Yüksək',medium:'İzlənməli',low:'Aşağı',fault:'Nasazdır',working:'Texnik təyin olunub',faultCount:'Müşahidə olunan nasazlıqlar',wear:'Aşınma',passes:'Keçən qutular',priorityRepair:'Nasazlığı təmir et',priorityService:'Profilaktik xidmət planla',priorityObserve:'İzləməyə davam et',priorityReplace:'Dəyişdirməni nəzərdən keçir (hələ yoxdur)',insufficient:'Məlumat azdır (5 keçid və 1 oyun saatı).',noFaults:'Nasazlıq qeyd olunmayıb.',noHistory:'Bitmiş xidmət yoxdur.',status:'Cari status',repair:'Texnik göndər',view:'Maşına bax',notNeeded:'Xidmət hələ lazım deyil.',timeUnit:'oyun s.',machine:'Düyün',threshold:'Aşınma proqnozu qəza tarixi deyil.',repairInfo:'Təmir mövcud işçilər, hissələr və maaşlarla aparılır.',riskHigh:'72% risk həddindən yuxarı',riskMid:'55%-dən profilaktika tövsiyə olunur',riskLow:'Profilaktika həddindən aşağı',failed:'Təmir tələb olunur',replaceHint:'Təkrar nasazlıq dəyişdirməyə işarədir; hələ mümkün deyil.',observed:'Ölçmə dövrü',events:'Tarixçə',day:'Gün',job:'İş',auto:'İşi yoxla',reason:'Texnik göndərilə bilmədi.',note:'Yalnız proqnoz. Ödəniş təsdiqdən sonra.',notBuilt:'Maşın artıq yoxdur.'},
 ru:{title:'📊 НАДЕЖНОСТЬ И ПРОГНОЗ ОБСЛУЖИВАНИЯ',sub:'Измеренный износ, отказы и простой с обозначенными допущениями.',show:'Показать надежность',hide:'Скрыть надежность',nothing:'Нет узлов слияния. Постройте перекресток конвейеров.',units:'Машины',priority:'Требуют внимания',downtime:'Простой при отказе',passed:'Измеренный поток',history:'Завершенные работы',assumption:'Предполагаемая вероятность одного отказа за 24 игровых часа (%)',optional:'Допущение пользователя, не измеренная вероятность',scenario:'Экономика обслуживания',scenarioNo:'Задайте вероятность, чтобы сравнить затраты ремонта с €180 обслуживания.',scenarioYes:'Ожидаемые расходы на ремонт: €{low}–€{high} против €180 профилактики. Предполагается предотвращение одного отказа; эффективность и простой неизвестны.',costs:'Ремонт стоит €350–€900; простой измеряется, потерю выручки достоверно не оценить.',verified:'Измерено',estimated:'Оценка',unknown:'Сбор данных',rate:'Коробок/час',eta:'Часов до 72% износа',risk:'Риск износа',high:'Высокий',medium:'Внимание',low:'Низкий',fault:'Неисправность',working:'Техник назначен',faultCount:'Зафиксировано отказов',wear:'Износ',passes:'Проходов коробок',priorityRepair:'Ремонт неисправности',priorityService:'Запланировать профилактику',priorityObserve:'Продолжить наблюдение',priorityReplace:'Обдумать замену (пока недоступна)',insufficient:'Мало данных (5 проходов и 1 игровой час).',noFaults:'Пока отказов нет.',noHistory:'Нет завершенных ремонтов.',status:'Состояние',repair:'Отправить техника',view:'Показать машину',notNeeded:'Обслуживание пока не требуется.',timeUnit:'игр. ч.',machine:'Узел',threshold:'Прогноз износа — не дата поломки.',repairInfo:'Ремонт использует текущих работников, детали и зарплату.',riskHigh:'Выше порога 72%',riskMid:'Профилактика с 55% износа',riskLow:'Ниже порога',failed:'Нужен ремонт',replaceHint:'Повторные отказы указывают на замену; не реализована.',observed:'Период',events:'История',day:'День',job:'Задание',auto:'Проверить',reason:'Не удалось отправить техника.',note:'Только прогноз. Плата после подтверждения.',notBuilt:'Машина уже не установлена.'}
};
const T=()=>I[window.DocklineI18n?.getLanguage?.()]||I.en;
const fmt=(s,a={})=>String(s).replace(/\{(\w+)\}/g,(_,k)=>String(a[k]??''));
const state=()=>Q()?.state?.();const number=(x,d=0)=>Number.isFinite(+x)?+x:d;
let open=false,signature='',wrapped=false;
function db(s=state()){
 if(!s)return {units:{},assumption:null,createdAt:0};
 let d=s.maintenanceReliability227;
 if(!d||typeof d!=='object'||Array.isArray(d)){d=s.maintenanceReliability227={units:{},assumption:null,createdAt:Q()?.gameTimeAbsolute?.()||0};}
 if(!d.units||typeof d.units!=='object'||Array.isArray(d.units))d.units={};
 if(d.assumption!==null&&(typeof d.assumption!=='number'||!Number.isFinite(d.assumption)||d.assumption<0||d.assumption>100))d.assumption=null;
 return d;
}
function record(key,s=state()){
 const d=db(s),time=Q()?.gameTimeAbsolute?.()||0;
 if(!d.units[key])d.units[key]={began:time,bins:[],faultCount:0,downSeconds:0,lastFault:null,faultSince:null,observed:0};
 const r=d.units[key];if(!Array.isArray(r.bins))r.bins=[];
 return r;
}
function onCross(j,route,from,to,site){
 const s=state(),m=M();if(!s||!Array.isArray(route))return;
 const d=m.db(s), before=new Map();
 const max=Math.min(route.length-2,Math.floor(to+1e-8));
 for(let n=Math.floor(from+1e-8)+1;n<=max;n++){
  const p=route[n];if(!p)continue;const k=p.join(',');before.set(k,number(d.units[k]?.passes));
 }
 return before;
}
function observeCross(before,s=state()){
 if(!before?.size||!s)return;
 const time=Q()?.gameTimeAbsolute?.()||0,hour=Math.floor(time/HOUR),dbm=M().db(s),current=dbm.units;
 const geometry=dbm.enabled?null:M().geometry(s);
 for(const [k,prev] of before){const next=number(current[k]?.passes);
  const difference=Math.max(0,next-prev) || (!dbm.enabled&&geometry.has(k)?1:0);
  if(difference<=0)continue;
  const r=record(k,s);const last=r.bins.at(-1);
  if(last?.hour===hour)last.passes+=difference;
  else r.bins.push({hour,passes:difference});
  r.bins=r.bins.filter(b=>b.hour>=hour-KEEP_HOURS).slice(-KEEP_HOURS-1);
  r.observed+=difference;
 }
}
function observeFaults(dt,s=state(),before={}){
 if(!s?.running||dt<=0)return;
 const d=M().db(s), t=Q()?.gameTimeAbsolute?.()||0;
 for(const [key,u] of Object.entries(d.units)){
  const [x,y]=key.split(',').map(Number);if(s.grid?.[y]?.[x]!=='conveyor')continue;
  const rec=record(key,s),old=before[key]||null,fault=u?.fault||null;
  if(fault&&!rec.lastFault){rec.faultCount++;rec.faultSince=t;}
  if(old)rec.downSeconds+=dt;
  rec.lastFault=fault;
  if(!fault)rec.faultSince=null;
 }
}
function observed(s=state(),key){
 const r=db(s).units[key];if(!r)return {rate:null,passes:0,elapsed:0,down:0,faults:0};
 const now=Q()?.gameTimeAbsolute?.()||0,elapsed=Math.max(0,now-number(r.began)),from=Math.max(number(r.began),now-WINDOW*HOUR),windowHours=Math.max(0,(now-from)/HOUR);
 const count=r.bins.filter(b=>b.hour>=Math.floor(from/HOUR)).reduce((n,b)=>n+number(b.passes),0);
 const enough=windowHours>=1&&count>=MIN_PASSES;
 return {rate:enough?count/windowHours:null,passes:number(r.observed),elapsed,down:number(r.downSeconds),faults:number(r.faultCount)};
}
function rowFor(u,s=state()){
 const e=observed(s,u.key),wear=number(u.unit.wear),pending=Team()?.db(s)?.jobs?.find(j=>j.key===u.key);
 const eta=e.rate&&wear<72?(72-wear)/(e.rate*.48):null;
 const status=u.unit.fault?'fault':wear>=72?'high':wear>=55?'medium':'low';
 const priority=u.unit.fault?'repair':e.faults>=3&&e.down>=2*HOUR?'replace':wear>=55?'service':'observe';
 return {key:u.key,wear,passes:Math.max(number(u.unit.passes),e.passes),fault:u.unit.fault,rate:e.rate,measured:e,eta,priority,status,pending};
}
function model(s=state()){
 const units=M()?.units?.(s)||[],items=units.map(u=>rowFor(u,s));
 return {items,needs:items.filter(u=>u.priority==='repair'||u.priority==='service'||u.priority==='replace').length,down:items.reduce((a,b)=>a+b.measured.down,0),passes:items.reduce((a,b)=>a+b.measured.passes,0),history:(Team()?.db(s)?.history||[]).filter(h=>h?.result==='completed').slice(0,10)};
}
function formatDuration(sec){const h=sec/HOUR;return h<1?`${Math.round(h*60)} min`:h.toFixed(1)+' h';}
function displayMoney(x){return Math.round(x).toLocaleString('en-US');}
function create(tag,className,text){const el=document.createElement(tag);if(className)el.className=className;if(text!==undefined)el.textContent=text;return el;}
function render(force=false){
 const s=state(),root=$('dl227Reliability');if(!root||!s)return;
 const t=T(),d=db(s),m=model(s);
 const sig=JSON.stringify([window.DocklineI18n?.getLanguage?.(),open,d.assumption,m.items.map(r=>[r.key,r.wear,r.fault,r.measured.down,r.measured.passes,r.pending?.stage]),m.history.map(h=>[h.key,h.at,h.kind]),s.day]);
 if(!force&&signature===sig)return;signature=sig;
 $('dl227Title').textContent=t.title;$('dl227Subtitle').textContent=t.sub;$('dl227Toggle').textContent=open?t.hide:t.show;$('dl227Toggle').setAttribute('aria-expanded',String(open));$('dl227Body').hidden=!open;
 if(!open)return;
 const summary=$('dl227Summary');summary.replaceChildren();
 for(const [name,value] of [[t.units,m.items.length],[t.priority,m.needs],[t.downtime,formatDuration(m.down)],[t.passed,m.passes]]){
  const b=create('div','dl227-kpi');b.append(create('small','',name),create('strong','',String(value)));summary.append(b);
 }
 $('dl227AssumptionLabel').textContent=t.assumption;$('dl227AssumptionHint').textContent=t.optional;
 $('dl227Assumption').value=d.assumption===null?'':String(d.assumption);
 $('dl227EconomicsTitle').textContent=t.scenario;
 $('dl227Economics').textContent=d.assumption===null?t.scenarioNo:fmt(t.scenarioYes,{low:displayMoney(REPAIR_MIN*d.assumption/100),high:displayMoney(REPAIR_MAX*d.assumption/100)});
 $('dl227Costs').textContent=t.costs;
 const list=$('dl227Rows');list.replaceChildren();
 if(!m.items.length)list.append(create('p','dl227-empty',t.nothing));
 for(const item of m.items.sort((a,b)=>({repair:3,replace:2,service:1,observe:0}[b.priority]-{repair:3,replace:2,service:1,observe:0}[a.priority])||b.wear-a.wear)){
  const card=create('article','dl227-item '+item.status),head=create('div','dl227-item-head');
  head.append(create('strong','',t.machine+' '+item.key),create('span','dl227-chip',item.fault?t.fault:item.pending?t.working:t[item.status]));card.append(head);
  const metric=create('div','dl227-metrics');
  for(const [key,value] of [[t.wear,item.wear.toFixed(1)+'%'],[t.passes,String(item.passes)],[t.rate,item.rate===null?'—':item.rate.toFixed(1)],
   [t.eta,item.eta===null?'—':item.eta.toFixed(1)],[t.downtime,formatDuration(item.measured.down)],[t.faultCount,String(item.measured.faults)]]){
    const c=create('div','');c.append(create('small','',key),create('b','',value));metric.append(c);
  }card.append(metric);
  const bar=create('div','dl227-bar'),fill=create('span','');fill.style.width=Math.min(100,item.wear)+'%';bar.append(fill);card.append(bar);
  const message=item.priority==='replace'?t.priorityReplace:item.priority==='repair'?t.priorityRepair:item.priority==='service'?t.priorityService:t.priorityObserve;
  const rationale=item.fault?t.failed:item.wear>=72?t.riskHigh:item.wear>=55?t.riskMid:t.riskLow;
  card.append(create('p','dl227-reason',message+' · '+rationale));
  if(item.measured.rate===null)card.append(create('p','dl227-muted',t.insufficient));
  const actions=create('div','dl227-actions');const view=create('button','',t.view);view.dataset.view=item.key;actions.append(view);
  if((item.fault||item.wear>=55)&&!item.pending){const dispatch=create('button','dl227-primary',t.repair);dispatch.dataset.dispatch=item.key;actions.append(dispatch);}card.append(actions);
  list.append(card);
 }
 const history=$('dl227History');history.replaceChildren();$('dl227HistoryTitle').textContent=t.history;
 if(!m.history.length)history.append(create('p','dl227-muted',t.noHistory));
 else for(const h of m.history){const row=create('div','dl227-history-row');row.append(create('span','',t.machine+' '+h.key),create('span','',`${t.day} ${h.day} · ${h.kind}`));history.append(row);}
 $('dl227Foot').textContent=t.threshold+' '+t.repairInfo+' '+t.note;
}
function wire(){if(wrapped)return;const m=M(),team=Team();if(!m?.recordCrossing||!team?.tick)return;wrapped=true;
 const crossing=m.recordCrossing.bind(m);
 m.recordCrossing=function(j,route,from,to,site){const before=onCross(j,route,from,to,site),result=crossing(j,route,from,to,site);observeCross(before);return result;};
 const original=team.tick.bind(team);
 team.tick=function(dt){const s=state(),faults={};if(s)for(const [key,u] of Object.entries(M()?.db(s)?.units||{}))faults[key]=u?.fault||null;
   const result=original(dt);observeFaults(dt,s,faults);return result;};
}
function bind(){if(!$('dl227Reliability'))return;wire();$('dl227Toggle').addEventListener('click',()=>{open=!open;render(true);});
 $('dl227Assumption').addEventListener('change',e=>{const s=state(),d=db(s),v=e.target.value.trim();d.assumption=v===''?null:Math.max(0,Math.min(100,number(v,0)));Q()?.persist?.();render(true);});
 $('dl227Rows').addEventListener('click',e=>{const view=e.target.closest('[data-view]');if(view){const [x,y]=view.dataset.view.split(',').map(Number);if(innerWidth<=830)$('mobileCloseOps')?.click();window.DocklineFloors205?.selectFloor?.(1);window.DocklineGraphics?.manualCamera?.();Q()?.focusAt?.(x+.5,y+.5,2.2);return;}
  const btn=e.target.closest('[data-dispatch]');if(!btn)return;const out=Team()?.request?.(btn.dataset.dispatch);if(!out?.ok&&out?.reason!=='cancel')window.alert(Team()?.errorText?.(out?.reason)||T().reason);render(true);
 });
 setInterval(()=>{wire();if(open)render();},1400);render(true);
}
window.DocklineReliability227={db,observed,model,refresh:()=>render(true),thresholdHours:key=>model().items.find(i=>i.key===key)?.eta??null,wire};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
})();

