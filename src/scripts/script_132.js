/* Dockline 3.6.0 — verified congestion intelligence; transient, read-only. */
(()=>{'use strict';
function tracker(){
 let site=null,last=null,wasRunning=false,active=new Map(),peak=0;
 function reset(){site=null;last=null;wasRunning=false;active=new Map();peak=0;}
 function sample(input){
  if(site!==String(input.site)){reset();site=String(input.site);}
  const now=input.now,running=input.running===true;
  const gap=last===null?0:now-last;
  const continuous=Number.isFinite(gap)&&gap>=0&&gap<=2000;
  const dt=continuous&&running&&wasRunning?gap/1000:0;
  const next=new Map();
  for(const row of input.rows||[]){
   if(!row||!row.id||next.has(row.id))continue;
   if(row.type!=='traffic'&&!(row.type==='station'&&row.affected>0))continue;
   const previous=continuous?active.get(row.id):null;
   next.set(row.id,{...row,seconds:(previous?.seconds||0)+(previous?dt:0)});
  }
  active=next;last=now;wasRunning=running;
  const groups=new Map();
  for(const row of active.values()){
   const key=row.type==='traffic'?'blocker:'+String(row.blockerId):row.id;
   let g=groups.get(key);
   if(!g){g={key,type:row.type,caseId:row.id,blockerId:row.blockerId,position:row.position,affected:0,seconds:0};groups.set(key,g);}
   g.affected+=row.type==='traffic'?1:row.affected;
   if(row.seconds>g.seconds){g.seconds=row.seconds;g.caseId=row.id;g.position=row.position;}
  }
  const ranked=[...groups.values()].sort((a,b)=>b.affected-a.affected||b.seconds-a.seconds||a.key.localeCompare(b.key));
  peak=Math.max(peak,active.size);
  return {site,running,active:active.size,peak,traffic:[...active.values()].filter(r=>r.type==='traffic').length,stations:[...active.values()].filter(r=>r.type==='station').length,ranked};
 }
 return {sample,reset};
}
const L={
en:['Congestion intelligence','Traffic holds','Contended stations','Peak active cases','No verified congestion','Blocker','Station','affected','observed s','Persistent','Session only · observed running time · no route changes'],
de:['Engpassanalyse','Verkehrsblockaden','Stationskonflikte','Max. aktive Fälle','Keine bestätigten Engpässe','Blockierer','Station','betroffen','beobachtete s','Anhaltend','Nur Sitzung · beobachtete Laufzeit · keine Routenänderung'],
pl:['Analiza zatorów','Blokady ruchu','Konflikty stanowisk','Maks. aktywnych przypadków','Brak potwierdzonych zatorów','Blokujący','Stanowisko','dotkniętych','obserwowane s','Trwały','Tylko sesja · obserwowany czas pracy · bez zmian tras'],
az:['Tıxac analitikası','Hərəkət maneələri','Stansiya toqquşmaları','Maks. aktiv hallar','Təsdiqlənmiş tıxac yoxdur','Maneə','Stansiya','təsirlənən','müşahidə edilən san.','Davamlı','Yalnız sessiya · müşahidə edilən iş vaxtı · marşrut dəyişmir'],
ru:['Анализ заторов','Помехи движению','Конфликты станций','Макс. активных случаев','Нет подтверждённых заторов','Блокирующий','Станция','затронуто','наблюдаемые с','Устойчивый','Только сеанс · наблюдаемое время работы · без изменения маршрутов']
};
const engine=tracker();let latest=null;
function reset(){engine.reset();latest=null;}
function observe(site,running,rows,now=performance.now()){if(document.hidden)return null;latest={...engine.sample({site,running,rows,now}),sampledAt:now};return latest;}
function render(list){
 if(!latest||!list)return;
 const t=L[window.DocklineI18n?.getLanguage?.()]||L.en;
 const el=(tag,txt)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;return n;};
 const root=el('section');root.className='dl360-summary';root.setAttribute('aria-label',t[0]);
 root.append(el('h4',t[0]),el('p',t[1]+': '+latest.traffic+' · '+t[2]+': '+latest.stations+' · '+t[3]+': '+latest.peak));
 if(!latest.ranked.length)root.append(el('p',t[4]));
 for(const g of latest.ranked.slice(0,5)){
  const b=el('button',(g.type==='traffic'?t[5]+' #'+g.blockerId:t[6]+' '+g.position.join(','))+' · '+g.affected+' '+t[7]+' · '+Math.floor(g.seconds)+' '+t[8]+(g.seconds>=10?' · '+t[9]:''));
  b.type='button';b.className='dl354-item';b.dataset.dl354='open';b.dataset.id=g.caseId;root.append(b);
 }
 root.append(el('small',t[10]));list.append(root);
}
window.DocklineV360={version:'3.6.0',createTracker:tracker,observe,render,reset,snapshot:()=>latest?JSON.parse(JSON.stringify(latest)):null};
document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
function bind(){document.getElementById('saveFile')?.addEventListener('change',reset,{capture:true});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
})();
