
/* Dockline v3.5.0 — game-first contextual commands.
   Explicitly delegates to DocklineQA / DocklineForkliftNative250.
   No job, inventory, settlement or save-schema mutation is implemented here. */
(()=>{'use strict';
const QA=()=>window.DocklineQA, V=()=>window.DocklineV349, N=()=>window.DocklineForkliftNative250;
const L={
 en:{play:'PLAY COMMANDS',more:'Crew & job options',less:'Hide options',break:'☕ Take break',breakNo:'Busy / unavailable for a break',autoOn:'Auto-break ON',autoOff:'Auto-break OFF',otOn:'Overtime ON',otOff:'Overtime OFF',shift:'Work shift',focus:'Task focus',skill:'Training skill',training:'Train employee',promote:'Promote',driving:'Drive forklift',jobs:'Manual jobs',handoff:'Hand back to automation',claim:'Claim job',own:'Another forklift is nearest; use the native job board',none:'No eligible forklift jobs for this vehicle',weigh:'Weigh this carton',split:'Repack this carton',count:'Count unknown stock',retrieve:'Retrieve one item',assignAll:'Auto-assign sorted cartons',storage:'Choose exact rack',confirm:'Confirm',cancel:'Cancel',danger:'This uses the original game command and can create a job or expense.',no:'Not available in current state',ok:'Command accepted',fail:'Command not available',idle:'Only idle staff can do this',job:'Job',all:'all sorted cartons',available:'Ready',blocked:'Blocked',disclaimer:'Actions use native game rules; blocked commands never bypass eligibility.',shiftHelp:'Changing a shift lets current jobs finish safely.',balanced:'Balanced',inbound:'Inbound',outbound:'Outbound',flex:'Flexible',morning:'Morning',evening:'Evening',night:'Night',handling:'Handling',picking:'Picking',packing:'Packing',inventory:'Inventory',safety:'Safety',maintenance:'Maintenance',confirmOrder:'This creates a native one-item picking order.',confirmTraining:'Training spends company cash.',confirmPromotion:'Promotion spends company cash.',confirmAuto:'Assigns ALL currently sorted cartons via native auto-placement.',ready:'Ready to act',busy:'Currently busy',selected:'Selected vehicle',nativeClaim:'The native dispatcher chooses the nearest eligible forklift.'},
 de:{play:'SPIELAKTIONEN',more:'Personal & Aufträge',less:'Optionen schließen',break:'☕ Pause',breakNo:'Beschäftigt / keine Pause möglich',autoOn:'Auto-Pause AN',autoOff:'Auto-Pause AUS',otOn:'Überstunden AN',otOff:'Überstunden AUS',shift:'Schicht',focus:'Aufgabenschwerpunkt',skill:'Schulungsbereich',training:'Schulen',promote:'Befördern',driving:'Stapler fahren',jobs:'Manuelle Aufträge',handoff:'An Automatik übergeben',claim:'Auftrag übernehmen',own:'Anderer Stapler näher; Auftragsliste öffnen',none:'Keine passenden Stapleraufträge',weigh:'Karton wiegen',split:'Karton umpacken',count:'Unbekannten Bestand zählen',retrieve:'Ein Stück kommissionieren',assignAll:'Sortierte Kartons automatisch zuweisen',storage:'Regal auswählen',confirm:'Bestätigen',cancel:'Abbrechen',danger:'Originalspiel-Aktion; kann Auftrag oder Kosten verursachen.',no:'Derzeit nicht möglich',ok:'Aktion ausgeführt',fail:'Aktion nicht verfügbar',idle:'Nur freie Mitarbeiter',job:'Auftrag',all:'alle sortierten Kartons',available:'Bereit',blocked:'Blockiert',disclaimer:'Es gelten alle Prüfungen des Originalspiels.',shiftHelp:'Aktuelle Aufträge werden vor Schichtwechsel beendet.',balanced:'Ausgewogen',inbound:'Wareneingang',outbound:'Versand',flex:'Flexibel',morning:'Früh',evening:'Spät',night:'Nacht',handling:'Transport',picking:'Kommissionierung',packing:'Verpackung',inventory:'Bestand',safety:'Sicherheit',maintenance:'Wartung',confirmOrder:'Erzeugt einen echten Ein-Stück-Auftrag.',confirmTraining:'Schulung kostet Firmengeld.',confirmPromotion:'Beförderung kostet Firmengeld.',confirmAuto:'Weist ALLE sortierten Kartons zu.',ready:'Bereit',busy:'Beschäftigt',selected:'Ausgewählter Stapler',nativeClaim:'Nächsten verfügbaren Stapler verwendet das Originalspiel.'},
 pl:{play:'POLECENIA',more:'Załoga i zadania',less:'Ukryj opcje',break:'☕ Przerwa',breakNo:'Zajęty / brak możliwości przerwy',autoOn:'Auto-przerwa WŁ.',autoOff:'Auto-przerwa WYŁ.',otOn:'Nadgodziny WŁ.',otOff:'Nadgodziny WYŁ.',shift:'Zmiana',focus:'Priorytet zadań',skill:'Szkolenie',training:'Szkol pracownika',promote:'Awansuj',driving:'Prowadź wózek',jobs:'Zadania ręczne',handoff:'Oddaj automatyce',claim:'Przejmij zadanie',own:'Inny wózek bliżej; otwórz tablicę',none:'Brak dostępnych zadań dla tego wózka',weigh:'Zważ karton',split:'Przepakuj karton',count:'Policz nieznany zapas',retrieve:'Pobierz 1 sztukę',assignAll:'Przydziel posortowane kartony',storage:'Wybierz regał',confirm:'Potwierdź',cancel:'Anuluj',danger:'Działanie gry może utworzyć zadanie lub koszt.',no:'Teraz niedostępne',ok:'Polecenie wykonane',fail:'Polecenie niedostępne',idle:'Tylko wolni pracownicy',job:'Zadanie',all:'wszystkie posortowane kartony',available:'Gotowy',blocked:'Zablokowane',disclaimer:'Wszystkie warunki oryginalnego silnika nadal obowiązują.',shiftHelp:'Bieżące zadania bezpiecznie się zakończą.',balanced:'Równowaga',inbound:'Przyjęcia',outbound:'Wysyłki',flex:'Elastyczna',morning:'Rano',evening:'Wieczór',night:'Noc',handling:'Obsługa',picking:'Kompletacja',packing:'Pakowanie',inventory:'Magazyn',safety:'Bezpieczeństwo',maintenance:'Serwis',confirmOrder:'Tworzy natywne zamówienie na 1 sztukę.',confirmTraining:'Szkolenie kosztuje pieniądze.',confirmPromotion:'Awans kosztuje pieniądze.',confirmAuto:'Przydziela WSZYSTKIE posortowane kartony.',ready:'Gotowy',busy:'Zajęty',selected:'Wybrany wózek',nativeClaim:'Silnik przypisuje najbliższy dostępny wózek.'},
 az:{play:'OYUN ƏMRLƏRİ',more:'Heyət və tapşırıqlar',less:'Seçimləri gizlət',break:'☕ Fasilə',breakNo:'Məşğuldur / fasilə mümkün deyil',autoOn:'Avto-fasilə AÇIQ',autoOff:'Avto-fasilə BAĞLI',otOn:'Əlavə iş AÇIQ',otOff:'Əlavə iş BAĞLI',shift:'İş növbəsi',focus:'İş prioriteti',skill:'Təlim bacarığı',training:'İşçini öyrət',promote:'Vəzifəni artır',driving:'Forklifti sür',jobs:'Əl tapşırıqları',handoff:'Avtomatik idarəyə qaytar',claim:'Tapşırığı götür',own:'Başqa forklift daha yaxındır; tapşırıq lövhəsini aç',none:'Bu forklift üçün uyğun tapşırıq yoxdur',weigh:'Qutunu çək',split:'Qutunu yenidən qablaşdır',count:'Naməlum stoku say',retrieve:'1 ədəd götür',assignAll:'Çeşidlənmiş qutuları yerləşdir',storage:'Rəf seç',confirm:'Təsdiqlə',cancel:'Ləğv et',danger:'Oyunun real əmri tapşırıq və ya xərc yarada bilər.',no:'Hazırda mümkün deyil',ok:'Əmr yerinə yetirildi',fail:'Əmr mümkün deyil',idle:'Yalnız boş işçi',job:'Tapşırıq',all:'bütün çeşidlənmiş qutular',available:'Hazır',blocked:'Bağlıdır',disclaimer:'Əsl oyun şərtləri və yoxlamaları qüvvədədir.',shiftHelp:'Cari işlər növbə dəyişməzdən əvvəl təhlükəsiz bitir.',balanced:'Balanslı',inbound:'Giriş',outbound:'Çıxış',flex:'Sərbəst',morning:'Səhər',evening:'Axşam',night:'Gecə',handling:'Daşıma',picking:'Yığım',packing:'Qablaşdırma',inventory:'İnventar',safety:'Təhlükəsizlik',maintenance:'Texniki',confirmOrder:'Real 1 məhsullu sifariş yaradır.',confirmTraining:'Təlim şirkət pulundan xərclənir.',confirmPromotion:'Vəzifə artımı pul xərcləyir.',confirmAuto:'BÜTÜN çeşidlənmiş qutuları yerləşdirir.',ready:'Hazır',busy:'Məşğul',selected:'Seçilmiş forklift',nativeClaim:'Oyun ən yaxın boş forklifti təyin edir.'},
 ru:{play:'ИГРОВЫЕ КОМАНДЫ',more:'Персонал и задания',less:'Скрыть опции',break:'☕ Перерыв',breakNo:'Занят / перерыв недоступен',autoOn:'Автоперерыв ВКЛ.',autoOff:'Автоперерыв ВЫКЛ.',otOn:'Сверхурочно ВКЛ.',otOff:'Сверхурочно ВЫКЛ.',shift:'Смена',focus:'Приоритет задач',skill:'Навык обучения',training:'Обучить работника',promote:'Повысить',driving:'Вести погрузчик',jobs:'Ручные задания',handoff:'Вернуть автоматике',claim:'Взять задачу',own:'Другой погрузчик ближе; откройте задачи',none:'Нет подходящих заданий для погрузчика',weigh:'Взвесить коробку',split:'Переупаковать коробку',count:'Посчитать неизвестный запас',retrieve:'Изъять 1 единицу',assignAll:'Назначить отсортированные коробки',storage:'Выбрать стеллаж',confirm:'Подтвердить',cancel:'Отмена',danger:'Родная игровая команда может создать заказ или расход.',no:'Сейчас недоступно',ok:'Команда выполнена',fail:'Команда недоступна',idle:'Только свободные работники',job:'Задача',all:'все отсортированные коробки',available:'Готов',blocked:'Блокировано',disclaimer:'Проверки и ограничения игрового движка не меняются.',shiftHelp:'Текущие задания безопасно завершатся.',balanced:'Сбалансировано',inbound:'Приём',outbound:'Отправка',flex:'Свободная',morning:'Утро',evening:'Вечер',night:'Ночь',handling:'Обработка',picking:'Комплектация',packing:'Упаковка',inventory:'Учёт',safety:'Безопасность',maintenance:'Ремонт',confirmOrder:'Создаёт настоящий заказ на 1 единицу.',confirmTraining:'Обучение расходует деньги компании.',confirmPromotion:'Повышение расходует деньги компании.',confirmAuto:'Назначает ВСЕ отсортированные коробки.',ready:'Готов',busy:'Занят',selected:'Выбранный погрузчик',nativeClaim:'Игра назначает ближайший свободный погрузчик.'}
};
let expanded=false,pending=null,lastKey='',message='',lastAction='',lastResult=null,trainingSkillChoice=null;
const lang=()=>{const x=window.DocklineI18n?.getLanguage?.()||'en';return L[x]?x:'en';};
const t=k=>L[lang()][k]||L.en[k]||k;
const el=(tag,cls,content)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(content!==undefined)n.textContent=content;return n;};
const button=(label,act,disabled=false)=>{const n=el('button','dl350-btn',label);n.type='button';n.dataset.dl350=act;n.disabled=!!disabled;return n;};
const current=()=>V()?.current?.();
const same=(r,c)=>!!r&&!!c&&r.type===c.type&&String(r.id)===String(c.id)&&r.site===c.site;
const human=a=>['worker','picker','packer'].includes(a?.kind);
const workerData=a=>human(a)?QA()?.employeeDefaults?.(a)||null:null;
function stateKey(ref,e){const site=QA()?.currentSiteId?.();return `${site}|${ref?.type}|${ref?.id}|${e?.kind}`;}
function row(label,ctrl){const r=el('label','dl350-row');r.append(el('span','',label),ctrl);return r;}
function sel(kind,values,value){const n=el('select','dl350-select');n.dataset.dl350Change=kind;
 for(const [k,label] of values){const o=el('option','',label);o.value=k;n.append(o);}n.value=value;return n;}
function consent(ref,act,hint){const k=stateKey(ref,QA()?.state?.()?.boxes?.find(b=>String(b.id)===String(ref.id))||null)+'|'+act;
 pending={key:k,act,ref:{...ref},skill:act==='training'?document.getElementById('dl350TrainingSkill')?.value:null};message=hint||t('danger');V()?.showPanel?.(true);}
function safetyTitle(action){return ({retrieve:'confirmOrder',training:'confirmTraining',promote:'confirmPromotion',assignAll:'confirmAuto'})[action]||'danger';}
function eligible(ref,e){const q=QA(),s=q?.state?.();if(!q||!s)return [];
 if(ref.type==='agent'&&human(e)){const h=workerData(e),idle=!e.work&&!h?.training&&!h?.maintenance230;
  const out=[{id:'break',label:t('break'),disabled:!idle||h.breakRemaining>0}];
  return out;}
 if(ref.type==='agent'&&e.kind==='forklift'){
  const a=N()?.active?.(),native=window.DocklineForklift250;
  const own=a?.forkliftId!=null&&String(a.forkliftId)===String(e.id);
  const out=[{id:'drive',label:t('driving'),disabled:!native?.open},{id:'handoff',label:t('handoff'),disabled:!own}];
  return out;}
 if(ref.type==='carton'){
  if(e.status==='atScale')return [{id:'weigh',label:t('weigh')}];
  if(e.status==='overweight')return [{id:'split',label:t('split')}];
  if(e.status==='stored'&&e.unknown)return [{id:'count',label:t('count')}];
  if(['stored','upperStored'].includes(e.status)&&!e.unknown&&e.qty>=1)return [{id:'retrieve',label:t('retrieve')}];
  if(e.status==='sorted')return [{id:'assignAll',label:t('assignAll'),disabled:!s.boxes.some(b=>b.status==='sorted')}];
 }
 return [];
}
function signature(ref,e){if(!ref||!e)return '';
 let k=stateKey(ref,e)+'|'+String(expanded)+'|'+(pending?.act||'')+'|'+(message||'');
 if(human(e)){const h=workerData(e);k+='|'+[e.work,h?.shift,h?.focus,h?.overtime,h?.autoBreak,h?.completed,h?.grade,h?.training?.remaining,h?.breakRemaining,QA()?.state?.()?.cash].join('/');}
 else if(e.kind==='forklift'){const a=N()?.active?.(),b=N()?.board?.();k+='|'+[e.work,a?.jobId,a?.forkliftId,b?.ready,b?.rows?.map(r=>r.id+':'+r.reason).join(';')].join('/');}
 else if(ref.type==='carton')k+='|'+[e.status,e.qty,e.unknown,QA()?.state?.()?.boxes?.filter(b=>b.status==='sorted').length].join('/');
 return k;
}
function decorate(panel,ref,e,actions){if(!panel||!ref||!e||!same(ref,current()))return;
 const k=stateKey(ref,e);if(k!==lastKey){lastKey=k;expanded=false;pending=null;message='';trainingSkillChoice=null;}
 const section=el('section','dl350-commands');section.dataset.dl350Root='true';
 section.append(el('div','dl350-heading',t('play')));
 const quick=el('div','dl350-quick');for(const c of eligible(ref,e)){const b=button(c.label,c.id,c.disabled);if(c.id==='break'||c.id==='weigh'||c.id==='count'||c.id==='split'||c.id==='retrieve'||c.id==='drive')b.classList.add('dl350-main');quick.append(b);}
 if(quick.children.length)section.append(quick);
 if(ref.type==='agent'&&human(e)){
  const more=button(expanded?t('less'):t('more'),'more');more.classList.add('dl350-more');section.append(more);
  if(expanded){const h=workerData(e),sub=el('div','dl350-options');
   sub.append(row(t('shift'),sel('shift',[['flex',t('flex')],['morning',t('morning')],['evening',t('evening')],['night',t('night')]],h.shift||'flex')));
   if(e.kind==='worker')sub.append(row(t('focus'),sel('focus',[['balanced',t('balanced')],['inbound',t('inbound')],['outbound',t('outbound')]],h.focus||'balanced')));
   const toggles=el('div','dl350-quick');toggles.append(button(t(h.overtime?'otOn':'otOff'),'overtime'),button(t(h.autoBreak?'autoOn':'autoOff'),'autobreak'));sub.append(toggles);
   const skills=['handling','picking','packing','inventory','safety','maintenance'];const valid=skills.filter(x=>h.skills&&x in h.skills);
   const training=sel('trainingSkill',valid.map(v=>[v,t(v)]),trainingSkillChoice|| (e.kind==='worker'?'handling':e.kind==='picker'?'picking':'packing'));training.id='dl350TrainingSkill';
   sub.append(row(t('skill'),training));
   const grow=el('div','dl350-quick');const trainCost=QA().workplaceState()?.trainingCenter?600:750;grow.append(button(t('training')+' · €'+trainCost,'training',!!e.work||!!h.training||!!h.maintenance230||!valid.length||QA().state().cash<trainCost));
   const grade=h.grade||1,promoteReady=grade<4&&(h.completed||0)>=8*grade&&Math.max(...Object.values(h.skills||{default:0}))>=grade+1&&QA().state().cash>=400*grade;
   grow.append(button(t('promote')+' · €'+(400*grade),'promote',!promoteReady));sub.append(grow);sub.append(el('p','dl350-aside',t('shiftHelp')));section.append(sub);}
 }else if(ref.type==='agent'&&e.kind==='forklift'){
  const rows=N()?.board?.()?.rows||[],native=N()?.active?.(),own=native?.forkliftId!=null&&String(native.forkliftId)===String(ref.id);
  if(own)section.append(el('p','dl350-aside',`${t('job')} #${native.jobId} · ${native.carrying?t('busy'):t('available')}`));
  const list=rows.filter(r=>r.claimable&&String(r.vehicleId)===String(ref.id)).slice(0,3);
  if(list.length){section.append(el('div','dl350-subhead',t('jobs')));const items=el('div','dl350-quick');for(const r of list){const b=button(`${t('claim')} #${r.id} · ${r.type}`,'claim');b.dataset.jobId=r.id;items.append(b);}section.append(items);section.append(el('p','dl350-aside',t('nativeClaim')));}
  else if(!own)section.append(el('p','dl350-aside',t('none')));
 }else if(ref.type==='carton'&&e.status==='sorted'){
  section.append(el('p','dl350-aside',t('confirmAuto')));
 }
 if(pending&&same(pending.ref,ref)){
  const box=el('div','dl350-confirm');box.append(el('span','',t(safetyTitle(pending.act))));
  box.append(button(t('confirm'),'confirm'),button(t('cancel'),'cancel'));
  section.append(box);
 }
 if(message)section.append(el('div','dl350-feedback',message));
 section.append(el('p','dl350-aside',t('disclaimer')));
 actions.after(section);
}
function currentEntity(ref){const s=QA()?.state?.();if(!s||!ref||ref.site!==QA()?.currentSiteId?.())return null;
 return ref.type==='agent'?s.agents.find(a=>String(a.id)===String(ref.id))||null:ref.type==='carton'?s.boxes.find(b=>String(b.id)===String(ref.id))||null:null;}
function act(kind,source){const ref=current(),e=currentEntity(ref),q=QA();if(!ref||!e||!q)return false;
 let success=false,reason='';
 if(kind==='more'){expanded=!expanded;pending=null;message='';V().showPanel(true);return true;}
 if(kind==='cancel'){pending=null;message='';V().showPanel(true);return true;}
 if(kind==='confirm'){if(!pending||!same(pending.ref,ref))return false;kind=pending.act;const rememberedSkill=pending.skill;pending=null;if(kind==='training'&&rememberedSkill){const s=document.getElementById('dl350TrainingSkill');if(s)s.value=rememberedSkill;}}
 else if(['retrieve','training','promote','assignAll'].includes(kind)){const note=t(safetyTitle(kind));consent(ref,kind,note);return true;}
 // Never trust stale DOM states. Recheck selected warehouse/subject and native eligibility now.
 if(kind==='break'&&human(e)){const h=workerData(e);if(!e.work&&!h.training&&!h.maintenance230)success=q.sendStaffBreak(e.id)===true;}
 else if(kind==='overtime'&&human(e))success=q.toggleOvertime(e.id)===true;
 else if(kind==='autobreak'&&human(e))success=q.setStaffAutoBreak(e.id,!workerData(e).autoBreak)===true;
 else if(kind==='training'&&human(e)){
  const skill=document.getElementById('dl350TrainingSkill')?.value||(e.kind==='worker'?'handling':e.kind==='picker'?'picking':'packing');
  success=q.trainStaff(e.id,skill)===true;
 }
 else if(kind==='promote'&&human(e))success=q.promoteEmployee(e.id)===true;
 else if(kind==='drive'&&e.kind==='forklift'&&window.DocklineForklift250?.open){window.DocklineForklift250.open();success=true;}
 else if(kind==='handoff'&&e.kind==='forklift'){
  const n=N()?.active?.();if(n&&String(n.forkliftId)===String(e.id)){
   const r=N().release();success=r?.ok===true;reason=r?.reason||'';
  }
 }
 else if(kind==='claim'&&e.kind==='forklift'){
  const job=Number(source?.dataset.jobId),r=N()?.board?.()?.rows?.find(x=>x.id===job);
  if(r&&r.claimable&&String(r.vehicleId)===String(e.id)&&!N()?.active?.()){
   const result=N().claim(job);success=result?.ok===true;reason=result?.reason||'';
   // If the original dispatcher claims another vehicle (tie / state changed), do not misidentify ownership.
   if(success&&String(N()?.active?.()?.forkliftId)!==String(e.id))reason=t('nativeClaim');
  }
 }
 else if(kind==='weigh'&&ref.type==='carton'&&e.status==='atScale'){q.weighOne(e.id);success=e.status!=='atScale';}
 else if(kind==='split'&&ref.type==='carton'&&e.status==='overweight'){q.splitBox(e.id);success=e.status!=='overweight';}
 else if(kind==='count'&&ref.type==='carton'&&e.status==='stored'&&e.unknown){q.queueCount(e.id);success=e.status==='counting';}
 else if(kind==='retrieve'&&ref.type==='carton'&&['stored','upperStored'].includes(e.status)&&!e.unknown&&e.qty>0){q.pickAddressBox(e.id);success=e.status==='reserved'||e.status==='upperReserved'||e.status==='upperStored'&&q.state().jobs.some(j=>j.boxId===e.id);}
 else if(kind==='assignAll'&&ref.type==='carton'&&e.status==='sorted'){
  const count=q.state().boxes.filter(b=>b.status==='sorted').length;if(count>0){q.autoAssign();success=q.state().boxes.filter(b=>b.status==='sorted').length<count;}
 }
 pending=null;lastAction=kind;lastResult={success,reason};message=(success?t('ok'):t('fail'))+(reason?' · '+reason:'');V()?.showPanel?.(true);return success;
}
function bind(){document.addEventListener('click',event=>{const target=event.target.closest?.('[data-dl350]');if(!target||!document.getElementById('dl349Panel')?.contains(target))return;
 event.preventDefault();event.stopPropagation();if(!target.disabled)act(target.dataset.dl350,target);
 },true);
 document.addEventListener('change',event=>{const c=event.target.closest?.('[data-dl350-change]');if(!c||!document.getElementById('dl349Panel')?.contains(c))return;
 const ref=current(),e=currentEntity(ref);if(!human(e))return;let ok=false;
 if(c.dataset.dl350Change==='shift'&&['flex','morning','evening','night'].includes(c.value))ok=QA().setStaffShift(e.id,c.value)===true;
 else if(c.dataset.dl350Change==='focus'&&e.kind==='worker'&&['balanced','inbound','outbound'].includes(c.value))ok=QA().setStaffFocus(e.id,c.value)===true;
 else if(c.dataset.dl350Change==='trainingSkill'){trainingSkillChoice=c.value;return;}
 message=ok?t('ok'):t('fail');V()?.showPanel?.(true);
 },true);
}
window.DocklineV350={version:'3.5.0',decorate,signature,eligible,command:(kind,extra={})=>act(kind,{dataset:{jobId:extra.jobId}}),state:()=>({expanded,pending:pending?.act||null,lastAction,lastResult,message})};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
})();

