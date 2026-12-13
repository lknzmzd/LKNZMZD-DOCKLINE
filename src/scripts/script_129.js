
/* Dockline v3.5.5 — contextual guidance using native, read-only traffic evidence.
 * Never calls requestTrafficYield, writes agent routes, reserves bays or changes jobs/money.
 * Passing-bay candidate comes from the ORIGINAL trafficPassingBay() and is advisory only. */
(()=>{'use strict';
const Q=()=>window.DocklineQA,T=()=>window.DocklineV354,V=()=>window.DocklineV349,B=()=>window.DocklineV353;
const LANG={
 en:{title:'Traffic recovery guidance',direction:'Next planned tile',right:'Native priority',first:'Lower-ID robot normally has right-of-way',later:'Yield request deferred until wait reaches 6s',ready:'Native yield can be considered when a bay exists',idle:'Idle blocker can yield if a bay exists',yielding:'Native give-way',stage:'Stage',bay:'Passing-bay candidate',none:'No currently eligible passing bay was found',check:'Candidate may change as traffic or reservations move',steps:'Native turnout route',auto:'The native traffic controller decides when to reroute or request a yield; this panel never moves agents.',construct:'Open construction',focusBay:'Focus candidate',focusWait:'Focus waiting robot',inspect:'Inspect job',reason:'What to try',build:'If it remains blocked, inspect the road layout and consider a reachable side road or turnout.',ongoing:'The original agent is moving or parked as part of a native give-way.',noRoute:'No current planned tile recorded',noData:'This obstruction no longer has verified native evidence',waiting:'Wait state',queued:'Native wait',info:'Read-only current-state evidence; no forced release, reroute or money changes'},
 de:{title:'Hilfe bei Verkehrsblockade',direction:'Nächstes geplantes Feld',right:'Native Vorfahrt',first:'Roboter mit niedrigerer ID hat normalerweise Vorfahrt',later:'Ausweichanfrage erst nach 6 s Wartezeit',ready:'Native Ausweichanfrage möglich, wenn eine Bucht existiert',idle:'Freier Blockierer kann bei freier Bucht ausweichen',yielding:'Natives Ausweichen',stage:'Phase',bay:'Mögliche Ausweichbucht',none:'Keine aktuell geeignete Ausweichbucht gefunden',check:'Die Bucht kann sich bei Verkehr oder Reservierungen ändern',steps:'Originalweg zur Bucht',auto:'Die native Steuerung entscheidet über Umwege oder Ausweichen; hier werden keine Agenten bewegt.',construct:'Bauen öffnen',focusBay:'Bucht fokussieren',focusWait:'Wartenden Roboter fokussieren',inspect:'Auftrag prüfen',reason:'Mögliche Abhilfe',build:'Bei anhaltender Blockade die Straße prüfen und einen erreichbaren Seitenweg erwägen.',ongoing:'Originalagent bewegt sich oder wartet im Ausweichvorgang.',noRoute:'Kein geplanter nächster Wegpunkt',noData:'Keine bestätigte aktive Verkehrsblockade',waiting:'Wartezustand',queued:'Wartezeit',info:'Nur aktuelle Anzeigedaten; keine erzwungene Freigabe oder Umleitung'},
 pl:{title:'Wskazówki przy blokadzie',direction:'Następne planowane pole',right:'Pierwszeństwo systemowe',first:'Robot z niższym ID ma zwykle pierwszeństwo',later:'Prośba o ustąpienie po 6 s oczekiwania',ready:'System może poprosić o ustąpienie, jeśli jest zatoka',idle:'Bezczynny robot może ustąpić, jeśli jest zatoka',yielding:'Systemowe ustąpienie',stage:'Etap',bay:'Możliwa zatoka mijania',none:'Brak obecnie odpowiedniej zatoki mijania',check:'Dostępność zatoki może się zmienić wraz z ruchem',steps:'Oryginalna trasa do zatoki',auto:'System sam podejmuje decyzje o objeździe; panel nie porusza robotów.',construct:'Otwórz budowę',focusBay:'Pokaż zatokę',focusWait:'Pokaż oczekującego',inspect:'Sprawdź zadanie',reason:'Co sprawdzić',build:'Przy długim zatorze sprawdź drogi i możliwą boczną zatokę.',ongoing:'Robot ustępuje lub czeka zgodnie z istniejącym protokołem.',noRoute:'Brak następnego punktu trasy',noData:'Brak potwierdzonych danych o blokadzie',waiting:'Czas oczekiwania',queued:'Oczekiwanie',info:'Tylko odczyt; bez wymuszania tras, zwolnień i wydatków'},
 az:{title:'Hərəkət maneəsinə kömək',direction:'Növbəti planlaşdırılmış xana',right:'Sistem üstünlüyü',first:'Adətən ID-si kiçik robot üstünlük qazanır',later:'Yol vermə sorğusu 6 san gözləmədən sonra mümkündür',ready:'Uyğun yol varsa sistem yol vermə istəyə bilər',idle:'Boş robot uyğun yer varsa yol verə bilər',yielding:'Sistemin yol vermə prosesi',stage:'Mərhələ',bay:'Mümkün yan keçid yeri',none:'Hazırda uyğun yan keçid tapılmadı',check:'Hərəkət və rezervlər dəyişdikcə uyğunluq dəyişə bilər',steps:'Orijinal yan keçid marşrutu',auto:'Yenidən marşrut və yol verməni oyun özü idarə edir; panel robotu hərəkət etdirmir.',construct:'Tikintini aç',focusBay:'Yan keçidə bax',focusWait:'Gözləyən robotu göstər',inspect:'Tapşırığı yoxla',reason:'Nə yoxlamalı',build:'Maneə davam edirsə yolun quruluşunu və mümkün yan yolu yoxlayın.',ongoing:'Robot sistemin yol vermə rejimində hərəkət edir və ya gözləyir.',noRoute:'Planlaşdırılmış növbəti xana yoxdur',noData:'Aktiv maneə sübutu artıq yoxdur',waiting:'Gözləmə',queued:'Sistemdə gözləmə',info:'Yalnız baxış; məcburi sərbəst buraxma və ya marşrut dəyişikliyi yoxdur'},
 ru:{title:'Помощь при заторе',direction:'Следующая клетка маршрута',right:'Системный приоритет',first:'Робот с меньшим ID обычно имеет приоритет',later:'Запрос уступить путь возможен после 6 с ожидания',ready:'Система может запросить уступку при наличии кармана',idle:'Свободный робот может уступить, если есть карман',yielding:'Штатное уступление пути',stage:'Этап',bay:'Возможный карман для разъезда',none:'Нет доступного кармана для разъезда',check:'Доступность может измениться с движением и резервами',steps:'Штатный маршрут к карману',auto:'Штатный алгоритм решает вопрос объезда и уступки; панель не двигает роботов.',construct:'Открыть стройку',focusBay:'Показать карман',focusWait:'Показать ожидающего',inspect:'Проверить задачу',reason:'Что проверить',build:'Если затор сохраняется, проверьте дороги и боковой объезд.',ongoing:'Робот движется или ждёт по штатному протоколу уступки.',noRoute:'Нет следующей клетки маршрута',noData:'Нет подтверждённых данных о блокировке',waiting:'Ожидание',queued:'Время ожидания',info:'Только просмотр: без принудительного освобождения и изменения маршрутов'}
};
const lang=()=>{const x=window.DocklineI18n?.getLanguage?.()||'en';return LANG[x]?x:'en';};
const t=k=>LANG[lang()][k]||LANG.en[k];
const coord=x=>Array.isArray(x)&&x.length===2&&x.every(Number.isFinite)?x.join(', '):'—';
const node=(tag,cls,value)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(value!==undefined)e.textContent=String(value);return e;};
let stamp='',lastAt=0,lastSite=null;
function find(){const s=Q()?.state?.(),id=T()?.state?.().selectedId,selection=id&&T()?.inspect?.(id);
 if(!s||!selection||!['traffic','yield'].includes(selection.type))return null;
 const agents=s.agents||[],a=agents.find(x=>String(x.id)===String(selection.waitingAgentId)),b=agents.find(x=>String(x.id)===String(selection.blockerId));
 if(!a||!b)return null;
 // Only retain the relationship if the original v3.5.4 verifier still confirms it.
 const y=selection.type==='yield'?a.trafficYield:null;
 if(selection.type==='yield'&&String(y?.forId)!==String(b.id))return null;
 if(selection.type==='traffic'&&(String(a.trafficBlocker)!==String(b.id)||!(a.trafficWait>0)))return null;
 let candidate=null;
 if(selection.type==='traffic'&&['agv','lift'].includes(a.kind)&&['agv','lift'].includes(b.kind)){
  try{const result=Q()?.trafficPassingBay?.(b,a);if(Array.isArray(result?.parking)&&Array.isArray(result?.route))candidate=result;}catch(_){candidate=null;}
 }
 const direction=Array.isArray(a.route)&&a.route.length?a.route[0]:a.trafficTile;
 const waiting=+a.trafficWait||0;
 const priority=selection.type==='yield'?'ongoing':!b.work?'idle':a.id>b.id&&waiting<6?'later':a.id<b.id?'first':'ready';
 return {id,selection,a,b,candidate,y,direction,waiting,priority,site:Q()?.currentSiteId?.()};
}
function row(parent,label,value){const r=node('div','dl355-row');r.append(node('span','',label),node('strong','',value));parent.append(r);}
function button(parent,action,label){const b=node('button','dl355-btn',label);b.type='button';b.dataset.dl355=action;parent.append(b);}
function guide(value){const details=document.createElement('details');details.id='dl355Guide';details.className='dl355-guide';details.open=true;
 const compact=window.matchMedia?.('(max-width:720px)')?.matches;const short=compact?(' · '+(Array.isArray(value.direction)?coord(value.direction):'—')+(value.candidate?' → '+coord(value.candidate.parking):'')):'';const summary=node('summary','',t('title')+short);details.append(summary);
 const body=node('div','dl355-body');
 if(value.selection.type==='yield'){
  row(body,t('stage'),value.y?.stage||'—');
  row(body,t('bay'),coord(value.y?.parking));
  body.append(node('p','dl355-hint',t('ongoing')));
 }else{
  row(body,t('direction'),Array.isArray(value.direction)?coord(value.direction):t('noRoute'));
  row(body,t('waiting'),`${value.waiting.toFixed(1)} s`);
  row(body,t('right'),t(value.priority));
  if(value.candidate){row(body,t('bay'),coord(value.candidate.parking));row(body,t('steps'),String(value.candidate.route.length));body.append(node('p','dl355-hint',t('check')));}
  else{body.append(node('p','dl355-hint',t('none')));body.append(node('p','dl355-hint',t('build')));}
 }
 const buttons=node('div','dl355-actions');
 button(buttons,'focusWait',t('focusWait'));
 if(value.candidate||Array.isArray(value.y?.parking))button(buttons,'focusBay',t('focusBay'));
 if(value.selection.jobId!=null&&['blocked','traffic','noRoute','stationBusy','noOperator','allBusy','dock','handoff','carrier','workerOff','missingBox','missingJob','manual'].includes(B()?.inspect?.(value.selection.jobId)?.reasonCode))button(buttons,'inspect',t('inspect'));
 if(value.selection.type==='traffic'&&!value.candidate)button(buttons,'construct',t('construct'));
 body.append(buttons,node('small','dl355-foot',t('info')));details.append(body);return details;
}
function update(force=false){const now=performance.now();if(!force&&now-lastAt<850)return;lastAt=now;
 const panel=document.getElementById('dl354Panel'),site=Q()?.currentSiteId?.();if(lastSite!==site){lastSite=site;stamp='';}
 if(!panel||panel.hidden){panel?.querySelector('#dl355Guide')?.remove();stamp='';return;}
 const v=find();if(!v){panel.querySelector('#dl355Guide')?.remove();stamp='';return;}
 const sig=[v.id,lang(),v.a.id,v.b.id,v.a.work,v.b.work,v.a.phase,v.a.x,v.a.y,v.b.x,v.b.y,v.direction?.join(','),v.waiting.toFixed(1),v.priority,v.candidate?.parking?.join(','),v.candidate?.route?.length,v.y?.stage,v.y?.parking?.join(','),v.selection.jobId].join('|');
 if(sig===stamp&&panel.querySelector('#dl355Guide'))return;stamp=sig;
 const old=panel.querySelector('#dl355Guide'),wasOpen=old?old.open:!window.matchMedia?.('(max-width:720px)')?.matches;old?.remove();
 const g=guide(v);g.open=wasOpen;(panel.querySelector('h4')||panel.firstChild)?.after(g);
}
function act(event){const b=event.target.closest?.('[data-dl355]');if(!b)return;
 event.preventDefault();event.stopPropagation();const v=find();if(!v)return;
 if(b.dataset.dl355==='focusWait')Q()?.focusAt?.(v.a.x,v.a.y,1.2);
 else if(b.dataset.dl355==='focusBay'){
  const p=v.candidate?.parking||v.y?.parking;if(p)Q()?.focusAt?.(p[0],p[1],1.2);
 }else if(b.dataset.dl355==='inspect')B()?.openJob?.(v.selection.jobId);
 else if(b.dataset.dl355==='construct'){
  // The original Build button opens the native, reversible construction drawer.
  document.getElementById('dl348Build')?.click();
 }
}
function init(){const scene=document.getElementById('scene');if(!scene)return;scene.addEventListener('click',act);
 document.getElementById('saveFile')?.addEventListener('change',()=>{stamp='';document.getElementById('dl355Guide')?.remove();},{capture:true});
 update(true);
}
window.DocklineV355={version:'3.5.5',update,preview:()=>{const v=find();return v?{caseId:v.id,waitingAgentId:v.a.id,blockingAgentId:v.b.id,jobId:v.selection.jobId,type:v.selection.type,nextPlannedTile:v.direction||null,priority:v.priority,passingBay:v.candidate?.parking||v.y?.parking||null,passingBayRouteSteps:v.candidate?.route?.length??null,yieldStage:v.y?.stage||null,site:v.site}:null;},state:()=>({selected:T()?.state?.().selectedId||'',visible:!!document.querySelector('#dl355Guide'),site:lastSite})};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

