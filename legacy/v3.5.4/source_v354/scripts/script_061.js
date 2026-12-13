
/* Dockline v2.1.8 — employee activity visualization.
 * All poses reflect existing game state. This module changes no inventory, payroll, routing or saves.
 */
(()=>{'use strict';
const Q=()=>window.DocklineQA,Arch=()=>window.DocklineArchitecture,Upper=()=>window.DocklineUpperLabor211,Vertical=()=>window.DocklineVertical;
const words={
 en:{work:'WORK',walk:'WALK',back:'RETURN',rest:'BREAK',talk:'CHAT',wait:'WAIT',handover:'SHIFT',train:'TRAIN',off:'OFF',handoff:'HANDOFF'},
 de:{work:'ARBEIT',walk:'WEG',back:'ZURÜCK',rest:'PAUSE',talk:'CHAT',wait:'WARTEN',handover:'SCHICHT',train:'LERNEN',off:'FREI',handoff:'ÜBERGABE'},
 pl:{work:'PRACA',walk:'DROGA',back:'POWRÓT',rest:'PRZERWA',talk:'ROZMOWA',wait:'CZEKA',handover:'ZMIANA',train:'NAUKA',off:'WOLNE',handoff:'PRZEKAZ.'},
 az:{work:'İŞ',walk:'GEDİR',back:'QAYIDIR',rest:'FASİLƏ',talk:'SÖHBƏT',wait:'GÖZLƏYİR',handover:'NÖVBƏ',train:'TƏLİM',off:'İŞDƏ DEYİL',handoff:'TƏHVİL'},
 ru:{work:'РАБОТА',walk:'ИДЁТ',back:'НАЗАД',rest:'ПЕРЕРЫВ',talk:'ОБЩЕНИЕ',wait:'ЖДЁТ',handover:'СМЕНА',train:'УЧЁБА',off:'НЕ НА СМЕНЕ',handoff:'ПЕРЕДАЧА'}
};
const tr=()=>words[window.DocklineI18n?.getLanguage?.()]||words.en;
function human(a){return !!a&&['worker','picker','packer'].includes(a.kind);}
function info(a){
 if(!human(a))return {kind:'robot',moving:false};
 const qa=Q(),h=qa?.employeeDefaults?.(a);if(!h)return {kind:'wait',moving:false};
 const l=h.life||{},pos=qa?.lifePosition?.(a)||[a.x,a.y],visit=Arch()?.visitorPosition?.(a.id),assign=Upper()?.stats?.().assignments.find(v=>v.workerId===a.id),routeMove=!!l.transit||(a.phase==='toStart'||a.phase==='toEnd'||(a.route?.length>0));
 if(h.maintenance230){const job=window.DocklineService230?.db?.()?.jobs?.find(j=>j.id===h.maintenance230);const taskWork=['inspect','diagnose','repair','restart'].includes(job?.stage);return {kind:taskWork?'work':job?.stage==='return'?'back':'walk',moving:!taskWork,level:1,pos,maintenance:job};}
 if(h.maintenance226){const job=window.DocklineMaintenanceTeams226?.db?.()?.jobs?.find(j=>j.id===h.maintenance226);const taskWork=['inspect','repair','funds'].includes(job?.stage);return {kind:taskWork?'work':job?.stage==='return'?'back':'walk',moving:!taskWork,level:1,pos,maintenance:job};}
 if(assign){const going=assign.mode==='travelling'||assign.mode==='toJob'||assign.mode==='returning';return {kind:going?(assign.mode==='returning'?'back':'walk'):assign.jobId?'work':'wait',moving:going,level:Math.round(assign.pos?.[2]||1),pos:assign.pos,assignment:assign};}
 if(visit){return {kind:'walk',moving:true,level:Math.round(visit[2]),pos:visit};}
 if(a.work)return {kind:'work',moving:routeMove,level:1,pos};
 if(h.breakRemaining>0)return {kind:routeMove&&!l.arrived?'walk':'rest',moving:routeMove&&!l.arrived,level:1,pos,destination:'break'};
 if(h.training)return {kind:routeMove&&!l.arrived?'walk':'train',moving:routeMove&&!l.arrived,level:1,pos};
 if(l.handoverRemaining>0)return {kind:routeMove&&!l.arrived?'walk':'handover',moving:routeMove&&!l.arrived,level:1,pos};
 if(l.socialRemaining>0)return {kind:routeMove&&!l.arrived?'walk':'talk',moving:routeMove&&!l.arrived,level:1,pos};
 if(l.transit)return {kind:l.kind==='work'?'back':'walk',moving:true,level:1,pos};
 if(!qa?.shiftActive?.(a))return {kind:'off',moving:false,level:1,pos};
 return {kind:'wait',moving:routeMove,level:1,pos};
}
const time=()=>window.performance?.now?.()||0;
function drawPerson({ctx,px,py,s,kind,role='worker',moving=false,seed=0,facing=1}){
 const pulse=window.DocklineGraphics?.effectsOn?.()!==false,phase=pulse&&moving?Math.sin(time()/160+seed)*3*s:0;
 const skin='#e8bc91',uniform=role==='picker'?'#60cfa3':role==='packer'?'#f0ad67':'#71c8e0',trouser='#385066';
 const line=(x1,y1,x2,y2,color,width)=>{ctx.beginPath();ctx.moveTo(px+x1*s,py+y1*s);ctx.lineTo(px+x2*s,py+y2*s);ctx.strokeStyle=color;ctx.lineWidth=Math.max(.8,width*s);ctx.lineCap='round';ctx.stroke();};
 const dot=(x,y,r,col)=>{ctx.beginPath();ctx.arc(px+x*s,py+y*s,Math.max(.9,r*s),0,Math.PI*2);ctx.fillStyle=col;ctx.fill();};
 ctx.save();ctx.fillStyle='#07182055';ctx.beginPath();ctx.ellipse(px,py+5*s,6.7*s,2.7*s,0,0,Math.PI*2);ctx.fill();
 if(kind==='rest'){
  // A visibly seated employee at the actual break-room destination.
  line(-7,-1,7,-1,'#6b8d8c',2.5);line(-6,-1,-6,7,'#546c73',1.6);line(6,-1,6,7,'#546c73',1.6);
  line(-1,-8,4,-3,trouser,3.6);line(4,-3,9,0,trouser,2.6);line(9,0,10,5,'#253746',2.4);
  line(-2,-15,0,-7,uniform,7);line(-2,-12,6,-8,uniform,2.2);
  dot(-3,-20,4.2,skin);line(-7,-24,1,-24,'#fff0b4',2);
  dot(9,-11,2,'#d1e0c6');line(6,-13,9,-9,'#d1e0c6',1.1);
 }else{
  line(-2,-4,-4+phase,5,trouser,3);line(2,-4,4-phase,5,trouser,3);
  line(-4+phase,5,-6+phase,5,'#1d2e39',2);line(4-phase,5,6-phase,5,'#1d2e39',2);
  line(0,-16,0,-5,uniform,8);
  line(-4,-13,4,-13,'#fff2bd',1.25);
  const arm=kind==='talk'||kind==='handover'?2+Math.sin(time()/290+seed)*3:phase*.6;
  line(-4,-13,-7-arm,-7,uniform,2.6);line(4,-13,7+arm,-7,uniform,2.6);
  if(kind==='work'){
   const hand=Math.sin(time()/260+seed)*2;line(4,-13,9,-8+hand,'#e6c18d',1.4);dot(9,-8+hand,1.5,skin);
  }
  dot(0,-21,4.2,skin);ctx.fillStyle=kind==='off'?'#bbc7d4':'#ffe16e';ctx.beginPath();ctx.arc(px,py-22*s,4.8*s,Math.PI,Math.PI*2);ctx.fill();line(-5,-22,5,-22,'#fcf4d6',1.7);
 }
 if(kind==='talk'&&pulse){dot((facing>0?11:-11),-19,2.4,'#9fe6fa');dot((facing>0?14:-14),-23,1.4,'#b6f4ff');}
 if(kind==='train'&&pulse){dot(10,-11,3,'#d7c7fa');}
 if(kind==='handover'&&pulse){dot(10,-18,3,'#d4df9d');}
 ctx.restore();
}
const palette={work:'#a6e9b2',walk:'#a1d7f3',back:'#91ccf3',rest:'#ffe0a2',talk:'#d8b5fa',wait:'#c8d1dc',handover:'#d6daf5',train:'#b4d5ff',off:'#b8c2cf'};
const badge=(ctx,px,py,sc,kind,id)=>{const s=Math.max(.7,sc*.7),col=palette[kind]||'#fff';ctx.save();ctx.beginPath();ctx.arc(px+10*s,py-23*s,3*s,0,Math.PI*2);ctx.fillStyle=col;ctx.fill();ctx.strokeStyle='#13252a';ctx.lineWidth=Math.max(.5,sc*.5);ctx.stroke();if(sc>=1.05){const str=`#${id} ${tr()[kind]||''}`;ctx.font=`${Math.max(8,9*sc)}px system-ui`;const w=ctx.measureText(str).width;ctx.fillStyle='#112936d9';ctx.fillRect(px-w/2-4*sc,py-36*sc,w+8*sc,13*sc);ctx.fillStyle=col;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(str,px,py-29.5*sc);}ctx.restore();};
function drawHumanGround({a,p,sc,ctx}){
 if(!human(a)||!ctx)return false;
 const v=info(a),s=sc*.69;drawPerson({ctx,px:p[0],py:p[1],s,kind:v.kind,role:a.kind,moving:v.moving,seed:a.id});badge(ctx,p[0],p[1],sc,v.kind,a.id);
 return true;
}
function drawGroundHandoffs(){/* v2.1.8: premature moving carton removed. */}
function drawUpper({ctx,camera,proj,level}){
 const items=Upper()?.stats?.()?.assignments||[];const agents=Q()?.state?.()?.agents||[];if(!ctx||!camera||!proj)return;
 for(const v of items){if(Math.round(v.pos?.[2])!==level)continue;const a=agents.find(x=>x.id===v.workerId),k=info(a);let kind=k.kind;if(v.jobId)kind='work';
  const p=proj(v.pos[0]+.5,v.pos[1]+.5,32),s=camera.scale*.65;drawPerson({ctx,px:p[0],py:p[1],s,kind,role:a?.kind||'worker',moving:k.moving,seed:v.workerId});badge(ctx,p[0],p[1],camera.scale,kind,v.workerId);
  // No imaginary carton movement before actual freight completion.
 }
}
function install(){const vertical=Vertical();if(!vertical||vertical.drawUpper?.__dl217)return;const original=vertical.drawUpper;if(typeof original!=='function')return;const wrapped=function(args){const ret=original.call(this,args);try{drawUpper(args);}catch(e){console.warn('Living workers visual layer',e);}return ret;};wrapped.__dl217=true;vertical.drawUpper=wrapped;}
window.DocklineLiving217={info,label:a=>tr()[info(a).kind]||'',drawHumanGround,drawGroundHandoffs,drawUpper,install};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();

