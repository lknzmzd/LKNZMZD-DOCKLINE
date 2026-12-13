
/* Dockline v2.2.0 — Conveyor Throughput Diagnostics & Bottleneck Heatmap
 * Read-only instrumentation: records actual belt-tile crossings and observed station busy seconds.
 * All measurements are runtime-local (not a new save schema). No production mutations.
 */
(()=>{'use strict';
const WINDOW=60,MIN_OBSERVE=15,STALL_SEC=10,MAX_SITES=30;
const $=id=>document.getElementById(id),Q=()=>window.DocklineQA;
const TRANS={
 en:{title:'📊 Conveyor Flow Diagnostics',summary:'Observed movement, queues and station load—not predictions.',show:'Show diagnostics',hide:'Hide diagnostics',heatOn:'Heatmap: on',heatOff:'Heatmap: off',window:'Rolling 1-game-minute window · measured data only',noBelt:'No conveyor tiles built yet. Add a connected conveyor to start measuring segment flow.',notYet:'Collecting measurements',total:'Conveyor passages/min',active:'Observed conveyor tiles',stations:'Busy station time',note:'Passages count completed traversals of each tile, not unique shipped cartons.',tile:'Tile',type:'Type',rate:'Cartons/min',util:'Busy %',state:'State',action:'Focus',sort:'Weighing',pick:'Picking',pack:'Packing',conveyor:'Conveyor',idle:'Idle',running:'Moving',waiting:'Waiting',blocked:'Blocked',low:'Underused',high:'High load',normal:'Normal',unknown:'Not enough data',queue:'Queue',recommend:'Recommendations',quiet:'No demonstrated bottleneck yet; allow cartons to move before investing.',fix:'Inspect conveyor at tile {xy}: {reason}. Check incidents, route accessibility and downstream station capacity.',crowd:'Several cartons are using tile {xy}. Consider an alternative route or an additional connected line.',scale:'Station {xy} is under sustained load; check its queue and available workers before building another one.',idleInfo:'Tile {xy} has low measured use while other segments are busy. Review its connection before expanding.',stopped:'Carton progress stalled',incident:'Reported conveyor incident',queueReason:'Multiple cartons queued',measuring:'Monitoring started; rates appear after 15 game seconds',pause:'Simulation paused · values will resume when it runs',noQueue:'No station workload measured yet',sample:'Measured {secs}s of this 60s window'},
 de:{title:'📊 FÖRDERBAND-DIAGNOSE',summary:'Gemessene Bewegung, Warteschlangen und Auslastung – keine Prognosen.',show:'Diagnose anzeigen',hide:'Diagnose verbergen',heatOn:'Heatmap: an',heatOff:'Heatmap: aus',window:'Gleitendes 1-Spielminute-Fenster · nur Messdaten',noBelt:'Noch kein Förderband gebaut. Baue eine Verbindung, um den Materialfluss zu messen.',notYet:'Messdaten sammeln',total:'Passagen/Min.',active:'Förderbandsegmente',stations:'Stationsauslastung',note:'Passagen zählen Kacheldurchfahrten, nicht eindeutig versandte Kartons.',tile:'Kachel',type:'Typ',rate:'Kartons/Min.',util:'Aktiv %',state:'Status',action:'Fokus',sort:'Waage',pick:'Kommission.',pack:'Verpacken',conveyor:'Förderband',idle:'Leerlauf',running:'Läuft',waiting:'Warten',blocked:'Blockiert',low:'Geringe Nutzung',high:'Hohe Last',normal:'Normal',unknown:'Zu wenig Daten',queue:'Warteschlange',recommend:'Empfehlungen',quiet:'Noch kein nachgewiesener Engpass. Erst Warenfluss beobachten.',fix:'Förderband auf Kachel {xy} prüfen: {reason}. Störungen, Route und nachgelagerte Kapazität kontrollieren.',crowd:'Mehrere Kartons auf Kachel {xy}. Alternative Route oder weiteres Band erwägen.',scale:'Station {xy} ist stark ausgelastet. Warteschlange und Personal prüfen.',idleInfo:'Kachel {xy} ist wenig genutzt, während andere Segmente aktiv sind. Verbindung prüfen.',stopped:'Kartonbewegung steht',incident:'Förderbandstörung gemeldet',queueReason:'Mehrere Kartons warten',measuring:'Messung gestartet; Raten nach 15 Spielsekunden',pause:'Simulation pausiert · Werte werden danach aktualisiert',noQueue:'Keine Stationsarbeit gemessen',sample:'{secs}s im 60s-Fenster gemessen'},
 pl:{title:'📊 DIAGNOSTYKA PRZEPŁYWU',summary:'Rzeczywisty ruch, kolejki i obciążenie, nie prognozy.',show:'Pokaż diagnostykę',hide:'Ukryj diagnostykę',heatOn:'Mapa cieplna: wł.',heatOff:'Mapa cieplna: wył.',window:'Okno 1 minuty gry · tylko pomiary',noBelt:'Brak taśmociągu. Zbuduj połączenie, aby mierzyć przepływ.',notYet:'Zbieranie pomiarów',total:'Przejścia/min',active:'Segmenty przenośnika',stations:'Praca stacji',note:'Przejścia dotyczą pojedynczych pól, nie unikalnych wysłanych kartonów.',tile:'Pole',type:'Rodzaj',rate:'Kartony/min',util:'Aktywne %',state:'Status',action:'Pokaż',sort:'Waga',pick:'Komplet.',pack:'Pakowanie',conveyor:'Przenośnik',idle:'Bezczynny',running:'Ruch',waiting:'Oczekiwanie',blocked:'Zablokow.',low:'Małe użycie',high:'Duże obciąż.',normal:'Normalny',unknown:'Za mało danych',queue:'Kolejka',recommend:'Zalecenia',quiet:'Nie potwierdzono wąskiego gardła. Poczekaj na przepływ kartonów.',fix:'Sprawdź pole {xy}: {reason}. Zweryfikuj awarie, trasę i przepustowość stacji.',crowd:'Wiele kartonów na polu {xy}. Rozważ alternatywną trasę.',scale:'Stacja {xy} jest mocno obciążona. Sprawdź kolejkę i pracowników.',idleInfo:'Pole {xy} jest mało używane mimo aktywności innych segmentów. Sprawdź połączenie.',stopped:'Postęp kartonu zatrzymany',incident:'Zgłoszona awaria przenośnika',queueReason:'Wiele kartonów oczekuje',measuring:'Pomiar uruchomiony; dane po 15 sekundach gry',pause:'Symulacja zatrzymana · odświeżanie po uruchomieniu',noQueue:'Brak pomiarów pracy stacji',sample:'Zbadano {secs}s z 60s okna'},
 az:{title:'📊 KONVEYER AXINI DİAQNOSTİKASI',summary:'Həqiqi hərəkət, növbələr və iş yükü, proqnoz deyil.',show:'Diaqnostikanı göstər',hide:'Diaqnostikanı gizlət',heatOn:'İstilik xəritəsi: açıq',heatOff:'İstilik xəritəsi: bağlı',window:'Son 1 oyun dəqiqəsi · yalnız ölçülən məlumatlar',noBelt:'Hələ konveyer qurulmayıb. Axını ölçmək üçün bağlantı qurun.',notYet:'Ölçülər toplanır',total:'Keçid/dəq',active:'Konveyer hissələri',stations:'Stansiya işi',note:'Keçidlər göndərilən unikal qutuları deyil, hər xana üzrə gedişləri göstərir.',tile:'Xana',type:'Növ',rate:'Qutu/dəq',util:'İş %',state:'Status',action:'Göstər',sort:'Çəki',pick:'Toplama',pack:'Qablama',conveyor:'Konveyer',idle:'Boş',running:'Hərəkətdə',waiting:'Gözləyir',blocked:'Bloklanıb',low:'Az istifadə',high:'Yüksək yük',normal:'Normal',unknown:'Məlumat azdır',queue:'Növbə',recommend:'Tövsiyələr',quiet:'Hələ sübut olunmuş darboğaz yoxdur. Qutuların hərəkətini izləyin.',fix:'{xy} xanasında konveyeri yoxlayın: {reason}. Xəta, yol və sonrakı stansiyanı yoxlayın.',crowd:'{xy} xanasında bir neçə qutu var. Alternativ yol düşünün.',scale:'{xy} stansiyası çox yüklənib. Növbə və işçiləri yoxlayın.',idleInfo:'{xy} xanası başqa aktiv hissələrə nisbətən az işləyir. Bağlantını yoxlayın.',stopped:'Qutunun hərəkəti dayanıb',incident:'Konveyer xətası qeydə alınıb',queueReason:'Bir neçə qutu növbədədir',measuring:'Ölçmə başladı; göstəricilər 15 oyun saniyəsindən sonra',pause:'Oyun dayandırılıb · başladıqda davam edəcək',noQueue:'Stansiya fəaliyyəti ölçülməyib',sample:'60s pəncərənin {secs}s hissəsi ölçülüb'},
 ru:{title:'📊 ДИАГНОСТИКА КОНВЕЙЕРОВ',summary:'Фактическое движение, очереди и загрузка — не прогнозы.',show:'Показать диагностику',hide:'Скрыть диагностику',heatOn:'Тепловая карта: вкл',heatOff:'Тепловая карта: выкл',window:'Последняя игровая минута · только измеренные данные',noBelt:'Конвейеров нет. Постройте соединение для измерения потока.',notYet:'Сбор данных',total:'Проходов/мин',active:'Сегменты конвейера',stations:'Загрузка станций',note:'Проходы считаются по каждой плитке, а не по уникальным отгруженным коробкам.',tile:'Плитка',type:'Тип',rate:'Коробок/мин',util:'Работа %',state:'Статус',action:'Показать',sort:'Весы',pick:'Отбор',pack:'Упаковка',conveyor:'Конвейер',idle:'Простой',running:'Движение',waiting:'Ожидание',blocked:'Блокировка',low:'Мало работы',high:'Высокая нагрузка',normal:'Норма',unknown:'Мало данных',queue:'Очередь',recommend:'Рекомендации',quiet:'Подтверждённых узких мест нет. Дождитесь перемещения коробок.',fix:'Проверьте плитку {xy}: {reason}. Проверьте неисправности, маршрут и следующую станцию.',crowd:'На плитке {xy} несколько коробок. Рассмотрите другой маршрут.',scale:'Станция {xy} перегружена. Проверьте очередь и персонал.',idleInfo:'Плитка {xy} используется мало при загрузке других сегментов. Проверьте соединение.',stopped:'Коробка остановилась',incident:'Зарегистрирована неисправность конвейера',queueReason:'Несколько коробок в очереди',measuring:'Измерение начато, показатели после 15 игровых секунд',pause:'Симуляция приостановлена · значения обновятся после запуска',noQueue:'Работа станций пока не измерена',sample:'Измерено {secs}с из 60с'}
};
const t=()=>TRANS[window.DocklineI18n?.getLanguage?.()]||TRANS.en;
const fmt=(s,vars={})=>String(s).replace(/\{(\w+)\}/g,(_,k)=>vars[k]??'');
let expanded=false, heat=false, refreshAt=0;
const perSite=new Map();
const currentId=()=>Q()?.currentSiteId?.()??1;
function dataset(id){if(!perSite.has(id)){if(perSite.size>=MAX_SITES)perSite.delete(perSite.keys().next().value);perSite.set(id,{time:null,start:null,moves:new Map(),samples:new Map(),stalls:new Map()});}return perSite.get(id);}
function checkCompany(d,state){if(!state)return;if(d.company&&d.company!==state){d.time=null;d.start=null;d.moves.clear();d.samples.clear();d.stalls.clear();}d.company=state;}
function updateClock(d,at){if(!Number.isFinite(at))return false;if(d.time!=null&&at<d.time-1){d.start=at;d.moves.clear();d.samples.clear();d.stalls.clear();}if(d.start==null)d.start=at;d.time=Math.max(at,d.time==null?at:d.time);return true;}
function retainMoves(d){const limit=d.time-WINDOW;for(const [k,events] of d.moves){while(events.length&&events[0]<limit)events.shift();if(!events.length)d.moves.delete(k);}}
function segmentMoved(job,route,before,after,site,at){
 const d=dataset(site);checkCompany(d,Q()?.state?.());if(!updateClock(d,at)||!Array.isArray(route)||route.length<2)return;
 const start=Math.max(0,Math.floor(before)+1),end=Math.min(route.length-1,Math.floor(after));
 const grid=Q()?.state?.()?.grid;
 for(let i=start;i<=end;i++){const cell=route[i-1];if(!cell||grid?.[cell[1]]?.[cell[0]]!=='conveyor')continue;
  const k=`${cell[0]},${cell[1]}`,arr=d.moves.get(k)||[];arr.push(at);d.moves.set(k,arr);
 }
 retainMoves(d);
}
function incidentAt(state,x,y){return (state.maintenance?.incidents||[]).some(i=>i.status!=='resolved'&&i.kind==='conveyor'&&String(i.key||'').endsWith(`${x},${y}`));}
function currentRoutes(state){
 return (state.jobs||[]).map(j=>({j,route:j.beltActive?j.beltRoute:j.conveyorActive?j.conveyorRoute:null,progress:j.beltActive?j.beltProgress:j.conveyorActive?j.conveyorProgress:null})).filter(e=>Array.isArray(e.route)&&e.route.length&&Number.isFinite(e.progress));
}
function stationActivity(state,x,y,type){const k=`${x},${y}`,linked=(state.jobs||[]).filter(j=>type==='sort'?j.activeStation===k||j.kind==='receive'&&j.conveyorActive&&j.conveyorRoute?.at(-1)?.join(',')===k:type==='pick'?j.pickStation===k:type==='pack'?j.packStation===k:false);
 const active=linked.some(j=>j.agentId!=null&&(state.agents||[]).some(a=>a.id===j.agentId&&a.phase==='service'));
 const waiting=linked.length>0;return {active,waiting,count:linked.length};}
function observe(dt,state,site,at){if(!(dt>0)||!state?.running)return;const d=dataset(site);checkCompany(d,state);if(!updateClock(d,at))return;
 const routes=currentRoutes(state),secs=Math.floor(at),recentJobs=new Set();
 for(const e of routes){const j=e.j,k=`${j.id}:${j.beltActive?'belt':'receive'}`,s=d.stalls.get(k)||{value:null,changed:at,seen:at};recentJobs.add(k);if(s.value==null||Math.abs(s.value-e.progress)>.001){s.value=e.progress;s.changed=at;}s.seen=at;d.stalls.set(k,s);}
 for(const [k,v] of [...d.stalls])if(!recentJobs.has(k)&&at-v.seen>1)d.stalls.delete(k);
 const grid=state.grid||[],cache=[];
 for(let y=0;y<grid.length;y++)for(let x=0;x<grid[y].length;x++)if(['conveyor','sort','pick','pack'].includes(grid[y][x]))cache.push([x,y,grid[y][x]]);
 for(const [x,y,type] of cache){const k=`${x},${y}`,samples=d.samples.get(k)||new Map();let work=false,demand=false;
  if(type==='conveyor'){const jobs=routes.filter(e=>e.route.some(p=>p[0]===x&&p[1]===y));demand=jobs.length>0;work=jobs.some(e=>{
    const s=d.stalls.get(`${e.j.id}:${e.j.beltActive?'belt':'receive'}`);return s&&at-s.changed<2;
   });}
  else{const st=stationActivity(state,x,y,type);demand=st.waiting;work=st.active;}
  const sample=samples.get(secs)||{dur:0,busy:0,demand:0};sample.dur+=dt;sample.busy+=work?dt:0;sample.demand+=demand?dt:0;samples.set(secs,sample);
  for(const key of samples.keys())if(key<secs-WINDOW)samples.delete(key);
  d.samples.set(k,samples);
 }
 for(const k of d.samples.keys())if(!cache.some(v=>`${v[0]},${v[1]}`===k))d.samples.delete(k);
 retainMoves(d);
}
function snapshot(site=currentId(),state=Q()?.state?.()){const d=dataset(site);checkCompany(d,state);const grid=state?.grid||[];const at=d.time??0,elapsed=d.start==null?0:Math.max(0,Math.min(WINDOW,at-d.start));let result=[];
 const routes=currentRoutes(state||{});
 for(let y=0;y<grid.length;y++)for(let x=0;x<grid[y].length;x++){
  const type=grid[y][x];if(!['conveyor','sort','pick','pack'].includes(type))continue;
  const k=`${x},${y}`,events=(d.moves.get(k)||[]).filter(n=>n>=at-WINDOW),sm=d.samples.get(k),totals={dur:0,busy:0,demand:0};
  for(const [sec,v] of sm||[]){if(sec<Math.floor(at-WINDOW))continue;totals.dur+=v.dur;totals.busy+=v.busy;totals.demand+=v.demand;}
  const rate=elapsed>=MIN_OBSERVE&&type==='conveyor'?events.length*60/Math.max(MIN_OBSERVE,elapsed):null;
  const utilization=totals.dur>=MIN_OBSERVE?Math.min(100,100*totals.busy/totals.dur):null;
  const occupancy=routes.filter(e=>{const p=e.route[Math.min(e.route.length-1,Math.floor(e.progress))];return p?.[0]===x&&p?.[1]===y;}).length;
  let stalled=0;for(const e of routes){const p=e.route[Math.min(e.route.length-1,Math.floor(e.progress))];if(p?.[0]!==x||p?.[1]!==y)continue;const s=d.stalls.get(`${e.j.id}:${e.j.beltActive?'belt':'receive'}`);if(s)stalled=Math.max(stalled,at-s.changed);}
  const st=type==='conveyor'?{count:occupancy,active:occupancy>0}:stationActivity(state,x,y,type);
  const fault=incidentAt(state,x,y),blocked=fault||(type==='conveyor'&&stalled>=STALL_SEC&&occupancy>0),queued=st.count>1;
  const demand=totals.demand;
  const load=blocked?'blocked':queued?'high':type==='conveyor'&&rate!=null&&rate===0&&demand>MIN_OBSERVE?'waiting':demand>0&&utilization!=null&&utilization>=85?'high':utilization!=null&&utilization<25&&demand>10?'low':demand>0?'running':'idle';
  result.push({key:k,x,y,type,rate,events:events.length,utilization,occupancy,queue:st.count,demand,stalled,blocked,fault,load,sampled:totals.dur,elapsed});
 }
 result.sort((a,b)=>(b.blocked-a.blocked)||((b.load==='high')-(a.load==='high'))||b.queue-a.queue||b.events-a.events);
 return {site,elapsed,ready:elapsed>=MIN_OBSERVE,running:!!state?.running,tiles:result,conveyors:result.filter(r=>r.type==='conveyor'),stations:result.filter(r=>r.type!=='conveyor')};
}
function recommendations(snap){const w=t(),recs=[],worst=snap.tiles.find(r=>r.blocked);
 if(worst)recs.push({key:worst.key,text:fmt(w.fix,{xy:worst.key,reason:worst.fault?w.incident:w.stopped})});
 const crowd=snap.conveyors.find(r=>r.occupancy>=2&&!r.blocked);if(crowd)recs.push({key:crowd.key,text:fmt(w.crowd,{xy:crowd.key})});
 const busy=snap.stations.find(r=>r.load==='high'&&r.sampled>=MIN_OBSERVE&&!r.blocked);if(busy)recs.push({key:busy.key,text:fmt(w.scale,{xy:busy.key})});
 const low=snap.conveyors.find(r=>r.load==='low');if(low&&snap.conveyors.some(r=>(r.rate||0)>1))recs.push({key:low.key,text:fmt(w.idleInfo,{xy:low.key})});
 if(!recs.length)recs.push({key:null,text:!snap.ready?w.measuring:snap.running?w.quiet:w.pause});return recs.slice(0,3);
}
function paintTile(ctx,proj,camera,r){const s=camera.scale||1,colors={blocked:['#f36f5d77','#ff8776'],high:['#efa75c6b','#ffc06a'],waiting:['#edbf6b5a','#f3ce84'],running:['#7ac7af55','#9cf4ba'],low:['#7aa4d052','#afd8fd'],idle:['#7b99a020','#a2b8c055']};const [fill,edge]=colors[r.load]||colors.idle;
 const p=[[r.x+.03,r.y+.03],[r.x+.97,r.y+.03],[r.x+.97,r.y+.97],[r.x+.03,r.y+.97]].map(q=>proj(...q,.4));ctx.save();ctx.fillStyle=fill;ctx.strokeStyle=edge;ctx.lineWidth=Math.max(1,1.4*s);ctx.beginPath();p.forEach((q,i)=>i?ctx.lineTo(...q):ctx.moveTo(...q));ctx.closePath();ctx.fill();ctx.stroke();
 if(r.blocked||r.queue>1){const m=proj(r.x+.5,r.y+.5,17);ctx.font=`bold ${Math.max(8,9*s)}px system-ui`;ctx.textAlign='center';ctx.fillStyle='#152530';ctx.fillRect(m[0]-19*s,m[1]-24*s,38*s,13*s);ctx.fillStyle='#ffebe0';ctx.fillText(r.blocked?'! '+r.key:'Q'+r.queue,m[0],m[1]-14*s);}
 ctx.restore();}
function drawMap({ctx,camera,proj,state,siteId}){if(!heat||!state||siteId!==currentId()||!ctx)return;const snap=snapshot(siteId,state);for(const r of snap.tiles)paintTile(ctx,proj,camera,r);}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&quot;'}[c]));}
function rateText(rate){return rate==null?'—':rate.toFixed(1);}
function name(type){return t()[type]||type;}
function render(force=false){const root=$('dl220Throughput');if(!root)return;const w=t(),snap=snapshot(),d=dataset(snap.site);$('dl220Title').textContent=w.title;$('dl220Summary').textContent=w.summary;$('dl220Toggle').textContent=expanded?w.hide:w.show;$('dl220Toggle').setAttribute('aria-expanded',String(expanded));$('dl220Body').hidden=!expanded;$('dl220Heat').textContent=heat?w.heatOn:w.heatOff;$('dl220Heat').setAttribute('aria-pressed',String(heat));$('dl220Window').textContent=w.window;if(!expanded)return;
 const hasCon=snap.conveyors.length>0,count=snap.conveyors.reduce((n,r)=>n+r.events,0),mean=snap.stations.filter(r=>r.utilization!=null),meanUtil=mean.length?mean.reduce((n,r)=>n+r.utilization,0)/mean.length:null;
 $('dl220Metrics').innerHTML=`<div><small>${esc(w.total)}</small><strong>${snap.ready?rateText(count*60/Math.max(MIN_OBSERVE,snap.elapsed)):'—'}</strong></div><div><small>${esc(w.active)}</small><strong>${snap.conveyors.length}</strong></div><div><small>${esc(w.stations)}</small><strong>${meanUtil==null?'—':meanUtil.toFixed(0)+'%'}</strong></div>`;
 const cards=snap.tiles;
 $('dl220Rows').innerHTML=(!hasCon?`<p class="dl220-empty">${esc(w.noBelt)}</p>`:'')+(!snap.ready?`<p class="dl220-empty">${esc(w.notYet)} · ${esc(fmt(w.sample,{secs:Math.floor(snap.elapsed)}))}</p>`:'')+`<p class="dl220-note">${esc(w.note)}</p>`+`<div class="dl220-table" role="table"><div class="dl220-row dl220-labels" role="row"><span>${esc(w.tile)}</span><span>${esc(w.type)}</span><span>${esc(w.rate)}</span><span>${esc(w.util)}</span><span>${esc(w.state)}</span><span></span></div>${cards.map(r=>`<div class="dl220-row" role="row"><span>${esc(r.key)}</span><span>${esc(name(r.type))}</span><span>${r.type==='conveyor'?rateText(r.rate):'—'}</span><span>${r.utilization==null?'—':r.utilization.toFixed(0)+'%'}</span><span class="dl220-state ${r.load}">${esc(w[r.load]||w.unknown)}${r.queue>0?' · '+esc(w.queue)+' '+r.queue:''}</span><button type="button" data-dl220-focus="${r.key}" title="${esc(w.action)}">⌖</button></div>`).join('')}</div>`;
 $('dl220Advice').innerHTML=`<strong>${esc(w.recommend)}</strong>${recommendations(snap).map(item=>`<div class="dl220-tip">${esc(item.text)}${item.key?` <button type="button" data-dl220-focus="${item.key}">${esc(w.action)}</button>`:''}</div>`).join('')}`;
}
function bind(){const root=$('dl220Throughput');if(!root)return;
 $('dl220Toggle').addEventListener('click',()=>{expanded=!expanded;render(true);});$('dl220Heat').addEventListener('click',()=>{heat=!heat;render(true);});
 root.addEventListener('click',e=>{const btn=e.target.closest('[data-dl220-focus]');if(!btn)return;const xy=btn.dataset.dl220Focus.split(',').map(Number);if(xy.length!==2||xy.some(n=>!Number.isInteger(n)))return;window.DocklineFloors205?.selectFloor?.(1);Q()?.focusAt?.(xy[0]+.5,xy[1]+.5,2.2);});
 setInterval(()=>render(),1300);render(true);
}
window.DocklineThroughput220={segmentMoved,observe,snapshot,recommendations,drawMap,show:()=>{expanded=true;render(true);},setHeatmap:value=>{heat=!!value;render(true);},debug:()=>({sites:perSite.size,heat,expanded})};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
})();

