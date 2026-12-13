/* Dockline 3.6.3 — maintenance intelligence over existing native records. */
(()=>{'use strict';
const TYPES=new Set(['sort','pack','conveyor','charge']);
const ROBOTS=new Set(['agv','lift','packbot','packMachine','pickArm','forklift']);
const valid=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
const rank={failed:0,repairing:1,due:2,watch:3,unknown:4,healthy:5};
const current=(s,type,pos)=>{const a=String(pos).split(',').map(Number);return a.length===2&&a.every(Number.isInteger)&&s.grid?.[a[1]]?.[a[0]]===type;};
function snapshot(s){
 const units=s.equipment229?.units||{},plans=s.maintenancePlan238?.plans||{},jobs=Array.isArray(s.warehouseTechnicians230?.jobs)?s.warehouseTechnicians230.jobs:[];
 const maintenance=s.maintenance?.version===1?s.maintenance:null;
 const incidents=Array.isArray(maintenance?.incidents)?maintenance.incidents.filter(i=>i.status!=='resolved'):[];
 const assets=[],devices=new Map();
 for(let y=0;y<(s.grid?.length||0);y++)for(let x=0;x<s.grid[y].length;x++){
  const type=s.grid[y][x];if(!TYPES.has(type))continue;
  const pos=x+','+y,key=type+':'+pos,u=units[key],serial=u?.serial||1;
  const job=u?jobs.find(j=>j.key===key&&(j.serial||1)===serial):null;
  const p=plans[key],plan=u&&p&&(p.serial||1)===serial&&!['done','cancelled','stale'].includes(p.status)?p:null;
  const wear=valid(u?.wear)?u.wear:null;
  const incident=type==='conveyor'?incidents.find(i=>i.key===key&&i.kind==='conveyor'):null;
  const status=incident?.status==='repairing'||u?.technician230||u?.repairUntil!=null?'repairing':u?.fault||incident?'failed':wear===null?'unknown':wear>=55?'due':wear>=38?'watch':'healthy';
  const row={key,type,pos,kind:'equipment',status,wear,condition:valid(maintenance?.assets?.[key]?.condition)?maintenance.assets[key].condition:null,
    downtime:valid(u?.downSeconds)?u.downSeconds:null,incidentId:incident?.id??null,incidentReason:incident?.reason??null,incidentDowntime:valid(incident?.downtime)?incident.downtime:null,
    job:job?{id:job.id,stage:job.stage,blocked:job.blocked||'',kind:job.kind}:null,plan:plan?{status:plan.status,reason:plan.lastReason||''}:null};
  assets.push(row);devices.set(key,row);
 }
 for(const a of s.agents||[]){
  if(!ROBOTS.has(a.kind))continue;
  const key='robot:'+a.id,asset=maintenance?.assets?.[key],condition=valid(asset?.condition)?asset.condition:null;
  const incident=incidents.find(i=>i.kind==='robot'&&i.key===key);
  const status=incident?incident.status==='repairing'?'repairing':'failed':condition===null?'unknown':condition<=65?'due':condition<=80?'watch':'healthy';
  assets.push({key,type:a.kind,kind:'robot',agentId:a.id,pos:valid(a.x)&&valid(a.y)?a.x.toFixed(1)+','+a.y.toFixed(1):null,status,condition,wear:null,downtime:null,incidentId:incident?.id??null,incidentReason:incident?.reason??null,incidentDowntime:valid(incident?.downtime)?incident.downtime:null,job:null,plan:null});
 }
 // Separate wear and incident counters describe different native systems.
 // Do not add them together or invent asset uptime from incomplete history.
 const counts={failed:0,repairing:0,due:0,watch:0,unknown:0,healthy:0};
 for(const a of assets)counts[a.status]++;
 assets.sort((a,b)=>rank[a.status]-rank[b.status]||Number(!!a.plan)-Number(!!b.plan)||(b.wear??(b.condition==null?0:100-b.condition))-(a.wear??(a.condition==null?0:100-a.condition))||a.key.localeCompare(b.key));
 return {assets,counts,total:assets.length,planned:assets.filter(a=>a.plan).length,queued:assets.filter(a=>a.job?.stage==='queued').length};
}
const L={
en:['Maintenance intelligence','Failed','Repairing','Due','Watch','Unknown','Healthy','Planned','Queued','Wear','Robot/incident condition','Equipment downtime (s)','Open incident downtime (s)','Plan preventive service','Focus asset','Open native equipment controls','Open native planner','No assets match','All','Priority only','Service request','Native service request failed','Selected warehouse · separate native health models · robot due ≤65%, watch ≤80% (advisory). No automatic spending or new failure rules.'],
de:['Wartungsanalyse','Defekt','In Reparatur','Fällig','Beobachten','Unbekannt','Gut','Geplant','Warteschlange','Verschleiß','Roboter-/Störungszustand','Gerätestillstand (s)','Offene Störung (s)','Wartung planen','Objekt fokussieren','Gerätesteuerung öffnen','Wartungsplaner öffnen','Keine passenden Geräte','Alle','Nur Prioritäten','Wartungsanfrage','Wartungsanfrage fehlgeschlagen','Gewähltes Lager · getrennte Zustandsmodelle · Roboter fällig ≤65%, beobachten ≤80% (Hinweis). Keine automatischen Ausgaben.'],
pl:['Analiza utrzymania','Awaria','Naprawa','Wymaga serwisu','Obserwuj','Nieznany','Sprawny','Zaplanowane','W kolejce','Zużycie','Stan robota/incydentu','Przestój urządzenia (s)','Przestój incydentu (s)','Zaplanuj serwis','Pokaż obiekt','Otwórz urządzenia','Otwórz planer','Brak pasujących urządzeń','Wszystkie','Tylko priorytety','Zlecenie serwisu','Zlecenie nieudane','Wybrany magazyn · oddzielne modele · robot: serwis ≤65%, obserwuj ≤80% (wskazówka). Bez automatycznych wydatków.'],
az:['Texniki xidmət analitikası','Nasaz','Təmirdə','Xidmət vaxtı','İzləmə','Naməlum','Sağlam','Planlanıb','Növbədə','Aşınma','Robot/hadisə vəziyyəti','Avadanlıq dayanması (san.)','Açıq hadisə dayanması (san.)','Profilaktik xidmət planla','Obyektə fokuslan','Avadanlıq idarəetməsi','Planlayıcını aç','Uyğun avadanlıq yoxdur','Hamısı','Yalnız prioritetlər','Xidmət sorğusu','Xidmət sorğusu uğursuz','Seçilmiş anbar · ayrı vəziyyət modelləri · robot: xidmət ≤65%, izləmə ≤80% (tövsiyə). Avtomatik xərc yoxdur.'],
ru:['Аналитика обслуживания','Неисправно','Ремонт','Требует ТО','Наблюдение','Неизвестно','Исправно','Запланировано','В очереди','Износ','Состояние робота/инцидента','Простой оборудования (с)','Простой инцидента (с)','Запланировать ТО','Фокус на объекте','Открыть оборудование','Открыть планировщик','Нет подходящих объектов','Все','Только приоритетные','Запрос ТО','Запрос ТО не выполнен','Выбранный склад · отдельные модели состояния · робот: ТО ≤65%, наблюдение ≤80% (рекомендация). Без автоматических расходов.']
};
let root,summary,body,filter,notice,controls,last='',latest=null,site=null,priority=true;
const words=()=>L[window.DocklineI18n?.getLanguage?.()]||L.en;
const node=(tag,text)=>{const e=document.createElement(tag);if(text!=null)e.textContent=String(text);return e;};
function button(label,fn){const b=node('button',label);b.type='button';b.addEventListener('click',fn);return b;}
function openNative(id,bodyId){const b=document.getElementById(id),p=document.getElementById(bodyId);if(!b||!p)return;if(p.hidden)b.click();b.scrollIntoView?.({block:'nearest'});}
function liveRow(key,expectedSite){const q=window.DocklineQA;if(String(q?.currentSiteId?.())!==expectedSite)return null;return snapshot(q.state()).assets.find(a=>a.key===key);}
function request(row,expectedSite){const a=liveRow(row.key,expectedSite);if(!a||a.kind!=='equipment'||!['due','watch'].includes(a.status)||a.plan||a.job||!(a.wear>=1))return;
 const result=window.DocklinePredict238?.planService?.(a.type,a.pos,{confirm:true});
 notice.textContent=words()[result?.ok?20:21]+(result?.reason?' · '+result.reason:'');last='';tick();}
function tick(){
 if(!root||document.hidden)return;
 const q=window.DocklineQA,s=q?.state?.();if(!s)return;
 const nextSite=String(q.currentSiteId());if(nextSite!==site){site=nextSite;notice.textContent='';last='';}
 const t=words();summary.textContent=t[0];filter.textContent=priority?t[18]:t[19];
 if(!root.open)return;
 latest=snapshot(s);const v=latest,expectedSite=site;
 const rows=v.assets.filter(a=>!priority||['failed','repairing','due','watch'].includes(a.status));
 const sig=JSON.stringify([site,t[0],priority,v]);if(sig===last)return;last=sig;
 body.replaceChildren();
 const states=['failed','repairing','due','watch','unknown','healthy'];
 body.append(node('p',states.map((k,i)=>t[i+1]+': '+v.counts[k]).join(' · ')),node('p',t[7]+': '+v.planned+' · '+t[8]+': '+v.queued));
 if(!rows.length)body.append(node('p',t[17]));
 for(const a of rows.slice(0,40)){
  const card=node('article');card.className='dl229-item';
  card.append(node('strong',a.type+' '+(a.kind==='robot'?'#'+a.agentId:a.pos)+' · '+t[rank[a.status]+1]));
  const stats=[];if(a.wear!=null)stats.push(t[9]+': '+a.wear.toFixed(1)+'%');if(a.condition!=null)stats.push(t[10]+': '+a.condition.toFixed(1)+'%');if(a.downtime!=null)stats.push(t[11]+': '+Math.round(a.downtime));if(a.incidentDowntime!=null)stats.push(t[12]+': '+Math.round(a.incidentDowntime));
  if(a.job)stats.push('#'+a.job.id+' · '+a.job.stage+(a.job.blocked?' · '+a.job.blocked:''));if(a.plan)stats.push(t[7]+' · '+a.plan.status+(a.plan.reason?' · '+a.plan.reason:''));
  if(a.incidentReason)stats.push(a.incidentReason);
  card.append(node('small',stats.join(' · ')));
  const actions=node('div');actions.className='dl229-actions';
  if(a.pos)actions.append(button(t[14],()=>{const r=liveRow(a.key,expectedSite);if(r?.pos){const p=r.pos.split(',').map(Number);window.DocklineQA?.focusAt?.(...p,1.2);}}));
  if(a.kind==='equipment'&&['due','watch'].includes(a.status)&&!a.plan&&!a.job&&a.wear>=1)actions.append(button(t[13],()=>request(a,expectedSite)));
  card.append(actions);body.append(card);
 }
 if(rows.length>40)body.append(node('small','40 / '+rows.length));
 body.append(node('small',t[22]));
}
function init(){
 const host=document.getElementById('dl229Equipment');if(!host||document.getElementById('dl363Maintenance'))return;
 root=node('details');root.id='dl363Maintenance';root.className='dl229-panel';summary=node('summary',words()[0]);summary.style.cursor='pointer';
 controls=node('div');controls.className='dl229-actions';filter=button(words()[18],()=>{priority=!priority;last='';tick();});
 controls.append(filter,button(words()[15],()=>openNative('dl229Toggle','dl229Body')),button(words()[16],()=>openNative('dl238Toggle','dl238Body')));
 notice=node('p');notice.setAttribute('role','status');body=node('div');root.append(summary,controls,notice,body);host.before(root);
 root.addEventListener('toggle',()=>{last='';tick();});
 document.addEventListener('dockline:languagechanged',()=>{last='';controls.children[1].textContent=words()[15];controls.children[2].textContent=words()[16];tick();});
 document.getElementById('saveFile')?.addEventListener('change',()=>{latest=null;last='';notice.textContent='';},{capture:true});
 setInterval(tick,1200);tick();
}
window.DocklineV363={version:'3.6.3',snapshotState:snapshot,snapshot:()=>latest?JSON.parse(JSON.stringify(latest)):null};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
