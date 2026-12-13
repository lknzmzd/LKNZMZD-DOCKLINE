
/* Dockline v2.2.5 — Conveyor Maintenance, Fault States & Signal Failures.
 * Only completed conveyor crossings create wear; rendering does not.
 * Fault interlocks stop entry to a merge but let the carton already inside leave.
 * State stored per warehouse site in existing company saves. No automatic charges.
 */
(()=>{'use strict';
const Q=()=>window.DocklineQA, M=()=>window.DocklineMerge223;
const $=id=>document.getElementById(id);
const TR={
 en:{name:'🔧 Conveyor Maintenance & Faults',subtitle:'Track merge wear, failed signals and blocked machinery.',show:'Show maintenance',dispatch:'Dispatch technician',hide:'Hide maintenance',empty:'No conveyor merge units installed. Build a connected junction first.',summary:'{n} merge units · {faults} faults · {service} need service',health:'Condition',crossings:'Cartons passed',service:'Service',repair:'Repair',fault:'Fault',healthy:'Healthy',needs:'Maintenance needed',jammed:'Jammed',offline:'Offline',signal:'Signal failure',gate:'Stuck diverter gate',sensor:'Blocked scanner sensor',tile:'Tile',cost:'Cost',view:'View merge',confirm:'Spend €{cost} to {action} merge {tile}?',noFunds:'Not enough money for maintenance.',done:'Maintenance completed. Merge released if its route is clear.',mode:'Fault control',enabled:'On — wear and faults',disabled:'Pause new wear and faults',info:'Faults stop new entry even in Monitor only or when wear generation is paused. Cartons already inside may clear. Repairs require approval.',low:'No urgent failures. Preventive service reduces wear before a breakdown.',paused:'Waiting for repair',wear:'Wear',costNote:'Service €180 (reduces wear). Fault repair prices: signal €650 · diverter €900 · sensor €350.',alert:'Merge {tile}: {name}. Cartons held until repaired.'},
 de:{name:'🔧 Förderbandwartung & Fehler',subtitle:'Verschleiß, Signalausfälle und blockierte Maschinen überwachen.',show:'Wartung anzeigen',dispatch:'Techniker senden',hide:'Wartung ausblenden',empty:'Keine Förderband-Zusammenführung installiert. Erst einen Knoten bauen.',summary:'{n} Knoten · {faults} Defekte · {service} Wartungsbedarf',health:'Zustand',crossings:'Kartons transportiert',service:'Warten',repair:'Reparieren',fault:'Defekt',healthy:'Gesund',needs:'Wartung nötig',jammed:'Blockiert',offline:'Offline',signal:'Signalausfall',gate:'Umleiter klemmt',sensor:'Scanner blockiert',tile:'Feld',cost:'Kosten',view:'Knoten zeigen',confirm:'€{cost} für {action} an Knoten {tile} ausgeben?',noFunds:'Nicht genügend Geld.',done:'Wartung abgeschlossen. Freigabe bei freier Strecke.',mode:'Fehlersteuerung',enabled:'Ein — Verschleiß und Ausfälle',disabled:'Neue Schäden pausieren',info:'Defekte verhindern neue Einfahrten auch im Beobachtungsmodus. Kartons im Knoten dürfen ihn verlassen. Keine automatischen Kosten.',low:'Keine akuten Defekte. Vorsorge senkt den Verschleiß.',paused:'Wartet auf Reparatur',wear:'Verschleiß',costNote:'Wartung €180. Reparatur: Signal €650 · Umleiter €900 · Sensor €350.',alert:'Knoten {tile}: {name}. Kartons warten auf Reparatur.'},
 pl:{name:'🔧 Konserwacja przenośnika',subtitle:'Zużycie zbiegu, awarie sygnałów i blokady urządzeń.',show:'Pokaż konserwację',dispatch:'Wyślij technika',hide:'Ukryj konserwację',empty:'Brak zbudowanych zbieżnych pasów. Zbuduj połączony węzeł.',summary:'{n} węzłów · {faults} awarii · {service} wymaga serwisu',health:'Stan',crossings:'Kartony przejechały',service:'Serwis',repair:'Napraw',fault:'Awaria',healthy:'Sprawny',needs:'Wymaga serwisu',jammed:'Zacięty',offline:'Offline',signal:'Awaria sygnału',gate:'Zablokowany rozdzielacz',sensor:'Zablokowany skaner',tile:'Pole',cost:'Koszt',view:'Pokaż węzeł',confirm:'Wydać €{cost} na {action} węzła {tile}?',noFunds:'Za mało środków.',done:'Konserwacja zakończona. Węzeł odblokowany, jeśli trasa jest wolna.',mode:'Sterowanie awariami',enabled:'Wł. — zużycie i awarie',disabled:'Wstrzymaj nowe uszkodzenia',info:'Awaria zatrzymuje nowe kartony, nawet w trybie obserwacji. Karton wewnątrz może wyjechać. Brak opłat automatycznych.',low:'Brak pilnych awarii. Serwis obniża zużycie.',paused:'Czeka na naprawę',wear:'Zużycie',costNote:'Serwis €180. Naprawa: sygnał €650 · rozdzielacz €900 · czujnik €350.',alert:'Węzeł {tile}: {name}. Kartony czekają na naprawę.'},
 az:{name:'🔧 Konveyer texniki xidməti',subtitle:'Birləşmə aşınması, siqnal nasazlığı və bloklanan qurğular.',show:'Xidməti göstər',dispatch:'Texnik göndər',hide:'Xidməti gizlət',empty:'Birləşmə qurğusu yoxdur. Əvvəlcə bağlı konveyer düyünü tik.',summary:'{n} birləşmə · {faults} nasazlıq · {service} xidmət lazımdır',health:'Vəziyyət',crossings:'Keçən qutular',service:'Xidmət',repair:'Təmir',fault:'Xəta',healthy:'Sağlam',needs:'Xidmət lazımdır',jammed:'Tıxanıb',offline:'Offline',signal:'Siqnal xətası',gate:'Yönləndirici ilişib',sensor:'Skaner sensoru tutulub',tile:'Xana',cost:'Qiymət',view:'Birləşməni göstər',confirm:'{tile} birləşməsi üçün {action} xidmətinə €{cost} xərclənsin?',noFunds:'Kifayət qədər pul yoxdur.',done:'Xidmət bitdi. Yol boşdursa giriş açılır.',mode:'Nasazlıq nəzarəti',enabled:'Aktiv — aşınma və nasazlıqlar',disabled:'Yeni nasazlıqları dayandır',info:'Nasazlıq yeni girişi dayandırır, izləmə rejimində də. Daxildə olan qutu çıxa bilər. Avtomatik ödəniş yoxdur.',low:'Təcili nasazlıq yoxdur. Xidmət aşınmanı azaldır.',paused:'Təmir gözləyir',wear:'Aşınma',costNote:'Xidmət €180. Təmir: siqnal €650 · yönləndirici €900 · sensor €350.',alert:'Birləşmə {tile}: {name}. Qutular təmir gözləyir.'},
 ru:{name:'🔧 Обслуживание конвейера',subtitle:'Износ узлов, сбои сигналов и заблокированная механика.',show:'Показать обслуживание',dispatch:'Направить техника',hide:'Скрыть обслуживание',empty:'Нет конвейерных узлов слияния. Сначала постройте соединённый узел.',summary:'{n} узлов · {faults} неисправностей · {service} нужна профилактика',health:'Состояние',crossings:'Коробок прошло',service:'Обслужить',repair:'Починить',fault:'Сбой',healthy:'Исправно',needs:'Нужно обслуживание',jammed:'Заклинило',offline:'Отключено',signal:'Сбой сигнала',gate:'Заклинил отводящий клапан',sensor:'Заблокирован сканер',tile:'Клетка',cost:'Стоимость',view:'Показать узел',confirm:'Потратить €{cost} на {action} узла {tile}?',noFunds:'Недостаточно денег.',done:'Ремонт выполнен. Вход открыт, если путь свободен.',mode:'Контроль отказов',enabled:'Вкл. — износ и сбои',disabled:'Приостановить новые сбои',info:'Сбой запрещает новый въезд даже в режиме наблюдения. Коробка в узле может его покинуть. Автосписаний нет.',low:'Серьёзных отказов нет. Профилактика уменьшает износ.',paused:'Ожидание ремонта',wear:'Износ',costNote:'Профилактика €180. Ремонт: сигнал €650 · отвод €900 · сканер €350.',alert:'Узел {tile}: {name}. Коробки ждут ремонта.'}
};
const T=()=>TR[window.DocklineI18n?.getLanguage?.()]||TR.en;
const fmt=(s,args={})=>s.replace(/\{(\w+)\}/g,(_,k)=>String(args[k]??''));
const coord=p=>p[0]+','+p[1];
const REPAIR={signal:650,gate:900,sensor:350};
const SERVICE=180;
const state=()=>Q()?.state?.();
let panelOpen=false,lastRender='',lastSite=null,lastObserved=null;
function db(s=state()){
 if(!s)return {enabled:false,units:{}};
 if(!s.conveyorMaintenance225 || typeof s.conveyorMaintenance225!=='object'||Array.isArray(s.conveyorMaintenance225))s.conveyorMaintenance225={enabled:true,units:{}};
 const d=s.conveyorMaintenance225; if(!d.units||typeof d.units!=='object'||Array.isArray(d.units))d.units={};if(typeof d.enabled!=='boolean')d.enabled=true;
 return d;
}
function geometry(s=state()){
 const keys=new Set();if(!s?.grid)return keys;
 for(let y=0;y<s.grid.length;y++)for(let x=0;x<(s.grid[y]?.length||0);x++){
  if(s.grid[y][x]!=='conveyor')continue;
  let neighbors=0;
  for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]])if(s.grid[y+dy]?.[x+dx]==='conveyor')neighbors++;
  if(neighbors>=3)keys.add(`${x},${y}`);
 }
 // Discover shared dynamic merge approaches in one pass, avoiding O(job²).
 const approaches=new Map();
 for(const j of s.jobs||[]){const route=j.beltActive?j.beltRoute:j.conveyorActive?j.conveyorRoute:null;if(!route)continue;
  for(let i=1;i<route.length-1;i++){const p=route[i];if(s.grid[p[1]]?.[p[0]]!=='conveyor')continue;
   const k=coord(p);if(!approaches.has(k))approaches.set(k,new Set());
   approaches.get(k).add(coord(route[i-1]));
  }
 }
 for(const [k,parents] of approaches)if(parents.size>1)keys.add(k);
 return keys;
}

function unit(key,s=state()){
 if(!geometry(s).has(key))return null;
 const d=db(s);if(!d.units[key])d.units[key]={wear:0,passes:0,fault:null,serviceCount:0,repairs:0,checkpoints:0};
 return d.units[key];
}
function condition(u){return u?.fault?(u.fault==='signal'?'offline':'jammed'):(Number(u?.wear||0)>=55?'needs':'healthy');}
function units(s=state()){
 if(!s)return [];
 const keys=[...geometry(s)]; const stored=db(s).units;
 return keys.map(key=>({key,unit:stored[key]||{wear:0,passes:0,fault:null,serviceCount:0},status:condition(stored[key])}));
}
function recordCrossing(j,route,from,to,site){
 const s=state();if(!s||!db(s).enabled||!(to>from)||!Array.isArray(route)||Math.floor(to+1e-8)<=Math.floor(from+1e-8))return;
 const merged=geometry(s);const d=db(s),start=Math.floor(from+1e-8)+1,end=Math.min(route.length-2,Math.floor(to+1e-8));
 for(let n=start;n<=end;n++){
  const key=coord(route[n]);if(!merged.has(key))continue;
  const u=unit(key,s);if(!u)continue;
  u.passes+=1;u.wear=Math.min(100,Math.round((u.wear+0.48)*100)/100);
  // A seeded, reproducible wear-driven fault roll. No RNG in rendering/inspection.
  // Requires substantial actual traffic; simple waiting/paused time never causes wear.
  if(u.wear>=72&&!u.fault&&u.passes%17===0){
   const hash=(u.passes*31+Number(s.seed||0)+Number(site||1)*127+key.split(',').reduce((a,v)=>a+Number(v)*17,0))>>>0;
   if(hash%4===0){u.fault=['signal','gate','sensor'][hash%3];u.checkpoints=u.passes;}
  }
 }
}
function blockedEntry(j,route,progress,delta,s=state()){
 if(!s||!Array.isArray(route)||delta<=0)return delta;
 const faults=db(s).units;if(!Object.values(faults).some(u=>u?.fault))return delta;
 const stored=faults,merged=geometry(s);let allow=delta;
 // Apply faults even in monitor-only mode: unsafe/unknown signals cannot grant entry.
 for(let i=Math.floor(progress)+1;i<route.length-1&&i<=Math.floor(progress+delta+1e-8);i++){
  const k=coord(route[i]);if(!merged.has(k)||!stored[k]?.fault)continue;
  allow=Math.min(allow,Math.max(0,i-progress-0.0001));break;
 }
 return allow;
}
function faultFor(key,s=state()){return db(s).units?.[key]?.fault||null;}
function cost(key,s=state()){const u=unit(key,s);if(!u)return null;return u.fault?(REPAIR[u.fault]||900):SERVICE;}
function service(key,ask=true,options={}){const s=state(),u=unit(key,s),d=db(s),t=T();if(!u)return {ok:false,reason:'missing'};
 const price=cost(key,s),credit=Math.min(price,Math.max(0,Number(options.credit)||0)),due=price-credit,repair=!!u.fault,action=repair?t.repair:t.service;
 if(!repair&&u.wear<1)return {ok:false,reason:'not-needed'};
 if(s.cash<due)return {ok:false,reason:'funds'};
 if(ask && !window.confirm(fmt(t.confirm,{cost:price,action,tile:key})))return {ok:false,reason:'cancel'};
 // Re-check after confirmation. No partial charges.
 if(!geometry(s).has(key)||s.cash<due||cost(key,s)!==price)return {ok:false,reason:'stale'};
 s.cash-=due;s.expenses+=due;
 if(due>0)window.DocklineFinance?.tagExpense?.(due,Q()?.currentSiteId?.()||1,'warehouse.conveyor.maintenance',repair?'Merge '+key+' repair':'Merge '+key+' preventive maintenance');
 if(repair){u.fault=null;u.repairs=(u.repairs||0)+1;u.wear=12;}
 else{u.wear=Math.max(0,Math.round((u.wear-43)*100)/100);u.serviceCount=(u.serviceCount||0)+1;}
 Q()?.persist?.();render(true);return {ok:true,spent:due,repair,wear:u.wear};
}
function failForTest(key,kind='signal'){
 const u=unit(key);if(!u||!REPAIR[kind])return false;
 u.fault=kind;return true;
}
function statusMessage(key,u,t=T()){
 const status=condition(u),tag=t[status]||status;
 return u?.fault?`${tag} · ${t[u.fault]||u.fault}`:tag;
}
function render(force=false){
 const s=state(),root=$('dl225Maintenance');if(!s||!root)return;
 const t=T(),data=units(s),d=db(s),faults=data.filter(v=>v.unit.fault).length,serviceCount=data.filter(v=>v.status==='needs').length;
 const signature=JSON.stringify([window.DocklineI18n?.getLanguage?.(),Q()?.currentSiteId?.(),panelOpen,d.enabled,Math.round(s.cash),data.map(v=>[v.key,v.unit.wear,v.unit.fault,v.unit.passes])]);
 if(!force&&signature===lastRender)return;lastRender=signature;
 $('dl225Title').textContent=t.name;$('dl225Subtitle').textContent=t.subtitle;$('dl225Toggle').textContent=panelOpen?t.hide:t.show;$('dl225Toggle').setAttribute('aria-expanded',String(panelOpen));
 $('dl225Body').hidden=!panelOpen;
 if(!panelOpen)return;
 $('dl225ModeText').textContent=t.mode;
 const mode=$('dl225Mode');mode.replaceChildren(new Option(t.enabled,'on'),new Option(t.disabled,'off'));mode.value=d.enabled?'on':'off';
 $('dl225Summary').textContent=fmt(t.summary,{n:data.length,faults,service:serviceCount});$('dl225Hint').textContent=t.info;
 $('dl225Cost').textContent=t.costNote;
 const container=$('dl225Rows');container.replaceChildren();
 if(!data.length){const p=document.createElement('p');p.textContent=t.empty;container.append(p);return;}
 for(const v of data){const row=document.createElement('div');row.className='dl225-row';const name=document.createElement('div');name.className='dl225-description';
  const title=document.createElement('strong');title.textContent=`${t.tile} ${v.key} · ${statusMessage(v.key,v.unit,t)}`;
  const detail=document.createElement('small');detail.textContent=`${t.wear}: ${Math.round(v.unit.wear||0)}% · ${t.crossings}: ${v.unit.passes||0}`;
  const track=document.createElement('div');track.className='dl225-track';const fill=document.createElement('span');fill.style.width=Math.min(100,Math.max(0,Number(v.unit.wear||0)))+'%';track.append(fill);
  name.append(title,detail,track);
  const controls=document.createElement('div');controls.className='dl225-actions';
  const view=document.createElement('button');view.type='button';view.dataset.view=v.key;view.textContent=t.view;
  const btn=document.createElement('button');btn.type='button';btn.dataset.service=v.key;btn.disabled=!v.unit.fault&&v.unit.wear<1;btn.textContent=`${window.DocklineMaintenanceTeams226?(v.unit.fault?t.repair:t.service)+' · '+t.dispatch:(v.unit.fault?t.repair:t.service)+' · €'+cost(v.key,s)}`;
  controls.append(view,btn);row.append(name,controls);container.append(row);
 }
}
function drawMap({ctx,camera,proj,state:s}){if(!ctx||!camera||!proj||!s)return;
 const sc=camera.scale||1;
 for(const v of units(s)){
  if(v.status==='healthy')continue;
  const [x,y]=v.key.split(',').map(Number),p=proj(x+.5,y+.5,23);
  const danger=!!v.unit.fault,red=v.unit.fault==='signal'?'#f96464':'#ff8e69',color=danger?red:'#ffca65';
  ctx.save();ctx.fillStyle='rgba(11,21,31,.87)';ctx.strokeStyle=color;ctx.lineWidth=Math.max(1.2,1.4*sc);
  ctx.beginPath();ctx.arc(p[0],p[1],7.5*sc,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.fillStyle=color;ctx.font=`bold ${Math.max(10,11*sc)}px system-ui`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(danger?'!':'⚠',p[0],p[1]);
  if(danger){ctx.strokeStyle=red;ctx.lineWidth=Math.max(1,1.8*sc);ctx.beginPath();ctx.moveTo(p[0]-9*sc,p[1]+5*sc);ctx.lineTo(p[0]+9*sc,p[1]-5*sc);ctx.stroke();}
  ctx.restore();
 }
}
function patch(){const merge=M();if(!merge||merge.__dl225)return;merge.__dl225=true;
 const originalPermit=merge.permit.bind(merge),originalDraw=merge.drawMap.bind(merge);
 merge.permit=(j,route,progress,delta,site)=>{const granted=originalPermit(j,route,progress,delta,site);return blockedEntry(j,route,progress,granted);};
 merge.drawMap=(args)=>{originalDraw(args);drawMap(args);window.DocklineMaintenanceTeams226?.drawMap?.(args);};
}
function bind(){patch();const root=$('dl225Maintenance');if(!root)return;
 $('dl225Toggle').addEventListener('click',()=>{panelOpen=!panelOpen;render(true);});
 $('dl225Mode').addEventListener('change',ev=>{const s=state();db(s).enabled=ev.target.value==='on';Q()?.persist?.();render(true);});
 $('dl225Rows').addEventListener('click',ev=>{
  const view=ev.target.closest('[data-view]');if(view){const [x,y]=view.dataset.view.split(',').map(Number);
    if(innerWidth<=830)$('mobileCloseOps')?.click();window.DocklineFloors205?.selectFloor?.(1);window.DocklineGraphics?.manualCamera?.();Q()?.focusAt?.(x+.5,y+.5,2.2);return;}
  const action=ev.target.closest('[data-service]');if(!action)return;
  const out=window.DocklineMaintenanceTeams226?.request?.(action.dataset.service)??service(action.dataset.service,true);if(!out.ok&&out.reason!=='cancel')window.alert(window.DocklineMaintenanceTeams226?.errorText?.(out.reason)||T().noFunds);
 });
 setInterval(()=>{if(panelOpen)render();},1600);render(true);
}
window.DocklineMaintenance225={db,geometry,units,unit,condition,faultFor,blockedEntry,recordCrossing,service,refresh:()=>render(true),testFault:failForTest,drawMap};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
})();

