
/* Dockline v2.0.4 — guided, read-only construction planning.
 * All proposed tiles and costs come from the game's live construction validator.
 * Planning never purchases or places equipment; only the normal builder does that.
 */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const QA=()=>window.DocklineQA;
const language=()=>window.DocklineI18n?.getLanguage?.()||'en';
const T={
 en:{tag:'🏗 BUILDING ASSISTANT',title:'Where should I build next?',intro:'Inspect safe locations, route access and the exact construction price before placing anything.',show:'Show suggestions',hide:'Hide suggestions',rack:'Storage rack',pick:'Picking station',pack:'Packing station',sort:'Weighing station',conveyor:'Conveyor connection',cost:'Build cost',cash:'Cash available',risk:'Access check',ready:'Worker and robot route checked',partial:'Partial conveyor link; connect both ends before operating',blocked:'Location unavailable',noOptions:'No suitable empty tiles were found. Clear space, extend roads, or rearrange the floor.',suggested:'Suggested sites',view:'Preview',guide:'Build here',dismiss:'Clear preview',guideHint:'The builder is set to this equipment. Tap the highlighted tile to place it using normal game costs and rules.',safe:'Preview only · no money spent',reason:'Why this location?',distance:'Near existing operations and accessible routes',recheck:'Location changed. Choose another candidate.',none:'Select equipment',occupied:'Tile is already occupied',outside:'Outside warehouse',interior:'Interior room or furniture is blocking this tile',moving:'A worker, robot, or active route is using this tile',workerAccess:'No worker path from receiving/weighing',robotAccess:'No accessible robot route from weighing',jobRoute:'Building here would break an active job route',connection:'Conveyor tile is disconnected from operations',unknown:'Cannot validate location',unsupported:'Equipment not supported',highlight:'Green = suggested site; amber = selected preview',choose:'Select a suggested location',site:'Warehouse',reasonReady:'Reachable floor tile, free of active tasks',price:'€{n}',remaining:'After build: €{n}',recalculate:'Refresh locations'},
 de:{tag:'🏗 BAUASSISTENT',title:'Wo sollte ich bauen?',intro:'Geeignete Plätze, Wege und Baukosten prüfen, bevor etwas gebaut wird.',show:'Vorschläge zeigen',hide:'Vorschläge ausblenden',rack:'Lagerregal',pick:'Kommissionierstation',pack:'Packstation',sort:'Waage',conveyor:'Förderbandanschluss',cost:'Baukosten',cash:'Verfügbares Geld',risk:'Wegeprüfung',ready:'Wege für Personal und Roboter geprüft',partial:'Unvollständige Förderbandverbindung; beide Enden verbinden',blocked:'Platz nicht verfügbar',noOptions:'Keine geeigneten freien Felder. Platz schaffen oder Wege ausbauen.',suggested:'Empfohlene Standorte',view:'Vorschau',guide:'Hier bauen',dismiss:'Vorschau löschen',guideHint:'Baumodus gewählt. Tippe auf das markierte Feld. Es gelten normale Preise und Regeln.',safe:'Nur Vorschau · keine Kosten',reason:'Warum dieser Platz?',distance:'Nahe an Betriebspunkten und Wegen',recheck:'Standort geändert. Anderen Platz wählen.',none:'Gerät wählen',occupied:'Feld ist belegt',outside:'Außerhalb des Lagers',interior:'Innenraum oder Möbel blockieren',moving:'Mitarbeiter, Roboter oder Route blockiert',workerAccess:'Kein Personalweg',robotAccess:'Kein Roboterweg',jobRoute:'Aktive Auftragsroute würde unterbrochen',connection:'Förderband ist nicht verbunden',unknown:'Prüfung fehlgeschlagen',unsupported:'Nicht unterstützt',highlight:'Grün = Vorschlag; Gelb = Vorschau',choose:'Wähle einen Standort',site:'Lager',reasonReady:'Freies Feld ohne aktive Aufgabe',price:'{n} €',remaining:'Danach: {n} €',recalculate:'Standorte aktualisieren'},
 pl:{tag:'🏗 ASYSTENT BUDOWY',title:'Gdzie najlepiej budować?',intro:'Sprawdź lokalizacje, dostęp i koszty przed budową.',show:'Pokaż sugestie',hide:'Ukryj sugestie',rack:'Regał magazynowy',pick:'Stanowisko kompletacji',pack:'Stanowisko pakowania',sort:'Waga',conveyor:'Połączenie przenośnika',cost:'Koszt budowy',cash:'Dostępne środki',risk:'Sprawdzenie dróg',ready:'Sprawdzono dostęp pracowników i robotów',partial:'Częściowe połączenie; połącz oba końce',blocked:'Miejsce niedostępne',noOptions:'Brak wolnych pól. Zwolnij miejsce lub rozbuduj drogi.',suggested:'Proponowane miejsca',view:'Podgląd',guide:'Buduj tutaj',dismiss:'Wyczyść podgląd',guideHint:'Wybrano narzędzie. Stuknij wskazane pole; obowiązują zwykłe zasady i ceny.',safe:'Tylko podgląd · bez kosztów',reason:'Dlaczego tutaj?',distance:'Blisko operacji i dostępnych dróg',recheck:'Miejsce się zmieniło. Wybierz inne.',none:'Wybierz sprzęt',occupied:'Pole jest zajęte',outside:'Poza magazynem',interior:'Przeszkadzają pomieszczenia lub meble',moving:'Pracownik, robot lub zadanie zajmuje pole',workerAccess:'Brak dojścia pracownika',robotAccess:'Brak drogi robota',jobRoute:'Budowa przerwie aktywną trasę',connection:'Przenośnik nie jest połączony',unknown:'Brak możliwości sprawdzenia',unsupported:'Nieobsługiwany',highlight:'Zielony = propozycja; żółty = podgląd',choose:'Wybierz miejsce',site:'Magazyn',reasonReady:'Wolne pole i dostępna droga',price:'{n} €',remaining:'Po budowie: {n} €',recalculate:'Odśwież miejsca'},
 az:{tag:'🏗 TİKİNTİ KÖMƏKÇİSİ',title:'Harada tikmək yaxşıdır?',intro:'Tikintidən əvvəl yer, marşrut və qiyməti yoxlayın.',show:'Təklifləri göstər',hide:'Təklifləri gizlət',rack:'Saxlama rəfi',pick:'Toplama stansiyası',pack:'Qablaşdırma stansiyası',sort:'Çəki stansiyası',conveyor:'Konveyer bağlantısı',cost:'Tikinti qiyməti',cash:'Mövcud pul',risk:'Marşrut yoxlaması',ready:'İşçi və robot yolu yoxlanılıb',partial:'Natamam konveyer bağlantısı; iki ucu birləşdirin',blocked:'Yer uyğun deyil',noOptions:'Uyğun boş xana yoxdur. Yer açın və ya yolları genişləndirin.',suggested:'Təklif edilən yerlər',view:'Önbaxış',guide:'Burada tik',dismiss:'Önbaxışı sil',guideHint:'Tikinti aləti seçildi. Adi qaydalarla tikmək üçün işarəli xanaya toxunun.',safe:'Yalnız önbaxış · ödəniş yoxdur',reason:'Niyə bu yer?',distance:'İş nöqtələrinə və yollara yaxındır',recheck:'Yer dəyişib. Başqasını seçin.',none:'Avadanlıq seçin',occupied:'Xana doludur',outside:'Anbar xaricindədir',interior:'Otaq və ya mebel mane olur',moving:'İşçi, robot və ya tapşırıq mane olur',workerAccess:'İşçi yolu yoxdur',robotAccess:'Robot yolu yoxdur',jobRoute:'Aktiv marşrut qırılacaq',connection:'Konveyer bağlı deyil',unknown:'Yoxlama alınmadı',unsupported:'Dəstəklənmir',highlight:'Yaşıl = təklif; sarı = önbaxış',choose:'Yer seçin',site:'Anbar',reasonReady:'Boş xana və əlçatan marşrut',price:'€{n}',remaining:'Qalan: €{n}',recalculate:'Yerləri yenilə'},
 ru:{tag:'🏗 ПОМОЩНИК СТРОИТЕЛЬСТВА',title:'Где лучше строить?',intro:'Проверьте места, маршруты и стоимость до начала строительства.',show:'Показать места',hide:'Скрыть места',rack:'Стеллаж',pick:'Зона отбора',pack:'Зона упаковки',sort:'Весовая станция',conveyor:'Соединение конвейера',cost:'Цена строительства',cash:'Доступно денег',risk:'Проверка путей',ready:'Маршруты рабочих и роботов проверены',partial:'Неполное соединение; соедините оба конца',blocked:'Место недоступно',noOptions:'Нет подходящих клеток. Освободите место или расширьте пути.',suggested:'Рекомендуемые места',view:'Просмотр',guide:'Строить здесь',dismiss:'Убрать просмотр',guideHint:'Инструмент выбран. Нажмите выделенную клетку; применяются обычные правила и цены.',safe:'Только просмотр · без затрат',reason:'Почему здесь?',distance:'Рядом с операциями и маршрутами',recheck:'Место изменилось. Выберите другое.',none:'Выберите оборудование',occupied:'Клетка занята',outside:'За пределами склада',interior:'Помещение или мебель мешают',moving:'Рабочий, робот или маршрут занял клетку',workerAccess:'Нет пути для рабочего',robotAccess:'Нет маршрута робота',jobRoute:'Строительство прервёт активный маршрут',connection:'Конвейер не соединён',unknown:'Невозможно проверить',unsupported:'Не поддерживается',highlight:'Зелёный = предложение; жёлтый = просмотр',choose:'Выберите место',site:'Склад',reasonReady:'Свободная клетка с доступом',price:'€{n}',remaining:'Остаток: €{n}',recalculate:'Обновить места'}
};
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tr=(key,vars={})=>String((T[language()]||T.en)[key]||T.en[key]||key).replace(/\{(\w+)\}/g,(_,k)=>String(vars[k]??''));
const money=n=>tr('price',{n:new Intl.NumberFormat(language()==='de'?'de-DE':'en-US').format(n)});
const TOOLS=['pack','pick','sort','conveyor','rack'];
let open=false,kind='pack',candidates=[],selected=null,site=null,notice='',lastKey='',refreshAt=0;
function sync(force=false){const qa=QA(),s=qa?.state?.();if(!s)return;const activeSite=qa.currentSiteId?.()||1;
 if(site!==activeSite){site=activeSite;selected=null;notice='';lastKey='';}
 const root=$('dl203Layout');if(!root)return;
 const signature=JSON.stringify([activeSite,kind,language(),open,s.cash,s.jobs?.length,s.agents?.length,s.grid?.length,s.boxes?.length,selected?.key,notice]);
 if(!force&&signature===lastKey)return;lastKey=signature;
 $('dl203Tag').textContent=tr('tag');$('dl203Headline').textContent=tr('title');$('dl203Intro').textContent=tr('intro');$('dl203Expand').textContent=tr(open?'hide':'show');$('dl203Expand').setAttribute('aria-expanded',String(open));$('dl203Panel').hidden=!open;
 if(!open)return;
 const chooser=$('dl203Tool'),options=chooser.querySelectorAll('option');options.forEach(o=>o.textContent=tr(o.value));chooser.value=kind;
 $('dl203Refresh').textContent=tr('recalculate');$('dl203Safe').textContent=tr('safe');$('dl203Hint').textContent=tr('highlight');$('dl203Cost').textContent=`${tr('cost')}: ${money(qa.layoutPrice?.(kind)||0)} · ${tr('cash')}: ${money(s.cash)}`;
 candidates=qa.layoutSuggest?.(kind,5)||[];
 if(selected){const valid=qa.layoutAssess?.(selected.type,selected.x,selected.y);if(!valid?.ok)selected=null;}
 const cards=$('dl203Choices');
 cards.innerHTML=candidates.length?candidates.map((c,i)=>`<article class="dl203-choice ${selected?.x===c.x&&selected?.y===c.y&&selected?.type===kind?'selected':''}" data-dl203-candidate="${i}"><strong>${i+1}. ${safe(tr(kind))} — ${c.x+1}, ${c.y+1}</strong><p>${safe(tr('reasonReady'))}${c.reason==='partial'?' · '+safe(tr('partial')):''}</p><small>${safe(tr('cost'))}: ${safe(money(c.price))} · ${safe(tr('remaining',{n:Math.max(0,s.cash-c.price).toLocaleString()}))}</small><div class="dl203-buttons"><button type="button" data-dl203-view="${i}">${safe(tr('view'))}</button><button type="button" class="dl203-primary" data-dl203-build="${i}">${safe(tr('guide'))}</button></div></article>`).join(''):`<p class="dl203-empty">${safe(tr('noOptions'))}</p>`;
 $('dl203Message').textContent=tr(notice||'choose');
 cards.querySelectorAll('[data-dl203-view]').forEach(b=>b.addEventListener('click',()=>choose(Number(b.dataset.dl203View),false)));
 cards.querySelectorAll('[data-dl203-build]').forEach(b=>b.addEventListener('click',()=>choose(Number(b.dataset.dl203Build),true)));
}
function choose(index,build){const qa=QA(),c=candidates[index];if(!c)return false;
 const validated=qa.layoutAssess?.(c.type,c.x,c.y);if(!validated?.ok){notice='recheck';lastKey='';sync(true);return false;}
 selected={x:c.x,y:c.y,type:c.type,key:`${c.x},${c.y}`,site};window.DocklineGraphics?.manualCamera?.();qa.focusAt?.(c.x+.5,c.y+.5,1.4);
 if(build){
  const builder=$('constructionPane'),button=document.querySelector(`button[data-tool="${c.type}"]`);
  if(builder&&document.body.classList.contains('builder-hidden'))$('builderToggle')?.click();
  if(button)button.click();else if($('toolSearch')){const search=$('toolSearch');search.value=c.type;search.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector(`button[data-tool="${c.type}"]`)?.click();}
  notice='guideHint';
  $('scene')?.scrollIntoView({block:'center',behavior:'smooth'});
 }else{notice='safe';$('scene')?.scrollIntoView({block:'center',behavior:'smooth'});}
 lastKey='';sync(true);return true;
}
function drawPreview({ctx,camera,proj,siteId}){
 if(!open||siteId!==site||!candidates.length||!QA()?.state?.())return;
 const markers=candidates.slice(0,5);
 ctx.save();for(let i=0;i<markers.length;i++){
  const c=markers[i],valid=QA()?.layoutAssess?.(c.type,c.x,c.y);if(!valid?.ok)continue;
  const chosen=selected?.x===c.x&&selected?.y===c.y&&selected?.type===c.type;
  const pts=[[c.x,c.y],[c.x+1,c.y],[c.x+1,c.y+1],[c.x,c.y+1]].map(([x,y])=>proj(x,y,.6));
  ctx.beginPath();pts.forEach((p,k)=>k?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.fillStyle=chosen?'rgba(255,221,113,.33)':'rgba(110,242,170,.14)';ctx.fill();ctx.strokeStyle=chosen?'#ffe18a':'#a3ffc5';ctx.lineWidth=Math.max(1.5,2.1*camera.scale);ctx.stroke();
  const center=proj(c.x+.5,c.y+.5,14),radius=Math.max(7,8*camera.scale);ctx.beginPath();ctx.arc(center[0],center[1],radius,0,Math.PI*2);ctx.fillStyle=chosen?'#ffdb74':'#b2f7bb';ctx.fill();ctx.fillStyle='#102e31';ctx.font=`800 ${Math.max(9,9*camera.scale)}px system-ui`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(i+1),center[0],center[1]);
 }
 ctx.restore();
}
function openAdvisor(type){if(TOOLS.includes(type))kind=type;open=true;lastKey='';sync(true);$('dl203Layout')?.scrollIntoView({block:'center',behavior:'smooth'});return true;}
function init(){if(!$('dl203Layout'))return;
 $('dl203Expand').addEventListener('click',()=>{open=!open;if(!open)selected=null;lastKey='';sync(true);});
 $('dl203Tool').addEventListener('change',e=>{kind=e.target.value;selected=null;notice='';lastKey='';sync(true);});
 $('dl203Refresh').addEventListener('click',()=>{notice='';lastKey='';sync(true);});
 $('dl203Dismiss').addEventListener('click',()=>{selected=null;notice='';lastKey='';sync(true);});
 $('languageSelect')?.addEventListener('change',()=>{lastKey='';sync(true);});
 document.addEventListener('click',e=>{if(e.target.closest('[data-locale]'))setTimeout(()=>{lastKey='';sync(true);},100);});
 sync(true);setInterval(()=>sync(),1800);
}
window.DocklineLayout203={open:openAdvisor,collect:(type=kind)=>QA()?.layoutSuggest?.(type,5)||[],preview:(i)=>choose(i,false),guide:(i)=>choose(i,true),drawPreview,state:()=>({open,kind,selected,site,remaining:candidates.length}),refresh:()=>{lastKey='';sync(true);}};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

