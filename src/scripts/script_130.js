/* Dockline v3.5.6 — live, evidence-based station queue and operator shortcuts.
   Read-only inspection; no mutation of native jobs, dispatch, cargo, staffing or money.
   Native packing overlay is opened only by an explicit user click. */
(()=>{'use strict';
const Q=()=>window.DocklineQA,M=()=>window.DocklineV354,V=()=>window.DocklineV349,B=()=>window.DocklineV353,D=()=>window.DocklineDiagnostics315;
const LANG={
 en:{title:'Station queue & handoff',occupant:'Current station service',noOwner:'No verified occupying job',pending:'Waiting for this station',empty:'No native station-blocked jobs',group:'Native priority category',high:'Outbound retrieval priority',normal:'Standard dispatch category',manual:'Manual packing / QC handoff',other:'Other',stage:'Service stage',carton:'Carton',state:'Status',crew:'Station operators',crewEmpty:'No assigned operator found',select:'Inspect operator',job:'Inspect waiting job',packing:'Open native packing controls',pick:'Picking uses the assigned operator',caution:'This is a live queue snapshot, not a guaranteed next-job order. Order round-robin, reservations, quality holds and dispatch eligibility can change.',service:'Servicing',queued:'Queued',noClaim:'Occupancy no longer verified',hint:'Select a worker to use the existing on-map staff commands',noStation:'Not a verified pick/pack service station',label:'Station',close:'Collapse details'},
 de:{title:'Stationswarteschlange & Übergabe',occupant:'Aktueller Stationsauftrag',noOwner:'Kein bestätigter aktiver Auftrag',pending:'Warten auf diese Station',empty:'Keine bestätigten stationsblockierten Aufträge',group:'Native Prioritätskategorie',high:'Vorrang Versandentnahme',normal:'Normale Einsatzkategorie',manual:'Manuelle Verpackung / QC-Übergabe',other:'Andere',stage:'Bearbeitungsphase',carton:'Karton',state:'Status',crew:'Stationspersonal',crewEmpty:'Kein zugewiesener Bediener',select:'Bediener prüfen',job:'Wartenden Auftrag prüfen',packing:'Native Packsteuerung öffnen',pick:'Kommissionierung läuft über zugewiesenen Bediener',caution:'Aktueller Wartestatus, keine feste Reihenfolge. Rotation, Reservierungen und Verfügbarkeit können sich ändern.',service:'Bearbeitung',queued:'Wartend',noClaim:'Belegung nicht mehr bestätigt',hint:'Bediener wählen für Personalaktionen direkt auf der Karte',noStation:'Keine bestätigte Kommissionier-/Packstation',label:'Station',close:'Details einklappen'},
 pl:{title:'Kolejka stacji i przekazanie',occupant:'Aktualne zlecenie stacji',noOwner:'Brak potwierdzonego zlecenia',pending:'Czekające na tę stację',empty:'Brak potwierdzonych zadań zablokowanych przez stację',group:'Systemowa kategoria priorytetu',high:'Priorytet pobrania do wysyłki',normal:'Standardowa kategoria',manual:'Ręczne pakowanie / przekazanie QC',other:'Inne',stage:'Etap obsługi',carton:'Karton',state:'Stan',crew:'Operatorzy stacji',crewEmpty:'Brak przypisanego operatora',select:'Sprawdź operatora',job:'Sprawdź zadanie',packing:'Otwórz oryginalne pakowanie',pick:'Kompletacja używa przypisanego operatora',caution:'Migawka kolejki, nie gwarantowana kolejność. Rotacja zamówień i dostępność mogą się zmieniać.',service:'Obsługa',queued:'Oczekuje',noClaim:'Nie potwierdzono zajętości',hint:'Wybierz operatora, by użyć poleceń na mapie',noStation:'Niepotwierdzona stacja kompletacji/pakowania',label:'Stacja',close:'Zwiń szczegóły'},
 az:{title:'Stansiya növbəsi və təhvil',occupant:'Hazırkı stansiya işi',noOwner:'Təsdiqlənmiş aktiv iş yoxdur',pending:'Bu stansiyanı gözləyənlər',empty:'Stansiyaya görə gözləyən təsdiqli iş yoxdur',group:'Sistemin prioritet kateqoriyası',high:'Göndəriş üçün toplama prioriteti',normal:'Standart təyinat kateqoriyası',manual:'Əllə qablaşdırma / QC təhvili',other:'Digər',stage:'Xidmət mərhələsi',carton:'Qutu',state:'Vəziyyət',crew:'Stansiya işçiləri',crewEmpty:'Təyin edilmiş işçi yoxdur',select:'İşçini yoxla',job:'Gözləyən işi yoxla',packing:'Orijinal qablaşdırma idarəsi',pick:'Toplama təyin edilmiş işçi ilə işləyir',caution:'Bu canlı növbə görüntüsüdür, zəmanətli sıra deyil. Sifariş rotasiyası və uyğunluq dəyişə bilər.',service:'İcrada',queued:'Gözləyir',noClaim:'Məşğulluq artıq təsdiqlənmir',hint:'Xəritədə kadr əmrləri üçün işçini seçin',noStation:'Təsdiqlənmiş toplama/qablaşdırma stansiyası deyil',label:'Stansiya',close:'Detalları bağla'},
 ru:{title:'Очередь станции и передача',occupant:'Текущая работа станции',noOwner:'Нет подтверждённого задания',pending:'Ожидают эту станцию',empty:'Нет подтверждённых задач с блокировкой станции',group:'Штатная категория приоритета',high:'Приоритет отбора на отгрузку',normal:'Обычная категория',manual:'Ручная упаковка / передача QC',other:'Другое',stage:'Этап работы',carton:'Коробка',state:'Статус',crew:'Операторы станции',crewEmpty:'Нет назначенного оператора',select:'Проверить оператора',job:'Проверить задание',packing:'Открыть штатную упаковку',pick:'Комплектация через назначенного оператора',caution:'Это текущий снимок, не гарантированный порядок. Ротация заказов и доступность могут меняться.',service:'В работе',queued:'Ожидание',noClaim:'Занятость больше не подтверждена',hint:'Выберите работника для команд прямо на карте',noStation:'Нет подтверждённой станции сборки/упаковки',label:'Станция',close:'Свернуть детали'}
};
const language=()=>{const l=window.DocklineI18n?.getLanguage?.()||'en';return LANG[l]?l:'en';};
const tr=k=>LANG[language()][k]||LANG.en[k]||k;
const eq=(a,b)=>String(a)===String(b);
const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=String(text);return e;};
const button=(parent,act,text,id)=>{const el=node('button','dl356-btn',text);el.type='button';el.dataset.dl356=act;if(id!==undefined)el.dataset.targetId=String(id);parent.append(el);return el;};
let selected='',site=null,signature='',last=0,lastLanguage='',lastSnapshot=null;
function nativeStation(){const siteNow=Q()?.currentSiteId?.(),panel=document.getElementById('dl354Panel'),m=M()?.state?.();
 if(!panel||panel.hidden||!m?.selectedId?.startsWith('station:'))return null;
 const entry=M()?.inspect?.(m.selectedId),s=Q()?.state?.();if(!entry||entry.type!=='station'||!s||!Array.isArray(entry.position))return null;
 const [x,y]=entry.position,key=`${x},${y}`,kind=s.grid?.[y]?.[x];if(!['pick','pack'].includes(kind))return null;
 const agents=new Map((s.agents||[]).map(a=>[String(a.id),a]));const boxes=new Map((s.boxes||[]).map(b=>[b.id,b]));
 const claims=[];
 for(const j of s.jobs||[]){if(j.agentId==null||j.activeStation!==key||j.activeStage==null)continue;
  const a=agents.get(String(j.agentId));if(!a||!eq(a.work,j.id))continue;
  let leg;try{leg=Q().jobLegs(j)?.[j.step||0];}catch(_){};
  if(!leg||leg.stationKey!==key||leg.stage!==j.activeStage)continue;
  claims.push({job:j,agent:a,stage:j.activeStage});
 }
 if(!claims.length)return null; // never infer station occupancy from a stored assignment alone
 const waiting=[];
 for(const j of s.jobs||[]){if(j.agentId!=null||claims.some(c=>eq(c.job.id,j.id)))continue;
  let leg;try{leg=Q().jobLegs(j)?.[j.step||0];}catch(_){};
  if(!leg||leg.stationKey!==key||!claims.some(c=>c.stage===leg.stage))continue;
  const diagnosis=D()?.job?.(j,s.agents,boxes);
  if(diagnosis?.code!=='stationBusy')continue; // exclude carrier, operator, QC and unrelated holds
  const rank=j.kind==='retrieve'?2:7; // same category used by native assignTasks; round robin is NOT modeled
  waiting.push({job:j,stage:leg.stage,priority:rank,diagnosis:diagnosis.code});
 }
 waiting.sort((a,b)=>a.priority-b.priority||a.job.id-b.job.id);
 const crew=(s.agents||[]).filter(a=>a.stationKey===key&&['picker','packer','pickArm','packbot','packMachine'].includes(a.kind));
 return {key,kind,site:siteNow,claims,waiting,crew,panel,id:m.selectedId};
}
function tag(parent,label,text){const r=node('div','dl356-line');r.append(node('span','',label),node('strong','',text));parent.append(r);}
function build(v){const root=node('details','dl356-station');root.id='dl356Station';root.open=!window.matchMedia?.('(max-width:720px)')?.matches;
 root.append(node('summary','',`${tr('title')} · ${v.claims.length} ${tr('service')} · ${v.waiting.length} ${tr('queued')}`));
 const body=node('div','dl356-body');tag(body,tr('label'),`${v.kind==='pick'?'PICK':'PACK'} · ${v.key}`);
 body.append(node('h5','',tr('occupant')));
 for(const c of v.claims){const line=node('div','dl356-entry');line.append(node('strong','',`#${c.job.id} · ${c.job.kind} · ${c.stage}`));line.append(node('span','',`${c.agent.kind} #${c.agent.id} · ${tr('carton')} #${c.job.boxId??'—'}`));
  button(line,'owner',`${tr('select')} #${c.agent.id}`,c.agent.id);body.append(line);
 }
 body.append(node('h5','',`${tr('pending')} · ${v.waiting.length}`));
 if(!v.waiting.length)body.append(node('p','dl356-empty',tr('empty')));
 for(const w of v.waiting){const box=node('div','dl356-entry');box.append(node('strong','',`#${w.job.id} · ${w.job.kind} · ${w.stage}`));box.append(node('span','',`${tr('group')}: ${tr(w.priority===2?'high':'normal')} · ${tr('carton')} #${w.job.boxId??'—'}`));button(box,'job',`${tr('job')} #${w.job.id}`,w.job.id);body.append(box);}
 body.append(node('h5','',`${tr('crew')} · ${v.crew.length}`));
 if(!v.crew.length)body.append(node('p','dl356-empty',tr('crewEmpty')));
 const personnel=node('div','dl356-crew');for(const a of v.crew)button(personnel,'owner',`${a.kind} #${a.id}`,a.id);body.append(personnel);
 if(v.kind==='pack'&&window.DocklinePackingUI257?.open){const controls=node('div','dl356-crew');button(controls,'packing',tr('packing'));body.append(controls);}else if(v.kind==='pick')body.append(node('p','dl356-empty',tr('pick')));
 body.append(node('p','dl356-note',tr('hint')),node('small','dl356-note',tr('caution')));
 root.append(body);return root;
}
function update(force=false){const now=performance.now();if(!force&&now-last<400)return;last=now;
 const currentSite=Q()?.currentSiteId?.();if(site!==currentSite){site=currentSite;signature='';document.getElementById('dl356Station')?.remove();}
 const v=nativeStation();if(!v){document.getElementById('dl356Station')?.remove();signature='';lastSnapshot=null;return;}
 const sig=JSON.stringify([v.site,v.id,language(),v.claims.map(c=>[c.job.id,c.agent.id,c.stage,c.job.step,c.agent.work]),v.waiting.map(w=>[w.job.id,w.job.step,w.priority,w.stage]),v.crew.map(a=>[a.id,a.kind,a.work,a.stationKey])]);
 const old=document.getElementById('dl356Station');if(sig===signature&&old&&old.closest('#dl354Panel')===v.panel)return;
 const wasOpen=old?old.open:!window.matchMedia?.('(max-width:720px)')?.matches;old?.remove();const view=build(v);view.open=wasOpen;
 (v.panel.querySelector('#dl355Guide')||v.panel.querySelector('h4')||v.panel.firstChild)?.after(view);
 signature=sig;
 lastSnapshot={station:v.key,kind:v.kind,site:v.site,occupying:v.claims.map(c=>({jobId:c.job.id,agentId:c.agent.id,stage:c.stage})),waiting:v.waiting.map(w=>({jobId:w.job.id,priorityCategory:w.priority===2?'outbound-retrieve':'standard',stage:w.stage})),operators:v.crew.map(a=>a.id)};
}
function click(e){const b=e.target.closest?.('[data-dl356]');if(!b)return;
 e.stopPropagation();e.preventDefault();const v=nativeStation();if(!v)return;
 const act=b.dataset.dl356,id=b.dataset.targetId;
 if(act==='owner'){
  const found=[...v.claims.map(c=>c.agent),...v.crew].find(a=>eq(a.id,id));if(!found)return;
  V()?.select?.('agent',found.id);v.panel.hidden=true;
 }else if(act==='job'){
  if(!v.waiting.some(w=>eq(w.job.id,id)))return;
  // Recheck the native job diagnostic at action time; stale queue links do nothing.
  if(B()?.inspect?.(Number(id))?.reasonCode==='stationBusy'){v.panel.hidden=true;B()?.openJob?.(Number(id));}
 }else if(act==='packing'&&v.kind==='pack')window.DocklinePackingUI257?.open?.();
}
function init(){const scene=document.getElementById('scene');if(!scene)return;
 scene.addEventListener('click',click);document.getElementById('saveFile')?.addEventListener('change',()=>{signature='';lastSnapshot=null;document.getElementById('dl356Station')?.remove();},{capture:true});
 setInterval(update,500);update(true);
}
window.DocklineV356={version:'3.5.6',update,snapshot:()=>lastSnapshot?structuredClone(lastSnapshot):null,state:()=>({site,visible:!!document.getElementById('dl356Station'),station:lastSnapshot?.station??null})};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
