
/* Dockline v2.4.4 — pure parking-camera geometry, directional bumper sensors,
   articulated reverse trajectory preview, post-attempt evidence. No economy writes. */
(()=>{'use strict';
const F=()=>window.DocklineTruckPhysics242,Y=()=>window.DocklineTruckYard243;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const direction=a=>({x:Math.sin(a),y:Math.cos(a)});
function rayBox(p,dir,b){
 let tMin=-Infinity,tMax=Infinity;
 for(const [k,lo,hi] of [['x',b.x-b.w/2,b.x+b.w/2],['y',b.y-b.h/2,b.y+b.h/2]]){
  if(Math.abs(dir[k])<1e-10){if(p[k]<lo||p[k]>hi)return Infinity;continue;}
  const a=(lo-p[k])/dir[k],z=(hi-p[k])/dir[k];tMin=Math.max(tMin,Math.min(a,z));tMax=Math.min(tMax,Math.max(a,z));
  if(tMin>tMax)return Infinity;
 }
 return tMax<0?Infinity:Math.max(0,tMin);
}
function rayBoundary(p,dir){const box={xmin:-2.37,xmax:2.37,ymin:.32,ymax:7.55};
 if(p.x<box.xmin||p.x>box.xmax||p.y<box.ymin||p.y>box.ymax)return 0;
 let best=Infinity;
 for(const [k,lo,hi] of [['x',box.xmin,box.xmax],['y',box.ymin,box.ymax]]){
  if(Math.abs(dir[k])<1e-9)continue;
  const limit=dir[k]>0?hi:lo;
  best=Math.min(best,Math.max(0,(limit-p[k])/dir[k]));
 }
 return best;
}
function bumperDistance(pts,angle,course,front){
 const v=direction(angle),dir=front?v:{x:-v.x,y:-v.y};
 const origins=[pts[0],pts[1],{x:(pts[0].x+pts[1].x)/2,y:(pts[0].y+pts[1].y)/2}];
 let best={distance:Infinity,kind:'none',obstacle:null};
 for(const p of origins){
  const edge=rayBoundary(p,dir);if(edge<best.distance)best={distance:edge,kind:'boundary',obstacle:null};
  for(const o of course.obstacles||[]){const dist=rayBox(p,dir,o);if(dist<best.distance)best={distance:dist,kind:o.type||'obstacle',obstacle:o};}
 }
 return best;
}
function proximity(d,yard){const g=F().geometry(d),course=Y()?.normalize(yard)||F().sensors(d,yard).layout;
 const front=bumperDistance(g.tractor.slice(0,2),d.angle,course,true);
 const rear=bumperDistance(g.trailer.slice(2,4),d.trailerAngle,course,false);
 // SAT overlap is authoritative: even an obstruction outside the three
 // forward-looking rays must be called out if the vehicle is already touching it.
 for(const o of course.obstacles||[]){
  if(F().overlap(g.tractor,o)){front.distance=0;front.kind=o.type;front.obstacle=o;}
  if(F().overlap(g.trailer,o)){rear.distance=0;rear.kind=o.type;rear.obstacle=o;}
 }
 return {front,rear,layout:course};
}
function predict(d,yard,{assist=true,left=false,right=false,seconds=2.4}={}){
 const clone={...d},path=[{x:clone.x,y:clone.y,angle:clone.trailerAngle}],step=.12,max=Math.ceil(clamp(seconds,.3,4)/step);
 let collision=false;
 for(let i=0;i<max;i++){
  const r=F().step(clone,{reverse:true,left,right,brake:false},step,{assist,yard});
  path.push({x:clone.x,y:clone.y,angle:clone.trailerAngle});
  if(r.collision){collision=true;break;}
 }
 return {path,collision};
}
function mirrorObjects(d,yard){const course=Y()?.normalize(yard)||F().sensors(d,yard).layout;
 const a=d.trailerAngle,forward=direction(a),side={x:forward.y,y:-forward.x};
 return (course.obstacles||[]).map(o=>{const dx=o.x-d.x,dy=o.y-d.y;
  return {side:dx*side.x+dy*side.y,behind:-(dx*forward.x+dy*forward.y),type:o.type,span:Math.max(o.w,o.h)};
 }).filter(o=>o.behind>-.6&&o.behind<5).sort((a,b)=>a.behind-b.behind);
}
function analysis(d,yard,assist){const s=F().sensors(d,yard),score=Y()?.grade(d,s.layout,assist);
 return {score,penalties:{contacts:15*Math.max(0,Math.floor(d.hits||0)),time:+(Math.max(0,(d.elapsed243||0)-(s.layout.par||55))*.8).toFixed(1),assistance:assist?5:0},elapsed:Math.round(d.elapsed243||0),hits:Math.max(0,d.hits||0),angle:Math.round(s.articulation*180/Math.PI),offset:Math.round(s.lateral*100),speed:+s.speed.toFixed(2),parked:s.parked,reasons:[...s.reasons],par:s.layout.par||55,assist:!!assist};
}
window.DocklineTruckPrecision244={version:'2.4.4',proximity,predict,mirrorObjects,analysis,rayBox};
})();

