
/* Dockline v2.4.3 — deterministic challenge courses & native yard geometry.
   This is a pure layout/progression helper. It cannot transfer goods or money.
   Native driving uses fixed profiles snapshotted into manual241.yard243; pre-2.4.3
   drives without one use the unobstructed legacy dock for save compatibility. */
(()=>{'use strict';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const clone=x=>JSON.parse(JSON.stringify(x));
const legacy={id:'legacy',dockX:0,dockY:.86,halfWidth:.55,lateralTolerance:.43,obstacles:[]};
const courses=[
 {id:'first',label:'first',dockX:0,dockY:.86,halfWidth:.70,lateralTolerance:.48,obstacles:[],par:37},
 {id:'narrow',label:'narrow',dockX:-.28,dockY:.86,halfWidth:.47,lateralTolerance:.25,obstacles:[{x:-1.80,y:2.10,w:.38,h:.65,type:'barrier'},{x:1.75,y:2.85,w:.35,h:.60,type:'barrier'}],par:50},
 {id:'cones',label:'cones',dockX:.28,dockY:.86,halfWidth:.47,lateralTolerance:.26,obstacles:[{x:-1.12,y:3.75,w:.42,h:.38,type:'cones'},{x:1.35,y:3.00,w:.35,h:.40,type:'cones'},{x:-1.28,y:2.24,w:.36,h:.38,type:'cones'}],par:62},
 {id:'industrial',label:'industrial',dockX:-.15,dockY:.86,halfWidth:.40,lateralTolerance:.29,obstacles:[{x:-1.56,y:1.55,w:.43,h:.72,type:'barrier'},{x:1.50,y:1.80,w:.42,h:.85,type:'barrier'},{x:1.67,y:3.55,w:.40,h:.52,type:'pallet'}],par:75}
];
const live=[
 {id:'live-standard',dockX:0,dockY:.86,halfWidth:.55,lateralTolerance:.43,obstacles:[{x:-1.87,y:3.32,w:.35,h:.48,type:'cones'}],par:55},
 {id:'live-bollards',dockX:0,dockY:.86,halfWidth:.55,lateralTolerance:.43,obstacles:[{x:-1.74,y:2.65,w:.32,h:.56,type:'barrier'},{x:1.83,y:3.43,w:.30,h:.48,type:'cones'}],par:60},
 {id:'live-cargo',dockX:0,dockY:.86,halfWidth:.52,lateralTolerance:.42,obstacles:[{x:-1.75,y:2.05,w:.35,h:.58,type:'pallet'},{x:1.83,y:3.58,w:.30,h:.52,type:'barrier'}],par:65}
];
function normalize(raw){if(!raw||typeof raw!=='object')return clone(legacy);
 const numeric=(v,d,a,b)=>Number.isFinite(v)?clamp(v,a,b):d;
 return {id:String(raw.id||'legacy').slice(0,32),dockX:numeric(raw.dockX,0,-.45,.45),dockY:numeric(raw.dockY,.86,.70,1.08),halfWidth:numeric(raw.halfWidth,.55,.32,.75),lateralTolerance:numeric(raw.lateralTolerance,.43,.23,.49),par:numeric(raw.par,55,15,240),obstacles:Array.isArray(raw.obstacles)?raw.obstacles.slice(0,8).filter(o=>o&&Number.isFinite(o.x)&&Number.isFinite(o.y)).map(o=>({x:numeric(o.x,0,-2.3,2.3),y:numeric(o.y,3,0,7.4),w:numeric(o.w,.3,.16,.9),h:numeric(o.h,.3,.16,1.0),type:['cones','barrier','pallet'].includes(o.type)?o.type:'barrier'})):[]};
}
const challenge=i=>normalize(courses[clamp(Number(i)||0,0,courses.length-1)]);
const forVehicle=v=>normalize(live[Math.abs(Math.trunc(Number(v?.id)||0))%live.length]);
function progress(data){if(!data||typeof data!=='object')return {unlocked:0,best:{},completed:0};
 if(!data.training243||typeof data.training243!=='object')data.training243={unlocked:0,best:{},completed:0};
 const p=data.training243;p.unlocked=clamp(Number.isFinite(p.unlocked)?Math.floor(p.unlocked):0,0,courses.length-1);if(!p.best||typeof p.best!=='object')p.best={};p.completed=Math.max(0,Math.floor(Number(p.completed)||0));return p;
}
function grade(d,yard,assist){const hits=clamp(Math.max(0,Math.floor(Number(d?.hits)||0)),0,99),seconds=Math.max(0,Number(d?.elapsed243)||0);
 const points=clamp(Math.round(100-15*hits-Math.max(0,seconds-(yard?.par||55))*.8-(assist?5:0)),15,100);
 return {score:points,stars:points>=80?3:points>=54?2:1,seconds:Math.round(seconds),hits};
}
function complete(stats,index,result){const p=progress(stats),i=clamp(Number(index)||0,0,courses.length-1);if(i>p.unlocked)return false;
 const previous=p.best[courses[i].id];if(!previous||result.score>previous.score)p.best[courses[i].id]={score:result.score,stars:result.stars,seconds:result.seconds};
 p.completed++;p.unlocked=Math.min(courses.length-1,Math.max(p.unlocked,i+1));return true;
}
window.DocklineTruckYard243={version:'2.4.3',normalize,legacy:()=>clone(legacy),challenge,forVehicle,progress,grade,complete,count:courses.length,ids:courses.map(c=>c.id)};
})();

