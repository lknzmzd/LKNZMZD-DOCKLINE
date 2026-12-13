
/* Dockline v2.2.1 — Conveyor route advisor: preview, validation and player-approved changes.
 * Job routes in progress remain untouched; only subsequent beltPath() selections use approved paths.
 */
(()=>{'use strict';
const $=id=>document.getElementById(id), Q=()=>window.DocklineQA, T=()=>window.DocklineThroughput220;
const TR={
 en:{title:'🔀 Smart Conveyor Rerouting',intro:'Find a connected bypass and approve the exact cost before any changes.',show:'Show routing',hide:'Hide routing',problem:'Bottleneck tile',scan:'Find safe bypass',clear:'Clear preview',preview:'Preview on map',build:'Approve construction',waiting:'Measure conveyor flow first, or choose any existing belt tile to inspect.',empty:'No conveyor belt built. Connect a dock, scale or workstation using conveyor tiles first.',none:'No safe bypass found. Clear interior obstacles, extend the site or repair the machine fault. Do not remove tiles used by active cartons.',previewInfo:'Preview only: green = alternate route; blue = new tiles; red = bottleneck. No spending.',ready:'Connected alternative from {from} to {to} · {count} new tiles · {cost} · cash after: {remaining}.',busy:'Existing cartons keep their current routes. New transfers use the bypass after approval.',confirm:'Approve the alternate route from {from} to {to} for {cost}? {count} conveyor tiles will be added. Cartons already in transit are not rerouted.',cancel:'Cancelled: no construction or route changes.',done:'Bypass approved. New transfers now prefer it. Existing moving cartons keep their current path.',stale:'Route or available tiles changed. Scan again before building.',funds:'Insufficient funds for the new conveyor tiles.',failed:'Construction could not be completed safely: {reason}',all:'Choose a belt segment',hot:'Congested',blocked:'Blocked',waitingState:'Waiting',low:'Low use',normal:'Conveyor',added:'new tiles',free:'No construction needed; use the existing connected alternate lane.',scanHelp:'A bypass can cost money, and does not automatically release cartons already blocked by a machine fault.',focus:'Focus on preview',recommend:'Choose the problem segment, scan and inspect the highlighted route before approving.'},
 de:{title:'🔀 INTELLIGENTE FÖRDERBAND-UMLEITUNG',intro:'Verbundenen Umweg prüfen und Kosten vor dem Bau bestätigen.',show:'Routen anzeigen',hide:'Routen verbergen',problem:'Engpass-Kachel',scan:'Sicheren Umweg finden',clear:'Vorschau löschen',preview:'Auf Karte zeigen',build:'Bau bestätigen',waiting:'Zuerst Förderbandfluss messen oder ein vorhandenes Band auswählen.',empty:'Kein Förderband gebaut. Zuerst eine Station verbinden.',none:'Keine sichere Umleitung gefunden. Hindernisse entfernen oder Störung beheben; keine aktiven Bandstücke entfernen.',previewInfo:'Nur Vorschau: Grün = Umweg, Blau = neue Teile, Rot = Engpass.',ready:'Alternative {from} nach {to} · {count} neue Felder · {cost} · Restgeld: {remaining}.',busy:'Bereits fahrende Kartons bleiben auf ihrer Route. Neue Transporte nutzen die Umleitung.',confirm:'Umleitung {from} nach {to} für {cost} bestätigen? {count} Förderbandfelder bauen. Aktive Kartons bleiben auf ihrer Route.',cancel:'Abgebrochen: Keine Änderungen.',done:'Umleitung genehmigt. Neue Transporte bevorzugen sie; aktive Kartons fahren weiter.',stale:'Lagerlayout geändert. Neu prüfen.',funds:'Nicht genug Geld.',failed:'Bau fehlgeschlagen: {reason}',all:'Bandabschnitt auswählen',hot:'Überlastet',blocked:'Blockiert',waitingState:'Wartet',low:'Wenig Nutzung',normal:'Förderband',added:'neue Felder',free:'Bestehende alternative Verbindung: kein Bau nötig.',scanHelp:'Eine Umleitung kann kosten. Bereits blockierte Kartons werden nicht freigegeben.',focus:'Vorschau fokussieren',recommend:'Engpass auswählen, prüfen und Vorschau ansehen.'},
 pl:{title:'🔀 INTELIGENTNE TRASY PRZENOŚNIKÓW',intro:'Sprawdź połączony objazd i koszty przed zatwierdzeniem.',show:'Pokaż trasy',hide:'Ukryj trasy',problem:'Pole zatoru',scan:'Znajdź bezpieczny objazd',clear:'Wyczyść podgląd',preview:'Pokaż na mapie',build:'Zatwierdź budowę',waiting:'Najpierw zbierz dane przepływu lub wybierz istniejący przenośnik.',empty:'Brak przenośników. Najpierw połącz stanowiska.',none:'Nie znaleziono bezpiecznego objazdu. Usuń przeszkody lub napraw awarię.',previewInfo:'Podgląd: zielony = objazd, niebieski = nowe pola, czerwony = zator.',ready:'Objazd {from} → {to} · {count} nowych pól · {cost} · pozostało: {remaining}.',busy:'Kartony już w ruchu pozostają na swoich trasach. Nowe używają objazdu.',confirm:'Zatwierdzić trasę {from} → {to} za {cost}? {count} pól przenośnika. Kartony w ruchu nie zmienią trasy.',cancel:'Anulowano bez zmian.',done:'Objazd zatwierdzony. Nowe transporty użyją nowej trasy.',stale:'Układ zmienił się. Sprawdź ponownie.',funds:'Brak środków.',failed:'Nie można bezpiecznie zbudować: {reason}',all:'Wybierz pole przenośnika',hot:'Przeciąż.',blocked:'Blokada',waitingState:'Oczekuje',low:'Mały ruch',normal:'Przenośnik',added:'nowych pól',free:'Istniejąca trasa alternatywna bez budowy.',scanHelp:'Objazd może kosztować. Zablokowane kartony nie są automatycznie uwalniane.',focus:'Pokaż podgląd',recommend:'Wybierz pole i obejrzyj plan przed zatwierdzeniem.'},
 az:{title:'🔀 AĞILLI KONVEYER MARŞRUTU',intro:'Tikintidən əvvəl alternativ yol və xərci yoxla.',show:'Marşrutları göstər',hide:'Marşrutları gizlət',problem:'Darboğaz xanası',scan:'Təhlükəsiz yolu tap',clear:'Önbaxışı sil',preview:'Xəritədə göstər',build:'Tikintini təsdiqlə',waiting:'Əvvəl axını ölç və ya konveyer xanası seç.',empty:'Konveyer tikilməyib. Əvvəl stansiyaları birləşdir.',none:'Təhlükəsiz yol tapılmadı. Maneələri aradan qaldır və ya xətanı düzəlt.',previewInfo:'Önbaxış: yaşıl = yeni yol, mavi = yeni xana, qırmızı = darboğaz.',ready:'{from} → {to} · {count} yeni xana · {cost} · qalan: {remaining}.',busy:'Yoldakı qutular əvvəlki marşrutda qalır. Yeniləri başqa yoldan gedir.',confirm:'{from} → {to} yolunu {cost} qiymətə təsdiqlə? {count} konveyer xanası tikiləcək.',cancel:'Ləğv edildi. Dəyişiklik yoxdur.',done:'Yol təsdiqləndi. Yeni qutular bu yolu seçəcək.',stale:'Plan dəyişdi. Yenidən yoxla.',funds:'Pul çatmır.',failed:'Tikinti mümkün olmadı: {reason}',all:'Konveyer xanasını seç',hot:'Yüklənib',blocked:'Bloklanıb',waitingState:'Gözləyir',low:'Az axın',normal:'Konveyer',added:'yeni xana',free:'Mövcud alternativ yol pulsuzdur.',scanHelp:'Yeni yol xərc tələb edə bilər. Köhnə yolda qalmış qutular avtomatik çıxmır.',focus:'Önbaxışı göstər',recommend:'Darboğazı seç və təsdiqdən əvvəl yolu yoxla.'},
 ru:{title:'🔀 УМНАЯ МАРШРУТИЗАЦИЯ КОНВЕЙЕРОВ',intro:'Проверьте объезд и стоимость до строительства.',show:'Показать маршруты',hide:'Скрыть маршруты',problem:'Плитка затора',scan:'Найти безопасный обход',clear:'Очистить просмотр',preview:'Показать на карте',build:'Подтвердить строительство',waiting:'Сначала измерьте поток или выберите существующий участок.',empty:'Конвейеров нет. Сначала соедините станции.',none:'Безопасный обход не найден. Уберите препятствия или устраните неисправность.',previewInfo:'Просмотр: зелёный — обход, синий — новые плитки, красный — затор.',ready:'Обход {from} → {to} · {count} новых плиток · {cost} · осталось: {remaining}.',busy:'Картон в движении остаётся на старом пути. Новые перевозки используют обход.',confirm:'Построить обход {from} → {to} за {cost}? Добавится {count} плиток. Активные маршруты не изменятся.',cancel:'Отменено без изменений.',done:'Обход подтверждён. Новые перевозки используют его.',stale:'Схема изменилась. Проверьте заново.',funds:'Недостаточно денег.',failed:'Невозможно безопасно построить: {reason}',all:'Выберите конвейер',hot:'Перегрузка',blocked:'Блокировка',waitingState:'Ожидает',low:'Мало потока',normal:'Конвейер',added:'новых плиток',free:'Уже существует бесплатный обход.',scanHelp:'Обход может стоить денег. Старые заблокированные коробки не освобождаются автоматически.',focus:'Показать участок',recommend:'Выберите проблему и посмотрите план.'}
};
const lang=()=>window.DocklineI18n?.getLanguage?.()||'en',w=()=>TR[lang()]||TR.en;
const f=(s,a={})=>String(s).replace(/\{(\w+)\}/g,(_,k)=>a[k]??'');
const euro=n=>new Intl.NumberFormat(lang()==='de'?'de-DE':'en-IE',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(n);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','"':'&quot;'}[c]));
const key=p=>p.join(','),eq=(a,b)=>key(a)===key(b),inside=(p,s)=>p[0]>=0&&p[1]>=0&&p[0]<s.w&&p[1]<s.h;
const neighbors=p=>[[p[0]-1,p[1]],[p[0]+1,p[1]],[p[0],p[1]-1],[p[0],p[1]+1]];
const at=(s,p)=>s.grid?.[p[1]]?.[p[0]];
const pair=(a,b)=>key(a)+'>'+key(b);
const links=(s)=>{let found=[];const get=(t)=>{const arr=[];for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++)if(s.grid[y]?.[x]===t)arr.push([x,y]);return arr;};
 const src=[...get('inbound'),...get('forkdrop'),...get('pick'),...get('pack')],dst=[...get('sort'),...get('pack'),...get('outbound')];
 for(const a of src)for(const b of dst){const t1=at(s,a),t2=at(s,b);if(!(['inbound','forkdrop'].includes(t1)&&t2==='sort'||t1==='pick'&&t2==='pack'||t1==='pack'&&t2==='outbound'))continue;
  const old=Q()?.beltPath?.(a,b);if(old?.length>=3)found.push({from:a,to:b,old});}
 return found;
};
function validRoute(s,route){return Array.isArray(route)&&route.length>=3&&route.every((p,i)=>inside(p,s)&&(!i||Math.abs(p[0]-route[i-1][0])+Math.abs(p[1]-route[i-1][1])===1)&&(i===0||i===route.length-1||at(s,p)==='conveyor'));}
function selectRoute(from,to,original,s,site){if(!original||!s?.conveyorRouting?.paths)return original;
 const stored=s.conveyorRouting.paths[pair(from,to)];
 if(!stored||!eq(stored[0],from)||!eq(stored.at(-1),to)||!validRoute(s,stored))return original;
 if(window.DocklineIncidents?.blockedConveyor?.(site,stored))return original;
 return stored;
}
function conflicts(s,p){const x=p[0],y=p[1];if(!inside(p,s)||x===0||y===0||x===s.w-1||y===s.h-1)return true;
 // Never build over employees, moving robots, their destinations or a carton path.
 if((s.agents||[]).some(a=>Math.hypot(a.x-x,a.y-y)<.9||(a.route||[]).some(q=>eq(q,p))||(a.work&&(eq(a.from||[-1,-1],p)||eq(a.to||[-1,-1],p)))))return true;
 if((s.jobs||[]).some(j=>[j.beltActive?j.beltRoute:null,j.conveyorActive?j.conveyorRoute:null].some(r=>r?.some(q=>eq(q,p)))))return true;
 if(Q()?.interiorSolid?.(x,y)||Q()?.interiorAt?.(x,y))return true;
 return false;
}
function dijkstra(s,from,to,hot,snap){const loads=new Map((snap?.conveyors||[]).map(r=>[r.key,r]));const blocked=new Set((snap?.conveyors||[]).filter(r=>r.blocked).map(r=>r.key));
 const d=new Map([[key(from),0]]),steps=new Map([[key(from),0]]),prev=new Map(),unvisited=new Set([key(from)]);
 // Cost of adding one tile dominates path length. Penalize measured high-load segments.
 for(let iter=0;unvisited.size&&iter<s.w*s.h*4;iter++){
  const current=[...unvisited].reduce((best,k)=>best==null||d.get(k)<d.get(best)?k:best,null);unvisited.delete(current);
  const p=current.split(',').map(Number);if(eq(p,to))break;
  for(const n of neighbors(p)){
   if(!inside(n,s))continue;const nk=key(n),isEnd=eq(n,to),t=at(s,n);
   if(!isEnd&&nk===hot)continue;
   if(!isEnd&&blocked.has(nk))continue;
   if(!isEnd&&t!=='conveyor'&&t!=='floor')continue;
   if(t==='floor'&&conflicts(s,n))continue;
   if(!isEnd&&t==='floor'&&(steps.get(current)||0)>=12)continue;
   const trouble=loads.get(nk),inc=t==='floor'?45:1,penalty=trouble?.load==='high'?16:trouble?.load==='waiting'?10:trouble?.load==='low'?2:0;
   const nextCost=d.get(current)+inc+penalty,nextSteps=(steps.get(current)||0)+(t==='floor'?1:0);
   if(nextCost<(d.get(nk)??Infinity)){d.set(nk,nextCost);steps.set(nk,nextSteps);prev.set(nk,current);unvisited.add(nk);}
  }
 }
 if(!d.has(key(to)))return null;
 const route=[];for(let curr=key(to);curr!=null;curr=prev.get(curr))route.push(curr.split(',').map(Number));return route.reverse();
}
function buildCandidates(hot){const s=Q()?.state?.(),site=Q()?.currentSiteId?.();if(!s||!hot)return [];
 const snapshot=T()?.snapshot?.()||{conveyors:[]};const result=[];
 for(const l of links(s)){
  if(!l.old.some(p=>key(p)===hot))continue;
  const route=dijkstra(s,l.from,l.to,hot,snapshot);if(!route||route.some(p=>key(p)===hot))continue;
  const cells=route.slice(1,-1).filter(p=>at(s,p)==='floor').map(([x,y])=>({x,y}));
  if(cells.length>12)continue;
  const plan={site,from:l.from,to:l.to,route,cells,hot};const ok=Q()?.conveyorBypassAssess?.(plan);
  if(!ok?.ok)continue;
  result.push({...ok,...plan,score:cells.length*100+route.length+(snapshot.conveyors.find(r=>r.key===hot)?.queue||0)});
 }
 return result.sort((a,b)=>a.score-b.score);
}
let opened=false,preview=null,selectedHot='',choices=[],siteId=null,message='recommend',vars={},lastListing='';
function listing(){const s=Q()?.state?.(),snap=T()?.snapshot?.();if(!s)return [];
 const keys=[];for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++)if(s.grid[y][x]==='conveyor')keys.push({key:`${x},${y}`,x,y});
 const stats=new Map(snap?.conveyors?.map(r=>[r.key,r])||[]);
 return keys.map(p=>({...p,load:stats.get(p.key)?.load||'idle',queue:stats.get(p.key)?.queue||0,blocked:!!stats.get(p.key)?.blocked})).sort((a,b)=>Number(b.blocked)-Number(a.blocked)||b.queue-a.queue||a.y-b.y||a.x-b.x);
}
function setMessage(k,values={}){message=k;vars=values;}
function clear(){preview=null;choices=[];setMessage('recommend');render(true);}
function scan(hot=selectedHot){selectedHot=hot;preview=null;choices=buildCandidates(selectedHot);setMessage(choices.length?'ready':'none',choices[0]?{from:key(choices[0].from),to:key(choices[0].to),count:choices[0].cells.length,cost:euro(choices[0].cost),remaining:euro(choices[0].remaining)}:{});render(true);return choices;}
function previewPlan(){if(!choices.length)return false;const plan=choices[0],ok=Q()?.conveyorBypassAssess?.(plan);if(!ok?.ok){setMessage('stale');render(true);return false;}
 preview=plan;const cross=$('dl206Toggle');if(cross?.getAttribute('aria-expanded')==='true')cross.click();window.DocklineGraphics?.manualCamera?.();Q()?.focusAt?.(plan.cells[0]?.x??plan.from[0],plan.cells[0]?.y??plan.from[1],1.7);render(true);return true;
}
function build(){if(!preview&&!previewPlan())return {ok:false,reason:'preview'};
 const plan=preview,check=Q()?.conveyorBypassAssess?.(plan);if(!check?.ok){preview=null;setMessage('stale');render(true);return check;}
 if(!check.affordable){setMessage('funds');render(true);return {ok:false,reason:'cash'};}
 const approved=window.confirm(f(w().confirm,{from:key(plan.from),to:key(plan.to),cost:euro(check.cost),count:plan.cells.length}));
 if(!approved){setMessage('cancel');render(true);return {ok:false,reason:'cancel'};}
 const result=Q()?.conveyorBypassCommit?.(plan);
 if(result?.ok){preview=null;choices=[];setMessage('done');}
 else {preview=null;setMessage('failed',{reason:result?.reason||'unknown'});}
 render(true);return result;
}
function render(force=false){const root=$('dl221Router');if(!root)return;
 const s=Q()?.state?.(),st=Q()?.currentSiteId?.(),current=listing();if(siteId!==st){siteId=st;preview=null;choices=[];selectedHot='';}
 const ws=w();$('dl221Title').textContent=ws.title;$('dl221Intro').textContent=ws.intro;$('dl221Toggle').textContent=opened?ws.hide:ws.show;$('dl221Toggle').setAttribute('aria-expanded',String(opened));$('dl221Body').hidden=!opened;if(!opened)return;
 const listSig=current.map(r=>`${r.key}:${r.load}:${r.queue}`).join('|')+lang();
 if(listSig!==lastListing||force){lastListing=listSig;const select=$('dl221Problem'),v=selectedHot;
  select.replaceChildren(new Option(ws.all,''),...current.map(r=>new Option(`${r.key} · ${ws[r.blocked?'blocked':r.load==='high'?'hot':r.load==='waiting'?'waitingState':r.load==='low'?'low':'normal']}`,r.key)));
  if(!selectedHot||!current.some(r=>r.key===selectedHot))selectedHot=current[0]?.key||'';select.value=selectedHot;
 }
 $('dl221ProblemLabel').textContent=ws.problem;$('dl221Scan').textContent=ws.scan;$('dl221Clear').textContent=ws.clear;$('dl221Preview').textContent=ws.preview;$('dl221Build').textContent=ws.build;
 $('dl221Hint').textContent=current.length?ws.scanHelp:ws.empty;
 const plan=choices[0],info=plan?f(ws.ready,{from:key(plan.from),to:key(plan.to),count:plan.cells.length,cost:euro(plan.cost),remaining:euro(s.cash-plan.cost)}):null;
 const note=message==='ready'&&plan?info:ws[message]||ws.recommend;
 $('dl221Info').textContent=note+(plan?' '+ws.busy+(plan.cells.length===0?' '+ws.free:''):'');
 $('dl221Preview').disabled=!plan;$('dl221Build').disabled=!preview||!plan||s.cash<plan.cost;
}
function drawPreview({ctx,camera,proj,state,siteId:where}){const p=preview;if(!p||where!==p.site)return;const sc=camera.scale||1;
 ctx.save();for(const [i,[x,y]] of p.route.entries()){
  const pts=[[x+.06,y+.06],[x+.94,y+.06],[x+.94,y+.94],[x+.06,y+.94]].map(([xx,yy])=>proj(xx,yy,.7));
  ctx.beginPath();pts.forEach((v,n)=>n?ctx.lineTo(...v):ctx.moveTo(...v));ctx.closePath();
  const novel=p.cells.some(c=>c.x===x&&c.y===y);
  ctx.fillStyle=novel?'#4baaff66':'#79e6a648';ctx.strokeStyle=novel?'#a5e3ff':'#a0f0b8';ctx.lineWidth=Math.max(1.1,1.8*sc);ctx.fill();ctx.stroke();
  if(novel){const q=proj(x+.5,y+.5,15);ctx.textAlign='center';ctx.font=`700 ${Math.max(9,11*sc)}px system-ui`;ctx.fillStyle='#e8fbff';ctx.fillText('+',q[0],q[1]);}
 }
 const [hx,hy]=p.hot.split(',').map(Number),h=proj(hx+.5,hy+.5,14);ctx.fillStyle='#ff7b72';ctx.beginPath();ctx.arc(h[0],h[1],5*sc,0,Math.PI*2);ctx.fill();ctx.restore();}
function init(){if(!$('dl221Router'))return;$('dl221Toggle').addEventListener('click',()=>{opened=!opened;render(true);});$('dl221Problem').addEventListener('change',e=>{selectedHot=e.target.value;choices=[];preview=null;render(true);});$('dl221Scan').addEventListener('click',()=>scan());$('dl221Clear').addEventListener('click',clear);$('dl221Preview').addEventListener('click',previewPlan);$('dl221Build').addEventListener('click',build);$('languageSelect')?.addEventListener('change',()=>render(true));setInterval(()=>{if(opened)render();},1400);render(true);}
window.DocklineRouter221={selectRoute,scan,preview:previewPlan,build,clear,drawPreview,options:()=>choices,find:buildCandidates,state:()=>({opened,preview:!!preview,hot:selectedHot}),debug:{dijkstra,links,validRoute}};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

