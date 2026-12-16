/* Dockline 3.8.3 — sustained physical wait graph and sampled traffic hotspots. */
(()=>{'use strict';
const finite=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
const robot=a=>a&&['agv','lift'].includes(a.kind);
const key=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isInteger)?p.join(','):null;
const pos=a=>Number.isFinite(a?.x)&&Number.isFinite(a?.y)?[Math.round(a.x),Math.round(a.y)]:null;
const next=a=>a.work!=null||a.trafficYield?a.route?.[0]:a.chargeMode==='seeking'?a.chargeNext||null:null;
function graph(s){
 const robots=s.agents.filter(robot),byId=new Map(robots.map(a=>[a.id,a])),edges=new Map();
 for(const a of robots){
 if(!finite(a.trafficWait)||a.trafficWait<5||a.trafficBlocker==null||a.trafficBlocker===a.id)continue;
 const b=byId.get(a.trafficBlocker);if(!b)continue;
 const target=key(next(a))||key(a.trafficTile);
 // Charging seekers without an exposed next tile are not verified edges.
 if(!target||target!==key(pos(b))&&target!==key(b.trafficTile))continue;
 edges.set(a.id,{to:b.id,tile:target,wait:a.trafficWait});
 }
 return edges;
}
function cycles(edges){
 const visited=new Set(),out=[];
 for(const start of edges.keys()){
 let v=start;const path=[],index=new Map();
 while(edges.has(v)&&!visited.has(v)&&!index.has(v)){index.set(v,path.length);path.push(v);v=edges.get(v).to;}
 if(index.has(v)){const loop=path.slice(index.get(v));const low=loop.indexOf(Math.min(...loop));out.push([...loop.slice(low),...loop.slice(0,low)]);}
 for(const x of path)visited.add(x);
 }
 return out;
}
function data(s){let d=s.traffic383;if(!d||typeof d!=='object'||Array.isArray(d))d=s.traffic383={};if(!d.hot||typeof d.hot!=='object'||Array.isArray(d.hot))d.hot={};if(!Array.isArray(d.active))d.active=[];if(!Array.isArray(d.history))d.history=[];return d;}
function observe(s,clock){
 if(!finite(clock))return;
 const d=data(s);if(finite(d.last)&&clock>=d.last&&clock-d.last<5)return;
 const contiguous=finite(d.last)&&clock>=d.last&&clock-d.last<=10;d.last=clock;
 const edges=graph(s),loops=cycles(edges),prior=new Map((contiguous?d.active:[]).filter(x=>x&&typeof x.key==='string').map(x=>[x.key,x]));
 d.active=loops.map(ids=>{const k=ids.join('>'),old=prior.get(k);return {key:k,ids,since:finite(old?.since)&&old.since<=clock?old.since:clock,confirmed:old?.confirmed===true};});
 for(const c of d.active){if(!c.confirmed&&clock-c.since>=30){c.confirmed=true;d.history.push({ids:c.ids.slice(),clock,since:c.since});}}
 d.history=d.history.slice(-100);
 for(const e of edges.values())if(/^\d+,\d+$/.test(e.tile)){const n=d.hot[e.tile];d.hot[e.tile]=(finite(n)?n:0)+1;}
 if(Object.keys(d.hot).length>256)d.hot=Object.fromEntries(Object.entries(d.hot).sort((a,b)=>b[1]-a[1]).slice(0,256));
}
function snapshot(s){const d=s.traffic383||{},claims=new Map();
 for(const a of s.agents.filter(robot)){const t=key(next(a));if(t){if(!claims.has(t))claims.set(t,[]);claims.get(t).push(a.id);}}
 return {edges:[...graph(s)].map(([id,e])=>({id,...e})),conflicts:[...claims].filter(([,ids])=>ids.length>1).map(([tile,ids])=>({tile,ids})),cycles:Array.isArray(d.active)?d.active:[],history:Array.isArray(d.history)?d.history:[],hot:Object.entries(d.hot||{}).filter(([,n])=>finite(n)).sort((a,b)=>b[1]-a[1]).slice(0,12)};
}
window.DocklineTraffic383={version:'3.8.3',graph,cycles,observe,snapshot};
function init(){
 const pane=document.getElementById('tasksPane');if(!pane||document.getElementById('dl383Traffic'))return;
 const el=(tag,t)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;return n;};
 const root=el('details');root.id='dl383Traffic';root.className='dl222-box';
 const body=el('div');
 function render(){const q=window.DocklineQA,s=q?.state?.();if(!s)return;const v=snapshot(s);
 body.replaceChildren(el('p','Site '+q.currentSiteId()+' · '+v.edges.length+' verified wait edges · '+v.conflicts.length+' competing next tiles'),el('h4','Sustained circular waits'));
 for(const c of v.cycles)if(c&&Array.isArray(c.ids))body.append(el('p',c.ids.join(' → ')+' → '+c.ids[0]+' · '+(c.confirmed?'persistent':'observing')));
 if(!v.cycles.length)body.append(el('p','No sampled circular wait.'));
 body.append(el('h4','Next-tile conflict preview'));
 for(const c of v.conflicts.slice(0,12))body.append(el('p',c.tile+' · robots '+c.ids.join(', ')));
 body.append(el('h4','Most sampled blocked tiles'));
 for(const [tile,n] of v.hot)body.append(el('p',tile+' · '+n+' wait-edge samples'));
 body.append(el('p','Persistent circular wait episodes recorded: '+v.history.length));
 }
 root.append(el('summary','Traffic control & deadlock diagnostics'),el('p','Verified physical blocker edges; sampled every five simulation seconds. Circular waits sustained for 30 seconds are recorded, not automatically cleared. Charging uses native traffic permission. Hotspots are sample counts, not seconds.'),body);
 pane.querySelector('.panehead')?.after(root);root.addEventListener('toggle',()=>{if(root.open)render();});setInterval(()=>{if(root.open)render();},2000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
