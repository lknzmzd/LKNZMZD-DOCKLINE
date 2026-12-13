
/* Dockline v2.4.3 — articulated yard physics, obstacle collision and dock checks.
   Shared by visible game and authoritative native parking gateway. A legacy
   save without yard243 retains the unobstructed v2.4.2 dock geometry. */
(()=>{'use strict';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const finite=(n,f=0)=>Number.isFinite(n)?n:f;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const DEFAULT=()=>({x:.75,y:4.7,angle:.16,trailerAngle:.16,steer:0,speed:0,hits:0,jackknife:false,elapsed243:0,cooldown243:0});
function hydrate(d){if(!d||typeof d!=='object')return DEFAULT();
 d.x=clamp(finite(d.x,.75),-5,5);d.y=clamp(finite(d.y,4.7),-1,9);
 d.angle=clamp(finite(d.angle,.16),-1.25,1.25);d.trailerAngle=clamp(finite(d.trailerAngle,d.angle),-1.25,1.25);
 d.steer=clamp(finite(d.steer,0),-.65,.65);d.speed=clamp(finite(d.speed,0),-2,2);
 d.hits=Math.max(0,Math.floor(finite(d.hits,0)));d.jackknife=!!d.jackknife;
 d.elapsed243=clamp(finite(d.elapsed243,0),0,100000);d.cooldown243=clamp(finite(d.cooldown243,0),0,1);
 return d;
}
function bodyCorners(center,theta,len,width){const along=[Math.sin(theta),Math.cos(theta)],side=[Math.cos(theta),-Math.sin(theta)];
 return [[1,1],[1,-1],[-1,-1],[-1,1]].map(([f,g])=>({x:center.x+f*len/2*along[0]+g*width/2*side[0],y:center.y+f*len/2*along[1]+g*width/2*side[1]}));}
function geometry(d){d=hydrate(d);const ta=d.trailerAngle,ca=d.angle,
 trailerCenter={x:d.x+Math.sin(ta)*.90,y:d.y+Math.cos(ta)*.90},
 hinge={x:d.x+Math.sin(ta)*1.80,y:d.y+Math.cos(ta)*1.80},
 tractorCenter={x:hinge.x+Math.sin(ca)*.43,y:hinge.y+Math.cos(ca)*.43},
 trailer=bodyCorners(trailerCenter,ta,1.80,.72),tractor=bodyCorners(tractorCenter,ca,.94,.65);
 return {trailerCenter,hinge,tractorCenter,trailer,tractor,corners:trailer.concat(tractor),articulation:wrap(ca-ta)};}
const layout=o=>window.DocklineTruckYard243?.normalize(o)||({dockX:0,dockY:.86,halfWidth:.55,lateralTolerance:.43,obstacles:[]});
function project(points,ax,ay){let lo=Infinity,hi=-Infinity;for(const p of points){const v=p.x*ax+p.y*ay;lo=Math.min(lo,v);hi=Math.max(hi,v);}return [lo,hi];}
function overlap(poly,o){const rect=[{x:o.x-o.w/2,y:o.y-o.h/2},{x:o.x+o.w/2,y:o.y-o.h/2},{x:o.x+o.w/2,y:o.y+o.h/2},{x:o.x-o.w/2,y:o.y+o.h/2}];
 const axes=[[1,0],[0,1]];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];axes.push([-(b.y-a.y),b.x-a.x]);}
 for(const [ax,ay] of axes){const [a,b]=project(poly,ax,ay),[c,d]=project(rect,ax,ay);if(b<=c+1e-8||d<=a+1e-8)return false;}return true;}
function obstacleCheck(g,course){for(const o of course.obstacles||[])if(overlap(g.trailer,o)||overlap(g.tractor,o))return o;return null;}
function pointSegment(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy;
 const t=len?clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/len,0,1):0;
 return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);}
function polygonGap(poly,o){const box=[{x:o.x-o.w/2,y:o.y-o.h/2},{x:o.x+o.w/2,y:o.y-o.h/2},{x:o.x+o.w/2,y:o.y+o.h/2},{x:o.x-o.w/2,y:o.y+o.h/2}];
 if(overlap(poly,o))return 0;let result=Infinity;
 for(const [a,b] of [[poly,box],[box,poly]])for(const vertex of a)for(let i=0;i<b.length;i++)result=Math.min(result,pointSegment(vertex,b[i],b[(i+1)%b.length]));
 return result;
}
function distanceToObstacles(g,course){let closest=Infinity;
 for(const o of course.obstacles||[])closest=Math.min(closest,polygonGap(g.trailer,o),polygonGap(g.tractor,o));
 return closest;}
function sensors(d,course){d=hydrate(d);const y=layout(course),g=geometry(d),distance=d.y-y.dockY,
 lateral=Math.abs(d.x-y.dockX),trailerHeading=Math.abs(d.trailerAngle),cabHeading=Math.abs(d.angle),
 articulation=Math.abs(g.articulation),speed=Math.abs(d.speed);
 const boundary=g.corners.every(p=>p.x>=-2.37&&p.x<=2.37&&p.y>=.32&&p.y<=7.55),obstacle=obstacleCheck(g,y);
 const clearance=boundary&&!obstacle,obstacleDistance=distanceToObstacles(g,y);
 // The two rear corners must fit within the actual marked bay width.
 // Legacy v2.4.2 loads retain their original axle-only gate, not a new restriction.
 const rearFits=y.id==='legacy'||g.trailer.slice(2).every(p=>Math.abs(p.x-y.dockX)<=y.halfWidth+.08);
 const near=distance<=.70&&distance>=-.2,aligned=lateral<=Math.min(.43,y.lateralTolerance)&&trailerHeading<=.20&&cabHeading<=.30&&articulation<=.28&&rearFits;
 const stopped=speed<=.52;
 const parked=distance>=-.18&&distance<=.22&&aligned&&stopped&&clearance&&!d.jackknife;
 const reasons=[];if(obstacle)reasons.push('obstacle');if(!boundary)reasons.push('clearance');if(d.jackknife||articulation>.55)reasons.push('jackknife');
 if(lateral>Math.min(.43,y.lateralTolerance))reasons.push('lateral');if(!rearFits)reasons.push('bay');if(trailerHeading>.20||cabHeading>.30||articulation>.28)reasons.push('angle');
 if(speed>.52)reasons.push('speed');if(distance>.22)reasons.push('distance');if(distance<-.18)reasons.push('wall');
 return {distance,lateral,articulation,speed,clearance,boundary,rearFits,obstacle:!!obstacle,obstacleDistance,near,aligned,stopped,parked,reasons,layout:y,
  level:parked?'ready':!clearance||d.jackknife||distance<.02||obstacleDistance<.18?'danger':near?'near':'approach'};
}
function step(d,controls,dt,{assist=true,yard}={}){d=hydrate(d);dt=clamp(finite(dt),0,.06);if(!dt)return {drive:d,feedback:sensors(d,yard),collision:false};
 const before={x:d.x,y:d.y,angle:d.angle,trailerAngle:d.trailerAngle};d.elapsed243+=dt;d.cooldown243=Math.max(0,d.cooldown243-dt);
 const forward=!!controls.forward,reverse=!!controls.reverse,brake=!!controls.brake,left=!!controls.left,right=!!controls.right;
 const prior=sensors(d,yard),nearby=prior.near;
 if(brake)d.speed*=Math.exp(-11*dt);
 else if(reverse&&!forward)d.speed=Math.max(assist&&nearby?-0.82:-1.45,d.speed-2.0*dt);
 else if(forward&&!reverse)d.speed=Math.min(1.85,d.speed+2.2*dt);
 else d.speed*=Math.exp(-2.1*dt);
 const input=right&&!left?1:left&&!right?-1:0,steerTarget=input*(assist?.42:.59);
 d.steer+=(steerTarget-d.steer)*(1-Math.exp(-(assist?4.8:5.8)*dt));
 if(assist&&input===0&&Math.abs(d.speed)<.6)d.steer*=Math.exp(-1.8*dt);
 d.angle=clamp(d.angle+(d.speed/1.05)*Math.tan(d.steer)*dt*1.27,-1.2,1.2);
 d.trailerAngle=clamp(d.trailerAngle+(d.speed/1.80)*Math.sin(d.angle-d.trailerAngle)*dt*1.45,-1.20,1.20);
 const articulation=wrap(d.angle-d.trailerAngle);
 if(assist&&d.speed<0&&Math.abs(articulation)>.47)d.speed=Math.max(d.speed,-.10);
 if(assist&&d.speed<0&&Math.abs(articulation)>.54)d.speed=0;
 d.jackknife=Math.abs(articulation)>.76;
 if(d.jackknife){d.speed*=Math.exp(-6*dt);d.angle=clamp(d.trailerAngle+clamp(articulation,-.77,.77),-1.2,1.2);}
 // A close obstacle is a hazard, not a cosmetic cone. Assistance only warns/slows;
 // it cannot teleport, auto-steer, or complete a parking challenge.
 if(assist&&prior.obstacleDistance<.32&&d.speed<0)d.speed=Math.max(d.speed,-.38);
 d.x+=Math.sin(d.trailerAngle)*d.speed*dt*1.40;
 d.y+=Math.cos(d.trailerAngle)*d.speed*dt*1.40;
 const g=geometry(d),y=layout(yard),hit=obstacleCheck(g,y);let collision=false;
 if(hit||g.corners.some(p=>p.x<-2.37||p.x>2.37||p.y<.32||p.y>7.55)){
  collision=true;Object.assign(d,before);d.speed=0;d.steer*=.5;d.jackknife=false;
  if(d.cooldown243<=0){d.hits++;d.cooldown243=.38;}
 }
 return {drive:d,feedback:sensors(d,yard),collision,collisionType:hit?'obstacle':collision?'boundary':null};
}
window.DocklineTruckPhysics242={version:'2.4.3',defaults:DEFAULT,hydrate,geometry,sensors,step,overlap,obstacleCheck};
})();

