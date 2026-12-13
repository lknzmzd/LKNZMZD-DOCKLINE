
/* Dockline v3.0.6: existing UI consolidation and evidence-based feedback only.
   Never writes simulation, native jobs, inventory, rewards, or company state. */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const TX={
 en:{jobs:'Choose another job',more:'Help and advanced tools',recommended:'Try this job',active:'Ready now',available:'Open activity',try:'Open truck practice',updated:'Company event',tutorial:'Tutorial',assistant:'Repair assistant',advanced:'Advanced controls',back:'Back to the company overview',focus:'Choose a work activity',notice:'The existing simulation decides whether a job is completed.',start:['Start your company','Start the warehouse so your workers can begin.'],receive:['Bring in products','Open Inbound and accept a delivery truck.'],storage:['Put goods away','Assign waiting cartons to shelves.'],dispatch:['Deliver customer orders','Open Orders and send available goods.'],world:['Grow your company','Review land and warehouse options before spending.'],unknown:['Check the company','Open the suggested area to see what needs attention.']},
 de:{jobs:'Andere Arbeit wählen',more:'Hilfe und weitere Werkzeuge',recommended:'Diese Aufgabe spielen',active:'Bereit',available:'Aktivität öffnen',try:'Lkw-Übung öffnen',updated:'Firmenereignis',tutorial:'Tutorial',assistant:'Reparaturassistent',advanced:'Erweiterte Steuerung',back:'Zurück zur Firmenübersicht',focus:'Arbeit auswählen',notice:'Das bestehende Spiel entscheidet, wann eine Aufgabe abgeschlossen ist.',start:['Firma starten','Starte das Lager, damit dein Team arbeiten kann.'],receive:['Waren annehmen','Öffne Wareneingang und nimm einen Lkw an.'],storage:['Waren einlagern','Weise wartenden Kartons Regalplätze zu.'],dispatch:['Bestellungen ausliefern','Öffne Aufträge und versende verfügbare Waren.'],world:['Firma erweitern','Prüfe Grundstücke und Lager vor dem Kauf.'],unknown:['Firma prüfen','Öffne den empfohlenen Bereich für weitere Informationen.']},
 pl:{jobs:'Wybierz inną pracę',more:'Pomoc i dodatkowe narzędzia',recommended:'Zagraj w tę pracę',active:'Gotowe',available:'Otwórz aktywność',try:'Otwórz trening ciężarówki',updated:'Zdarzenie firmy',tutorial:'Samouczek',assistant:'Asystent napraw',advanced:'Opcje zaawansowane',back:'Powrót do firmy',focus:'Wybierz pracę',notice:'Istniejąca symulacja decyduje, kiedy praca jest ukończona.',start:['Uruchom firmę','Uruchom magazyn, aby pracownicy mogli działać.'],receive:['Przyjmij towar','Otwórz Dostawy i zaakceptuj ciężarówkę.'],storage:['Odłóż towary','Przydziel czekające kartony do półek.'],dispatch:['Wyślij zamówienia','Otwórz Zamówienia i wyślij dostępne towary.'],world:['Rozwijaj firmę','Sprawdź teren i magazyny przed zakupem.'],unknown:['Sprawdź firmę','Otwórz wskazany obszar, aby zobaczyć szczegóły.']},
 az:{jobs:'Başqa iş seç',more:'Kömək və əlavə alətlər',recommended:'Bu işi sına',active:'Hazır',available:'Fəaliyyəti aç',try:'Sürmə məşqini aç',updated:'Şirkət hadisəsi',tutorial:'Təlim',assistant:'Təmir köməkçisi',advanced:'Əlavə idarəetmə',back:'Şirkətə qayıt',focus:'İş seç',notice:'İşin bitməsini mövcud simulyasiya müəyyən edir.',start:['Şirkəti işə sal','İşçilərin başlaya bilməsi üçün anbarı işə sal.'],receive:['Məhsul qəbul et','Gələn yükləri aç və maşını qəbul et.'],storage:['Məhsulu yerləşdir','Gözləyən qutuları rəflərə təyin et.'],dispatch:['Sifarişləri göndər','Sifarişləri aç və hazır malları göndər.'],world:['Şirkəti böyüt','Pul xərcləməzdən əvvəl torpaq və anbar seçimlərinə bax.'],unknown:['Şirkəti yoxla','Diqqət tələb edən sahəni aç.']},
 ru:{jobs:'Выбрать другую работу',more:'Помощь и дополнительные инструменты',recommended:'Попробовать работу',active:'Готово',available:'Открыть занятие',try:'Открыть тренировку вождения',updated:'Событие компании',tutorial:'Обучение',assistant:'Помощник по ремонту',advanced:'Расширенные настройки',back:'Вернуться к компании',focus:'Выбрать работу',notice:'Завершение задачи определяется существующей симуляцией.',start:['Начни работу','Запусти склад, чтобы сотрудники приступили к работе.'],receive:['Прими товары','Открой приёмку и прими грузовик.'],storage:['Размести товары','Распредели ожидающие коробки по полкам.'],dispatch:['Отправь заказы','Открой Заказы и отправь доступный товар.'],world:['Развивай компанию','Проверь варианты земли и склада до покупки.'],unknown:['Проверь компанию','Открой нужный раздел для подробностей.']}
};
const locale=()=>{const v=window.DocklineI18n?.getLanguage?.()||'en';return TX[v]?v:'en';};
const text=()=>TX[locale()];
const modes=['junior','classic','tycoon'];
let lastEvent='',lastSummary='',lastMode='',lastLang='';
let chooser=null,more=null,rec=null;
const mode=()=>window.DocklineV300?.mode?.()||'classic';
const activity=()=>{
 const counts=window.DocklineV301?.snapshot?.()||{};
 for(const n of ['qc','pack','fork','truck','fix'])if((counts[n]||0)>0)return {name:n,count:counts[n]};
 return {name:'truck',count:0};
};
const prefs={};
function guidance(tip,style){const w=text();
 const known={start:'Start the simulation',receive:'Bring in your first products',storage:'Turn deliveries into shelf stock',dispatch:'Earn money from deliveries',world:'Expand when you can afford it'};
 if(known[tip.action]===tip.headline&&w[tip.action])return {headline:w[tip.action][0],detail:w[tip.action][1]};
 if(style==='junior')return {headline:w.unknown[0],detail:w.unknown[1]};
 return {headline:tip.headline,detail:tip.detail}; // Dynamic legacy alerts are not falsely translated.
}
function recoverFocus(dialog,button){if(!dialog)return;
 const observer=new MutationObserver(()=>{
  const closed=!document.contains(dialog)||dialog.hidden||dialog.style.display==='none';
  if(closed){observer.disconnect();if(document.activeElement===document.body||dialog.contains(document.activeElement))button?.focus?.();}
 });
 observer.observe(dialog,{attributes:true,attributeFilter:['hidden','style','class']});
}
function launch(name,button){const was=window.DocklineV301?.activate?.(name);
 if(was){const id={truck:'dl241Overlay',fork:'dl250Forklift',pack:'dl257Overlay',qc:'dl260Overlay'}[name];
   if(id)recoverFocus($(id),button);}
 return !!was;
}
function refresh(force=false){if(!chooser||!rec)return;
 const w=text(),current=mode(),language=locale(),data=activity();
 const signature=[language,current,data.name,data.count].join('|');
 if(force||signature!==lastSummary){
  lastSummary=signature;
  const name=window.DocklineV301?.activities?.includes(data.name)?data.name:'truck';
  const nativeButton=$('dl301-'+name);
  const nativeName=nativeButton?.querySelector('.dl301-name')?.textContent||name;
  rec.dataset.activity304=name;
  rec.textContent=(data.count>0?'▶ '+w.recommended+': '+nativeName+' ('+data.count+')':'▶ '+w.try);
  rec.setAttribute('aria-label',rec.textContent);
  $('dl304ChooseSummary').textContent=w.jobs;
  $('dl304ExtraSummary').textContent=w.more;
  $('dl304Tutorial').textContent=w.tutorial;
  $('dl304Assistant').textContent=w.assistant;
  $('dl304Advanced').textContent=w.advanced;
  $('dl304Note').textContent=w.notice;
  $('dl301Hands').setAttribute('aria-label',w.focus);
 }
 if(current!==lastMode){
  lastMode=current;
  // Junior: one job suggestion; Classic and Tycoon: explicit reveal of original jobs.
  // A player's own disclosure selection is retained for that same presentation mode.
  chooser.open=prefs[current]?.jobs??(current==='tycoon');
  more.open=prefs[current]?.more??false;
 }
 // Existing logged company event is evidence of an actual simulation change.
 const event=window.DocklineQA?.state?.()?.events?.[0];
 const fingerprint=event?[event.day,event.title,event.msg].join('|'):'';
 if(fingerprint&&lastEvent&&fingerprint!==lastEvent){
  const output=$('dl304NativeUpdate');
  if(output)output.textContent=w.updated+': '+String(event.title||event.msg||'').slice(0,140);
 }
 if(fingerprint)lastEvent=fingerprint;
}
function init(){const root=$('dl301Hands');const focus=$('dl3Focus');if(!root||!focus||$('dl304JobChooser'))return;
 const grid=root.querySelector('.dl301-grid');const head=root.querySelector('.dl301-head');if(!grid||!head)return;
 chooser=document.createElement('details');chooser.id='dl304JobChooser';chooser.className='dl304-disclosure';
 chooser.innerHTML='<summary id="dl304ChooseSummary"></summary>';
 grid.before(chooser);chooser.append(grid);
 const helper=$('dl301Help');if(helper)chooser.append(helper);
 rec=document.createElement('button');rec.id='dl304Recommended';rec.type='button';rec.className='dl304-recommended';
 head.append(rec);
 rec.addEventListener('click',()=>launch(rec.dataset.activity304||'truck',rec));
 chooser.addEventListener('toggle',()=>{prefs[mode()]={...prefs[mode()],jobs:chooser.open};});
 // Remove redundant primary Home/Help buttons from the next-action row, but
 // keep them operational within a single optional native-tools disclosure.
 more=document.createElement('details');more.id='dl304ExtraTools';more.className='dl304-disclosure dl304-tools';
 more.innerHTML='<summary id="dl304ExtraSummary"></summary><div id="dl304ToolGrid" class="dl304-toolgrid"></div>';
 const target=$('dl3Recovery');if(target)target.before(more);else focus.append(more);
 const box=$('dl304ToolGrid');for(const id of ['dl3Home','dl3Help']){const button=$(id);if(button)box.append(button);}
 for(const [id,original] of [['dl304Tutorial','dlTutorialOpen'],['dl304Assistant','dlAssistantOpen'],['dl304Advanced','dlModeQuick']]){
  const native=$(original);if(!native)continue;
  const button=document.createElement('button');button.id=id;button.type='button';
  button.addEventListener('click',()=>native.click());box.append(button);
 }
 more.addEventListener('toggle',()=>{prefs[mode()]={...prefs[mode()],more:more.open};});
 // The original duplicate quickbar remains in the DOM for legacy native handlers.
 // This presentation hides it only when this consolidated navigation is mounted.
 document.body.classList.add('dl304-unified');
 const note=document.createElement('p');note.id='dl304Note';note.className='dl304-note';root.append(note);
 const latest=document.createElement('p');latest.id='dl304NativeUpdate';latest.className='dl304-update';latest.setAttribute('role','status');latest.setAttribute('aria-live','polite');root.append(latest);
 // Keyboard focus restoration on original modal close; never change activity outcomes.
 root.addEventListener('click',e=>{const button=e.target.closest?.('[data-dl301-activity]');if(!button)return;
  const targetId={truck:'dl241Overlay',fork:'dl250Forklift',pack:'dl257Overlay',qc:'dl260Overlay'}[button.dataset.dl301Activity];
  if(targetId)setTimeout(()=>recoverFocus($(targetId),button),0);
 });
 document.querySelectorAll('[data-dl3-mode]').forEach(button=>button.addEventListener('click',()=>refresh(true)));
 window.addEventListener('dockline:languagechanged',()=>{window.DocklineV301?.render?.(true);refresh(true)});
 document.addEventListener('change',e=>{if(e.target?.id==='languageSelect')refresh(true);});
 refresh(true);
 setInterval(()=>{if(!document.hidden)refresh();},2000);
}
window.DocklineV304={version:'3.0.5',refresh,guidance,activity,launch,readOnly:true};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

