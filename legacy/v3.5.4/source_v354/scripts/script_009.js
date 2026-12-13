
/* Optional Telegram Mini App bridge. Never trusts client initData for account authentication. */
(() => {
 'use strict';
 const getWebApp=()=>window.Telegram?.WebApp;
 let webapp=null,inside=false;
 let initialized=false;
 const bridge={isTelegram:false};
 const safe=(fn)=>{try{fn();}catch(_){/* browser and older Telegram versions remain supported */}};
 function applyViewport(){
   const root=document.documentElement;
   if(inside){
     const h=webapp.viewportStableHeight||webapp.viewportHeight;
     if(h)root.style.setProperty('--dockline-vh',h+'px');
     const inset=webapp.contentSafeAreaInset||{};
     const physical=webapp.safeAreaInset||{};
     if(Number.isFinite(inset.top))root.style.setProperty('--tg-content-safe-area-inset-top',inset.top+'px');
     if(Number.isFinite(inset.bottom))root.style.setProperty('--tg-content-safe-area-inset-bottom',inset.bottom+'px');
     if(Number.isFinite(physical.bottom))root.style.setProperty('--tg-safe-area-inset-bottom',physical.bottom+'px');
     const theme=webapp.themeParams||{};
     if(theme.bg_color)root.style.setProperty('--tg-game-background',theme.bg_color);
     root.classList.add('in-telegram');
   }
 }
 function overlayOpen(){return !document.getElementById('worldOverlay')?.classList.contains('hidden')||document.getElementById('gameGuide')?.open||document.body.classList.contains('mobile-ops-open')||(!document.body.classList.contains('builder-hidden')&&window.innerWidth<=830);}
 function syncBack(){if(!inside)return;safe(()=>overlayOpen()?webapp.BackButton.show():webapp.BackButton.hide());}
 function dismiss(){
   const guide=document.getElementById('gameGuide');if(guide?.open){guide.close();return;}
   const world=document.getElementById('worldOverlay');if(world&&!world.classList.contains('hidden')){document.getElementById('worldClose')?.click();return;}
   if(!document.body.classList.contains('builder-hidden')&&window.innerWidth<=830){document.getElementById('closeBuilder')?.click();return;}
   document.body.classList.remove('mobile-ops-open');
   window.dispatchEvent(new Event('dockline:mobilepanel'));
 }
 function initialize(){
   if(initialized||!document.body)return;
   webapp=getWebApp();inside=Boolean(webapp?.initData && typeof webapp.ready==='function');
   if(!inside)return;initialized=true;bridge.isTelegram=true;
   safe(()=>webapp.ready());
   safe(()=>webapp.expand());
   applyViewport();
   safe(()=>webapp.onEvent('viewportChanged',applyViewport));
   safe(()=>webapp.onEvent('themeChanged',applyViewport));
   safe(()=>webapp.onEvent('safeAreaChanged',applyViewport));
   safe(()=>webapp.onEvent('contentSafeAreaChanged',applyViewport));
   safe(()=>webapp.onEvent('backButtonClicked',dismiss));
   const observer=new MutationObserver(syncBack);
   const world=document.getElementById('worldOverlay'),guide=document.getElementById('gameGuide');
   if(world)observer.observe(world,{attributes:true,attributeFilter:['class']});
   if(guide)observer.observe(guide,{attributes:true,attributeFilter:['open']});
   observer.observe(document.body,{attributes:true,attributeFilter:['class']});
   window.addEventListener('dockline:mobilepanel',syncBack);
   window.addEventListener('dockline:worldclose',()=>safe(()=>webapp.enableVerticalSwipes?.()));
   document.addEventListener('visibilitychange',()=>{if(document.hidden)safe(()=>webapp.enableVerticalSwipes?.());});
   window.addEventListener('resize',applyViewport);
   window.addEventListener('orientationchange',applyViewport);
   window.addEventListener('dockline:gesture',e=>{
      // Disabling only while actively interacting with a map avoids hijacking normal menus.
      if(e.detail?.active) safe(()=>webapp.disableVerticalSwipes?.());
      else safe(()=>webapp.enableVerticalSwipes?.());
   });
   syncBack();
 }
 bridge.refresh=()=>{applyViewport();syncBack();};
 bridge.initialize=initialize;
 bridge.dismiss=dismiss;
 window.DocklineTelegram=bridge;
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initialize);else initialize();
})();

