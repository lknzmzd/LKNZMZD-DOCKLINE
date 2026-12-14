/* Dockline 3.7.1: optional zone slotting, native inbound putaway and picking. */
(()=>{'use strict';
const valid=n=>Number.isSafeInteger(n)&&n>=0;
const skuOK=k=>typeof k==='string'&&/^[A-Z0-9_-]{1,32}$/.test(k);
const isForward=loc=>!!loc&&Number.isInteger(loc.level)&&loc.level>=1&&loc.level<=2;
function rule(s,sku){const r=s.wmsSlotting?.rules;if(!r||!Object.hasOwn(r,sku))return null;const v=r[sku];return v&&valid(v.min)&&valid(v.max)&&v.min<v.max&&v.max<=10000?v:null;}
function configure(s,sku,min,max){if(!skuOK(sku)||!valid(min)||!valid(max)||min>=max||max>10000)return false;
 const old=s.wmsSlotting?.rules, rules=Object.create(null);if(old&&typeof old==='object')for(const k of Object.keys(old)){const v=rule(s,k);if(skuOK(k)&&v)rules[k]={min:v.min,max:v.max,refill:v.refill===true};}
 rules[sku]={min,max,refill:false};s.wmsSlotting={rules};return true;}
function clear(s,sku){if(rule(s,sku)){delete s.wmsSlotting.rules[sku];return true;}return false;}
function stock(s,sku){let forward=0,incoming=0,reserve=0,scanned=0;for(const b of s.boxes||[]){
 if(b.sku!==sku||b.unknown||b.isPickPackage||!valid(b.qty))continue;
 if(b.status==='stored'&&isForward(b.location))forward+=b.qty;
 else if(['stored','upperStored'].includes(b.status))reserve+=b.qty;
 else if((b.relocation372||['assigned','moving','cached'].includes(b.status))&&isForward(b.target))incoming+=b.qty;
 else if(b.status==='sorted')scanned+=b.qty;
 }return {forward,incoming,reserve,scanned,projected:forward+incoming};}
function demand(s,sku){let n=0;for(const o of s.outOffers||[]){const lines=window.DocklineWMS?.normalize(o.lines??[{sku:o.sku,qty:o.qty}]);if(lines)n=Math.max(n,lines.find(l=>l.sku===sku)?.qty||0);}return n;}
function choose(s,b,low,high,fallback,mode){
 const r=rule(s,b.sku);if(!r||mode!=='balanced'||b.unknown||b.isPickPackage||!valid(b.qty)||!b.qty)return fallback;
 const {projected}=stock(s,b.sku);
 if(projected>=r.max)r.refill=false;else if(projected<r.min)r.refill=true;
 const forward=low.find(x=>x.l===1||x.l===2),reserve=low.find(x=>x.l!==1&&x.l!==2)||high[0];
 if(r.refill&&projected<r.max&&forward&&projected+b.qty<=r.max)return forward;
 return reserve||fallback; // soft policy: native capacity and legal routes remain authoritative
}
function pickOrder(s,sku,boxes){if(!rule(s,sku))return boxes;return boxes.slice().sort((a,b)=>Number(b.status==='stored'&&isForward(b.location))-Number(a.status==='stored'&&isForward(a.location)));}
function report(s,sku){const r=rule(s,sku),v=stock(s,sku),d=demand(s,sku);return {...v,demand:d,gap:Math.max(0,d-v.projected),min:r?.min??null,max:r?.max??null,low:!!r&&v.projected<r.min};}
window.DocklineSlotting={version:'3.7.1',configure,clear,rule,stock,choose,pickOrder,report};
function init(){
 const pane=document.getElementById('storagePane');if(!pane||document.getElementById('dl371Slotting'))return;
 const el=(tag,t)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;return n;};
 const root=el('details');root.id='dl371Slotting';root.className='dl222-box';
 const sku=el('input');sku.placeholder='SKU e.g. APP';sku.maxLength=32;sku.setAttribute('aria-label','SKU');
 const min=el('input'),max=el('input');for(const [e,v,label] of [[min,5,'Minimum units'],[max,20,'Maximum units']]){e.type='number';e.min='0';e.max='10000';e.step='1';e.value=String(v);e.setAttribute('aria-label',label);}
 const body=el('div'),message=el('p');
 const refresh=()=>{const s=window.DocklineQA?.state?.();if(!s)return;body.replaceChildren();for(const k of Object.keys(s.wmsSlotting?.rules||{})){const r=rule(s,k);if(!r)continue;const v=report(s,k);body.append(el('p',k+' · min/max '+r.min+'/'+r.max+' · forward '+v.forward+' · inbound assigned '+v.incoming+' · reserve '+v.reserve+' · scanned '+v.scanned+' · largest offer gap '+v.gap+(v.low?' · BELOW MINIMUM':'')));}};
 function button(t,fn){const b=el('button',t);b.type='button';b.onclick=()=>{const q=window.DocklineQA;if(!q||q.operationBusy?.())return;try{fn(q);refresh();}catch(e){message.textContent=String(e.message||e);}};return b;}
 const key=()=>sku.value.trim().toUpperCase();
 root.append(el('summary','Forward stock · replenishment policy'),el('p','L01–L02 are the forward zone. Balanced putaway prioritizes eligible scanned cartons below the minimum until the maximum is reached. Whole cartons, native routes and capacity only; no reserve-to-forward transfers.'),sku,min,max,
 button('Save SKU policy',q=>{if(!configure(q.state(),key(),Number(min.value),Number(max.value))){message.textContent='Enter a SKU and integer min < max.';return;}q.persist();message.textContent='Policy saved for this warehouse.';}),
 button('Remove SKU policy',q=>{if(clear(q.state(),key()))q.persist();message.textContent='Policy removed.';}),
 button('Refresh',refresh),button('Assign scanned stock',q=>{q.autoAssign();message.textContent='Native putaway requested.';}),message,body);
 pane.querySelector('.panehead')?.after(root);root.addEventListener('toggle',()=>{if(root.open)refresh();});
}
function syncTitle(){const title=document.querySelector('meta[name="dockline-release-title"]')?.content;if(title)document.title=title;}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{syncTitle();init();},{once:true});else{syncTitle();init();}
window.addEventListener?.('load',syncTitle,{once:true});
})();
