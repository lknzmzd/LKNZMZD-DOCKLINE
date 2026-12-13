
/* Dockline 2.5.1: deterministic low-speed continuous 2-D forklift dynamics.
 * No inventory, finance, job, timer or browser mutations. A blocked swept path
 * returns zero speed and its last safe position; clients own cargo custody. */
(()=>{'use strict';
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
const finite=(v,defaultValue=0)=>Number.isFinite(v)?v:defaultValue;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function initial(x,y,heading=0){return {x:finite(x),y:finite(y),angle:wrap(finite(heading)),speed:0,steer:0,meters:0,bumps:0};}
function run(raw,control,seconds,occupy,context={}){
 const st={...raw};st.x=finite(st.x);st.y=finite(st.y);st.angle=wrap(finite(st.angle));st.speed=finite(st.speed);st.steer=finite(st.steer);
 const dt=clamp(finite(seconds),0,.12),throttle=clamp(finite(control?.throttle),-1,1),steering=clamp(finite(control?.steer),-1,1);
 const carrying=!!context.carrying,height=finite(context.height),assist=context.assist!==false;
 const center=clamp(finite(context.loadCenter,100),0,100);
 let maxForward=height>1?.0:carrying?(height>.5?.43:.68):height>.5?.56:.95;
 const maxReverse=height>1?0:carrying?.34:.5;
 if(carrying&&center<85)maxForward*=clamp(center/100,.55,1);
 const hardBrake=!!control?.brake||height>1;
 if(height>1)st.speed=0; // Raised mast locks traction immediately, not after coast-down.
 const steeringResponse=clamp(dt*7,0,1);st.steer+=((hardBrake?0:steering)-st.steer)*steeringResponse;
 let speedGoal=hardBrake?0:throttle>=0?throttle*maxForward:throttle*maxReverse;
 // Assist slows the vehicle before a sharp loaded turn; it never moves it on its own.
 if(assist&&carrying&&Math.abs(st.steer)>.55)speedGoal=clamp(speedGoal,-.26,.36);
 const acceleration=(hardBrake?2.9:throttle===0?1.45:1.05)*dt;
 st.speed+=clamp(speedGoal-st.speed,-acceleration,acceleration);
 if(Math.abs(st.speed)<.006)st.speed=0;
 const wheelbase=.91,steerAngle=st.steer*.60;
 const curve=st.speed*Math.tan(steerAngle)/wheelbase;
 const lateral=Math.abs(st.speed*curve),stability=clamp(100-Math.max(0,lateral-(carrying?.11:.25))*215-(height>.5?Math.abs(st.speed)*13:0)-(carrying?(100-center)*.45:0),0,100);
 let warning=height>1?'high-forks':carrying&&center<70?'load-off-center':carrying&&stability<68?'load-sway':carrying&&height>.5&&Math.abs(st.steer)>.7?'slow-turn':'';
 // Several short substeps validate the *entire* swept route and vehicle corners.
 const distance=Math.abs(st.speed*dt),n=Math.max(1,Math.ceil(distance/.055));
 const sub=dt/n,old={x:st.x,y:st.y};let blocked=false;
 for(let i=0;i<n;i++){
  const angle=wrap(st.angle+st.speed*Math.tan(st.steer*.60)/wheelbase*sub);
  const nx=st.x+Math.cos(angle)*st.speed*sub,ny=st.y+Math.sin(angle)*st.speed*sub;
  if(typeof occupy==='function'&&!occupy(nx,ny,angle,st)){blocked=true;break;}
  st.x=nx;st.y=ny;st.angle=angle;
 }
 if(blocked){st.speed=0;st.bumps=(finite(st.bumps)+1);warning='obstacle';}
 st.meters=finite(st.meters)+Math.hypot(st.x-old.x,st.y-old.y);
 return {pose:st,warning,blocked,stability,limit:maxForward,lateral};
}
window.DocklineForkliftPhysics251=Object.freeze({initial,step:run,wrap});
})();

