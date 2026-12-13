
/* Dockline v2.3.9 — beginner-safe one-click maintenance coordinator.
 * Uses native paid supplier orders and physical technician jobs. A click grants
 * consent for ONE purchase at the displayed quote and ONE later dispatch;
 * failed deliveries cannot trigger unapproved replacement purchases.
 */
(()=>{'use strict';
const Q=()=>window.DocklineQA,T=()=>window.DocklineService230,P=()=>window.DocklineParts231,E=()=>window.DocklineEquipment229,C=()=>window.DocklineChain236;
const LANG={
 en:{title:'Fix This Machine',intro:'One decision, real delivery and technician work. No instant repairs.',empty:'No broken machines. Normal preventive service remains available below.',ready:'Ready for a technician',stock:'Spare part already in stock',onOrder:'A supplier is bringing the part',missing:'Spare part missing',bay:'Receiving bay busy',unload:'Pallet unloading / staging',putaway:'Pallet moving to stockroom',full:'Stockroom full or access blocked',crew:'No available warehouse unloading crew',tech:'No free on-shift technician',route:'No walkable route for technician',funds:'Not enough cash for remaining repair work',delivery:'Supplier delivery failed — approve a replacement order',progress:'Technician physically repairing machine',handover:'Technicians transferring an unfinished job',waiting:'Waiting for parts / workers',reset:'Awaiting physical machine restart',done:'Machine is running',order:'Supplier order',labor:'Technician labor',total:'Remaining estimated cost',eta:'Restart ETA',approx:'approx.',unknown:'Unknown until blocker clears',conditional:'conditional',noQuote:'No supplier quote available right now',fix:'Fix This Machine',retry:'Review and retry',approved:'Action authorized; monitoring repair',waitingPart:'Waiting for paid delivery',currency:'in-game €',confirm:'Authorize this machine only?',charges:'Supplier parts charged once at purchase. Technician labor is charged during physical repair. No instant fix.',buyNow:'Part to purchase now',noBuy:'No new part purchase',why:'What is blocking repair?',action:'Next step',dispatch:'Assign a physical technician when ready',manual:'Check access, staffing, cash, or supplier capacity',over:'Quote or cash changed. Review and approve again.',failed:'Previous supplier order failed; no automatic repurchase.',noStaff:'Staff must be on shift, with a valid route.',description:'Real stockroom pickup, inspection, diagnosis, repair and restart.',pending:'Repair requested',ended:'Repair complete',notRunning:'Game paused — start simulation to continue',station:'Weighing station',pack:'Packing machine',conveyor:'Conveyor motor',charge:'Charging station',part:'Spare part',arrival:'Estimated supplier arrival',staffWaiting:'Waiting for free staff',zero:'No additional purchase',missingMachine:'Machine changed or was replaced',reason:'Blocked',approvedCost:'Maximum approved purchase',reconfirm:'Approval needed for another purchase',preview:'Estimate excludes any part already paid for.',simulation:'Time shown in game seconds; dock queues and staff availability can change it.'},
 de:{title:'Maschine reparieren',intro:'Eine Entscheidung, echte Lieferung und Technikerarbeit. Keine Sofortreparatur.',empty:'Keine defekten Maschinen.',ready:'Techniker kann starten',stock:'Ersatzteil im Lager',onOrder:'Ersatzteil unterwegs',missing:'Ersatzteil fehlt',bay:'Wareneingang belegt',unload:'Paletten werden entladen',putaway:'Transport ins Teilelager',full:'Teilelager voll oder Zugang versperrt',crew:'Kein Entladepersonal verfügbar',tech:'Kein Techniker in der Schicht verfügbar',route:'Kein begehbarer Technikerweg',funds:'Geld für Arbeit fehlt',delivery:'Lieferung fehlgeschlagen — neu genehmigen',progress:'Techniker repariert die Maschine',handover:'Übergabe zwischen Technikern',waiting:'Warten auf Teile / Mitarbeiter',reset:'Physischer Neustart nötig',done:'Maschine läuft',order:'Lieferantenbestellung',labor:'Technikerarbeit',total:'Verbleibende Kosten (Schätzung)',eta:'Neustart-Prognose',approx:'ca.',unknown:'Bis zur Behebung unbekannt',conditional:'unter Vorbehalt',noQuote:'Aktuell kein Lieferangebot',fix:'Maschine reparieren',retry:'Prüfen und erneut versuchen',approved:'Freigabe erteilt; Reparatur wird verfolgt',waitingPart:'Wartet auf bezahlte Lieferung',currency:'Spiel-€',confirm:'Nur diese Maschine freigeben?',charges:'Teile werden beim Einkauf einmal bezahlt; Arbeitskosten während der physischen Reparatur. Keine Sofortreparatur.',buyNow:'Jetzt benötigtes Teil',noBuy:'Kein neuer Teilekauf',why:'Warum steht die Reparatur?',action:'Nächster Schritt',dispatch:'Techniker schicken, sobald möglich',manual:'Zugang, Personal, Geld oder Lieferkapazität prüfen',over:'Angebot oder Geld geändert. Neu freigeben.',failed:'Lieferung gescheitert; kein automatischer Zweitkauf.',noStaff:'Personal benötigt aktive Schicht und freien Weg.',description:'Echte Abholung, Inspektion, Diagnose, Reparatur und Neustart.',pending:'Reparatur angefordert',ended:'Reparatur abgeschlossen',notRunning:'Simulation pausiert — starten',station:'Waage',pack:'Packmaschine',conveyor:'Fördermotor',charge:'Ladestation',part:'Ersatzteil',arrival:'Geplante Lieferzeit',staffWaiting:'Wartet auf freies Personal',zero:'Keine zusätzliche Bestellung',missingMachine:'Maschine ersetzt oder verändert',reason:'Blockiert',approvedCost:'Maximal genehmigter Kauf',reconfirm:'Neuer Kauf erfordert Zustimmung',preview:'Bereits bezahlte Teile sind nicht enthalten.',simulation:'Spielsekunden; Stau und Personalmangel verändern die Dauer.'},
 pl:{title:'Napraw tę maszynę',intro:'Jedna decyzja, rzeczywista dostawa i praca technika.',empty:'Brak zepsutych maszyn.',ready:'Gotowe dla technika',stock:'Część w magazynie',onOrder:'Część jest w dostawie',missing:'Brakuje części',bay:'Rampa zajęta',unload:'Rozładunek palet',putaway:'Odłożenie do magazynu',full:'Magazyn pełny lub zablokowany',crew:'Brak pracowników rozładunku',tech:'Brak wolnego technika na zmianie',route:'Brak dostępnej trasy',funds:'Za mało pieniędzy na robociznę',delivery:'Dostawa nieudana — wymagana zgoda',progress:'Technik fizycznie naprawia',handover:'Przekazanie między technikami',waiting:'Czeka na części / pracowników',reset:'Czeka na fizyczny restart',done:'Maszyna działa',order:'Zamówienie części',labor:'Robocizna technika',total:'Pozostały szacowany koszt',eta:'ETA uruchomienia',approx:'ok.',unknown:'Nieznane do usunięcia przeszkody',conditional:'warunkowo',noQuote:'Brak oferty dostawcy',fix:'Napraw tę maszynę',retry:'Sprawdź i ponów',approved:'Zatwierdzono; monitorowanie naprawy',waitingPart:'Czeka na opłaconą dostawę',currency:'€ w grze',confirm:'Zatwierdzić tylko tę maszynę?',charges:'Część opłacana raz, praca podczas naprawy. Bez napraw natychmiastowych.',buyNow:'Kup teraz część',noBuy:'Bez nowego zakupu',why:'Co blokuje naprawę?',action:'Następny krok',dispatch:'Przydziel technika po dostawie',manual:'Sprawdź trasę, pracowników, środki i magazyn',over:'Cena lub środki się zmieniły. Zatwierdź ponownie.',failed:'Dostawa nieudana; bez automatycznego ponownego zakupu.',noStaff:'Pracownik musi mieć zmianę i trasę.',description:'Fizyczny odbiór, kontrola, diagnoza, naprawa i restart.',pending:'Naprawa zamówiona',ended:'Naprawa zakończona',notRunning:'Gra wstrzymana — uruchom symulację',station:'Waga',pack:'Pakowarka',conveyor:'Silnik taśmy',charge:'Ładowarka',part:'Część',arrival:'Szacowany przyjazd',staffWaiting:'Oczekuje na personel',zero:'Bez dodatkowego zakupu',missingMachine:'Maszyna zmieniona lub wymieniona',reason:'Przeszkoda',approvedCost:'Zatwierdzony limit zakupu',reconfirm:'Nowy zakup wymaga zgody',preview:'Nie obejmuje już opłaconych części.',simulation:'Sekundy w grze; korki i obsada zmieniają ETA.'},
 az:{title:'Bu avadanlığı təmir et',intro:'Bir qərar, real çatdırılma və texnik işi. Ani təmir yoxdur.',empty:'Nasaz avadanlıq yoxdur.',ready:'Texnik üçün hazırdır',stock:'Hissə anbardadır',onOrder:'Hissə yoldadır',missing:'Hissə çatışmır',bay:'Qəbul yeri məşğuldur',unload:'Paletlər boşaldılır',putaway:'Hissə anbara daşınır',full:'Anbar doludur və ya yol bağlıdır',crew:'Boşaltma işçisi yoxdur',tech:'Növbədə boş texnik yoxdur',route:'Texnik üçün keçid yoxdur',funds:'Təmir əmək haqqına pul çatmır',delivery:'Çatdırılma alınmadı — yenidən təsdiq',progress:'Texnik fiziki təmir edir',handover:'Texniklər işi təhvil verir',waiting:'Hissə / işçi gözləyir',reset:'Fiziki yenidən başlama gözlənir',done:'Avadanlıq işləyir',order:'Təchizatçı sifarişi',labor:'Texnik haqqı',total:'Qalan təxmini xərc',eta:'İşə düşmə vaxtı',approx:'təx.',unknown:'Əngəl aradan qalxanadək naməlum',conditional:'şərti',noQuote:'Təchizatçı təklifi yoxdur',fix:'Bu avadanlığı təmir et',retry:'Yoxla və yenidən sına',approved:'Təsdiqləndi; təmir izlənilir',waitingPart:'Ödənmiş çatdırılma gözlənir',currency:'oyun €',confirm:'Yalnız bu avadanlıq üçün təsdiqlə?',charges:'Hissə alınarkən bir dəfə ödənir, texnik haqqı fiziki təmirdə tutulur. Ani təmir yoxdur.',buyNow:'İndi alınacaq hissə',noBuy:'Yeni alış lazım deyil',why:'Təmirə nə mane olur?',action:'Növbəti addım',dispatch:'Hazır olanda texnik göndər',manual:'Yolu, işçiləri, pulu və təchizatı yoxla',over:'Qiymət və ya vəsait dəyişdi. Yenidən təsdiqlə.',failed:'Sifariş uğursuz oldu; avtomatik təkrar alış yoxdur.',noStaff:'Texnik növbədə və uyğun yolda olmalıdır.',description:'Fiziki götürmə, yoxlama, diaqnostika, təmir və işə salma.',pending:'Təmir istənib',ended:'Təmir tamamlandı',notRunning:'Oyun dayandırılıb — simulyasiyanı başlat',station:'Tərəzi',pack:'Qablaşdırma maşını',conveyor:'Konveyer motoru',charge:'Şarj stansiyası',part:'Hissə',arrival:'Təxmini çatdırılma',staffWaiting:'İşçi gözlənir',zero:'Əlavə sifariş yoxdur',missingMachine:'Avadanlıq dəyişib',reason:'Maneə',approvedCost:'Təsdiqli maksimum alış',reconfirm:'Yeni alış üçün təsdiq tələb olunur',preview:'Əvvəl ödənmiş hissə daxil deyil.',simulation:'Oyun saniyəsi; növbə və tıxac vaxtı dəyişə bilər.'},
 ru:{title:'Починить эту машину',intro:'Одно решение, настоящая доставка и работа техника.',empty:'Нет сломанных машин.',ready:'Готово для техника',stock:'Деталь есть на складе',onOrder:'Деталь в пути',missing:'Нет запасной части',bay:'Рампа занята',unload:'Разгрузка палет',putaway:'Перевозка на склад',full:'Склад заполнен или путь перекрыт',crew:'Нет грузчиков',tech:'Нет свободного техника в смене',route:'Нет доступного пути',funds:'Мало денег на ремонт',delivery:'Поставка не удалась — подтвердите повторно',progress:'Техник физически ремонтирует',handover:'Передача другому технику',waiting:'Ожидание запчастей / работников',reset:'Ожидается физический запуск',done:'Машина работает',order:'Заказ поставщику',labor:'Работа техника',total:'Остаточная стоимость (оценка)',eta:'Прогноз запуска',approx:'ок.',unknown:'Неизвестно до устранения задержки',conditional:'условно',noQuote:'Нет доступного предложения',fix:'Починить эту машину',retry:'Проверить и повторить',approved:'Одобрено; ремонт отслеживается',waitingPart:'Ожидается оплаченная доставка',currency:'игровые €',confirm:'Подтвердить только эту машину?',charges:'Деталь оплачивается один раз; работа — во время ремонта. Мгновенного ремонта нет.',buyNow:'Купить деталь сейчас',noBuy:'Без новой покупки',why:'Что задерживает ремонт?',action:'Следующий шаг',dispatch:'Назначить техника, когда всё готово',manual:'Проверьте пути, персонал, деньги и поставки',over:'Цена или средства изменились. Подтвердите снова.',failed:'Поставка сорвалась; автоматической повторной закупки нет.',noStaff:'Работник должен быть на смене и иметь путь.',description:'Забор детали, проверка, диагностика, ремонт и запуск.',pending:'Ремонт запрошен',ended:'Ремонт завершён',notRunning:'Игра остановлена — запустите симуляцию',station:'Весы',pack:'Упаковщик',conveyor:'Мотор конвейера',charge:'Зарядка',part:'Запчасть',arrival:'Оценка прибытия',staffWaiting:'Ожидание персонала',zero:'Без дополнительного заказа',missingMachine:'Машина заменена',reason:'Причина',approvedCost:'Максимальная одобренная закупка',reconfirm:'Для нового заказа нужно подтверждение',preview:'Оплаченные ранее детали не включены.',simulation:'Игровые секунды; персонал и заторы меняют сроки.'}
};
const lang=()=>window.DocklineI18n?.getLanguage?.()||'en';const w=()=>LANG[lang()]||LANG.en;
const types=['sort','pack','conveyor','charge'];const key=j=>j.key||j.type+':'+j.pos;
const active=o=>o&&!['delivered','cancelled','failed'].includes(o.state);
function db(s=Q()?.state?.()){
 if(!s)return {requests:{},history:[]};
 if(!s.maintenanceAssistant239||typeof s.maintenanceAssistant239!=='object'||Array.isArray(s.maintenanceAssistant239))s.maintenanceAssistant239={requests:{},history:[]};
 const d=s.maintenanceAssistant239;d.requests=d.requests&&typeof d.requests==='object'&&!Array.isArray(d.requests)?d.requests:{};d.history=Array.isArray(d.history)?d.history:[];return d;
}
function jobs(s){T()?.appendJobs?.(s);return (T()?.db?.(s)?.jobs||[]).filter(j=>j.kind==='repair'&&types.includes(j.type));}
function code(j){return j.partCode||j.type;}
function needsPart(j){return !j.partCollected&&!j.partReserved&&!j.fieldCache&&!j.workDone&&j.stage==='queued';}
function labor(j){const total=Math.max(0,Number(E()?.price?.(j.type,'repair'))||0),catalog=Math.min(total,Number(P()?.prices?.[code(j)])||0);return j.laborCharged||j.workDone?0:Math.max(0,Number.isFinite(j.laborDue)?Number(j.laborDue):total-catalog);}
function supply(s,j){const k=code(j),p=P()?.db?.(s),orders=(p?.orders||[]).filter(o=>o.type===k&&active(o)),available=P()?.available?.(s,k)||0;
 orders.sort((a,b)=>(Number(a.remaining)||0)-(Number(b.remaining)||0)||a.id-b.id);
 return {code:k,available,orders,incoming:orders.reduce((v,o)=>v+Math.max(0,(Number(o.count)||0)-(Number(o.stored)||0)),0),failed:(p?.orders||[]).some(o=>o.type===k&&o.state==='failed')};
}
function unfulfilled(s,part){return jobs(s).filter(j=>code(j)===part&&needsPart(j)&&(db(s).requests[key(j)]?.id===j.id&&db(s).requests[key(j)]?.status==='approved')).length;}
function quote(s,j){const pack=supply(s,j),needed=needsPart(j)&&unfulfilled(s,pack.code)+((db(s).requests[key(j)]?.id===j.id&&db(s).requests[key(j)]?.status==='approved')?0:1)>pack.available+pack.incoming;const offer=needed?P()?.supplierOffers?.(pack.code,1,{express:false})?.[0]:null;
 const newPart=needed?offer?.total??null:0;return {offer,newPart,labor:labor(j),total:newPart==null?null:newPart+labor(j)};
}
function reachable(s,j){
 const people=T()?.candidates?.(s)||[];if(!people.length)return false;
 const [x,y]=j.pos.split(',').map(Number);const goals=[[x+1,y],[x-1,y],[x,y+1],[x,y-1]].filter(([a,b])=>a>=0&&b>=0&&a<s.w&&b<s.h);
 for(const person of people){
  const loc=(Q()?.lifePosition?.(person)||[person.x,person.y]).map(Math.round);
  for(const dest of goals){
   if(j.workDone&&j.resumeStage==='restart'&&Q()?.maintenanceWorkerPath?.(loc,dest)?.length)return true;
   if(j.fieldCache){const spot=j.fieldCache.point;if(Q()?.maintenanceWorkerPath?.(loc,spot)?.length&&Q()?.maintenanceWorkerPath?.(spot,dest)?.length)return true;}
   else if(P()?.depotFor?.(s,code(j),person,dest))return true;
  }
 }return false;
}
function blockers(s,j,pack,cost){const t=w(),r=db(s).requests[key(j)],order=pack.orders[0];
 if(j.stage==='handover')return {kind:'handover',text:t.handover,action:t.staffWaiting};
 if(j.stage!=='queued')return {kind:'progress',text:t.progress+' · '+j.stage,action:t.description};
 if(j.workDone&&j.resumeStage==='restart')return {kind:'reset',text:t.reset,action:t.dispatch};
 if(j.fieldCache)return {kind:'ready',text:t.stock,action:t.dispatch};
 if(cost?.total!=null&&s.cash<cost.total&&!r?.status)return {kind:'funds',text:t.funds,action:t.manual};
 if(!pack.available){
  if(order){if(['unloading','staging','putaway'].includes(order.state)&&!(s.agents||[]).some(a=>['worker','forklift'].includes(a.kind)&&Q()?.staffAvailable?.(a)))return {kind:'crew',text:t.crew,action:t.staffWaiting};let phase='onOrder';if(order.state==='bay-queue'||order.state==='approaching-bay')phase='bay';else if(['unloading','staging'].includes(order.state))phase='unload';else if(order.state==='putaway')phase='putaway';else if(order.state==='needs-stockroom')phase='full';return {kind:phase,text:t[phase]+' · #'+order.id,action:t.waiting};}
  if(r?.status==='review')return {kind:'delivery',text:t[r.reason==='failed'?'failed':'over'],action:t.reconfirm};
  return {kind:pack.failed?'delivery':'missing',text:pack.failed?t.delivery:t.missing,action:t.buyNow};
 }
 if(s.cash<labor(j))return {kind:'funds',text:t.funds,action:t.manual};
 const tech=T()?.candidates?.(s)||[];if(!tech.length)return {kind:'tech',text:t.tech,action:t.staffWaiting};
 if(!reachable(s,j))return {kind:'route',text:t.route,action:t.manual};
 return {kind:'ready',text:t.ready,action:t.dispatch};
}
function preview(jobId,s=Q()?.state?.()){
 if(!s)return null;const j=jobs(s).find(x=>x.id===Number(jobId));if(!j)return null;
 const pack=supply(s,j),cost=quote(s,j),block=blockers(s,j,pack,cost),record=db(s).requests[key(j)];const chain=C()?.snapshot?.(s)?.find(x=>x.id===j.id);
 let eta=chain?.eta?.seconds??null;let uncertain=true;
 // A supplier quote provides only the transit component. Actual unloading, depot
 // routing, staffing and labor timings remain conditional and may be unbounded.
 if(eta==null&&pack.orders.length&&['supplier-transit','in-transit'].includes(pack.orders[0].state))eta=null;
 return {jobId:j.id,key:key(j),type:j.type,pos:j.pos,stage:j.stage,part:pack.code,stock:pack.available,incoming:pack.incoming,orderId:pack.orders[0]?.id??null,orderState:pack.orders[0]?.state||null,quote:cost,block,eta,conditional:uncertain,approved:record?.status==='approved',requestStatus:record?.status||null,approvedOrder:record?.orderId||null,partsCollected:!!j.partCollected,needsPart:needsPart(j),restartOnly:!!(j.workDone&&j.resumeStage==='restart'),cash:s.cash};
}
function checkForOrder(s,j){const pack=supply(s,j);if(!needsPart(j))return {buy:false,pack};const demand=unfulfilled(s,pack.code)+1;
 return {buy:demand>pack.available+pack.incoming,pack};
}
function authorize(jobId,opts={}){
 const s=Q()?.state?.(),j=jobs(s).find(x=>x.id===Number(jobId));if(!j)return {ok:false,reason:'missing'};
 if(j.stage!=='queued')return {ok:false,reason:'already-working'};
 const d=db(s),k=key(j),old=d.requests[k];if(['approved','active'].includes(old?.status)&&old.serial===j.serial&&old.id===j.id)return {ok:true,reason:'already-approved',orderId:old.orderId??null};
 const wanted=checkForOrder(s,j),pack=wanted.pack,laborDue=labor(j);
 let supplier=null,partCost=0;
 if(wanted.buy){supplier=P()?.supplierOffers?.(pack.code,1,{express:false})?.[0];if(!supplier)return {ok:false,reason:'supplier-or-capacity'};partCost=supplier.total;}
 const max=partCost+laborDue;if(s.cash<max)return {ok:false,reason:'funds'};
 const t=w(),text=`${t.confirm}\n${j.type} @ ${j.pos}\n${t.buyNow}: ${partCost?`€${partCost} (${supplier.name})`:t.zero}\n${t.labor}: €${laborDue}\n${t.total}: €${max}\n\n${t.charges}`;
 if(opts.confirm!==false&&!window.confirm(text))return {ok:false,reason:'cancel'};
 // Revalidate consent and seller prices after the user accepts the dialog.
 if(s.cash<max||j.stage!=='queued'||E()?.unit?.(j.type,j.pos,s)?.serial!==j.serial)return {ok:false,reason:'stale'};
 if(wanted.buy){const current=P()?.supplierOffers?.(pack.code,1,{express:false})?.find(o=>o.supplier===supplier.supplier);if(!current||current.total>partCost)return {ok:false,reason:'quote-changed'};}
 const request={key:k,id:j.id,serial:j.serial,code:pack.code,createdAt:Q()?.gameTimeAbsolute?.()||0,status:'approved',reason:'',partCeiling:partCost,laborCeiling:laborDue,orderId:null,orderCost:0,attempts:0,dispatches:0};
 d.requests[k]=request;
 if(wanted.buy){const result=P()?.order?.(pack.code,1,{confirm:false,auto:false,express:false,supplier:supplier.supplier,allowAdditional:pack.incoming>0});
  if(!result?.ok||result.cost>partCost){request.status='review';request.reason=result?.reason||'supplier';Q()?.persist?.();render();return {ok:false,reason:request.reason};}
  request.orderId=result.orderId;request.orderCost=result.cost;
 }
 else if(pack.orders[0])request.orderId=pack.orders[0].id;
 Q()?.persist?.();const outcome=advanceOne(s,j,request);render();return {ok:true,orderId:request.orderId,dispatched:outcome?.ok===true,status:request.status};
}
function advanceOne(s,j,request){
 if(j.stage!=='queued'){request.status='active';return {ok:true,reason:'working'};}
 const pack=supply(s,j);if(request.orderId){const o=P()?.db?.(s)?.orders?.find(o=>o.id===request.orderId);if(o?.state==='failed'&&pack.available<1){request.status='review';request.reason='failed';return {ok:false,reason:'failed'};}}
 if(!j.workDone&&!j.fieldCache&&pack.available<1)return {ok:false,reason:'awaiting-stock'};
 if(s.cash<labor(j))return {ok:false,reason:'funds'};
 if(labor(j)>request.laborCeiling){request.status='review';request.reason='over';return {ok:false,reason:'over'};}
 const outcome=T()?.dispatch?.(j.id,{confirm:false});request.attempts=(request.attempts||0)+1;
 if(outcome?.ok){request.status='active';request.dispatches=(request.dispatches||0)+1;request.workerId=outcome.workerId;request.reason='';}
 else request.reason=outcome?.reason||'not-ready';return outcome;
}
function tick(dt){const s=Q()?.state?.();if(!s?.running||!(dt>0))return;const d=db(s),list=jobs(s);const byKey=new Map(list.map(j=>[key(j),j]));
 for(const [k,req] of Object.entries(d.requests)){
  if(!req||['complete','stale'].includes(req.status))continue;
  const j=byKey.get(k),u=req.id!=null?E()?.unit?.(k.split(':')[0],k.split(':')[1],s):null;
  if(!u||u.serial!==req.serial){req.status='stale';req.reason='missingMachine';continue;}
  if(j&&j.id!==req.id){req.status='stale';req.reason='missingMachine';continue;}
  if(!j){if(!u.fault){req.status='complete';d.history.unshift({key:k,at:Q()?.gameTimeAbsolute?.()||0,orderId:req.orderId??null});d.history.length=Math.min(d.history.length,100);}continue;}
  if(req.status==='review')continue;
  if(req.status==='active'&&j.stage==='queued')req.status='approved';
  if(j.stage!=='queued'){req.status='active';continue;}
  if(req.status!=='approved')continue;
  const at=Q()?.gameTimeAbsolute?.()||0;if(req.lastAttempt!=null&&at-req.lastAttempt<4)continue;req.lastAttempt=at;
  advanceOne(s,j,req);
 }
}
let opened=true;
const elem=(tag,cls,value)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(value!=null)e.textContent=String(value);return e;};
function render(){const host=document.getElementById('dl239Assistant'),s=Q()?.state?.();if(!host||!s)return;const words=w(),d=db(s);
 const quick=document.getElementById('dl239Quick');if(quick){const count=jobs(s).filter(j=>E()?.unit?.(j.type,j.pos,s)?.fault).length;quick.hidden=count===0;quick.textContent='🔧 '+words.fix+(count?' ('+count+')':'');}
 host.querySelector('#dl239Heading').textContent='🛠 '+words.title;host.querySelector('#dl239Intro').textContent=words.intro;
 const toggle=host.querySelector('#dl239Toggle');toggle.textContent=opened?'−':'+';toggle.setAttribute('aria-expanded',String(opened));host.querySelector('#dl239Content').hidden=!opened;if(!opened)return;
 const rows=host.querySelector('#dl239Rows');rows.replaceChildren();const list=jobs(s).filter(j=>E()?.unit?.(j.type,j.pos,s)?.fault||j.workDone);
 if(!list.length)rows.append(elem('p','dl239-muted',words.empty));
 for(const j of list.slice(0,16)){
  const p=preview(j.id,s);if(!p)continue;const card=elem('article','dl239-card'),head=elem('div','dl239-card-title');head.append(elem('strong',null,`${words[j.type==='sort'?'station':j.type]||j.type} · ${j.pos}`));head.append(elem('span','dl239-chip',p.block.text));card.append(head);
  const note=elem('div','dl239-note',`${words.why}: ${p.block.text}. ${words.action}: ${p.block.action}.`);card.append(note);
  const expenses=elem('div','dl239-costs');expenses.append(elem('span',null,`${words.order}: ${p.quote.newPart==null?words.noQuote:'€'+Math.ceil(p.quote.newPart)}`));expenses.append(elem('span',null,`${words.labor}: €${Math.ceil(p.quote.labor)}`));expenses.append(elem('strong',null,`${words.total}: ${p.quote.total==null?words.unknown:'€'+Math.ceil(p.quote.total)}`));card.append(expenses);
  const eta=p.eta==null?words.unknown:`${words.approx} ${p.eta} ${words.simulation.split(';')[0].includes('Sekunden')?'s':'game s'} (${words.conditional})`;
  card.append(elem('small','dl239-muted',`${words.eta}: ${eta}`));if(p.quote.offer)card.append(elem('small','dl239-muted',`${words.arrival}: ${words.approx} ${p.quote.offer.lead} game s (${words.conditional})`));
  if(p.orderId)card.append(elem('small','dl239-muted',`${words.order} #${p.orderId} · ${p.orderState||words.waitingPart}`));
  if(['approved','active'].includes(p.requestStatus))card.append(elem('small','dl239-ok',`${words.approved}${!s.running?' · '+words.notRunning:''}`));
  if(p.requestStatus==='review')card.append(elem('small','dl239-warning',`${words.reconfirm} · ${d.requests[p.key]?.reason||''}`));
  if(j.stage==='queued'){
   const btn=elem('button','dl239-fix',['approved','active'].includes(p.requestStatus)?words.approved:p.requestStatus==='review'?words.retry:words.fix);btn.type='button';btn.dataset.dl239Fix=j.id;btn.disabled=['approved','active'].includes(p.requestStatus)||(p.quote.total===null&&p.requestStatus!=='review')||(p.quote.total!=null&&s.cash<p.quote.total);card.append(btn);
  }else card.append(elem('small','dl239-ok',words.description));rows.append(card);
 }
 host.querySelector('#dl239Foot').textContent=words.preview+' '+words.simulation;
}
function openRepairPanel(){
 window.DocklineCommandCenter?.setMode?.(false);
 document.querySelector('.tabs [data-tab="tasks"]')?.click();
 document.querySelector('.right')?.classList.add('mobile-open');
 if(window.innerWidth<=830)document.querySelector('[data-mobile="operations"]')?.click();
 const body=document.getElementById('dl229Body');if(body?.hidden)document.getElementById('dl229Toggle')?.click();
 render();document.getElementById('dl239Assistant')?.scrollIntoView?.({behavior:'smooth',block:'nearest'});
}
function bind(){const parent=document.getElementById('dl229Body');if(!parent||document.getElementById('dl239Assistant'))return;
 const root=elem('section','dl239-assistant');root.id='dl239Assistant';root.innerHTML='<div class="dl239-head"><div><strong id="dl239Heading"></strong><small id="dl239Intro"></small></div><button id="dl239Toggle" type="button" aria-controls="dl239Content" aria-expanded="true">−</button></div><div id="dl239Content"><div id="dl239Rows"></div><small id="dl239Foot" class="dl239-muted"></small></div>';
 parent.insertBefore(root,parent.firstChild);root.querySelector('#dl239Toggle').onclick=()=>{opened=!opened;render();};
 const bar=document.querySelector('.dl-quickbar'),near=document.getElementById('dlQuickOpen');if(bar&&!document.getElementById('dl239Quick')){const button=elem('button','dl239-quick');button.id='dl239Quick';button.type='button';button.hidden=true;button.onclick=openRepairPanel;near?.after(button);if(!near)bar.append(button);}
 root.addEventListener('click',e=>{const b=e.target.closest('[data-dl239-fix]');if(!b)return;const result=authorize(Number(b.dataset.dl239Fix));if(!result.ok&&result.reason!=='cancel')window.alert(`${w().reason}: ${result.reason}`);render();});
 document.addEventListener('change',e=>{if(e.target.id==='languageSelect')render();});setInterval(()=>{if(!document.hidden)render();},1700);render();
}
window.DocklineFix239={db,jobs,supply,quote,preview,authorize,tick,render,version:'2.3.9'};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
})();

