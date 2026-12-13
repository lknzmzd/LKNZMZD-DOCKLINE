
/* Dockline v3.0.0 consolidation presentation. No cargo, money, or task mutations.
   Junior/Classic/Tycoon share the original simulation and v:5 save model. */
(()=>{'use strict';
const KEY='dockline-presentation-v300', ids=['junior','classic','tycoon'];
const TX={
 en:{play:'Play your way',junior:'Junior',classic:'Classic',tycoon:'Tycoon',next:'Your next step',open:'Do this',home:'Company home',help:'Help',hint:'Same company and simulation in every style',save:'Save recovery available',storage:'Autosave unavailable. Export your company save manually.',details:'Choose how many controls you see. Your company, money, cargo and jobs stay the same.',
  explanations:{junior:'Big controls and short guidance',classic:'Hands-on jobs and clear management',tycoon:'Detailed company operations'},
  noData:'Open Company home to choose your next task',resume:'Continue game',early:'Your game is paused. Start operations to move trucks, workers and freight.',fallback:'An older valid game was recovered; export a backup before continuing.'},
 de:{play:'Deine Spielweise',junior:'Junior',classic:'Klassisch',tycoon:'Tycoon',next:'Dein nächster Schritt',open:'Jetzt erledigen',home:'Firmenzentrale',help:'Hilfe',hint:'Eine Firma, eine Simulation in jedem Stil',save:'Spielstand wiederhergestellt',storage:'Automatisches Speichern nicht verfügbar. Bitte exportieren.',details:'Du änderst nur die Bedienung, nicht Geld, Ladung oder Aufträge.',explanations:{junior:'Große Tasten, kurze Hinweise',classic:'Selbst spielen und verwalten',tycoon:'Detaillierte Unternehmensführung'},noData:'In der Firmenzentrale beginnt der nächste Schritt',resume:'Spiel fortsetzen',early:'Das Spiel ist angehalten. Starte den Betrieb.',fallback:'Ein älterer gültiger Spielstand wurde geladen. Bitte zuerst exportieren.'},
 pl:{play:'Twój styl gry',junior:'Junior',classic:'Klasyczny',tycoon:'Tycoon',next:'Następny krok',open:'Zrób to',home:'Centrum firmy',help:'Pomoc',hint:'Jedna firma i ta sama symulacja',save:'Odzyskano zapis',storage:'Automatyczny zapis niedostępny. Wyeksportuj grę.',details:'Zmieniasz tylko interfejs, nie pieniądze, ładunki ani zadania.',explanations:{junior:'Duże przyciski, krótkie wskazówki',classic:'Prace ręczne i zarządzanie',tycoon:'Szczegółowe zarządzanie'},noData:'Otwórz centrum firmy, aby wybrać zadanie',resume:'Kontynuuj grę',early:'Gra jest zatrzymana. Uruchom firmę.',fallback:'Wczytano starszy poprawny zapis. Najpierw go wyeksportuj.'},
 az:{play:'Oyun üslubun',junior:'Junior',classic:'Klassik',tycoon:'Tycoon',next:'Növbəti addımın',open:'Bunu et',home:'Şirkət mərkəzi',help:'Kömək',hint:'Hər üslubda eyni şirkət və simulyasiya',save:'Yaddaş bərpa olundu',storage:'Avtomatik yaddaş mövcud deyil. Oyunu ixrac et.',details:'Yalnız idarəetmə görünüşü dəyişir; pul, yük və tapşırıqlar dəyişmir.',explanations:{junior:'Böyük düymələr və qısa izah',classic:'Əl ilə işlər və idarəetmə',tycoon:'Ətraflı şirkət idarəetməsi'},noData:'Növbəti addım üçün şirkət mərkəzini aç',resume:'Oyuna davam et',early:'Oyun dayanıb. İşləri başlat.',fallback:'Əvvəlki etibarlı yaddaş yükləndi. Davam etməzdən əvvəl ixrac et.'},
 ru:{play:'Стиль игры',junior:'Джуниор',classic:'Классика',tycoon:'Магнат',next:'Следующий шаг',open:'Перейти',home:'Центр компании',help:'Помощь',hint:'Одна компания и единая симуляция',save:'Сохранение восстановлено',storage:'Автосохранение недоступно. Экспортируйте игру.',details:'Меняется только интерфейс, а не деньги, грузы или задания.',explanations:{junior:'Крупные кнопки и простые подсказки',classic:'Ручные задачи и управление',tycoon:'Подробное управление компанией'},noData:'Открой центр компании для следующего шага',resume:'Продолжить игру',early:'Игра остановлена. Запусти работу.',fallback:'Загружено более раннее сохранение. Сначала экспортируй его.'}
};
const $=id=>document.getElementById(id);
const lang=()=>{const l=window.DocklineI18n?.getLanguage?.()||document.documentElement.lang||'en';return TX[l]?l:'en';};
const t=()=>TX[lang()];
let mode='classic',lastText='',lastLang='',lastMode='',lastStat='',lastTip='',refreshAt=0;
try{const old=localStorage.getItem(KEY);if(ids.includes(old))mode=old;}catch{}
function displayMode(name){if(!ids.includes(name))return false;mode=name;document.body.classList.remove('dl3-junior','dl3-classic','dl3-tycoon');document.body.classList.add('dl3-'+name);
  const cc=window.DocklineCommandCenter;if(cc)cc.setMode(name!=='tycoon');
  document.querySelectorAll('[data-dl3-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.dl3Mode===name)));
  try{localStorage.setItem(KEY,name)}catch{}
  lastText='';render(true);window.DocklineV304?.refresh?.(true);return true;}
function safeFocus(){const cc=window.DocklineCommandCenter;const stats=cc?.stats?.();const first=stats?cc?.focusList?.(stats)?.[0]:null;
 const act=first?.action||(!stats?.running?'start':'receive');
 return {headline:first?.headline||(!stats?.running?t().early:t().noData),detail:first?.detail||t().hint,action:act};}
function openAction(action){const cc=window.DocklineCommandCenter;if(action&&cc?.openAction)cc.openAction(action);else cc?.open?.();}
function render(force=false){const root=$('dl3Focus');if(!root)return;const words=t(),l=lang(),tip=safeFocus();
 const status=window.DocklineSaveHealth300;
 const signature=[l,mode,tip.headline,tip.detail,tip.action,status?.source||''].join('|');
 if(!force&&signature===lastText)return;lastText=signature;
 const escape=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 $('dl3ModeLabel').textContent=words.play;
 $('dl3ModeHint').textContent=words.details;
 $('dl3NextTitle').textContent=words.next;
 const advice304=window.DocklineV304?.guidance?.(tip,mode);
 $('dl3NextHeading').textContent=advice304?.headline||tip.headline;
 $('dl3NextDetail').textContent=advice304?.detail||(mode==='junior'?words.explanations.junior:(tip.detail||words.hint));
 $('dl3Action').textContent=words.open+' →';
 $('dl3Home').textContent='🏠 '+words.home;
 $('dl3Help').textContent='? '+words.help;
 for(const name of ids){const e=$('dl3'+name);if(e)e.textContent=words[name];}
 const recovery=$('dl3Recovery');if(recovery){const hasRecovery=status?.source==='backup'||status?.source==='legacy'||status?.source==='error'||status?.source==='unavailable';recovery.hidden=!hasRecovery;
  if(hasRecovery)recovery.textContent=(status?.source==='error'||status?.source==='unavailable')?words.storage:words.fallback;}
 }
function build(){if($('dl3Focus'))return;
 const root=document.createElement('section');root.id='dl3Focus';root.className='dl3-focus';root.setAttribute('aria-label','Dockline game overview');root.innerHTML=`<div class="dl3-top"><div class="dl3-mode-head"><strong id="dl3ModeLabel"></strong><small id="dl3ModeHint"></small></div><div class="dl3-mode-group" role="group" aria-label="Game interface difficulty"><button id="dl3junior" type="button" data-dl3-mode="junior" aria-pressed="false"></button><button id="dl3classic" type="button" data-dl3-mode="classic" aria-pressed="false"></button><button id="dl3tycoon" type="button" data-dl3-mode="tycoon" aria-pressed="false"></button></div></div><div class="dl3-next"><div class="dl3-next-text"><small id="dl3NextTitle"></small><strong id="dl3NextHeading" aria-live="polite"></strong><span id="dl3NextDetail"></span></div><div class="dl3-actions"><button id="dl3Action" class="dl3-primary" type="button"></button><button id="dl3Home" type="button"></button><button id="dl3Help" type="button"></button><button id="dl310OpenWorkforce" type="button">👷 Living warehouse</button></div></div><p id="dl3Recovery" class="dl3-recovery" role="status" hidden></p>`;
 const target=document.querySelector('header.header');if(target)target.insertAdjacentElement('afterend',root);else document.body.prepend(root);
 root.querySelectorAll('[data-dl3-mode]').forEach(b=>b.addEventListener('click',()=>displayMode(b.dataset.dl3Mode)));
 $('dl3Action').addEventListener('click',()=>openAction(safeFocus().action));
 $('dl3Home').addEventListener('click',()=>window.DocklineCommandCenter?.open?.());
 $('dl3Help').addEventListener('click',()=>document.getElementById('openGuide')?.click());
 // The existing 4-step beginner board is still available from Company home but no longer occupies the normal screen.
 }
function init(){build();displayMode(mode);const observer=new MutationObserver(()=>{if(lang()!==lastLang){lastLang=lang();render(true);}});const language=$('languageSelect');if(language)observer.observe(language,{attributes:true,attributeFilter:['value']});
 window.addEventListener('dockline:languagechanged',()=>render(true));
 setInterval(()=>{if(!document.hidden)render();},2400);
}
window.DocklineV300={version:'3.0.5',mode:()=>mode,setMode:displayMode,render,focus:safeFocus,openAction};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

