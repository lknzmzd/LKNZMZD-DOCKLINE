/* Dockline 3.6.1 — bounded shortest-path congestion tie-break. */
(()=>{'use strict';
const key=p=>p[0]+','+p[1];
function pressure(agents,self){
 const result=new Map();
 function add(p,n){if(!Array.isArray(p)||p.length<2||!p.every(Number.isFinite))return;
  const k=key(p);result.set(k,(result.get(k)||0)+n);}
 for(const a of agents||[]){
  if(a===self||String(a.id)===String(self.id)||!['agv','lift'].includes(a.kind))continue;
  add([Math.round(a.x),Math.round(a.y)],8);add(a.trafficTile,8);
  if(Array.isArray(a.route))a.route.slice(0,4).forEach((p,i)=>add(p,4-i));
 }
 return result;
}
function choose({baseline,width,height,passable,weights}){
 if(!Array.isArray(baseline)||baseline.length<3||!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width*height>100000)return baseline;
 const start=baseline[0],goal=baseline[baseline.length-1],max=baseline.length-1;
 const penalty=p=>weights.get(key(p))||0;
 const old=baseline.slice(1).reduce((sum,p)=>sum+penalty(p),0);
 if(!old)return baseline;
 const inside=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isInteger)&&p[0]>=0&&p[1]>=0&&p[0]<width&&p[1]<height;
 if(!inside(start)||!inside(goal))return baseline;
 const size=width*height,index=p=>p[1]*width+p[0],from=index(start),to=index(goal);
 const depth=new Int32Array(size).fill(-1),parent=new Int32Array(size).fill(-1),cost=new Float64Array(size).fill(Infinity),q=new Int32Array(size);
 depth[from]=0;cost[from]=0;q[0]=from;
 let head=0,tail=1;
 while(head<tail){
  const pos=q[head++],d=depth[pos];if(pos===to)break;if(d>=max)continue;
  const x=pos%width,y=(pos-x)/width;
  for(const p of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
   if(!inside(p)||!passable(p))continue;
   const n=index(p),nd=d+1,nc=cost[pos]+penalty(p);
   if(nd+Math.abs(p[0]-goal[0])+Math.abs(p[1]-goal[1])>max)continue;
   if(depth[n]===-1){depth[n]=nd;cost[n]=nc;parent[n]=pos;q[tail++]=n;}
   else if(depth[n]===nd&&nc<cost[n]){cost[n]=nc;parent[n]=pos;}
  }
 }
 if(depth[to]!==max||cost[to]>=old)return baseline;
 const route=[];for(let p=to;p!==-1;p=parent[p])route.push([p%width,Math.floor(p/width)]);
 return route.reverse();
}
window.DocklineV361={version:'3.6.1',pressure,choose};
})();
