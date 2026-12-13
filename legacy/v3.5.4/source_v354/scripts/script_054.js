
/* Dockline v2.1.0 — upper-floor workforce & service-zone management.
   Read-only diagnostics except explicit use of the existing Architecture.sendWorker action.
   Cargo AGVs perform upper pick/pack jobs; ground employees can visit real upstairs
   training/control/maintenance service workstations, but are not fictitiously counted
   as picking/packing operators. */
(()=>{'use strict';
const $=id=>document.getElementById(id),Q=()=>window.DocklineQA,A=()=>window.DocklineArchitecture,V=()=>window.DocklineVertical;
const WORDS={
 en:{title:'👷 UPPER-FLOOR TEAMS',sub:'Actual employees, robot-operated zones and missing equipment — without extra management complexity.',show:'Show teams',hide:'Hide teams',notbuilt:'Not built',under:'Under-equipped',partial:'Partly operational',ready:'Freight operational',attention:'Needs attention',view:'View floor',levels:'upper floors',workers:'people on floor',assigned:'assigned / travelling',agv:'freight AGVs',jobs:'freight jobs',pick:'Picking',pack:'Packing',replenish:'Replenishment',support:'Support',robot:'AGV operated',manual:'Workstation',notinstalled:'Not installed',readyText:'Connected',waiting:'Waiting',unavailable:'Unavailable',visiting:'On floor',travel:'Travelling',returning:'Returning',idle:'No service visit',staffed:'Service visit active',sendTitle:'Send an available employee to an upper service workstation',floor:'Floor',person:'Available employee',none:'No available worker',send:'Send upstairs',help:'A service visit requires a training, control or maintenance workstation and an accessible stair or personnel lift. Upper picking and packing are performed by freight AGVs, not these employees.',success:'Employee #{id} dispatched to floor {floor}.',failed:'Cannot send employee: {reason}',serviceMissing:'Install a training, control or maintenance workstation before dispatching support staff.',shortage:'No employee is currently assigned to upper-floor service work.',cargoMissing:'Add a freight lift/conveyor and a cargo rack; stairs alone cannot move cartons.',rackMissing:'Build an upper cargo rack for storage.',liftMissing:'Build a connected freight lift or vertical conveyor.',agvMissing:'Buy a freight AGV before moving cartons.',chargeMissing:'A charging dock is recommended for sustained freight AGV work.',routeMissing:'Freight path between the lift and upper racks is disconnected.',pickMissing:'Add upper picking station to fulfill upstairs orders.',packMissing:'Add upper packing station to complete upstairs orders.',noOrders:'No active upper-floor picking / packing requests.',jobBlocked:'A freight job is blocked; open Cargo Movement for details.',supportHint:'Support staff visits are optional; they do not substitute for cargo AGVs.',builtFloors:'Built levels',live:'Live upper-floor activity',noneBuilt:'Build a second floor using the Multi-Floor Wizard first.',takeAction:'What to add next',workforce:'Current on-floor staff',automated:'Automated cargo zones',readyRoutes:'Connected routes',notready:'Not freight-ready'},
 de:{title:'👷 TEAMS DER OBERGESCHOSSE',sub:'Echte Mitarbeiter, robotergestützte Zonen und fehlende Ausstattung.',show:'Teams anzeigen',hide:'Teams ausblenden',notbuilt:'Nicht gebaut',under:'Unzureichend ausgestattet',partial:'Teilweise betriebsbereit',ready:'Fracht betriebsbereit',attention:'Handlungsbedarf',view:'Etage ansehen',levels:'obere Etagen',workers:'Personen vor Ort',assigned:'zugeteilt / unterwegs',agv:'Fracht-FTF',jobs:'Frachtaufträge',pick:'Kommissionieren',pack:'Packen',replenish:'Nachschub',support:'Support',robot:'FTF-gesteuert',manual:'Arbeitsstation',notinstalled:'Nicht installiert',readyText:'Verbunden',waiting:'Wartend',unavailable:'Nicht verfügbar',visiting:'Vor Ort',travel:'Unterwegs',returning:'Zurück',idle:'Kein Servicebesuch',staffed:'Servicebesuch aktiv',sendTitle:'Verfügbare Person zur oberen Servicestation senden',floor:'Etage',person:'Verfügbarer Mitarbeiter',none:'Keine Person verfügbar',send:'Nach oben schicken',help:'Ein Servicebesuch benötigt Schulungs-, Kontroll- oder Wartungsstation und Treppe/Aufzug. Obere Produktionsmitarbeiter können Stationsaufträge bearbeiten; Fracht-FTF transportieren weiterhin Kartons.',success:'Mitarbeiter #{id} zu Etage {floor} gesendet.',failed:'Senden nicht möglich: {reason}',serviceMissing:'Zuerst eine Schulungs-, Kontroll- oder Wartungsstation bauen.',shortage:'Derzeit kein Mitarbeiter für Servicearbeiten oben eingeteilt.',cargoMissing:'Frachtaufzug/Förderer und Regal bauen; Treppen bewegen keine Kartons.',rackMissing:'Obere Frachtregale bauen.',liftMissing:'Verbundenen Frachtaufzug oder Förderer bauen.',agvMissing:'Vor dem Kartontransport ein Fracht-FTF kaufen.',chargeMissing:'Für dauerhaften Betrieb wird eine Ladestation empfohlen.',routeMissing:'Frachtweg zwischen Lift und oberen Regalen ist nicht verbunden.',pickMissing:'Obere Kommissionierstation für Bestellungen bauen.',packMissing:'Obere Packstation für Bestellungen bauen.',noOrders:'Keine aktiven oberen Kommissionier-/Packaufträge.',jobBlocked:'Ein Frachtauftrag ist blockiert; Frachtbewegung prüfen.',supportHint:'Servicebesuche sind optional und ersetzen keine Fracht-FTF.',builtFloors:'Gebaute Etagen',live:'Obere Etagen aktiv',noneBuilt:'Erst die zweite Etage mit dem Mehrgeschoss-Assistenten bauen.',takeAction:'Nächster Schritt',workforce:'Mitarbeiter vor Ort',automated:'Automatisierte Frachtbereiche',readyRoutes:'Verbundene Wege',notready:'Nicht frachtbereit'},
 pl:{title:'👷 ZESPOŁY WYŻSZYCH PIĘTER',sub:'Rzeczywiści pracownicy, strefy robotyczne i brakujący sprzęt.',show:'Pokaż zespoły',hide:'Ukryj zespoły',notbuilt:'Nie zbudowano',under:'Brak wyposażenia',partial:'Częściowo działa',ready:'Transport działa',attention:'Wymaga uwagi',view:'Pokaż piętro',levels:'górne piętra',workers:'pracowników na piętrze',assigned:'przypisani / w drodze',agv:'AGV towarowe',jobs:'zadania transportu',pick:'Kompletacja',pack:'Pakowanie',replenish:'Uzupełnianie',support:'Wsparcie',robot:'Obsługa AGV',manual:'Stanowisko',notinstalled:'Nie zainstalowano',readyText:'Połączone',waiting:'Oczekuje',unavailable:'Niedostępne',visiting:'Na piętrze',travel:'W drodze',returning:'Wraca',idle:'Brak wizyty',staffed:'Wizyta aktywna',sendTitle:'Wyślij dostępnego pracownika do górnego stanowiska',floor:'Piętro',person:'Dostępny pracownik',none:'Brak dostępnych',send:'Wyślij na górę',help:'Wizyta wymaga stanowiska szkolenia, kontroli lub konserwacji i połączonych schodów/windy. Pracownicy mogą wykonywać zadania stacji na górze; AGV towarowe nadal przewożą kartony.',success:'Pracownik #{id} wysłany na piętro {floor}.',failed:'Nie można wysłać: {reason}',serviceMissing:'Najpierw zbuduj stanowisko szkolenia, kontroli lub konserwacji.',shortage:'Brak pracowników na górze.',cargoMissing:'Dodaj windę/przenośnik i regał; schody nie przenoszą kartonów.',rackMissing:'Zbuduj górny regał towarowy.',liftMissing:'Zbuduj podłączoną windę lub przenośnik.',agvMissing:'Kup AGV do transportu kartonów.',chargeMissing:'Zalecana stacja ładowania dla ciągłej pracy.',routeMissing:'Brak połączenia między windą a regałem.',pickMissing:'Dodaj górną kompletację do realizacji zamówień.',packMissing:'Dodaj górne pakowanie do realizacji zamówień.',noOrders:'Brak aktywnych górnych zadań.',jobBlocked:'Zadanie zablokowane; sprawdź ruch ładunków.',supportHint:'Wizyty wsparcia są opcjonalne i nie zastępują AGV.',builtFloors:'Zbudowane piętra',live:'Aktywność górnych pięter',noneBuilt:'Najpierw zbuduj drugie piętro kreatorem.',takeAction:'Następny krok',workforce:'Personel na piętrze',automated:'Automatyczne strefy',readyRoutes:'Trasy połączone',notready:'Brak gotowego transportu'},
 az:{title:'👷 YUXARI MƏRTƏBƏ KOMANDALARI',sub:'Həqiqi işçilər, robot zonaları və çatışmayan avadanlıq.',show:'Komandaları göstər',hide:'Komandaları gizlət',notbuilt:'Tikilməyib',under:'Avadanlıq çatışmır',partial:'Qismən işlək',ready:'Yük işləkdir',attention:'Diqqət tələb edir',view:'Mərtəbəyə bax',levels:'yuxarı mərtəbələr',workers:'mərtəbədə işçi',assigned:'təyin olunub / yoldadır',agv:'yük AGV-si',jobs:'yük tapşırığı',pick:'Toplama',pack:'Qablaşdırma',replenish:'Təchizat',support:'Dəstək',robot:'AGV idarə edir',manual:'İş stansiyası',notinstalled:'Quraşdırılmayıb',readyText:'Bağlıdır',waiting:'Gözləyir',unavailable:'Yoxdur',visiting:'Mərtəbədə',travel:'Yoldadır',returning:'Qayıdır',idle:'Dəstək ziyarəti yoxdur',staffed:'Dəstək ziyarəti aktivdir',sendTitle:'Mövcud işçini yuxarı dəstək stansiyasına göndər',floor:'Mərtəbə',person:'Mövcud işçi',none:'Mövcud işçi yoxdur',send:'Yuxarı göndər',help:'Dəstək ziyarəti üçün təlim, idarəetmə və ya texniki xidmət stansiyası və bağlı pilləkən/lift lazımdır. Yuxarı mərtəbədə işçilər stansiya tapşırıqlarını icra edə bilər; AGV-lər qutuları daşıyır.',success:'#{id} işçi {floor}-ci mərtəbəyə göndərildi.',failed:'İşçi göndərilmədi: {reason}',serviceMissing:'Əvvəlcə təlim, idarəetmə və ya texniki xidmət stansiyası qur.',shortage:'Yuxarı dəstəyə işçi təyin edilməyib.',cargoMissing:'Yük lifti/konveyer və rəf qur; pilləkən qutu daşımır.',rackMissing:'Yuxarı yük rəfi tik.',liftMissing:'Bağlı yük lifti və ya konveyer tik.',agvMissing:'Qutu daşınmazdan əvvəl yük AGV-si al.',chargeMissing:'Davamlı iş üçün enerji doldurma stansiyası tövsiyə olunur.',routeMissing:'Lift və yuxarı rəf arasında yük yolu bağlı deyil.',pickMissing:'Yuxarı sifarişlər üçün toplama stansiyası tik.',packMissing:'Yuxarı sifarişlər üçün qablaşdırma stansiyası tik.',noOrders:'Aktiv yuxarı toplama/qablaşdırma tapşırığı yoxdur.',jobBlocked:'Yük tapşırığı bloklanıb; hərəkəti yoxla.',supportHint:'Dəstək ziyarətləri əlavədir; yük AGV-lərini əvəz etmir.',builtFloors:'Tikilmiş mərtəbələr',live:'Yuxarı iş fəaliyyəti',noneBuilt:'Əvvəlcə çoxmərtəbə köməkçisi ilə ikinci mərtəbəni tik.',takeAction:'Növbəti addım',workforce:'Mərtəbədə işçilər',automated:'Avtomatik yük zonaları',readyRoutes:'Bağlı marşrutlar',notready:'Yük üçün hazır deyil'},
 ru:{title:'👷 КОМАНДЫ ВЕРХНИХ ЭТАЖЕЙ',sub:'Реальные сотрудники, роботизированные зоны и недостающее оборудование.',show:'Показать команды',hide:'Скрыть команды',notbuilt:'Не построено',under:'Недостаточно оснащено',partial:'Частично работает',ready:'Груз работает',attention:'Нужно внимание',view:'Открыть этаж',levels:'верхних этажей',workers:'людей на этаже',assigned:'назначено / в пути',agv:'грузовых AGV',jobs:'грузовых заданий',pick:'Отбор',pack:'Упаковка',replenish:'Пополнение',support:'Поддержка',robot:'Обслуживает AGV',manual:'Рабочее место',notinstalled:'Не установлено',readyText:'Соединено',waiting:'Ожидание',unavailable:'Недоступно',visiting:'На этаже',travel:'В пути',returning:'Возвращается',idle:'Без посещений',staffed:'Обслуживание идёт',sendTitle:'Отправить свободного работника на верхнюю сервисную станцию',floor:'Этаж',person:'Доступный сотрудник',none:'Нет свободных',send:'Отправить наверх',help:'Для посещения нужен учебный, контрольный или ремонтный пункт и лестница/лифт. Верхние отбор и упаковка выполняются грузовыми AGV.',success:'Работник #{id} отправлен на этаж {floor}.',failed:'Нельзя отправить: {reason}',serviceMissing:'Сначала установите учебную, контрольную или ремонтную станцию.',shortage:'Нет работников на верхних сервисных зонах.',cargoMissing:'Постройте грузовой лифт/конвейер и стеллаж; лестницы не перемещают коробки.',rackMissing:'Постройте верхний стеллаж.',liftMissing:'Постройте подключённый грузовой лифт или конвейер.',agvMissing:'Купите грузовой AGV перед перемещением коробок.',chargeMissing:'Для непрерывной работы рекомендуется зарядка.',routeMissing:'Грузовой путь от лифта к верхним стеллажам не подключён.',pickMissing:'Постройте верхний пункт отбора для заказов.',packMissing:'Постройте верхний пункт упаковки для заказов.',noOrders:'Нет активных задач на верхнем этаже.',jobBlocked:'Грузовая задача заблокирована; проверьте перемещения.',supportHint:'Сервисные визиты необязательны и не заменяют AGV.',builtFloors:'Построенные этажи',live:'Деятельность наверху',noneBuilt:'Сначала постройте второй этаж с помощью мастера.',takeAction:'Следующий шаг',workforce:'Работники на этаже',automated:'Автоматические грузовые зоны',readyRoutes:'Связанные маршруты',notready:'Нет готового грузового пути'}
};
const tr=()=>WORDS[window.DocklineI18n?.getLanguage?.()]||WORDS.en;
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(s,values)=>String(s).replace(/\{(\w+)\}/g,(_,key)=>String(values[key]??''));
const num=v=>Number.isFinite(+v)?+v:0;
const ds=()=>Q()?.state?.();
const objs=(z,type)=>A()?.floor?.(z)?.objects?.filter(o=>!type||o.type===type)||[];
const carriers=()=>V()?.data?.()?.carriers||[];
const cargoJobs=()=>V()?.data?.()?.jobs||[];
let opened=false,last='',feedback='',site=1;
function floorStats(z){
 const s=ds(),a=A(),level=a?.floor(z),levelBuilt=z<=Math.min(3,a?.allowedFloors?.()||1)&&!!level,w=tr();
 if(!levelBuilt) return {z,built:false,status:'notbuilt',zones:[],people:[],roster:[],cargoJobs:[],notes:[]};
 const objects=level.objects||[],zoneTypes={pick:'upperPick',pack:'upperPack',replenish:'cargoRack',support:['maintenance','control','training']};
 const has=type=>objects.some(o=>o.type===type);
 const supportObjects=objects.filter(o=>zoneTypes.support.includes(o.type));
 const visitors=(s?.architecture?.visits?.filter(v=>+v.level===z)||[]).concat((s?.upperLabor211?.assignments||[]).filter(v=>v.floor===z).map(v=>({workerId:v.workerId,level:z,pos:v.pos,mode:v.mode,upperRole:v.role})));
 const onsite=visitors.filter(v=>Math.round(num(v.pos?.[2]))===z);
 const jobs=cargoJobs().filter(j=>+j.targetFloor===z||(j.stops||[]).some(stop=>Array.isArray(stop)&&stop.some(p=>Array.isArray(p)&&+p[2]===z)) || (s?.boxes||[]).some(b=>+b.id===+j.boxId&&+b.upperLocation?.floor===z));
 const lift=objects.filter(o=>['freightLift','verticalConveyor'].includes(o.type));
 const aPoints=(o,level)=>[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[o.x+dx,o.y+dy,level]).filter(p=>a.passable?.(...p));
 let routes=false;
 const rack=objs(z,'cargoRack');
 if(lift.length&&rack.length&&V()?.cargoRoute){
  routes=lift.some(l=>a.passable?.(l.x,l.y,1)&&a.passable?.(l.x,l.y,z)&&rack.some(r=>aPoints(r,z).some(p=>V().cargoRoute([l.x,l.y,1],p))));
 }
 const freightReady=routes&&carriers().length>0;
 const productionMode=window.DocklineUpperLabor211?.floorMode?.(z)||'robot';
 const peopleAssigned=(s?.upperLabor211?.assignments||[]).filter(v=>v.floor===z&&!v.stopAfterJob);
 const hasStaff=role=>peopleAssigned.some(v=>v.role===role);
 const pickReady=freightReady&&has('upperPick')&&(productionMode!=='manual'||hasStaff('pick'));
 const packReady=freightReady&&has('upperPack')&&(productionMode!=='manual'||hasStaff('pack'));
 const laborMissing=productionMode==='manual'&&((has('upperPick')&&!hasStaff('pick'))||(has('upperPack')&&!hasStaff('pack'))||(rack.length&&!hasStaff('replenish')));
 const blocked=jobs.some(j=>!!j.blocked);
 const fullReady=freightReady&&pickReady&&packReady&&!laborMissing;
 const status=blocked?'attention':fullReady?'ready':freightReady?'partial':'under';
 const notes=[];
 if(!rack.length)notes.push(w.rackMissing);
 if(!lift.length)notes.push(w.liftMissing);
 if(lift.length&&rack.length&&!routes)notes.push(w.routeMissing);
 if(routes&&!carriers().length)notes.push(w.agvMissing);
 if(freightReady&&!has('cargoCharge'))notes.push(w.chargeMissing);
 if(freightReady&&!has('upperPick'))notes.push(w.pickMissing);
 if(freightReady&&!has('upperPack'))notes.push(w.packMissing);
 if(blocked)notes.unshift(w.jobBlocked);
 if(laborMissing)notes.unshift(`${w.shortage} (${[has('upperPick')&&!hasStaff('pick')?w.pick:'',has('upperPack')&&!hasStaff('pack')?w.pack:'',rack.length&&!hasStaff('replenish')?w.replenish:''].filter(Boolean).join(', ')})`);
 if(supportObjects.length&&!onsite.length&&!peopleAssigned.length)notes.push(visitors.length?`${w.support}: ${w.travel}`:w.shortage);
 if(!notes.length)notes.push(w.supportHint);
 const zones=[
  {name:w.pick,kind:'pick',count:objs(z,'upperPick').length,active:jobs.filter(j=>j.kind==='pick').length,robot:productionMode!=='manual',ready:pickReady},
  {name:w.pack,kind:'pack',count:objs(z,'upperPack').length,active:jobs.filter(j=>j.kind==='pick'&&j.stage>=2).length,robot:productionMode!=='manual',ready:packReady},
  {name:w.replenish,kind:'replenish',count:rack.length,active:jobs.filter(j=>['up','relocate'].includes(j.kind)).length,robot:productionMode!=='manual',ready:freightReady&&(productionMode!=='manual'||hasStaff('replenish'))},
  {name:w.support,kind:'support',count:supportObjects.length,active:onsite.filter(v=>supportObjects.some(o=>o.id===v.machineId)).length,robot:false,ready:supportObjects.length>0}
 ];
 return {z,built:true,status,zones,notes,people:onsite,roster:visitors,cargoJobs:jobs,lift:lift.length,racks:rack.length,carriers:carriers().length,freightReady,routes,hasSupport:supportObjects.length>0,levels:s?.architecture?.levels||{}};
}
function allStats(){return [2,3].map(floorStats);}
function selectFloor(z){return window.DocklineFloors205?.selectFloor?.(+z)||false;}
function stateWord(s){const w=tr();return ({notbuilt:w.notbuilt,under:w.under,partial:w.partial,ready:w.ready,attention:w.attention})[s]||w.under;}
function renderCard(f){const w=tr();if(!f.built)return `<article class="dl210-card unbuilt"><div class="dl210-card-head"><strong>${w.floor} ${f.z}</strong><span class="dl210-pill unbuilt">${w.notbuilt}</span></div><p>${safe(w.noneBuilt)}</p></article>`;
 const rows=f.zones.map(zone=>`<div class="dl210-zone ${zone.ready?'ready':'missing'}"><div><strong>${safe(zone.name)}</strong><small>${zone.robot?safe(w.robot):safe(w.manual)}</small></div><span>${zone.count} ${zone.count?safe(zone.ready?w.readyText:w.waiting):safe(w.notinstalled)}${zone.active?` · ${zone.active} ${safe(w.jobs)}`:''}</span></div>`).join('');
 const workerList=f.roster.length?f.roster.map(v=>{const agent=ds()?.agents?.find(a=>a.id===v.workerId);const stage=v.mode==='going'?w.travel:v.mode==='returning'?w.returning:v.mode==='working'?w.visiting:w.waiting;return `<span class="dl210-worker">#${v.workerId} ${safe(agent?.kind||'worker')} · ${safe(stage)}</span>`;}).join(''): `<span class="dl210-muted">${safe(w.idle)}</span>`;
 return `<article class="dl210-card ${f.status}"><div class="dl210-card-head"><strong>${safe(w.floor)} ${f.z}</strong><span class="dl210-pill ${f.status}">${safe(stateWord(f.status))}</span></div><div class="dl210-metrics"><span>${f.people.length} ${safe(w.workers)}</span><span>${f.roster.length} ${safe(w.assigned)}</span><span>${f.carriers} ${safe(w.agv)}</span><span>${f.cargoJobs.length} ${safe(w.jobs)}</span></div><div class="dl210-zones">${rows}</div><div class="dl210-workers"><small>${safe(w.workforce)}</small>${workerList}</div><div class="dl210-suggestions"><strong>${safe(w.takeAction)}</strong>${f.notes.slice(0,3).map(n=>`<p>• ${safe(n)}</p>`).join('')}</div><button type="button" class="dl210-view" data-dl210-floor="${f.z}">${safe(w.view)}</button></article>`;
}
function syncControls(stats){const w=tr(),floorEl=$('dl210Level'),workerEl=$('dl210Worker');if(!floorEl||!workerEl)return;
 const old=+floorEl.value||2,levels=stats.filter(f=>f.built).map(f=>f.z); floorEl.replaceChildren(...levels.map(z=>new Option(`${w.floor} ${z}`,String(z))));if(levels.includes(old))floorEl.value=String(old);
 const available=A()?.availability?.()||[],oldWorker=workerEl.value;
 workerEl.replaceChildren(...(available.length?available.map(a=>new Option(`#${a.id} · ${a.kind}`,String(a.id))):[new Option(w.none,'')]));if(available.some(a=>String(a.id)===oldWorker))workerEl.value=oldWorker;
 const f=stats.find(f=>f.z===+floorEl.value),hasSupport=!!f?.hasSupport;
 $('dl210Send').disabled=!(f?.built&&hasSupport&&available.length);
 $('dl210Help').textContent=hasSupport?w.help:(f?.built?w.serviceMissing:w.noneBuilt);
}
function render(force=false){const root=$('dl210Workforce');if(!root)return;const st=allStats(),w=tr(),siteId=Q()?.currentSiteId?.()||1;
 if(siteId!==site){site=siteId;feedback='';last='';}
 const signature=JSON.stringify([opened,window.DocklineI18n?.getLanguage?.(),siteId,st.map(f=>[f.z,f.status,f.people.map(v=>[v.workerId,v.mode,v.pos]),f.roster.map(v=>[v.workerId,v.mode]),f.zones.map(z=>[z.count,z.active,z.ready]),f.notes,f.cargoJobs.map(j=>j.id)]),A()?.availability?.()?.map(a=>a.id),feedback]);
 if(!force&&signature===last)return;last=signature;
 $('dl210Title').textContent=w.title;$('dl210Subtitle').textContent=w.sub;
 $('dl210Toggle').textContent=opened?w.hide:w.show;$('dl210Toggle').setAttribute('aria-expanded',String(opened));$('dl210Body').hidden=!opened;
 if(!opened)return;
 $('dl210Summary').textContent=`${st.filter(f=>f.built).length} ${w.levels} · ${st.reduce((n,f)=>n+f.people.length,0)} ${w.workers} · ${st.reduce((n,f)=>n+f.cargoJobs.length,0)} ${w.jobs}`;
 $('dl210Cards').innerHTML=st.map(renderCard).join('');
 $('dl210ActionTitle').textContent=w.sendTitle;$('dl210LevelLabel').textContent=w.floor;$('dl210WorkerLabel').textContent=w.person;$('dl210Send').textContent=w.send;
 syncControls(st);$('dl210Message').textContent=feedback;
}
function send(){const w=tr(),id=+$('dl210Worker')?.value,z=+$('dl210Level')?.value;const f=floorStats(z);
 if(!f.built||!f.hasSupport){feedback=w.serviceMissing;render(true);return {ok:false,error:feedback};}
 if(!id||!A()?.sendWorker){feedback=w.none;render(true);return {ok:false,error:feedback};}
 const result=A().sendWorker(id,z);
 feedback=result?.ok?fmt(w.success,{id,floor:z}):fmt(w.failed,{reason:result?.error||'No route'});render(true);return result;
}
function bind(){const root=$('dl210Workforce');if(!root)return;const scene=$('scene');if(scene?.parentElement)scene.insertAdjacentElement('afterend',root);opened=false;
 $('dl210Toggle')?.addEventListener('click',()=>{opened=!opened;render(true)});
 $('dl210Level')?.addEventListener('change',()=>render(true));
 $('dl210Send')?.addEventListener('click',send);
 root.addEventListener('click',e=>{const btn=e.target.closest('[data-dl210-floor]');if(btn){selectFloor(+btn.dataset.dl210Floor);if(window.innerWidth<=760)opened=false;render(true);}});
 document.addEventListener('change',e=>{if(e.target.id==='languageSelect'||e.target.id==='siteSelect')setTimeout(()=>render(true),150)});
 setInterval(()=>render(),1300);render(true);
}
function drawZones({ctx,camera,proj,level}){if(!ctx||!camera||!proj||!level||level<2)return;const f=floorStats(level);if(!f.built)return;const w=tr();const labels={upperPick:w.pick,upperPack:w.pack,cargoRack:w.replenish,maintenance:w.support,control:w.support,training:w.support};const colors={upperPick:'#7bc4fe',upperPack:'#facb7b',cargoRack:'#b8da77',maintenance:'#e3abed',control:'#e3abed',training:'#e3abed'};
 ctx.save();const occupied=new Set();for(const o of objs(level).filter(o=>labels[o.type])){const key=`${o.x},${o.y}`;if(occupied.has(key))continue;occupied.add(key);
  const p=proj(o.x+.5,o.y+.5,22),s=Math.max(.7,camera.scale),col=colors[o.type];ctx.beginPath();ctx.ellipse(p[0],p[1]+7*s,14*s,7*s,0,0,Math.PI*2);ctx.strokeStyle=col;ctx.lineWidth=Math.max(1,1.6*s);ctx.stroke();if(camera.scale>.95){ctx.font=`bold ${Math.max(9,9*s)}px system-ui`;ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText(labels[o.type],p[0],p[1]-16*s);}}
 for(const v of f.people){const p=proj(num(v.pos?.[0])+.5,num(v.pos?.[1])+.5,28),s=Math.max(.7,camera.scale);ctx.beginPath();ctx.arc(p[0],p[1]-7*s,6*s,0,Math.PI*2);ctx.fillStyle='#ffd36d';ctx.fill();ctx.fillStyle='#1a2735';ctx.textAlign='center';ctx.font=`bold ${Math.max(8,9*s)}px system-ui`;ctx.fillText(String(v.workerId),p[0],p[1]-4*s);}
 ctx.restore();}
function wrapDraw(){const v=V();if(!v||typeof v.drawUpper!=='function'||v.drawUpper.__dl210)return false;const previous=v.drawUpper;const fn=function(args){const result=previous.call(this,args);try{drawZones(args);}catch(e){/* only suppress optional visual pass */}return result;};fn.__dl210=true;v.drawUpper=fn;return true;}
window.DocklineUpperWorkforce210={stats:allStats,refresh:()=>render(true),sendWorker:(id,z)=>A()?.sendWorker?.(id,z),open:()=>{opened=true;render(true)},serviceReadiness:floorStats};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{wrapDraw();bind();},{once:true});else{wrapDraw();bind();}
})();

