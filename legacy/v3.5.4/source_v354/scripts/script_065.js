
/* Dockline v2.2.2 — Conveyor Traffic Balancing & Multi-Lane Management
 * Existing belt paths only. A choice is made before a job is dispatched;
 * active jobs retain their own immutable beltRoute/conveyorRoute arrays.
 */
(()=>{'use strict';
const $=id=>document.getElementById(id), QA=()=>window.DocklineQA, W=()=>window.DocklineThroughput220;
const TEXT={
 en:{title:'⚖️ Conveyor Traffic Balancing',intro:'Distribute new cartons across existing connected lanes without changing moving cartons.',open:'Show lane manager',close:'Hide lane manager',pair:'Conveyor connection',mode:'Routing mode',auto:'Automatic · balance lanes',manual:'Manual · chosen lane',shortest:'Shortest · no balancing',lane:'Preferred lane',none:'No connected multi-lane conveyor links yet. Build a second connected route first.',single:'Only one connected lane is available. Auto balancing needs two separate paths.',route:'Path',load:'Active cartons',rate:'Measured passages/min',last:'Last choice',status:'Status',reason:'Reason',autoNote:'Auto considers active cartons and measured congestion. Switches only for a meaningful improvement, with a game-time cooldown.',manualNote:'Manual forces the chosen valid lane for future cartons. If unavailable, the safe shortest path is used.',shortestNote:'Always use the existing shortest path for new cartons.',saved:'Settings saved with your company. Moving cartons keep their original routes.',invalid:'Selected lane is unavailable. The original connected route will be used.',blocked:'Blocked by machine incident',idle:'Available',selected:'Selected',view:'Show lane on map',focus:'Focus',clear:'Hide map preview',empty:'No measured traffic yet',count:'active',noData:'Collecting data',all:'All links',protect:'Existing in-flight cartons are never rerouted.',cells:'tiles',share:'lane share'},
 de:{title:'⚖️ FÖRDERBAND-LASTAUSGLEICH',intro:'Neue Kartons auf verbundene Bahnen verteilen, fahrende Kartons bleiben auf ihrer Route.',open:'Bahnen anzeigen',close:'Bahnen verbergen',pair:'Förderbandverbindung',mode:'Routenmodus',auto:'Automatisch · ausgleichen',manual:'Manuell · feste Bahn',shortest:'Kürzeste · ohne Ausgleich',lane:'Bevorzugte Bahn',none:'Noch keine Verbindung mit mehreren Bahnen. Baue eine zweite verbundene Route.',single:'Nur eine Bahn vorhanden. Automatik benötigt zwei Routen.',route:'Route',load:'Aktive Kartons',rate:'Gemessene Passagen/Min.',last:'Letzte Auswahl',status:'Status',reason:'Grund',autoNote:'Automatik berücksichtigt Kartons und Staus. Wechsel nur bei deutlichem Vorteil und mit Spielzeit-Sperrfrist.',manualNote:'Manuell wählt eine gültige Bahn für neue Kartons. Sonst gilt die kürzeste sichere Route.',shortestNote:'Neue Kartons benutzen immer die kürzeste Route.',saved:'Einstellungen mit dem Unternehmen gespeichert. Fahrende Kartons bleiben unverändert.',invalid:'Bahn nicht verfügbar. Verbundene Originalroute wird genutzt.',blocked:'Maschinenstörung',idle:'Verfügbar',selected:'Gewählt',view:'Bahn auf Karte',focus:'Fokus',clear:'Kartenvorschau aus',empty:'Noch keine gemessenen Transporte',count:'aktiv',noData:'Messung läuft',all:'Alle Verbindungen',protect:'Fahrende Kartons werden nicht umgeleitet.',cells:'Felder',share:'Bahnanteil'},
 pl:{title:'⚖️ RÓWNOWAŻENIE PRZENOŚNIKÓW',intro:'Rozdzielaj nowe kartony między połączone pasy bez zmiany trasy kartonów w ruchu.',open:'Pokaż pasy',close:'Ukryj pasy',pair:'Połączenie przenośników',mode:'Tryb tras',auto:'Automatyczny · równoważ',manual:'Ręczny · wybrany pas',shortest:'Najkrótszy · bez równowagi',lane:'Preferowany pas',none:'Brak połączeń wielopasowych. Zbuduj drugą trasę.',single:'Dostępna tylko jedna trasa. Automatyczne równoważenie wymaga dwóch.',route:'Trasa',load:'Aktywne kartony',rate:'Zmierz. przejścia/min',last:'Ostatni wybór',status:'Status',reason:'Powód',autoNote:'Automat sprawdza kartony i przeciążenie. Przełącza tylko gdy korzyść jest znacząca.',manualNote:'Ręcznie przypisuje ważną trasę dla nowych kartonów. W przeciwnym razie używa najkrótszej.',shortestNote:'Nowe kartony zawsze wybierają najkrótszą trasę.',saved:'Ustawienia zapisane. Kartony w ruchu nie zmieniają trasy.',invalid:'Trasa niedostępna. Zastosowano bezpieczną trasę.',blocked:'Awaria',idle:'Dostępne',selected:'Wybrano',view:'Pokaż na mapie',focus:'Pokaż',clear:'Ukryj podgląd',empty:'Brak danych',count:'aktywne',noData:'Zbieranie danych',all:'Wszystkie połączenia',protect:'Kartony w ruchu zachowują trasę.',cells:'pól',share:'udział trasy'},
 az:{title:'⚖️ KONVEYER YÜK BALANSI',intro:'Yeni qutuları bağlı xətlərə paylaşdır; hərəkətdə olan qutuları dəyişmə.',open:'Xətləri göstər',close:'Xətləri gizlət',pair:'Konveyer bağlantısı',mode:'Marşrut rejimi',auto:'Avtomatik · balans',manual:'Əllə · seçilmiş xətt',shortest:'Ən qısa · balanssız',lane:'Seçilmiş xətt',none:'İkinci bağlı xətt yoxdur. Əlavə marşrut tikin.',single:'Yalnız bir yol var. Balans üçün iki yol lazımdır.',route:'Yol',load:'Aktiv qutular',rate:'Ölçülmüş keçid/dəq',last:'Son seçim',status:'Vəziyyət',reason:'Səbəb',autoNote:'Avtomatik rejim yükü ölçür və yalnız fayda böyük olduqda yolu dəyişir.',manualNote:'Əl rejimi yeni qutular üçün seçilmiş yolu istifadə edir.',shortestNote:'Yeni qutular ən qısa yolla gedir.',saved:'Ayarlar şirkətlə saxlanılıb. Yoldakı qutular dəyişmir.',invalid:'Yol yararsızdır. Əvvəlki təhlükəsiz yol seçildi.',blocked:'Avadanlıq xətası',idle:'Mövcuddur',selected:'Seçilib',view:'Xəritədə göstər',focus:'Fokus',clear:'Önbaxışı gizlət',empty:'Ölçmə yoxdur',count:'aktiv',noData:'Məlumat toplanır',all:'Bütün bağlantılar',protect:'Hərəkətdəki qutuların yolu dəyişmir.',cells:'xana',share:'xətt payı'},
 ru:{title:'⚖️ БАЛАНСИРОВКА КОНВЕЙЕРОВ',intro:'Направляйте новые коробки по разным маршрутам, не меняя путь движущихся.',open:'Показать полосы',close:'Скрыть полосы',pair:'Соединение конвейеров',mode:'Режим маршрута',auto:'Автомат · баланс',manual:'Вручную · выбранная линия',shortest:'Кратчайший · без баланса',lane:'Выбранная линия',none:'Нет многолинейных связей. Постройте вторую линию.',single:'Доступен один маршрут. Для баланса нужны два.',route:'Путь',load:'Коробки в пути',rate:'Проходов/мин',last:'Последний выбор',status:'Статус',reason:'Причина',autoNote:'Автомат учитывает движение и заторы. Меняет маршрут только при существенном преимуществе.',manualNote:'Ручной режим выбирает рабочую линию для будущих коробок.',shortestNote:'Новые коробки используют кратчайший путь.',saved:'Настройки сохранены. Коробки в движении сохраняют путь.',invalid:'Линия недоступна. Используется исходный маршрут.',blocked:'Неисправность',idle:'Доступно',selected:'Выбрано',view:'Показать на карте',focus:'Фокус',clear:'Скрыть путь',empty:'Нет измерений',count:'активно',noData:'Сбор данных',all:'Все связи',protect:'Коробки в движении не перенаправляются.',cells:'плиток',share:'доля линии'}
};
const lang=()=>window.DocklineI18n?.getLanguage?.()||'en',text=()=>TEXT[lang()]||TEXT.en;
const code=p=>p.join(','),pair=(a,b)=>code(a)+'>'+code(b),clone=r=>r?.map(p=>[p[0],p[1]]),signature=r=>r?.map(code).join('|'),equal=(a,b)=>signature(a)===signature(b);
const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
let open=false,selectedPair='',selectedLane='',preview=null,previewSite=null,prevRender='';
const decisions=new Map();
const routeCache=new WeakMap(),linkCache=new WeakMap();
let sampledAt=0,lastSample=new Map();
function gridSig(s){return s.grid.map(row=>row.join('.')).join('/');}
function routeEntry(s){const layout=gridSig(s),stored=routeCache.get(s);if(stored?.layout===layout)return stored;const v={layout,paths:new Map()};routeCache.set(s,v);return v;}

function settings(s){if(!s)return {mode:'auto',manual:{}};if(!s.conveyorBalancing||!['auto','manual','shortest'].includes(s.conveyorBalancing.mode))return {mode:'auto',manual:{}};return s.conveyorBalancing;}
function change(fn){const s=QA()?.state?.();if(!s)return;const current=settings(s);s.conveyorBalancing={mode:current.mode,manual:{...(current.manual||{})}};fn(s.conveyorBalancing);QA()?.persist?.();render(true);}
function valid(s,from,to,route){if(!route||route.length<3||route.length>s.w*s.h)return false;
 if(code(route[0])!==code(from)||code(route.at(-1))!==code(to))return false;
 const visited=new Set();for(let i=0;i<route.length;i++){const p=route[i],k=code(p);if(!Number.isInteger(p[0])||!Number.isInteger(p[1])||p[0]<0||p[1]<0||p[0]>=s.w||p[1]>=s.h||visited.has(k))return false;visited.add(k);
 if(i&&Math.abs(route[i-1][0]-p[0])+Math.abs(route[i-1][1]-p[1])!==1)return false;
 if(i>0&&i<route.length-1&&s.grid[p[1]][p[0]]!=='conveyor')return false;
 }return true;}
function blocked(site,route){return !!window.DocklineIncidents?.blockedConveyor?.(site,route);}
function bfs(s,from,to,banned=null){const q=[from],prev=new Map([[code(from),null]]),target=code(to);
 for(let i=0;i<q.length;i++){const p=q[i],k=code(p);if(k===target){const r=[];for(let t=k;t!==null;t=prev.get(t))r.push(t.split(',').map(Number));return r.length>=3?r.reverse():null;}
 for(const d of dirs){const v=[p[0]+d[0],p[1]+d[1]],id=code(v);if(v[0]<0||v[1]<0||v[0]>=s.w||v[1]>=s.h||prev.has(id)||id===banned)continue;
 if(id!==target&&s.grid[v[1]][v[0]]!=='conveyor')continue;
 prev.set(id,k);q.push(v);
 }}return null;}
function routes(from,to,s,site,base){if(!s||!from||!to)return [];
 const entry=routeEntry(s),k=pair(from,to),known=s.conveyorRouting?.paths?.[k],storedSig=signature(known),cached=entry.paths.get(k);
 if(cached && cached.storedSig===storedSig)return cached.routes;
 const primary=valid(s,from,to,base)?base:bfs(s,from,to),all=[];
 const add=r=>{if(valid(s,from,to,r)&&!all.some(q=>equal(r,q)))all.push(clone(r));};
 add(primary);add(known);if(primary){
  const attempt=[...primary.slice(1,-1),...(known?.slice(1,-1)||[])];
  const tried=new Set();for(const p of attempt){const pos=code(p);if(tried.has(pos))continue;tried.add(pos);add(bfs(s,from,to,pos));if(all.length>=4)break;}
 }
 const result=all.sort((a,b)=>a.length-b.length||signature(a).localeCompare(signature(b))).slice(0,4);
 entry.paths.set(k,{storedSig,routes:result});return result;
}
function activeRoutes(s){return (s.jobs||[]).filter(j=>(j.beltActive&&j.beltRoute)||(j.conveyorActive&&j.conveyorRoute)).map(j=>j.beltActive?j.beltRoute:j.conveyorRoute);}
function occupancy(s){const counts=new Map();
 for(const j of s.jobs||[]){const r=j.beltActive?j.beltRoute:j.conveyorActive?j.conveyorRoute:null;if(!r?.length)continue;
  const prog=j.beltActive?j.beltProgress:j.conveyorProgress,index=Math.max(0,Math.min(r.length-1,Math.floor(prog||0)));
  for(const [i,weight] of [[index,4],[index+1,0.5]]){const p=r[i];if(!p)continue;const k=code(p),entry=counts.get(k)||{count:0,pressure:0};entry.pressure+=weight;if(i===index)entry.count++;counts.set(k,entry);}
 }return counts;}
function measured(){const at=performance.now();if(at-sampledAt<850)return lastSample;const stats=W()?.snapshot?.();lastSample=new Map((stats?.conveyors||[]).map(r=>[r.key,r]));sampledAt=at;return lastSample;}
function scoreLane(route,occupy,measure){let total=(route.length-1)*1.65,congestion=0,passed=0,peak=0;
 for(const p of route.slice(1,-1)){const k=code(p),n=occupy.get(k)||{count:0,pressure:0},r=measure.get(k),queue=r?.occupancy||0;peak+=n.count;congestion+=n.pressure*2+Math.max(0,queue-1)*3;
 if(r?.load==='high')congestion+=3;if(r?.load==='waiting')congestion+=4;
 if(Number.isFinite(r?.rate))passed+=r.rate;
 }
 total+=congestion;return {total,congestion,active:peak,rate:passed/Math.max(1,route.length-2)};}
function evaluate(from,to,base,s,site){const r=routes(from,to,s,site,base),occ=occupancy(s),stats=measured();return r.map((route,i)=>({route,id:signature(route),number:i+1,blocked:blocked(site,route),...scoreLane(route,occ,stats)}));}
function pick(from,to,original,s,site){if(!original||!s)return original;
 const set=settings(s),lanes=evaluate(from,to,original,s,site),usable=lanes.filter(l=>!l.blocked),id=pair(from,to),runtimeKey=site+':'+id;
 const fallback=usable.find(l=>equal(l.route,original))||usable[0];
 if(!fallback)return original;
 if(set.mode==='shortest')return original;
 if(set.mode==='manual'){const wanted=usable.find(l=>l.id===set.manual?.[id]);return clone((wanted||fallback).route);}
 // Avoid switching due to tiny momentary changes. Decisions use *game time*, not wall time.
 if(usable.length<2)return clone(fallback.route);
 usable.sort((a,b)=>a.total-b.total||a.route.length-b.route.length);
 const best=usable[0],last=decisions.get(runtimeKey),previous=usable.find(l=>l.id===last?.id);
 const gameTime=Number(QA()?.gameTimeAbsolute?.()??0),cooldown=20,improvement=3.5;
 if(!last){const preferred=s.conveyorRouting?.paths?.[id];const existing=usable.find(l=>equal(l.route,preferred));const first=existing||best;decisions.set(runtimeKey,{id:first.id,when:gameTime});return clone(first.route);}
 if(previous && best.id!==previous.id && gameTime-last.when<cooldown)return clone(previous.route);
 if(previous && best.id!==previous.id && previous.total-best.total<improvement)return clone(previous.route);
 if(!previous || best.id!==last.id){decisions.set(runtimeKey,{id:best.id,when:gameTime});return clone(best.route);}
 return clone(previous.route);
}
function connections(s,site){if(!s)return [];
 const entry=routeEntry(s),cached=linkCache.get(s);let pairs;
 if(cached?.layout===entry.layout)pairs=cached.pairs;
 else{const byType={inbound:[],forkdrop:[],pick:[],pack:[],sort:[],outbound:[]};
  for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++){const k=s.grid[y][x];if(byType[k])byType[k].push([x,y]);}
  pairs=[];for(const [a,b] of [['inbound','sort'],['forkdrop','sort'],['pick','pack'],['pack','outbound']])for(const from of byType[a])for(const to of byType[b]){
   const base=bfs(s,from,to);if(base)pairs.push({from,to,id:pair(from,to),base});}
  linkCache.set(s,{layout:entry.layout,pairs});
 }
 return pairs.slice(0,60).map(l=>({from:l.from,to:l.to,id:l.id,lanes:evaluate(l.from,l.to,l.base,s,site)}));
}
function parsePair(s){const link=connections(s,QA()?.currentSiteId?.()).find(x=>x.id===selectedPair);return link||null;}
function render(force=false){const root=$('dl222Balancer'),s=QA()?.state?.();if(!root||!s)return;const t=text(),site=QA()?.currentSiteId?.();
 if(previewSite!==site){preview=null;previewSite=site;selectedPair='';selectedLane='';}
 const links=connections(s,site),mode=settings(s).mode;
 if(!links.some(l=>l.id===selectedPair))selectedPair=links.find(l=>l.lanes.length>1)?.id||links[0]?.id||'';
 const link=links.find(l=>l.id===selectedPair),lanes=link?.lanes||[];
 const id=settings(s).manual?.[selectedPair];if(!lanes.some(l=>l.id===selectedLane))selectedLane=lanes.find(l=>l.id===id)?.id||lanes[0]?.id||'';
 const runtimeChoice=decisions.get(site+':'+selectedPair)?.id,activeTotal=lanes.reduce((n,l)=>n+l.active,0);
 const sig=JSON.stringify({site,open,mode,link:selectedPair,selectedLane,runtimeChoice,links:links.map(l=>[l.id,l.lanes.length]),lanes:lanes.map(l=>[l.id,l.active,l.blocked,l.total.toFixed(2)]),lang:lang()});
 if(!force&&sig===prevRender)return;prevRender=sig;
 $('dl222Title').textContent=t.title;$('dl222Intro').textContent=t.intro;$('dl222Toggle').textContent=open?t.close:t.open;$('dl222Toggle').setAttribute('aria-expanded',String(open));$('dl222Body').hidden=!open;
 if(!open)return;
 $('dl222PairLabel').textContent=t.pair;$('dl222ModeLabel').textContent=t.mode;$('dl222LaneLabel').textContent=t.lane;
 $('dl222Pair').replaceChildren(new Option(t.all,''),...links.map(l=>new Option(`${code(l.from)} → ${code(l.to)} · ${l.lanes.length} ${t.route.toLowerCase()}`,l.id)));
 $('dl222Pair').value=selectedPair;
 $('dl222Mode').replaceChildren(...['auto','manual','shortest'].map(k=>new Option(t[k],k)));$('dl222Mode').value=mode;
 $('dl222Lane').replaceChildren(...lanes.map(l=>new Option(`${t.route} ${l.number} · ${l.route.length-1} ${t.cells} · ${l.active} ${t.count}`,l.id)));
 $('dl222Lane').value=selectedLane;$('dl222Lane').disabled=mode!=='manual'||!lanes.length;
 $('dl222Help').textContent=links.length?lanes.length<2?t.single:t[mode+'Note']:t.none;
 $('dl222Rows').replaceChildren(...lanes.map(l=>{
  const row=document.createElement('div');row.className='dl222-lane';
  const status=l.blocked?t.blocked:(mode==='auto'?runtimeChoice===l.id:mode==='manual'?settings(s).manual?.[selectedPair]===l.id:false)?t.selected:t.idle;
  const textNode=document.createElement('div');textNode.className='dl222-lane-summary';textNode.textContent=`${t.route} ${l.number} · ${l.route.length-1} ${t.cells} · ${l.active} ${t.count} · ${activeTotal?(l.active/activeTotal*100).toFixed(0)+'%':'—'} ${t.share} · ${t.rate}: ${l.rate.toFixed(1)} · ${status}`;
  const btn=document.createElement('button');btn.type='button';btn.dataset.lane=l.id;btn.textContent=t.view;btn.disabled=l.blocked;row.append(textNode,btn);return row;
 }));
 $('dl222Footer').textContent=t.saved+' '+t.protect;
 $('dl222Clear').textContent=t.clear;$('dl222Clear').hidden=!preview;
}
function focus(route){const p=route[Math.floor(route.length/2)];if(window.innerWidth<=830)document.getElementById('mobileCloseOps')?.click();window.DocklineFloors205?.selectFloor?.(1);window.DocklineGraphics?.manualCamera?.();QA()?.focusAt?.(p[0],p[1],1.8);}
function drawPreview({ctx,camera,proj,siteId}){if(!preview||siteId!==previewSite)return;ctx.save();for(const p of preview){const q=[[.05,.05],[.95,.05],[.95,.95],[.05,.95]].map(([x,y])=>proj(p[0]+x,p[1]+y,.65));ctx.fillStyle='#7fceff44';ctx.strokeStyle='#9beaff';ctx.lineWidth=Math.max(1,1.6*camera.scale);ctx.beginPath();q.forEach((v,i)=>i?ctx.lineTo(...v):ctx.moveTo(...v));ctx.closePath();ctx.fill();ctx.stroke();}ctx.restore();}
function bind(){if(!$('dl222Balancer'))return;
 $('dl222Toggle').addEventListener('click',()=>{open=!open;render(true);});
 $('dl222Pair').addEventListener('change',e=>{selectedPair=e.target.value;selectedLane='';preview=null;render(true);});
 $('dl222Mode').addEventListener('change',e=>change(cfg=>{cfg.mode=e.target.value;if(cfg.mode==='manual'&&selectedPair&&!cfg.manual[selectedPair])cfg.manual[selectedPair]=selectedLane;}));
 $('dl222Lane').addEventListener('change',e=>{selectedLane=e.target.value;change(cfg=>{cfg.manual[selectedPair]=selectedLane;});});
 $('dl222Rows').addEventListener('click',e=>{const btn=e.target.closest('[data-lane]');if(!btn)return;const s=QA()?.state?.(),link=parsePair(s),chosen=link?.lanes.find(l=>l.id===btn.dataset.lane);if(!chosen||chosen.blocked)return;selectedLane=chosen.id;preview=clone(chosen.route);focus(preview);render(true);});
 $('dl222Clear').addEventListener('click',()=>{preview=null;render(true);});
 setInterval(()=>{if(open)render();},1500);render(true);
}
window.DocklineBalancer222={selectRoute:pick,connections,evaluate,routes,valid,drawPreview,settings:(s=QA()?.state?.())=>settings(s),debug:()=>({decisions:[...decisions.entries()],preview:!!preview})};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
})();

