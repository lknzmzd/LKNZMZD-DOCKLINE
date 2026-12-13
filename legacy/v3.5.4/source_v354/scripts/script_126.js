
/* Dockline v3.5.2 — read-only native carton movement and job evidence.
   Never dispatches, reconciles, changes a save, or invents movement geometry. */
(()=>{'use strict';
const Q=()=>window.DocklineQA,V=()=>window.DocklineV349,D=()=>window.DocklineDiagnostics315;
const I={
 en:{title:'LIVE CARGO MOVEMENT',empty:'No active physical job',job:'Original job',stage:'Stage',owner:'Assigned carrier',none:'No assigned carrier',waiting:'Reserved picking carrier',target:'Next physical destination',planned:'Planned rack',unverified:'No verified movement leg',hold:'Why it is waiting',status:'Movement',progress:'Station service',jobs:'related jobs',changed:'Stage advanced',route:'Recorded route',check:'Original task inspector has further details',pending:'Awaiting next native assignment',unknown:'Unknown',cross:'Other site — no local map route',at:'at',of:'of'},
 de:{title:'FRACHTBEWEGUNG LIVE',empty:'Kein aktiver Transportauftrag',job:'Originalauftrag',stage:'Schritt',owner:'Zugewiesener Träger',none:'Kein Träger zugewiesen',waiting:'Reservierter Kommissionierträger',target:'Nächstes physisches Ziel',planned:'Geplantes Regal',unverified:'Kein bestätigter Fahrabschnitt',hold:'Grund des Wartens',status:'Bewegung',progress:'Stationsarbeit',jobs:'zugehörige Aufträge',changed:'Schritt fortgesetzt',route:'Erfasster Weg',check:'Original-Aufgabenansicht bietet weitere Details',pending:'Wartet auf reguläre Zuweisung',unknown:'Unbekannt',cross:'Anderer Standort — keine lokale Route',at:'bei',of:'von'},
 pl:{title:'RUCH ŁADUNKU NA ŻYWO',empty:'Brak aktywnego zadania transportu',job:'Oryginalne zadanie',stage:'Etap',owner:'Przypisany przewoźnik',none:'Brak przypisanego operatora',waiting:'Zarezerwowany przewoźnik kompletacji',target:'Następny cel fizyczny',planned:'Planowany regał',unverified:'Brak potwierdzonej trasy',hold:'Powód oczekiwania',status:'Ruch',progress:'Praca na stacji',jobs:'powiązane zadania',changed:'Etap ukończony',route:'Zarejestrowana trasa',check:'Więcej w oryginalnym inspektorze zadań',pending:'Czeka na przydział',unknown:'Nieznany',cross:'Inny magazyn — brak lokalnej trasy',at:'w',of:'z'},
 az:{title:'CANLI YÜK HƏRƏKƏTİ',empty:'Aktiv fiziki tapşırıq yoxdur',job:'Orijinal tapşırıq',stage:'Mərhələ',owner:'Təyin olunmuş daşıyıcı',none:'Daşıyıcı təyin edilməyib',waiting:'Ayrılmış yığım daşıyıcısı',target:'Növbəti fiziki hədəf',planned:'Planlanan rəf',unverified:'Təsdiqlənmiş yol mərhələsi yoxdur',hold:'Gözləmə səbəbi',status:'Hərəkət',progress:'Stansiyada xidmət',jobs:'əlaqəli tapşırıqlar',changed:'Mərhələ irəlilədi',route:'Qeydə alınmış yol',check:'Orijinal tapşırıq yoxlayıcısında əlavə məlumat var',pending:'Təyinat gözləyir',unknown:'Naməlum',cross:'Başqa anbar — yerli marşrut yoxdur',at:'yer',of:'/',},
 ru:{title:'ДВИЖЕНИЕ ГРУЗА',empty:'Нет активной транспортной задачи',job:'Исходная задача',stage:'Этап',owner:'Назначенный перевозчик',none:'Перевозчик не назначен',waiting:'Закреплённый перевозчик комплектации',target:'Следующая физическая точка',planned:'Запланированный стеллаж',unverified:'Нет подтверждённого этапа маршрута',hold:'Причина ожидания',status:'Движение',progress:'Работа на станции',jobs:'связанные задания',changed:'Этап выполнен',route:'Записанный путь',check:'Подробности в исходном инспекторе задач',pending:'Ожидание назначения',unknown:'Неизвестно',cross:'Другой склад — нет местного маршрута',at:'в',of:'из'}
};
const lang=()=>window.DocklineI18n?.getLanguage?.()||'en';const t=k=>(I[lang()]||I.en)[k]||I.en[k]||k;
const str=x=>x===null||x===undefined?'':String(x);
const coords=p=>Array.isArray(p)&&p.length>=2&&Number.isFinite(+p[0])&&Number.isFinite(+p[1])?[+p[0],+p[1]]:null;
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
let lastKey='',lastStep=null,flashUntil=0,lastScan=0,lastSig='',cached=null;
const tag=r=>r?str(r.site)+'|'+str(r.type)+'|'+str(r.id):'';
function data(ref){
 if(!ref||ref.type!=='carton')return null;
 const q=Q(),s=q?.state?.();if(!s||str(ref.site)!==str(q.currentSiteId()))return null;
 const b=s.boxes.find(b=>str(b.id)===str(ref.id));if(!b)return null;
 const related=s.jobs.filter(j=>str(j.boxId)===str(b.id)||str(j.waitingCartonId)===str(b.id));
 // Active ownership first, but never change the original job list or its order.
 const jobs=[...related].sort((a,b)=>Number(b.agentId!=null||b.waitingCarrierId!=null)-Number(a.agentId!=null||a.waitingCarrierId!=null));
 const j=jobs[0]||null,agents=s.agents||[];
 const owner=j?.agentId!=null?agents.find(a=>str(a.id)===str(j.agentId)):null;
 const reserved=j?.waitingCarrierId!=null?agents.find(a=>str(a.id)===str(j.waitingCarrierId)):null;
 let legs=[],leg=null;try{if(j)legs=q.jobLegs(j)||[];leg=legs[j.step||0]||null;}catch(_){legs=[];}
 let diagnosis=null;
 if(j){try{diagnosis=owner?D()?.worker?.(owner,j,b):D()?.job?.(j,agents,new Map(s.boxes.map(b=>[b.id,b])));}catch(_){}}
 const a=owner||reserved||null;
 const blocked=!!(a&&(a.phase==='routeBlocked'||a.routeBlocked||a.blockedPhase)) || diagnosis?.code==='noRoute';
 const congested=!!(a&&(a.trafficYield||a.trafficWait>=6));
 const delayed=blocked||congested||!!(diagnosis&&['dock','stationBusy','noOperator','allBusy','carrier','manual','blocked','traffic','noRoute','handoff'].includes(diagnosis.code));
 const point=coords(leg?.to);
 const location=b.target?.rack||b.location?.rack||null;
 const service=a?.phase==='service'&&Number.isFinite(a.service)&&a.service>0&&Number.isFinite(a.wait)?Math.max(0,Math.min(100,Math.round((1-a.wait/a.service)*100))):null;
 const dest=point?point.map((v)=>Math.round(v*10)/10).join(', '):null;
 return {ref,b,j,jobs,owner,reserved,agent:a,legs,leg,diagnosis,blocked,delayed,congested,point,location,dest,service};
}
function fingerprint(d){if(!d)return '';const {b,j,owner,reserved,agent,diagnosis,leg,jobs}=d;
 return [b.status,b.qty,b.target?.rack,b.target?.level,j?.id,j?.kind,j?.step,j?.agentId,j?.waitingCarrierId,j?.activeStage,j?.phase,jobs.map(x=>x.id).join(','),leg?.stage,leg?.to?.join(','),agent?.kind,agent?.phase,agent?.trafficWait,agent?.trafficBlocker,agent?.trafficYield?.stage,agent?.wait,agent?.service,diagnosis?.code,owner?.id,reserved?.id,lang()].join('|');}
function signature(ref){if(!ref||ref.type!=='carton'){cached=null;lastKey='';lastStep=null;return '';}
 const k=tag(ref),now=performance.now();if(k!==lastKey){lastKey=k;lastStep=null;lastScan=0;}
 // Browser frame is 60 FPS; don't repeatedly run native path checks every frame.
 if(now-lastScan<250)return lastSig;
 lastScan=now;cached=data(ref);lastSig=fingerprint(cached);
 if(cached?.j){const step=str(cached.j.id)+'|'+str(cached.j.step);if(lastStep!==null&&lastStep!==step)flashUntil=now+1800;lastStep=step;}
 else lastStep=null;
 return lastSig;
}
function item(root,key,value,cls=''){const row=el('div','dl352-row '+cls);row.append(el('span','dl352-key',key),el('strong','dl352-value',value));root.append(row);}
function decorate(panel,ref,entity,note){if(!ref||ref.type!=='carton')return;const d=data(ref);if(!d)return;
 const root=el('section','dl352-progress');root.id='dl352Progress';root.setAttribute('aria-label',t('title'));
 root.append(el('h4','dl352-heading',t('title')));
 const {b,j,jobs,owner,reserved,agent,leg,legs,diagnosis}=d;
 if(!j){root.append(el('p','dl352-empty',`${b.status||t('unknown')} · ${t('empty')}`));if(b.target?.rack)item(root,t('planned'),`${b.target.rack} · L${b.target.level} · C${b.target.column}`);}
 else {
  item(root,t('job'),`#${j.id} · ${j.kind}`);
  const validStep=Math.max(0,Number(j.step)||0),stage=leg?.stage||j.activeStage||t('unverified');
  item(root,t('stage'),(leg?`${validStep+1} ${t('of')} ${legs.length} · ${stage}`:`${t('stage')} ${validStep+1} · ${stage}`));
  let who=owner?`${owner.kind} #${owner.id}`:t('none');
  if(j.agentId!=null&&!owner)who=`#${j.agentId} · ${t('unknown')}`;
  item(root,t('owner'),who);
  if(reserved)item(root,t('waiting'),`${reserved.kind} #${reserved.id}`);
  if(j.waitingCarrierId!=null&&!reserved)item(root,t('waiting'),`#${j.waitingCarrierId} · ${t('unknown')}`);
  const target=d.dest?`${d.dest} · ${leg.stage||''}`:t('unverified');
  item(root,t('target'),target,d.blocked?'dl352-warn':'');
  if(b.target?.rack)item(root,t('planned'),`${b.target.rack} · L${b.target.level} · C${b.target.column}`);
  if(d.service!=null){const wrap=el('div','dl352-service');wrap.append(el('span','',`${t('progress')}: ${d.service}%`));const bar=el('div','dl352-bar');const fill=el('span','');fill.style.width=d.service+'%';bar.append(fill);wrap.append(bar);root.append(wrap);}
  const status=agent?.phase||j.phase|| (j.agentId==null?t('pending'):t('unknown'));
  item(root,t('status'),status);
  if(d.delayed&&diagnosis){const hold=el('div','dl352-hold');hold.append(el('strong','',t('hold')),el('p','',diagnosis.text||t('unknown')));if(diagnosis.action)hold.append(el('small','',diagnosis.action));root.append(hold);}
  if(jobs.length>1)item(root,t('jobs'),jobs.map(x=>`#${x.id} ${x.kind}`).join(' · '));
 }
 root.append(el('small','dl352-foot',t('check')));
 note.before(root);
}
function drawMap(ctx,project){const ref=V()?.current?.();if(!ref||ref.type!=='carton')return;
 const d=cached?.ref&&tag(cached.ref)===tag(ref)?cached:data(ref);if(!d||!d.j)return;
 const p=d.point&&!d.blocked?project(d.point[0]+.5,d.point[1]+.5,9):null;
 if(p){ctx.save();ctx.strokeStyle='#92e6f6';ctx.lineWidth=2;ctx.setLineDash([3,5]);ctx.beginPath();ctx.arc(p[0],p[1],11,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#a9f7ef';ctx.beginPath();ctx.arc(p[0],p[1],3,0,Math.PI*2);ctx.fill();ctx.restore();}
 const box=Q()?.boxWorld?.(d.b.id),loc=box&&Number.isFinite(box.x)&&Number.isFinite(box.y)?project(box.x,box.y,box.z||12):null;
 if(!loc)return;
 ctx.save();const pulse=performance.now()<flashUntil,color=d.blocked?'#ff987e':d.delayed?'#ffd58c':pulse?'#a4ffe6':'#9ef0be';
 ctx.fillStyle='rgba(12,26,35,.88)';const text=(d.blocked?'!':d.delayed?'…':pulse?'✓':'')+' #'+d.j.id+' · '+(d.leg?.stage||d.j.activeStage||d.j.kind);
 ctx.font='600 11px system-ui, sans-serif';const w=Math.min(210,Math.max(75,ctx.measureText(text).width+16));const left=loc[0]-w/2,top=loc[1]-36;
 ctx.fillRect(left,top,w,22);ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.strokeRect(left,top,w,22);ctx.fillStyle=color;ctx.fillText(text,left+8,top+15,w-14);ctx.restore();
}
window.DocklineV352={version:'3.5.2',signature,decorate,drawMap,inspect:(id)=>{const q=Q(),ref={site:q?.currentSiteId?.(),type:'carton',id};const d=data(ref);if(!d)return null;return {boxId:d.b.id,boxStatus:d.b.status,jobId:d.j?.id??null,jobKind:d.j?.kind??null,step:d.j?.step??null,totalLegs:d.legs.length,legStage:d.leg?.stage??null,ownerId:d.owner?.id??null,ownerKind:d.owner?.kind??null,waitingCarrierId:d.j?.waitingCarrierId??null,waitingCarrierPresent:!!d.reserved,agentPhase:d.agent?.phase??null,blocked:d.blocked,reasonCode:d.diagnosis?.code??null,target:d.point,plannedRack:d.b.target?.rack??null,relatedJobs:d.jobs.map(j=>j.id)};}};
})();

