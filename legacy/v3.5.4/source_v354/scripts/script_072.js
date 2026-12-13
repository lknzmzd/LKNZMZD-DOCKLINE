
/* Dockline v2.3.1 — real-location spare parts, deliveries and dispatch decisions.
   Stock is paid for at order time; reserved on assignment; consumed ONLY after the
   assigned technician physically reaches the stockroom. No phantom part creation. */
(()=>{'use strict';
const Q=()=>window.DocklineQA, T=()=>window.DocklineService230;
const PRICES={sort:500,pack:620,conveyor:270,charge:380,sort_service:70,pack_service:85,conveyor_service:45,charge_service:55};
const TRANS={en:['Spare-parts logistics','Stockroom','Available','Reserved','In transit','Order','Auto-restock below','Auto-restock','Delivery','Emergency','Critical','Normal','Collect at stockroom','No stock; order spare parts','Buy and deliver spare','Order costs are charged once and parts become available only after delivery.','Add stockroom','Location'],de:['Ersatzteillogistik','Teilelager','Verfügbar','Reserviert','Unterwegs','Bestellen','Nachbestellen unter','Auto-Nachschub','Lieferung','Notfall','Kritisch','Normal','Im Lager abholen','Kein Bestand; Ersatzteil bestellen','Teil bestellen','Bestellung wird einmal bezahlt und erst nach Lieferung verfügbar.','Teilelager bauen','Position'],pl:['Logistyka części','Magazyn części','Dostępne','Zarezerwowane','W drodze','Zamów','Zamów poniżej','Automatyczny zapas','Dostawa','Awaria','Pilne','Zwykłe','Odbierz z magazynu','Brak części; zamów','Kup część','Płatność raz, dostępne po dostawie.','Dodaj magazyn','Lokalizacja'],az:['Ehtiyat hissələri logistikası','Hissə anbarı','Mövcud','Rezerv','Yoldadır','Sifariş','Minimum ehtiyat','Avto sifariş','Çatdırılma','Təcili','Vacib','Adi','Anbardan götür','Hissə yoxdur; sifariş edin','Sifariş ver','Ödəniş bir dəfə tutulur, hissə yalnız çatdıqdan sonra mövcuddur.','Anbar əlavə et','Yer'],ru:['Логистика запчастей','Склад деталей','Доступно','Резерв','В пути','Заказать','Минимальный запас','Автозаказ','Доставка','Аварийно','Важно','Обычно','Забрать со склада','Нет деталей: заказ','Купить деталь','Оплата один раз, наличие после доставки.','Создать склад','Место']};
const tx=()=>TRANS[window.DocklineI18n?.getLanguage?.()]||TRANS.en;
const LABELS={en:['Weighing part','Packing part','Conveyor motor part','Charger part','Service kit'],de:['Waagenteil','Verpackungsteil','Fördermotor','Ladeteil','Wartungssatz'],pl:['Część wagi','Część pakowarki','Silnik taśmy','Część ładowarki','Zestaw serwisowy'],az:['Çəki hissəsi','Qablaşdırma hissəsi','Konveyer motoru','Şarj hissəsi','Xidmət dəsti'],ru:['Деталь весов','Деталь упаковщика','Мотор конвейера','Деталь зарядки','Комплект ТО']};
function name(k){const v=LABELS[window.DocklineI18n?.getLanguage?.()]||LABELS.en;const idx={sort:0,pack:1,conveyor:2,charge:3}[k.replace('_service','')]||0;return k.endsWith('_service')?v[4]+' — '+v[idx]:v[idx];}
const coordinate=p=>p[0]+','+p[1];
function free(s,pos){let [x,y]=pos;return x>=0&&y>=0&&x<s.w&&y<s.h&&Q()?.maintenanceWorkerPath?.(pos,pos)?.length>0;}
function site(s){const supply=s.spareLogistics231;return supply;}
function depotPoint(s,exclusions=new Set()){
 const valid=(x,y)=>x>=0&&y>=0&&x<s.w&&y<s.h&&!exclusions.has(x+','+y)&&!['sort','pack','conveyor','charge'].includes(s.grid?.[y]?.[x])&&Q()?.maintenanceWorkerPath?.([x,y],[x,y])?.length>0;
 for(const kind of ['inbound','sort','pack'])for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++)if(s.grid[y][x]===kind){for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])if(valid(x+dx,y+dy))return [x+dx,y+dy];}
 for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++)if(valid(x,y))return [x,y];return null;
}
function db(s=Q()?.state?.()){
 if(!s)return {depots:[],orders:[],next:1,auto:false,threshold:1};
 if(!s.spareLogistics231){
  const old=s.warehouseTechnicians230?.parts||{};const point=depotPoint(s);
  s.spareLogistics231={depots:point?[{id:1,pos:point,stock:{...old},reserved:{}}]:[],orders:[],next:2,auto:false,threshold:1,used:0,day:s.day};
  // Migrate v2.3.0 in-progress repair tickets without purchasing their paid parts twice.
  // The older version stored parts directly on a job instead of in a stockroom.
  const depot=s.spareLogistics231.depots[0];
  for(const j of s.warehouseTechnicians230?.jobs||[]){
   if(j.stage==='queued'||!j.partReserved||!depot)continue;
   const code=j.partCode||(j.kind==='service'?j.type+'_service':j.type);
   j.partCode=code;
   if(['collect','collect-time'].includes(j.stage)){
    depot.stock[code]=(depot.stock[code]||0)+1;depot.reserved[code]=(depot.reserved[code]||0)+1;
    j.depotId=depot.id;j.depot=depot.pos;j.partCollected=false;j.partConsumed=false;
   }else{
    // Already physically collected under v2.3.0; retain it on the existing job.
    j.partCollected=true;j.partConsumed=true;j.partReserved=false;
   }
  }
 }
 const d=site(s);
 if(!Array.isArray(d.depots))d.depots=[];if(!Array.isArray(d.orders))d.orders=[];
 d.next=Math.max(2,Number(d.next)||2);d.auto=d.auto===true;d.threshold=Math.max(0,Math.min(5,Number(d.threshold)||1));
 if(d.day!==s.day){d.day=s.day;d.used=0;}
 for(const dep of d.depots){dep.stock ||= {};dep.reserved ||= {};for(const k of Object.keys(PRICES)){dep.stock[k]=Math.max(0,Math.floor(Number(dep.stock[k])||0));dep.reserved[k]=Math.max(0,Math.min(dep.stock[k],Math.floor(Number(dep.reserved[k])||0)));}}
 return d;
}
function available(s,type){return db(s).depots.reduce((n,x)=>n+Math.max(0,(x.stock[type]||0)-(x.reserved[type]||0)),0);}
function depotFor(s,type,worker,target){
 const opts=[];const start=worker?Q()?.lifePosition?.(worker)||[worker.x,worker.y]:null;
 for(const dep of db(s).depots){if((dep.stock[type]||0)-(dep.reserved[type]||0)<=0)continue;
  const from=start?Q()?.maintenanceWorkerPath?.([Math.round(start[0]),Math.round(start[1])],dep.pos):null;
  const to=Q()?.maintenanceWorkerPath?.(dep.pos,target);
  if(to?.length&&(!start||from?.length))opts.push({dep,point:dep.pos,score:(from?.length||0)+to.length});
 }
 return opts.sort((a,b)=>a.score-b.score)[0]||null;
}
function reserve(s,depId,type){const dep=db(s).depots.find(d=>d.id===depId);if(!dep||(dep.stock[type]||0)-(dep.reserved[type]||0)<1)return false;dep.reserved[type]=(dep.reserved[type]||0)+1;return true;}
function collect(s,job){if(job.partCollected)return true;const dep=db(s).depots.find(d=>d.id===job.depotId);const key=job.partCode;if(!dep||(dep.reserved[key]||0)<1||(dep.stock[key]||0)<1)return false;
 dep.reserved[key]--;dep.stock[key]--;job.partCollected=true;job.partReserved=false;job.partConsumed=true;job.collectedAt=Q()?.gameTimeAbsolute?.()||0;syncLegacy(s);return true;
}
function release(s,job){if(!job.partReserved||job.partCollected)return;const dep=db(s).depots.find(d=>d.id===job.depotId),k=job.partCode;if(dep)dep.reserved[k]=Math.max(0,(dep.reserved[k]||0)-1);job.partReserved=false;syncLegacy(s);}
function syncLegacy(s){const d=db(s),old=T()?.db?.(s);if(!old)return;for(const k of Object.keys(PRICES))old.parts[k]=d.depots.reduce((n,x)=>n+(x.stock[k]||0)-(x.reserved[k]||0),0);}
function order(type,count=1,opts={}){
 const s=Q()?.state?.(),d=db(s),price=PRICES[type];if(!s||!price)return {ok:false,reason:'missing'};
 count=Math.max(1,Math.min(10,Math.floor(Number(count)||1)));const cost=price*count,techn=T()?.db?.(s);if(s.cash<cost)return {ok:false,reason:'funds'};
 if(opts.auto&&(!techn?.auto||!(techn?.used+cost<=techn?.budget)))return {ok:false,reason:'budget'};
 if(!opts.auto&&opts.confirm!==false&&!window.confirm(`${tx()[14]}: ${count} × €${price} = €${cost}. ${tx()[15]}`))return {ok:false,reason:'cancel'};
 const depot=db(s).depots[0];if(!depot)return {ok:false,reason:'route'};
 s.cash-=cost;s.expenses=(s.expenses||0)+cost;window.DocklineFinance?.tagExpense?.(cost,Q()?.currentSiteId?.()||1,'warehouse.spares.order','Stockroom delivery');
 const id=d.next++;d.orders.push({id,type,count,depotId:depot.id,remaining:45+count*8,cost,createdAt:Q()?.gameTimeAbsolute?.()||0,state:'in-transit'});
 if(opts.auto)techn.used+=cost;Q()?.persist?.();return {ok:true,orderId:id,cost};
}
function tick(dt){const s=Q()?.state?.();if(!s?.running||!(dt>0))return;const d=db(s);
 for(const o of d.orders){if(o.state!=='in-transit')continue;o.remaining=Math.max(0,o.remaining-dt);if(o.remaining>0)continue;const dep=d.depots.find(x=>x.id===o.depotId);if(!dep){o.state='needs-stockroom';continue;}dep.stock[o.type]=(dep.stock[o.type]||0)+o.count;o.state='delivered';o.deliveredAt=Q()?.gameTimeAbsolute?.()||0;}
 if(d.auto&&T()?.db?.(s)?.auto){
  const demand=new Set((T()?.db?.(s)?.jobs||[]).filter(j=>j.stage==='queued').map(j=>j.kind==='service'?j.type+'_service':j.type));
  for(const type of demand){const incoming=d.orders.filter(o=>o.type===type&&o.state==='in-transit').reduce((n,o)=>n+o.count,0);if(available(s,type)+incoming<d.threshold)order(type,d.threshold-available(s,type)-incoming,{auto:true});}}
 syncLegacy(s);
}
function priority(s,j){const u=window.DocklineEquipment229?.unit?.(j.type,j.pos,s);let score={sort:80,pack:65,conveyor:70,charge:50}[j.type]||40;
 const jobs=s.jobs||[];const affected=jobs.filter(x=>JSON.stringify(x).includes(j.pos));score+=Math.min(35,affected.length*8);if(j.type==='sort'&&(s.boxes||[]).some(b=>b.status==='toScale'))score+=20;
 if(j.type==='pack'&&jobs.some(x=>x.kind==='retrieve'))score+=20;if(u?.fault)score+=10;score+=Math.min(18,((Q()?.gameTimeAbsolute?.()||0)-(j.createdAt||0))/90);return Math.round(score);
}
function addStockroom(){const s=Q()?.state?.(),d=db(s),fee=500;if(!s||s.cash<fee)return {ok:false,reason:'funds'};const pos=depotPoint(s,new Set(d.depots.map(dep=>coordinate(dep.pos))));if(!pos)return {ok:false,reason:'route'};
 if(!window.confirm(`${tx()[16]} €${fee}?`))return {ok:false,reason:'cancel'};
 s.cash-=fee;s.expenses=(s.expenses||0)+fee;d.depots.push({id:d.next++,pos,stock:{},reserved:{}});Q()?.persist?.();return {ok:true,pos};}
let open=false;
function render(){const elem=document.getElementById('dl231Logistics'),s=Q()?.state?.();if(!elem||!s)return;const d=db(s),l=tx();document.getElementById('dl231Title').textContent=l[0];document.getElementById('dl231Toggle').textContent=open?'−':'+';document.getElementById('dl231Body').hidden=!open;if(!open)return;
 const stock=document.getElementById('dl231Stock');stock.replaceChildren();for(const dep of d.depots){const row=document.createElement('p');row.textContent=`${l[1]} #${dep.id} @ ${coordinate(dep.pos)}: `+Object.keys(PRICES).filter(k=>!k.endsWith('_service')).map(k=>`${name(k)} ${dep.stock[k]||0} (${l[3]} ${dep.reserved[k]||0})`).join(' · ');stock.append(row);}
 const ship=document.getElementById('dl231Orders');ship.replaceChildren();for(const o of d.orders.filter(o=>o.state!=='delivered').slice(0,12)){const p=document.createElement('p');p.textContent=`#${o.id} ${name(o.type)} ×${o.count} · ${l[4]} ${Math.ceil(o.remaining||0)}s · €${o.cost}`;ship.append(p);}
 document.getElementById('dl231AutoLabel').textContent=l[7];document.getElementById('dl231Auto').checked=d.auto;document.getElementById('dl231ThresholdLabel').textContent=l[6];document.getElementById('dl231Threshold').value=d.threshold;
 const select=document.getElementById('dl231Type');for(const opt of select.options)opt.textContent=name(opt.value)+' · €'+PRICES[opt.value];document.getElementById('dl231Note').textContent=l[15];document.getElementById('dl231OrderButton').textContent=l[14];document.getElementById('dl231DepotButton').textContent=l[16];}
function bind(){if(!document.getElementById('dl231Logistics'))return;document.getElementById('dl231Toggle').onclick=()=>{open=!open;render();};document.getElementById('dl231OrderButton').onclick=()=>{const type=document.getElementById('dl231Type').value;order(type,1);render();};document.getElementById('dl231DepotButton').onclick=()=>{addStockroom();render();};document.getElementById('dl231Auto').onchange=e=>{if(e.target.checked&&!window.confirm(`${tx()[7]}?`)){e.target.checked=false;return;}db().auto=e.target.checked;Q()?.persist?.();render();};document.getElementById('dl231Threshold').onchange=e=>{db().threshold=Math.min(5,Math.max(0,Number(e.target.value)||0));Q()?.persist?.();render();};setInterval(()=>{if(open)render();},1200);render();}
function drawMap({ctx,camera,proj,state:s}){const scale=camera?.scale||1;if(!ctx||!proj||!s)return;for(const dep of db(s).depots){const p=proj(dep.pos[0]+.5,dep.pos[1]+.5,19);ctx.save();ctx.fillStyle='#e1aa50';ctx.fillRect(p[0]-11*scale,p[1]-7*scale,22*scale,12*scale);ctx.strokeStyle='#303941';ctx.strokeRect(p[0]-11*scale,p[1]-7*scale,22*scale,12*scale);ctx.fillStyle='#102b32';ctx.font=`bold ${Math.max(8,8*scale)}px sans-serif`;ctx.textAlign='center';ctx.fillText('PARTS',p[0],p[1]);ctx.restore();}
 for(const o of db(s).orders.filter(x=>x.state==='in-transit')){const dep=db(s).depots.find(x=>x.id===o.depotId);if(!dep)continue;const p=proj(dep.pos[0]+.5,dep.pos[1]+.5,35);ctx.save();ctx.fillStyle='#bdf0d4';ctx.font=`bold ${Math.max(8,9*scale)}px sans-serif`;ctx.fillText('🚚 '+Math.ceil(o.remaining)+'s',p[0],p[1]-13*scale);ctx.restore();}}
window.DocklineParts231={db,depotPoint,available,depotFor,reserve,collect,release,order,tick,priority,drawMap,render,syncLegacy,prices:PRICES};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
})();

