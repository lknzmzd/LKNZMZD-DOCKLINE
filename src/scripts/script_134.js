/* Dockline 3.6.2 — read-only operational analytics, no persistent state. */
(()=>{'use strict';
const valid=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
const rate=(a,b)=>b>0?a/b:null;
function snapshot(s,storage,congestion){
 const agents=s.agents||[],jobs=s.jobs||[],byId=new Map(jobs.map(j=>[String(j.id),j]));
 const owned=new Set(),fleet=agents.filter(a=>a.kind==='agv'),lifts=agents.filter(a=>a.kind==='lift');
 function assigned(a){const j=a.work==null?null:byId.get(String(a.work));return !!j&&j.agentId!=null&&String(j.agentId)===String(a.id);}
 for(const a of agents)if(assigned(a))owned.add(String(a.work));
 const active=jobs.filter(j=>owned.has(String(j.id))||j.conveyorActive===true||j.beltActive===true).length;
 return {jobs:jobs.length,active,unclaimed:jobs.length-active,agvs:fleet.length,assigned:fleet.filter(assigned).length,lifts:lifts.length,
 occupied:valid(storage?.occupied)?storage.occupied:null,capacity:valid(storage?.total)?storage.total:null,assignable:valid(storage?.assignable)?storage.assignable:null,
 shipped:valid(s.shipped)?s.shipped:null,holds:congestion?.traffic??null,stations:congestion?.stations??null};
}
function tracker(){
 let prev=null,seconds=0,assignedTime=0,fleetTime=0,shipped=0,shipSeconds=0;
 function reset(){prev=null;seconds=assignedTime=fleetTime=shipped=shipSeconds=0;}
 function sample(x){
  if(prev&&(prev.site!==x.site||prev.identity!==x.identity||x.clock<prev.clock||x.metrics.shipped!=null&&prev.metrics.shipped!=null&&x.metrics.shipped<prev.metrics.shipped))reset();
  if(prev){
   const dt=x.clock-prev.clock,wall=x.wall-prev.wall;
   if(x.running&&prev.running&&Number.isFinite(dt)&&dt>0&&dt<=60&&wall>0&&wall<=2500){
    seconds+=dt;assignedTime+=prev.metrics.assigned*dt;fleetTime+=prev.metrics.agvs*dt;
    if(x.metrics.shipped!=null&&prev.metrics.shipped!=null){shipped+=x.metrics.shipped-prev.metrics.shipped;shipSeconds+=dt;}
   }
  }
  prev=x;
  return {observedGameMinutes:seconds/5,assignmentShare:rate(assignedTime,fleetTime),shippedDelta:shipped,shipRate:shipSeconds>0?shipped*300/shipSeconds:null};
 }
 return {sample,reset};
}
const L={
en:['Operational analytics','Selected warehouse','Active / total jobs','Unclaimed jobs','AGVs assigned / fleet','Lift fleet','Physical storage occupancy','Free to assign','Verified traffic holds / station queues','Observed AGV assignment share','Observed game minutes','Company-wide shipped counter','Observed shipped count / game hour','Reset observation','Assignment share includes waiting; not productive motion. Shipped count is the native mixed cargo counter, not orders. Sampling excludes pauses and large gaps. Session only.'],
de:['Betriebsanalyse','Gewähltes Lager','Aktive / alle Aufträge','Nicht zugewiesene Aufträge','AGV zugewiesen / Flotte','Hubroboter','Physische Lagerbelegung','Frei zur Zuweisung','Verkehrsblockaden / Stationswarteschlangen','Beobachteter AGV-Zuweisungsanteil','Beobachtete Spielminuten','Unternehmensweiter Versandzähler','Versandzähler / Spielstunde','Messung zurücksetzen','Zuweisung enthält Wartezeit, nicht nur Bewegung. Versandzähler ist der native gemischte Frachtzähler, keine Aufträge. Pausen und große Lücken ausgeschlossen. Nur Sitzung.'],
pl:['Analityka operacyjna','Wybrany magazyn','Aktywne / wszystkie zadania','Nieprzydzielone zadania','AGV przydzielone / flota','Roboty podnoszące','Fizyczne zapełnienie','Wolne do przydziału','Blokady ruchu / kolejki stanowisk','Obserwowany udział przydziału AGV','Obserwowane minuty gry','Licznik wysyłek firmy','Licznik wysyłek / godzina gry','Reset obserwacji','Przydział obejmuje oczekiwanie, nie tylko ruch. Licznik wysyłek to mieszany licznik ładunku, nie zamówienia. Bez pauz i dużych luk. Tylko sesja.'],
az:['Əməliyyat analitikası','Seçilmiş anbar','Aktiv / bütün tapşırıqlar','Təyin edilməmiş tapşırıqlar','Təyin edilmiş AGV / park','Qaldırıcı robotlar','Fiziki anbar doluluğu','Təyinat üçün boş','Hərəkət maneələri / stansiya növbələri','Müşahidə edilən AGV təyinat payı','Müşahidə edilən oyun dəqiqələri','Şirkət üzrə göndəriş sayğacı','Göndəriş sayğacı / oyun saatı','Müşahidəni sıfırla','Təyinata gözləmə də daxildir, yalnız hərəkət deyil. Göndəriş sayğacı qarışıq yük sayğacıdır, sifariş deyil. Fasilələr və böyük boşluqlar xaricdir. Yalnız sessiya.'],
ru:['Операционная аналитика','Выбранный склад','Активные / все задания','Неназначенные задания','Назначенные AGV / парк','Подъёмные роботы','Физическая заполненность','Свободно для назначения','Помехи движению / очереди станций','Наблюдаемая доля назначений AGV','Наблюдаемые игровые минуты','Общий счётчик отгрузки компании','Счётчик отгрузки / игровой час','Сброс наблюдения','Назначение включает ожидание, не только движение. Счётчик отгрузки смешанный, не число заказов. Паузы и большие разрывы исключены. Только сеанс.']
};
const engine=tracker();let latest=null,root=null,summary=null,body=null,resetButton=null,lastText='';
function reset(){engine.reset();latest=null;lastText='';}
function text(tag,value){const e=document.createElement(tag);e.textContent=value;return e;}
function render(){
 if(!root)return;
 const t=L[window.DocklineI18n?.getLanguage?.()]||L.en;
 summary.textContent=t[0];resetButton.textContent=t[13];
 if(!root.open||!latest)return;
 const m=latest.metrics,o=latest.observation,fmt=n=>n==null?'—':Number(n).toLocaleString(undefined,{maximumFractionDigits:1}),pct=n=>n==null?'—':fmt(n*100)+'%';
 const pairs=[[t[1],String(latest.site)],[t[2],m.active+' / '+m.jobs],[t[3],m.unclaimed],[t[4],m.assigned+' / '+m.agvs],[t[5],m.lifts],[t[6],fmt(m.occupied)+' / '+fmt(m.capacity)+' · '+pct(m.capacity>0&&m.occupied!=null?m.occupied/m.capacity:null)],[t[7],fmt(m.assignable)],[t[8],fmt(m.holds)+' / '+fmt(m.stations)],[t[9],pct(o.assignmentShare)],[t[10],fmt(o.observedGameMinutes)],[t[11],fmt(m.shipped)],[t[12],fmt(o.shipRate)]];
 const sig=JSON.stringify([pairs,t[14]]);if(sig===lastText)return;lastText=sig;
 body.replaceChildren();
 const dl=document.createElement('dl');dl.style.cssText='display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 12px;margin:10px 0';
 for(const [k,v] of pairs){const a=text('dt',k),b=text('dd',String(v));b.style.cssText='margin:0;text-align:right;font-weight:700';dl.append(a,b);}
 body.append(dl,text('small',t[14]));
}
function tick(){
 if(document.hidden)return;
 const q=window.DocklineQA,s=q?.state?.();if(!s)return;
 const site=String(q.currentSiteId()),clock=q.gameTimeAbsolute();
 if(!Number.isFinite(clock))return;
 const c=window.DocklineV360?.snapshot?.();
 const metrics=snapshot(s,q.storageSummary?.(),c?.site===site?c:null);
 const observation=engine.sample({site,identity:s,clock,wall:performance.now(),running:s.running===true,metrics});
 latest={site,metrics,observation};render();
}
function init(){
 const pane=document.getElementById('tasksPane');if(!pane||document.getElementById('dl362Analytics'))return;
 root=document.createElement('details');root.id='dl362Analytics';root.className='dl222-box';
 summary=text('summary','Operational analytics');summary.style.cursor='pointer';body=document.createElement('div');
 resetButton=text('button','Reset observation');resetButton.type='button';resetButton.addEventListener('click',()=>{reset();tick();});
 root.append(summary,body,resetButton);pane.querySelector('.panehead')?.after(root);
 root.addEventListener('toggle',()=>{lastText='';tick();});document.addEventListener('dockline:languagechanged',render);
 document.getElementById('saveFile')?.addEventListener('change',reset,{capture:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();else tick();});
 setInterval(tick,1000);tick();
}
window.DocklineV362={version:'3.6.2',snapshotState:snapshot,createTracker:tracker,snapshot:()=>latest?JSON.parse(JSON.stringify(latest)):null,reset};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
