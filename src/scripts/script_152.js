/* Dockline 3.8.4 — optional intersection entry lookahead, no movement override. */
(()=>{'use strict';
const point=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isInteger);
const key=p=>point(p)?p.join(','):null;
const robot=a=>a&&['agv','lift'].includes(a.kind);
const finite=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
const enabled=s=>s.traffic384?.enabled===true;
function data(s){if(!s.traffic384||typeof s.traffic384!=='object'||Array.isArray(s.traffic384))s.traffic384={};return s.traffic384;}
function configure(s,on){if(typeof on!=='boolean')return false;const d=data(s);d.enabled=on;d.waits={};return true;}
function intersection(s,p){
 if(!point(p))return false;
 const [x,y]=p,road=(u,v)=>['road','charge','sort','inbound','pick','pack','outbound','tally','inventory'].includes(s.grid?.[v]?.[u]);
 return road(x,y)&&[[1,0],[-1,0],[0,1],[0,-1]].filter(([dx,dy])=>road(x+dx,y+dy)).length>=3;
}
function occupied(s,a,p){const k=key(p);return s.agents.some(b=>robot(b)&&b!==a&&(key([Math.round(b.x),Math.round(b.y)])===k||key(b.trafficTile)===k));}
function evaluate(s,a,route){
 if(!robot(a)||!Array.isArray(route)||route.length<2||!point(route[0])||!point(route[1]))return {allow:true,reason:'no-lookahead'};
 if(a.trafficTile||a.trafficYield||a.chargeNext||Math.abs(a.x-Math.round(a.x))>.001||Math.abs(a.y-Math.round(a.y))>.001)return {allow:true,reason:'existing-movement'};
 const entry=route[0],exit=route[1];
 if(intersection(s,[Math.round(a.x),Math.round(a.y)])||!intersection(s,entry)||intersection(s,exit))return {allow:true,reason:'outside-single-intersection-entry'};
 if(Math.abs(entry[0]-exit[0])+Math.abs(entry[1]-exit[1])!==1)return {allow:true,reason:'nonadjacent'};
 // Only gate entrance when native entry is itself free. Native blocker/yield logic
 // must still run for a physically occupied immediate destination.
 if(occupied(s,a,entry))return {allow:true,reason:'native-entry-blocker'};
 return occupied(s,a,exit)?{allow:false,reason:'occupied-exit',entry:key(entry),exit:key(exit)}:{allow:true,reason:'clear-exit'};
}
function permit(s,a,route,clock){
 if(!enabled(s)||!finite(clock))return true;
 const d=data(s);if(!d.waits||typeof d.waits!=='object'||Array.isArray(d.waits))d.waits={};
 const r=evaluate(s,a,route),k=String(a.id);
 if(r.allow){delete d.waits[k];return true;}
 const old=d.waits[k],same=old?.entry===r.entry&&old?.exit===r.exit&&finite(old.since)&&old.since<=clock&&finite(old.last)&&clock-old.last<=1;
 const since=same?old.since:clock;
 d.waits[k]={entry:r.entry,exit:r.exit,since,last:clock};
 if(!same)d.holds=(finite(d.holds)?d.holds:0)+1;
 // No timeout can authorize entering occupied space. After 10 seconds defer
 // to the existing native controller, which may perform its own safe yield.
 if(clock-since>=10){if(same&&!old.fallback)d.fallbacks=(finite(d.fallbacks)?d.fallbacks:0)+1;d.waits[k].fallback=true;return true;}
 return false;
}
function snapshot(s,clock){const d=s.traffic384||{};return {enabled:enabled(s),holds:d.holds||0,fallbacks:d.fallbacks||0,waits:Object.entries(d.waits||{}).filter(([id,w])=>w&&finite(w.last)&&clock>=w.last&&clock-w.last<=1&&s.agents.some(a=>String(a.id)===id))};}
window.DocklineTraffic384={version:'3.8.4',enabled,configure,intersection,evaluate,permit,snapshot};
function init(){
 const pane=document.getElementById('tasksPane');if(!pane||document.getElementById('dl384Traffic'))return;
 const el=(tag,t)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;return n;};
 const root=el('details');root.id='dl384Traffic';root.className='dl222-box';
 const toggle=el('button','Enable intersection lookahead');toggle.type='button';const body=el('div');
 function render(){const q=window.DocklineQA,s=q?.state?.();if(!s)return;const v=snapshot(s,q.gameTimeAbsolute());toggle.textContent=v.enabled?'Disable intersection lookahead':'Enable intersection lookahead';
 body.replaceChildren(el('p','Site '+q.currentSiteId()+' · '+(v.enabled?'Enabled':'Native')),el('p','Hold episodes '+v.holds+' · native fallback episodes '+v.fallbacks));
 for(const [id,w] of v.waits)body.append(el('p','Robot #'+id+' · '+w.entry+' → '+w.exit+(w.fallback?' · native fallback':' · waiting for exit')));
 }
 toggle.onclick=()=>{const q=window.DocklineQA;if(!q||q.operationBusy())return;configure(q.state(),!enabled(q.state()));q.persist();render();};
 root.append(el('summary','Intersection lookahead control'),el('p','Opt-in: delay entry into a single junction when its next exit tile is occupied or reserved. Existing movements and native yield remain authoritative. After ten simulated seconds defer to native traffic; no physical occupancy bypass.'),toggle,body);
 pane.querySelector('.panehead')?.after(root);root.addEventListener('toggle',()=>{if(root.open)render();});setInterval(()=>{if(root.open)render();},2000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
