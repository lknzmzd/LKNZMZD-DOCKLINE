
/* Dockline v6.13.0 — integrated customer contracts and transport fleet.
 * Existing order, picker, packer, outbound truck, payroll and late-penalty engines are authoritative.
 * Contract board is stored inside HQ save payload; no secondary browser storage or backend.
 */
(()=>{
 'use strict';
 const Q=()=>window.DocklineQA, HOUR=300,DAY=7200;
 const TRANSPORT_TEXT={en:{deliver:'Customer delivery',due:'Delivery due',truck:'Assigned vehicle & driver',unavailable:'Hire driver / purchase a suitable truck',travel:'On the road',waiting:'Awaiting assigned truck',paid:'Paid upon delivery'},de:{deliver:'Kundenlieferung',due:'Lieferfrist',truck:'Zugewiesener Lkw und Fahrer',unavailable:'Fahrer einstellen oder geeigneten Lkw kaufen',travel:'Unterwegs',waiting:'Wartet auf zugewiesenen Lkw',paid:'Zahlung nach Zustellung'},pl:{deliver:'Dostawa do klienta',due:'Termin dostawy',truck:'Przypisany pojazd i kierowca',unavailable:'Zatrudnij kierowcę lub kup odpowiedni pojazd',travel:'W trasie',waiting:'Oczekuje na przypisany pojazd',paid:'Płatność po dostawie'},az:{deliver:'Müştəriyə çatdırılma',due:'Çatdırılma vaxtı',truck:'Təyin olunmuş maşın və sürücü',unavailable:'Sürücü götür və ya uyğun maşın al',travel:'Yoldadır',waiting:'Təyin edilmiş maşını gözləyir',paid:'Çatdırıldıqdan sonra ödəniş'},ru:{deliver:'Доставка клиенту',due:'Срок доставки',truck:'Назначенный грузовик и водитель',unavailable:'Наймите водителя или купите подходящий грузовик',travel:'В пути',waiting:'Ожидает назначенный грузовик',paid:'Оплата после доставки'}};
 const SKUS={APP:'Apparel',ELE:'Electronics',TOO:'Tools',HOM:'Homeware',PAR:'Spare parts',KIT:'Kitchen units',COS:'Cosmetics',MED:'Medical supplies',OFF:'Office supplies'};
 const BUYERS=[
  {name:'Northstar Retail Group',type:'standard',minRep:0,skus:['APP','HOM','KIT','COS','OFF'],base:10,pick:8,pack:16},
  {name:'Medico Health Partners',type:'priority',minRep:55,skus:['MED','COS'],base:10,pick:4,pack:8},
  {name:'Atlas Industrial Services',type:'standard',minRep:0,skus:['TOO','PAR','ELE'],base:25,pick:12,pack:24},
  {name:'Bluebay Commerce',type:'standard',minRep:0,skus:['ELE','OFF','APP'],base:10,pick:8,pack:16},
  {name:'Metro Express Distribution',type:'priority',minRep:60,skus:['HOM','KIT','OFF'],base:25,pick:6,pack:12},
  {name:'Eurotech Enterprise',type:'enterprise',minRep:72,skus:['ELE','MED','PAR','TOO'],base:50,pick:12,pack:24},
 ];
 const LANG={
  en:{contracts:'Contracts',commercial:'Commercial operations',heading:'Customer contracts',intro:'Accept customer contracts and complete real warehouse picking, packing and outbound loading. Customers pay only after physical dispatch.',reputation:'Reputation',active:'Active',fulfilled:'Fulfilled',offers:'Available contracts',activeTitle:'Active contracts',history:'Contract history',required:'Required stock',ready:'Available',missing:'Missing',at:'Warehouse',deadline:'Deadlines',pickup:'Pick',pack:'Pack',payment:'Payout',accept:'Accept contract',locked:'Requires reputation',expired:'Offer expired',inProgress:'In progress',shipment:'Dispatched',overdue:'Overdue',breached:'Contract breached',finished:'Fulfilled',late:'Completed late',stock:'Not enough physically stored, unreserved inventory at this warehouse.',site:'Select a warehouse that can fulfill every SKU.',wait:'Finish warehouse picking, packing, and outbound loading.',new:'New offers arrive each game day. Offers expire after two game days.',none:'No active contracts yet.',noHistory:'No completed contracts yet.',reputationLevel:['Developing','Reliable','Trusted','Premier'],select:'Fulfillment warehouse',bonus:'On-time contract bonus',failed:'Expired offers do not charge money. Accepted orders retain the existing 5% picking / 8% packing late penalties.',units:'units',hours:'h',status:'Status',success:'Contract accepted and physical picking assigned.',risk:'Late deadlines reduce reputation and charge the existing order penalties.',noWarehouse:'Build a warehouse and stock its shelves to accept contracts.',pending:'Pending',inbound:'Inbound inventory does not count as available stock.'},
  de:{contracts:'Verträge',commercial:'Geschäftsbetrieb',heading:'Kundenverträge',intro:'Nimm Kundenverträge an und führe das echte Kommissionieren, Packen und Verladen im Lager aus. Kunden zahlen erst nach dem Versand.',reputation:'Ruf',active:'Aktiv',fulfilled:'Abgeschlossen',offers:'Verfügbare Verträge',activeTitle:'Aktive Verträge',history:'Vertragshistorie',required:'Benötigter Bestand',ready:'Verfügbar',missing:'Fehlt',at:'Lager',deadline:'Fristen',pickup:'Kommissionieren',pack:'Packen',payment:'Vergütung',accept:'Vertrag annehmen',locked:'Benötigter Ruf',expired:'Angebot abgelaufen',inProgress:'In Bearbeitung',shipment:'Versendet',overdue:'Überfällig',breached:'Vertragsbruch',finished:'Erfüllt',late:'Verspätet abgeschlossen',stock:'Nicht genügend physisch eingelagert und nicht reservierter Bestand in diesem Lager.',site:'Wähle ein Lager, das alle Artikel liefern kann.',wait:'Kommissionieren, Packen und Verladen im Lager abschließen.',new:'Neue Angebote kommen an jedem Spieltag. Angebote verfallen nach zwei Spieltagen.',none:'Noch keine aktiven Verträge.',noHistory:'Noch keine abgeschlossenen Verträge.',reputationLevel:['Im Aufbau','Zuverlässig','Vertrauenswürdig','Erstklassig'],select:'Auftragslager',bonus:'Bonus für pünktlichen Vertrag',failed:'Abgelaufene Angebote kosten nichts. Für angenommene Aufträge gelten weiterhin 5 % Kommissionier- und 8 % Packstrafe.',units:'Stk.',hours:'Std.',status:'Status',success:'Vertrag angenommen und physische Kommissionierung zugewiesen.',risk:'Verspätete Fristen verringern den Ruf und verursachen die bestehenden Vertragsstrafen.',noWarehouse:'Baue ein Lager und befülle seine Regale, um Verträge anzunehmen.',pending:'Wartend',inbound:'Eingehender Bestand zählt nicht als verfügbar.'},
  pl:{contracts:'Kontrakty',commercial:'Działalność handlowa',heading:'Kontrakty z klientami',intro:'Przyjmuj kontrakty i wykonuj rzeczywistą kompletację, pakowanie oraz załadunek. Klienci płacą dopiero po fizycznej wysyłce.',reputation:'Reputacja',active:'Aktywne',fulfilled:'Wykonane',offers:'Dostępne kontrakty',activeTitle:'Aktywne kontrakty',history:'Historia kontraktów',required:'Wymagany zapas',ready:'Dostępne',missing:'Brakuje',at:'Magazyn',deadline:'Terminy',pickup:'Kompletacja',pack:'Pakowanie',payment:'Wypłata',accept:'Przyjmij kontrakt',locked:'Wymagana reputacja',expired:'Oferta wygasła',inProgress:'W trakcie',shipment:'Wysłano',overdue:'Po terminie',breached:'Naruszenie kontraktu',finished:'Wykonano',late:'Zakończono po terminie',stock:'Za mało fizycznie składowanego, niezarezerwowanego towaru w tym magazynie.',site:'Wybierz magazyn mogący zrealizować wszystkie produkty.',wait:'Ukończ kompletację, pakowanie i załadunek.',new:'Nowe oferty pojawiają się każdego dnia gry. Wygasają po dwóch dniach.',none:'Brak aktywnych kontraktów.',noHistory:'Brak zrealizowanych kontraktów.',reputationLevel:['Rozwijający się','Rzetelny','Zaufany','Najlepszy'],select:'Magazyn realizacji',bonus:'Premia za terminowy kontrakt',failed:'Wygasłe oferty nie kosztują. Za przyjęte zamówienia obowiązują kary 5% za kompletację i 8% za pakowanie.',units:'szt.',hours:'godz.',status:'Stan',success:'Kontrakt przyjęty, zadania kompletacji przydzielone.',risk:'Opóźnienia obniżają reputację i powodują istniejące kary.',noWarehouse:'Zbuduj magazyn i zapełnij półki, aby przyjmować kontrakty.',pending:'Oczekuje',inbound:'Towar przychodzący nie jest jeszcze dostępny.'},
  az:{contracts:'Müqavilələr',commercial:'Ticarət əməliyyatları',heading:'Müştəri müqavilələri',intro:'Müqavilələri qəbul et, anbarda real toplama, qablaşdırma və çıxış yükləməsini tamamla. Müştəri yalnız fiziki göndərişdən sonra ödəyir.',reputation:'Nüfuz',active:'Aktiv',fulfilled:'Tamamlanmış',offers:'Mövcud müqavilələr',activeTitle:'Aktiv müqavilələr',history:'Müqavilə tarixçəsi',required:'Lazım olan ehtiyat',ready:'Mövcud',missing:'Çatışmır',at:'Anbar',deadline:'Son tarixlər',pickup:'Toplama',pack:'Qablaşdırma',payment:'Ödəniş',accept:'Müqaviləni qəbul et',locked:'Tələb olunan nüfuz',expired:'Təklifin vaxtı bitib',inProgress:'İcra olunur',shipment:'Göndərildi',overdue:'Gecikib',breached:'Müqavilə pozulub',finished:'Tamamlandı',late:'Gec tamamlandı',stock:'Bu anbarda fiziki saxlanılan və rezerv edilməmiş məhsul kifayət etmir.',site:'Bütün məhsulları yerinə yetirə bilən anbar seç.',wait:'Anbarda toplama, qablaşdırma və çıxış yükləməsini bitir.',new:'Hər oyun günü yeni təkliflər gəlir. Təkliflər iki oyun günündən sonra bitir.',none:'Hələ aktiv müqavilə yoxdur.',noHistory:'Hələ tamamlanmış müqavilə yoxdur.',reputationLevel:['İnkişaf edən','Etibarlı','Güvənilən','Lider'],select:'İcra edən anbar',bonus:'Vaxtında müqavilə bonusu',failed:'Müddəti bitmiş təkliflər pul tutmur. Qəbul edilmiş sifarişlərdə mövcud 5% toplama və 8% qablaşdırma cərimələri qalır.',units:'ədəd',hours:'saat',status:'Vəziyyət',success:'Müqavilə qəbul edildi və fiziki toplama işləri təyin olundu.',risk:'Gecikmə nüfuzu azaldır və mövcud cərimələri tətbiq edir.',noWarehouse:'Müqavilə üçün anbar tik və rəflərinə məhsul yerləşdir.',pending:'Gözləyir',inbound:'Gələn məhsul mövcud ehtiyat sayılmır.'},
  ru:{contracts:'Контракты',commercial:'Коммерческие операции',heading:'Контракты с клиентами',intro:'Принимайте контракты и выполняйте настоящую комплектацию, упаковку и погрузку. Клиент платит только после физической отгрузки.',reputation:'Репутация',active:'Активные',fulfilled:'Выполнено',offers:'Доступные контракты',activeTitle:'Активные контракты',history:'История контрактов',required:'Необходимый запас',ready:'Доступно',missing:'Не хватает',at:'Склад',deadline:'Сроки',pickup:'Комплектация',pack:'Упаковка',payment:'Выплата',accept:'Принять контракт',locked:'Требуется репутация',expired:'Предложение истекло',inProgress:'Выполняется',shipment:'Отправлено',overdue:'Просрочено',breached:'Контракт нарушен',finished:'Выполнен',late:'Выполнен с опозданием',stock:'Недостаточно физически размещённых, незарезервированных товаров на этом складе.',site:'Выберите склад с достаточным запасом всех товаров.',wait:'Завершите комплектацию, упаковку и погрузку на складе.',new:'Новые предложения появляются каждый игровой день. Предложения действуют два игровых дня.',none:'Пока нет активных контрактов.',noHistory:'Пока нет завершённых контрактов.',reputationLevel:['Развивающийся','Надёжный','Проверенный','Лидер'],select:'Склад выполнения',bonus:'Бонус репутации за своевременный контракт',failed:'Истёкшие предложения не списывают деньги. Для принятых заказов действуют штрафы 5% за комплектацию и 8% за упаковку.',units:'шт.',hours:'ч',status:'Статус',success:'Контракт принят, задания на комплектацию созданы.',risk:'Просрочка снижает репутацию и вызывает существующие штрафы.',noWarehouse:'Постройте склад и заполните полки, чтобы принимать контракты.',pending:'Ожидает',inbound:'Входящие товары ещё не доступны на складе.'}
 };
 const CATALOG={
  en:{tier:{standard:'Standard',priority:'Priority',enterprise:'Enterprise'},sku:SKUS},
  de:{tier:{standard:'Standard',priority:'Priorität',enterprise:'Großauftrag'},sku:{APP:'Bekleidung',ELE:'Elektronik',TOO:'Werkzeuge',HOM:'Haushaltswaren',PAR:'Ersatzteile',KIT:'Küchenmodule',COS:'Kosmetik',MED:'Medizinbedarf',OFF:'Bürobedarf'}},
  pl:{tier:{standard:'Standard',priority:'Priorytet',enterprise:'Duży kontrakt'},sku:{APP:'Odzież',ELE:'Elektronika',TOO:'Narzędzia',HOM:'Artykuły domowe',PAR:'Części zamienne',KIT:'Meble kuchenne',COS:'Kosmetyki',MED:'Artykuły medyczne',OFF:'Artykuły biurowe'}},
  az:{tier:{standard:'Standart',priority:'Prioritet',enterprise:'Böyük müqavilə'},sku:{APP:'Geyim',ELE:'Elektronika',TOO:'Alətlər',HOM:'Ev əşyaları',PAR:'Ehtiyat hissələri',KIT:'Mətbəx modulları',COS:'Kosmetika',MED:'Tibbi ləvazimatlar',OFF:'Ofis ləvazimatları'}},
  ru:{tier:{standard:'Обычный',priority:'Срочный',enterprise:'Крупный контракт'},sku:{APP:'Одежда',ELE:'Электроника',TOO:'Инструменты',HOM:'Товары для дома',PAR:'Запчасти',KIT:'Кухонные модули',COS:'Косметика',MED:'Медицинские товары',OFF:'Офисные товары'}}
 };
 const pn={en:'en-IE',de:'de-DE',pl:'pl-PL',az:'az-AZ',ru:'ru-RU'};
 const currency=(n)=>new Intl.NumberFormat(pn[lang()],{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(n);
 const lang=()=>LANG[window.DocklineI18n?.getLanguage?.()]?window.DocklineI18n.getLanguage():'en';
 const T=(key)=>LANG[lang()][key];
 const tierName=k=>CATALOG[lang()].tier[k]||k;
 const skuName=k=>CATALOG[lang()].sku[k]||k;
 const root=document.getElementById('contractsPane'),body=document.getElementById('contractsBoard');
 const $=id=>document.getElementById(id);
 if(!root||!body)return;
 let lastSignature='',lastSite=0,toastUntil=0,pendingError='',didMount=false;
 function hq(){return Q()?.siteState?.(1);}
 function now(){const s=Q()?.state();return (s.day-1)*DAY+s.time;}
 function board(){
  const base=hq();if(!base)return null;
  if(!base.contracts||base.contracts.version!==1){base.contracts={version:1,offers:[],active:[],history:[],nextId:1,lastOfferDay:0,seed:0x5c12d0ab,completed:0,breached:0};}
  const b=base.contracts;
  for(const k of ['offers','active','history'])if(!Array.isArray(b[k]))b[k]=[];
  if(!Number.isInteger(b.nextId)||b.nextId<1)b.nextId=1;
  return b;
 }
 function nextSeed(b){let x=b.seed|0; x^=x<<13; x^=x>>>17; x^=x<<5; b.seed=x>>>0;return b.seed/4294967296;}
 function warehouses(){return (Q()?.state().world?.sites||[]).filter(s=>s.constructed&&['warehouse','packing'].includes(s.type)&&Q().siteState(s.id));}
 function stockFor(id){const state=Q().siteState(id),stock={};for(const b of state?.boxes||[]){if(b.status==='stored'&&!b.unknown&&!b.isPickPackage&&!b.orderId)stock[b.sku]=(stock[b.sku]||0)+(b.qty||0);}return stock;}
 function fit(stock,lines){return lines.every(l=>(stock[l.sku]||0)>=l.qty);}
 function inventory(){const stocks=warehouses().map(s=>stockFor(s.id));const total={};for(const stock of stocks)for(const [sku,qty] of Object.entries(stock))total[sku]=(total[sku]||0)+qty;return total;}
 function makeOffer(b,buyer,day,index){
  const available=inventory(),have=Object.keys(available).filter(k=>available[k]>0&&buyer.skus.includes(k));
  const initial=have.length?have:buyer.skus;
  const chosen=[...initial].sort((a,c)=>(available[c]||0)-(available[a]||0));
  // Keep every contract possible to fulfill from one actual warehouse; do not sell fictional inventory.
  const capable=warehouses().map(s=>stockFor(s.id));
  const canAny=capable.some(st=>chosen[0]&&(st[chosen[0]]||0)>=2);
  const variety=canAny&&index%3===2&&chosen.length>1?2:1;
  const skus=chosen.slice(0,variety);
  const size=buyer.base;
  const lines=skus.map((sku,i)=>({sku,qty:i===0?size-(variety-1)*Math.max(2,Math.floor(size*.25)):Math.max(2,Math.floor(size*.25))}));
  const tier=buyer.type,mult=tier==='enterprise'?1500:tier==='priority'?1280:1010;
  const payout=Math.round(size*mult+variety*650);
  return {id:b.nextId++,buyer:buyer.name,tier,minRep:buyer.minRep,lines,qty:size,payout,pickHours:buyer.pick,packHours:buyer.pack,deliveryHours:buyer.pack+8,deliverySiteId:9001+index%3,createdDay:day,expiresDay:day+2};
 }
 function ensureOffers(){
  const b=board(),s=Q()?.state();if(!b||!s)return;
  const day=s.day;
  if(day<=b.lastOfferDay)return;
  b.offers=b.offers.filter(o=>o.expiresDay>day);
  const count=6;
  for(let i=0;i<count;i++){
   const buyer=BUYERS[(i+day-1)%BUYERS.length];
   b.offers.push(makeOffer(b,buyer,day,i));
  }
  if(b.offers.length>18)b.offers=b.offers.slice(-18);
  b.lastOfferDay=day;
  Q().persist();
 }
 function findOrder(contract){return Q()?.siteState(contract.siteId)?.orders?.find(o=>o.id===contract.orderId&&o.contractId===contract.id);}
 function tick(){
  const b=board();if(!b)return;
  ensureOffers();const time=now();let changed=false;
  for(const c of b.active){
   const order=findOrder(c);if(!order)continue;
   const newShipped=Math.min(order.qty,order.shipped||0);
   const latePick=Boolean(order.pickPenaltyCharged),latePack=Boolean(order.packPenaltyCharged);
   if(newShipped!==c.shipped||c.pickLate!==latePick||c.packLate!==latePack){c.shipped=newShipped;c.pickLate=latePick;c.packLate=latePack;changed=true;}
   if(newShipped>=order.qty&&!c.completedAt&&!c.deliveryRequired){
    c.completedAt=time;c.status=latePick||latePack||time>order.packDeadlineAt?'late':'fulfilled';
    c.credited=order.fee; // The core engine has already credited cash. Do NOT pay again.
    if(c.status==='fulfilled'){
      const site=Q().state();site.rep=Math.min(100,site.rep+2);
      for(const lot of warehouses()){const local=Q().siteState(lot.id);if(local)local.rep=site.rep;}
      c.reputationBonus=2;
    }else c.reputationBonus=0;
    b.history.unshift({...c});b.active=b.active.filter(x=>x.id!==c.id);b.completed++;changed=true;continue;
   }
   if(time>order.packDeadlineAt&&!c.breachApplied&&!c.deliveryRequired){c.status='overdue';changed=true;}
   if(c.deliveryRequired&&newShipped>=order.qty&&!c.completedAt&&!['in_transit','transport_late','breached'].includes(c.status)){c.status='in_transit';changed=true;}
   if(c.deliveryRequired&&time>c.deliveryDeadlineAt&&!c.deliveryPenaltyCharged&&!c.completedAt){
     const fine=Math.max(100,Math.round(c.payout*.06));const st=Q().state();st.cash-=fine;st.expenses+=fine;st.rep=Math.max(0,st.rep-2);
     for(const lot of warehouses())Q().siteState(lot.id).rep=st.rep;
     c.deliveryPenaltyCharged=true;c.deliveryPenalty=fine;c.status='transport_late';changed=true;
   }
   if(time>Math.max(order.packDeadlineAt,c.deliveryDeadlineAt||0)+DAY&&!c.breachApplied){
    c.breachApplied=true;c.status='breached';b.breached++;
    const st=Q().state();st.rep=Math.max(0,st.rep-3);
    for(const lot of warehouses())Q().siteState(lot.id).rep=st.rep;
    changed=true;
   }
  }
  if(changed){Q().persist();renderIfOpen(true);}
 }
 function accept(id,siteId,vehicleId,bidPct){
  const b=board(),offer=b?.offers.find(x=>x.id===Number(id)),lot=warehouses().find(s=>s.id===Number(siteId));
  if(!offer||!lot)return {ok:false,error:T('site')};
  if(Q().state().day>=offer.expiresDay)return {ok:false,error:T('expired')};
  if(Q().state().rep<offer.minRep)return {ok:false,error:T('locked')+' '+offer.minRep};
  if(!fit(stockFor(lot.id),offer.lines))return {ok:false,error:T('stock')};
  const deliveryRequired=!!offer.deliverySiteId;const chosenVehicle=Number(vehicleId||1);
  if(deliveryRequired){const v=window.DocklineWorld?.read()?.fleet?.vehicles?.find(v=>v.id===chosenVehicle),f=window.DocklineWorld?.read()?.fleet;
   if(!v||!f||!f.drivers.some(d=>d.id===v.driverId&&d.vehicleId===v.id)||v.routeFrom&&v.routeFrom!==lot.id||v.routeTo&&v.routeTo!==offer.deliverySiteId||({van:25,box:60,semi:120}[v.kind]||0)<offer.qty)return {ok:false,error:'Assign a driver to a truck with enough capacity and a compatible route.'};
  }
  // Do not create orders or reserve inventory when a rival beats our tender.
  const competition=window.DocklineCompetition;
  const tender=competition?.quote(offer,bidPct??competition?.state()?.pricingPolicy??100);
  if(tender&&!tender.win){const failure=competition.bidResult(offer,tender.pct);b.offers=b.offers.filter(o=>o.id!==offer.id);Q().persist();renderIfOpen(true);return failure;}
  const agreedPayout=tender?.playerPayout??offer.payout;
  let orderId=null;
  const result=Q().withSite(lot.id,()=>{
   const s=Q().state();
   const o={id:s.nextId++,lines:offer.lines.map(l=>({...l})),qty:offer.qty,shipped:0,fee:agreedPayout,due:s.day+4,pickHours:offer.pickHours,packHours:offer.packHours,contractId:offer.id,contractDeliverySiteId:offer.deliverySiteId||null,contractVehicleId:deliveryRequired?chosenVehicle:null,contractSourceSiteId:lot.id};
   s.outOffers.push(o);
   Q().takeOrder(o.id);
   const accepted=s.orders.find(x=>x.id===o.id&&x.contractId===offer.id);
   if(accepted)return {ok:true,id:o.id,acceptedAt:accepted.acceptedAt,pickDeadlineAt:accepted.pickDeadlineAt,packDeadlineAt:accepted.packDeadlineAt};
   s.outOffers=s.outOffers.filter(x=>x.id!==o.id);return {ok:false,error:T('stock')};
  });
  if(!result?.ok)return result||{ok:false,error:T('site')};
  const c={id:offer.id,buyer:offer.buyer,tier:offer.tier,siteId:lot.id,orderId:result.id,qty:offer.qty,lines:offer.lines.map(l=>({...l})),payout:agreedPayout,bidPct:tender?.pct??100,acceptedAt:result.acceptedAt,pickDeadlineAt:result.pickDeadlineAt,packDeadlineAt:result.packDeadlineAt,shipped:0,credited:0,status:'active',pickLate:false,packLate:false,breachApplied:false,deliveryRequired,deliverySiteId:offer.deliverySiteId||null,vehicleId:deliveryRequired?chosenVehicle:null,deliveryDeadlineAt:result.acceptedAt+(offer.deliveryHours||offer.packHours+8)*HOUR,deliveryPenaltyCharged:false,deliveryPenalty:0};
  b.active.push(c);b.offers=b.offers.filter(x=>x.id!==id);if(tender)competition.bidResult(offer,tender.pct);
  Q().persist();renderIfOpen(true);
  return {ok:true,contractId:c.id,orderId:c.orderId};
 }
 function finalizeDelivery(id,shipment){
  const b=board(),c=b?.active.find(x=>x.id===Number(id));if(!c||!c.deliveryRequired)return false;
  if(c.completedAt)return false;
  if(!shipment||!shipment.customerDelivery||shipment.to!==c.deliverySiteId||shipment.qty!==c.qty||shipment.preferredVehicleId!==c.vehicleId)return false;
  const order=findOrder(c);if(!order||order.shipped<order.qty)return false;
  const state=Q().state(),time=now();c.completedAt=time;c.shipmentId=shipment.id;
  c.status=c.pickLate||c.packLate||c.deliveryPenaltyCharged||time>c.deliveryDeadlineAt?'late':'fulfilled';
  c.credited=c.payout;state.cash+=c.payout;state.earned+=c.payout;const transportAllocation=Math.round(c.payout*.18*100)/100;window.DocklineFinance?.tagRevenue(c.payout-transportAllocation,c.sourceSiteId||1,'warehouse.contract','Customer handling portion (82%)');window.DocklineFinance?.tagRevenue(transportAllocation,0,'fleet.customer_revenue','Customer delivery portion (18%)');
  if(c.status==='fulfilled'){state.rep=Math.min(100,state.rep+2);c.reputationBonus=2;for(const lot of warehouses())Q().siteState(lot.id).rep=state.rep;}else c.reputationBonus=0;
  b.history.unshift({...c});b.active=b.active.filter(x=>x.id!==c.id);b.completed++;
  Q().persist();lastSignature='';renderIfOpen(true);return true;
 }
 const timeDisplay=(time)=>{const d=Math.floor(time/DAY)+1,h=Math.floor((time%DAY)/HOUR),m=Math.floor((time%HOUR)/HOUR*60);return `${d} · ${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;};
 function updateHeading(){
  const copy={en:'Accept contracts, assign a truck and driver, then pick, pack and load. Customer payment arrives only after delivery.',de:'Verträge annehmen, Lkw und Fahrer zuweisen, dann kommissionieren, verpacken und beladen. Zahlung erst nach Zustellung.',pl:'Przyjmuj kontrakty, przypisz ciężarówkę i kierowcę, następnie kompletuj, pakuj i ładuj. Zapłata dopiero po dostawie.',az:'Müqavilə qəbul et, maşın və sürücü təyin et, sonra topla, qablaşdır və yüklə. Ödəniş yalnız çatdırılmadan sonra.',ru:'Принимайте контракты, назначайте грузовик и водителя, затем комплектуйте, упаковывайте и грузите. Оплата только после доставки.'};
  $('contractsEyebrow').textContent=T('commercial');$('contractsTitle').textContent=T('heading');$('contractsDescription').textContent=copy[lang()];
  const btn=document.querySelector('[data-tab="contracts"]');if(btn)btn.textContent=T('contracts');
  const open=$('contractsOpen');if(open)open.textContent='📋 '+T('contracts');
 }
 function availableHtml(offer,selectedId,selectedStock,selectedVehicleId,selectedBidPct){
  const isLocked=Q().state().rep<offer.minRep;
  const lines=offer.lines.map(l=>`<div class="contract-line"><span>${l.qty} × ${skuName(l.sku)} <small>(${l.sku})</small></span><span>${T('ready')}: ${selectedStock[l.sku]||0}${(selectedStock[l.sku]||0)<l.qty?` · ${T('missing')}: ${l.qty-(selectedStock[l.sku]||0)}`:''}</span></div>`).join('');
  const warehousesList=warehouses();
  const options=warehousesList.map(lot=>`<option value="${lot.id}" ${lot.id===selectedId?'selected':''}>${lot.name}</option>`).join('');
  const ready=fit(selectedStock,offer.lines);
  const f=window.DocklineWorld?.read()?.fleet;const vehicles=(f?.vehicles||[]).filter(v=>!!f?.drivers.find(d=>d.id===v.driverId&&d.vehicleId===v.id)&&({van:25,box:60,semi:120}[v.kind]||0)>=offer.qty);
  const vehicleOptions=vehicles.map(v=>`<option value="${v.id}" ${selectedVehicleId===v.id?'selected':''}>🚚 ${v.label} · ${({van:25,box:60,semi:120})[v.kind]} units</option>`).join('');
  const policy=window.DocklineCompetition?.state()?.pricingPolicy??100;
  const quote=window.DocklineCompetition?.quote(offer,selectedBidPct??policy);
  const tenderUI=quote?`<div class="contract-line"><span>⚔ Competitive tender</span><strong>${quote.win?'Winning quote':'Rival ahead'} · ${currency(quote.playerPayout)}</strong></div><label class="contract-vehicle-label">Your bid price<select data-contract-bid="${offer.id}">${[75,80,85,90,95,100,105,110,115,120,125].map(pct=>`<option value="${pct}" ${pct===quote.pct?'selected':''}>${pct}% · ${currency(Math.round(offer.payout*pct/100))}</option>`).join('')}</select></label><p class="hint">${quote.rival?`Top rival: ${quote.rival.name} (${quote.rival.pricePct}%). `:''}Score: you ${quote.score}, rival ${quote.rival?.score??'none'}. Lower price helps you win but reduces payment.</p>`:'';
  return `<article class="contract-card" data-contract="${offer.id}"><div class="row"><strong>${offer.buyer}</strong><span class="contract-tier ${offer.tier}">${tierName(offer.tier)}</span></div><div class="contract-line"><span>${T('payment')}</span><strong>${currency(offer.payout)}</strong></div><div class="contract-line"><span>${T('deadline')}</span><strong>${T('pickup')}: ${offer.pickHours}${T('hours')} · ${T('pack')}: ${offer.packHours}${T('hours')}</strong></div><div class="contract-line"><span>${T('required')}</span><span>${offer.qty} ${T('units')}</span></div>${lines}${tenderUI}${offer.deliverySiteId?`<div class="contract-line"><span>${TRANSPORT_TEXT[lang()].deliver} · ${window.DocklineWorld?.customerDepots?.().find(d=>d.id===offer.deliverySiteId)?.name||offer.deliverySiteId}</span><strong>${TRANSPORT_TEXT[lang()].due}: ${offer.deliveryHours}${T('hours')} · 6%</strong></div><label class="contract-vehicle-label">${TRANSPORT_TEXT[lang()].truck}<select data-contract-vehicle="${offer.id}" aria-label="${TRANSPORT_TEXT[lang()].truck}">${vehicleOptions||`<option value="">${TRANSPORT_TEXT[lang()].unavailable}</option>`}</select></label>`:''}<div class="contract-actions"><label style="flex:1;min-width:115px">${T('select')}<select data-site-select="${offer.id}" aria-label="${T('select')}">${options}</select></label><button type="button" class="primary" data-accept-contract="${offer.id}" ${isLocked||!ready||offer.deliverySiteId&&!vehicles.length?'disabled':''}>${isLocked?`${T('locked')}: ${offer.minRep}`:T('accept')}</button></div>${!ready?`<p class="contract-status bad">${T('stock')}</p>`:''}</article>`;
 }
 function activeHtml(c){
  const o=findOrder(c),pct=o?Math.round(100*Math.min(1,(o.shipped||0)/o.qty)):0;
  const status=c.status==='breached'?T('breached'):c.deliveryPenaltyCharged||c.status==='overdue'?T('overdue'):T('inProgress');
  const sh=window.DocklineWorld?.read()?.shipments?.find(x=>x.customerContractId===c.id);
  const fleetText=c.deliveryRequired?`<div class="contract-line"><span>🚚 ${TRANSPORT_TEXT[lang()].deliver} · #${c.vehicleId}</span><strong>${sh?.status==='transit'?TRANSPORT_TEXT[lang()].travel:sh?.status==='waiting_vehicle'||!sh?TRANSPORT_TEXT[lang()].waiting:sh?.status||''}</strong></div><p class="hint">${TRANSPORT_TEXT[lang()].due}: ${timeDisplay(c.deliveryDeadlineAt)} · ${c.deliveryPenaltyCharged?'6% '+T('overdue'):TRANSPORT_TEXT[lang()].paid}</p>`:'';
  return `<article class="contract-card"><div class="row"><strong>#${c.id} · ${c.buyer}</strong><span class="contract-tier ${c.tier}">${tierName(c.tier)}</span></div><div class="contract-line"><span>${T('at')} #${c.siteId} · ${T('payment')}</span><strong>${currency(c.payout)}</strong></div><div class="contract-line"><span>${T('pickup')}: ${timeDisplay(c.pickDeadlineAt)}</span><span>${T('pack')}: ${timeDisplay(c.packDeadlineAt)}</span></div><div class="contract-progress"><span style="width:${pct}%"></span></div><div class="contract-line"><span>${T('shipment')}: ${c.shipped}/${c.qty}</span><strong>${status}</strong></div>${fleetText}${c.pickLate||c.packLate?`<div class="contract-status bad">${T('overdue')} · ${c.pickLate?'5% '+T('pickup'):''} ${c.packLate?'8% '+T('pack'):''}</div>`:''}<p class="contract-status">${T('wait')}</p></article>`;
 }
 function historyHtml(c){return `<div class="contract-line"><span>#${c.id} · ${c.buyer}</span><strong>${currency(c.credited)}</strong></div><div class="contract-line"><small>${c.status==='late'?T('late'):T('finished')} · ${T('reputation')}: +${c.reputationBonus||0}</small><small>#${c.siteId}</small></div>`;}
 function render(force=false){
  const b=board();if(!b)return;
  ensureOffers();updateHeading();
  const siteIds=warehouses(),defaultSite=siteIds.some(s=>s.id===Q().currentSiteId())?Q().currentSiteId():1;
  const selectedById={},selectedVehicleById={},selectedBidById={};for(const offer of b.offers){const prev=root.querySelector(`[data-site-select="${offer.id}"]`);selectedById[offer.id]=prev?+prev.value:defaultSite;const truck=root.querySelector(`[data-contract-vehicle="${offer.id}"]`);selectedVehicleById[offer.id]=truck?+truck.value:1;const bid=root.querySelector(`[data-contract-bid="${offer.id}"]`);selectedBidById[offer.id]=bid?+bid.value:(window.DocklineCompetition?.state()?.pricingPolicy??100);}
  const current=Q().state(),availableMap={};for(const s of siteIds)availableMap[s.id]=stockFor(s.id);
  const sig=JSON.stringify([b.offers,b.active.map(x=>[x.id,x.shipped,x.status,x.pickLate,x.packLate]),b.history.map(x=>x.id),current.rep,lang(),availableMap,selectedById,selectedVehicleById,selectedBidById,window.DocklineCompetition?.state()?.lostOffers]);
  if(!force&&sig===lastSignature)return;
  lastSignature=sig;
  const rep=Math.round(current.rep),level=rep>=90?3:rep>=75?2:rep>=55?1:0;
  body.innerHTML=`<div class="contract-summary"><div class="contract-metric"><span>${T('reputation')}</span><strong>${rep}/100</strong><span>${T('reputationLevel')[level]}</span></div><div class="contract-metric"><span>${T('active')}</span><strong>${b.active.length}</strong></div><div class="contract-metric"><span>${T('fulfilled')}</span><strong>${b.completed||0}</strong></div></div><p class="hint">${T('new')} ${T('failed')}</p><button class="contract-fleet-shortcut" type="button" id="contractFleetManage">🚚 ${TRANSPORT_TEXT[lang()].truck}</button><h3 class="contract-section">${T('offers')}</h3>${!siteIds.length?`<p class="contract-empty">${T('noWarehouse')}</p>`:''}${b.offers.map(o=>availableHtml(o,selectedById[o.id],availableMap[selectedById[o.id]]||{},selectedVehicleById[o.id],selectedBidById[o.id])).join('')}<h3 class="contract-section">${T('activeTitle')}</h3>${b.active.length?b.active.map(activeHtml).join(''):`<p class="contract-empty">${T('none')}</p>`}<h3 class="contract-section">${T('history')}</h3>${b.history.length?`<div class="contract-card">${b.history.slice(0,12).map(historyHtml).join('<hr style="border:0;border-top:1px solid #345567;margin:12px 0">')}</div>`:`<p class="contract-empty">${T('noHistory')}</p>`}`;
 }
 function renderIfOpen(force=false){if(!root.classList.contains('hidden'))render(force);else updateHeading();}
 function showError(msg){pendingError=msg;let n=$('contractError');if(!n){n=document.createElement('p');n.id='contractError';n.className='contract-status bad';body.prepend(n);}n.textContent=msg;toastUntil=performance.now()+5500;}
 root.addEventListener('click',e=>{
  const btn=e.target.closest('[data-accept-contract]');if(!btn)return;
  const id=Number(btn.dataset.acceptContract),siteId=Number(root.querySelector(`[data-site-select="${id}"]`)?.value),vehicleId=Number(root.querySelector(`[data-contract-vehicle="${id}"]`)?.value),bidPct=Number(root.querySelector(`[data-contract-bid="${id}"]`)?.value||100);
  const result=accept(id,siteId,vehicleId,bidPct);
  if(!result.ok)showError(result.error);
 });
 root.addEventListener('change',e=>{if(e.target.matches('[data-site-select],[data-contract-bid]')){lastSignature='';render(true);}});
 $('contractsOpen')?.addEventListener('click',()=>{
  if(window.innerWidth<=830||matchMedia('(max-height:550px) and (pointer:coarse)').matches){document.body.classList.add('mobile-ops-open');document.body.classList.add('builder-hidden');}
  document.querySelector('[data-tab="contracts"]')?.click();render(true);
 });
 document.querySelector('[data-tab="contracts"]')?.addEventListener('click',()=>render(true));
 body.addEventListener('click',e=>{if(e.target.closest('#contractFleetManage'))window.DocklineWorld?.openFleet?.();});
 document.addEventListener('dockline:languagechange',()=>{lastSignature='';renderIfOpen(true);});
 // Periodic presentation only while the board is visible. Core simulation tick is separate.
 setInterval(()=>{if(!root.classList.contains('hidden')&&!root.contains(document.activeElement)){render();}},1300);
 window.DocklineContracts={tick,accept,board,render,finalizeDelivery,translate:T,reset:()=>{const base=hq();if(base)delete base.contracts;lastSignature='';renderIfOpen(true);},test:{stockFor,fit,makeOffer,ensureOffers,findOrder}};
 ensureOffers();updateHeading();
})();

