
/* Dockline v2.0.6 – live cross-section, connected-floor overview and true per-floor activity. Presentation only. */
(()=>{'use strict';
const $=id=>document.getElementById(id),Q=()=>window.DocklineQA,A=()=>window.DocklineArchitecture;
const W={
 en:{title:'BUILDING CROSS-SECTION',collapse:'Hide floors',expand:'Show floors',floor:['Ground floor','2nd floor','3rd floor'],unbuilt:'Not constructed',empty:'No upper storage installed',cartons:'cartons here',stored:'stored',units:'items',people:'staff here',agvs:'freight AGVs',transfer:'in transit',jobs:'freight jobs',noLift:'No freight connection installed',lift:'freight lift',conv:'cargo conveyor',stair:'stairs',elevator:'personnel lift',map:'View floor',note:'Only built levels and real inventory are shown. An installed lift does not guarantee a usable route.',building:'Build upper floors in Advanced → Architecture',floorActive:'Currently viewing',ground:'Ground operations',racks:'upper racks',show:'View'},
 de:{title:'GEBÄUDESCHNITT',collapse:'Etagen ausblenden',expand:'Etagen anzeigen',floor:['Erdgeschoss','2. Etage','3. Etage'],unbuilt:'Nicht gebaut',empty:'Kein oberes Lager',cartons:'Kartons hier',stored:'gelagert',units:'Artikel',people:'Personal vor Ort',agvs:'Fracht-FTF',transfer:'im Transport',jobs:'Frachtaufträge',noLift:'Kein Frachtanschluss',lift:'Frachtaufzug',conv:'Frachtförderer',stair:'Treppe',elevator:'Personenaufzug',map:'Etage anzeigen',note:'Nur reale Etagen und Bestände. Ein Aufzug allein garantiert keinen nutzbaren Weg.',building:'Obere Etagen: Erweitert → Architektur',floorActive:'Aktuelle Ansicht',ground:'Erdgeschossbetrieb',racks:'obere Regale',show:'Ansehen'},
 pl:{title:'PRZEKRÓJ BUDYNKU',collapse:'Ukryj piętra',expand:'Pokaż piętra',floor:['Parter','2. piętro','3. piętro'],unbuilt:'Nie zbudowano',empty:'Brak górnego magazynu',cartons:'kartonów tutaj',stored:'na regałach',units:'sztuk',people:'pracownicy tutaj',agvs:'AGV towarowe',transfer:'w transporcie',jobs:'zadania transportu',noLift:'Brak połączenia towarowego',lift:'winda towarowa',conv:'przenośnik pionowy',stair:'schody',elevator:'winda osobowa',map:'Pokaż piętro',note:'Tylko zbudowane piętra i prawdziwe zapasy. Sama winda nie gwarantuje trasy.',building:'Wyższe piętra: Zaawansowane → Architektura',floorActive:'Wybrane piętro',ground:'Operacje parteru',racks:'górne regały',show:'Pokaż'},
 az:{title:'BİNANIN KƏSİYİ',collapse:'Mərtəbələri gizlət',expand:'Mərtəbələri göstər',floor:['Birinci mərtəbə','2-ci mərtəbə','3-cü mərtəbə'],unbuilt:'Tikilməyib',empty:'Yuxarı anbar yoxdur',cartons:'qutu burada',stored:'saxlanır',units:'məhsul',people:'burada işçi',agvs:'yük AGV-ləri',transfer:'daşınır',jobs:'yük tapşırıqları',noLift:'Yük bağlantısı yoxdur',lift:'yük lifti',conv:'şaquli konveyer',stair:'pilləkən',elevator:'sərnişin lifti',map:'Mərtəbəyə bax',note:'Yalnız tikilmiş mərtəbələr və real ehtiyat. Liftin olması yolun işlədiyini təsdiqləmir.',building:'Yuxarı mərtəbələr: Ətraflı → Memarlıq',floorActive:'Seçilmiş mərtəbə',ground:'Birinci mərtəbə işi',racks:'yuxarı rəflər',show:'Bax'},
 ru:{title:'РАЗРЕЗ ЗДАНИЯ',collapse:'Скрыть этажи',expand:'Показать этажи',floor:['Первый этаж','2-й этаж','3-й этаж'],unbuilt:'Не построен',empty:'Нет верхнего склада',cartons:'коробок здесь',stored:'на хранении',units:'товаров',people:'персонал здесь',agvs:'грузовые AGV',transfer:'в пути',jobs:'грузовых задач',noLift:'Нет грузового соединения',lift:'грузовой лифт',conv:'вертикальный конвейер',stair:'лестница',elevator:'пассажирский лифт',map:'Открыть этаж',note:'Только построенные этажи и реальный запас. Наличие лифта не гарантирует маршрут.',building:'Новые этажи: Подробнее → Архитектура',floorActive:'Текущий этаж',ground:'Операции первого этажа',racks:'верхние стеллажи',show:'Открыть'}
};
let expanded=true,lastRender='',lastSite=-1;
const lang=()=>window.DocklineI18n?.getLanguage?.()||'en',t=()=>W[lang()]||W.en;
const num=x=>Number.isFinite(+x)?+x:0;
const upperStatus=s=>['upperStored','upperReserved'].includes(s);
function stats(){const s=Q()?.state?.(),a=A();if(!s||!a)return null;
 const built=Math.min(3,Math.max(1,a.allowedFloors())),visits=(s.architecture?.visits||[]),vertical=s.vertical||{},carriers=vertical.carriers||[],jobs=vertical.jobs||[];
 const upperBoxes=(s.boxes||[]).filter(b=>upperStatus(b.status)&&b.upperLocation?.floor>=2&&b.upperLocation.floor<=built);
 const inTransit=(s.boxes||[]).filter(b=>b.status==='verticalTransit'||(b.status==='upperReserved'&&!b.upperLocation));
 const floors=[1,2,3].map(z=>{
  const builtHere=z<=built,level=z===1?null:a.floor(z),objects=level?.objects||[];
  const cartons=z===1?(s.boxes||[]).filter(b=>(!upperStatus(b.status)||!b.upperLocation)&&b.status!=='verticalTransit'&&b.status!=='depleted'&&b.status!=='shipped'):upperBoxes.filter(b=>b.upperLocation.floor===z);
  const visitors=visits.filter(v=>num(v.pos?.[2])===z);
  const onsiteIds=new Set(visits.filter(v=>num(v.pos?.[2])>1).map(v=>v.workerId));
  const people=z===1?(s.agents||[]).filter(p=>['worker','picker','packer'].includes(p.kind)&&!onsiteIds.has(p.id)).length:visitors.length;
  const stored=cartons.filter(b=>b.upperLocation?.floor===z || (z===1 && b.location && !b.upperLocation)).length;
  const cargo=carriers.filter(c=>num(c.pos?.[2])===z).length;
  const lift=objects.filter(o=>o.type==='freightLift').length,conv=objects.filter(o=>o.type==='verticalConveyor').length,stairs=objects.filter(o=>o.type==='stairs').length,elevator=objects.filter(o=>o.type==='elevator').length;
  const floorJobs=jobs.filter(j=>{const assigned=carriers.find(c=>c.id===j.carrierId);if(assigned)return num(assigned.pos?.[2])===z;return num(j.targetFloor)===z;}).length;
  return {z,built:builtHere,cartons:cartons.length,stored,units:cartons.reduce((n,b)=>n+num(b.qty),0),people,cargo,lift,conv,stairs,elevator,racks:objects.filter(o=>o.type==='cargoRack').length,rooms:level?.rooms?.length||0,slabs:level?.cells?.length||0,jobs:floorJobs};
 });
 return {built,active:a.activeFloor(),site:Q()?.currentSiteId?.()||1,floors,inTransit:inTransit.length,inTransitUnits:inTransit.reduce((n,b)=>n+num(b.qty),0),jobs:jobs.length};
}
function connectorLabels(x,w){const labels=[];if(x.lift)labels.push(`⬍ ${x.lift} ${w.lift}`);if(x.conv)labels.push(`⇵ ${x.conv} ${w.conv}`);if(x.stairs)labels.push(`↟ ${x.stairs} ${w.stair}`);if(x.elevator)labels.push(`⇅ ${x.elevator} ${w.elevator}`);return labels.join(' · ');}
function render(force=false){const root=$('dl206CrossSection');if(!root)return;const s=stats(),w=t();if(!s)return;
 const signature=JSON.stringify({s,lang:lang(),expanded});if(!force&&signature===lastRender)return;lastRender=signature;
 $('dl206Heading').textContent='🏢 '+w.title;$('dl206Toggle').textContent=expanded?w.collapse:w.expand;$('dl206Toggle').setAttribute('aria-expanded',String(expanded));
 const body=$('dl206Body');body.hidden=!expanded;
 if(!expanded)return;
 const rows=[...s.floors].reverse().map(f=>{
  const active=f.built&&f.z===s.active,connector=connectorLabels(f,w);
  const caption=f.built?`${f.cartons} ${w.cartons} (${f.stored} ${w.stored}) · ${f.units} ${w.units} · ${f.people} ${w.people}`:w.unbuilt;
  const extra=f.built?(f.z>1?`${f.racks} ${w.racks} · ${f.cargo} ${w.agvs} · ${f.jobs} ${w.jobs}`:`${f.cargo} ${w.agvs}`):w.building;
  const icons=f.z===1?'🚚 ▥ ⚙':f.built?'▥ ⇅ ⚙':'▱';
  return `<button type="button" class="dl206-level ${f.built?'built':'unbuilt'} ${active?'is-active':''}" data-dl206-floor="${f.z}" ${f.built?'':'disabled'} aria-current="${active?'true':'false'}" title="${f.built?w.map:w.unbuilt}">
     <span class="dl206-level-number">${f.z===1?'G':'L'+f.z}</span>
     <span class="dl206-level-main"><strong>${w.floor[f.z-1]} ${active?`<span class="dl206-current">● ${w.floorActive}</span>`:''}</strong><small>${caption}</small><small class="dl206-sub">${extra}</small>${connector?`<small class="dl206-links">${connector}</small>`:''}</span>
     <span class="dl206-silhouette" aria-hidden="true">${icons}</span></button>`;
 }).join('');
 body.innerHTML=`<div class="dl206-diagram"><div class="dl206-spine" aria-hidden="true"><span>⌂</span><span>─</span><span>─</span><span>▥</span></div><div class="dl206-stack">${rows}</div></div>
  <div class="dl206-foot"><span>⇅ ${s.inTransit} ${w.transfer} · ${s.jobs} ${w.jobs}</span><small>${w.note}</small></div>`;
}
function bind(){const root=$('dl206CrossSection');if(!root)return;expanded=window.innerWidth>750;
 $('dl206Toggle')?.addEventListener('click',()=>{expanded=!expanded;render(true)});
 root.addEventListener('click',e=>{const button=e.target.closest('[data-dl206-floor]');if(!button||button.disabled)return;const z=+button.dataset.dl206Floor;if(!window.DocklineFloors205?.selectFloor?.(z))return;if(window.innerWidth<=750)expanded=false;render(true);});
 document.addEventListener('change',e=>{if(e.target.id==='languageSelect'||e.target.id==='siteSelect')setTimeout(()=>render(true),120)});
 setInterval(()=>render(),1200);render(true);
}
window.DocklineMultiFloor206={stats,refresh:()=>render(true),selectFloor:z=>window.DocklineFloors205?.selectFloor?.(+z)};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
})();

