
/* Dockline v3.4.8 Game-First interface; isolated DOM controls, no simulation writes. */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const STR={
 en:{warehouse:'WAREHOUSE',start:'▶ Start',pause:'Ⅱ Pause',receive:'🚚 Receive',orders:'📦 Orders',build:'🏗 Build',operations:'☷ Manage',world:'🌍 World',insights:'☰ More',guide:'? Guide',focus:'⛶ Focus',exit:'↙ Exit focus',close:'✕ Close',right:'Operations & staff',left:'Construction',more:'Insights & guidance',company:'Company home',controls:'Game controls & saves',mode:'Game modes & next step',advisor:'Live operations advisor',layout:'Building assistant',floor:'Upper floor expansion',blueprints:'Layout blueprints',router:'Conveyor routing',throughput:'Flow diagnostics',teams:'Upper floor teams',cargo:'Multi-floor cargo',note:'Game first: open details only when needed.',replay:'▶ Replay intro',fit:'Fit',zoomIn:'Zoom in',zoomOut:'Zoom out'},
 de:{warehouse:'LAGER',start:'▶ Start',pause:'Ⅱ Pause',receive:'🚚 Wareneingang',orders:'📦 Aufträge',build:'🏗 Bauen',operations:'☷ Verwalten',world:'🌍 Welt',insights:'☰ Mehr',guide:'? Hilfe',focus:'⛶ Fokus',exit:'↙ Fokus aus',close:'✕ Schließen',right:'Betrieb & Personal',left:'Bauen',more:'Details & Hilfe',company:'Firmenzentrale',controls:'Spielsteuerung & Speicherstände',mode:'Spielmodi & nächster Schritt',advisor:'Betriebsberater',layout:'Bauassistent',floor:'Obergeschoss',blueprints:'Baupläne',router:'Förderband-Routen',throughput:'Durchsatzanalyse',teams:'Teams oben',cargo:'Etagen-Transport',note:'Zuerst spielen. Details bei Bedarf öffnen.',replay:'▶ Intro ansehen',fit:'Anpassen',zoomIn:'Vergrößern',zoomOut:'Verkleinern'},
 pl:{warehouse:'MAGAZYN',start:'▶ Start',pause:'Ⅱ Pauza',receive:'🚚 Dostawy',orders:'📦 Zamówienia',build:'🏗 Buduj',operations:'☷ Zarządzaj',world:'🌍 Świat',insights:'☰ Więcej',guide:'? Pomoc',focus:'⛶ Skupienie',exit:'↙ Wyjdź',close:'✕ Zamknij',right:'Operacje i zespół',left:'Budowa',more:'Raporty i pomoc',company:'Centrum firmy',controls:'Sterowanie i zapisy',mode:'Tryb gry i kolejny krok',advisor:'Doradca operacji',layout:'Asystent budowy',floor:'Piętro',blueprints:'Plany układu',router:'Trasy przenośnika',throughput:'Analiza przepływu',teams:'Zespoły na piętrze',cargo:'Ładunki między piętrami',note:'Najpierw gra; szczegóły otwieraj w razie potrzeby.',replay:'▶ Obejrzyj intro',fit:'Dopasuj',zoomIn:'Powiększ',zoomOut:'Pomniejsz'},
 az:{warehouse:'ANBAR',start:'▶ Başlat',pause:'Ⅱ Fasilə',receive:'🚚 Qəbul',orders:'📦 Sifarişlər',build:'🏗 Tikinti',operations:'☷ İdarəetmə',world:'🌍 Dünya',insights:'☰ Daha çox',guide:'? Bələdçi',focus:'⛶ Fokus',exit:'↙ Geri',close:'✕ Bağla',right:'Əməliyyatlar və heyət',left:'Tikinti',more:'Hesabatlar və kömək',company:'Şirkət mərkəzi',controls:'Oyun idarəetməsi və yaddaş',mode:'Oyun rejimi və növbəti addım',advisor:'Əməliyyat məsləhətçisi',layout:'Tikinti köməkçisi',floor:'Yuxarı mərtəbə',blueprints:'Tikinti planları',router:'Konveyer marşrutu',throughput:'Axın analizi',teams:'Mərtəbə heyəti',cargo:'Mərtəbələrarası yük',note:'Əvvəl oyuna başla; təfərrüatları lazım olanda aç.',replay:'▶ Girişi göstər',fit:'Sığdır',zoomIn:'Yaxınlaşdır',zoomOut:'Uzaqlaşdır'},
 ru:{warehouse:'СКЛАД',start:'▶ Старт',pause:'Ⅱ Пауза',receive:'🚚 Приём',orders:'📦 Заказы',build:'🏗 Стройка',operations:'☷ Управлять',world:'🌍 Мир',insights:'☰ Ещё',guide:'? Помощь',focus:'⛶ Фокус',exit:'↙ Выход',close:'✕ Закрыть',right:'Операции и персонал',left:'Строительство',more:'Отчёты и справка',company:'Центр компании',controls:'Управление и сохранения',mode:'Режим игры и следующий шаг',advisor:'Советник по работе',layout:'Помощник строителя',floor:'Верхний этаж',blueprints:'Планы размещения',router:'Маршруты конвейера',throughput:'Анализ потока',teams:'Работники этажа',cargo:'Перевозки между этажами',note:'Сначала играйте; подробности — по запросу.',replay:'▶ Показать вступление',fit:'Вместить',zoomIn:'Увеличить',zoomOut:'Уменьшить'}
};
const names=[['dl3Focus','mode'],['dl202Advisor','advisor'],['dl203Layout','layout'],['dl207Wizard','floor'],['dl204Blueprints','blueprints'],['dl221Router','router'],['dl220Throughput','throughput'],['dl210Workforce','teams'],['dl209Cargo','cargo']];
let open='',lastFocus=null,langOld='',focus=false,resizeQueued=false;
const locale=()=>{let l=window.DocklineI18n?.getLanguage?.()||document.documentElement.lang||'en';return STR[l]?l:'en';};
const tx=()=>STR[locale()];
function recalc(){if(resizeQueued)return;resizeQueued=true;requestAnimationFrame(()=>{resizeQueued=false;window.dispatchEvent(new Event('resize'));});}
function syncRun(){const s=window.DocklineQA?.state?.();const running=typeof s?.running==='boolean'?s.running:null;const native=$('run');const b=$('dl348Run');if(!b)return;const currentlyRunning=running===null?/pause|stop|anhalten|pauza|пауза|fasilə/i.test(native?.textContent||''):running;b.textContent=currentlyRunning?tx().pause:tx().start;b.setAttribute('aria-label',currentlyRunning?tx().pause:tx().start);}
function labels(){const t=tx();for(const [id,k] of [['dl348Warehouse','warehouse'],['dl348Receive','receive'],['dl348Orders','orders'],['dl348Build','build'],['dl348Ops','operations'],['dl348World','world'],['dl348InsightsButton','insights'],['dl348Guide','guide'],['dl348Focus','focus'],['dl348CloseDrawer','close'],['dl348CloseInsights','close'],['dl348MoreTitle','more'],['dl348Replay','replay']])if($(id))$(id).textContent=t[k];
 if($('dl348DrawerTitle'))$('dl348DrawerTitle').textContent=open==='build'?t.left:t.right;
 if($('dl348Focus'))$('dl348Focus').textContent=focus?t.exit:t.focus;
 document.querySelectorAll('[data-dl348-label]').forEach(e=>{e.textContent=t[e.dataset.dl348Label]||e.dataset.dl348Label;});
 $('dl348Insights')?.setAttribute('aria-label',t.more);
 for(const [id,key] of [['dl348CamIn','zoomIn'],['dl348CamOut','zoomOut'],['dl348CamFit','fit']]){const b=$(id);if(b){b.title=t[key];b.setAttribute('aria-label',t[key]);if(id==='dl348CamFit')b.textContent=t.fit;}}syncRun();langOld=locale();}
function closeAll({restore=true}={}){const had=!!open;document.body.classList.remove('dl348-ops-open','dl348-build-open');$('dl348Insights').hidden=true;$('dl348Scrim').hidden=true;for(const id of ['dl348Ops','dl348Build','dl348InsightsButton','dl348Guide'])$(id)?.setAttribute('aria-expanded','false');$('dl348DrawerHead').hidden=true;open='';if(restore&&had&&lastFocus?.isConnected)lastFocus.focus({preventScroll:true});recalc();}
function show(which,clicked){if(open===which){closeAll();return;}closeAll({restore:false});lastFocus=clicked||document.activeElement;open=which;
 $('dl348Scrim').hidden=false;
 if(which==='insights'||which==='guide'){$('dl348Insights').hidden=false;$(which==='guide'?'dl348Guide':'dl348InsightsButton')?.setAttribute('aria-expanded','true');
  if(which==='guide')$('dl348InsightMode').open=true;
  $('dl348CloseInsights')?.focus({preventScroll:true});}
 else{document.body.classList.add(which==='ops'?'dl348-ops-open':'dl348-build-open');$('dl348DrawerHead').hidden=false;$('dl348DrawerTitle').textContent=which==='build'?tx().left:tx().right;$(which==='build'?'dl348Build':'dl348Ops')?.setAttribute('aria-expanded','true');$('dl348CloseDrawer')?.focus({preventScroll:true});}
 recalc();}
function goTab(name){closeAll({restore:false});const target=document.querySelector(`.tabs button[data-tab="${name}"]`);if(target){target.click();show('ops',$('dl348Ops'));}else window.DocklineCommandCenter?.openAction?.(name==='dispatch'?'dispatch':'receive');}
function builder(){const toggle=$('builderToggle');if(!toggle)return;const expanded=toggle.getAttribute('aria-expanded')==='true';if(!expanded)toggle.click();$('constructionPane')?.classList.add('dl-manual-open');show('build',$('dl348Build'));}
function closeBuilder(){closeAll();if($('builderToggle')?.getAttribute('aria-expanded')==='true')$('closeBuilder')?.click();$('constructionPane')?.classList.remove('dl-manual-open');}
function toggleFocus(){focus=!focus;document.body.classList.toggle('dl348-focus-only',focus);labels();recalc();}
function el(tag,attributes={}){const e=document.createElement(tag);for(const [k,v] of Object.entries(attributes)){if(k==='text')e.textContent=v;else e.setAttribute(k,v);}return e;}
function init(){if($('dl348Toolbar'))return;const host=document.querySelector('.mapcol'),scene=$('scene');if(!host||!scene)return;
 const bar=el('nav',{id:'dl348Toolbar','aria-label':'Warehouse game controls'});
 const title=el('span',{id:'dl348Warehouse',class:'dl348-title'});bar.append(title);
 for(const [id,kind] of [['dl348Run','run'],['dl348Receive','receive'],['dl348Orders','orders'],['dl348Build','build'],['dl348Ops','ops'],['dl348World','world'],['dl348InsightsButton','insights'],['dl348Guide','guide'],['dl348Focus','focus']]){
  const b=el('button',{id,type:'button'});b.dataset.action348=kind;if(['ops','build','insights','guide'].includes(kind)){b.setAttribute('aria-expanded','false');b.setAttribute('aria-controls',kind==='ops'?'dl348Operations':kind==='build'?'constructionPane':'dl348Insights');}bar.append(b);
 }
 host.insertBefore(bar,host.firstChild);
 const camera=el('div',{id:'dl348Camera','aria-label':'Camera zoom'});
 for(const [id,label] of [['dl348CamIn','+'],['dl348CamOut','−'],['dl348CamFit','Fit']])camera.append(el('button',{id,type:'button',text:label}));
 scene.append(camera);
 const ops=document.querySelector('.layout>.right');if(ops)ops.id='dl348Operations';
 const scrim=el('div',{id:'dl348Scrim'});scrim.hidden=true;
 const panel=el('aside',{id:'dl348Insights',role:'dialog','aria-modal':'true'});panel.hidden=true;
 const header=el('div',{id:'dl348InsightsHead'});header.append(el('strong',{id:'dl348MoreTitle'}));header.append(el('button',{id:'dl348CloseInsights',type:'button'}));panel.append(header);
 const content=el('div',{id:'dl348InsightsContent'});panel.append(content);
 const nativeBar=document.querySelector('.mapcol>.bar');
 if(nativeBar){const tools=el('details',{class:'dl348-insight',id:'dl348InsightControls'});
   tools.append(el('summary',{'data-dl348-label':'controls'}),nativeBar);tools.append(el('button',{id:'dl348Replay',type:'button'}));content.append(tools);}

 for(const [id,key] of names){const native=$(id);if(!native)continue;const wrapper=el('details',{class:'dl348-insight',id:key==='mode'?'dl348InsightMode':'dl348Insight'+key});
   const summary=el('summary',{'data-dl348-label':key});wrapper.append(summary,native);content.append(wrapper);}
 const drawer=el('div',{id:'dl348DrawerHead'});drawer.hidden=true;drawer.append(el('strong',{id:'dl348DrawerTitle'}),el('button',{id:'dl348CloseDrawer',type:'button'}));
 document.body.append(scrim,panel,drawer);
 // All original panels/buttons stay live; their native listeners handle actual game actions.
 const click=(id,fn)=>$(id)?.addEventListener('click',fn);
 click('dl348Run',()=>($('dl205QuickRun')||$('run'))?.click());
 click('dl348Receive',()=>goTab('receive'));
 click('dl348Orders',()=>goTab('dispatch'));
 click('dl348Ops',()=>show('ops',$('dl348Ops')));
 click('dl348World',()=>{closeAll({restore:false});$('worldOpen')?.click();});
 click('dl348CamIn',()=>$('plus')?.click());click('dl348CamOut',()=>$('minus')?.click());click('dl348CamFit',()=>$('fit')?.click());
 click('dl348Replay',()=>{closeAll({restore:false});window.DocklineCinematicIntro?.replay?.();});
 click('dl348Build',()=>open==='build'?closeBuilder():builder());
 click('dl348InsightsButton',()=>show('insights',$('dl348InsightsButton')));
 click('dl348Guide',()=>show('guide',$('dl348Guide')));
 click('dl348Focus',toggleFocus);
 click('dl348CloseDrawer',()=>open==='build'?closeBuilder():closeAll());
 click('dl348CloseInsights',()=>closeAll());
 click('dl348Scrim',()=>open==='build'?closeBuilder():closeAll());
 click('closeBuilder',()=>{if(open==='build')closeAll({restore:false});});
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&open){event.stopPropagation();if(open==='build')closeBuilder();else closeAll();}});
 document.addEventListener('click',event=>{if(event.target.closest?.('.tabs [data-tab]')&&open==='ops'){ /* keep drawer open during tab navigation */ }});
 document.body.classList.add('dl348-game-first');
 // Native cross-section remains one click away, but starts collapsed to reveal the living floor.
 if($('dl206Toggle')?.getAttribute('aria-expanded')==='true')$('dl206Toggle').click();
 // First launch goes straight to playable operations. Cinematic is available in More.
 if($('docklineIntro')&&!$('docklineIntro').classList.contains('closing'))$('skipIntro')?.click();
 document.title='Dockline v3.5.7 — Exterior Truck Selection & Mobile Tap Precision';
 labels();window.addEventListener('dockline:languagechanged',labels);
 setInterval(()=>{if(!document.hidden){if(locale()!==langOld)labels();syncRun();}},1800);
 recalc();}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
 window.DocklineV348={version:'3.4.8',gameFirst:true,openOperations:()=>show('ops',$('dl348Ops')),openInsights:()=>show('insights',$('dl348InsightsButton')),close:closeAll};
})();

