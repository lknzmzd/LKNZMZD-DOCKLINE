/* Dockline 3.6.7 — evidence-based resource planning, read-only. */
(()=>{'use strict';
const valid=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
function freshTraffic(c,site,now){return c&&String(c.site)===String(site)&&valid(c.sampledAt)&&valid(now)&&now>=c.sampledAt&&now-c.sampledAt<=2500?c:null;}
function plan({inventory,workforce,maintenance,operations,reach,traffic,sorted,cash}={}){
 const findings=[],missing=[];
 const add=(id,priority,area,count,action,detail={})=>findings.push({id,priority,area,count,action,...detail});
 if(!inventory)missing.push('inventory');
 else{
  const i=inventory.issues||{},bad=['duplicateIds','missingIds','invalidQty','unknownStatus'].reduce((n,k)=>n+(valid(i[k])?i[k]:0),0);
  if(bad)add('quality',1,'storage',bad,'audit');
  if(i.unknownCartons>0)add('unidentified',2,'storage',i.unknownCartons,'count');
  const gaps=(inventory.rows||[]).filter(r=>r.maxOfferShortfall>0);
  // Individual offers are alternatives, not additive committed demand.
  if(gaps.length)add('offerGap',3,'storage',gaps.length,'replenish',{skus:gaps.slice(0,8).map(r=>({sku:r.sku,gap:r.maxOfferShortfall,inbound:r.inbound}))});
 }
 if(!maintenance)missing.push('maintenance');
 else{
  if(maintenance.counts?.failed>0)add('failed',1,'tasks',maintenance.counts.failed,'repair');
  const due=(maintenance.assets||[]).filter(a=>a.status==='due'&&!a.plan&&!a.job);
  if(due.length)add('service',2,'tasks',due.length,'service');
 }
 const slots=inventory?.slots;
 if(!slots||!valid(slots.assignable)||!valid(slots.total)||!valid(sorted))missing.push('capacity');
 else if(sorted>0){
  if(slots.assignable===0)add('capacityFull',1,'storage',sorted,'capacity',{slots:slots.total});
  else if(sorted>slots.assignable)add('capacityGap',2,'storage',sorted-slots.assignable,'capacity',{slots:slots.assignable});
  if(slots.assignable>0){
   if(!reach||!valid(reach.ready))missing.push('reachability');
   else{
    // Native reachability checks use generic scale origins; not a per-carton guarantee.
    const unavailable=Math.max(0,slots.assignable-reach.ready);
    if(unavailable>0&&reach.ready<sorted){
     const pr=reach.ready===0?1:2;
     if(reach.noPath>0)add('route',pr,'storage',reach.noPath,'route');
     if(reach.noLift>0)add('lift',pr,'fleet',reach.noLift,'lift');
     if(reach.noHandler>0)add('handler',pr,'workers',reach.noHandler,'handler');
    }
   }
  }
 }
 if(!workforce)missing.push('workforce');
 else{
  if(workforce.high?.length)add('fatigue',2,'workers',workforce.high.length,'rest');
  // No demand forecast: report coverage only for roles already employed.
  for(const r of workforce.roles||[])if(r.total>0&&r.gapHours?.length)add('roster:'+r.role,3,'workers',r.gapHours.length,'roster',{role:r.role,hours:r.gapHours.slice()});
 }
 if(!operations)missing.push('operations');
 else if(operations.unclaimed>0)add('queue',3,'tasks',operations.unclaimed,'inspect');
 if(!traffic)missing.push('traffic');
 else{
  const persistent=(traffic.ranked||[]).filter(r=>r.seconds>=10);
  if(persistent.length)add('traffic',2,'tasks',persistent.length,'traffic',{cases:persistent.slice(0,5).map(r=>({id:r.caseId,affected:r.affected,seconds:Math.floor(r.seconds)}))});
 }
 findings.sort((a,b)=>a.priority-b.priority||a.id.localeCompare(b.id));
 return {findings,missing:[...new Set(missing)],cash:valid(cash)?cash:null,sorted:valid(sorted)?sorted:null};
}
const words={
en:['Resource planning','Analyze now','Snapshot','Priority 1: resolve','Priority 2: review','Priority 3: monitor','No detected constraints in available data','Unavailable inputs','Cash balance','Scanned cartons awaiting assignment','Open controls','Advisory only. Priorities are rules, not ROI or demand forecasts. No purchases, hiring or dispatch changes. Refresh after changing the warehouse.','Audit inventory data','Count unidentified cartons','Review replenishment against individual offers','Inspect native repair queue','Review preventive service','Review storage capacity and reservations','Inspect routes before expanding','Review lift access/capacity','Review handler access','Review rest and fatigue','Review roster gaps','Inspect unclaimed jobs','Review persistent traffic holds'],
de:['Ressourcenplanung','Jetzt analysieren','Momentaufnahme','Priorität 1: beheben','Priorität 2: prüfen','Priorität 3: beobachten','Keine erkannten Engpässe in verfügbaren Daten','Fehlende Daten','Kontostand','Gescannt, ohne Zuweisung','Steuerung öffnen','Nur Hinweise. Keine Rendite- oder Bedarfsprognose. Keine Käufe, Einstellungen oder Auftragsänderungen. Nach Änderungen aktualisieren.','Bestandsdaten prüfen','Unbekannte Kartons zählen','Nachschub je Angebot prüfen','Reparaturwarteschlange prüfen','Vorbeugende Wartung prüfen','Kapazität und Reserven prüfen','Wege vor Ausbau prüfen','Hubzugang prüfen','Personalzugang prüfen','Pausen und Ermüdung prüfen','Schichtlücken prüfen','Offene Aufträge prüfen','Anhaltende Blockaden prüfen'],
pl:['Planowanie zasobów','Analizuj teraz','Migawka','Priorytet 1: rozwiąż','Priorytet 2: sprawdź','Priorytet 3: obserwuj','Brak wykrytych ograniczeń w dostępnych danych','Brakujące dane','Saldo','Zeskanowane bez przydziału','Otwórz sterowanie','Tylko wskazówki. Bez prognozy zwrotu lub popytu. Bez zakupów, zatrudniania i zmian zadań. Odśwież po zmianach.','Sprawdź dane zapasów','Policz nieznane kartony','Sprawdź uzupełnienie dla ofert','Sprawdź naprawy','Sprawdź serwis','Sprawdź pojemność i rezerwacje','Sprawdź trasy przed rozbudową','Sprawdź podnośniki','Sprawdź dostęp pracowników','Sprawdź odpoczynek','Sprawdź grafik','Sprawdź nieprzydzielone zadania','Sprawdź trwałe zatory'],
az:['Resurs planlaması','İndi təhlil et','Cari görüntü','Prioritet 1: həll et','Prioritet 2: yoxla','Prioritet 3: izlə','Mövcud məlumatda məhdudiyyət tapılmadı','Məlumat yoxdur','Balans','Təyin edilməmiş skanlı qutular','İdarəetməni aç','Yalnız tövsiyədir. Gəlir və tələb proqnozu deyil. Alış, işə qəbul və tapşırıq dəyişikliyi yoxdur. Dəyişiklikdən sonra yenilə.','Ehtiyat məlumatını yoxla','Naməlum qutuları say','Təklif üzrə təchizatı yoxla','Təmir növbəsini yoxla','Profilaktik xidməti yoxla','Tutumu və rezervləri yoxla','Genişlənmədən əvvəl yolları yoxla','Qaldırıcı girişini yoxla','İşçi girişini yoxla','İstirahəti yoxla','Növbə boşluqlarını yoxla','Təyin edilməmiş işləri yoxla','Davamlı tıxacları yoxla'],
ru:['Планирование ресурсов','Анализировать','Снимок','Приоритет 1: устранить','Приоритет 2: проверить','Приоритет 3: наблюдать','В доступных данных ограничения не обнаружены','Недоступные данные','Баланс','Отсканировано без назначения','Открыть управление','Только рекомендации. Не прогноз прибыли или спроса. Без покупок, найма и изменения заданий. Обновите после изменений.','Проверить данные запасов','Пересчитать неизвестные коробки','Проверить пополнение по предложениям','Проверить очередь ремонта','Проверить профилактику','Проверить вместимость и резервы','Проверить маршруты до расширения','Проверить доступ подъёмников','Проверить доступ работников','Проверить отдых и усталость','Проверить график','Проверить неназначенные задания','Проверить устойчивые заторы']
};
const labels={audit:12,count:13,replenish:14,repair:15,service:16,capacity:17,route:18,lift:19,handler:20,rest:21,roster:22,inspect:23,traffic:24};
let root,summary,body,refresh,latest=null,identity=null;
const t=()=>words[window.DocklineI18n?.getLanguage?.()]||words.en;
const el=(tag,val)=>{const n=document.createElement(tag);if(val!=null)n.textContent=String(val);return n;};
function analyze(){
 const q=window.DocklineQA,s=q?.state?.();if(!s)return;
 const site=String(q.currentSiteId()),clock=q.gameTimeAbsolute?.(),sorted=(s.boxes||[]).filter(b=>b.status==='sorted'&&!b.isPickPackage).length;
 const storage=q.storageSummary?.(),traffic=freshTraffic(window.DocklineV360?.snapshot?.(),site,performance.now());
 const inventory=window.DocklineV366?.snapshotState?.(s,storage),workforce=window.DocklineV364?.snapshotState?.(s),maintenance=window.DocklineV363?.snapshotState?.(s),operations=window.DocklineV362?.snapshotState?.(s,storage,traffic);
 let reach=null;
 if(sorted>0&&storage?.assignable>0){try{reach=q.storageReachability?.();}catch(_){}}
 latest={site,clock,report:plan({inventory,workforce,maintenance,operations,reach,traffic,sorted,cash:s.cash})};identity=s;render();
}
function render(){
 if(!root)return;
 const w=t();summary.textContent=w[0];refresh.textContent=w[1];body.replaceChildren();
 if(!latest){body.append(el('p',w[11]));return;}
 const q=window.DocklineQA;
 if(String(q?.currentSiteId?.())!==latest.site||q?.state?.()!==identity||q?.gameTimeAbsolute?.()<latest.clock){latest=null;identity=null;body.append(el('p',w[11]));return;}
 const r=latest.report,clock=q?.gameClockAt?.(latest.clock)??String(latest.clock);
 body.append(el('p',w[2]+' · #'+latest.site+' · '+clock),el('p',w[8]+': '+(r.cash==null?'—':'€'+Math.round(r.cash).toLocaleString())+' · '+w[9]+': '+(r.sorted??'—')));
 for(const priority of [1,2,3]){
  const group=r.findings.filter(f=>f.priority===priority);if(!group.length)continue;
  body.append(el('h4',w[2+priority]));
  for(const f of group){
   const card=el('div');card.className='dl229-item';card.append(el('strong',w[labels[f.action]]+' · '+f.count+(f.role?' · '+f.role:'')));
   if(f.skus)card.append(el('small',f.skus.map(x=>x.sku+' −'+x.gap+' ('+x.inbound+' inbound)').join(' · ')));
   if(f.hours)card.append(el('small',f.hours.map(h=>String(h).padStart(2,'0')+':00').join(', ')));
   if(f.cases)card.append(el('small',f.cases.map(x=>x.id+' · '+x.seconds+'s').join(' · ')));
   const b=el('button',w[10]);b.type='button';b.onclick=()=>{if(String(q.currentSiteId())!==latest?.site||q.state()!==identity)return;document.querySelector('[data-tab="'+f.area+'"]')?.click();if(f.area==='storage'){const target=document.getElementById('dl366Inventory');if(target)target.open=true;}if(f.action==='repair'||f.action==='service'){const target=document.getElementById('dl363Maintenance');if(target){target.open=true;target.scrollIntoView?.({block:'nearest'});}}if(f.area==='workers'){const target=document.getElementById('dl364Workforce');if(target)target.open=true;}};
   card.append(b);body.append(card);
  }
 }
 if(!r.findings.length)body.append(el('p',w[6]));
 if(r.missing.length)body.append(el('p',w[7]+': '+r.missing.join(', ')));
 body.append(el('small',w[11]));
}
function init(){
 const pane=document.getElementById('tasksPane');if(!pane||document.getElementById('dl367Resources'))return;
 root=el('details');root.id='dl367Resources';root.className='dl222-box';summary=el('summary',t()[0]);summary.style.cursor='pointer';refresh=el('button',t()[1]);refresh.type='button';refresh.onclick=analyze;body=el('div');root.append(summary,refresh,body);pane.querySelector('.panehead')?.after(root);
 root.addEventListener('toggle',()=>{if(root.open)analyze();});
 document.addEventListener('dockline:languagechanged',()=>{if(root.open)render();});
 document.getElementById('saveFile')?.addEventListener('change',()=>{latest=null;identity=null;render();},{capture:true});
 setInterval(()=>{if(root.open&&latest){const q=window.DocklineQA;if(String(q?.currentSiteId?.())!==latest.site||q?.state?.()!==identity||q?.gameTimeAbsolute?.()<latest.clock)render();}},1000);
}
window.DocklineV367={version:'3.6.7',plan,freshTraffic,snapshot:()=>latest?JSON.parse(JSON.stringify(latest)):null};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
