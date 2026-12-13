
/* Dockline v1.8.9 — beginner workflows on top of the authoritative v6 engine.
   No parallel inventory/order state. No unattended purchases. */
(()=>{'use strict';
const $=id=>document.getElementById(id),QA=()=>window.DocklineQA,MODE=()=>window.DocklineCommandCenter;
const CASH=n=>'€'+Math.max(0,Math.round(n||0)).toLocaleString('en-IE');
const WORDS={
en:{title:'Easy warehouse · 4 steps',caption:'Use the buttons below. Trucks, cartons and orders still move through the real warehouse.',more:'Advanced controls are optional',receive:'1 · Receive a truck',shelves:'2 · Put cartons on shelves',orders:'3 · Accept a customer order',staff:'4 · Your team',upgrade:'Optional · Grow when ready',run:'Start warehouse',running:'Warehouse running',noTrucks:'No available scheduled truck yet.',book:'Receive truck',booked:'Booked',dockFull:'Dock full — clear cartons before taking another truck.',lowCash:'Not enough cash for this action.',storageAutomatic:'Automatic weighing, repacking and shelf addresses are ON.',storageManual:'Automatic shelf allocation is OFF.',storageWait:'No cartons at the scale yet. Accepted trucks must arrive and unload.',storageReady:'cartons ready for shelf addresses',stored:'cartons stored',waiting:'cartons still in transit',autoOn:'Enable automatic shelves',assign:'Place ready cartons',watch:'Auto-shelves active',viewStorage:'View shelves',orderNone:'No fulfillable 10-item order yet. Store at least 10 unreserved items first.',orderReady:'Ready to accept',orderTake:'Accept order',orderBusy:'orders being fulfilled',teamReady:'Existing employees are assigned to tasks automatically.',teamMissing:'Missing station staff or a warehouse handler.',teamHiring:'Hire missing operators',teamGood:'Team ready',teamView:'Manage team',upgReady:'Keep current capacity until shelves are nearly full.',upgWorker:'More handlers can help clear receiving and outgoing jobs.',upgRack:'Upgrade a rack by four levels; a lift is already available.',upgLift:'Upper rack levels need a lift robot.',hireWorker:'Hire handler',upgradeRack:'Improve shelves',buyLift:'Buy lift',manual:'All upgrades are optional. No automatic spending.',fee:'Cost',queued:'Queued boxes',open:'Advanced settings',paused:'Paused: trucks and staff will not move.',limited:'Only costs shown on buttons are charged.',pick:'Picking station',pack:'Packing station',handler:'Warehouse handler',inProgress:'The existing simulation will continue moving cartons and completing orders.',full:'Storage nearly full',ready:'Ready',need:'Needs action',disabled:'Unavailable',badOrder:'This offer is no longer fulfillable. Try another after storing cartons.',noRack:'No reachable shelf space. Check routes, staff and racks.',needLift:'A lift is required before upper-level shelf upgrades are useful.',idle:'No purchase recommended',soon:'New daily truck offers arrive on the next game day.',attention:'Next step',saved:'Uses your existing save file',try:'Open detailed controls',advanced:'Advanced',basic:'Beginner'},
de:{title:'Einfaches Lager · 4 Schritte',caption:'Diese Knöpfe nutzen das echte Lager mit Lkw, Kartons und Aufträgen.',more:'Erweiterte Steuerung ist optional',receive:'1 · Lkw annehmen',shelves:'2 · Kartons einlagern',orders:'3 · Kundenauftrag annehmen',staff:'4 · Dein Team',upgrade:'Optional · Später erweitern',run:'Lager starten',running:'Lager läuft',noTrucks:'Aktuell kein geplanter Lkw verfügbar.',book:'Lkw annehmen',booked:'Gebucht',dockFull:'Rampe voll – erst Kartons bearbeiten.',lowCash:'Für diese Aktion fehlt Geld.',storageAutomatic:'Automatisches Wiegen, Umpacken und Einlagern ist AN.',storageManual:'Automatische Einlagerung ist AUS.',storageWait:'Noch keine Kartons an der Waage. Lkw müssen erst entladen werden.',storageReady:'Kartons bereit zur Einlagerung',stored:'Kartons eingelagert',waiting:'Kartons unterwegs',autoOn:'Automatik aktivieren',assign:'Kartons einlagern',watch:'Einlagerung läuft automatisch',viewStorage:'Regale ansehen',orderNone:'Noch kein erfüllbarer Auftrag mit 10 Artikeln. Zuerst Ware einlagern.',orderReady:'Auftrag verfügbar',orderTake:'Auftrag annehmen',orderBusy:'Aufträge in Bearbeitung',teamReady:'Vorhandenes Personal wird automatisch Aufgaben zugeteilt.',teamMissing:'Personal an Station oder im Lager fehlt.',teamHiring:'Fehlendes Personal einstellen',teamGood:'Team bereit',teamView:'Team verwalten',upgReady:'Erst erweitern, wenn Regale fast voll sind.',upgWorker:'Mehr Lagerpersonal hilft beim Warenfluss.',upgRack:'Regal um vier Ebenen erweitern; Hubroboter vorhanden.',upgLift:'Obere Regalebenen benötigen einen Hubroboter.',hireWorker:'Lagermitarbeiter einstellen',upgradeRack:'Regal erweitern',buyLift:'Hubroboter kaufen',manual:'Erweiterungen sind freiwillig. Keine automatischen Käufe.',fee:'Kosten',queued:'Kartons in Warteschlange',open:'Erweiterte Einstellungen',paused:'Pausiert: Lkw und Personal stehen still.',limited:'Nur angezeigte Kosten werden berechnet.',pick:'Kommissionierstation',pack:'Packstation',handler:'Lagermitarbeiter',inProgress:'Die Simulation transportiert und verarbeitet weiter.',full:'Lager fast voll',ready:'Bereit',need:'Aktion nötig',disabled:'Nicht verfügbar',badOrder:'Auftrag nicht mehr erfüllbar. Erst Ware einlagern.',noRack:'Keine erreichbaren Regalplätze. Wege und Personal prüfen.',needLift:'Für obere Regale ist zuerst ein Hubroboter nötig.',idle:'Kein Kauf empfohlen',soon:'Neue Lkw-Angebote kommen am nächsten Spieltag.',attention:'Nächster Schritt',saved:'Bestehender Spielstand bleibt erhalten',try:'Details öffnen',advanced:'Erweitert',basic:'Einfach'},
pl:{title:'Prosty magazyn · 4 kroki',caption:'Przyciski obsługują prawdziwe ciężarówki, kartony i zamówienia.',more:'Zaawansowane opcje są dobrowolne',receive:'1 · Przyjmij ciężarówkę',shelves:'2 · Odłóż kartony na regały',orders:'3 · Przyjmij zamówienie',staff:'4 · Twój zespół',upgrade:'Opcjonalnie · Rozbudowa',run:'Uruchom magazyn',running:'Magazyn pracuje',noTrucks:'Brak zaplanowanych ciężarówek.',book:'Przyjmij ciężarówkę',booked:'Przyjęto',dockFull:'Rampa pełna — najpierw zwolnij miejsce.',lowCash:'Za mało pieniędzy.',storageAutomatic:'Automatyczne ważenie i odkładanie na regały WŁĄCZONE.',storageManual:'Automatyczne odkładanie WYŁĄCZONE.',storageWait:'Kartony nie dotarły jeszcze do wagi. Poczekaj na rozładunek.',storageReady:'kartonów gotowych do odłożenia',stored:'kartonów na regałach',waiting:'kartonów w drodze',autoOn:'Włącz automatyczne regały',assign:'Odłóż gotowe kartony',watch:'Automatyczne odkładanie działa',viewStorage:'Zobacz regały',orderNone:'Brak zamówienia na 10 produktów. Najpierw odłóż towary.',orderReady:'Dostępne zamówienie',orderTake:'Przyjmij zamówienie',orderBusy:'zamówień w realizacji',teamReady:'Pracownicy otrzymują zadania automatycznie.',teamMissing:'Brakuje obsługi stacji lub magazyniera.',teamHiring:'Zatrudnij brakujących',teamGood:'Zespół gotowy',teamView:'Zarządzaj zespołem',upgReady:'Rozbuduj dopiero, gdy regały będą niemal pełne.',upgWorker:'Więcej magazynierów przyspieszy pracę.',upgRack:'Dodaj cztery poziomy regału; podnośnik już jest.',upgLift:'Wyższe poziomy wymagają robota podnoszącego.',hireWorker:'Zatrudnij magazyniera',upgradeRack:'Rozbuduj regał',buyLift:'Kup podnośnik',manual:'Rozbudowa dobrowolna. Bez zakupów w tle.',fee:'Koszt',queued:'Kartony w kolejce',open:'Ustawienia zaawansowane',paused:'Wstrzymano: ciężarówki i ludzie stoją.',limited:'Płatne są tylko pokazane koszty.',pick:'Kompletacja',pack:'Pakowanie',handler:'Magazynier',inProgress:'Magazyn nadal przewozi i obsługuje kartony.',full:'Prawie brak miejsca',ready:'Gotowe',need:'Wymaga działania',disabled:'Niedostępne',badOrder:'Brak towaru na to zamówienie.',noRack:'Brak dostępnych regałów. Sprawdź drogi i pracowników.',needLift:'Najpierw kup robota podnoszącego.',idle:'Nie trzeba kupować',soon:'Nowe dostawy następnego dnia.',attention:'Następny krok',saved:'Zachowano obecny zapis',try:'Otwórz szczegóły',advanced:'Zaawansowane',basic:'Proste'},
az:{title:'Sadə anbar · 4 addım',caption:'Bu düymələr real yük maşınlarını, qutuları və sifarişləri idarə edir.',more:'Ətraflı idarəetmə isteğe bağlıdır',receive:'1 · Yük maşınını qəbul et',shelves:'2 · Qutuları rəflərə yerləşdir',orders:'3 · Müştəri sifarişini qəbul et',staff:'4 · Komandan',upgrade:'İstəyə bağlı · Genişlənmə',run:'Anbarı işə sal',running:'Anbar işləyir',noTrucks:'Hazırda planlı yük maşını yoxdur.',book:'Yük maşınını qəbul et',booked:'Qəbul edildi',dockFull:'Qəbul sahəsi doludur – əvvəl qutuları boşalt.',lowCash:'Bu əməliyyat üçün pul çatmır.',storageAutomatic:'Avtomatik ölçmə və rəfə yerləşdirmə AKTİVDİR.',storageManual:'Avtomatik rəfə yerləşdirmə SÖNÜKDÜR.',storageWait:'Tərəziyə hələ qutu çatmayıb. Əvvəl maşın boşaldılmalıdır.',storageReady:'qutu rəfə hazırdır',stored:'qutu rəfdədir',waiting:'qutu yoldadır',autoOn:'Avtomatikanı aktiv et',assign:'Hazır qutuları yerləşdir',watch:'Avtomatik yerləşdirmə aktivdir',viewStorage:'Rəflərə bax',orderNone:'10 məhsulluq sifariş üçün stok yoxdur. Əvvəl məhsulları yerləşdir.',orderReady:'Sifariş mövcuddur',orderTake:'Sifarişi qəbul et',orderBusy:'sifariş icra olunur',teamReady:'Mövcud əməkdaşlar işlərə avtomatik təyin olunur.',teamMissing:'Stansiyada və ya anbarda işçi çatışmır.',teamHiring:'Çatışmayan işçiləri işə al',teamGood:'Komanda hazırdır',teamView:'Komandanı idarə et',upgReady:'Rəflər dolmağa yaxınlaşanda genişləndir.',upgWorker:'Əlavə işçi qutu axınını sürətləndirə bilər.',upgRack:'Rəfə dörd mərtəbə əlavə et; qaldırıcı mövcuddur.',upgLift:'Yuxarı rəflər üçün qaldırıcı robot lazımdır.',hireWorker:'Anbar işçisi götür',upgradeRack:'Rəfi genişləndir',buyLift:'Qaldırıcı al',manual:'Genişlənmə könüllüdür. Gizli alış yoxdur.',fee:'Xərc',queued:'Növbədəki qutular',open:'Ətraflı tənzimləmələr',paused:'Dayandırılıb: maşınlar və işçilər hərəkət etmir.',limited:'Yalnız göstərilən xərc tutulur.',pick:'Yığım stansiyası',pack:'Qablaşdırma stansiyası',handler:'Anbar işçisi',inProgress:'Mövcud sistem qutuları daşımağa davam edəcək.',full:'Rəflər dolmaq üzrədir',ready:'Hazır',need:'Əməliyyat lazımdır',disabled:'Mümkün deyil',badOrder:'Bu sifariş üçün stok çatmır.',noRack:'Əlçatan rəf yoxdur. Yolları və işçiləri yoxla.',needLift:'Yuxarı rəflərdən əvvəl qaldırıcı lazımdır.',idle:'Alış tövsiyə edilmir',soon:'Yeni yük maşınları növbəti oyun günü gəlir.',attention:'Növbəti addım',saved:'Mövcud yaddaş saxlanılır',try:'Ətraflı bax',advanced:'Ətraflı',basic:'Sadə'},
ru:{title:'Простой склад · 4 шага',caption:'Кнопки управляют настоящими грузовиками, коробками и заказами.',more:'Сложные настройки необязательны',receive:'1 · Принять грузовик',shelves:'2 · Разместить коробки',orders:'3 · Принять заказ',staff:'4 · Команда',upgrade:'Необязательно · Развитие',run:'Запустить склад',running:'Склад работает',noTrucks:'Нет доступных плановых грузовиков.',book:'Принять грузовик',booked:'Принят',dockFull:'Рампа заполнена — освободите место.',lowCash:'Недостаточно средств.',storageAutomatic:'Автоматическое взвешивание и размещение ВКЛЮЧЕНО.',storageManual:'Автоматическое размещение ВЫКЛЮЧЕНО.',storageWait:'Коробки ещё не у весов. Дождитесь разгрузки.',storageReady:'коробок готово к размещению',stored:'коробок на полках',waiting:'коробок в пути',autoOn:'Включить авторазмещение',assign:'Разместить коробки',watch:'Авторазмещение включено',viewStorage:'Посмотреть полки',orderNone:'Нет доступного заказа на 10 товаров. Сначала разместите товары.',orderReady:'Есть заказ',orderTake:'Принять заказ',orderBusy:'заказов в работе',teamReady:'Сотрудники назначаются на задачи автоматически.',teamMissing:'Не хватает работников на станции или складе.',teamHiring:'Нанять недостающих',teamGood:'Команда готова',teamView:'Управление командой',upgReady:'Расширяйтесь только при заполнении полок.',upgWorker:'Дополнительные грузчики помогут быстрее работать.',upgRack:'Добавьте четыре уровня стеллажа; подъёмник уже есть.',upgLift:'Для верхних уровней нужен робот-подъёмник.',hireWorker:'Нанять грузчика',upgradeRack:'Улучшить стеллаж',buyLift:'Купить подъёмник',manual:'Улучшения добровольны. Без скрытых покупок.',fee:'Стоимость',queued:'Коробок в очереди',open:'Расширенные настройки',paused:'Пауза: грузовики и работники стоят.',limited:'Списывается только указанная сумма.',pick:'Комплектация',pack:'Упаковка',handler:'Грузчик',inProgress:'Симуляция продолжает перевозку и обработку.',full:'Полки почти заполнены',ready:'Готово',need:'Нужно действие',disabled:'Недоступно',badOrder:'Для этого заказа больше не хватает товаров.',noRack:'Нет доступных полок. Проверьте пути и персонал.',needLift:'Сначала купите подъёмник.',idle:'Покупка не рекомендуется',soon:'Новые грузовики появятся завтра.',attention:'Следующий шаг',saved:'Текущий прогресс сохранён',try:'Открыть детали',advanced:'Расширенные',basic:'Простой'}
};
const language=()=>window.DocklineI18n?.getLanguage?.()||'en';
const t=(key)=> (WORDS[language()]||WORDS.en)[key]||WORDS.en[key]||key;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let last='',message='',messageIsError=false;
const coordinates=k=>k.split(',').map(Number);
function stations(s,type){return Object.keys(s.stationNumbers?.[type]||{}).filter(k=>{const [x,y]=coordinates(k);return s.grid?.[y]?.[x]===type;});}
function stock(s){const r={};for(const b of s.boxes||[])if(['stored','upperStored'].includes(b.status)&&!b.unknown&&!b.isPickPackage)r[b.sku]=(r[b.sku]||0)+(b.qty||0);return r;}
function availableOffer(s){const available=stock(s);return [...(s.outOffers||[])].filter(o=>{
 const lines=Array.isArray(o.lines)?o.lines:o.sku?[{sku:o.sku,qty:o.qty}]:[];
 return lines.length&&lines.every(l=>(available[l.sku]||0)>=l.qty);
 }).sort((a,b)=>a.qty-b.qty||b.fee-a.fee)[0]||null;}
function summary(){const api=QA(),s=api?.state?.();if(!s)return null;
 const operators=['pick','pack'].flatMap(type=>stations(s,type).filter(k=>!s.agents.some(a=>a.kind===(type==='pick'?'picker':'packer')&&a.stationKey===k)).map(k=>({type,key:k,cost:type==='pick'?1050:1100})));
 const handlers=s.agents.filter(a=>a.kind==='worker').length;
 const missing=[...(handlers?[]:[{type:'worker',cost:950}]),...operators];
 const nextTruck=(s.trucks||[]).filter(q=>q.day===s.day&&((s.boxes||[]).filter(b=>b.inboundDock===q.dock&&b.dockBuffered&&['truck','dock'].includes(b.status)).length<=50)).find(q=>s.cash>=1100&&(api.dockFree?.(q.dock)??0)>=25)||null;
 const sorted=(s.boxes||[]).filter(b=>b.status==='sorted').length;
 const atScale=(s.boxes||[]).filter(b=>['atScale','overweight'].includes(b.status)).length;
 const transit=(s.boxes||[]).filter(b=>['truck','dock','toScale','atScale','overweight','sorted','assigned','moving','cached'].includes(b.status)).length;
 const stored=(s.boxes||[]).filter(b=>['stored','upperStored'].includes(b.status)).length;
 const st=api.storageSummary?.()||{total:0,occupied:0,assignable:0};
 const offer=availableOffer(s),usable=Object.values(stock(s)).reduce((a,b)=>a+b,0);
 const racks=Object.entries(s.racks||{}).filter(([,r])=>r.levels<24).sort((a,b)=>a[1].levels-b[1].levels);
 const lift=s.agents.some(a=>a.kind==='lift');
 const pressure=st.total>0&&(st.occupied+st.planned+st.returnHeld)/st.total;
 const rec=handlers<2?{type:'worker',cost:950}:pressure>=.75&&!lift?{type:'lift',cost:49000}:pressure>=.75&&racks.length?{type:'rack',key:racks[0][0],cost:2400+racks[0][1].levels*460}:null;
 return {s,handlers,missing,nextTruck,sorted,atScale,transit,stored,st,offer,usable,racks,lift,pressure,rec,activeOrders:(s.orders||[]).filter(o=>o.shipped<o.qty).length};
}
function card(title,detail,stats,buttons,number){return `<article class="dlb-card"><header><span class="dlb-count">${number}</span><h3>${t(title)}</h3></header><p>${esc(detail)}</p><div class="dlb-status">${esc(stats)}</div><div class="dlb-buttons">${buttons}</div></article>`;}
function button(action,label,options={}){const disabled=options.disabled?' disabled aria-disabled="true"':'';return `<button type="button" data-beginner-action="${action}" class="${options.secondary?'dlb-secondary':'dlb-primary'}"${disabled}>${esc(label)}</button>`;}
function warn(m,err=false){message=m;messageIsError=err;last='';render();}
function action(name){const x=summary(),api=QA();if(!x)return;const s=x.s;
 try{
 if(name==='start'){if(!s.running)$('run')?.click();warn(t('inProgress'));return;}
 if(name==='receive'){
  if(!x.nextTruck)return warn(t('dockFull'),true);
  const id=x.nextTruck.id,cash=s.cash;
  api.acceptTruck(id);
  if(s.cash===cash)return warn(t('lowCash'),true);
  if(!s.autoReceiving)api.toggleAutoReceiving();
  if(!s.running)$('run')?.click();
  warn(t('inProgress'));return;
 }
 if(name==='auto'){if(!s.autoReceiving)api.toggleAutoReceiving();if(!s.running)$('run')?.click();warn(t('storageAutomatic'));return;}
 if(name==='assign'){if(!s.autoReceiving)api.toggleAutoReceiving();if(x.sorted)api.autoAssign();if(!s.running)$('run')?.click();warn(t('inProgress'));return;}
 if(name==='order'){
  let o=x.offer;
  if(!o&&x.usable>=10){
   // Preserve the engine's standard offer generation and stage deadlines.
   s.requestPickHours=8;s.requestPackHours=16;
   if(api.requestPickingOffer(10,1,true))o=availableOffer(s);
  }
  if(!o)return warn(t('orderNone'),true);
  const old=s.orders.length;
  api.takeOrder(o.id);
  if(s.orders.length===old)return warn(t('badOrder'),true);
  if(!s.running)$('run')?.click();
  warn(t('inProgress'));return;
 }
 if(name==='staff'){
  if(!x.missing.length)return warn(t('teamReady'));
  const total=x.missing.reduce((n,z)=>n+z.cost,0);
  if(s.cash<total)return warn(t('lowCash'),true);
  for(const it of x.missing){
   if(it.type==='worker')api.hire('worker');else api.hireStationOperator(it.type,it.key);
  }
  warn(t('teamReady'));return;
 }
 if(name==='upgrade'){
  const r=x.rec;if(!r)return warn(t('idle'));
  if(s.cash<r.cost)return warn(t('lowCash'),true);
  if(r.type==='worker')api.hire('worker');
  else if(r.type==='rack')api.upgradeRack(r.key);
  else if(r.type==='lift')api.buyRobot('lift');
  warn(t('inProgress'));return;
 }
 if(name==='viewStorage'||name==='viewOrders'||name==='viewTeam'||name==='viewUpgrades'){
  const section=name==='viewStorage'?'storage':name==='viewOrders'?'dispatch':'fleet';
  MODE()?.openAction?.(section);document.querySelector(`.tabs [data-tab="${section}"]`)?.click();
  return;
 }
 }catch(err){console.error('Beginner action failed',err);warn(String(err.message||err),true);}
 finally{last='';render();}
}
function render(){const root=$('dlBeginnerInner'),x=summary();if(!root||!x)return;
 const s=x.s,detailSig=[language(),s.day,Math.floor(s.time/5),s.running,s.autoReceiving,s.cash,s.trucks.length,s.boxes.length,s.orders.length,s.agents.length,x.sorted,x.transit,x.st.occupied,x.st.planned,x.usable,x.offer?.id,x.rec?.type,message].join('|');
 if(last===detailSig)return;last=detailSig;
 const truckStatus=x.nextTruck?t('fee')+': '+CASH(1100)+' · '+esc(x.nextTruck.supplier):s.trucks.length?t('dockFull'):t('noTrucks');
 const truckButtons=x.nextTruck?button('receive',t('book')+' · '+CASH(1100)):button('viewStorage',t('try'),{secondary:true});
 const shelfDetail=!s.autoReceiving?t('storageManual'):x.sorted?`${x.sorted} ${t('storageReady')}`:x.transit?t('storageAutomatic'):t('storageWait');
 const shelfButton=!s.autoReceiving?button('auto',t('autoOn')):x.sorted?button('assign',t('assign')):button('viewStorage',t('viewStorage'),{secondary:true});
 const orderInfo=x.offer?`${x.offer.qty} · ${CASH(x.offer.fee)} · ${t('orderBusy')}: ${x.activeOrders}`:t('orderNone');
 const orderButton=(x.offer||x.usable>=10)?button('order',t('orderTake')):button('viewOrders',t('try'),{secondary:true});
 const staffCost=x.missing.reduce((a,b)=>a+b.cost,0),staffInfo=x.missing.length?`${x.missing.map(m=>m.type==='worker'?t('handler'):t(m.type)).join(', ')} · ${CASH(staffCost)}`:`${x.handlers} ${t('handler')} · ${t('teamGood')}`;
 const staffButtons=x.missing.length?button('staff',t('teamHiring')+' · '+CASH(staffCost)):button('viewTeam',t('teamView'),{secondary:true});
 const recommended=x.rec,upgInfo=recommended?(recommended.type==='worker'?t('upgWorker'):recommended.type==='rack'?t('upgRack'):t('upgLift')):t('upgReady');
 const recLabel=recommended?(recommended.type==='worker'?t('hireWorker'):recommended.type==='rack'?t('upgradeRack'):t('buyLift')):'';
 root.innerHTML=`<div class="dlb-heading"><div><strong>${t('title')} <span>v2.0.6</span></strong><p>${t('caption')}</p></div><div class="dlb-topcontrols">${!s.running?button('start',t('run')):`<span class="dlb-live">● ${t('running')}</span>`}<small>${t('saved')}</small></div></div>
 <div class="dlb-grid">${card('receive',truckStatus,`${(s.deliveries||[]).filter(d=>!d.paid).length} ${t('queued')}`,truckButtons,'01')}${card('shelves',shelfDetail,`${x.stored} ${t('stored')} · ${x.transit} ${t('waiting')}`,shelfButton,'02')}${card('orders',orderInfo,`${x.usable} ${t('ready')} · ${x.activeOrders} ${t('orderBusy')}`,orderButton,'03')}${card('staff',x.missing.length?t('teamMissing'):t('teamReady'),staffInfo,staffButtons,'04')}</div>
 <div class="dlb-upgrade"><div><b>${t('upgrade')}</b><p>${esc(upgInfo)} <small>${t('manual')}</small></p></div>${recommended?button('upgrade',recLabel+' · '+CASH(recommended.cost)):button('viewUpgrades',t('teamView'),{secondary:true})}</div>
 ${message?`<p class="dlb-notice${messageIsError?' error':''}" role="status">${esc(message)}</p>`:''}`;
}
function init(){const board=$('dlBeginnerBoard');if(!board)return;
 board.addEventListener('click',e=>{const el=e.target.closest('[data-beginner-action]');if(el&&!el.disabled)action(el.dataset.beginnerAction);});
 // Only refresh this small dashboard when something actually changes.
 setInterval(()=>{if(!MODE()?.isSimple?.())return;render();},1500);
 document.addEventListener('click',e=>{if(e.target.closest('[data-locale]')){last='';setTimeout(render,0);}});
 $('languageSelect')?.addEventListener('change',()=>{last='';setTimeout(render,0)});
 render();
}
window.DocklineBeginner={summary,action,render,t};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

