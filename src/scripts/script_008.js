
/* Mobile navigation composes existing game controls; never alters simulation state. */
(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const isSmall=()=>window.matchMedia('(max-width:830px), (max-height:550px) and (pointer:coarse)').matches;
 const nav=$('mobileNav');
 const mapControls=$('mobileMapControls');
 const panel=$('worldControls');
 function showOperations(tab){
   if(tab)document.querySelector(`[data-tab="${tab}"]`)?.click();
   document.body.classList.add('mobile-ops-open');
   document.body.classList.add('builder-hidden');
   window.dispatchEvent(new Event('dockline:mobilepanel'));
 }
 function hideOperations(){document.body.classList.remove('mobile-ops-open');window.dispatchEvent(new Event('dockline:mobilepanel'));}
 function showBuilder(){
   hideOperations();
   if(document.body.classList.contains('builder-hidden'))$('builderToggle')?.click();
   window.dispatchEvent(new Event('dockline:mobilepanel'));
 }
 function pan(){
   document.querySelector('[data-tool="inspect"]')?.click();
   hideOperations();
   if(!document.body.classList.contains('builder-hidden'))$('closeBuilder')?.click();
 }
 function updateNav(){
   if(!nav)return;
   const hasWorld=!$('worldOverlay')?.classList.contains('hidden');
   nav.style.visibility=hasWorld?'hidden':'';
   const openOps=document.body.classList.contains('mobile-ops-open');
   const building=!document.body.classList.contains('builder-hidden');
   const managing=openOps&&!$('fleetPane')?.classList.contains('hidden');
   const active=hasWorld?'world':building?'build':openOps?(managing?'manage':'operations'):'warehouse';
   for(const b of nav.querySelectorAll('[data-mobile]'))b.classList.toggle('active',b.dataset.mobile===active);
 }
 nav?.addEventListener('click',e=>{
   const b=e.target.closest('[data-mobile]');if(!b)return;
   switch(b.dataset.mobile){
     case 'warehouse':pan();break;
     case 'world':hideOperations();$('worldOpen')?.click();break;
     case 'build':showBuilder();break;
     case 'operations':showOperations('receive');break;
     case 'manage':showOperations('fleet');break;
   }
   updateNav();
 });
 $('mobilePan')?.addEventListener('click',pan);
 $('mobilePlus')?.addEventListener('click',()=>$('plus')?.click());
 $('mobileMinus')?.addEventListener('click',()=>$('minus')?.click());
 $('mobileFit')?.addEventListener('click',()=>$('fit')?.click());
 $('mobileCloseOps')?.addEventListener('click',hideOperations);
 $('mobileStart')?.addEventListener('click',()=>$('run')?.click());
 $('mobileSpeed')?.addEventListener('click',()=>$('speed')?.click());
 $('worldPanelToggle')?.addEventListener('click',()=>{
   const closed=panel?.classList.toggle('world-panel-closed');
   $('worldPanelToggle').setAttribute('aria-expanded',String(!closed));
   $('worldPanelToggle').textContent=closed?'☷  Land & deliveries':'✕  Hide details';
 });
 function worldOpened(){
   hideOperations();
   if(isSmall()){
     panel?.classList.add('world-panel-closed');
     const btn=$('worldPanelToggle');if(btn){btn.setAttribute('aria-expanded','false');btn.textContent='☷  Land & deliveries';}
   }
   updateNav();
 }
 window.addEventListener('dockline:worldopen',worldOpened);
 window.addEventListener('dockline:worldclose',updateNav);
 window.addEventListener('dockline:mobilepanel',updateNav);
 window.addEventListener('resize',()=>{
   if(!isSmall()){document.body.classList.remove('mobile-ops-open');panel?.classList.remove('world-panel-closed');}
   updateNav();
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('mobile-ops-open'))hideOperations();});
 if(isSmall()){
   document.body.classList.add('builder-hidden');
   document.body.classList.remove('mobile-ops-open');
 }
 updateNav();
})();

