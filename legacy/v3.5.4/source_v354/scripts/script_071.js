
/* Dockline v2.3.0 – warehouse-wide equipment reliability + technician simulation. Simulation-facing
   wear/fault gates + explicit repair/replacement transactions. No save migration. */
(()=>{'use strict';
const Q=()=>window.DocklineQA, F=()=>window.DocklineFinance, T=()=>window.DocklineI18n;
const C={sort:{name:'Weighing station',replace:5200,repair:780,service:190,wear:.68},pack:{name:'Packing machine',replace:6400,repair:920,service:240,wear:.62},conveyor:{name:'Conveyor motor',replace:1850,repair:420,service:120,wear:.25},charge:{name:'Charging station',replace:3900,repair:600,service:160,wear:.10}};
const LANG={
 en:['Warehouse Equipment Reliability','Wear, age, repairs and replacement decisions for weighing, packing, conveyor motors and chargers.','Show equipment','Hide equipment','Condition','Age','Completed cycles','Downtime','Repair','Replace','Service','A technician visit is not simulated for these newly supported machines; confirmed servicing uses a timed shutdown. Existing merge technicians remain unchanged.','Healthy','Maintenance due','Failed','Repair in progress','No installed equipment','Repair or replace only after inspecting costs. Predictions of avoided losses are not proven.','View','Active jobs may pause safely while equipment is down.','Confirmed equipment expense','Cancel','Insufficient funds','Unnecessary replacement','Machine replaced','Maintenance completed'],
 de:['Zuverlässigkeit der Lagertechnik','Verschleiß, Alter, Reparaturen und Austausch für Waagen, Packgeräte, Fördermotoren und Lader.','Geräte anzeigen','Geräte schließen','Zustand','Alter','Zyklen','Stillstand','Reparieren','Ersetzen','Warten','Für diese Geräte ist noch kein Technikerweg simuliert; bestätigter Service dauert Spielzeit.','Gut','Wartung nötig','Defekt','Reparatur läuft','Keine Geräte','Kosten und Nutzen vor Kauf prüfen.','Anzeigen','Arbeit pausiert bei Ausfall.','Gerätekosten bestätigen','Abbrechen','Zu wenig Geld','Austausch nicht nötig','Gerät ersetzt','Wartung beendet'],
 pl:['Niezawodność urządzeń magazynowych','Zużycie, wiek, naprawy i wymiana wag, pakowarek, silników i ładowarek.','Pokaż sprzęt','Ukryj sprzęt','Stan','Wiek','Cykle','Przestój','Napraw','Wymień','Serwis','Nowe urządzenia mają czas naprawy, ale bez animowanej wizyty technika.','Sprawny','Wymaga serwisu','Awaria','Naprawa trwa','Brak sprzętu','Sprawdź opłacalność przed zakupem.','Zobacz','Praca wstrzymana przy awarii.','Potwierdź koszt','Anuluj','Brak środków','Wymiana niepotrzebna','Wymieniono','Serwis zakończony'],
 az:['Anbar avadanlığının etibarlılığı','Tərəzi, qablaşdırma, konveyer mühərriki və şarj qurğularının aşınması, yaşı və təmiri.','Avadanlığı göstər','Gizlət','Vəziyyət','Yaş','Dövr','Dayanma','Təmir','Dəyiş','Xidmət','Yeni avadanlıqlarda texnik gedişi modelləşdirilmir; təsdiqli təmir oyun vaxtı aparılır.','Sağlam','Xidmət lazımdır','Nasaz','Təmir gedir','Avadanlıq yoxdur','Alışdan əvvəl xərcləri yoxla.','Bax','Nasazlıq zamanı iş dayanır.','Xərci təsdiqlə','Ləğv','Pul çatmır','Dəyişməyə ehtiyac yoxdur','Dəyişdirildi','Xidmət bitdi'],
 ru:['Надежность оборудования склада','Износ, возраст, ремонт и замена весов, упаковщиков, моторов и зарядок.','Показать оборудование','Скрыть','Состояние','Возраст','Циклы','Простой','Ремонт','Заменить','Обслужить','Для новых типов оборудования выезд техника пока не моделируется; ремонт требует игрового времени.','Работает','Нужно ТО','Неисправно','Ремонтируется','Нет оборудования','Сравните стоимость перед покупкой.','Показать','При отказе работа приостанавливается.','Подтвердить расход','Отмена','Недостаточно денег','Замена не нужна','Заменено','ТО завершено']};
const W=()=>LANG[T()?.getLanguage?.()]||LANG.en;
const time=()=>Number(Q()?.gameTimeAbsolute?.()||0);
const validType=t=>Object.hasOwn(C,t);
const key=(type,pos)=>`${type}:${String(pos)}`;
function db(s=Q()?.state?.()){
 if(!s)return {units:{},history:[]};
 if(!s.equipment229||typeof s.equipment229!=='object'||Array.isArray(s.equipment229))s.equipment229={units:{},history:[]};
 const d=s.equipment229;d.units ||= {};d.history ||= [];return d;
}
function installed(type,pos,s=Q()?.state?.()){
 if(!validType(type)||!s?.grid)return false;
 const [x,y]=String(pos).split(',').map(Number);
 return Number.isInteger(x)&&Number.isInteger(y)&&s.grid[y]?.[x]===type;
}
function unit(type,pos,s=Q()?.state?.()){
 if(!installed(type,pos,s))return null;
 const d=db(s),id=key(type,pos);
 if(!d.units[id])d.units[id]={type,pos,installedAt:time(),wear:0,cycles:0,fault:null,repairs:0,services:0,replacements:0,downSeconds:0,repairUntil:null,serial:1};
 return d.units[id];
}
function healthy(type,pos,s=Q()?.state?.()){const u=unit(type,pos,s);return !u||(!u.fault&&u.repairUntil==null&&!u.technician230);}
function worked(type,pos,count=1,s=Q()?.state?.()){
 const u=unit(type,pos,s);if(!u||u.fault||u.repairUntil!=null)return false;
 const n=Math.max(0,Math.min(10000,Number(count)||0));u.cycles+=n;u.wear=Math.min(100,Math.round((u.wear+C[type].wear*n)*100)/100);
 if(u.wear>=78&&Math.floor(u.cycles)%29===0&&n>0){u.fault='failure';u.failures=(u.failures||0)+1;u.lastFailedAt=time();}
 return true;
}
function permitRoute(route,progress,delta,s=Q()?.state?.()){
 if(!Array.isArray(route)||delta<=0)return delta;
 for(let i=Math.floor(progress)+1;i<route.length-1&&i<=Math.floor(progress+delta+1e-8);i++){
  const pt=route[i],pos=pt?.join(',');if(pos&&!healthy('conveyor',pos,s))return Math.max(0,Math.min(delta,i-progress-.0001));
 }
 return delta;
}
function passageRoute(route,oldProgress,progress,s=Q()?.state?.()){
 if(!Array.isArray(route)||progress<=oldProgress)return;
 for(let i=Math.floor(oldProgress+1e-8)+1;i<=Math.min(route.length-2,Math.floor(progress+1e-8));i++){
  const p=route[i];if(p)worked('conveyor',p.join(','),1,s);
 }
}
function tick(dt,s=Q()?.state?.()){
 if(!s||!(dt>0))return;
 const d=db(s);
 for(const u of Object.values(d.units)){
  if(!installed(u.type,u.pos,s))continue;
  if(u.fault||u.repairUntil!=null||u.technician230)u.downSeconds=(u.downSeconds||0)+dt;
  if(u.repairUntil!=null){u.repairUntil=Math.max(0,u.repairUntil-dt);if(u.repairUntil<=0){u.repairUntil=null;u.fault=null;u.wear=Math.max(0,Math.min(u.wear,12));d.history.push({kind:'repair-completed',key:key(u.type,u.pos),at:time()});}}
 }
 if(d.history.length>200)d.history=d.history.slice(-200);
}
function price(type,action){const c=C[type];return c?.[action]??null;}
function canReplace(u){return !!u.fault||u.wear>=55||u.repairs>=2;}
function action(type,pos,kind,confirm=true){const s=Q()?.state?.(),u=unit(type,pos,s),cost=price(type,kind);if(!s||!u||cost==null)return {ok:false,reason:'missing'};
 if((kind==='repair'||kind==='service')&&window.DocklineService230)return window.DocklineService230.requestEquipment(type,pos,kind,{confirm});
 if(u.technician230)return {ok:false,reason:'busy'};
 if(u.repairUntil!=null)return {ok:false,reason:'busy'};
 if(kind==='repair'&&!u.fault)return {ok:false,reason:'not-needed'};
 if(kind==='service'&&u.fault)return {ok:false,reason:'fault-needs-repair'};
 if(kind==='service'&&u.wear<1)return {ok:false,reason:'not-needed'};
 if(kind==='replace'&&!canReplace(u))return {ok:false,reason:'not-needed'};
 if(s.cash<cost)return {ok:false,reason:'funds'};
 if(confirm&&!window.confirm(`${W()[18]}: ${C[type].name} ${pos}, €${cost}?`))return {ok:false,reason:'cancel'};
 if(!installed(type,pos,s)||s.cash<cost||u.repairUntil!=null)return {ok:false,reason:'stale'};
 const d=db(s),snapshot={type,pos,at:time(),kind,cost,oldWear:u.wear,oldCycles:u.cycles,oldFailures:u.failures||0,oldDowntime:u.downSeconds||0,oldAge:Math.max(0,(time()-(Number.isFinite(u.installedAt)?u.installedAt:time()))/3600),serial:u.serial};
 s.cash-=cost;s.expenses=(s.expenses||0)+cost;
 F()?.tagExpense?.(cost,Q()?.currentSiteId?.()||1,'warehouse.equipment.'+kind,`${C[type].name} ${pos} ${kind}`);
 d.history.push(snapshot);
 if(kind==='replace'){window.DocklineService230?.cancelQueued?.(key(type,pos));Object.assign(u,{installedAt:time(),wear:0,cycles:0,fault:null,repairs:0,services:0,downSeconds:0,repairUntil:null,serial:(u.serial||1)+1,failures:0,replacements:(u.replacements||0)+1});}
 if(kind==='repair'){u.repairs++;u.repairUntil=16;}
 if(kind==='service'){u.services++;u.repairUntil=8;u.wear=Math.max(0,u.wear-42);}
 Q()?.persist?.();render();return {ok:true,spent:cost,kind};
}
function installedList(s=Q()?.state?.()){
 if(!s)return [];const list=[];
 for(let y=0;y<(s.grid?.length||0);y++)for(let x=0;x<s.grid[y].length;x++){
  const type=s.grid[y][x];if(!validType(type))continue;
  const u=unit(type,`${x},${y}`,s);list.push({type,pos:`${x},${y}`,unit:u,condition:u.fault?'failed':u.repairUntil!=null?'repairing':u.wear>=55?'needs':'healthy'});
 }
 return list.sort((a,b)=>({failed:0,repairing:1,needs:2,healthy:3}[a.condition]-{failed:0,repairing:1,needs:2,healthy:3}[b.condition])||b.unit.wear-a.unit.wear);
}
function fmtAge(u){return Math.max(0,(time()-(Number.isFinite(u.installedAt)?u.installedAt:time()))/3600).toFixed(1)+'h';}
let open=false;
function render(){const root=document.getElementById('dl229Equipment'),s=Q()?.state?.();if(!root||!s)return;const t=W(),list=installedList(s);
 document.getElementById('dl229Title').textContent=t[0];document.getElementById('dl229Sub').textContent=t[1];document.getElementById('dl229Toggle').textContent=open?t[3]:t[2];document.getElementById('dl229Body').hidden=!open;if(!open)return;
 const faults=list.filter(x=>x.unit.fault).length,needs=list.filter(x=>x.unit.wear>=55).length;
 document.getElementById('dl229Summary').textContent=`${list.length} ${t[4].toLowerCase()} · ${faults} ${t[14].toLowerCase()} · ${needs} ${t[13].toLowerCase()}`;
 const rows=document.getElementById('dl229Rows');rows.replaceChildren();
 for(const item of list.slice(0,50)){
  const u=item.unit,card=document.createElement('div');card.className='dl229-item';
  const head=document.createElement('strong');head.textContent=`${C[item.type].name} · ${item.pos} · ${t[({healthy:12,needs:13,failed:14,repairing:15})[item.condition]]}`;
  const stats=document.createElement('small');stats.textContent=`${t[4]} ${Math.round(u.wear)}% · ${t[5]} ${fmtAge(u)} · ${t[6]} ${Math.round(u.cycles)} · ${t[7]} ${Math.round(u.downSeconds||0)}s · #${u.serial||1}`;
  const actions=document.createElement('div');actions.className='dl229-actions';
  for(const kind of ['repair','service','replace']){const btn=document.createElement('button');btn.type='button';btn.dataset.kind=kind;btn.dataset.type=item.type;btn.dataset.pos=item.pos;btn.textContent=`${t[{repair:8,replace:9,service:10}[kind]]} · €${price(item.type,kind)}`;btn.disabled=!!u.technician230||u.repairUntil!=null||s.cash<price(item.type,kind)||(kind==='repair'&&!u.fault)||(kind==='replace'&&!canReplace(u))||(kind==='service'&&(u.wear<1||!!u.fault));actions.append(btn);}
  card.append(head,stats,actions);rows.append(card);
 }
 const foot=document.getElementById('dl229Foot');foot.textContent='Repairs require an assigned on-shift technician and real movement. '+t[16]+' '+t[19]+` ${db(s).history.length} recorded maintenance transactions.`;
}
function drawMap({ctx,camera,proj,state:s}){if(!ctx||!camera||!proj||!s)return;const scale=camera.scale||1;for(const [id,u] of Object.entries(db(s).units)){
 if(!installed(u.type,u.pos,s)||!(u.fault||u.wear>=55||u.repairUntil!=null))continue;
 const [x,y]=u.pos.split(',').map(Number),p=proj(x+.5,y+.5,22);ctx.save();ctx.fillStyle=u.fault?'#ff6b65':u.repairUntil!=null?'#89ddfa':'#f6cb70';ctx.beginPath();ctx.arc(p[0],p[1],5*scale,0,Math.PI*2);ctx.fill();ctx.fillStyle='#13202c';ctx.font=`bold ${Math.max(8,9*scale)}px sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(u.fault?'!':u.repairUntil!=null?'⚒':'▲',p[0],p[1]);ctx.restore();
 }}
function bind(){if(!document.getElementById('dl229Equipment'))return;document.getElementById('dl229Toggle').addEventListener('click',()=>{open=!open;render();});document.getElementById('dl229Rows').addEventListener('click',e=>{const b=e.target.closest('[data-kind]');if(!b)return;const out=action(b.dataset.type,b.dataset.pos,b.dataset.kind,true);if(!out.ok&&out.reason!=='cancel')window.alert(W()[out.reason==='funds'?21:22]);render();});setInterval(()=>{if(open)render();},1800);render();}
window.DocklineEquipment229={db,unit,healthy,worked,permitRoute,passageRoute,tick,price,action,installedList,drawMap,refresh:render};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
})();

