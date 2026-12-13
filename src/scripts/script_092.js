
/* Dockline v2.5.3 — read-only kinematic route planner.
 * The planner performs no inventory, payment, save, job or vehicle mutation.
 * Its swept motion primitives match the forklift's 0.91-tile wheelbase and
 * 0.60-radian steering limit; clients validate body clearance per sample.
 */
(()=>{'use strict';
const STEP=.5, WHEELBASE=.91, MAX_STEER=.60, HEADINGS=16;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const rounded=(v,step)=>Math.round(v/step);
function plan({start,goal,canOccupy,maxNodes=7500,allowReverse=true}){
 if(!Array.isArray(start)||!Array.isArray(goal)||start.length<3||goal.length<2||typeof canOccupy!=='function')
  return {route:[],blocked:true,reason:'invalid',expanded:0};
 const [sx,sy,sa]=start,[gx,gy]=goal;
 if(![sx,sy,sa,gx,gy].every(Number.isFinite))return {route:[],blocked:true,reason:'invalid',expanded:0};
 const dist=(x,y)=>Math.hypot(x-gx,y-gy);
 const startSafe=canOccupy(sx,sy,sa,[sx,sy,sa]);
 if(!startSafe)return {route:[],blocked:true,reason:'clearance',expanded:0};
 if(dist(sx,sy)<.22)return {route:[[sx,sy],[gx,gy]],blocked:false,reason:'aligned',expanded:0};
 const quant=(x,y,a)=>`${rounded(x,.30)},${rounded(y,.30)},${(Math.round((wrap(a)+Math.PI)/(Math.PI*2)*HEADINGS)+HEADINGS)%HEADINGS}`;
 // Priority queue; a consistent Euclidean travel-cost heuristic keeps the
 // route focused, while every expanded edge is sampled for true clearance.
 const heap=[],best=new Map();
 const push=n=>{heap.push(n);let i=heap.length-1;while(i){const p=(i-1)>>1;if(heap[p].f<=n.f)break;heap[i]=heap[p];i=p;}heap[i]=n;};
 const pop=()=>{const out=heap[0],last=heap.pop();if(!heap.length)return out;let i=0;while(i*2+1<heap.length){let k=i*2+1;if(k+1<heap.length&&heap[k+1].f<heap[k].f)k++;if(heap[k].f>=last.f)break;heap[i]=heap[k];i=k;}heap[i]=last;return out;};
 const first={x:sx,y:sy,a:wrap(sa),g:0,f:dist(sx,sy),prev:null,reverse:false};
 best.set(quant(sx,sy,sa),0);push(first);
 let expanded=0,closest=first,blockedByTraffic=false;
 while(heap.length&&expanded<maxNodes){
  const n=pop(),nk=quant(n.x,n.y,n.a);
  if(n.g>best.get(nk)+1e-7)continue;
  expanded++;
  if(dist(n.x,n.y)<dist(closest.x,closest.y))closest=n;
  if(dist(n.x,n.y)<.34){
   // A short straight final approach is offered only when it is geometrically
   // possible, never as a teleporting connection across an obstacle.
   const dd=dist(n.x,n.y),bearing=Math.atan2(gy-n.y,gx-n.x),angleErr=Math.abs(wrap(bearing-n.a));
   const backwards=Math.abs(wrap(bearing-n.a-Math.PI));
   if(dd<.14||angleErr<.28||allowReverse&&backwards<.28){
    let ok=true;for(let f=.25;f<=1.001;f+=.25){if(!canOccupy(n.x+(gx-n.x)*Math.min(1,f),n.y+(gy-n.y)*Math.min(1,f),n.a,[n.x,n.y,n.a])){ok=false;break;}}
    if(ok){const pts=[];for(let p=n;p;p=p.prev)pts.push([p.x,p.y]);pts.reverse();pts.push([gx,gy]);return {route:pts,blocked:false,reason:'ready',expanded,cost:n.g+dd};}
   }
  }
  const limit=allowReverse?2:1;
  for(let dir=0;dir<limit;dir++)for(const steer of [-1,0,1]){
   const sign=dir===0?1:-1, substeps=5,ss=STEP/substeps;
   let x=n.x,y=n.y,a=n.a,valid=true;
   for(let k=0;k<substeps;k++){
    a=wrap(a+sign*ss*Math.tan(steer*MAX_STEER)/WHEELBASE);
    const nx=x+sign*Math.cos(a)*ss,ny=y+sign*Math.sin(a)*ss;
    if(!canOccupy(nx,ny,a,[x,y,a])){valid=false;break;}
    x=nx;y=ny;
   }
   if(!valid)continue;
   const reverse=sign<0,penalty=(reverse?.18:0)+(steer!==0?.045:0)+(reverse!==n.reverse?.10:0);
   const g=n.g+STEP+penalty,k=quant(x,y,a);
   if(g>=(best.get(k)??Infinity)-1e-7)continue;
   best.set(k,g);push({x,y,a,g,f:g+dist(x,y),prev:n,reverse});
  }
 }
 return {route:[],blocked:true,reason:expanded>=maxNodes?'turning':'clearance',expanded,closest:[closest.x,closest.y]};
}
function routeClear(route,canOccupy){
 if(!Array.isArray(route)||!route.length)return false;
 for(let i=1;i<route.length;i++){
  const from=route[i-1],to=route[i];if(!Array.isArray(from)||!Array.isArray(to))return false;
  const a=Math.atan2(to[1]-from[1],to[0]-from[0]),d=Math.hypot(to[0]-from[0],to[1]-from[1]);
  for(let j=0;j<=Math.ceil(d/.1);j++){
   const f=Math.min(1,j/Math.max(1,Math.ceil(d/.1))),x=from[0]+(to[0]-from[0])*f,y=from[1]+(to[1]-from[1])*f;
   if(!canOccupy(x,y,a,from))return false;
  }
 }
 return true;
}
window.DocklineForkliftRoute253=Object.freeze({plan,routeClear});
})();

