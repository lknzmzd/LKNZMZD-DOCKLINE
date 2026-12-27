/* Dockline Freight. A campaign per warehouse, derived entirely from saved orders. */
(() => {
  'use strict';
  // Longitude, latitude. The origin is a fictional hub in Hamburg.
  const hub = {code:'HAM',city:'Hamburg',lon:9.99,lat:53.55};
  const routes = [
    ['RTM','Rotterdam',4.48,51.92,1,0,'Road',1.18],
    ['WAW','Warsaw',21.01,52.23,3,0,'Road',1.16],
    ['IST','Istanbul',28.98,41.01,5,1,'Road',1.25],
    ['GYD','Baku',49.87,40.41,6,2,'Air',1],
    ['CAI','Cairo',31.24,30.04,8,3,'Air',1],
    ['JFK','New York',-73.78,40.64,10,4,'Air',1],
    ['NBO','Nairobi',36.82,-1.29,12,5,'Air',1],
    ['SIN','Singapore',103.82,1.35,15,6,'Air',1],
    ['HND','Tokyo',139.78,35.55,18,7,'Air',1],
    ['GRU','São Paulo',-46.47,-23.43,20,8,'Air',1],
    ['LAX','Los Angeles',-118.41,33.94,22,9,'Air',1],
    ['SYD','Sydney',151.18,-33.95,25,10,'Air',1]
  ].map(([code,city,lon,lat,qty,unlock,mode,detour])=>{
    const rad=Math.PI/180, half=x=>Math.sin(rad*x/2)**2;
    const a=half(lat-hub.lat)+Math.cos(rad*hub.lat)*Math.cos(rad*lat)*half(lon-hub.lon);
    const km=Math.round(12742*Math.asin(Math.sqrt(a))*detour);
    return {code,city,lon,lat,qty,unlock,mode,km};
  });
  const products={APP:'Apparel',ELE:'Electronics',TOO:'Tools',HOM:'Homeware',PAR:'Spare parts',
    KIT:'Kitchen units',COS:'Cosmetics',MED:'Medical supplies',OFF:'Office supplies'};
  const route=code=>routes.find(r=>r.code===code);
  function eligible(b) {
    return b.status==='stored'&&b.orderId==null&&!b.target&&!b.cacheRack&&!b.relocation372&&
      !b.isPickPackage&&!b.unknown&&!!b.location&&Object.hasOwn(products,b.sku)&&
      Number.isSafeInteger(b.qty)&&b.qty>0;
  }
  function stock(s) {
    const units={};
    for(const b of s.boxes) {
      if(!eligible(b))continue;
      units[b.sku]=(units[b.sku]||0)+b.qty;
    }
    return Object.entries(units).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  }
  function progress(s) {
    const orders=s.orders.filter(o=>route(o.freight400?.route));
    const completed=orders.filter(o=>o.shipped>=o.qty&&Number.isFinite(o.loadedAt400));
    const visited=new Set(completed.map(o=>o.freight400.route));
    const active=orders.find(o=>o.shipped<o.qty);
    const perfect=o=>o.loadedAt400<=o.packDeadlineAt&&!o.pickPenaltyCharged&&!o.packPenaltyCharged;
    const medals=completed.reduce((sum,o)=>sum+1+Number(perfect(o))+
      Number(perfect(o)&&o.freight400.priority===true),0);
    const open=routes.filter(r=>r.unlock<=visited.size);
    const next=open.find(r=>!visited.has(r.code))||open[completed.length%open.length];
    const latest=completed.at(-1);
    return {completed,visited,active,medals,open,next,latest,perfect};
  }
  // Quote the handling fee after a carrier allowance. No second charge to the player.
  function quote(s,code,priority=false) {
    const r=route(code);
    if(!r||typeof priority!=='boolean')return null;
    const p=progress(s),lines=[];
    let missing=r.qty;
    for(const [sku,qty] of stock(s)) {
      const n=Math.min(qty,missing);
      if(!n)break;
      lines.push({sku,qty:n});
      missing-=n;
    }
    const locked=s.overseas600?s.overseas600!==code:p.visited.size<r.unlock;
    const required=['inbound','outbound','pick','pack','sort'];
    const stations=required.every(t=>s.grid.some(row=>row.includes(t)));
    const crew=['worker','picker','packer'].every(role=>s.agents.some(a=>a.kind===role||
      (role==='picker'&&a.kind==='pickArm')||(role==='packer'&&['packMachine','packbot'].includes(a.kind))));
    const available=!locked&&!p.active&&!missing&&stations&&crew;
    const freight=Math.round((r.mode==='Air'?0.038:0.22)*r.km+12*r.qty);
    const gross=Math.round(960*r.qty+0.12*r.km+250);
    const fee=Math.round(gross*(priority?1.32:1))-freight;
    const pickHours=priority?(r.qty>10?2:1):8;
    const packHours=priority?(r.qty>10?4:2):16;
    return {lines,missing,qty:r.qty,available,locked,crew,stations,fee,freight,pickHours,packHours};
  }
  window.DocklineFreight={hub,routes,route,products,quote,progress,stock,eligible};
})();
