/* Dockline v3.5.8 — contextual selection performance and keyboard access.
   Intercepts the public presentation-only tap entrypoint, not native dispatch.
   All choices use original object IDs and the established v3.4.9 controller. */
(()=>{'use strict';
const V=()=>window.DocklineV349,Q=()=>window.DocklineQA;
const LOCALES={
 en:{title:'Select object',search:'Find ID, type or SKU',truck:'Truck',agent:'Worker / vehicle',carton:'Carton',none:'No matching objects',hint:'Choose the exact object · no job or cargo is changed'},
 de:{title:'Objekt auswählen',search:'ID, Typ oder Artikel suchen',truck:'Lkw',agent:'Mitarbeiter / Fahrzeug',carton:'Karton',none:'Keine Treffer',hint:'Genaues Objekt wählen · Aufträge und Fracht bleiben unverändert'},
 pl:{title:'Wybierz obiekt',search:'Znajdź ID, typ lub SKU',truck:'Ciężarówka',agent:'Pracownik / pojazd',carton:'Karton',none:'Brak wyników',hint:'Wybierz dokładny obiekt · bez zmian w zadaniach i ładunku'},
 az:{title:'Obyekti seç',search:'ID, növ və ya SKU axtar',truck:'Yük maşını',agent:'İşçi / nəqliyyat',carton:'Qutu',none:'Uyğun obyekt yoxdur',hint:'Dəqiq obyekti seç · yük və tapşırıqlar dəyişmir'},
 ru:{title:'Выбрать объект',search:'Найти ID, тип или SKU',truck:'Грузовик',agent:'Работник / транспорт',carton:'Коробка',none:'Нет совпадений',hint:'Выберите объект · грузы и задания не меняются'}
};
const locale=()=>{const key=window.DocklineI18n?.getLanguage?.()||'en';return LOCALES[key]?key:'en';};
const tr=k=>LOCALES[locale()][k]||LOCALES.en[k]||k;
let menu=null,options=[],site=null,originalTap=null,installed=false;
const str=x=>String(x),eq=(a,b)=>str(a)===str(b);
const node=(tag,cl,text)=>{const el=document.createElement(tag);if(cl)el.className=cl;if(text!==undefined)el.textContent=text;return el;};
function object(ref){const s=Q()?.state?.();if(!s)return null;
 if(ref.type==='truck')return s.vehicles?.find(v=>eq(v.id,ref.id)&&v.phase!=='gone');
 if(ref.type==='agent')return s.agents?.find(a=>eq(a.id,ref.id));
 if(ref.type==='carton')return s.boxes?.find(b=>eq(b.id,ref.id)&&!['shipped','depleted'].includes(b.status));
 return null;}
function candidates(x,y){const state=Q()?.state?.(),floor=document.getElementById('floor'),v=V();if(!state||state.tool!=='inspect'||!floor||!v)return [];
 const r=floor.getBoundingClientRect();if(x<r.left||y<r.top||x>r.right||y>r.bottom)return [];
 const mobile=window.matchMedia?.('(pointer:coarse)')?.matches||r.width<620;
 const c=Q()?.cameraState?.(),scale=c?.scale||1,touch=mobile?11:0;
 const ref=[];
 for(const a of state.agents||[])if(['worker','picker','packer','forklift','agv','lift','pickArm','packMachine','packbot'].includes(a.kind))ref.push([{type:'agent',id:a.id},a]);
 for(const t of state.vehicles||[])if(t.phase!=='gone')ref.push([{type:'truck',id:t.id},t]);
 for(const b of state.boxes||[])if(!['shipped','depleted'].includes(b.status))ref.push([{type:'carton',id:b.id},b]);
 const found=[];for(const [part,e] of ref){const w=v.entityWorld(part,e);if(!w)continue;const p=v.project(w.x,w.y,w.z||0);if(!p)continue;
  const d=Math.hypot(p[0]-(x-r.left),p[1]-(y-r.top));const radius=part.type==='truck'?Math.max(21,30*scale)+touch:part.type==='carton'?Math.max(13,12*scale)+touch:Math.max(15,15*scale)+touch;
  if(d<=radius)found.push({...part,site:Q().currentSiteId(),d,screen:p});}
 const order={truck:0,agent:1,carton:2};found.sort((a,b)=>a.d-b.d||order[a.type]-order[b.type]||str(a.id).localeCompare(str(b.id),undefined,{numeric:true}));
 return [...new Map(found.map(c=>[c.type+':'+str(c.id),c])).values()];}
function hide(){menu?.remove();menu=null;options=[];}
function choose(ref){if(!ref||!eq(ref.site,Q()?.currentSiteId())||!object(ref)){render();return false;}hide();return V()?.select?.(ref.type,ref.id)===true;}
function meta(c){const e=object(c);if(!e)return '';
 if(c.type==='carton')return [e.sku,e.qty!=null?e.qty+' units':'',e.status].filter(Boolean).join(' · ');
 if(c.type==='truck')return [e.kind,e.phase,e.dock].filter(Boolean).join(' · ');
 return [e.kind,e.phase,e.work!=null?'Job #'+e.work:''].filter(Boolean).join(' · ');}
function label(c){return `${tr(c.type)} #${c.id}`;}
function render(){if(!menu)return;const list=menu.querySelector('.dl357-list'),input=menu.querySelector('input');if(!list||!input)return;
 const value=input.value.trim().toLocaleLowerCase(),exactId=/^#?\d+$/.test(value)?value.replace(/^#/,''):null;list.replaceChildren();let count=0;
 for(const c of options){if(!eq(c.site,Q()?.currentSiteId())||!object(c))continue;const text=label(c)+' '+meta(c);
  if(value&&!(exactId!==null?str(c.id)===exactId:text.toLocaleLowerCase().includes(value)))continue;
  const b=node('button','dl357-choice');b.type='button';b.dataset.type=c.type;b.dataset.id=str(c.id);b.append(node('span','dl357-name',label(c)),node('span','dl357-meta',meta(c)));list.append(b);count++;}
 if(!count)list.append(node('div','dl357-empty',tr('none')));
 menu.querySelector('.dl357-title strong').textContent=`${tr('title')} · ${options.length}`;menu.querySelector('.dl357-foot').textContent=tr('hint');input.placeholder=tr('search');input.setAttribute('aria-label',tr('search'));
}
function open(found,x,y){hide();const scene=document.getElementById('scene'),floor=document.getElementById('floor');if(!scene||!floor)return false;
 options=found;site=Q()?.currentSiteId();const m=node('div','');m.id='dl357Chooser';m.dataset.site=str(site);m.setAttribute('role','dialog');m.setAttribute('aria-label',tr('title'));
 const head=node('div','dl357-title');head.append(node('strong','',tr('title')),node('button','','×'));head.querySelector('button').type='button';head.querySelector('button').dataset.close='true';head.querySelector('button').setAttribute('aria-label','Close');m.append(head);
 const search=node('input');search.type='search';search.setAttribute('autocomplete','off');m.append(search);
 const list=node('div','dl357-list');m.append(list,node('div','dl357-foot',tr('hint')));scene.append(m);menu=m;
 const sr=scene.getBoundingClientRect(),maxX=Math.max(5,sr.width-Math.min(315,sr.width-12)-5),maxY=Math.max(5,sr.height-Math.min(330,sr.height*.55)-5);
 m.style.left=Math.max(5,Math.min(x-sr.left+8,maxX))+'px';m.style.top=Math.max(5,Math.min(y-sr.top+7,maxY))+'px';
 m.addEventListener('click',event=>{const b=event.target.closest('button');if(!b)return;event.preventDefault();event.stopPropagation();if(b.dataset.close){hide();return;}const ref=options.find(c=>c.type===b.dataset.type&&eq(c.id,b.dataset.id));if(ref)choose(ref);});
 search.addEventListener('input',render);
 m.addEventListener('keydown',event=>{
  if(event.defaultPrevented||event.isComposing||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  const buttons=[...list.querySelectorAll('button.dl357-choice')],i=buttons.indexOf(document.activeElement);
  if(event.target===search&&event.key==='Enter'){event.preventDefault();event.stopPropagation();if(buttons.length===1)buttons[0].click();return;}
  if(event.key!=='ArrowDown'&&event.key!=='ArrowUp')return;
  if(event.target!==search&&i<0)return;
  event.preventDefault();event.stopPropagation();
  if(!buttons.length)return;
  if(event.key==='ArrowDown')buttons[Math.min(i+1,buttons.length-1)].focus();
  else if(i<=0)search.focus();else buttons[i-1].focus();
 });
 render();search.focus({preventScroll:true});return true;}
function tapped(x,y){hide();const found=candidates(x,y);if(!found.length)return false;
 if(found.length===1)return choose(found[0]);
 const first=found[0],second=found[1];
 // Exact visible geometry wins. A truck center tap must not be hijacked by cartons it carries.
 // If multiple same-position objects tie, provide the complete choice list instead.
 if(first.d<=3.5&&second.d-first.d>=2.1)return choose(first);
 return open(found,x,y);
}
function attach(){if(installed)return;const v=V();if(!v||!Q())return;originalTap=v.tap;v.tap=tapped;installed=true;
 document.addEventListener('pointerdown',e=>{if(menu&&!menu.contains(e.target)&&!e.target.closest?.('#floor'))hide();},true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu){hide();e.stopPropagation();}},true);
 document.addEventListener('dockline:languagechanged',render);
 const ensure=()=>{if(menu&&(!eq(site,Q()?.currentSiteId())||Q()?.state?.()?.tool!=='inspect'))hide();};
 window.addEventListener('resize',ensure);const cycle=()=>{ensure();requestAnimationFrame(cycle);};requestAnimationFrame(cycle);
}
window.DocklineV357={version:'3.5.8',tap:tapped,candidates,open:()=>!!menu,choices:()=>options.map(r=>({type:r.type,id:r.id,d:r.d})),close:hide,choose:(type,id)=>{const a=options.find(r=>r.type===type&&eq(r.id,id));return choose(a);},get hooked(){return installed;}};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',attach,{once:true});else attach();
})();
