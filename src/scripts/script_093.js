
/* Dockline v2.5.4 — pure pickup/drop fork-entry geometry.
 * Read-only assessment of a forklift's native assigned target.  Never changes
 * a pallet, job, inventory, cash, vehicle or save record.
 */
(()=>{'use strict';
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
const CARDINAL=[{dx:1,dy:0,a:0},{dx:0,dy:1,a:Math.PI/2},{dx:-1,dy:0,a:Math.PI},{dx:0,dy:-1,a:-Math.PI/2}];
function assess(input={}){
 const x=Number(input.x),y=Number(input.y),heading=Number(input.heading),speed=Math.abs(Number(input.speed)||0),height=Number(input.forkHeight)||0;
 const goal=input.goal,faces=Array.isArray(input.faces)?input.faces.filter(Number.isFinite):[];
 if(![x,y,heading,Number(goal?.[0]),Number(goal?.[1])].every(Number.isFinite))return {ready:false,reason:'invalid',angleError:0,angleDeg:180,lateral:0,depth:0,distance:Infinity,center:0,faces:[]};
 // The nearest physically possible approach bearing is chosen.  A diagonal
 // approach to a cardinal pallet entry is rejected until re-aligned.
 const bearings=faces.length?faces:CARDINAL.map(c=>c.a);
 let desired=bearings[0],delta=wrap(desired-heading);
 for(const angle of bearings){const d=wrap(angle-heading);if(Math.abs(d)<Math.abs(delta)){desired=angle;delta=d;}}
 const dx=x-goal[0],dy=y-goal[1];
 const longitudinal=dx*Math.cos(desired)+dy*Math.sin(desired);
 const lateral=dx*(-Math.sin(desired))+dy*Math.cos(desired);
 const distance=Math.hypot(dx,dy);
 const angleDeg=Math.abs(delta)*180/Math.PI;
 const maxAngle=22,maxLateral=.115,maxDepth=.145,maxSpeed=.105;
 const aligned=angleDeg<=maxAngle&&Math.abs(lateral)<=maxLateral&&Math.abs(longitudinal)<=maxDepth&&distance<=.145;
 const stopped=speed<=maxSpeed,lowered=height===0;
 const center=clamp(Math.round(100-(Math.abs(lateral)/maxLateral)*36-(angleDeg/maxAngle)*34-(Math.abs(longitudinal)/maxDepth)*15),0,100);
 const reason=!stopped?'brake':!lowered?'forks':distance>.145?'position':angleDeg>maxAngle?'angle':Math.abs(lateral)>maxLateral?'lateral':Math.abs(longitudinal)>maxDepth?'entry':'ready';
 return {ready:aligned&&stopped&&lowered,reason,angleError:delta,angleDeg,lateral,depth:longitudinal,distance,center,faces:bearings,desired,
  maxAngle,maxLateral,maxDepth,maxSpeed,turn:delta>.04?'right':delta<-.04?'left':'straight',stopped,lowered};
}
window.DocklineForkliftAlignment254=Object.freeze({assess,wrap,CARDINAL});
})();

