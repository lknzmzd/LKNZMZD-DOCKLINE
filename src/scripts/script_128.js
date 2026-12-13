
/* Dockline v3.5.4 — map-first, read-only traffic/station contention evidence.
  Never dispatches, reserves, releases, or modifies jobs, agents, cargo, traffic or money.
  Only native trafficBlocker/trafficYield and activeStation/activeStage claims are evidence. */
(()=>{'use strict';
const Q=()=>window.DocklineQA, V=()=>window.DocklineV349, B=()=>window.DocklineV353, D=()=>window.DocklineDiagnostics315;
const L={
 en:{title:'TRAFFIC & STATION HIGHLIGHTS',toggle:'Traffic / stations',none:'No verified traffic blockers or occupied stations',traffic:'Traffic obstruction',yield:'Native give-way',station:'Occupied service station',contended:'Station contention',occupied:'Occupied; no queued contention verified',blocked:'Waiting agent',blocker:'Physical blocking agent',moving:'Giving-way agent',requester:'Right-of-way agent',job:'Original job',other:'Occupying job',waiting:'Affected queued jobs',stage:'Native stage',point:'Verified position',unmapped:'No verified map position',why:'Native reason',focus:'Focus',inspect:'Inspect original job',select:'Select related agent',close:'Close',note:'Read-only evidence from live native state; no traffic repair or job reassignment',listing:'Verified cases',empty:'None',more:'Further cases in list',count:'Cases',show:'Highlight',hide:'Hide highlights',unknown:'The blocking object cannot be verified'},
 de:{title:'VERKEHR & STATIONEN',toggle:'Verkehr / Stationen',none:'Keine bestätigten Verkehrsblockierer oder belegten Stationen',traffic:'Verkehrshindernis',yield:'Vorfahrt gewähren',station:'Belegte Servicestation',contended:'Stationskonflikt',occupied:'Belegt; kein wartender Konflikt nachgewiesen',blocked:'Wartender Akteur',blocker:'Blockierender Akteur',moving:'Ausweichender Akteur',requester:'Akteur mit Vorfahrt',job:'Originalauftrag',other:'Belegender Auftrag',waiting:'Wartende Aufträge',stage:'Originalphase',point:'Bestätigte Position',unmapped:'Keine bestätigte Kartenposition',why:'Originaldiagnose',focus:'Fokussieren',inspect:'Auftrag prüfen',select:'Akteur auswählen',close:'Schließen',note:'Nur Live-Anzeige, keine Verkehrsreparatur oder Neuzuweisung',listing:'Bestätigte Fälle',empty:'Keine',more:'Weitere Fälle in Liste',count:'Fälle',show:'Markierungen',hide:'Markierungen ausblenden',unknown:'Hindernis nicht bestätigt'},
 pl:{title:'RUCH I ZAJĘTE STANOWISKA',toggle:'Ruch / stanowiska',none:'Brak potwierdzonych blokad ruchu i zajętych stanowisk',traffic:'Blokada ruchu',yield:'Ustąpienie pierwszeństwa',station:'Zajęte stanowisko',contended:'Konflikt stanowiska',occupied:'Zajęte; brak potwierdzonej kolejki',blocked:'Oczekujący agent',blocker:'Agent blokujący',moving:'Agent ustępujący',requester:'Agent z pierwszeństwem',job:'Pierwotne zadanie',other:'Zadanie obsługiwane',waiting:'Oczekujące zadania',stage:'Etap systemowy',point:'Potwierdzona pozycja',unmapped:'Brak potwierdzonej pozycji',why:'Diagnoza systemowa',focus:'Pokaż',inspect:'Sprawdź zadanie',select:'Wybierz agenta',close:'Zamknij',note:'Tylko odczyt: bez zmiany zadań i ruchu',listing:'Potwierdzone przypadki',empty:'Brak',more:'Pozostałe przypadki na liście',count:'Przypadki',show:'Pokaż znaczniki',hide:'Ukryj znaczniki',unknown:'Nie potwierdzono blokera'},
 az:{title:'HƏRƏKƏT VƏ STANSİYA MANEƏLƏRİ',toggle:'Hərəkət / stansiya',none:'Təsdiqlənən hərəkət maneəsi və ya tutulan stansiya yoxdur',traffic:'Hərəkət maneəsi',yield:'Yol vermə',station:'Tutulmuş xidmət stansiyası',contended:'Stansiya toqquşması',occupied:'Tutulub; növbədə münaqişə təsdiqlənməyib',blocked:'Gözləyən agent',blocker:'Maneə yaradan agent',moving:'Yol verən agent',requester:'Üstünlüyü olan agent',job:'Orijinal tapşırıq',other:'Stansiyanı tutan tapşırıq',waiting:'Gözləyən tapşırıqlar',stage:'Orijinal mərhələ',point:'Təsdiqlənmiş mövqe',unmapped:'Təsdiqlənmiş xəritə mövqeyi yoxdur',why:'Sistem diaqnostikası',focus:'Fokuslan',inspect:'Tapşırığı yoxla',select:'Agenti seç',close:'Bağla',note:'Yalnız baxış: marşrut və tapşırıq dəyişmir',listing:'Təsdiqlənən hallar',empty:'Yoxdur',more:'Digər hallar siyahıda',count:'Hallar',show:'Göstər',hide:'Gizlət',unknown:'Maneə təsdiqlənməyib'},
 ru:{title:'ДВИЖЕНИЕ И ЗАНЯТЫЕ СТАНЦИИ',toggle:'Движение / станции',none:'Нет подтверждённых препятствий или занятых станций',traffic:'Дорожная помеха',yield:'Уступает дорогу',station:'Занятая станция',contended:'Конфликт станции',occupied:'Занята; очередь не подтверждена',blocked:'Ожидающий агент',blocker:'Блокирующий агент',moving:'Уступающий агент',requester:'Агент с приоритетом',job:'Исходная задача',other:'Занимающая задача',waiting:'Ожидающие задачи',stage:'Исходный этап',point:'Подтверждённая позиция',unmapped:'Нет подтверждённой точки',why:'Исходная диагностика',focus:'Фокус',inspect:'Проверить задачу',select:'Выбрать агента',close:'Закрыть',note:'Только просмотр: без вмешательства в движение и задачи',listing:'Подтверждённые случаи',empty:'Нет',more:'Остальные случаи в списке',count:'Случаи',show:'Показать',hide:'Скрыть',unknown:'Помеха не подтверждена'}
};
const lang=()=>{const v=window.DocklineI18n?.getLanguage?.()||'en';return L[v]?v:'en';};
const t=k=>L[lang()][k]||L.en[k]||k;
const str=v=>v==null?'':String(v);
const finite=n=>typeof n==='number'&&Number.isFinite(n);
const loc=a=>a&&finite(a.x)&&finite(a.y)?[a.x,a.y]:null;
const fmt=p=>p?`${p[0].toFixed(1)}, ${p[1].toFixed(1)}`:'—';
const key=p=>str(p?.id);
const el=(tag,cls,val)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(val!=null)e.textContent=String(val);return e;};
const coord=v=>{if(typeof v!=='string'||!/^\d+,\d+$/.test(v))return null;const p=v.split(',').map(Number);return p.every(Number.isSafeInteger)?p:null;};
let site=null,items=[],lookup=new Map(),openList=false,shown=true,selectedId='',lastTs=0,lastLang='',toggle=null,list=null,panel=null,markers=null,scene=null,signature='',lastDetail='',lastMarker='';
function nativeState(){return Q()?.state?.();}
function classify(s){
 const jobs=s.jobs||[], agents=s.agents||[], boxes=new Map((s.boxes||[]).map(b=>[b.id,b]));
 const byAgent=new Map(agents.map(a=>[key(a),a]));
 const next=[];
 for(const a of agents){
  const blocker=a.work==null?null:byAgent.get(str(a.trafficBlocker));
  const dest=Array.isArray(a.route)&&a.route.length?a.route[0]:a.trafficTile;
  const at=loc(a),bp=loc(blocker);
  // Native trafficBlocker is explicit, but the physical blocker must STILL
  // occupy the next planned travel tile. No inference from proximity alone.
  const atDest=Array.isArray(dest)&&dest.length>=2&&bp&&Math.hypot(bp[0]-Number(dest[0]),bp[1]-Number(dest[1]))<=.65;
  if(blocker&&blocker!==a&&at&&bp&&a.trafficWait>0&&atDest){
   const j=jobs.find(j=>str(j.id)===str(a.work));
   if(j&&str(j.agentId)===str(a.id)){
    next.push({id:`traffic:${a.id}:${blocker.id}`,type:'traffic',pos:bp,agent:a,blocker,job:j,blockingJob:jobs.find(j=>str(j.id)===str(blocker.work))||null,reason:D()?.worker?.(a,j,boxes.get(j.boxId))});
   }
  }
  if(a.trafficYield&&a.trafficYield.forId!=null){
   const requester=byAgent.get(str(a.trafficYield.forId)),rp=loc(requester);
   if(requester&&requester!==a&&at&&rp){
    const j=jobs.find(j=>str(j.id)===str(requester.work))||jobs.find(j=>str(j.id)===str(a.work));
    if(j)next.push({id:`yield:${a.id}:${requester.id}`,type:'yield',pos:at,agent:a,blocker:requester,job:j,reason:D()?.worker?.(requester,j,boxes.get(j.boxId))});
   }
  }
 }
 const stations=new Map();
 for(const j of jobs){
  if(j.agentId==null||j.activeStation==null||j.activeStage==null)continue;
  const owner=byAgent.get(str(j.agentId));
  if(!owner||str(owner.work)!==str(j.id))continue; // no stale/orphan claim presented as occupied
  const place=coord(str(j.activeStation));
  if(!place||place[0]<0||place[1]<0||place[0]>=s.w||place[1]>=s.h)continue;
  const k=str(j.activeStation);
  if(!stations.has(k))stations.set(k,{id:`station:${k}`,type:'station',pos:place,claims:[],affected:[]});
  stations.get(k).claims.push({job:j,agent:owner,stage:j.activeStage});
 }
 for(const row of stations.values()){
  for(const j of jobs){
   if(j.agentId!=null||row.claims.some(c=>c.job===j))continue;
   let leg;try{leg=Q().jobLegs(j)?.[j.step||0];}catch(_){}
   if(!leg?.stationKey||str(leg.stationKey)!==str(row.pos.join(',')))continue;
   // Native queued-job diagnostic must corroborate contention.
   const diag=D()?.job?.(j,agents,boxes);
   if(diag?.code==='stationBusy'&&row.claims.some(c=>str(c.stage)===str(leg.stage)))row.affected.push(j);
  }
  next.push(row);
 }
 // Prioritise confirmed contention and traffic holds in UI, not unrelated background service.
 return next.sort((a,b)=>{const rank=x=>x.type==='traffic'?0:x.type==='station'&&x.affected.length?1:x.type==='yield'?2:3;return rank(a)-rank(b)||a.id.localeCompare(b.id);});
}
function data(id){return lookup.get(str(id))||null;}
function line(where,k,v){if(v==null||v==='')return;const row=el('div','dl354-row');row.append(el('span','',t(k)),el('strong','',v));where.append(row);}
function renderPanel(){if(!panel||panel.hidden)return;
 const d=data(selectedId);if(!d){panel.hidden=true;selectedId='';return;}
 const sig=[lang(),d.id,d.agent?.work,d.agent?.trafficWait,d.blocker?.x,d.blocker?.y,d.claims?.map(c=>c.job.id+':'+c.job.step+':'+c.stage).join(),d.affected?.map(j=>j.id).join()].join('|');
 if(lastDetail===sig)return;lastDetail=sig;panel.replaceChildren();
 panel.append(el('h4','',d.type==='station'?(d.affected.length?t('contended'):t('station')):t(d.type)));
 if(d.type==='station'){
  line(panel,'point',fmt(d.pos));
  line(panel,'stage',[...new Set(d.claims.map(c=>str(c.stage)))].join(', '));
  line(panel,'other',d.claims.map(c=>`#${c.job.id} · ${c.agent.kind} #${c.agent.id}`).join(' | '));
  line(panel,'waiting',d.affected.length?d.affected.map(j=>'#'+j.id).join(', '):t('occupied'));
 }else{
  line(panel,d.type==='yield'?'moving':'blocked',`${d.agent.kind} #${d.agent.id}`);
  line(panel,d.type==='yield'?'requester':'blocker',`${d.blocker.kind} #${d.blocker.id}`);
  line(panel,'job',`#${d.job.id} · ${d.job.kind}`);
  line(panel,'point',fmt(d.pos));
  if(d.reason?.text)line(panel,'why',d.reason.text);
 }
 const controls=el('div','dl354-buttons');
 const focus=el('button','',t('focus'));focus.dataset.dl354='focus';controls.append(focus);
 if(d.type==='station'){
  d.claims.slice(0,3).forEach((c,i)=>{const btn=el('button','',`${t('select')} #${c.agent.id}`);btn.dataset.dl354='agent';btn.dataset.id=c.agent.id;controls.append(btn);});
  d.affected.slice(0,3).forEach(j=>{const btn=el('button','',`${t('inspect')} #${j.id}`);btn.dataset.dl354='job';btn.dataset.id=j.id;controls.append(btn);});
 }else{
  for(const a of [d.agent,d.blocker]){
   const btn=el('button','',`${t('select')} #${a.id}`);btn.dataset.dl354='agent';btn.dataset.id=a.id;controls.append(btn);
  }
  if(d.reason&&B()?.inspect?.(d.job.id)?.reasonCode){const btn=el('button','',t('inspect'));btn.dataset.dl354='job';btn.dataset.id=d.job.id;controls.append(btn);}
 }
 const close=el('button','dl354-close',t('close'));close.dataset.dl354='close';controls.append(close);
 panel.append(controls,el('small','dl354-foot',t('note')));
}
function labelOf(d){return d.type==='station'?`${d.affected.length?'⚠ ':''}${t(d.affected.length?'contended':'station')} · ${d.pos.join(',')} · ${d.claims.map(c=>'#'+c.job.id).join(', ')}`: `${t(d.type)} · #${d.agent.id} ↔ #${d.blocker.id} · #${d.job.id}`;}
function renderList(){if(!list)return;list.hidden=!openList;list.replaceChildren();if(!openList)return;
 window.DocklineV360?.render(list);
 list.append(el('h4','',`${t('listing')} · ${items.length}`));
 const show=el('button','dl354-visibility',t(shown?'hide':'show'));show.dataset.dl354='visibility';list.append(show);
 if(!items.length)list.append(el('p','',t('none')));
 for(const d of items){const b=el('button','dl354-item',labelOf(d));b.dataset.dl354='open';b.dataset.id=d.id;list.append(b);}
}
function project(pos){const floor=document.getElementById('floor');
 if(!pos||!floor||!scene)return null;
 const p=V()?.project?.(pos[0]+.5,pos[1]+.5,9);
 if(!p)return null;
 const fr=floor.getBoundingClientRect(), sr=scene.getBoundingClientRect();
 return [p[0]+fr.left-sr.left,p[1]+fr.top-sr.top];
}
function renderMarkers(){if(!markers)return;markers.replaceChildren();if(!shown)return;
 const used=[];let n=0;
 for(const d of items){if(n>=24)break;const p=project(d.pos);if(!p)continue;
  if(used.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<24))continue;
  used.push(p);n++;
  const type=d.type==='station'?(d.affected.length?'conflict':'station'):'traffic';
  const b=el('button','dl354-pin dl354-'+type,d.type==='station'?'▣':'⇄');
  b.type='button';b.dataset.dl354='open';b.dataset.id=d.id;b.style.left=p[0]+'px';b.style.top=p[1]+'px';
  b.title=labelOf(d);b.setAttribute('aria-label',b.title);markers.append(b);
 }
}
function open(id){if(!data(id))return false;selectedId=str(id);lastDetail='';openList=false;panel.hidden=false;renderList();
 // Keeps original blocked-job inspector optional; never mutates native custody.
 if(B()?.state?.().selectedJob!=null)document.querySelector('#dl353Panel [data-dl353=close]')?.click();
 V()?.close?.();
 renderPanel();return true;
}
function focus(d){if(d?.pos)Q()?.focusAt?.(d.pos[0],d.pos[1],1.2);}
function update(force=false){if(!scene||!Q())return;
 const now=performance.now();if(!force&&now-lastTs<550)return;lastTs=now;
 const current=Q()?.currentSiteId?.();if(site!==current){site=current;selectedId='';openList=false;if(panel)panel.hidden=true;}
 const snap=nativeState();if(!snap)return;
 items=classify(snap);lookup=new Map(items.map(i=>[i.id,i]));
 window.DocklineV360?.observe(site,snap.running,items.map(d=>({id:d.id,type:d.type,position:d.pos,blockerId:d.blocker?.id??null,affected:d.affected?.length||0})));
 const language=lang();if(lastLang!==language){lastLang=language;lastDetail='';}
 toggle.textContent=`⇄ ${t('toggle')} · ${items.length}`;
 toggle.setAttribute('aria-expanded',String(openList));toggle.title=t('title');
 renderPanel();renderList();renderMarkers();
}
function drawMap(ctx,proj,camera){if(!shown||!items.length)return;
 const zoom=Math.max(.7,Math.min(2,camera?.scale||1));ctx.save();
 for(const d of items){
  const p=proj(d.pos[0]+.5,d.pos[1]+.5,11);if(!p)continue;
  const primary=d.type==='station'?(d.affected.length?'#ff856d':'#ffcf76'):'#73d7ff';
  ctx.strokeStyle=primary;ctx.lineWidth=2.5*zoom;ctx.beginPath();ctx.arc(p[0],p[1],11*zoom,0,2*Math.PI);ctx.stroke();
  if(d.type==='station'){ctx.setLineDash([4,3]);ctx.strokeRect(p[0]-16*zoom,p[1]-8*zoom,32*zoom,16*zoom);ctx.setLineDash([]);}
  else{
   const ap=loc(d.agent);if(ap){const a=proj(ap[0]+.5,ap[1]+.5,9);if(a){ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...p);ctx.setLineDash([5,4]);ctx.stroke();ctx.setLineDash([]);}}
  }
  if(d.id===selectedId){ctx.lineWidth=3*zoom;ctx.strokeStyle='#ffffff';ctx.beginPath();ctx.arc(p[0],p[1],17*zoom,0,2*Math.PI);ctx.stroke();}
 }
 ctx.restore();
}
function init(){scene=document.getElementById('scene');
 if(!scene||document.getElementById('dl354Toggle'))return;
 site=Q()?.currentSiteId?.();
 toggle=el('button','dl354-toggle',t('toggle'));toggle.id='dl354Toggle';toggle.type='button';toggle.dataset.dl354='toggle';toggle.setAttribute('aria-expanded','false');
 markers=el('div','dl354-markers');markers.id='dl354Markers';
 list=el('section','dl354-list');list.id='dl354List';list.hidden=true;
 panel=el('aside','dl354-panel');panel.id='dl354Panel';panel.hidden=true;
 scene.append(markers,toggle,list,panel);
 scene.addEventListener('click',evt=>{const b=evt.target.closest?.('[data-dl354]');if(!b)return;evt.stopPropagation();evt.preventDefault();
  const act=b.dataset.dl354;
  if(act==='toggle'){openList=!openList;renderList();toggle.setAttribute('aria-expanded',String(openList));return;}
  if(act==='visibility'){shown=!shown;renderMarkers();renderList();return;}
  if(act==='open'){open(b.dataset.id);return;}
  if(act==='close'){selectedId='';panel.hidden=true;lastDetail='';return;}
  const d=data(selectedId);if(!d)return;
  if(act==='focus')focus(d);
  else if(act==='agent'){const id=+b.dataset.id;V()?.select?.('agent',id);panel.hidden=true;}
  else if(act==='job'){const id=+b.dataset.id;panel.hidden=true;B()?.openJob?.(id);}
 });
 scene.addEventListener('click',evt=>{if(evt.target.closest?.('[data-dl353=inspect]')){panel.hidden=true;selectedId='';}});
 document.getElementById('saveFile')?.addEventListener('change',()=>{selectedId='';panel.hidden=true;},{capture:true});
 update(true);
}
window.DocklineV354={version:'3.5.4',update,drawMap,open,inspect:(id)=>{const d=data(id);return d?{id:d.id,type:d.type,position:d.pos,waitingAgentId:d.agent?.id??null,blockerId:d.blocker?.id??null,jobId:d.job?.id??null,occupyingJobIds:d.claims?.map(c=>c.job.id)||[],occupyingAgentIds:d.claims?.map(c=>c.agent.id)||[],affectedJobIds:d.affected?.map(j=>j.id)||[]}:null;},state:()=>({site,items:items.length,traffic:items.filter(x=>x.type==='traffic').length,stations:items.filter(x=>x.type==='station').length,contended:items.filter(x=>x.type==='station'&&x.affected.length).length,selectedId,shown}),snapshot:()=>items.map(d=>d.id)};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
