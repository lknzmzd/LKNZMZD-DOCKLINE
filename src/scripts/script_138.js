/* Dockline 3.6.6 — selected-site inventory intelligence, read-only. */
(()=>{'use strict';
const PRODUCTS={APP:'Apparel',ELE:'Electronics',TOO:'Tools',HOM:'Homeware',PAR:'Spare parts',KIT:'Kitchen units',COS:'Cosmetics',MED:'Medical supplies',OFF:'Office supplies'};
const valid=n=>Number.isSafeInteger(n)&&n>=0;
const AVAILABLE=new Set(['stored','upperStored']);
const HELD=new Set(['reserved','upperReserved','retrieving','lowered','atPick','returning','returnCached','tallying','counting','verticalQueuedUp','verticalTransit']);
const INBOUND=new Set(['truck','dock','forkdrop','toScale','atScale','overweight','sorted','assigned','moving','cached']);
const FINISHED=new Set(['shipped','depleted']);
function snapshot(s,storage){
 const rows=new Map(),seen=new Set(),issues={duplicateIds:0,missingIds:0,invalidQty:0,unknownCartons:0,unknownOnShelf:0,unknownStatus:0};
 const row=sku=>{if(!rows.has(sku))rows.set(sku,{sku,available:0,availableCartons:0,held:0,inbound:0,other:0,packages:0,shipped:0,maxOfferShortfall:0,offersShort:0,largestOffer:0});return rows.get(sku);};
 for(const sku of Object.keys(PRODUCTS))row(sku);
 for(const b of s.boxes||[]){
  if(!b||b.id==null){issues.missingIds++;continue;}
  const id=String(b.id);if(seen.has(id)){issues.duplicateIds++;continue;}seen.add(id);
  if(!valid(b.qty)){issues.invalidQty++;continue;}
  if(b.status==='depleted')continue;
  if(b.unknown){if(!FINISHED.has(b.status)){issues.unknownCartons++;if(AVAILABLE.has(b.status))issues.unknownOnShelf++;}continue;}
  if(typeof b.sku!=='string'||!b.sku){issues.unknownStatus++;continue;}
  const r=row(b.sku);
  if(b.status==='shipped'){r.shipped+=b.qty;continue;}
  if(b.isPickPackage){r.packages+=b.qty;continue;}
  if(AVAILABLE.has(b.status)){r.available+=b.qty;r.availableCartons++;}
  else if(HELD.has(b.status))r.held+=b.qty;
  else if(INBOUND.has(b.status))r.inbound+=b.qty;
  else{r.other+=b.qty;issues.unknownStatus++;}
 }
 let checkedOffers=0,shortOffers=0,invalidOffers=0;
 for(const o of s.outOffers||[]){
  if(!o)continue;const lines=Array.isArray(o.lines)?o.lines:o.sku?[{sku:o.sku,qty:o.qty}]:[];
  if(!lines.length||lines.some(l=>!l||typeof l.sku!=='string'||!l.sku||!valid(l.qty)||l.qty===0)){invalidOffers++;continue;}
  const demand=new Map();for(const l of lines)demand.set(l.sku,(demand.get(l.sku)||0)+l.qty);
  checkedOffers++;let short=false;
  for(const [sku,qty] of demand){const r=row(sku),gap=Math.max(0,qty-r.available);r.largestOffer=Math.max(r.largestOffer,qty);r.maxOfferShortfall=Math.max(r.maxOfferShortfall,gap);if(gap){r.offersShort++;short=true;}}
  if(short)shortOffers++;
 }
 const skuRows=[...rows.values()].sort((a,b)=>b.maxOfferShortfall-a.maxOfferShortfall||b.available-a.available||a.sku.localeCompare(b.sku));
 const totals=Object.fromEntries(['available','availableCartons','held','inbound','other','packages','shipped'].map(k=>[k,skuRows.reduce((n,r)=>n+r[k],0)]));
 const slots=Object.fromEntries(['total','occupied','planned','returnHeld','empty','assignable'].map(k=>[k,valid(storage?.[k])?storage[k]:null]));
 return {rows:skuRows,totals,slots,issues,checkedOffers,shortOffers,invalidOffers};
}
const L={
en:['Inventory intelligence','Available units','Held carton units','Inbound units','Other stock units','Pick-package units','Shipped records (units)','Unidentified cartons','Physical slots occupied / total','Inbound slot reservations','Return slot reservations','Free to assign','Offers short / checked','SKU search','SKU','Available','Held','Inbound','Packages','Offer gap','No matching SKUs','Review replenishment','Data-quality flags','Duplicate IDs','Missing IDs','Invalid quantities','Unclassified records','Invalid offers','Unknown stored cartons','Offer gap = largest shortage for one current offer, not combined demand. Held units are entire carton contents, not exact order reservations. Incoming units are not yet available. Unidentified cartons are excluded from SKU totals. Shipped records are not a lifetime counter. Slot counts are native base-rack capacity. No purchases or inventory changes.'],
de:['Bestandsanalyse','Verfügbare Einheiten','Gebundene Kartoneinheiten','Eingangseinheiten','Andere Bestandseinheiten','Kommissionierpakete','Versanddatensätze (Einheiten)','Unidentifizierte Kartons','Belegte / gesamte Plätze','Reserviert für Eingang','Reserviert für Rücklauf','Frei zuweisbar','Angebote mit Fehlbestand / geprüft','SKU suchen','SKU','Verfügbar','Gebunden','Eingang','Pakete','Angebotslücke','Keine passenden SKU','Nachschub prüfen','Datenqualität','Doppelte IDs','Fehlende IDs','Ungültige Mengen','Nicht klassifiziert','Ungültige Angebote','Unbekannte Lagerkartons','Angebotslücke: größter Fehlbestand eines einzelnen Angebots, keine Gesamtnachfrage. Gebunden = ganzer Kartoninhalt. Eingang noch nicht verfügbar. Unbekannte Kartons ausgeschlossen. Versanddaten sind kein Lebenszeitzähler. Plätze: native Grundregale. Keine Bestandsänderungen oder Käufe.'],
pl:['Analityka zapasów','Dostępne sztuki','Sztuki w zablokowanych kartonach','Sztuki przychodzące','Inne sztuki','Sztuki w paczkach','Rekordy wysyłki (szt.)','Niezidentyfikowane kartony','Zajęte / wszystkie miejsca','Rezerwacje przyjęć','Rezerwacje zwrotów','Wolne do przydziału','Oferty z brakami / sprawdzone','Szukaj SKU','SKU','Dostępne','Zablokowane','Przychodzące','Paczki','Brak oferty','Brak pasujących SKU','Sprawdź uzupełnienie','Jakość danych','Powielone ID','Brak ID','Błędne ilości','Niesklasyfikowane','Błędne oferty','Nieznane kartony w magazynie','Brak oferty to największy niedobór pojedynczej oferty, nie łączny popyt. Zablokowane = zawartość całych kartonów. Przychodzące jeszcze niedostępne. Nieznane kartony pominięte. Wysyłki nie są licznikiem historycznym. Miejsca: regały podstawowe. Bez zakupów i zmian zapasów.'],
az:['Ehtiyat analitikası','Mövcud vahidlər','Saxlanılan qutu vahidləri','Gələn vahidlər','Digər ehtiyat vahidləri','Yığım paketi vahidləri','Göndəriş qeydləri (vahid)','Naməlum qutular','Dolu / bütün yerlər','Qəbul rezervləri','Qaytarma rezervləri','Təyinat üçün boş','Çatışmayan / yoxlanan təkliflər','SKU axtar','SKU','Mövcud','Saxlanılan','Gələn','Paketlər','Təklif çatışmazlığı','Uyğun SKU yoxdur','Təchizatı yoxla','Məlumat keyfiyyəti','Təkrar ID','Çatışmayan ID','Yanlış miqdar','Təsnif edilməyib','Yanlış təkliflər','Naməlum anbar qutuları','Çatışmazlıq bir təklif üzrə ən böyük fərqdir, ümumi tələb deyil. Saxlanılan = bütün qutu məzmunu. Gələn hələ mövcud deyil. Naməlum qutular SKU hesabına daxil deyil. Göndəriş qeydləri bütün tarix deyil. Yerlər əsas rəflərdir. Alış və ehtiyat dəyişikliyi yoxdur.'],
ru:['Аналитика запасов','Доступные единицы','Единицы в занятых коробках','Входящие единицы','Прочие единицы','Единицы в упаковках','Записи отгрузки (ед.)','Неопознанные коробки','Занятые / все места','Резерв приёмки','Резерв возврата','Свободно для назначения','Предложения с дефицитом / проверено','Поиск SKU','SKU','Доступно','Занято','Входящие','Упаковки','Дефицит','Нет подходящих SKU','Проверить пополнение','Качество данных','Повторные ID','Отсутствующие ID','Неверные количества','Неклассифицированные','Неверные предложения','Неизвестные коробки на складе','Дефицит — максимальная нехватка для одного предложения, не общий спрос. Занято — полное содержимое коробки. Входящие ещё недоступны. Неопознанные коробки исключены. Записи отгрузки не являются накопительным счётчиком. Места — основные стеллажи. Без закупок и изменений запасов.']
};
let root,summary,body,search,last='',latest=null,site=null;
const words=()=>L[window.DocklineI18n?.getLanguage?.()]||L.en;
const el=(tag,val)=>{const e=document.createElement(tag);if(val!=null)e.textContent=String(val);return e;};
const fmt=v=>v==null?'—':Number(v).toLocaleString();
function tick(){
 if(!root||document.hidden)return;
 const t=words();summary.textContent=t[0];search.placeholder=t[13];search.setAttribute('aria-label',t[13]);
 if(!root.open||!root.getClientRects().length)return;
 const q=window.DocklineQA,s=q?.state?.();if(!s)return;
 const nextSite=String(q.currentSiteId());if(nextSite!==site){site=nextSite;last='';}
 latest=snapshot(s,q.storageSummary?.());const v=latest,filter=search.value.trim().toLowerCase();
 const sig=JSON.stringify([site,t[0],filter,v]);if(sig===last)return;last=sig;
 body.replaceChildren();
 const pairs=[[t[1],v.totals.available],[t[2],v.totals.held],[t[3],v.totals.inbound],[t[4],v.totals.other],[t[5],v.totals.packages],[t[6],v.totals.shipped],[t[7],v.issues.unknownCartons],[t[8],fmt(v.slots.occupied)+' / '+fmt(v.slots.total)],[t[9],v.slots.planned],[t[10],v.slots.returnHeld],[t[11],v.slots.assignable],[t[12],v.shortOffers+' / '+v.checkedOffers]];
 const dl=el('dl');dl.style.cssText='display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 10px';
 for(const [k,val] of pairs){const d=el('dd',typeof val==='string'?val:fmt(val));d.style.cssText='margin:0;text-align:right;font-weight:700';dl.append(el('dt',k),d);}body.append(dl);
 const wrap=el('div');wrap.style.cssText='overflow-x:auto';
 const table=el('table');table.style.cssText='width:100%;font-size:12px;border-collapse:collapse';
 const tr=el('tr');for(const i of [14,15,16,17,18,19]){const th=el('th',t[i]);th.scope='col';th.style.padding='4px';tr.append(th);}const head=el('thead');head.append(tr);table.append(head);
 const rows=v.rows.filter(r=>!filter||(r.sku+' '+(PRODUCTS[r.sku]||'')).toLowerCase().includes(filter));
 const tbody=el('tbody');for(const r of rows.slice(0,100)){
  const line=el('tr');for(const [i,val] of [r.sku,r.available,r.held,r.inbound,r.packages,r.maxOfferShortfall].entries()){const td=el('td',val);td.style.cssText='padding:4px;text-align:'+(i===0?'left':'right');if(i===5&&r.maxOfferShortfall>0)td.style.color='#f5b75e';line.append(td);}line.title=(PRODUCTS[r.sku]||r.sku)+' · '+t[21]+': '+r.maxOfferShortfall;tbody.append(line);
 }table.append(tbody);wrap.append(table);body.append(wrap);
 if(!rows.length)body.append(el('p',t[20]));if(rows.length>100)body.append(el('small','100 / '+rows.length));
 body.append(el('h4',t[21]));
 const gaps=rows.filter(r=>r.maxOfferShortfall>0);for(const r of gaps.slice(0,10))body.append(el('p',r.sku+' · '+t[19]+': '+r.maxOfferShortfall+' · '+t[17]+': '+r.inbound));
 body.append(el('h4',t[22]),el('p',[[23,v.issues.duplicateIds],[24,v.issues.missingIds],[25,v.issues.invalidQty],[26,v.issues.unknownStatus],[27,v.invalidOffers],[28,v.issues.unknownOnShelf]].map(([i,n])=>t[i]+': '+n).join(' · ')),el('small',t[29]));
}
function init(){
 const pane=document.getElementById('storagePane');if(!pane||document.getElementById('dl366Inventory'))return;
 root=el('details');root.id='dl366Inventory';root.className='card';summary=el('summary',words()[0]);summary.style.cursor='pointer';search=el('input');search.type='search';search.style.cssText='width:100%;margin:8px 0';body=el('div');root.append(summary,search,body);pane.querySelector('.panehead')?.after(root);
 root.addEventListener('toggle',()=>{last='';tick();});search.addEventListener('input',tick);document.addEventListener('dockline:languagechanged',()=>{last='';tick();});
 document.getElementById('saveFile')?.addEventListener('change',()=>{latest=null;last='';},{capture:true});setInterval(tick,1200);tick();
}
window.DocklineV366={version:'3.6.6',snapshotState:snapshot,snapshot:()=>latest?JSON.parse(JSON.stringify(latest)):null};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
