
/* Dockline v2.3.6 — end-to-end maintenance supply-chain coordination.
   No parallel repair, goods or vehicle simulation is introduced. The chain reads
   the v2.3.2 supplier ledger, v2.3.4 physical pallets, and v2.3.1 technician jobs.
   Auto mode is opt-in, guarded by supplier and technician budgets. */
(()=>{'use strict';
const Q=()=>window.DocklineQA, P=()=>window.DocklineParts231, T=()=>window.DocklineService230,
      E=()=>window.DocklineEquipment229, C=()=>window.DocklineSupplier234;
const KINDS={sort:105,pack:135,conveyor:80,charge:115};
const lang=()=>window.DocklineI18n?.getLanguage?.()||'en';
const WORDS={
 en:{title:'Repair tracker',hint:'Parts travel from suppliers to stockrooms; technicians collect them before repairing and restarting equipment.',auto:'Auto-coordinate repairs',autoHint:'Orders parts and assigns technicians within existing daily spending limits. No instant repairs.',noFault:'No outstanding machine repairs',needsPart:'Needs a spare part',order:'Order part',assign:'Assign technician',incoming:'Supplier on the way',waitingBay:'Waiting for receiving bay',unloading:'Truck unloading pallets',putaway:'Moving pallet to stockroom',full:'Stockroom full / blocked',available:'Part in stockroom',queued:'Ready for technician',staff:'Waiting for an available technician',route:'No accessible walking route',funds:'Waiting for repair funds',shift:'Waiting for technician shift',collect:'Technician going to stockroom',collectTime:'Technician collecting part',travel:'Technician carrying part to machine',inspect:'Inspection',diagnose:'Diagnosis',repair:'Repair in progress',restart:'Restarting machine',return:'Machine restarted',failed:'Delivery failed — reorder needed',eta:'Estimated restart',estimate:'approx.',unknown:'Waiting — ETA unavailable',after:'after assignment',game:'game seconds',stock:'In stock',pending:'On order',parts:'Part',labour:'Remaining labour',blocked:'Blocked',summary:'machines awaiting repair',working:'repair in progress',timeline:'Latest steps',automatic:'Automation requires an explicit decision; it can spend in-game money.',off:'Turn off automatic coordination',on:'Enable automatic coordination',price:'Supplier price is charged once; technician labour is charged during repair.',delay:'ETA adjusts for bay queues, staffing, routing and supplier delays.'},
 de:{title:'Reparaturübersicht',hint:'Teile kommen über Lieferanten ins Lager; Techniker holen sie ab, reparieren und starten die Anlage neu.',auto:'Reparaturen automatisch koordinieren',autoHint:'Bestellt Teile und weist Techniker innerhalb der Tagesbudgets zu. Keine Sofortreparatur.',noFault:'Keine offenen Maschinenreparaturen',needsPart:'Ersatzteil fehlt',order:'Teil bestellen',assign:'Techniker zuweisen',incoming:'Lieferant unterwegs',waitingBay:'Wartet auf Wareneingang',unloading:'Paletten werden entladen',putaway:'Transport ins Teilelager',full:'Teilelager voll / blockiert',available:'Teil im Lager',queued:'Bereit für Techniker',staff:'Kein freier Techniker',route:'Kein begehbarer Weg',funds:'Geld für Reparatur fehlt',shift:'Wartet auf Schicht',collect:'Techniker geht zum Lager',collectTime:'Techniker holt Teil',travel:'Techniker bringt Teil zur Maschine',inspect:'Inspektion',diagnose:'Diagnose',repair:'Reparatur läuft',restart:'Neustart der Maschine',return:'Maschine gestartet',failed:'Lieferung ausgefallen — neu bestellen',eta:'Voraussichtlicher Neustart',estimate:'ca.',unknown:'Warten — keine Zeitprognose',after:'nach Zuweisung',game:'Spielsekunden',stock:'Im Lager',pending:'Bestellt',parts:'Teil',labour:'Restlohn',blocked:'Blockiert',summary:'Maschinen warten auf Reparatur',working:'Reparaturen laufen',timeline:'Letzte Schritte',automatic:'Automatik benötigt ausdrückliche Zustimmung und kann Spielgeld ausgeben.',off:'Automatik ausschalten',on:'Automatik einschalten',price:'Lieferantenpreis einmalig; Arbeitskosten bei Reparatur.',delay:'Prognose ändert sich bei Stau, Personalmangel und Lieferverzug.'},
 pl:{title:'Status napraw',hint:'Części trafiają od dostawców do magazynu; technicy je odbierają, naprawiają i uruchamiają maszyny.',auto:'Automatycznie koordynuj naprawy',autoHint:'Zamawiaj części i przydzielaj techników w granicach budżetu. Bez natychmiastowych napraw.',noFault:'Brak oczekujących napraw',needsPart:'Brak części',order:'Zamów część',assign:'Przydziel technika',incoming:'Dostawca w drodze',waitingBay:'Oczekuje na rampę',unloading:'Rozładunek palet',putaway:'Transport do magazynu części',full:'Magazyn pełny / blokada',available:'Część w magazynie',queued:'Gotowe dla technika',staff:'Brak wolnego technika',route:'Brak drogi pieszej',funds:'Brak środków na naprawę',shift:'Oczekiwanie na zmianę',collect:'Technik idzie do magazynu',collectTime:'Technik odbiera część',travel:'Technik niesie część do maszyny',inspect:'Kontrola',diagnose:'Diagnoza',repair:'Naprawa trwa',restart:'Ponowne uruchomienie',return:'Maszyna uruchomiona',failed:'Dostawa nieudana — zamów ponownie',eta:'Przewidywany start',estimate:'ok.',unknown:'Oczekiwanie — brak ETA',after:'po przydziale',game:'sek. gry',stock:'Na stanie',pending:'W drodze',parts:'Część',labour:'Pozostała robocizna',blocked:'Blokada',summary:'maszyny czekają na naprawę',working:'naprawy trwają',timeline:'Ostatnie etapy',automatic:'Automatyzacja wymaga zgody i może wydawać pieniądze w grze.',off:'Wyłącz automat',on:'Włącz automat',price:'Część opłacana przy zakupie, praca przy naprawie.',delay:'ETA zmienia się przy opóźnieniach i zatłoczeniu.'},
 az:{title:'Təmir izləyicisi',hint:'Hissələr təchizatçıdan anbara gəlir; texnik hissəni götürür, təmir edir və avadanlığı işə salır.',auto:'Təmiri avtomatik idarə et',autoHint:'Gündəlik büdcə daxilində hissələri sifariş edir və texnikləri təyin edir. Ani təmir yoxdur.',noFault:'Gözləyən təmir yoxdur',needsPart:'Ehtiyat hissəsi çatışmır',order:'Hissə sifariş et',assign:'Texnik təyin et',incoming:'Təchizatçı yoldadır',waitingBay:'Qəbul qapısını gözləyir',unloading:'Paletlər boşaldılır',putaway:'Anbara daşınır',full:'Anbar doludur / yol bağlıdır',available:'Hissə anbardadır',queued:'Texnik üçün hazırdır',staff:'Boş texnik yoxdur',route:'Piyada yol yoxdur',funds:'Təmir üçün vəsait çatmır',shift:'Növbəni gözləyir',collect:'Texnik anbara gedir',collectTime:'Texnik hissəni götürür',travel:'Hissə maşına aparılır',inspect:'Yoxlama',diagnose:'Diaqnostika',repair:'Təmir gedir',restart:'Avadanlıq işə salınır',return:'Avadanlıq işləyir',failed:'Çatdırılma baş tutmadı — yenidən sifariş edin',eta:'Təxmini işə düşmə',estimate:'təx.',unknown:'Gözləyir — vaxt məlum deyil',after:'təyinatdan sonra',game:'oyun saniyəsi',stock:'Anbarda',pending:'Sifarişdə',parts:'Hissə',labour:'Qalan əməkhaqqı',blocked:'Əngəl',summary:'maşın təmir gözləyir',working:'təmir davam edir',timeline:'Son mərhələlər',automatic:'Avtomatik rejim təsdiq tələb edir və oyun pulunu xərcləyə bilər.',off:'Avtomatikanı söndür',on:'Avtomatikanı aktiv et',price:'Hissə bir dəfə alınır, iş haqqı təmirdə tutulur.',delay:'Təxmin nəqliyyat və çatdırılma gecikməsinə görə dəyişir.'},
 ru:{title:'Контроль ремонта',hint:'Запчасти прибывают от поставщиков на склад; техник забирает их, ремонтирует и запускает станок.',auto:'Автоматически координировать ремонт',autoHint:'Заказывает детали и назначает техников в пределах дневных лимитов. Не мгновенный ремонт.',noFault:'Нет ожидающих ремонтов',needsPart:'Нет запчасти',order:'Заказать деталь',assign:'Назначить техника',incoming:'Поставщик в пути',waitingBay:'Ожидает рампу',unloading:'Разгрузка палет',putaway:'Доставка на склад',full:'Склад заполнен / путь заблокирован',available:'Деталь на складе',queued:'Готово для техника',staff:'Нет свободного техника',route:'Нет пешего маршрута',funds:'Не хватает средств на ремонт',shift:'Ожидание смены',collect:'Техник идёт на склад',collectTime:'Техник забирает деталь',travel:'Техник несёт деталь к станку',inspect:'Осмотр',diagnose:'Диагностика',repair:'Ремонт идёт',restart:'Перезапуск станка',return:'Станок запущен',failed:'Доставка не удалась — заказать снова',eta:'Прогноз запуска',estimate:'ок.',unknown:'Ожидание — ETA неизвестно',after:'после назначения',game:'игровых сек.',stock:'На складе',pending:'Заказано',parts:'Деталь',labour:'Осталось за работу',blocked:'Блокировано',summary:'машин ожидают ремонта',working:'ремонтов выполняется',timeline:'Последние этапы',automatic:'Автоматический режим требует согласия и может тратить игровые деньги.',off:'Выключить автоматику',on:'Включить автоматику',price:'За деталь платят при заказе; за работу — при ремонте.',delay:'ETA зависит от задержек и маршрутов.'}
};
const t=()=>WORDS[lang()]||WORDS.en;
const NAMES={en:['Weighing station','Packing machine','Conveyor motor','Charging station'],de:['Waage','Packmaschine','Fördermotor','Ladestation'],pl:['Waga','Pakowarka','Silnik przenośnika','Ładowarka'],az:['Çəki stansiyası','Qablaşdırma maşını','Konveyer mühərriki','Şarj stansiyası'],ru:['Весы','Упаковочная машина','Мотор конвейера','Зарядная станция']};
const machine=k=>(NAMES[lang()]||NAMES.en)[['sort','pack','conveyor','charge'].indexOf(k)]||k;
const active=o=>o&&!['delivered','failed','cancelled'].includes(o.state);
function db(s=Q()?.state?.()){
 if(!s)return {auto:false,timeline:[],last:{},attempts:{}};
 if(!s.maintenanceChain236||typeof s.maintenanceChain236!=='object')s.maintenanceChain236={auto:false,wasTechAuto:false,timeline:[],last:{},attempts:{}};
 const d=s.maintenanceChain236;d.auto=d.auto===true;d.timeline=Array.isArray(d.timeline)?d.timeline:[];d.last=d.last&&typeof d.last==='object'?d.last:{};
 d.attempts=d.attempts&&typeof d.attempts==='object'?d.attempts:{};return d;
}
function partCode(j){return j.partCode||(j.kind==='service'?j.type+'_service':j.type);}
function partState(s,j){const code=partCode(j),d=P()?.db?.(s),orders=(d?.orders||[]).filter(o=>o.type===code&&active(o)),stock=P()?.available?.(s,code)||0;
 orders.sort((a,b)=>(Number(a.remaining)||0)-(Number(b.remaining)||0)||a.id-b.id);
 const failed=(d?.orders||[]).some(o=>o.type===code&&o.state==='failed');
 return {code,stock,incoming:orders.reduce((n,o)=>n+Math.max(0,(Number(o.count)||0)-(Number(o.stored)||0)),0),order:orders[0]||null,failed};
}
function routeEstimate(s,j){const q=Q(),parts=P()?.db?.(s),point=j?.target||String(j.pos).split(',').map(Number);
 const cached=j?.fieldCache?.point;
 if(Array.isArray(cached)&&cached.length===2){const p=q?.maintenanceWorkerPath?.(cached,point);return p?.length?Math.max(6,p.length*2.2):null;}
 const dep=parts?.depots?.find(d=>d.id===j.depotId)||parts?.depots?.find(d=>((d.stock||{})[partCode(j)]||0)>0)||parts?.depots?.[0];
 if(!dep)return null;
 const walk=q?.maintenanceWorkerPath?.(dep.pos,point);return walk?.length?Math.max(6,walk.length*2.2):null;
}
const nonShift=j=>j.blocked&&['shift','staff','route','funds'].includes(j.blocked);
function shipmentPhase(o){if(!o)return 'needsPart';return ({'supplier-transit':'incoming','in-transit':'incoming','bay-queue':'waitingBay','approaching-bay':'waitingBay',unloading:'unloading',staging:'unloading',putaway:'putaway','needs-stockroom':'full'})[o.state]||'incoming';}
function laborRemaining(s,j){const total=Number(E()?.price?.(j.type,j.kind==='service'?'service':'repair'))||0;const part=Math.min(total,Number(P()?.prices?.[partCode(j)])||0);return j.laborCharged?0:Math.max(0,j.laborDue??total-part);}
function stageOf(s,j,ps){
 if(j.stage==='return'||j.stage==='done')return 'return';
 if(j.workDone&&j.stage==='queued')return 'queued'; // Labor is paid, but the machine still awaits a real restart.
 if(j.stage==='handover')return 'handover';
 if(nonShift(j))return j.blocked;
 if(j.stage==='queued'){
  if(!j.fieldCache&&ps.stock<1)return ps.order?shipmentPhase(ps.order):(ps.failed?'failed':'needsPart');
  if(!(T()?.candidates?.(s)||[]).length)return 'staff';
  if(s.cash<laborRemaining(s,j))return 'funds';
  return 'queued';
 }
 return ({collect:'collect','collect-time':'collectTime',travel:'travel',inspect:'inspect',diagnose:'diagnose',repair:'repair',restart:'restart'})[j.stage]||'queued';
}
function estimated(s,j,ps,status){
 if(status==='return')return {seconds:0,conditional:false};
 if(status==='handover')return null; // A physical transfer is taking place; don't promise a fixed restart time.
 if(['needsPart','failed','full','route','staff','funds','shift'].includes(status))return null;
 if(j.stage==='queued'&&!(T()?.candidates?.(s)||[]).length)return null;
 if(j.workDone&&j.stage==='queued'&&j.resumeStage==='restart'){
  const tech=(T()?.candidates?.(s)||[])[0];if(!tech)return null;
  const from=Q()?.lifePosition?.(tech)||[tech.x,tech.y],xy=j.pos.split(',').map(Number);
  const possibilities=[[xy[0]+1,xy[1]],[xy[0]-1,xy[1]],[xy[0],xy[1]+1],[xy[0],xy[1]-1]];
  const routes=possibilities.map(to=>Q()?.maintenanceWorkerPath?.(from.map(Math.round),to)?.length||0).filter(Boolean);
  if(!routes.length)return null;
  return {seconds:Math.round(Math.min(...routes)*1.7+Math.max(0,Number(j.pausedRemaining)||12)),conditional:true};
 }
 const travel=routeEstimate(s,j),service=KINDS[j.type]||90;
 const steps={collect:8,collectTime:8,travel:travel??22,inspect:14,diagnose:12,repair:service,restart:12};
 const order=['collect','collectTime','travel','inspect','diagnose','repair','restart'];
 let start=stageOf(s,j,ps);if(start==='queued'||['incoming','waitingBay','unloading','putaway'].includes(start))start='collect';
 let work=0,enabled=false;
 for(const st of order){if(st===start)enabled=true;if(!enabled)continue;
  const raw=st==='collectTime'?'collect-time':st;
  work+=j.stage===raw&&Number.isFinite(Number(j.remaining))&&j.remaining>0?Math.min(Number(j.remaining),steps[st]):steps[st];
 }
 if(status==='queued'){work+=12;} // tentative wait to assign an on-shift technician
 if(['incoming','waitingBay','unloading','putaway'].includes(status)){
  const o=ps.order;if(!o)return null;
  const agents=(s.agents||[]).filter(a=>['worker','forklift'].includes(a.kind)&&Q()?.staffAvailable?.(a));
  if(!agents.length)return null;
  let supply=Math.max(0,Number(o.remaining)||0);
  if(o.state==='bay-queue')supply+=Math.max(20,Number(o.bayWait)||0);
  if(o.state==='supplier-transit'||o.state==='in-transit'||o.state==='approaching-bay')supply+=12;
  const dep=P()?.db?.(s)?.depots?.find(d=>d.id===o.depotId);if(!dep)return null;
  const bay=Array.isArray(o.bay)?o.bay:dep.pos;
  const path=Q()?.maintenanceWorkerPath?.(bay,dep.pos);
  if(!path?.length)return null;
  const pending=Math.max(1,(Number(o.count)||1)-(Number(o.stored)||0));
  supply+=Math.max(18,pending*(14+2*path.length));
  work+=supply;
 }
 if(!Number.isFinite(work)||work<0)return null;
 return {seconds:Math.round(work),conditional:status==='queued'||['incoming','waitingBay','unloading','putaway'].includes(status)};
}
function snapshot(s=Q()?.state?.()){
 if(!s)return [];
 T()?.appendJobs?.(s);
 return (T()?.db?.(s)?.jobs||[]).map(j=>{
  const ps=partState(s,j),status=stageOf(s,j,ps),eta=estimated(s,j,ps,status),machineUnit=E()?.unit?.(j.type,j.pos,s);
  return {id:j.id,key:j.key,type:j.type,pos:j.pos,stage:j.stage,status,eta,restartOnly:!!(j.workDone&&j.resumeStage==='restart'),part:ps.code,stock:ps.stock,incoming:ps.incoming,orderId:ps.order?.id??null,orderState:ps.order?.state??null,workerId:j.workerId??null,blocked:j.blocked||'',fault:!!machineUnit?.fault,partCollected:!!j.partCollected,laborDue:laborRemaining(s,j),progress:Math.max(0,Math.min(100,j.stage==='return'?100:Math.round(100*(Number(j.elapsedWork)||0)/(Number(j.totalWork)||1))))};
 });
}
function missing(s,code){const jobs=(T()?.db?.(s)?.jobs||[]).filter(j=>j.stage==='queued'&&!j.fieldCache&&partCode(j)===code);return Math.max(0,jobs.length-(P()?.available?.(s,code)||0)-partState(s,jobs[0]||{type:code}).incoming);}
function purchase(jobId,opts={}){
 const s=Q()?.state?.(),j=T()?.db?.(s)?.jobs?.find(x=>x.id===Number(jobId));if(!j||j.stage!=='queued'||j.fieldCache)return {ok:false,reason:'not-needed'};
 const code=partCode(j),gap=missing(s,code);if(!gap)return {ok:false,reason:'already-covered'};
 const prior=partState(s,j).incoming,urgent=j.kind!=='service'&&(P()?.priority?.(s,j)||0)>112;
 return P()?.order?.(code,Math.min(10,gap),{confirm:opts.confirm!==false,auto:!!opts.auto,express:!!(opts.express??urgent),allowAdditional:prior>0})||{ok:false,reason:'supplier-unavailable'};
}
function setAuto(on){const s=Q()?.state?.();if(!s)return false;const c=db(s),tech=T()?.db?.(s);
 if(on&&!c.auto){if(!window.confirm(t().automatic))return false;c.wasTechAuto=!!tech.auto;tech.auto=true;c.auto=true;}
 if(!on&&c.auto){c.auto=false;tech.auto=!!c.wasTechAuto;}
 Q()?.persist?.();render();return true;
}
function tick(dt){const s=Q()?.state?.();if(!s?.running||!(dt>0))return;const c=db(s);const records=snapshot(s);
 if(c.auto){const tech=T()?.db?.(s);tech.auto=true;
  const seen=new Set();const current=Q()?.gameTimeAbsolute?.()||0;
  for(const row of records.filter(r=>r.stage==='queued')){if(seen.has(row.part))continue;seen.add(row.part);
   if(missing(s,row.part)<=0)continue;
   if((Number(c.attempts[row.part])||-Infinity)+20>current)continue;
   c.attempts[row.part]=current;
   const result=purchase(row.id,{auto:true,confirm:false});
   if(!result.ok){c.lastError=result.reason;}
  }
 }
 for(const row of records){const value=[row.stage,row.status,row.orderState||'',row.partCollected?'taken':''].join('|');
  if(c.last[row.key]!==value){c.last[row.key]=value;c.timeline.unshift({key:row.key,type:row.type,pos:row.pos,stage:row.status,at:Q()?.gameTimeAbsolute?.()||0});c.timeline.length=Math.min(80,c.timeline.length);}}
 const active=new Set(records.map(r=>r.key));for(const k of Object.keys(c.last))if(!active.has(k))delete c.last[k];
}
let expanded=true;
function node(tag,cls,text){const x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=text;return x;}
function render(){const host=document.getElementById('dl236Tracker'),s=Q()?.state?.();if(!host||!s)return;
 const words=t(),d=db(s),rows=snapshot(s),doing=rows.filter(r=>r.stage!=='queued').length;
 const title=document.getElementById('dl236Title'),summary=document.getElementById('dl236Summary'),body=document.getElementById('dl236Body'),toggle=document.getElementById('dl236Toggle'),auto=document.getElementById('dl236Auto');
 title.textContent='🔧 '+words.title;summary.textContent=rows.length?`${rows.length} ${words.summary} · ${doing} ${words.working}`:words.noFault;
 const subtitle=document.getElementById('dl229Sub');if(subtitle&&rows.length)subtitle.textContent=`${rows.length} · ${words.title}`;
 toggle.textContent=expanded?'−':'+';toggle.setAttribute('aria-expanded',String(expanded));body.hidden=!expanded;auto.checked=d.auto;
 document.getElementById('dl236AutoLabel').textContent=words.auto;document.getElementById('dl236Hint').textContent=words.autoHint+' '+words.delay;
 const items=document.getElementById('dl236Rows');items.replaceChildren();if(!expanded)return;
 if(!rows.length)items.append(node('p','dl236-empty',words.noFault));
 for(const r of rows.slice(0,8)){
  const card=node('article','dl236-card'),head=node('div','dl236-card-head'),text=node('strong',null,`${machine(r.type)} · ${r.pos}`),state=node('span','dl236-status',words[r.status]||r.status);
  head.append(text,state);card.append(head);
  const stock=node('small','dl236-part',`${words.parts}: ${r.part} · ${words.stock} ${r.stock} · ${words.pending} ${r.incoming}${r.orderId?' · #'+r.orderId:''}`);card.append(stock);if(r.laborDue>0)card.append(node('small',null,`${words.labour}: €${Math.ceil(r.laborDue)}`));
  const time=r.eta?(r.eta.seconds===0?words.return:`${words.eta}: ${words.estimate} ${r.eta.seconds} ${words.game}${r.eta.conditional?' '+words.after:''}`):words.unknown;
  card.append(node('small','dl236-eta',time));
  const bar=node('div','dl236-progress');bar.setAttribute('role','progressbar');bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax','100');bar.setAttribute('aria-valuenow',String(r.progress));const fill=node('i');fill.style.width=r.progress+'%';bar.append(fill);card.append(bar);
  if(r.stage==='queued'){const actions=node('div','dl236-actions');if(['needsPart','failed'].includes(r.status)&&missing(s,r.part)>0){const buy=node('button',null,words.order);buy.type='button';buy.dataset.dl236Buy=String(r.id);actions.append(buy);}if(r.stock>0||r.restartOnly){const assign=node('button',null,words.assign);assign.type='button';assign.dataset.dl236Dispatch=String(r.id);actions.append(assign);}card.append(actions);}
  items.append(card);
 }
 const timeline=document.getElementById('dl236History');timeline.replaceChildren();for(const e of d.timeline.slice(0,3))timeline.append(node('span',null,`${machine(e.type)} ${e.pos}: ${words[e.stage]||e.stage}`));
}
function bind(){const parent=document.getElementById('dl229Body');if(!parent||document.getElementById('dl236Tracker'))return;
 const host=node('section','dl236-tracker');host.id='dl236Tracker';host.innerHTML='<div class="dl236-head"><div><strong id="dl236Title"></strong><small id="dl236Summary" role="status"></small></div><button type="button" id="dl236Toggle" aria-expanded="true" aria-controls="dl236Body">−</button></div><div id="dl236Body"><label class="dl236-switch"><input id="dl236Auto" type="checkbox"><span id="dl236AutoLabel"></span></label><small class="dl236-hint" id="dl236Hint"></small><div id="dl236Rows"></div><div class="dl236-history" id="dl236History"></div></div>';
 parent.insertBefore(host,parent.firstChild);
 host.querySelector('#dl236Toggle').onclick=()=>{expanded=!expanded;render();};
 host.querySelector('#dl236Auto').onchange=e=>{if(!setAuto(e.target.checked))e.target.checked=db().auto;};
 host.addEventListener('click',e=>{const buy=e.target.closest('[data-dl236-buy]'),send=e.target.closest('[data-dl236-dispatch]');if(buy)purchase(+buy.dataset.dl236Buy);if(send)T()?.dispatch?.(+send.dataset.dl236Dispatch);render();});
 document.addEventListener('change',e=>{if(e.target.id==='languageSelect')render();});setInterval(()=>{if(!document.hidden)render();},1600);render();
}
window.DocklineChain236={db,snapshot,partState,estimated,missing,purchase,setAuto,tick,render,version:'2.3.6'};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
})();

