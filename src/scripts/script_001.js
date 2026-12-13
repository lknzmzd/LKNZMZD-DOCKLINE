
/* Dockline v6.9: map-local multi-pointer input. No game state is changed until a confirmed tap. */
(() => {
  'use strict';
  function attach(canvas, camera) {
    if (!canvas) return null;
    const fingers = new Map();
    const threshold = 8;
    let gesture = null, suppressTap = false, moved = false;
    let lastTap = null;
    const local = (p) => { const r = canvas.getBoundingClientRect(); return {x:p.x-r.left, y:p.y-r.top}; };
    const midpoint = (a,b) => ({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
    const distance = (a,b) => Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
    function two() {
      const list=[...fingers.values()];
      if(list.length<2)return;
      const center=local(midpoint(list[0],list[1]));
      gesture={startZoom:camera.getZoom(),startDist:distance(list[0],list[1]),world:camera.screenToWorld(center.x,center.y)};
      suppressTap=true;
      moved=true;
    }
    function stop(e){e.preventDefault();e.stopImmediatePropagation();}
    canvas.addEventListener('pointerdown',e=>{
      if(e.pointerType==='mouse')return;
      stop(e);
      if(fingers.has(e.pointerId))return;
      fingers.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY});
      try{canvas.setPointerCapture(e.pointerId);}catch(_){}
      if(fingers.size===1){moved=false;suppressTap=false;gesture=null;}
      if(fingers.size>=2)two();
      window.dispatchEvent(new CustomEvent('dockline:gesture',{detail:{active:true}}));
    },true);
    canvas.addEventListener('pointermove',e=>{
      if(e.pointerType==='mouse')return;
      stop(e);
      const old=fingers.get(e.pointerId);if(!old)return;
      const deltaX=e.clientX-old.x,deltaY=e.clientY-old.y;
      old.x=e.clientX;old.y=e.clientY;
      if(Math.hypot(old.x-old.startX,old.y-old.startY)>threshold)moved=true;
      if(fingers.size>=2){
        if(!gesture)two();
        const pts=[...fingers.values()];
        const mid=local(midpoint(pts[0],pts[1]));
        const factor=distance(pts[0],pts[1])/gesture.startDist;
        camera.setZoomAnchored(gesture.startZoom*factor,gesture.world,mid.x,mid.y);
        camera.changed();
      } else if(moved){camera.pan(deltaX,deltaY);camera.changed();}
    },true);
    function end(e,cancel=false){
      if(e.pointerType==='mouse')return;
      stop(e);
      const p=fingers.get(e.pointerId);if(!p)return;
      fingers.delete(e.pointerId);
      try{if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);}catch(_){}
      if(!cancel&&!fingers.size&&!moved&&!suppressTap){
        const xy=local(p);
        const now=performance.now();
        const wasDouble=lastTap&&now-lastTap.at<340&&Math.hypot(lastTap.x-xy.x,lastTap.y-xy.y)<26;
        if(wasDouble&&camera.canDoubleTap?.()){
          camera.zoomAt(1.45,xy.x,xy.y);camera.changed();lastTap=null;
        }else{camera.tap(xy.x,xy.y);lastTap={x:xy.x,y:xy.y,at:now};}
      }
      if(fingers.size===1){
        // Remaining finger may pan, but must never trigger a build or purchase.
        const remain=[...fingers.values()][0];remain.startX=remain.x;remain.startY=remain.y;
        moved=false;suppressTap=true;gesture=null;
      } else if(!fingers.size){gesture=null;suppressTap=false;moved=false;window.dispatchEvent(new CustomEvent('dockline:gesture',{detail:{active:false}}));}
    }
    canvas.addEventListener('pointerup',e=>end(e),true);
    canvas.addEventListener('pointercancel',e=>end(e,true),true);
    canvas.addEventListener('lostpointercapture',e=>{if(e.pointerType==='mouse'||!fingers.has(e.pointerId))return;end(e,true);},true);
    return {active:()=>fingers.size,reset:()=>{fingers.clear();gesture=null;suppressTap=true;}};
  }
  window.DocklineTouch={attach};
})();

