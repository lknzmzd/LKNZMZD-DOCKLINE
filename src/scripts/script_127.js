
/* Dockline v3.5.3 — read-only, map-first blockage inspection.
   Native job/agent state remains authoritative. Recorded safe segments are
   observed in this browser session, never guessed from an untravelled route. */
(()=>{'use strict';
const Q=()=>window.DocklineQA,V=()=>window.DocklineV349,D=()=>window.DocklineDiagnostics315;
const T={
 en:{title:'MAP BLOCKAGE INSPECTOR',button:'Waiting / blocked',empty:'No currently diagnosed holds',job:'Original job',actor:'Affected agent',box:'Affected carton',stage:'Native stage',reason:'Native diagnosis',next:'Suggested check',coord:'Verified position',safe:'Last observed safe segment',unknown:'No completed movement segment observed in this session',route:'Remaining planned route',station:'Station claim',traffic:'Traffic blocker',waiting:'Unassigned original job',focus:'Focus object',close:'Close',open:'Inspect',more:'Other cases',note:'Read-only: no dispatch, route repair, or settlement',missing:'No confirmed local map position',new:'Observed this session only',badge:'Inspect job',handoff:'Picking carrier reservation',unclaimed:'Awaiting native assignment',count:'Open holds',all:'Other holds'},
 de:{title:'KARTEN-STÖRUNGSANALYSE',button:'Wartend / blockiert',empty:'Keine bekannten Störungen',job:'Originalauftrag',actor:'Betroffener Akteur',box:'Betroffener Karton',stage:'Originalschritt',reason:'Originaldiagnose',next:'Prüfvorschlag',coord:'Bestätigte Position',safe:'Zuletzt beobachteter sicherer Abschnitt',unknown:'Kein abgeschlossener Wegabschnitt in dieser Sitzung beobachtet',route:'Verbleibende geplante Route',station:'Stationsbelegung',traffic:'Verkehrsblockierer',waiting:'Nicht zugewiesener Originalauftrag',focus:'Objekt fokussieren',close:'Schließen',open:'Prüfen',more:'Weitere Fälle',note:'Nur Anzeige: keine Disposition oder Buchung',missing:'Keine bestätigte lokale Kartenposition',new:'Nur in dieser Sitzung beobachtet',badge:'Auftrag prüfen',handoff:'Kommissionierträger reserviert',unclaimed:'Wartet auf Zuweisung',count:'Offene Hindernisse',all:'Weitere Hindernisse'},
 pl:{title:'INSPEKCJA BLOKAD NA MAPIE',button:'Oczekujące / zablokowane',empty:'Brak rozpoznanych blokad',job:'Oryginalne zadanie',actor:'Powiązany agent',box:'Powiązany karton',stage:'Etap oryginalny',reason:'Diagnoza systemowa',next:'Co sprawdzić',coord:'Potwierdzona pozycja',safe:'Ostatni zaobserwowany bezpieczny odcinek',unknown:'Nie zaobserwowano przejechanego odcinka w tej sesji',route:'Pozostała planowana trasa',station:'Zajętość stanowiska',traffic:'Blokujący ruch',waiting:'Zadanie bez przydziału',focus:'Pokaż obiekt',close:'Zamknij',open:'Sprawdź',more:'Inne przypadki',note:'Tylko odczyt: bez zmian zadań i płatności',missing:'Brak potwierdzonej lokalnej pozycji',new:'Zaobserwowano tylko w tej sesji',badge:'Sprawdź zadanie',handoff:'Zarezerwowany przewoźnik',unclaimed:'Oczekuje na przydział',count:'Aktywne blokady',all:'Inne blokady'},
 az:{title:'XƏRİTƏDƏ BLOKLANMA YOXLAMASI',button:'Gözləyən / bloklanan',empty:'Aşkarlanmış maneə yoxdur',job:'Orijinal tapşırıq',actor:'Əlaqəli agent',box:'Əlaqəli qutu',stage:'Orijinal mərhələ',reason:'Sistem diaqnostikası',next:'Yoxlama təklifi',coord:'Təsdiqlənmiş mövqe',safe:'Son müşahidə edilən təhlükəsiz hissə',unknown:'Bu sessiyada tamamlanmış yol hissəsi müşahidə olunmayıb',route:'Qalan planlaşdırılmış yol',station:'Stansiya rezervi',traffic:'Hərəkətə maneə',waiting:'Təyinat almayan tapşırıq',focus:'Obyektə fokuslan',close:'Bağla',open:'Yoxla',more:'Digər hallar',note:'Yalnız baxış: tapşırıq, marşrut və ödəniş dəyişmir',missing:'Təsdiqlənmiş yerli xəritə mövqeyi yoxdur',new:'Yalnız bu sessiyada müşahidə edilib',badge:'Tapşırığı yoxla',handoff:'Yığım daşıyıcısı ayrılıb',unclaimed:'Yerli təyinat gözləyir',count:'Açıq maneələr',all:'Digər maneələr'},
 ru:{title:'ПРОВЕРКА БЛОКИРОВОК НА КАРТЕ',button:'Ожидание / блокировка',empty:'Нет установленных причин ожидания',job:'Исходная задача',actor:'Связанный агент',box:'Связанная коробка',stage:'Исходный этап',reason:'Исходная диагностика',next:'Что проверить',coord:'Подтверждённая позиция',safe:'Последний наблюдаемый безопасный участок',unknown:'В этой сессии нет наблюдаемого пройденного участка',route:'Оставшийся запланированный путь',station:'Занятая станция',traffic:'Помеха движению',waiting:'Задача без исполнителя',focus:'Показать объект',close:'Закрыть',open:'Проверить',more:'Другие случаи',note:'Только чтение: без маршрутизации и платежей',missing:'Нет подтверждённой позиции на карте',new:'Наблюдалось только в этой сессии',badge:'Проверить задачу',handoff:'Перевозчик зарезервирован',unclaimed:'Ожидание назначения',count:'Текущие задержки',all:'Другие задержки'}
};
const lang=()=>{const l=window.DocklineI18n?.getLanguage?.()||'en';return T[l]?l:'en';};
const t=k=>T[lang()][k]||T.en[k]||k;
const s=x=>x===undefined||x===null?'':String(x);
const point=p=>Array.isArray(p)&&p.length>=2&&p.every?.((v,i)=>i>=2||Number.isFinite(Number(v)))?[Number(p[0]),Number(p[1])]:null;
const fmt=p=>p?p.map(n=>Number(n).toFixed(1)).join(', '):'—';
const node=(tag,cls,value)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(value!==undefined)e.textContent=value;return e;};
const badCodes=new Set(['blocked','traffic','noRoute','stationBusy','noOperator','allBusy','dock','handoff','carrier','workerOff','missingBox','missingJob','manual']);
let site=null,trace=new Map(),lastClock=null,lastUpdate=0,selectedJob=null,openList=false,rows=[],byId=new Map(),panel=null,list=null,markers=null,toggle=null,root=null,currentLang='',scanVersion=0,lastDetailKey='';
function original(j,snap){const agents=snap.agents||[];
 const assigned=j.agentId!=null?agents.find(a=>s(a.id)===s(j.agentId)):null;
 const owner=assigned||(j.waitingCarrierId!=null?agents.find(a=>s(a.id)===s(j.waitingCarrierId)):null);
 const b=snap.boxes.find(b=>s(b.id)===s(j.boxId??j.waitingCartonId));
 // A reserved waitingCarrierId is not the same as an active leg owner.
 // Native job diagnostics correctly classify an unassigned waiting carrier as 'carrier'.
 const d=assigned?D()?.worker?.(assigned,j,b):D()?.job?.(j,agents,new Map(snap.boxes.map(b=>[b.id,b])));
 let legs=[],leg=null;try{legs=Q().jobLegs(j)||[];leg=legs[j.step||0]||null;}catch(_){legs=[];}
 const position=owner&&Number.isFinite(owner.x)&&Number.isFinite(owner.y)?[owner.x,owner.y]:point(leg?.from);
 return {j,owner,b,d,leg,legs,position};
}
function inspectData(jobId){const snap=Q()?.state?.();if(!snap)return null;const j=snap.jobs.find(j=>s(j.id)===s(jobId));return j?original(j,snap):null;}
function condition(d){if(!d)return false;return !!d.d&&badCodes.has(d.d.code);}
function resetHistory(){trace.clear();lastClock=null;}
function observe(snap){if(!snap)return;
 const current=Q()?.currentSiteId?.();if(site!==current){site=current;resetHistory();selectedJob=null;}
 const clock=Number(snap.day||0)*86400+Number(snap.time||0);if(lastClock!==null&&clock+1<lastClock)resetHistory();lastClock=clock;
 const live=new Set();
 for(const a of snap.agents||[]){
  if(a.work==null||!Number.isFinite(a.x)||!Number.isFinite(a.y))continue;
  const j=snap.jobs.find(j=>s(j.id)===s(a.work));
  if(!j||!(s(j.agentId)===s(a.id)||s(j.waitingCarrierId)===s(a.id)))continue;
  const key=`${current}|${a.id}|${j.id}`;live.add(key);
  const p=[Number(a.x),Number(a.y)];let h=trace.get(key);
  if(!h){h={last:p,segment:null,seen:0};trace.set(key,h);continue;}
  const bad=a.phase==='routeBlocked'||a.routeBlocked||a.blockedPhase||a.trafficYield||a.trafficWait>=6;
  const dist=Math.hypot(p[0]-h.last[0],p[1]-h.last[1]);
  if(!bad&&['toStart','toEnd','returning','moving'].includes(a.phase)&&dist>.06&&dist<3){h.segment=[h.last,p];h.seen++;}
  // A teleported/edited position may be real but is not evidence of travelled ground.
  h.last=p;
 }
 for(const key of trace.keys())if(!live.has(key))trace.delete(key);
}
function lineOf(d){if(!d?.owner)return null;return trace.get(`${site}|${d.owner.id}|${d.j.id}`)?.segment||null;}
function snapshot(){const state=Q()?.state?.();if(!state)return [];
 return state.jobs.map(j=>original(j,state)).filter(condition).sort((a,b)=>a.j.id-b.j.id);
}
function changeSite(){const here=Q()?.currentSiteId?.();if(here!==site){site=here;resetHistory();selectedJob=null;openList=false;}}
function detailRow(where,k,val){if(val===undefined||val===null||val==='')return;const row=node('div','dl353-row');row.append(node('span','',t(k)),node('strong','',s(val)));where.append(row);}
function renderDetail(d,where){where.replaceChildren();if(!d)return;
 where.append(node('strong','dl353-title',t('title')));
 detailRow(where,'job',`#${d.j.id} · ${d.j.kind}`);
 detailRow(where,'actor',d.owner?`${d.owner.kind} #${d.owner.id}`:t('unclaimed'));
 if(d.b)detailRow(where,'box',`#${d.b.id} · ${d.b.status}`);
 if(d.j.waitingCarrierId!=null)detailRow(where,'handoff',`#${d.j.waitingCarrierId}`);
 detailRow(where,'stage',(d.leg?.stage||d.j.activeStage||d.j.phase||'—')+` · ${Math.max(0,+d.j.step||0)+1}/${d.legs.length||'?'}`);
 detailRow(where,'reason',d.d?.text||t('empty'));
 detailRow(where,'next',d.d?.action||'—');
 detailRow(where,'coord',d.position?fmt(d.position):t('missing'));
 const seg=lineOf(d);detailRow(where,'safe',seg?`${fmt(seg[0])} → ${fmt(seg[1])}`:t('unknown'));
 if(seg)where.append(node('small','dl353-source',t('new')));
 if(d.owner?.route?.length)detailRow(where,'route',`${d.owner.route.length} tiles · ${fmt(d.owner.route[0])}`);
 if(d.leg?.stationKey||d.j.activeStation)detailRow(where,'station',d.leg?.stationKey||d.j.activeStation);
 if(d.owner?.trafficBlocker!=null)detailRow(where,'traffic',s(d.owner.trafficBlocker));
 const bar=node('div','dl353-controls');
 const focus=node('button','dl353-focus',t('focus'));focus.type='button';focus.dataset.dl353='focus';focus.disabled=!d.position;bar.append(focus);
 const close=node('button','dl353-close',t('close'));close.type='button';close.dataset.dl353='close';bar.append(close);where.append(bar);
 where.append(node('small','dl353-source',t('note')));
}
function selected(){const ref=V()?.current?.();if(!ref)return null;
 if(ref.type==='agent')return rows.find(d=>d.owner&&s(d.owner.id)===s(ref.id))||null;
 if(ref.type==='carton')return rows.find(d=>d.b&&s(d.b.id)===s(ref.id))||null;
 return null;
}
function decorate(parent,ref,e,anchor){
 const d=selected();if(!d||!condition(d))return;
 const section=node('section','dl353-inline');
 section.append(node('strong','dl353-title',`${t('title')} · #${d.j.id}`));
 section.append(node('p','dl353-brief',d.d?.text||t('empty')));
 const seg=lineOf(d);
 section.append(node('small','dl353-source',seg?`${t('safe')}: ${fmt(seg[0])} → ${fmt(seg[1])}`:t('unknown')));
 const open=node('button','dl353-open',t('open'));open.type='button';open.dataset.dl353='inspect';open.dataset.jobId=d.j.id;section.append(open);
 anchor.before(section);
}
function signature(ref){if(!ref)return '';
 const d=selected();if(!d)return '';
 return [lang(),d.j.id,d.j.step,d.d?.code,d.owner?.x?.toFixed?.(1),d.owner?.y?.toFixed?.(1),d.owner?.phase,d.owner?.trafficBlocker,d.owner?.route?.length,d.leg?.stationKey,lineOf(d)?.map(fmt).join(';')].join('|');
}
function pinAt(d){const floor=document.getElementById('floor'),scene=document.getElementById('scene'),where=d.position;if(!where||!floor||!scene)return null;
 const r=floor.getBoundingClientRect(),sr=scene.getBoundingClientRect(),p=V()?.project?.(where[0],where[1],4);
 return p?{x:p[0]+r.left-sr.left,y:p[1]+r.top-sr.top}:null;
}
function renderList(){if(!list)return;list.hidden=!openList;list.replaceChildren();if(!openList)return;
 list.append(node('h4','',t('title')));
 if(!rows.length)list.append(node('p','',t('empty')));
 for(const d of rows.slice(0,48)){
  const b=node('button','dl353-item',`#${d.j.id} · ${d.j.kind} · ${d.d?.code||'—'}${d.owner?' · '+d.owner.kind+' #'+d.owner.id:''}`);
  b.type='button';b.dataset.dl353='inspect';b.dataset.jobId=d.j.id;list.append(b);
 }
 if(rows.length>48)list.append(node('small','',`+${rows.length-48} · ${t('all')}`));
}
function renderMarkers(){if(!markers)return;markers.replaceChildren();
 const used=[];let n=0;for(const d of rows){if(n>=8)break;const pos=pinAt(d);if(!pos)continue;
  if(used.some(p=>Math.hypot(p.x-pos.x,p.y-pos.y)<27))continue;
  used.push(pos);const b=node('button','dl353-pin','!');b.type='button';b.title=`${t('badge')} #${d.j.id} · ${d.d?.text||''}`;b.setAttribute('aria-label',b.title);
  b.dataset.dl353='inspect';b.dataset.jobId=d.j.id;b.style.left=pos.x+'px';b.style.top=pos.y+'px';markers.append(b);n++;
 }
}
function focus(d){if(!d?.position)return false;Q()?.focusAt?.(d.position[0],d.position[1],1.25);return true;}
function openJob(id){const d=inspectData(id);if(!d||!condition(d))return false;selectedJob=d.j.id;openList=false;lastDetailKey='';
 // Close the large native selection drawer when opening a dedicated small inspector.
 // This is a presentation change only: no job or vehicle is released.
 V()?.close?.();panel.hidden=false;renderDetail(d,panel);renderList();focus(d);return true;
}
function renderPinned(){if(!panel||panel.hidden||selectedJob==null)return;
 const d=inspectData(selectedJob);if(!d){selectedJob=null;panel.hidden=true;lastDetailKey='';return;}
 const key=[lang(),d.j.id,d.j.step,d.j.activeStage,d.owner?.x?.toFixed?.(1),d.owner?.y?.toFixed?.(1),d.owner?.phase,d.owner?.trafficBlocker,d.owner?.route?.length,d.d?.code,d.d?.text,d.d?.action,lineOf(d)?.map(fmt).join(';')].join('|');
 if(key!==lastDetailKey){renderDetail(d,panel);lastDetailKey=key;}
}
function update(force=false){if(!Q()||!root)return;
 const now=performance.now();if(!force&&now-lastUpdate<450)return;lastUpdate=now;changeSite();
 const snap=Q().state();observe(snap);rows=snapshot();byId=new Map(rows.map(d=>[s(d.j.id),d]));scanVersion++;
 toggle.textContent=`⚠ ${t('button')} · ${rows.length}`;toggle.setAttribute('aria-expanded',String(openList));
 renderList();renderPinned();renderMarkers();
}
function drawMap(ctx,proj){if(!selectedJob)return;const d=inspectData(selectedJob);if(!d)return;
 const seg=lineOf(d),at=d.position;if(!at)return;
 ctx.save();if(seg){const a=proj(seg[0][0]+.5,seg[0][1]+.5,7),b=proj(seg[1][0]+.5,seg[1][1]+.5,7);
  if(a&&b){ctx.strokeStyle='#78ffe2';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();}}
 const p=proj(at[0]+.5,at[1]+.5,8);if(p){ctx.strokeStyle='#ff9b82';ctx.lineWidth=3;ctx.beginPath();ctx.arc(...p,17,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#ffdbac';ctx.font='bold 11px sans-serif';ctx.fillText('! #'+d.j.id,p[0]+19,p[1]-4);}ctx.restore();
}
function init(){const scene=document.getElementById('scene');if(!scene||document.getElementById('dl353Toggle'))return;
 root=scene;site=Q()?.currentSiteId?.();toggle=node('button','dl353-toggle',t('button'));toggle.id='dl353Toggle';toggle.type='button';toggle.dataset.dl353='toggle';toggle.setAttribute('aria-expanded','false');
 list=node('section','dl353-list');list.id='dl353List';list.hidden=true;list.setAttribute('aria-label',t('title'));
 markers=node('div','dl353-markers');markers.id='dl353Markers';
 panel=node('aside','dl353-panel');panel.id='dl353Panel';panel.hidden=true;panel.setAttribute('aria-label',t('title'));
 scene.append(markers,toggle,list,panel);
 scene.addEventListener('click',evt=>{const b=evt.target.closest?.('[data-dl353]');if(!b)return;evt.stopPropagation();evt.preventDefault();
  if(b.dataset.dl353==='toggle'){openList=!openList;renderList();toggle.setAttribute('aria-expanded',String(openList));return;}
  if(b.dataset.dl353==='inspect'){openJob(b.dataset.jobId);return;}
  if(b.dataset.dl353==='close'){selectedJob=null;panel.hidden=true;lastDetailKey='';return;}
  if(b.dataset.dl353==='focus'){focus(inspectData(selectedJob));return;}
 });
 // No trace across fresh imports: imported positions cannot prove movement.
 document.getElementById('saveFile')?.addEventListener('change',()=>{resetHistory();selectedJob=null;panel.hidden=true;},{capture:true});
 update(true);
}
window.DocklineV353={version:'3.5.3',decorate,signature,update,drawMap,openJob,inspect:(id)=>{const d=inspectData(id);if(!d)return null;return {jobId:d.j.id,jobKind:d.j.kind,ownerId:d.owner?.id??null,cartonId:d.b?.id??null,reasonCode:d.d?.code??null,reason:d.d?.text??null,action:d.d?.action??null,position:d.position,observedSafeSegment:lineOf(d),remainingRoute:d.owner?.route?.length??null,stationKey:d.leg?.stationKey||d.j.activeStation||null,trafficBlocker:d.owner?.trafficBlocker??null};},state:()=>({selectedJob,openList,diagnosed:rows.length,traceCount:trace.size}),resetHistory};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

