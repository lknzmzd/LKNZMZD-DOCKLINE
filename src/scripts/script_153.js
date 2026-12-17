/* Dockline 3.8.5 — measured native AGV movement and controlled observation windows. */
(()=>{'use strict';
const valid=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
const fields=['seconds','robotSeconds','claimedSeconds','chargingSeconds','seekingSeconds','reportedWaitSeconds','distance','loadedDistance','emptyDistance','chargerDistance','units','orders'];
function blank(){return Object.fromEntries(fields.map(k=>[k,0]));}
function policy(s){return {wcs:s.wcs380?.mode||'native',fleet:s.fleet381?.enabled===true,energy:s.energy382?.enabled===true,intersection:s.traffic384?.enabled===true,recovery:s.taskRecovery376?.enabled===true,automation:s.automation?.enabled===true};}
function data(s){if(!s.metrics385||typeof s.metrics385!=='object'||Array.isArray(s.metrics385))s.metrics385={};return s.metrics385;}
function active(s){const r=s.metrics385?.active;return r&&r.totals&&typeof r.signature==='string'?r:null;}
function start(s,clock,label){if(!valid(clock)||active(s))return false;const d=data(s),p=policy(s);d.active={label:String(label||'Observation').slice(0,60),start:clock,policy:p,signature:JSON.stringify(p),mixed:false,totals:blank()};return true;}
function add(r,k,v){if(valid(v)&&valid(r.totals[k]))r.totals[k]+=v;}
function check(s,r){if(JSON.stringify(policy(s))!==r.signature)r.mixed=true;}
function movement(s,a,d,loaded,charger){const r=active(s);if(!r||a.kind!=='agv'||!valid(d))return;add(r,'distance',d);add(r,loaded?'loadedDistance':'emptyDistance',d);if(charger)add(r,'chargerDistance',d);}
function shipment(s,o,before){const r=active(s);if(!r||!o.itemPicking||o.crossPackSiteId||o.crossReceiving||o.worldDestination||o.contractDeliverySiteId||!valid(before)||!valid(o.shipped)||!valid(o.qty)||o.shipped<before)return;add(r,'units',Math.min(o.shipped,o.qty)-Math.min(before,o.qty));if(before<o.qty&&o.shipped>=o.qty)add(r,'orders',1);}
function tick(s,dt){const r=active(s);if(!r||!valid(dt))return;check(s,r);add(r,'seconds',dt);
 for(const a of s.agents){if(a.kind!=='agv')continue;add(r,'robotSeconds',dt);
 if(a.work!=null)add(r,'claimedSeconds',dt);else if(a.chargeMode==='charging')add(r,'chargingSeconds',dt);else if(a.chargeMode==='seeking')add(r,'seekingSeconds',dt);
 if(valid(a.trafficWait)&&a.trafficWait>0&&a.trafficBlocker!=null&&(a.work!=null||a.trafficYield||a.chargeMode==='seeking'))add(r,'reportedWaitSeconds',dt);}
}
function stop(s,clock){const r=active(s);if(!r||!valid(clock)||clock<r.start)return false;check(s,r);const d=data(s);const saved={...r,end:clock};d.history=[...(Array.isArray(d.history)?d.history:[]).slice(-19),saved];delete d.active;return true;}
function report(r){const t=r?.totals;if(!t)return null;const ratio=(a,b)=>valid(a)&&valid(b)&&b>0?a/b:null;
 return {ordersPerHour:t.seconds>0?t.orders*300/t.seconds:null,unitsPerHour:t.seconds>0?t.units*300/t.seconds:null,claimed:ratio(t.claimedSeconds,t.robotSeconds),charging:ratio(t.chargingSeconds+t.seekingSeconds,t.robotSeconds),wait:ratio(t.reportedWaitSeconds,t.robotSeconds),empty:ratio(t.emptyDistance,t.distance),...t};}
window.DocklineMetrics385={version:'3.8.5',start,stop,movement,shipment,tick,report,policy};
function init(){
 const pane=document.getElementById('tasksPane');if(!pane||document.getElementById('dl385Metrics'))return;
 const el=(tag,t)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;return n;};
 const root=el('details');root.id='dl385Metrics';root.className='dl222-box';
 const label=el('input');label.placeholder='Observation label';label.maxLength=60;
 const button=el('button','Start observation');button.type='button';const body=el('div');
 const fmt=n=>valid(n)?n.toFixed(2):'—',pct=n=>valid(n)?(n*100).toFixed(1)+'%':'—';
 function render(){const q=window.DocklineQA,s=q?.state?.();if(!s)return;const d=s.metrics385||{},r=active(s);button.textContent=r?'Finish observation':'Start observation';
 body.replaceChildren(el('p','Site '+q.currentSiteId()+' · '+(r?'Recording':'Idle')));
 for(const v of [...(r?[r]:[]),...(Array.isArray(d.history)?d.history.slice(-5).reverse():[])]){const m=report(v);if(!m)continue;
 const row=el('div');row.append(el('h4',v.label+(v.mixed?' · mixed policy':'')),el('p',JSON.stringify(v.policy)),el('p',fmt(m.seconds)+' sim s · '+fmt(m.ordersPerHour)+' local orders/game hour · '+fmt(m.unitsPerHour)+' units/game hour'),el('p','AGV distance '+fmt(m.distance)+' tiles · empty '+pct(m.empty)+' · charger travel '+fmt(m.chargerDistance)+' tiles'),el('p','Claimed '+pct(m.claimed)+' · charging/seeking '+pct(m.charging)+' · reported traffic wait '+pct(m.wait)));body.append(row);}
 }
 button.onclick=()=>{const q=window.DocklineQA;if(!q||q.operationBusy()||q.state().running)return;const s=q.state();if(active(s))stop(s,q.gameTimeAbsolute());else start(s,q.gameTimeAbsolute(),label.value);q.persist();render();};
 root.append(el('summary','Warehouse performance observations'),el('p','Pause to start or finish. Export the same initial company save and restore it for separate policy runs of equal simulated duration. Compare only equivalent scenarios. Native AGV movement and local item-order loading only; claimed time is not productive utilization. No automatic replay.'),label,button,body);
 pane.querySelector('.panehead')?.after(root);root.addEventListener('toggle',()=>{if(root.open)render();});setInterval(()=>{if(root.open)render();},2000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
