
/* Dockline v3.5.1 — precise cargo selection and original single-carton putaway.
   UI adapter only. Native putawayEligible/assignBox make the final decision.
   All UI state is transient, never serialized into the v:5 company. */
(()=>{'use strict';
const Q=()=>window.DocklineQA,V=()=>window.DocklineV349;
const L={
 en:{title:'PRECISE RACK PLACEMENT',choose:'Choose a rack',close:'Hide placement',tap:'Tap a highlighted rack or choose below',rack:'Rack',level:'Level',column:'Column',place:'Place this carton',confirm:'Confirm single-carton putaway',cancel:'Cancel',confirmText:'Create one original putaway job for carton',blocked:'No reachable unreserved rack address for this carton',invalid:'This rack / slot is no longer eligible. Choose another.',success:'Native putaway job queued',failure:'Placement was rejected by the game',overlap:'CARTONS AT THIS SPOT',search:'Find carton ID / SKU',no:'No matching cartons',n:'cartons overlap — choose the exact carton',map:'Eligible racks are highlighted on the map',select:'Select carton',gone:'Carton moved or the warehouse changed',help:'The original game moves the carton via its worker/lift and C01 path; no instant teleport or new cargo.',assigned:'Already assigned'},
 de:{title:'PRÄZISE REGALZUWEISUNG',choose:'Regal auswählen',close:'Platzierung schließen',tap:'Markiertes Regal antippen oder unten auswählen',rack:'Regal',level:'Ebene',column:'Spalte',place:'Diesen Karton zuweisen',confirm:'Einzelne Einlagerung bestätigen',cancel:'Abbrechen',confirmText:'Original-Einlagerungsauftrag für Karton erstellen',blocked:'Kein erreichbarer freier Regalplatz für diesen Karton',invalid:'Regalplatz nicht mehr zulässig. Andere Adresse wählen.',success:'Original-Einlagerungsauftrag erstellt',failure:'Einlagerung vom Spiel abgelehnt',overlap:'KARTONS AN DIESER POSITION',search:'Kartonnummer / SKU suchen',no:'Keine passenden Kartons',n:'Kartons überlappen — genauen Karton wählen',map:'Geeignete Regale sind markiert',select:'Karton wählen',gone:'Karton verschoben oder Lager gewechselt',help:'Originaltransport über Mitarbeiter/Lift und C01, keine sofortige Umlagerung.',assigned:'Bereits zugewiesen'},
 pl:{title:'DOKŁADNE ODKŁADANIE',choose:'Wybierz regał',close:'Ukryj odkładanie',tap:'Dotknij oznaczonego regału lub wybierz poniżej',rack:'Regał',level:'Poziom',column:'Kolumna',place:'Odłóż ten karton',confirm:'Potwierdź jeden karton',cancel:'Anuluj',confirmText:'Utwórz oryginalne zadanie odkładania kartonu',blocked:'Brak wolnego, dostępnego miejsca dla tego kartonu',invalid:'To miejsce nie jest już dostępne. Wybierz inne.',success:'Zlecono oryginalne zadanie odkładania',failure:'Gra odrzuciła odkładanie',overlap:'KARTONY W TYM MIEJSCU',search:'Szukaj ID kartonu / SKU',no:'Brak pasujących kartonów',n:'kartonów nakłada się — wybierz właściwy',map:'Dostępne regały zaznaczono na mapie',select:'Wybierz karton',gone:'Karton przeniesiony lub zmiana magazynu',help:'Oryginalna trasa przez pracownika/windę i C01, bez teleportacji.',assigned:'Już przypisany'},
 az:{title:'DƏQİQ RƏF YERLƏŞDİRMƏ',choose:'Rəf seç',close:'Yerləşdirməni gizlət',tap:'İşarələnmiş rəfə toxun və ya aşağıdan seç',rack:'Rəf',level:'Mərtəbə',column:'Sütun',place:'Bu qutunu yerləşdir',confirm:'Tək qutunu təsdiqlə',cancel:'Ləğv et',confirmText:'Qutu üçün orijinal yerləşdirmə tapşırığı yarat',blocked:'Bu qutu üçün əlçatan boş rəf yeri yoxdur',invalid:'Bu yer artıq uyğun deyil. Başqa ünvan seç.',success:'Orijinal yerləşdirmə işi yaradıldı',failure:'Oyun yerləşdirməni rədd etdi',overlap:'BU YERDƏKİ QUTULAR',search:'Qutu ID / SKU axtar',no:'Uyğun qutu yoxdur',n:'qutu üst-üstədir — dəqiq qutunu seç',map:'Uyğun rəflər xəritədə işarələnib',select:'Qutu seç',gone:'Qutu köçüb və ya anbar dəyişib',help:'Mövcud işçi/lift və C01 yolu istifadə olunur; ani köçürmə yoxdur.',assigned:'Artıq təyin olunub'},
 ru:{title:'ТОЧНОЕ РАЗМЕЩЕНИЕ',choose:'Выбрать стеллаж',close:'Скрыть размещение',tap:'Нажмите выделенный стеллаж или выберите ниже',rack:'Стеллаж',level:'Ярус',column:'Колонка',place:'Разместить этот короб',confirm:'Подтвердить один короб',cancel:'Отмена',confirmText:'Создать оригинальное задание для этого короба',blocked:'Нет свободного доступного места для этого короба',invalid:'Адрес более недоступен. Выберите другой.',success:'Создано оригинальное задание размещения',failure:'Игра отклонила размещение',overlap:'КОРОБКИ В ЭТОМ МЕСТЕ',search:'Поиск ID / SKU',no:'Нет совпадений',n:'коробок наложились — выберите нужный',map:'Доступные стеллажи подсвечены',select:'Выбрать короб',gone:'Короб перемещён или склад сменился',help:'Перевозка по исходным маршрутам персонала/подъёмника и C01.',assigned:'Уже назначен'}
};
const t=k=>{let l=window.DocklineI18n?.getLanguage?.()||'en';return (L[l]||L.en)[k]||L.en[k]||k;};
let opened=false,chosenRack='',chosenLevel=1,chosenColumn=2,pending=null,feedback='',scope='',overlapNode=null,highlightRacks=[];
const same=(a,b)=>a&&b&&a.type===b.type&&String(a.id)===String(b.id)&&String(a.site)===String(b.site);
const curr=()=>V()?.current?.();
const live=()=>{let ref=curr(),q=Q(),s=q?.state?.();if(!ref||ref.type!=='carton'||!s||String(ref.site)!==String(q.currentSiteId()))return null;return s.boxes.find(b=>String(b.id)===String(ref.id))||null;};
const eligible=(b,k,l,c)=>!!(b&&b.status==='sorted'&&Q()?.putawayEligible?.(b.id,k,l,c));
const rackName=k=>{const [x,y]=String(k).split(',').map(Number);let a='',n=x;do{a=String.fromCharCode(65+n%26)+a;n=Math.floor(n/26)-1;}while(n>=0);return a+(y+1);};
const racks=()=>Object.keys(Q()?.state?.()?.racks||{}).sort((a,b)=>rackName(a).localeCompare(rackName(b),undefined,{numeric:true}));
function choices(b,k){const r=Q()?.state?.()?.racks?.[k],out=[];if(!r)return out;for(let l=1;l<=r.levels;l++)for(let c of [2,3,4])if(eligible(b,k,l,c))out.push({l,c});return out;}
function renderNow(){V()?.showPanel?.(true);}
function resetFor(ref){const tag=ref?String(ref.site)+'|'+ref.type+'|'+String(ref.id):'';if(scope!==tag){scope=tag;opened=false;pending=null;feedback='';chosenRack='';chosenLevel=1;chosenColumn=2;highlightRacks=[];removeOverlap();}}
function signature(ref,b){resetFor(ref);return [opened,chosenRack,chosenLevel,chosenColumn,pending?pending.key:'',feedback].join('|');}
function el(tag,cls,value){const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n;}
function btn(text,action){let b=el('button','dl351-btn',text);b.type='button';b.dataset.dl351=action;return b;}
function options(name,entries,value){const s=el('select','dl351-select');s.dataset.dl351Change=name;for(let [id,label] of entries){const o=el('option','',label);o.value=id;s.append(o);}s.value=String(value);return s;}
function row(name,n){const r=el('label','dl351-row');r.append(el('span','',name),n);return r;}
function decorate(panel,ref,b,section){resetFor(ref);if(ref.type!=='carton'||b.status!=='sorted')return;
 const wrapper=el('section','dl351-cargo');wrapper.append(el('div','dl351-title',t('title')));const top=btn(opened?t('close'):t('choose'),'toggle');top.classList.add('dl351-primary');wrapper.append(top);
 if(opened){let keys=racks().filter(k=>choices(b,k).length);highlightRacks=keys;
  wrapper.append(el('p','dl351-hint',keys.length?t('tap'):t('blocked')));
  if(keys.length){if(!keys.includes(chosenRack))chosenRack=keys[0];let locs=choices(b,chosenRack),levels=[...new Set(locs.map(x=>x.l))];
   if(!levels.includes(chosenLevel))chosenLevel=levels[0];let columns=locs.filter(x=>x.l===chosenLevel).map(x=>x.c);if(!columns.includes(chosenColumn))chosenColumn=columns[0];
   wrapper.append(row(t('rack'),options('rack',keys.map(k=>[k,rackName(k)]),chosenRack)));
   wrapper.append(row(t('level'),options('level',levels.map(l=>[l,'L'+String(l).padStart(2,'0')]),chosenLevel)));
   wrapper.append(row(t('column'),options('column',columns.map(c=>[c,'C0'+c]),chosenColumn)));
   wrapper.append(el('p','dl351-location',`${rackName(chosenRack)} · L${String(chosenLevel).padStart(2,'0')} · C0${chosenColumn}`));
   const submit=btn(t('place'),'prepare');submit.classList.add('dl351-primary');wrapper.append(submit);
  }
  wrapper.append(el('p','dl351-hint',t('help')));
  if(pending&&same(pending.ref,ref)){const confirm=el('div','dl351-confirm');confirm.append(el('p','',t('confirmText')+' #'+ref.id+' → '+rackName(pending.rack)+' L'+pending.level+' C0'+pending.column));confirm.append(btn(t('confirm'),'confirm'),btn(t('cancel'),'cancel'));wrapper.append(confirm);}
 }
 if(feedback)wrapper.append(el('p','dl351-feedback',feedback));section.before(wrapper);
}
function onChange(action,value){const b=live();if(!b||b.status!=='sorted')return;pending=null;feedback='';
 if(action==='rack'&&Q()?.state?.()?.racks?.[value]){chosenRack=value;chosenLevel=1;chosenColumn=2;}
 else if(action==='level'&&Number.isInteger(+value)){chosenLevel=+value;chosenColumn=2;}
 else if(action==='column'&&[2,3,4].includes(+value))chosenColumn=+value;
 renderNow();}
function command(act){const ref=curr(),b=live();if(!ref||!b||b.status!=='sorted'){pending=null;opened=false;feedback=t('gone');renderNow();return false;}
 if(act==='toggle'){opened=!opened;pending=null;feedback='';renderNow();return true;}
 if(act==='cancel'){pending=null;feedback='';renderNow();return true;}
 if(act==='prepare'){if(!eligible(b,chosenRack,chosenLevel,chosenColumn)){feedback=t('invalid');pending=null;renderNow();return false;}
  pending={ref:{...ref},rack:chosenRack,level:chosenLevel,column:chosenColumn,key:[ref.site,ref.id,chosenRack,chosenLevel,chosenColumn].join('|')};feedback='';renderNow();return true;}
 if(act==='confirm'){const p=pending;pending=null;if(!p||!same(p.ref,ref)||!eligible(b,p.rack,p.level,p.column)){feedback=t('invalid');renderNow();return false;}
  // Recheck all native constraints immediately before the original assignBox call.
  const site=Q().currentSiteId(),before=Q().state().jobs.length,wasCash=Q().state().cash;
  Q().assignBox(b.id,p.rack,p.level,p.column);
  const ok=b.status==='assigned'&&b.target?.rack===p.rack&&b.target.level===p.level&&b.target.column===p.column&&Q().state().jobs.length===before+1&&Q().currentSiteId()===site;
  feedback=ok?t('success'):t('failure');opened=false;renderNow();return ok;
 }
 return false;}
function rackTap(x,y){const b=live();if(!b||b.status!=='sorted')return false;const k=`${x},${y}`;if(!Q()?.state?.()?.racks?.[k])return false;
 opened=true;pending=null;const locs=choices(b,k);if(!locs.length){feedback=t('invalid');renderNow();return true;}
 chosenRack=k;chosenLevel=locs[0].l;chosenColumn=locs[0].c;feedback='';renderNow();return true;}
function drawRackHighlights(ctx,project,camera){const b=live();if(!opened||!b||b.status!=='sorted'||!highlightRacks.length)return;const sc=camera()?.scale||1;
 ctx.save();for(const k of highlightRacks.slice(0,100)){const [x,y]=k.split(',').map(Number);const p=project(x+.5,y+.5,9);if(!p)continue;const picked=k===chosenRack;ctx.beginPath();ctx.arc(p[0],p[1],Math.max(picked?14:9,(picked?18:12)*sc),0,2*Math.PI);ctx.strokeStyle=picked?'#ffdf86':'#8effc0';ctx.lineWidth=picked?3:2;ctx.setLineDash(picked?[]:[4,3]);ctx.stroke();}ctx.restore();}
function removeOverlap(){overlapNode?.remove();overlapNode=null;}
function chooseOverlap(all,x,y){const ids=[...new Map(all.filter(c=>c.type==='carton').map(c=>[String(c.id),c])).values()];if(ids.length<2)return false;
 removeOverlap();const scene=document.getElementById('scene'),floor=document.getElementById('floor');if(!scene||!floor)return false;
 const sr=scene.getBoundingClientRect(),fr=floor.getBoundingClientRect(),root=el('div','dl351-overlap');root.id='dl351Overlap';root.setAttribute('role','dialog');root.setAttribute('aria-label',t('overlap'));root.dataset.site=String(Q()?.currentSiteId());
 const head=el('div','dl351-overlap-head');head.append(el('strong','',t('overlap')),btn('×','dismiss'));root.append(head,el('small','',ids.length+' '+t('n')));
 const find=el('input','dl351-search');find.type='search';find.placeholder=t('search');find.setAttribute('aria-label',t('search'));root.append(find);
 const list=el('div','dl351-list');root.append(list);let q='';
 const show=()=>{list.replaceChildren();let count=0;const state=Q()?.state?.();for(const r of ids){const b=state?.boxes?.find(b=>String(b.id)===String(r.id));if(!b)continue;const title=`#${b.id} · ${b.sku||''} · ${b.qty??'?'} · ${b.status||''}`;if(!title.toLowerCase().includes(q))continue;const n=btn(title,'select');n.dataset.cargoId=String(b.id);list.append(n);count++;}if(!count)list.append(el('p','dl351-hint',t('no')));};
 find.addEventListener('input',()=>{q=find.value.toLowerCase().trim();show();});show();
 scene.append(root);overlapNode=root;
 const cx=x-sr.left,cy=y-sr.top;root.style.left=Math.max(5,Math.min(cx+14,Math.max(5,sr.width-275)))+'px';root.style.top=Math.max(5,Math.min(cy+12,Math.max(5,sr.height-235)))+'px';find.focus({preventScroll:true});return true;}
function bind(){document.addEventListener('click',ev=>{const target=ev.target.closest?.('[data-dl351]');if(!target)return;
 if(overlapNode?.contains(target)){ev.preventDefault();ev.stopPropagation();if(target.dataset.dl351==='dismiss'){removeOverlap();return;}
  if(target.dataset.dl351==='select'){const id=target.dataset.cargoId,site=overlapNode.dataset.site;removeOverlap();if(String(Q()?.currentSiteId())===String(site))V()?.select?.('carton',id);}return;}
 if(!document.getElementById('dl349Panel')?.contains(target))return;ev.preventDefault();ev.stopPropagation();command(target.dataset.dl351);
 },true);
 document.addEventListener('change',ev=>{const n=ev.target.closest?.('[data-dl351-change]');if(!n||!document.getElementById('dl349Panel')?.contains(n))return;onChange(n.dataset.dl351Change,n.value);},true);
 document.addEventListener('pointerdown',ev=>{if(overlapNode&&!overlapNode.contains(ev.target)&&!ev.target.closest?.('#floor'))removeOverlap();},true);
 document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&overlapNode){removeOverlap();ev.stopPropagation();}},true);
}
window.DocklineV351={version:'3.5.1',decorate,signature,chooseOverlap,rackTap,drawRackHighlights,command,choices:(id,k)=>{const b=Q()?.state?.()?.boxes?.find(x=>String(x.id)===String(id));return choices(b,k);},state:()=>({opened,chosenRack,chosenLevel,chosenColumn,pending:pending?{...pending}:null,feedback,overlap:!!overlapNode})};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
})();

