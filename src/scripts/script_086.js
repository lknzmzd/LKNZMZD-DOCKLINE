
/* Dockline 2.4.5 — deterministic, read-only parking advice derived from the
   same collision/docking engine as real cargo. This module NEVER writes money,
   vehicle state, cargo, parking results, nor trainable progression. */
(()=>{'use strict';
const F=()=>window.DocklineTruckPhysics242;
const P=()=>window.DocklineTruckPrecision244;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const EPS=.0001;
const reasonKeys={obstacle:'blockObstacle',clearance:'blockBoundary',jackknife:'blockJackknife',lateral:'blockLateral',bay:'blockBay',angle:'blockAngle',speed:'blockSpeed',distance:'blockDistance',wall:'blockWall'};
function diagnose(d,yard){
 const s=F().sensors({...d},yard),p=P().proximity({...d},yard),critical=[];
 const reasons=s.reasons.map(r=>({reason:r,key:reasonKeys[r]||'blockUnknown'}));
 return {parked:!!s.parked,reasons,offsetM:+s.lateral.toFixed(2),allowedOffsetM:+Math.min(.43,s.layout.lateralTolerance).toFixed(2),
  hitchDeg:+(s.articulation*180/Math.PI).toFixed(1),trailerDeg:+(Math.abs(d.trailerAngle||0)*180/Math.PI).toFixed(1),
  speed:+s.speed.toFixed(2),distanceM:+s.distance.toFixed(2),frontM:Number.isFinite(p.front.distance)?+p.front.distance.toFixed(2):null,
  rearM:Number.isFinite(p.rear.distance)?+p.rear.distance.toFixed(2):null,
  clearance:s.clearance,near:s.near,obstacle:s.obstacle,required:reasons.length,level:s.level};
}
function simulate(d,yard,action,assist,seconds=1.2){
 const copy={...d};let contact=false;const dt=.05,steps=Math.min(40,Math.round(seconds/dt));
 for(let i=0;i<steps;i++){
  const result=F().step(copy,{forward:action==='forward',reverse:action==='left'||action==='right'||action==='straight',left:action==='left',right:action==='right',brake:action==='brake'},dt,{assist:!!assist,yard});
  if(result.collision){contact=true;break;}
 }
 const s=F().sensors(copy,yard);
 const cost=s.lateral*2.5+Math.abs(copy.trailerAngle)*1.9+s.articulation*.9+
  Math.max(0,-s.distance)*8+Math.max(0,s.distance)*.025+(contact?100:0)+(copy.jackknife?100:0)+(!s.clearance?100:0);
 return {action,cost:+cost.toFixed(5),contact,offset:+s.lateral.toFixed(3),angle:+Math.abs(copy.trailerAngle).toFixed(3),distance:+s.distance.toFixed(3)};
}
function recommend(d,yard,{assist=true,lastHits}={}){
 const state={...d},s=F().sensors(state,yard),p=P().proximity(state,yard),dx=state.x-s.layout.dockX;
 const result={key:'coachReverse',severity:'info',action:'reverse',data:{offsetM:+s.lateral.toFixed(2),distanceM:+s.distance.toFixed(2),hitchDeg:Math.round(s.articulation*180/Math.PI),speed:+s.speed.toFixed(2)},
  predictions:[],basedOn:[]};
 const emit=(key,severity,action,reasons=[])=>Object.assign(result,{key,severity,action,basedOn:reasons});
 if(s.parked)return emit('coachReady','good','brake',['parked']);
 if(s.obstacle||!s.boundary)return emit('coachContact','stop','brake',s.reasons);
 if(state.jackknife||s.articulation>.57)return emit('coachStraighten','warning','forward',['jackknife']);
 if(Number.isFinite(lastHits)&&state.hits>lastHits)return emit('coachAfterHit','warning','brake',['impact']);
 if(s.distance<-.18)return emit('coachPastDock','stop','forward',['wall']);
 if((state.speed<-.12&&p.rear.distance<.20)||(state.speed>.12&&p.front.distance<.20))return emit('coachSensorStop','stop','brake',['proximity']);
 if(s.near&&s.speed>.52)return emit('coachSlow','warning','brake',['speed']);
 if(s.distance<.24&&(!s.aligned||!s.rearFits))return emit('coachNearReposition','warning','forward',s.reasons);
 if(s.distance>.25&&(s.lateral>Math.min(.43,s.layout.lateralTolerance)||Math.abs(state.trailerAngle)>.19||s.articulation>.27||!s.rearFits)){
  result.predictions=['left','straight','right'].map(action=>simulate(state,yard,action,assist,1.4));
  const viable=result.predictions.filter(x=>!x.contact).sort((a,b)=>a.cost-b.cost);
  const best=viable[0],straight=result.predictions[1];
  if(!best)return emit('coachBlockedPath','warning','brake',['prediction']);
  if(best.action==='left'&&best.cost<straight.cost-.045)return emit('coachLeft','info','left',['lateral','angle']);
  if(best.action==='right'&&best.cost<straight.cost-.045)return emit('coachRight','info','right',['lateral','angle']);
  if(Math.abs(dx)>.7&&s.distance<1.25)return emit('coachReposition','warning','forward',['lateral']);
  return emit('coachStraight','info','reverse',['lateral','angle']);
 }
 if(s.distance<=.22)return emit('coachHold','good','brake',['speed','alignment']);
 if(s.distance<.75)return emit('coachCreep','info','reverse',['distance']);
 return emit('coachReverse','info','reverse',['distance']);
}
window.DocklineTruckCoach245={version:'2.4.5',diagnose,recommend,simulate};
})();

