
/* Dockline v2.5.5: isolated, financially neutral continuous-drive forklift precision academy.
 * Only mutates the passed training-session object. There are no native job, cash,
 * pallet, XP, game-state, localStorage or DOM accesses in this module.
 */
(()=>{'use strict';
const P=()=>window.DocklineForkliftPhysics251,A=()=>window.DocklineForkliftAlignment254;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const COURSES=Object.freeze([
 {level:4,pickup:[2,2],drop:[6,2],start:[1.15,2,0],par:85,obstacles:[[4,1],[4,3]],center:0,reverse:0},
 {level:5,pickup:[2,2],drop:[6,4],start:[3.15,2,0],par:110,obstacles:[[3,3],[4,3],[5,3]],center:0,reverse:.7},
 {level:6,pickup:[2,2],drop:[6,2],start:[1.15,2.07,.14],par:100,obstacles:[[4,1],[4,3]],center:86,reverse:0},
 {level:7,pickup:[2,5],drop:[7,1],start:[1.15,5,0],par:160,obstacles:[[4,4],[4,3],[5,3],[5,2]],center:82,reverse:.45}
]);
const course=level=>COURSES.find(c=>c.level===Number(level));
function start(level){const c=course(level);if(!c)return null;const [x,y,h]=c.start;
 return {level:c.level,drive:P().initial(x,y,h),height:0,carrying:false,picked:false,
  reverse:0,mistakes:0,bumps:0,elapsed:0,steps:0,center:100,finished:false,
  lastReason:'',lastSafety:'',assisted:true};}
function canOccupy(c,x,y,h){
 const dx=Math.cos(h),dy=Math.sin(h),px=-dy,py=dx;
 for(const f of [-.30,.30])for(const s of [-.21,.21]){
  const cx=x+dx*f+px*s,cy=y+dy*f+py*s;
  if(cx<.27||cx>8.73||cy<.27||cy>6.73)return false;
  for(const [ox,oy] of c.obstacles)if(Math.abs(cx-ox)<.44&&Math.abs(cy-oy)<.44)return false;
 }
 return true;
}
function step(state,control,seconds){if(!state||state.finished)return {ok:false,reason:'complete'};
 const c=course(state.level),dt=clamp(Number(seconds)||0,0,.12);if(dt<=0)return {ok:false,reason:'time'};
 const old=state.drive;
 const r=P().step(old,control,dt,(x,y,h)=>canOccupy(c,x,y,h),{
  carrying:state.carrying,height:state.height,loadCenter:state.center,assist:state.assisted});
 state.drive=r.pose;state.elapsed+=dt;state.bumps=r.pose.bumps;
 state.reverse+=Math.max(0,-r.pose.speed)*dt;
 state.lastSafety=r.warning||'';
 if(r.blocked){state.mistakes++;state.lastReason='obstacle';}
 else if(state.height>1&&Math.abs(control?.throttle||0)>0){state.lastReason='high-forks';}
 return {ok:!r.blocked,blocked:r.blocked,safety:r.warning||'',speed:r.pose.speed};
}
function nudge(state,direction){if(!state||state.finished)return {ok:false,reason:'complete'};
 const c=course(state.level),d=state.drive;let x=d.x,y=d.y,h=d.angle;
 const forward={forward:.035,back:-.035,left:0,right:0,turnLeft:0,turnRight:0}[direction];
 if(forward!==undefined&&forward!==0){x+=Math.cos(h)*forward;y+=Math.sin(h)*forward;if(forward<0)state.reverse+=Math.abs(forward);}
 else if(direction==='left'||direction==='right'){
  // Manual sideways correction is a positioning exercise, not a native drive action.
  const delta=direction==='left'?-.032:.032;x-=Math.sin(h)*delta;y+=Math.cos(h)*delta;
 }else if(direction==='turnLeft'||direction==='turnRight')h=P().wrap(h+(direction==='turnLeft'?-1:1)*.065);
 else return {ok:false,reason:'invalid'};
 if(state.height>1||!canOccupy(c,x,y,h)){state.mistakes++;state.lastReason='obstacle';return {ok:false,reason:'obstacle'};}
 state.drive={...d,x,y,angle:h,speed:0,steer:0,meters:d.meters+Math.hypot(x-d.x,y-d.y)};
 state.steps++;state.elapsed+=.24;state.lastReason='';return {ok:true};
}
function target(state){const c=course(state.level);return state.carrying?c.drop:c.pickup;}
function guide(state){if(!state)return null;const c=course(state.level),d=state.drive,goal=target(state);
 const a=A().assess({x:d.x,y:d.y,heading:d.angle,speed:d.speed,forkHeight:state.height,
  goal,faces:state.carrying?[0,Math.PI/2,Math.PI,-Math.PI/2]:[0]});
 let reason=a.reason;
 if(!state.carrying&&state.reverse<c.reverse)reason='reverse';
 else if(!state.carrying&&a.ready&&a.center<c.center)reason='center';
 return {...a,reason,ready:reason==='ready',requiredReverse:c.reverse,reverse:state.reverse,
  requiredCenter:c.center,level:state.level,carrying:state.carrying,
  target:goal,elapsed:state.elapsed,mistakes:state.mistakes,bumps:state.bumps,
  center:state.carrying?state.center:a.center,score:estimate(state),par:c.par};
}
function estimate(state){const c=course(state.level);return clamp(Math.round(100-state.mistakes*8-state.bumps*6-
 Math.max(0,state.elapsed-c.par)*.28-(state.level===6||state.level===7?Math.max(0,90-state.center)*.18:0)),1,100);}
function action(state,kind,amount){if(!state||state.finished)return {ok:false,reason:'complete'};
 if(kind==='lift'){
  const n=Math.sign(amount||0);if(!n)return {ok:false,reason:'invalid'};
  state.height=clamp(state.height+n,0,2);return {ok:true};
 }
 if(kind!=='pickup'&&kind!=='drop')return {ok:false,reason:'invalid'};
 const g=guide(state);
 if(kind==='pickup'){
  if(state.carrying||state.picked)return {ok:false,reason:'already'};
  if(!g.ready){state.mistakes++;state.lastReason=g.reason;return {ok:false,reason:g.reason};}
  if(state.level===6||state.level===7){if(g.center<course(state.level).center){state.mistakes++;return {ok:false,reason:'center'};}}
  state.center=g.center;state.carrying=true;state.picked=true;state.height=1;state.lastReason='';return {ok:true,center:state.center};
 }
 if(!state.carrying)return {ok:false,reason:'empty'};
 if(!g.ready){state.mistakes++;state.lastReason=g.reason;return {ok:false,reason:g.reason};}
 state.carrying=false;state.height=0;state.finished=true;state.lastReason='';
 const score=estimate(state),stars=score>=92?3:score>=74?2:1;
 return {ok:true,finished:true,score,stars,center:state.center,elapsed:state.elapsed};
}
window.DocklineForkliftAcademy255=Object.freeze({COURSES,course,start,step,nudge,guide,action,estimate,canOccupy});
})();

