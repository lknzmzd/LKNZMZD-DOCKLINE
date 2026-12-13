/* Dockline 3.6.4 — read-only workforce intelligence. */
(()=>{'use strict';
const ROLES=['worker','picker','packer'],SHIFTS={flex:[0,24],morning:[6,14],evening:[14,22],night:[22,6]};
const finite=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
const positive=n=>finite(n)&&n>0;
const roster=h=>Object.hasOwn(SHIFTS,h?.shift)?h.shift:'flex';
function scheduled(h,hour){const [a,b]=SHIFTS[roster(h)];return a<b?hour>=a&&hour<b:hour>=a||hour<b;}
function overtime(h,hour){return h?.overtime===true&&roster(h)!=='flex'&&!scheduled(h,hour)&&((hour-SHIFTS[roster(h)][1]+24)%24)<2;}
function duty(h,hour){return scheduled(h,hour)||overtime(h,hour);}
function snapshot(s){
 const hour=finite(s.time)?((s.time/300)%24):0;
 const jobs=new Map((s.jobs||[]).map(j=>[String(j.id),j]));
 const people=(s.agents||[]).filter(a=>ROLES.includes(a.kind)).map(a=>{
  const h=a.human||{},j=a.work==null?null:jobs.get(String(a.work));
  const owned=!!j&&j.agentId!=null&&String(j.agentId)===String(a.id);
  const on=duty(h,hour),maint=!!(h.maintenance226||h.maintenance230);
  const fatigue=finite(h.fatigue)?Math.min(100,h.fatigue):null;
  const busy=a.work!=null||maint;
  const unavailable=!!(h.training||positive(h.breakRemaining)||positive(h.safetyRemaining)||h.life?.transit||positive(h.life?.handoverRemaining)||positive(h.life?.socialRemaining)||fatigue>=96||a.trafficYield);
  const status=maint?'maintenance':busy?(owned?'assigned':'busyOther'):h.training?'training':positive(h.breakRemaining)?'break':positive(h.safetyRemaining)?'injured':!on?'off':unavailable?'unavailable':'ready';
  const skills={};for(const k of ['handling','picking','packing'])skills[k]=finite(h.skills?.[k])&&h.skills[k]>=1&&h.skills[k]<=5?h.skills[k]:null;
  return {id:a.id,role:a.kind,shift:roster(h),overtime:h.overtime===true,on,busy,owned,ready:status==='ready',status,fatigue,morale:finite(h.morale)?h.morale:null,skills,focus:h.focus||'balanced',station:a.stationKey??null,completed:finite(h.completed)?h.completed:null,active:finite(h.activeSeconds)?h.activeSeconds:null,rest:finite(h.restSeconds)?h.restSeconds:null};
 });
 const coverage=Array.from({length:24},(_,h)=>({hour:h,...Object.fromEntries(ROLES.map(r=>[r,people.filter(p=>p.role===r&&duty(p,h)).length]))}));
 const roles=ROLES.map(role=>{const rows=people.filter(p=>p.role===role),skill={worker:'handling',picker:'picking',packer:'packing'}[role];return {role,total:rows.length,on:rows.filter(p=>p.on).length,ready:rows.filter(p=>p.ready).length,assigned:rows.filter(p=>p.owned).length,trainedReady:rows.filter(p=>p.ready&&p.skills[skill]>=3).length,gapHours:coverage.filter(h=>h[role]===0).map(h=>h.hour)};});
 const high=people.filter(p=>p.fatigue!=null&&p.fatigue>=85).sort((a,b)=>b.fatigue-a.fatigue);
 const warn=people.filter(p=>p.fatigue!=null&&p.fatigue>=68&&p.fatigue<85);
 const known=people.filter(p=>p.active!=null&&p.rest!=null);
 const active=known.reduce((n,p)=>n+p.active,0),rest=known.reduce((n,p)=>n+p.rest,0);
 return {hour,people,coverage,roles,high,warn,total:people.length,on:people.filter(p=>p.on).length,ready:people.filter(p=>p.ready).length,assigned:people.filter(p=>p.owned).length,recordedActiveShare:active+rest>0?active/(active+rest):null};
}
const L={
en:['Workforce intelligence','On duty','Ready','Assigned','High fatigue (≥85%)','Watch fatigue (68–84%)','Recorded active / active + rest','Roster coverage by game hour','Role','Staff','Uncovered hours','Ready skill ≥3','No roster gaps','Fatigue priorities','Focus','No high-fatigue employees','Roster coverage includes enabled overtime, not live availability. Recorded activity excludes untracked idle/training time. Gaps are advisory, not proof of unmet demand. Native assignment rules unchanged.','Worker','Picker','Packer','No employees'],
de:['Personalanalyse','Im Dienst','Bereit','Zugewiesen','Hohe Ermüdung (≥85%)','Ermüdung beobachten (68–84%)','Aktiv / aktiv + Ruhe','Schichtabdeckung je Spielstunde','Rolle','Personal','Unbesetzte Stunden','Bereit, Fähigkeit ≥3','Keine Schichtlücken','Ermüdungsprioritäten','Fokus','Keine stark ermüdeten Mitarbeiter','Schichtabdeckung enthält Überstunden, nicht Live-Verfügbarkeit. Aktivitätsanteil ohne nicht erfasste Leerlauf-/Trainingszeit. Lücken sind Hinweise, keine Bedarfsprognose. Originalzuweisung unverändert.','Arbeiter','Kommissionierer','Packer','Keine Mitarbeiter'],
pl:['Analityka personelu','Na zmianie','Gotowi','Przydzieleni','Duże zmęczenie (≥85%)','Obserwuj zmęczenie (68–84%)','Aktywność / aktywność + odpoczynek','Obsada według godzin gry','Rola','Personel','Godziny bez obsady','Gotowi, umiejętność ≥3','Brak luk','Priorytety zmęczenia','Pokaż','Brak silnie zmęczonych pracowników','Grafik obejmuje nadgodziny, nie dostępność na żywo. Udział aktywności pomija nierejestrowany bezczynny czas i szkolenia. Luki to wskazówka, nie prognoza popytu. Natywne zasady bez zmian.','Pracownik','Kompletujący','Pakujący','Brak pracowników'],
az:['İşçi heyəti analitikası','Növbədə','Hazır','Təyin edilib','Yüksək yorğunluq (≥85%)','Yorğunluğu izlə (68–84%)','Aktiv / aktiv + istirahət','Oyun saatına görə növbə əhatəsi','Rol','Heyət','Əhatəsiz saatlar','Hazır, bacarıq ≥3','Növbə boşluğu yoxdur','Yorğunluq prioritetləri','Fokuslan','Yüksək yorğunluq yoxdur','Qrafik əlavə iş saatlarını əhatə edir, canlı mövcudluğu deyil. Aktivlik göstəricisinə qeydə alınmamış boş vaxt və təlim daxil deyil. Boşluqlar tövsiyədir. Sistem qaydaları dəyişmir.','İşçi','Yığıcı','Qablaşdırıcı','İşçi yoxdur'],
ru:['Аналитика персонала','На смене','Готовы','Назначены','Высокая усталость (≥85%)','Контроль усталости (68–84%)','Активность / активность + отдых','Покрытие смен по игровым часам','Роль','Персонал','Часы без покрытия','Готовы, навык ≥3','Нет пробелов','Приоритеты усталости','Фокус','Нет сильно уставших сотрудников','График включает разрешённые сверхурочные, а не текущую доступность. Доля активности исключает неучтённый простой и обучение. Пробелы — подсказка, не прогноз спроса. Правила назначения не изменены.','Рабочий','Комплектовщик','Упаковщик','Нет сотрудников']
};
let root,summary,body,last='',latest=null,site=null;
const words=()=>L[window.DocklineI18n?.getLanguage?.()]||L.en;
const el=(tag,val)=>{const n=document.createElement(tag);if(val!=null)n.textContent=String(val);return n;};
function tick(){
 if(!root||document.hidden)return;
 const q=window.DocklineQA,s=q?.state?.();if(!s)return;
 const nextSite=String(q.currentSiteId());if(nextSite!==site){site=nextSite;last='';latest=null;}
 const t=words();summary.textContent=t[0];if(!root.open)return;
 latest=snapshot(s);const v=latest;
 const pct=v.recordedActiveShare==null?'—':(v.recordedActiveShare*100).toFixed(1)+'%';
 // Do not repaint on every fractional fatigue or activity-counter update.
 const sig=JSON.stringify([site,t[0],Math.floor(v.hour),v.total,v.on,v.ready,v.assigned,v.high.map(p=>[p.id,Math.floor(p.fatigue)]),v.warn.map(p=>[p.id,Math.floor(p.fatigue)]),pct,v.roles,v.coverage]);
 if(last===sig)return;last=sig;body.replaceChildren();
 body.append(el('p',t[1]+': '+v.on+'/'+v.total+' · '+t[2]+': '+v.ready+' · '+t[3]+': '+v.assigned),el('p',t[4]+': '+v.high.length+' · '+t[5]+': '+v.warn.length),el('p',t[6]+': '+pct));
 if(!v.total)body.append(el('p',t[20]));
 body.append(el('h4',t[7]));
 for(const [i,r] of v.roles.entries()){
  const card=el('div');card.className='dl229-item';card.append(el('strong',t[17+i]+' · '+t[9]+': '+r.total+' · '+t[2]+': '+r.ready+' · '+t[11]+': '+r.trainedReady));
  const grid=el('div');grid.style.cssText='display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:2px;margin:6px 0';
  for(const h of v.coverage){const cell=el('span',String(h.hour).padStart(2,'0'));cell.title=String(h.hour).padStart(2,'0')+':00 · '+h[r.role];cell.setAttribute('aria-label',cell.title);cell.style.cssText='text-align:center;font-size:10px;padding:3px 0;border-radius:3px;color:#eef6fa;background:'+(h[r.role]?'#286451':'#713b35')+(h.hour===Math.floor(v.hour)?';outline:1px solid #fff':'');grid.append(cell);}
  card.append(grid,el('small',r.gapHours.length?t[10]+': '+r.gapHours.join(', '):t[12]));body.append(card);
 }
 body.append(el('h4',t[13]));
 if(!v.high.length&&!v.warn.length)body.append(el('p',t[15]));
 for(const p of [...v.high,...v.warn].slice(0,30)){
  const row=el('div');row.className='dl229-item';
  row.append(el('strong',t[17+ROLES.indexOf(p.role)]+' #'+p.id+' · '+Math.floor(p.fatigue)+'%'));
  const b=el('button',t[14]);b.type='button';const selectedSite=site;
  b.onclick=()=>{const q=window.DocklineQA;if(String(q?.currentSiteId?.())!==selectedSite)return;const a=q.state()?.agents?.find(a=>String(a.id)===String(p.id)&&ROLES.includes(a.kind));if(a&&Number.isFinite(a.x)&&Number.isFinite(a.y))q.focusAt?.(a.x,a.y,1.2);};
  row.append(b);body.append(row);
 }
 body.append(el('small',t[16]));
}
function init(){
 const host=document.getElementById('workersBoard');if(!host||document.getElementById('dl364Workforce'))return;
 root=el('details');root.id='dl364Workforce';root.className='card';summary=el('summary',words()[0]);summary.style.cursor='pointer';body=el('div');root.append(summary,body);host.before(root);
 root.addEventListener('toggle',()=>{last='';tick();});document.addEventListener('dockline:languagechanged',()=>{last='';tick();});
 document.getElementById('saveFile')?.addEventListener('change',()=>{last='';latest=null;},{capture:true});
 setInterval(tick,1200);tick();
}
window.DocklineV364={version:'3.6.4',snapshotState:snapshot,snapshot:()=>latest?JSON.parse(JSON.stringify(latest)):null,scheduled,duty};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
