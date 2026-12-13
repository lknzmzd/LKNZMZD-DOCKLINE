
/* Dockline v3.4.9 — interactive warehouse, presentation-only contextual controls.
   Native API is the sole owner of cargo, routing, settlement and v:5 saves. */
(()=>{'use strict';
const $=id=>document.getElementById(id), QA=()=>window.DocklineQA;
const STR={
 en:{select:'SELECT',inspect:'Inspect mode',focus:'Focus',follow:'Follow',stop:'Stop following',route:'Show route',hideRoute:'Hide route',open:'Open controls',details:'Details',close:'Close',worker:'Worker',picker:'Picker',packer:'Packer',forklift:'Forklift',truck:'Truck',carton:'Carton',agv:'AGV',lift:'Lift',machine:'Machine',job:'Job',idle:'Idle',noRoute:'No active physical route',journey:'Show journey',hidden:'Cargo no longer at this site',hint:'Click a worker, forklift, truck or carton. Drag to pan.',to:'to',units:'units',status:'Status',site:'Warehouse',nearby:'Also here',weigh:'Weigh carton',split:'Repack carton',assign:'Assign to rack',manage:'Manage staff',operations:'Operations',orders:'Orders',receiving:'Receiving',tasks:'Task inspector',storage:'Storage',routeNote:'Route shows recorded movement, not a new dispatch command',approach:'Dock approach',unavailable:'Action not currently available',unload:'Queue unload',mode:'Switch to Inspect mode',noSubject:'Entity no longer available',followHelp:'Camera follows the selected object while it moves'},
 de:{select:'AUSWAHL',inspect:'Prüfmodus',focus:'Fokus',follow:'Folgen',stop:'Nicht mehr folgen',route:'Route anzeigen',hideRoute:'Route ausblenden',open:'Steuerung öffnen',details:'Details',close:'Schließen',worker:'Mitarbeiter',picker:'Kommissionierer',packer:'Verpacker',forklift:'Stapler',truck:'Lkw',carton:'Karton',agv:'FTF',lift:'Hubgerät',machine:'Maschine',job:'Auftrag',idle:'Frei',noRoute:'Keine aktive Fahrtroute',journey:'Warenweg zeigen',hidden:'Ladung nicht mehr am Standort',hint:'Mitarbeiter, Stapler, Lkw oder Karton anklicken. Ziehen zum Verschieben.',to:'nach',units:'Stück',status:'Status',site:'Lager',nearby:'Auch hier',weigh:'Karton wiegen',split:'Karton umpacken',assign:'Regal zuweisen',manage:'Personal verwalten',operations:'Betrieb',orders:'Aufträge',receiving:'Wareneingang',tasks:'Auftragsübersicht',storage:'Lagerung',routeNote:'Route zeigt bekannte Bewegung, kein neuer Fahrauftrag',approach:'Toranfahrt',unavailable:'Aktion derzeit nicht verfügbar',unload:'Entladung planen',mode:'Zum Prüfmodus wechseln',noSubject:'Objekt nicht mehr vorhanden',followHelp:'Die Kamera folgt dem ausgewählten Objekt'},
 pl:{select:'WYBÓR',inspect:'Tryb inspekcji',focus:'Pokaż',follow:'Śledź',stop:'Przestań śledzić',route:'Pokaż trasę',hideRoute:'Ukryj trasę',open:'Otwórz sterowanie',details:'Szczegóły',close:'Zamknij',worker:'Pracownik',picker:'Kompletujący',packer:'Pakujący',forklift:'Wózek widłowy',truck:'Ciężarówka',carton:'Karton',agv:'AGV',lift:'Podnośnik',machine:'Maszyna',job:'Zadanie',idle:'Wolny',noRoute:'Brak aktywnej trasy',journey:'Pokaż drogę kartonu',hidden:'Ładunku nie ma już w tym magazynie',hint:'Kliknij pracownika, wózek, ciężarówkę lub karton. Przeciągnij, aby przesunąć.',to:'do',units:'szt.',status:'Status',site:'Magazyn',nearby:'Również tutaj',weigh:'Zważ karton',split:'Przepakuj karton',assign:'Przypisz do regału',manage:'Zarządzaj personelem',operations:'Operacje',orders:'Zamówienia',receiving:'Przyjęcia',tasks:'Zadania',storage:'Magazyn',routeNote:'Trasa pokazuje zapisany ruch, nie nowe zlecenie',approach:'Dojazd do doku',unavailable:'Akcja obecnie niedostępna',unload:'Zleć rozładunek',mode:'Włącz tryb inspekcji',noSubject:'Obiekt nie jest już dostępny',followHelp:'Kamera podąża za wybranym obiektem'},
 az:{select:'SEÇİM',inspect:'Yoxlama rejimi',focus:'Fokus',follow:'İzlə',stop:'İzləməni dayandır',route:'Marşrutu göstər',hideRoute:'Marşrutu gizlət',open:'İdarəni aç',details:'Təfərrüat',close:'Bağla',worker:'İşçi',picker:'Yığıcı',packer:'Qablaşdırıcı',forklift:'Forklift',truck:'Yük maşını',carton:'Qutu',agv:'AGV',lift:'Lift',machine:'Maşın',job:'Tapşırıq',idle:'Boş',noRoute:'Aktiv marşrut yoxdur',journey:'Yük yolunu göstər',hidden:'Yük bu anbarda deyil',hint:'İşçi, forklift, yük maşını və ya qutunu seçin. Xəritəni sürüşdürün.',to:'istiqamət',units:'ədəd',status:'Status',site:'Anbar',nearby:'Buradakılar',weigh:'Qutunu çək',split:'Qutunu yenidən qablaşdır',assign:'Rəfə təyin et',manage:'İşçiləri idarə et',operations:'Əməliyyatlar',orders:'Sifarişlər',receiving:'Qəbul',tasks:'Tapşırıqlar',storage:'Saxlama',routeNote:'Marşrut yalnız cari hərəkəti göstərir, yeni tapşırıq deyil',approach:'Doka yaxınlaşma',unavailable:'Əməliyyat hazırda mümkün deyil',unload:'Boşaltmanı başlat',mode:'Yoxlama rejiminə keç',noSubject:'Obyekt artıq mövcud deyil',followHelp:'Kamera seçilən obyektin ardınca hərəkət edir'},
 ru:{select:'ВЫБРАНО',inspect:'Режим осмотра',focus:'Фокус',follow:'Следить',stop:'Не следить',route:'Показать путь',hideRoute:'Скрыть путь',open:'Открыть управление',details:'Подробнее',close:'Закрыть',worker:'Работник',picker:'Комплектовщик',packer:'Упаковщик',forklift:'Погрузчик',truck:'Грузовик',carton:'Коробка',agv:'AGV',lift:'Подъёмник',machine:'Машина',job:'Задание',idle:'Свободен',noRoute:'Нет активного маршрута',journey:'Путь коробки',hidden:'Груза больше нет на этом складе',hint:'Нажмите на работника, погрузчик, грузовик или коробку. Перетащите для обзора.',to:'к',units:'шт.',status:'Статус',site:'Склад',nearby:'Рядом',weigh:'Взвесить коробку',split:'Переупаковать',assign:'Назначить стеллаж',manage:'Персонал',operations:'Операции',orders:'Заказы',receiving:'Приём',tasks:'Задания',storage:'Хранение',routeNote:'Показан существующий маршрут, это не новая команда',approach:'Подъезд к доку',unavailable:'Действие сейчас недоступно',unload:'Поставить на разгрузку',mode:'Включить осмотр',noSubject:'Объект недоступен',followHelp:'Камера следует за выбранным объектом'}
};
let selected=null,site=null,routeOn=true,lastPanel='',lastLang='',following=false,nearby=[],panel=null,overlay=null,ctx=null,disposed=false;
const lang=()=>{let l=window.DocklineI18n?.getLanguage?.()||'en';return STR[l]?l:'en';};
const t=key=>STR[lang()][key]||STR.en[key]||key;
const sane=p=>Array.isArray(p)&&p.length>=2&&Number.isFinite(Number(p[0]))&&Number.isFinite(Number(p[1]));
const point=p=>sane(p)?[+p[0],+p[1]]:p&&Number.isFinite(p.x)&&Number.isFinite(p.y)?[p.x,p.y]:null;
function status(){return QA()?.state?.()||null;}
function currentSite(){return QA()?.currentSiteId?.()??null;}
function entity(ref){const s=status();if(!s||!ref||currentSite()!==ref.site)return null;
 if(ref.type==='agent')return s.agents?.find(a=>String(a.id)===String(ref.id))||null;
 if(ref.type==='truck')return s.vehicles?.find(v=>String(v.id)===String(ref.id)&&v.phase!=='gone')||null;
 if(ref.type==='carton')return s.boxes?.find(b=>String(b.id)===String(ref.id))||null;
 return null;}
function camera(){return QA()?.cameraState?.()||null;}
function project(x,y,z=0,c=camera()){if(!c||!Number.isFinite(x)||!Number.isFinite(y))return null;
 const sc=c.scale||1;return c.mode==='top'?[c.ox+x*33*sc,c.oy+y*33*sc-z*sc]:[c.ox+(x-y)*32*sc,c.oy+(x+y)*16*sc-z*sc];}
function entityWorld(ref,e){if(!e)return null;
 if(ref.type==='agent'){const v=window.DocklineGraphics?.agentPosition?.(e,currentSite(),status()?.running)||[e.x,e.y];return sane(v)?{x:v[0]+.5,y:v[1]+.5,z:0}:null;}
 if(ref.type==='truck'){try{const v=QA()?.vehiclePosition?.(e);return sane(v)?{x:v[0],y:v[1],z:8}:null;}catch(_){return null;}}
 if(ref.type==='carton'){const w=QA()?.boxWorld?.(e.id);return w&&Number.isFinite(w.x)&&Number.isFinite(w.y)?w:null;}
 return null;}
function allTargets(){const s=status(),at=currentSite();if(!s)return [];
 const res=[];for(const a of s.agents||[])if(['worker','picker','packer','forklift','agv','lift','pickArm','packMachine','packbot'].includes(a.kind))res.push({type:'agent',id:a.id,site:at});
 for(const v of s.vehicles||[])if(v.phase!=='gone')res.push({type:'truck',id:v.id,site:at});
 for(const b of s.boxes||[])if(!['shipped','depleted'].includes(b.status))res.push({type:'carton',id:b.id,site:at});
 return res;}
function screenCandidates(clientX,clientY){const floor=$('floor');if(!floor)return [];
 const r=floor.getBoundingClientRect(),sc=camera()?.scale||1;
 const x=clientX-r.left,y=clientY-r.top,found=[];
 for(const ref of allTargets()){const e=entity(ref),w=entityWorld(ref,e);if(!w)continue;const p=project(w.x,w.y,w.z||0);if(!p)continue;
 const d=Math.hypot(p[0]-x,p[1]-y);const radius=ref.type==='truck'?Math.max(21,30*sc):ref.type==='carton'?Math.max(13,12*sc):Math.max(15,15*sc);
 if(d<=radius)found.push({...ref,d,screen:p});}
 return found.sort((a,b)=>(a.d-b.d)||({agent:0,carton:1,truck:2}[a.type]-{agent:0,carton:1,truck:2}[b.type]));}
function stopFollowing(){const was=following;for(const id of ['dl98Follow','dl99Follow']){const b=$(id);if(b?.getAttribute('aria-pressed')==='true')b.click();}following=false;return was;}
function nativeSelect(ref,doFollow=false){const qa=QA();if(!qa)return false;stopFollowing();
 if(ref.type==='carton'){
  qa.selectJourneyBox?.(ref.id);const b=$('dl99Target');if(b){b.value='box:'+ref.id;}const focus=$('dl99Focus');if(focus)focus.click();else{const w=entityWorld(ref,entity(ref));if(w)qa.focusAt?.(w.x,w.y,1.4);}
  if(doFollow&&$('dl99Follow')){$('dl99Follow').click();following=$('dl99Follow').getAttribute('aria-pressed')==='true';}
 }else{
  const b=$('dl98Target'),value=ref.type==='truck'?'truck:'+ref.id:'agent:'+ref.id;
  if(b){b.value=value;if(b.value===value)b.dispatchEvent(new Event('change',{bubbles:true}));else{const w=entityWorld(ref,entity(ref));if(w)qa.focusAt?.(w.x,w.y,1.3);}}
  else{const w=entityWorld(ref,entity(ref));if(w)qa.focusAt?.(w.x,w.y,1.3);}
  if(doFollow&&$('dl98Follow')){$('dl98Follow').click();following=$('dl98Follow').getAttribute('aria-pressed')==='true';}
 }
 return true;}
function select(ref,{focus=false}={}){if(!entity(ref))return false;stopFollowing();selected={type:ref.type,id:ref.id,site:currentSite()};routeOn=true;nearby=[];if(focus)nativeSelect(selected);drawPanel(true);return true;}
function clear(){stopFollowing();selected=null;nearby=[];if(panel)panel.hidden=true;drawOverlay();}
function tapped(clientX,clientY){if(!QA()||status()?.tool!=='inspect')return false;const all=screenCandidates(clientX,clientY);if(!all.length)return false;
 if(window.DocklineV351?.chooseOverlap?.(all,clientX,clientY))return true;const first=all[0];select(first);nearby=all.filter(r=>r.type!==first.type||r.id!==first.id).slice(0,5);drawPanel(true);return true;}
function node(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function btn(label,act,disabled=false){const b=node('button','dl349-action',label);b.type='button';b.dataset.dl349=act;b.disabled=disabled;return b;}
function label(ref,e){if(!e)return '';
 if(ref.type==='truck')return `${t('truck')} #${e.id}`;
 if(ref.type==='carton')return `${t('carton')} #${e.id}`;
 const k=e.kind||'worker';return `${t(['worker','picker','packer','forklift','agv','lift'].includes(k)?k:'machine')} #${e.id}`;}
function jobOf(ref,e){const s=status();if(!s)return null;
 if(ref.type==='agent')return s.jobs?.find(j=>String(j.id)===String(e.work))||null;
 if(ref.type==='carton')return s.jobs?.find(j=>j.boxId===e.id||j.waitingCartonId===e.id)||null;
 if(ref.type==='truck')return s.jobs?.find(j=>(j.deliveryId!=null&&j.deliveryId===e.deliveryId)||(j.orderId!=null&&j.orderId===e.orderId))||null;
 return null;}
function legRoute(j){try{if(!j)return [];
 const legs=QA()?.jobLegs?.(j)||[],leg=legs[Math.min(Math.max(0,j.step||0),Math.max(0,legs.length-1))];
 return [point(leg?.from),point(leg?.to)].filter(Boolean);
 }catch(_){return [];}}
function routeOf(ref,e){const s=status();if(!e||!s)return [];
 if(ref.type==='agent'){
  const w=entityWorld(ref,e);const start=w?[w.x,w.y]:null;let route=(Array.isArray(e.route)?e.route:[]).map(point).filter(Boolean);
  if(route.length){const out=start?[start,...route]:route;const tail=point(e.to);if(tail&&Math.hypot(out[out.length-1][0]-tail[0],out[out.length-1][1]-tail[1])>.25)out.push(tail);return out;}
  const j=jobOf(ref,e),legs=legRoute(j),dest=point(e.to);if(!j||!dest||!start)return [];
  return [start,dest];
 }
 if(ref.type==='carton'){
  const j=jobOf(ref,e),legs=legRoute(j),w=entityWorld(ref,e);
  if(j&&legs.length>=2){return w?[[w.x,w.y],...legs]:legs;}
  return [];
 }
 // Truck movement is controlled by native phase/vehiclePosition; do not manufacture road geometry.
 return [];
}
function nativeButton(ref,e){if(ref.type==='truck'){const b=e.kind==='inbound'&&e.deliveryId!=null?document.querySelector(`[data-unload="${e.deliveryId}"]`):null;return b&&!b.disabled?b:null;}if(ref.type!=='carton')return null;
 const selector=e.status==='atScale'?`[data-weighbox="${e.id}"]`:e.status==='overweight'?`[data-split="${e.id}"]`:e.status==='sorted'?null:null;
 const element=selector?document.querySelector(selector):null;
 return element&&!element.disabled?element:null;}
function openNative(tab){const openOps=window.DocklineV348?.openOperations;if(!openOps)return false;const target=document.querySelector(`.tabs button[data-tab="${tab}"]`);if(!target)return false;
 target.click();openOps();return true;}
function runNativeAction(ref){const e=entity(ref),b=e&&nativeButton(ref,e);if(!b)return false;
 if(ref.type==='truck'){b.click();return true;}
 let tab=e.status==='sorted'?'storage':'receive';openNative(tab);const current=nativeButton(ref,e);if(!current||current.disabled)return false;current.click();return true;}
function actionList(ref,e){const route=routeOf(ref,e);
 const actions=[btn(t('focus'),'focus'),btn(following?t('stop'):t('follow'),'follow'),btn(!route.length?t('route'):(routeOn?t('hideRoute'):t('route')),'route',!route.length)];
 if(ref.type==='carton'){
  const native=nativeButton(ref,e);if(native)actions.push(btn(t(e.status==='atScale'?'weigh':e.status==='overweight'?'split':'assign'),'native'));
  actions.push(btn(t('journey'),'journey'),btn(t('storage'),'storage'));
 }else if(ref.type==='truck'){if(nativeButton(ref,e))actions.push(btn(t('unload'),'native'));actions.push(btn(t(e.kind==='inbound'?'receiving':'orders'),'truckControls'));actions.push(btn(t('tasks'),'tasks'));}
 else {actions.push(btn(t('manage'),'staff'));actions.push(btn(t('tasks'),'tasks'));}
 return actions;}
function drawPanel(force=false){if(!selected||!panel)return;const e=entity(selected);if(!e){clear();return;}
 const nativeFollow=(selected.type==='carton'?'dl99Follow':'dl98Follow');following=$(nativeFollow)?.getAttribute('aria-pressed')==='true';const j=jobOf(selected,e),route=routeOf(selected,e),l=lang(),snapshot=[selected.type,selected.id,currentSite(),e.status||e.phase,e.work||'',e.x,e.y,e.to?.join?.(','),j?.step,routeOn,following,l,nearby.map(n=>n.type+n.id).join(),window.DocklineV350?.signature?.(selected,e),window.DocklineV351?.signature?.(selected,e),window.DocklineV352?.signature?.(selected,e),window.DocklineV353?.signature?.(selected,e)].join('|');
 if(!force&&snapshot===lastPanel)return;lastPanel=snapshot;
 panel.replaceChildren();const head=node('div','dl349-head');const small=node('small','',t('select')+' · '+t('site')+' '+currentSite());
 const close=btn('×','close');close.classList.add('dl349-close');close.setAttribute('aria-label',t('close'));
 const top=node('div','dl349-headerText');top.append(small,node('strong','',label(selected,e)));head.append(top,close);panel.append(head);
 const statusText=selected.type==='agent'?(j?`${t('job')} #${j.id} · ${j.kind} · ${e.phase||'active'}`:e.phase||t('idle')):selected.type==='truck'?`${e.phase||''}${e.dock?' · '+e.dock:''}`:`${e.status||''} · ${e.qty??0} ${t('units')}${e.sku?' · '+e.sku:''}`;
 panel.append(node('p','dl349-status',statusText));
 const secondary=node('div','dl349-detail');const movement=route.length>1?`${t('route')}: ${route.length>2?route.length+' tiles':'→'}`:t('noRoute');secondary.textContent=movement;panel.append(secondary);
 const actions=node('div','dl349-actions');for(const b of actionList(selected,e))actions.append(b);panel.append(actions);window.DocklineV350?.decorate?.(panel,selected,e,actions);window.DocklineV351?.decorate?.(panel,selected,e,panel.querySelector(".dl350-commands")||actions);
 if(nearby.length){const near=node('div','dl349-nearby');near.append(node('span','',t('nearby')+': '));
  for(const ref of nearby){const item=entity(ref);if(!item)continue;const b=btn(label(ref,item),'nearby');b.dataset.targetType=ref.type;b.dataset.targetId=ref.id;near.append(b);}
  panel.append(near);}
 const note=node('div','dl349-note',t('routeNote'));panel.append(note);window.DocklineV352?.decorate?.(panel,selected,e,note);window.DocklineV353?.decorate?.(panel,selected,e,note);panel.hidden=false;
}
function canvasFit(){if(!overlay)return;const floor=$('floor'),scene=$('scene'),r=floor?.getBoundingClientRect(),sr=scene?.getBoundingClientRect();if(!r||!sr)return;
 const x=r.left-sr.left,y=r.top-sr.top;if(overlay.style.left!==x+'px')overlay.style.left=x+'px';if(overlay.style.top!==y+'px')overlay.style.top=y+'px';
 overlay.style.width=r.width+'px';overlay.style.height=r.height+'px';
 const ratio=Math.min(window.devicePixelRatio||1,2);const w=Math.round(r.width*ratio),h=Math.round(r.height*ratio);
 if(overlay.width!==w)overlay.width=w;if(overlay.height!==h)overlay.height=h;
 ctx.setTransform(ratio,0,0,ratio,0,0);return r;
}
function drawOverlay(){if(!ctx||!overlay)return;const r=canvasFit();if(!r)return;ctx.clearRect(0,0,r.width,r.height);
 if(!selected){window.DocklineV353?.drawMap?.(ctx,project,camera);window.DocklineV354?.drawMap?.(ctx,project,camera);return;}const e=entity(selected);if(!e){clear();return;}const w=entityWorld(selected,e);if(!w)return;const p=project(w.x,w.y,w.z||0);if(!p)return;
 const sc=camera()?.scale||1, time=performance.now()/300;
 if(routeOn){const route=routeOf(selected,e);if(route.length>=2){ctx.save();ctx.beginPath();for(let i=0;i<route.length;i++){const pp=project(route[i][0]+(Number.isInteger(route[i][0])?.5:0),route[i][1]+(Number.isInteger(route[i][1])?.5:0),4);if(!pp)continue;if(i===0)ctx.moveTo(pp[0],pp[1]);else ctx.lineTo(pp[0],pp[1]);}ctx.setLineDash([8,5]);ctx.lineDashOffset=-(time%13);ctx.strokeStyle='#e1fa9e';ctx.lineWidth=Math.max(2,2.6*sc);ctx.shadowColor='#6ac38a';ctx.shadowBlur=6;ctx.stroke();ctx.restore();
 const end=route[route.length-1],q=project(end[0]+(Number.isInteger(end[0])?.5:0),end[1]+(Number.isInteger(end[1])?.5:0),4);if(q){ctx.beginPath();ctx.arc(...q,Math.max(5,6*sc),0,Math.PI*2);ctx.fillStyle='#d8fbb2';ctx.fill();}}
 }
 const radius=Math.max(16,selected.type==='truck'?34*sc:20*sc);ctx.save();ctx.strokeStyle=selected.type==='carton'?'#ffc96d':'#d6fa96';ctx.lineWidth=2.5;ctx.setLineDash([7,5]);ctx.lineDashOffset=time%12;ctx.beginPath();ctx.ellipse(p[0],p[1]+6*sc,radius,radius*.48,0,0,2*Math.PI);ctx.stroke();ctx.restore();window.DocklineV351?.drawRackHighlights?.(ctx,project,camera);window.DocklineV352?.drawMap?.(ctx,project,camera);window.DocklineV353?.drawMap?.(ctx,project,camera);window.DocklineV354?.drawMap?.(ctx,project,camera);
}
function frame(){if(disposed)return;try{if(selected){if(site!==currentSite()){clear();site=currentSite();}else if(!entity(selected))clear();else drawPanel();}
 drawOverlay();window.DocklineV353?.update?.();window.DocklineV354?.update?.();window.DocklineV355?.update?.();if(lang()!==lastLang){lastLang=lang();if($('dl349Hint'))$('dl349Hint').textContent=t('hint');drawPanel(true);}}
 catch(err){if(!window.DocklineV349?.lastError)window.DocklineV349.lastError=String(err);}
 requestAnimationFrame(frame);
}
function invoke(act,target){if(!selected)return;const e=entity(selected);if(!e){clear();return;}
 if(act==='close'){clear();return;}
 if(act==='focus'){nativeSelect(selected);drawPanel(true);return;}
 if(act==='follow'){if(following){stopFollowing();drawPanel(true);}else{nativeSelect(selected,true);drawPanel(true);}return;}
 if(act==='route'){routeOn=!routeOn;drawPanel(true);return;}
 if(act==='nearby'){select({type:target.dataset.targetType,id:target.dataset.targetId,site:currentSite()});return;}
 if(act==='journey'){QA()?.selectJourneyBox?.(selected.id);nativeSelect(selected);drawPanel(true);return;}
 if(act==='native'){runNativeAction(selected);drawPanel(true);return;}
 if(act==='staff'){openNative('fleet');return;}
 if(act==='storage'){openNative('storage');return;}
 if(act==='tasks'){openNative('tasks');return;}
 if(act==='truckControls'){openNative(e.kind==='inbound'?'receive':'dispatch');return;}
}
function init(){const scene=$('scene'),floor=$('floor');if(!scene||!floor||!QA()||$('dl349Panel'))return;
 scene.classList.add('dl349-selectable');overlay=node('canvas','dl349-highlights');overlay.id='dl349Overlay';overlay.setAttribute('aria-hidden','true');ctx=overlay.getContext('2d');scene.append(overlay);
 panel=node('aside','dl349-panel');panel.id='dl349Panel';panel.hidden=true;panel.setAttribute('aria-label','Warehouse object controls');scene.append(panel);
 const hint=node('div','dl349-hint',t('hint'));hint.id='dl349Hint';scene.append(hint);site=currentSite();lastLang=lang();
 panel.addEventListener('click',event=>{const b=event.target.closest('[data-dl349]');if(b&&!b.disabled)invoke(b.dataset.dl349,b);});
 scene.addEventListener('click',event=>{if(event.target.closest('#dl349Panel'))return;if(event.target===scene&&selected)clear();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&selected&&!document.body.classList.contains('dl348-ops-open')&&!document.body.classList.contains('dl348-build-open')&&$('dl348Insights')?.hidden){clear();}});
 floor.addEventListener('pointerenter',()=>{floor.style.cursor=status()?.tool==='inspect'?'crosshair':'';});
 document.addEventListener('dockline:languagechanged',()=>{hint.textContent=t('hint');drawPanel(true);});
 document.title='Dockline v3.5.7 — Exterior Truck Selection & Mobile Tap Precision';
 requestAnimationFrame(frame);
}
window.DocklineV349={version:'3.4.9',tap:tapped,select:(type,id)=>select({type,id,site:currentSite()}),close:clear,current:()=>selected?{...selected}:null,route:()=>selected?routeOf(selected,entity(selected)):[],candidates:screenCandidates,project,entityWorld,showPanel:drawPanel,follow:()=>selected&&nativeSelect(selected,true),get lastError(){return this._lastError;},set lastError(v){this._lastError=v;}};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

