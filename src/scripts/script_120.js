
/* v3.0.1: One entrance to original hands-on modes. No simulation state or money writes.
   Native screens remain authoritative for claim, control, completion, handback and rewards. */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const TX={
 en:{title:'Play a real job',sub:'Try a job yourself or let your team work automatically.',open:'Open',practice:'Practice',live:'live',truck:'Drive truck',fork:'Use forklift',pack:'Pack orders',qc:'Inspect quality',fix:'Repair equipment',unavailable:'This activity is not available in this save.',empty:'No live job yet. You can learn the controls where practice is available.',jump:'The original activity panel is now open.',helper:'Choose a job. Nothing is purchased or charged by opening a panel.'},
 de:{title:'Selbst mitarbeiten',sub:'Übernimm eine Aufgabe oder lass dein Team automatisch arbeiten.',open:'Öffnen',practice:'Üben',live:'aktiv',truck:'Lkw fahren',fork:'Gabelstapler',pack:'Bestellungen packen',qc:'Qualität prüfen',fix:'Geräte reparieren',unavailable:'Diese Aktivität ist im Spielstand nicht verfügbar.',empty:'Noch kein aktiver Auftrag. Übe die Steuerung, falls verfügbar.',jump:'Die bestehende Arbeitsansicht ist geöffnet.',helper:'Wähle eine Aufgabe. Das Öffnen kostet nichts.'},
 pl:{title:'Pracuj osobiście',sub:'Wykonaj zadanie samodzielnie lub powierz je pracownikom.',open:'Otwórz',practice:'Ćwicz',live:'aktywnych',truck:'Prowadź ciężarówkę',fork:'Wózek widłowy',pack:'Pakuj zamówienia',qc:'Kontrola jakości',fix:'Naprawiaj sprzęt',unavailable:'Ta czynność nie jest dostępna w tym zapisie.',empty:'Brak aktywnego zadania. Dostępny może być trening.',jump:'Otworzono istniejący panel pracy.',helper:'Wybierz zadanie. Samo otwarcie nic nie kosztuje.'},
 az:{title:'İşi özün gör',sub:'Tapşırığı özün yerinə yetir və ya komandana həvalə et.',open:'Aç',practice:'Məşq',live:'aktiv',truck:'Yük maşını sür',fork:'Forklift sür',pack:'Sifariş qablaşdır',qc:'Keyfiyyəti yoxla',fix:'Avadanlığı təmir et',unavailable:'Bu fəaliyyət yaddaşda mövcud deyil.',empty:'Hələ aktiv tapşırıq yoxdur. Məşq mövcud ola bilər.',jump:'Mövcud iş paneli açıldı.',helper:'Bir iş seç. Paneli açmaq üçün ödəniş tələb olunmur.'},
 ru:{title:'Работай сам',sub:'Выполняй задания лично или оставь работу команде.',open:'Открыть',practice:'Тренировка',live:'активных',truck:'Водить грузовик',fork:'Погрузчик',pack:'Упаковка заказов',qc:'Контроль качества',fix:'Ремонт техники',unavailable:'Эта работа недоступна в сохранении.',empty:'Активных заданий пока нет. Возможно, доступна тренировка.',jump:'Открыта существующая рабочая панель.',helper:'Выбери работу. Открытие панели бесплатно.'}
};
const names=['truck','fork','pack','qc','fix'];
const icons={truck:'🚚',fork:'🚜',pack:'📦',qc:'🔎',fix:'🔧'};
const locale=()=>{const l=window.DocklineI18n?.getLanguage?.()||'en';return TX[l]?l:'en';};
const tr=()=>TX[locale()];
const len=v=>Array.isArray(v)?v.length:0;
function snapshot(){try{
 return {
  truck:len(window.DocklineTruckNative241?.list?.()),
  fork:(()=>{const jobs=window.DocklineForkliftNative250?.list?.()||[],active=window.DocklineForkliftNative250?.active?.();
  const keys=new Set(jobs.map(j=>j.id).filter(Boolean));if(active){const key=active.jobId||active.job?.id||active.id;if(key)keys.add(key);}
  return keys.size;})(),
  pack:len(window.DocklinePackingNative257?.list?.()),
  qc:len(window.DocklineQuality260?.snapshot?.()?.queue),
  fix:len(window.DocklineMaintenanceTeams226?.db?.()?.jobs?.filter(j=>!['done','complete','cancelled'].includes(j.stage)))
 };}catch{return {truck:0,fork:0,pack:0,qc:0,fix:0};}}
function activate(name){const a={
 truck:()=>window.DocklineTruck241?.open?.(),
 fork:()=>window.DocklineForklift250?.open?.(),
 pack:()=>window.DocklinePackingUI257?.open?.(),
 qc:()=>$('dl260Open')?.click(),
 fix:()=>{const toggle=$('dl225Toggle'),body=$('dl225Body');if(body?.hidden)toggle?.click();$('dl225Maintenance')?.scrollIntoView?.({block:'start',behavior:'instant'});}
 };
 const valid=(name==='truck'&&!!window.DocklineTruck241)||(name==='fork'&&!!window.DocklineForklift250)||(name==='pack'&&!!window.DocklinePackingUI257)||(name==='qc'&&!!$('dl260Open'))||(name==='fix'&&!!$('dl225Maintenance'));
 if(!valid){setStatus(tr().unavailable);return false;}
 try{a[name]?.();
   // The legacy truck/packing popovers lacked dialog semantics and keyboard focus.
   // Provide those without replacing their existing task controls or Escape handling.
   if(name==='truck'||name==='pack'){
    const root=$(name==='truck'?'dl241Overlay':'dl257Overlay');
    if(root){root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label',tr()[name]);root.querySelector('button')?.focus();}
   }
   setStatus(tr().jump);return true;}catch(e){setStatus(tr().unavailable);console.warn('Dockline v3.0.1 could not open an existing activity:',e);return false;}
}
function setStatus(value){const p=$('dl301Status');if(p)p.textContent=value||'';}
let last='',lastLanguage='';
function render(force=false){const root=$('dl301Hands');if(!root)return;
 const l=locale(),w=tr(),counts=snapshot(),signature=JSON.stringify([l,counts]);
 if(!force&&signature===last)return;last=signature;lastLanguage=l;
 $('dl301Title').textContent=w.title;
 $('dl301Subtitle').textContent=w.sub;
 $('dl301Help').textContent=w.helper+' '+({
 en:'Truck: up to €18 per trip; partial pay depends on cartons really handled. Forklift/packing: complete the original order; no separate cash bonus. Perfect QC: €12, with up to €8 extra precision, only after physical return.',
 de:'Lkw: bis zu 18 € je Fahrt; Teilbonus nur für tatsächlich bewegte Kartons. Stapler/Packen: Originalauftrag ohne Extra-Geldbonus. Fehlerfreie QC: 12 €, plus bis zu 8 € Präzision nach der Rückgabe.',
 pl:'Ciężarówka: do 18 € za kurs; premia częściowa za naprawdę przeniesione kartony. Wózek/pakowanie: pierwotne zlecenie, bez osobnej premii. QC bez błędów: 12 € i do 8 € dokładności po zwrocie.',
 az:'Yük maşını: hər səfərə maksimum 18 €; qismən bonus real daşınan qutular üçündür. Forklift/qablaşdırma: əsas sifariş, ayrıca pul bonusu yoxdur. Səhvsiz QC: 12 € və təhvil sonrası maksimum 8 € dəqiqlik bonusu.',
 ru:'Грузовик: до 18 € за рейс; часть премии за реально перенесённые коробки. Погрузчик/упаковка: исходный заказ без отдельной премии. Идеальная QC: 12 € и до 8 € за точность после возврата.'
 }[l]||'');
 for(const name of names){const btn=$('dl301-'+name);if(!btn)continue;btn.querySelector('.dl301-name').textContent=w[name];
  const detail=btn.querySelector('.dl301-count');detail.textContent=counts[name]>0?counts[name]+' '+w.live:(name==='truck'||name==='fork'||name==='pack'?w.practice:w.open);
  btn.setAttribute('aria-label',w[name]+', '+detail.textContent);
 }
}
function init(){const focus=$('dl3Focus');if(!focus||$('dl301Hands'))return;
 const sec=document.createElement('section');sec.id='dl301Hands';sec.className='dl301-hands';sec.setAttribute('aria-label','Existing playable warehouse activities');
 sec.innerHTML='<div class="dl301-head"><div><strong id="dl301Title"></strong><p id="dl301Subtitle"></p></div></div><div class="dl301-grid">'+names.map(n=>'<button type="button" id="dl301-'+n+'" data-dl301-activity="'+n+'"><span aria-hidden="true" class="dl301-icon">'+icons[n]+'</span><span class="dl301-name"></span><small class="dl301-count"></small></button>').join('')+'</div><p id="dl301Help" class="dl301-help"></p><p id="dl301Status" class="dl301-status" role="status" aria-live="polite"></p>';
 const recovery=$('dl3Recovery');if(recovery)recovery.before(sec);else focus.append(sec);
 sec.addEventListener('click',e=>{const btn=e.target.closest('[data-dl301-activity]');if(btn)activate(btn.dataset.dl301Activity);});
 render(true);
 setInterval(()=>{if(!document.hidden)render();},2600);
 document.addEventListener('change',e=>{if(e.target?.id==='languageSelect')render(true);});
 window.addEventListener('dockline:languagechanged',()=>render(true));
}
window.DocklineV301={version:'3.0.5',snapshot,activate,render,activities:[...names],native:true};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

