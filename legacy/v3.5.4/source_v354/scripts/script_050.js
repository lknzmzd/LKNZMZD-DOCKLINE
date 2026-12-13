
/* Dockline v2.0.6: floor view and approachable controls. Read-only UI aside from explicit existing commands. */
(()=>{'use strict';
const $=id=>document.getElementById(id),QA=()=>window.DocklineQA,A=()=>window.DocklineArchitecture,C=()=>window.DocklineCommandCenter;
const WORDS={
 en:{title:'VIEW FLOOR',first:'1st floor',second:'2nd floor',third:'3rd floor',hint:'Build higher floors in Advanced → Architecture',ground:'Ground-floor operations',upper:'Upper-floor operations',focus:'Look at',all:'Entire floor',receiving:'Receiving',storage:'Storage',picking:'Picking',packing:'Packing',shipping:'Shipping',easy:'YOUR WAREHOUSE',start:'▶ Start',pause:'Ⅱ Pause',receive:'🚚 Receive',orders:'📦 Orders',plan:'🏗 Build & ROI',more:'⚙ More options',less:'✓ Simple view',how:'Start → Receive → Store → Ship'},
 de:{title:'ETAGE ANSEHEN',first:'1. Etage',second:'2. Etage',third:'3. Etage',hint:'Weitere Etagen: Erweitert → Architektur',ground:'Erdgeschoss',upper:'Obergeschoss',focus:'Ansehen',all:'Ganze Etage',receiving:'Annahme',storage:'Lager',picking:'Kommissionieren',packing:'Packen',shipping:'Versand',easy:'DEIN LAGER',start:'▶ Start',pause:'Ⅱ Pause',receive:'🚚 Lkw',orders:'📦 Aufträge',plan:'🏗 Bauen & ROI',more:'⚙ Mehr Optionen',less:'✓ Einfache Ansicht',how:'Start → Annahme → Lagern → Versand'},
 pl:{title:'WYBÓR PIĘTRA',first:'1. piętro',second:'2. piętro',third:'3. piętro',hint:'Nowe piętra: Zaawansowane → Architektura',ground:'Parter',upper:'Górne piętro',focus:'Pokaż',all:'Całe piętro',receiving:'Przyjęcie',storage:'Magazyn',picking:'Kompletacja',packing:'Pakowanie',shipping:'Wysyłka',easy:'TWÓJ MAGAZYN',start:'▶ Start',pause:'Ⅱ Pauza',receive:'🚚 Przyjmij',orders:'📦 Zamówienia',plan:'🏗 Budowa i ROI',more:'⚙ Więcej opcji',less:'✓ Prosty widok',how:'Start → Przyjęcie → Skład → Wysyłka'},
 az:{title:'MƏRTƏBƏ SEÇİMİ',first:'1-ci mərtəbə',second:'2-ci mərtəbə',third:'3-cü mərtəbə',hint:'Yeni mərtəbələr: Ətraflı → Memarlıq',ground:'Birinci mərtəbə',upper:'Yuxarı mərtəbə',focus:'Göstər',all:'Bütün mərtəbə',receiving:'Qəbul',storage:'Saxlama',picking:'Toplama',packing:'Qablaşdırma',shipping:'Göndəriş',easy:'ANBARINIZ',start:'▶ Başlat',pause:'Ⅱ Dayandır',receive:'🚚 Qəbul',orders:'📦 Sifariş',plan:'🏗 Tikinti və ROI',more:'⚙ Daha çox',less:'✓ Sadə görünüş',how:'Başla → Qəbul → Saxla → Göndər'},
 ru:{title:'ЭТАЖИ',first:'1-й этаж',second:'2-й этаж',third:'3-й этаж',hint:'Новые этажи: Подробнее → Архитектура',ground:'Первый этаж',upper:'Верхний этаж',focus:'Показать',all:'Весь этаж',receiving:'Приёмка',storage:'Хранение',picking:'Отбор',packing:'Упаковка',shipping:'Отгрузка',easy:'ВАШ СКЛАД',start:'▶ Старт',pause:'Ⅱ Пауза',receive:'🚚 Приёмка',orders:'📦 Заказы',plan:'🏗 Стройка и ROI',more:'⚙ Подробнее',less:'✓ Простой вид',how:'Старт → Приёмка → Хранение → Отгрузка'}
};
let last='',lastMode='',lastFloor=0,lastAllowed=0,lastLang='';
function tr(){return WORDS[window.DocklineI18n?.getLanguage?.()]||WORDS.en;}
function selectFloor(z){const a=A();if(!a||z>a.allowedFloors()||z<1)return false;const ok=a.selectFloor(z);if(ok){$('dl205FocusArea').value='all';sync(true);}return ok;}
function stationPoint(key){const s=QA()?.state?.();if(!s)return null;const area=key==='storage'?['rack']:key==='receiving'?['inbound']:key==='picking'?['pick']:key==='packing'?['pack']:['outbound'];for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++)if(area.includes(s.grid?.[y]?.[x]))return [x+.5,y+.5];return null;}
function focusArea(key){if(A()?.activeFloor?.()!==1)selectFloor(1);const q=QA();if(!q)return;if(key==='all'){q.fitMap?.();return;}const xy=stationPoint(key);if(xy)q.focusAt?.(...xy,1.45);}
function openStep(step){if(C()?.isOpen?.())C().close?.();if(A()?.activeFloor?.()!==1)selectFloor(1);if(C()?.isSimple?.()){C().setMode?.(true);}const button=document.querySelector(`.tabs [data-tab="${step}"]`);button?.click();if(window.innerWidth<=830){document.querySelector('[data-mobile="operations"]')?.click();}document.querySelector('.right')?.scrollIntoView?.({behavior:'smooth',block:'nearest'});}
function plan(){C()?.setMode?.(false);window.DocklineBlueprint204?.open?.('packing');$('dl204Blueprints')?.scrollIntoView?.({behavior:'smooth',block:'start'});sync(true);}
function toggleMode(){C()?.setMode?.(!C()?.isSimple?.());sync(true);}
function bind(){const b=$('dl205FloorButtons');if(!b)return;
 b.addEventListener('click',e=>{const btn=e.target.closest('[data-dl205-floor]');if(btn&&!btn.disabled)selectFloor(Number(btn.dataset.dl205Floor));});
 $('dl205FocusArea')?.addEventListener('change',e=>focusArea(e.target.value));
 $('dl205QuickRun')?.addEventListener('click',()=>document.getElementById('run')?.click());
 $('dl205QuickReceive')?.addEventListener('click',()=>openStep('receive'));
 $('dl205QuickOrders')?.addEventListener('click',()=>openStep('dispatch'));
 $('dl205QuickPlan')?.addEventListener('click',plan);
 $('dl205QuickMore')?.addEventListener('click',toggleMode);
 const bindQuick=()=>{sync(true);};
 document.addEventListener('click',e=>{if(e.target.closest?.('#dlModeQuick,#dlModeToggle,[data-arch-floor],#archBuildFloor,#reset,#dl204Open,#dlCommandClose'))setTimeout(bindQuick,80);});
 document.addEventListener('change',e=>{if(e.target.id==='languageSelect')setTimeout(bindQuick,100);});
 setInterval(()=>sync(false),1250);sync(true);
}
function sync(force){if(!$('dl205FloorButtons')||!QA()?.state?.()||!A())return;const a=A(),floors=Math.max(1,Math.min(3,a.allowedFloors())),z=a.activeFloor(),lang=window.DocklineI18n?.getLanguage?.()||'en',simple=C()?.isSimple?.()!==false,w=tr();
 const changed=force||lastAllowed!==floors||lastFloor!==z||lastLang!==lang;
 if(changed){$('dl205FloorTitle').textContent=w.title;$('dl205FloorHint').textContent=z===1?w.ground:w.upper;$('dl205FocusLabel').textContent=w.focus;
  const labels=[w.first,w.second,w.third];$('dl205FloorButtons').replaceChildren(...[1,2,3].map(n=>{const btn=document.createElement('button');btn.type='button';btn.dataset.dl205Floor=n;btn.textContent=labels[n-1];btn.disabled=n>floors;btn.classList.toggle('active',n===z);btn.title=n>floors?w.hint:labels[n-1];btn.setAttribute('aria-current',n===z?'true':'false');return btn;}));
  const focus=$('dl205FocusArea'),v=focus.value;focus.replaceChildren(...['all','receiving','storage','picking','packing','shipping'].map(k=>new Option(w[k],k)));focus.value=v||'all';focus.disabled=z!==1;
  $('dl205EasyTitle').textContent=w.easy;$('dl205EasyHelp').textContent=w.how;$('dl205QuickReceive').textContent=w.receive;$('dl205QuickOrders').textContent=w.orders;$('dl205QuickPlan').textContent=w.plan;
  lastAllowed=floors;lastFloor=z;lastLang=lang;
 }
 const run=$('dl205QuickRun'),isRunning=!!QA().state().running;if(run)run.textContent=isRunning?w.pause:w.start;
 const more=$('dl205QuickMore');if(more)more.textContent=simple?w.more:w.less;
}
window.DocklineFloors205={selectFloor,focusArea,sync,openPlan:plan};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
})();

