
/* Dockline v2.2.4 — Realistic Conveyor Merge Machinery & Visual Signals.
 * The active belt job retains its chosen path. Only the amount of permitted
 * progress within a tick may be reduced at a shared conveyor merge tile.
 * Visual merge machinery is synchronized to actual reservations, occupancy,
 * and waiting cartons so players can watch the control decision unfold.
 */
(()=>{'use strict';
const $=id=>document.getElementById(id),Q=()=>window.DocklineQA;
const TXT={
 en:{title:'🔀 Merge Machinery & Visual Signals',subtitle:'Show realistic merge units, signals and safe carton release at shared conveyor tiles.',show:'Show merge machinery',hide:'Hide merge machinery',mode:'Control mode',priority:'Release priority',window:'Forecast horizon',auto:'Automatic safe release',monitor:'Monitor only',fair:'Longest waiting first',outbound:'Outbound orders first',secs:'game seconds',none:'No shared merge congestion forecast yet. Connected routes need active cartons before predictions become meaningful.',summary:'{merges} shared merge(s) · {arrivals} predicted approach(es) · {held} waiting at merges · {downstream} destination warning(s)',approach:'Approaching cartons',held:'Waiting cartons',tile:'Tile',forecast:'Next',focus:'View merge',warn:'Both available lanes can still lead to a full downstream station. Fix station capacity before adding another lane.',high:'Likely merge queue',low:'No immediate merge conflict',protected:'Moving cartons retain their routes; only entry into a shared tile is briefly held. No construction, hiring or spending.',unknown:'Visual signals are based on current reservations, occupancy and live routes. Forecasts are not guaranteed future rates.',scale:'Weighing station buffer is full',dest:'Destination capacity warning',noTraffic:'No confirmed traffic yet',count:'cartons',rule:'Merge queue',reserved:'Reserved lane',free:'Clear to enter',waitingState:'Waiting at barrier',occupiedState:'Merge occupied',monitorState:'Monitoring only'},
 de:{title:'🔀 ZUSAMMENFÜHRUNGSTECHNIK & SIGNALE',subtitle:'Zeigt Merge-Module, Signale und sichere Freigaben an gemeinsamen Förderbandfeldern.',show:'Technik anzeigen',hide:'Technik ausblenden',mode:'Modus',priority:'Freigabepriorität',window:'Prognosehorizont',auto:'Automatisch sicher freigeben',monitor:'Nur beobachten',fair:'Längste Wartezeit',outbound:'Versand zuerst',secs:'Spielsekunden',none:'Noch kein Stau an Zusammenführungen vorhergesagt. Erst aktive Kartons liefern Messwerte.',summary:'{merges} Knoten · {arrivals} Anfahrten · {held} wartend · {downstream} Zielwarnungen',approach:'Anfahrende Kartons',held:'Wartende Kartons',tile:'Feld',forecast:'Nächste',focus:'Knoten zeigen',warn:'Beide Wege können zur selben vollen Station führen. Erst Zielkapazität prüfen.',high:'Stau wahrscheinlich',low:'Kein unmittelbarer Konflikt',protected:'Fahrende Kartons behalten ihren Weg. Nur die Einfahrt in einen Knoten kann kurz warten. Keine Kosten.',unknown:'Signale beruhen auf aktuellen Reservierungen, Belegung und Routen; keine garantierte Leistung.',scale:'Waagenpuffer voll',dest:'Zielkapazität',noTraffic:'Noch kein Verkehr',count:'Kartons',rule:'Knoten',reserved:'Reservierte Spur',free:'Freie Einfahrt',waitingState:'Wartet an Schranke',occupiedState:'Knoten belegt',monitorState:'Nur Überwachung'},
 pl:{title:'🔀 MECHANIKA ŁĄCZENIA I SYGNAŁY',subtitle:'Pokazuj moduły łączenia, sygnały i bezpieczne wpuszczanie kartonów na wspólne odcinki.',show:'Pokaż mechanikę',hide:'Ukryj mechanikę',mode:'Tryb',priority:'Priorytet',window:'Horyzont prognozy',auto:'Automatycznie bezpiecznie',monitor:'Tylko obserwacja',fair:'Najdłuższe oczekiwanie',outbound:'Najpierw wysyłka',secs:'sekund gry',none:'Brak prognozowanych zatorów. Potrzebny ruch kartonów.',summary:'{merges} zbiegi · {arrivals} dojazdy · {held} czeka · {downstream} ostrzeżeń',approach:'Nadjeżdżające kartony',held:'Oczekujące kartony',tile:'Pole',forecast:'Następne',focus:'Pokaż zbieg',warn:'Obie trasy mogą prowadzić do tego samego pełnego stanowiska. Sprawdź pojemność.',high:'Możliwa kolejka',low:'Bez konfliktu',protected:'Kartony zachowują trasę. Wstrzymywane jest tylko wejście na wspólne pole, bez wydatków.',unknown:'Sygnały bazują na rezerwacjach, zajęciu i aktywnych trasach; to nie gwarancja wydajności.',scale:'Bufor wagi pełny',dest:'Brak pojemności',noTraffic:'Brak ruchu',count:'kartony',rule:'Zbieg',reserved:'Zarezerwowany pas',free:'Wjazd wolny',waitingState:'Czeka przy barierze',occupiedState:'Zbieg zajęty',monitorState:'Tylko monitoring'},
 az:{title:'🔀 BİRLƏŞMƏ AVADANLIĞI VƏ SİQNALLAR',subtitle:'Ümumi konveyer xətlərində real birləşmə avadanlığını və təhlükəsiz buraxılışı göstərir.',show:'Avadanlığı göstər',hide:'Avadanlığı gizlət',mode:'Rejim',priority:'Üstünlük',window:'Proqnoz müddəti',auto:'Avtomatik təhlükəsiz burax',monitor:'Yalnız izlə',fair:'Ən çox gözləyən əvvəl',outbound:'Göndəriş əvvəl',secs:'oyun saniyəsi',none:'Hələ sıxlıq gözlənilmir. Aktiv qutular olduqda proqnoz yaranacaq.',summary:'{merges} birləşmə · {arrivals} yaxınlaşma · {held} gözləyən · {downstream} xəbərdarlıq',approach:'Yaxınlaşan qutular',held:'Gözləyən qutular',tile:'Xana',forecast:'Sonrakı',focus:'Birləşməni göstər',warn:'Hər iki yol dolu stansiyaya gedə bilər. Əvvəl stansiya tutumunu yoxla.',high:'Növbə ehtimalı',low:'Yaxın konflikt yoxdur',protected:'Qutular marşrutunu saxlayır. Yalnız ümumi xanaya giriş bir az gözləyə bilər. Xərc yoxdur.',unknown:'Siqnallar aktiv rezervlərə, doluluğa və marşrutlara əsaslanır; məhsuldarlığa zəmanət deyil.',scale:'Çəki stansiyası doludur',dest:'Tutum xəbərdarlığı',noTraffic:'Aktiv qutu yoxdur',count:'qutu',rule:'Birləşmə',reserved:'Rezerv olunmuş zolaq',free:'Giriş açıqdır',waitingState:'Baryerdə gözləyir',occupiedState:'Birləşmə doludur',monitorState:'Yalnız izləmə'},
 ru:{title:'🔀 МЕХАНИКА СЛИЯНИЯ И СИГНАЛЫ',subtitle:'Показывает узлы слияния, сигналы и безопасный пропуск коробок на общих участках.',show:'Показать механику',hide:'Скрыть механику',mode:'Режим',priority:'Приоритет',window:'Горизонт прогноза',auto:'Автоматическая безопасная подача',monitor:'Только наблюдать',fair:'Сначала дольше ждущие',outbound:'Отгрузка в приоритете',secs:'игровых секунд',none:'Пока нет прогнозируемых заторов. Нужны активные перемещения.',summary:'{merges} слияний · {arrivals} подходов · {held} ожиданий · {downstream} предупреждений',approach:'Приближающиеся коробки',held:'Ждут',tile:'Клетка',forecast:'Следующие',focus:'Показать слияние',warn:'Обе линии могут вести к одной переполненной станции. Проверьте ёмкость.',high:'Вероятна очередь',low:'Нет конфликта',protected:'Коробки сохраняют маршруты; задерживается лишь вход на общий участок. Без затрат.',unknown:'Сигналы зависят от резервирования, занятости и текущих маршрутов; это не гарантия пропускной способности.',scale:'Буфер весов переполнен',dest:'Проблема ёмкости',noTraffic:'Нет движения',count:'коробок',rule:'Слияние',reserved:'Зарезервированная линия',free:'Въезд свободен',waitingState:'Ожидание у барьера',occupiedState:'Слияние занято',monitorState:'Только наблюдение'}
};
const loc=()=>TXT[window.DocklineI18n?.getLanguage?.()]||TXT.en;
const fmt=(s,a={})=>s.replace(/\{(\w+)\}/g,(_,k)=>String(a[k]??''));
const coord=p=>p[0]+','+p[1];
const floorIndex=progress=>Math.max(0,Math.floor(progress+1e-7));
const jobRoute=j=>j.beltActive?j.beltRoute:j.conveyorActive?j.conveyorRoute:null;
const jobProgress=j=>j.beltActive?Number(j.beltProgress||0):Number(j.conveyorProgress||0);
const jobSpeed=j=>j.beltActive?.55:.75;
const activeJobs=s=>(s?.jobs||[]).filter(j=>(j.beltActive&&j.beltRoute?.length)||(j.conveyorActive&&j.conveyorRoute?.length));
const perSite=new Map(); let expanded=false,lastRender='';
function store(site,s){let rt=perSite.get(site);if(!rt||rt.company!==s){rt={company:s,waiting:new Map(),snapshot:null,updated:0};perSite.set(site,rt);}return rt;}
function config(s){const cfg=s?.conveyorMerge223;return {mode:cfg?.mode==='monitor'?'monitor':'auto',priority:cfg?.priority==='outbound'?'outbound':'fair',horizon:[5,10,20].includes(Number(cfg?.horizon))?Number(cfg.horizon):10};}
function saveConfig(change){const s=Q()?.state?.();if(!s)return;const next=config(s);change(next);s.conveyorMerge223=next;Q()?.persist?.();render(true);}
function mergeTiles(s,jobs){
 const incoming=new Map();
 for(const j of jobs){const r=jobRoute(j)||[];for(let i=1;i<r.length-1;i++){
   const k=coord(r[i]);if(s.grid?.[r[i][1]]?.[r[i][0]]!=='conveyor')continue;
   if(!incoming.has(k))incoming.set(k,new Set());incoming.get(k).add(coord(r[i-1]));
 }}
 const merges=new Set();
 for(const [k,parents] of incoming)if(parents.size>1)merges.add(k);
 for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++)if(s.grid[y][x]==='conveyor'){
   let neighbors=0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])if(s.grid?.[y+dy]?.[x+dx]==='conveyor')neighbors++;
   if(neighbors>=3)merges.add(x+','+y);
 }
 return merges;
}
function startWait(rt,site,j,at){const id=String(j.id);if(!rt.waiting.has(id))rt.waiting.set(id,at);return rt.waiting.get(id);}
function isOutbound(j){return j.kind==='retrieve'&&((j.beltStep===j.step&&(j.flow===4?j.step===5:j.step===4))||j.step>=4);}
function sortQueue(a,b,cfg,rt,at){
 if(cfg.priority==='outbound'&&isOutbound(a)!==isOutbound(b))return isOutbound(a)?-1:1;
 const x=rt.waiting.get(String(a.id))??at,y=rt.waiting.get(String(b.id))??at;
 return x-y||String(a.id).localeCompare(String(b.id),undefined,{numeric:true});
}
function makeSnapshot(s,site,at,dt){
 const rt=store(site,s),jobs=activeJobs(s),merges=mergeTiles(s,jobs),cfg=config(s),occupied=new Map(),waiting=new Map();
 const liveIds=new Set(jobs.map(j=>String(j.id)));for(const k of rt.waiting.keys())if(!liveIds.has(k))rt.waiting.delete(k);
 for(const j of jobs){const route=jobRoute(j),idx=Math.min(route.length-1,floorIndex(jobProgress(j))),where=route[idx],k=coord(where);
   if(merges.has(k)){if(!occupied.has(k))occupied.set(k,[]);occupied.get(k).push(j);}
 }
 for(const j of jobs){const route=jobRoute(j),progress=jobProgress(j),speed=jobSpeed(j),current=Math.floor(progress),next=Math.min(route.length-1,current+1);
  if(next>=route.length-1)continue;
  const p=route[next],k=coord(p);if(!merges.has(k))continue;
  const crossing=progress+speed*dt>=next-1e-8;
  if(crossing){if(!waiting.has(k))waiting.set(k,[]);waiting.get(k).push(j);}
 }
 const winner=new Map();for(const [k,items] of waiting){items.sort((a,b)=>sortQueue(a,b,cfg,rt,at));winner.set(k,items[0].id);}
 const snap={at,dt,jobs,merges,occupied,waiting,winner,cfg};rt.snapshot=snap;rt.updated=at;return snap;
}
function beginTick(s,site,at,dt){return makeSnapshot(s,site,at,dt);}
function permit(j,route,progress,delta,site){const s=Q()?.state?.(),rt=store(site,s),snap=rt.snapshot;
 if(!snap||snap.cfg.mode==='monitor'||!route?.length||delta<=0)return delta;
 let allowed=delta;
 for(let next=Math.floor(progress)+1;next<route.length-1&&next<=Math.floor(progress+delta+1e-8);next++){
  const k=coord(route[next]);if(!snap.merges.has(k))continue;
  const occupiers=(snap.occupied.get(k)||[]).filter(other=>other.id!==j.id);
  const contender=snap.winner.get(k);
  if(occupiers.length||(contender!=null&&contender!==j.id)){
   const cap=Math.max(0,next-progress-0.0001);allowed=Math.min(allowed,cap);
   startWait(rt,site,j,snap.at);break;
  }
 }
 if(allowed===delta)rt.waiting.delete(String(j.id));
 return allowed;
}
function forecast(s=Q()?.state?.(),site=Q()?.currentSiteId?.(),includeLinks=false){
 if(!s)return {merges:[],downstream:[],total:0,held:0};
 const rt=store(site,s),jobs=activeJobs(s),merged=mergeTiles(s,jobs),cfg=config(s);
 const points=[];
 for(const k of merged){const events=[];for(const j of jobs){const route=jobRoute(j),progress=jobProgress(j),velocity=jobSpeed(j);
   for(let i=Math.max(1,Math.floor(progress));i<route.length-1;i++){
    if(coord(route[i])!==k)continue;
    const eta=Math.max(0,(i-progress)/velocity);if(eta<=cfg.horizon){events.push({id:j.id,eta,job:j});break;}
   }
  }
  const held=(rt.snapshot?.waiting.get(k)||[]).filter(j=>rt.waiting.has(String(j.id))).length;
  if(!events.length&&!held)continue;
  events.sort((a,b)=>a.eta-b.eta);const incoming=events.length;
  const overlapping=events.some((v,i)=>i>0&&v.eta-events[i-1].eta<1.4);
  points.push({key:k,tile:k.split(',').map(Number),incoming,held,eta:events[0]?.eta??0,overlapping,priority:cfg.priority,ids:events.map(e=>e.id)});
 }
 points.sort((a,b)=>(b.held+b.overlapping*2+b.incoming*.25)-(a.held+a.overlapping*2+a.incoming*.25));
 const downstream=[];
 for(const j of jobs){const route=jobRoute(j),end=route?.at(-1);if(!end)continue;
  if(s.grid?.[end[1]]?.[end[0]]==='sort'&&Q()?.scaleFree?.(coord(end))<=0){
   const key=coord(end);if(!downstream.some(d=>d.key===key))downstream.push({key,tile:end,kind:'scale',bothLanes:false});
  }
 }
 if(includeLinks){
  for(const link of window.DocklineBalancer222?.connections?.(s,site)||[]){
   const end=link.to,k=coord(end);
   if(link.lanes.length<2||s.grid?.[end[1]]?.[end[0]]!=='sort'||Q()?.scaleFree?.(k)>0)continue;
   const existing=downstream.find(d=>d.key===k);
   if(existing)existing.bothLanes=true;else downstream.push({key:k,tile:end,kind:'scale',bothLanes:true});
  }
 }
 return {merges:points,downstream,total:points.reduce((n,p)=>n+p.incoming,0),held:points.reduce((n,p)=>n+p.held,0),active:jobs.length,horizon:cfg.horizon};
}
function gatherVisualState(state=Q()?.state?.(),site=Q()?.currentSiteId?.()){
 const rt=store(site,state), snap=rt.snapshot || makeSnapshot(state,site,Q()?.gameTimeAbsolute?.()||0,.8);
 const details=[]; if(!snap) return details;
 for(const key of snap.merges){
  const tile=key.split(',').map(Number), inbound=new Map(), exits=new Map();
  for(const j of snap.jobs||[]){const route=jobRoute(j)||[]; for(let i=1;i<route.length-1;i++){
    if(coord(route[i])!==key)continue;
    const prev=route[i-1], next=route[i+1];
    if(prev){const pk=coord(prev); const entry=inbound.get(pk)||{tile:prev,jobs:[],winner:false,waiting:false,occupied:false}; entry.jobs.push(j); inbound.set(pk,entry);}
    if(next){const nk=coord(next); const ex=exits.get(nk)||{tile:next,count:0}; ex.count++; exits.set(nk,ex);} break;
  }}
  const waitingJobs=snap.waiting.get(key)||[];
  const occupiedJobs=snap.occupied.get(key)||[];
  for(const entry of inbound.values()){
    entry.waiting=entry.jobs.some(j=>waitingJobs.some(w=>w.id===j.id));
    entry.occupied=entry.jobs.some(j=>occupiedJobs.some(o=>o.id===j.id));
    entry.winner=entry.jobs.some(j=>snap.winner.get(key)===j.id);
  }
  if(![...inbound.values()].some(v=>v.winner) && inbound.size===1)[...inbound.values()][0].winner=true;
  details.push({key,tile,inbound:[...inbound.values()],exits:[...exits.values()]});
 }
 return details;
}
function laneStatus(entry,monitor){ if(monitor) return 'monitor'; if(entry.occupied) return 'occupied'; if(entry.waiting&&!entry.winner) return 'waiting'; if(entry.winner) return 'reserved'; return 'free'; }
function pulse(at,speed=2){ return 0.5+0.5*Math.sin(at*speed); }
function drawMap({ctx,camera,proj,state,siteId}){if(!ctx||!camera||!proj||!state)return;
 const fc=forecast(state,siteId), sc=camera.scale||1, now=(Q()?.gameTimeAbsolute?.()||state.time||0)/1000, visuals=gatherVisualState(state,siteId), cfg=config(state), monitor=cfg.mode==='monitor';
 const visualMap=new Map(visuals.map(v=>[v.key,v]));
 for(const m of fc.merges.slice(0,12)){
  const tile=m.tile, visual=visualMap.get(m.key), center=proj(tile[0]+.5,tile[1]+.5,13), r=11*sc;
  ctx.save();
  ctx.globalAlpha=.18; ctx.fillStyle='#0e1b25'; ctx.beginPath(); ctx.arc(center[0],center[1],16*sc,0,Math.PI*2); ctx.fill();
  ctx.globalAlpha=1;
  ctx.fillStyle='#243746'; ctx.strokeStyle='#89a8bb'; ctx.lineWidth=Math.max(1,1.2*sc);
  ctx.beginPath(); if(ctx.roundRect)ctx.roundRect(center[0]-8*sc,center[1]-8*sc,16*sc,16*sc,4*sc); else ctx.rect(center[0]-8*sc,center[1]-8*sc,16*sc,16*sc); ctx.fill(); ctx.stroke();
  for(const entry of (visual?.inbound||[])){
    const ex=entry.tile[0]-tile[0], ey=entry.tile[1]-tile[1];
    const status=laneStatus(entry,monitor);
    const base=proj(entry.tile[0]+.5,entry.tile[1]+.5,13);
    const sx=center[0]-ex*8*sc, sy=center[1]-ey*8*sc;
    const bx=center[0]-ex*5.5*sc, by=center[1]-ey*5.5*sc;
    const color=status==='reserved'?'#5ce08a':status==='waiting'?'#f3bf55':status==='occupied'?'#ff7a7a':status==='monitor'?'#8cd3ff':'#9fe870';
    ctx.strokeStyle='rgba(168,214,255,.45)'; ctx.lineWidth=Math.max(1,.9*sc); ctx.setLineDash([3*sc,3*sc]);
    ctx.beginPath(); ctx.moveTo(base[0],base[1]); ctx.lineTo(center[0]-ex*9.5*sc,center[1]-ey*9.5*sc); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle='#40525f'; ctx.lineWidth=Math.max(1,1.1*sc); ctx.beginPath(); ctx.moveTo(sx,sy); ctx.lineTo(sx-ex*4*sc,sy-ey*4*sc); ctx.stroke();
    ctx.fillStyle='#12222d'; ctx.beginPath(); ctx.arc(sx,sy,3.3*sc,0,Math.PI*2); ctx.fill();
    const lightPulse=.65+.35*pulse(now+(entry.jobs?.[0]?.id||0),5);
    ctx.fillStyle=status==='reserved'||status==='free'?`rgba(92,224,138,${lightPulse})`:status==='monitor'?`rgba(140,211,255,${lightPulse})`:`rgba(255,111,111,${lightPulse})`;
    ctx.beginPath(); ctx.arc(sx,sy,2*sc,0,Math.PI*2); ctx.fill();
    ctx.fillStyle=`rgba(141,231,255,${0.35+0.35*pulse(now*1.5+(entry.jobs?.length||1),6)})`; ctx.beginPath(); ctx.arc(bx,by,1.8*sc,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle=color; ctx.lineWidth=Math.max(1.5,1.8*sc); ctx.beginPath();
    if(status==='reserved' || status==='free' || status==='monitor'){
      ctx.moveTo(bx-ey*3*sc, by+ex*3*sc); ctx.lineTo(bx+ex*3.8*sc+ey*1.4*sc, by+ey*3.8*sc-ex*1.4*sc);
    }else{
      ctx.moveTo(bx-ey*3*sc, by+ex*3*sc); ctx.lineTo(bx+ey*3*sc, by-ex*3*sc);
    }
    ctx.stroke();
  }
  const exit=(visual?.exits||[]).sort((a,b)=>b.count-a.count)[0];
  if(exit){
    const ox=exit.tile[0]-tile[0], oy=exit.tile[1]-tile[1];
    ctx.strokeStyle='#f5d77c'; ctx.lineWidth=Math.max(2,2.2*sc); ctx.beginPath(); ctx.moveTo(center[0],center[1]);
    const open=0.25 + 0.15*pulse(now,4);
    ctx.lineTo(center[0]+ox*7*sc + (-oy)*open*10*sc, center[1]+oy*7*sc + ox*open*10*sc); ctx.stroke();
  }
  ctx.strokeStyle=m.overlapping?'#ff9b71':'#ffd884'; ctx.lineWidth=Math.max(1,1.4*sc); ctx.beginPath(); ctx.arc(center[0],center[1],r,0,Math.PI*2); ctx.stroke();
  ctx.fillStyle='#132533ec'; ctx.fillRect(center[0]-18*sc,center[1]-31*sc,36*sc,15*sc);
  ctx.font=`700 ${Math.max(8,8*sc)}px system-ui`; ctx.fillStyle='#fff2c6'; ctx.textAlign='center'; ctx.fillText('⇢ '+m.incoming,center[0],center[1]-20*sc);
  ctx.restore();
 }
}
function render(force=false){const root=$('dl223Merge'),s=Q()?.state?.();if(!root||!s)return;const cfg=config(s),t=loc(),site=Q()?.currentSiteId?.(),f=forecast(s,site,expanded),visuals=gatherVisualState(s,site);
 const sig=JSON.stringify([site,expanded,cfg,window.DocklineI18n?.getLanguage?.(),f.merges.map(v=>[v.key,v.incoming,v.held,v.overlapping]),f.downstream.map(d=>d.key)]);
 if(!force&&sig===lastRender)return;lastRender=sig;
 $('dl223Title').textContent=t.title;$('dl223Subtitle').textContent=t.subtitle;$('dl223Toggle').textContent=expanded?t.hide:t.show;$('dl223Toggle').setAttribute('aria-expanded',String(expanded));$('dl223Body').hidden=!expanded;
 if(!expanded)return;
 $('dl223ModeLabel').textContent=t.mode;$('dl223PriorityLabel').textContent=t.priority;$('dl223WindowLabel').textContent=t.window;
 $('dl223Mode').replaceChildren(new Option(t.auto,'auto'),new Option(t.monitor,'monitor'));$('dl223Mode').value=cfg.mode;
 $('dl223Priority').replaceChildren(new Option(t.fair,'fair'),new Option(t.outbound,'outbound'));$('dl223Priority').value=cfg.priority;
 $('dl223Window').replaceChildren(...[5,10,20].map(n=>new Option(`${n} ${t.secs}`,String(n))));$('dl223Window').value=String(cfg.horizon);
 $('dl223Summary').textContent=fmt(t.summary,{merges:f.merges.length,arrivals:f.total,held:f.held,downstream:f.downstream.length});
 const rows=$('dl223Recommendations');rows.replaceChildren();if(!f.merges.length&&!f.downstream.length){const p=document.createElement('p');p.textContent=t.none;rows.append(p);}
 for(const m of f.merges.slice(0,8)){
  const row=document.createElement('div');row.className='dl223-item';const text=document.createElement('div');
  const visual=(visuals.find(v=>v.key===m.key)||{}).inbound||[];
  const stateText=visual.some(v=>v.occupied)?t.occupiedState:visual.some(v=>v.waiting&&!v.winner)?t.waitingState:cfg.mode==='monitor'?t.monitorState:visual.some(v=>v.winner)?t.reserved:t.free;
  text.textContent=`${t.tile} ${m.key} · ${t.approach}: ${m.incoming} · ${t.held}: ${m.held} · ${t.forecast} ${m.eta.toFixed(1)}s · ${m.overlapping?t.high:t.low} · ${stateText}`;
  const b=document.createElement('button');b.type='button';b.dataset.coord=m.key;b.textContent=t.focus;row.append(text,b);rows.append(row);
 }
 for(const d of f.downstream){const p=document.createElement('p');p.className='dl223-warning';p.textContent=`${t.dest} ${d.key}: ${t.scale}. ${d.bothLanes?t.warn:''}`;rows.append(p);}
 $('dl223Footer').textContent=t.protected+' '+t.unknown;
}
function bind(){if(!$('dl223Merge'))return;$('dl223Toggle').addEventListener('click',()=>{expanded=!expanded;render(true);});
 $('dl223Mode').addEventListener('change',e=>saveConfig(v=>v.mode=e.target.value));
 $('dl223Priority').addEventListener('change',e=>saveConfig(v=>v.priority=e.target.value));
 $('dl223Window').addEventListener('change',e=>saveConfig(v=>v.horizon=Number(e.target.value)));
 $('dl223Recommendations').addEventListener('click',e=>{const b=e.target.closest('[data-coord]');if(!b)return;const [x,y]=b.dataset.coord.split(',').map(Number);if(innerWidth<=830)$('mobileCloseOps')?.click();window.DocklineFloors205?.selectFloor?.(1);window.DocklineGraphics?.manualCamera?.();Q()?.focusAt?.(x+.5,y+.5,1.8);});
 setInterval(()=>{if(expanded)render();},1500);render(true);
}
window.DocklineMerge223={beginTick,permit,forecast,drawMap,config,refresh:()=>render(true),debug:()=>({sites:[...perSite.keys()],activeJobs:activeJobs(Q()?.state?.()).length}),testSnapshot:makeSnapshot,visualState:gatherVisualState};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
})();

