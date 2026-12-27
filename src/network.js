/* Dockline 5 • Export lanes, competitors, delivery accounts and overseas warehouses.
   All times are in native company seconds. Distances are spherical estimates.
   These corridors describe game routes, not navigation instructions. */
(() => {
  'use strict';
  const F=window.DocklineFreight;
  const start=[F.hub.lon,F.hub.lat];
  const roads={
    RTM:[[9.72,53.42],[9.24,53.12],[8.8,53.05],[8.25,52.85],[8.04,52.29],[7.35,52.25],[6.8,52.26],[6.13,52.21],[5.98,52.01],[5.12,52.08],[4.72,52.02]],
    WAW:[[10.8,53.43],[11.52,53.42],[12.52,52.91],[13.31,52.33],[14.56,52.32],[15.51,52.34],[16.92,52.39],[18.25,52.16],[19.49,51.9],[20.33,52.08]],
    IST:[[10.1,52.38],[11.6,52.1],[12.37,51.34],[13.72,51.05],[14.42,50.08],[16.6,49.19],[17.1,48.15],[19,47.48],[20.14,46.26],[20.46,44.82],[21.9,43.32],[23.32,42.7],[24.75,42.14],[26.55,41.68],[27.5,41.4]]
  };
  roads.GYD=[...roads.IST,[29,41],[30.4,40.77],[32.6,40.9],[34.6,40.93],[36.33,41.27],[37.87,40.97],[39.74,40.99],[41.62,41.64],[42.69,42.25],[44.8,41.71],[46.37,40.67],[48.13,40.03]];
  const elbe=[[9.49,53.57],[9.18,53.88],[8.73,53.88],[8.17,54.1],[7.56,54.2],[5.56,53.94],[4.2,53.3],[3.57,52.4]];
  const channel=[...elbe,[2.32,51.54],[1.5,51],[0,50.33],[-3.4,49.7],[-5.65,48.69]];
  const med=[...channel,[-10,45],[-10.86,39],[-9.77,36.23],[-5.6,35.97],[-1.4,36.33],[7.6,37.85],[11.5,37.18],[13.77,35.49]];
  const suez=[...med,[22.8,34.2],[31.7,31.72],[32.34,31.25],[32.35,30.58],[32.55,29.9],[33.83,27.75],[38.3,21],[42.9,12.6],[45.4,11.86],[51.8,12.6]];
  const strait=[...suez,[69.6,5.5],[80,4.55],[93.42,6.6],[96,6.35],[98.6,4.85],[100.8,2.9],[103.54,1.19]];
  const seas={
    RTM:[...elbe,[3.96,51.98],[4.15,51.97]],
    IST:[...med,[22.6,35.8],[23.55,36.14],[25.16,37.64],[25.49,39.3],[26.16,40.04],[26.72,40.4],[27.73,40.65]],
    JFK:[...channel,[-16,48.6],[-29,48.2],[-46.6,44],[-60.7,41.7],[-70.5,39.8],[-73.85,40.34],[-74.05,40.66]],
    GRU:[...channel,[-14,41],[-20,26],[-25,12],[-28,-1],[-32,-11],[-37,-20],[-40,-24],[-44.8,-25],[-46.3,-23.98]],
    SIN:strait,
    HND:[...strait,[104.48,1.18],[108.38,7.4],[117,17],[122.67,21.57],[126,27],[135,32.62],[139.7,34.9]],
    SYD:[...suez,[70,-8],[97,-28],[114,-36.45],[129,-37.32],[143,-40],[147.5,-39.4],[151,-38.5],[151.76,-34.9]]
  };
  const ports={JFK:'New York Harbor',RTM:'Europoort',IST:'Ambarlı',SIN:'Tuas',HND:'Tokyo Bay',SYD:'Port Botany',GRU:'Santos'};
  const rad=Math.PI/180;
  const half=x=>Math.sin(rad*x/2)**2;
  const dist=([a,b],[x,y])=>12742*Math.asin(Math.min(1,Math.sqrt(half(b-y)+Math.cos(b*rad)*Math.cos(y*rad)*half(a-x))));
  function flight(a,b){
    const vector=([x,y])=>[Math.cos(y*rad)*Math.cos(x*rad),Math.cos(y*rad)*Math.sin(x*rad),Math.sin(y*rad)];
    const p=vector(a),q=vector(b);
    return Array.from({length:95},(_,i)=>{
      const [x,y,z]=p.map((v,j)=>v+(q[j]-v)*i/94);
      return [Math.atan2(y,x)/rad,Math.atan2(z,Math.hypot(x,y))/rad];
    });
  }
  function line(points){
    const at=[0];
    for(let i=1;i<points.length;i++)at.push(at[i-1]+dist(points[i-1],points[i]));
    const km=at.at(-1);
    function locate(t){
      const d=Math.max(0,Math.min(1,t))*km;
      let j=1;while(j<at.length-1&&at[j]<d)j++;
      const a=points[j-1],b=points[j],u=(d-at[j-1])/(at[j]-at[j-1]||1);
      return [a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1]),Math.atan2(a[1]-b[1],b[0]-a[0])];
    }
    return {points,km:Math.round(km),locate};
  }
  const lanes={},modes=code=>Object.keys(lanes[code]||{});
  for(const r of F.routes){
    const code=r.code,dest=[r.lon,r.lat],types=lanes[code]={};
    if(roads[code])types.Road=line([start,...roads[code],dest]);
    if(seas[code])types.Sea=line([start,...seas[code],...(['GRU','JFK'].includes(code)?[]:[dest])]);
    if(code!=='RTM')types.Air=line(flight(start,dest));
  }
  const rates={Road:{speed:72,fuel:.13},Sea:{speed:34,fuel:.008},Air:{speed:825,fuel:.066}};
  const names=['Northstar Freight','BlueRoute Logistics','MetroLink Supply'];
  const now=s=>((s.day||1)-1)*7200+(s.time||0);
  // One simulation minute = 24 line-haul minutes. Depot jobs use the regular warehouse clock.
  const travel=(mode,km)=>Math.max(28,Math.round(km/rates[mode].speed*300/24));
  const lane=(code,mode)=>lanes[code]?.[mode];
  const rivalRoutes=[['JFK','Sea',.42],['WAW','Road',.35],['GYD','Air',.7],['SIN','Sea',.57],
    ['HND','Air',.78],['IST','Road',.67],['GRU','Sea',.76],['NBO','Air',.55],['SYD','Sea',.8],
    ['LAX','Air',.58],['RTM','Road',.76],['SYD','Air',.86]];
  // A rival travelling back to Hamburg keeps the same vehicle and reverses at the end of the lane.
  const fleet=rivalRoutes.map(([code,mode,seed],i)=>{
    const path=lane(code,mode);
    return {i,code,mode,path,rival:i%3,seed,duration:travel(mode,path.km)};
  });
  const rivals=s=>s.world?.competition?.rivals;
  function rivalPos(v,t){
    const x=(t/v.duration+v.seed)%2;
    return {p:x>1?2-x:x,reverse:x>1};
  }
  function board(s){
    const t=now(s);
    return names.map((name,i)=>{
      const company=rivals(s)?.[i]||{};
      const trips=fleet.filter(v=>v.rival===i).reduce((sum,v)=>sum+Math.floor(v.seed+t/v.duration),0);
      return {name,trips,index:Math.min(130,Math.max(75,Number(company.priceIndex)||100)),wins:Number(company.wins)||0};
    });
  }
  const empty=()=>({version:1,next:1,jobs:[],recent:[],depots:{},delivered:0,units:0,margin:0,won:0});
  const read=s=>s.world?.global500||empty();
  const data=s=>(s.world.global500??=empty());
  const fuel=s=>{
    const i=Math.floor(now(s)/300);
    return Math.round(100*(1.63+.21*Math.sin(i*.68)+.12*Math.cos(i*.39)))/100;
  };
  function quote(s,code,priority,options={}){
    const r=F.route(code),mode=options.mode||r?.mode,path=lane(code,mode);
    if(!r||!path||typeof priority!=='boolean'||!Object.hasOwn(rates,mode))return null;
    const t=now(s),slot=Math.floor(t/300),id=F.routes.indexOf(r);
    const depot=read(s).depots[code],level=depot?.level||0;
    const demand=Math.round(100+12*Math.sin(id*3+slot*.78)+4*Math.cos(slot+id));
    const companies=board(s);
    const competitor=companies[(id+slot)%3];
    const index=Math.round(Math.max(80,Math.min(125,competitor.index+5*Math.sin(slot+id*2)-Math.min(6,competitor.wins))));
    const pressure=fleet.filter(v=>v.mode===mode&&v.code===code&&rivalPos(v,t).p>.76).length;
    const traffic=s.world?.globalTrade?.shipments?.filter(j=>j.mode==='sea'&&['loading','loading_queue','unloading_queue','unloading'].includes(j.terminal?.phase)).length||0;
    const queue=mode==='Sea'?Math.min(9,1+(id+slot*3)%4+pressure+traffic):0;
    const eu=['RTM','WAW'].includes(code);
    const express=!eu&&options.express===true;
    const inspection=eu?0:express?9:((slot+id)%3===0?105:45);
    const qty=r.qty,litre=fuel(s);
    const energy=Math.round(path.km*rates[mode].fuel*litre*(1+.013*qty));
    const handling=Math.round((570*qty+100)*(priority?1.32:1));
    const customs=eu?0:Math.round(22*qty+55+(express?95:0));
    const dock=mode==='Sea'?55+queue*16:mode==='Air'?155+qty*40:48;
    const freightRate=mode==='Sea'?1.03:mode==='Air'?1.19:1;
    const gross=Math.round((670*qty+140+path.km*.043)*demand/100*index/100*freightRate*(priority?1.15:1));
    const bonus=level*qty*92;
    const costs=energy+customs+dock;
    const payout=gross+bonus-costs;
    const duration=travel(mode,path.km),delay=Math.max(0,queue*18-12*level);
    // The rival quotes a service deadline, shared by standard and pre-filed customs.
    const race=duration+290+qty*14+Math.round((index-90)*2)+(eu?0:45);
    const prize=Math.round(gross*.14);
    const base={code,mode,km:path.km,qty,priority,express,level,handling,litre,demand,race,prize,competitor:companies.indexOf(competitor),
      index,queue,delay,inspection,duration,energy,customs,dock,gross,bonus,costs,payout,total:handling+payout};
    return window.DocklineOwnership?window.DocklineOwnership.rate(s,base,options):base;
  }
  function launch(s,o,site){
    if(!o.line500||o.departed500||o.shipped<o.qty||!Number.isFinite(o.loadedAt400))return false;
    const n=data(s),q=o.line500,id=n.next++;
    const start=o.loadedAt400;
    const sail=start+q.delay,arrive=sail+q.duration,clear=arrive+q.inspection;
    n.jobs.push({id,site,order:o.id,q,start,sail,arrive,clear,deadline:o.acceptedAt+q.race,finish:null,stored:false});
    window.DocklineOwnership?.depart(s,n.jobs.at(-1));
    o.departed500=id;
    return true;
  }
  const stage=(j,t)=>j.blocked|| (j.finish!=null?(j.stored?'In warehouse':'Delivered'):
    t<j.sail?(j.q.reverse&&j.q.vehicle?'Positioning':'Port queue'):t<j.arrive?'In transit':t<j.clear?'Customs':'At terminal');
  const ratio=(j,t)=>Math.max(0,Math.min(1,(t-j.sail)/(j.arrive-j.sail)));
  const capacity=d=>d?.level===2?100:d?.level===1?35:0;
  const buildCost=d=>d?.level===1?14000:7800;
  function build(s,code,confirmPrice){
    const r=F.route(code),prev=read(s).depots[code],cost=buildCost(prev);
    if(!r||(s.overseas600?s.overseas600!==code:F.progress(s).visited.size<r.unlock&&!prev?.level)||prev?.until||prev?.level>=2||s.cash<cost||cost!==confirmPrice||
      window.DocklineFinance?.canInvest?.()===false)return false;
    const d=prev||{level:0,units:0,handled:0};
    s.cash-=cost;s.expenses+=cost;
    window.DocklineFinance?.tagCapex(cost,window.DocklineQA?.currentSiteId()||1,'facilities','Overseas warehouse · '+r.city);
    d.since=now(s);d.until=d.since+(d.level?180:90);
    data(s).depots[code]=d;
    return true;
  }
  function tick(s){
    const n=s.world?.global500;if(!n)return;
    const t=now(s);
    for(const [code,d] of Object.entries(n.depots))if(d.until&&t>=d.until){
      d.level++;d.until=0;
      window.DocklineOwnership?.commission(s,code);
      window.DocklineQA?.refreshSiteUI?.();
    }
    for(let i=n.jobs.length-1;i>=0;i--){
      const j=n.jobs[i],q=j.q;
      if(t<j.clear)continue;
      const d=n.depots[q.code];
      const transfer=window.DocklineOwnership?.handoff(s,j,t);
      if(transfer){
        if(transfer!=='complete'){j.blocked=transfer;continue}
        j.finish=t;
      }
      if(j.finish==null){
        if(d?.level){
          if(d.units+q.qty>capacity(d))continue;
          d.units+=q.qty;j.stored=true;j.finish=t+(d.level===2?12:30);
        }else j.finish=t;
      }
      if(t<j.finish)continue;
      if(j.stored){d.units-=q.qty;d.handled+=q.qty;j.stored=false}
      // Only a live job can settle. Remove it before the next company tick.
      n.jobs.splice(i,1);
      const award=t<=j.deadline?q.prize:0;
      const vehicle=window.DocklineOwnership?.byId(s,q.vehicle);
      if(vehicle)vehicle.profit+=q.payout+award;
      n.units+=q.qty;n.delivered++;n.margin+=q.payout+award;
      if(award)n.won++;
      s.cash+=q.payout+award;s.earned+=q.gross+q.bonus+award;s.expenses+=q.costs;
      window.DocklineFinance?.tagRevenue(q.gross+q.bonus+award,j.site,'fleet.customer_revenue','International delivery');
      window.DocklineFinance?.tagExpense(q.costs,j.site,'fleet.export','Fuel, clearance and transport');
      n.recent.unshift({id:j.id,reverse:!!q.reverse,code:q.code,mode:q.mode,qty:q.qty,payout:q.payout+award,award,at:t});
      if(n.recent.length>12)n.recent.pop();
    }
  }
  function validQuote(q){
    const r=q&&F.route(q.code);
    return !!r&&modes(q.code).includes(q.mode)&&q.qty===r.qty&&q.km===lane(q.code,q.mode).km&&
      ['race','prize','handling','energy','customs','dock','gross','bonus','costs','duration','inspection','delay','queue','index','demand','level','competitor'].every(
        k=>Number.isSafeInteger(q[k])&&q[k]>=0&&q[k]<1000000)&&q.competitor<3&&Number.isSafeInteger(q.payout)&&Number.isFinite(q.litre)&&q.duration>0&&
      (!q.vehicle||(Number.isSafeInteger(q.vehicle)&&q.vehicle>0&&window.DocklineOwnership?.model(q.model)?.mode===q.mode&&
      [q.crew,q.wear,q.stops,q.burn,q.fuelAfter].every(n=>Number.isSafeInteger(n)&&n>=0)&&q.wear<=100&&q.fuelAfter<=100))&&
      q.costs===q.energy+q.customs+q.dock+(q.crew||0)&&q.payout===q.gross+q.bonus-q.costs&&q.total===q.handling+q.payout;
  }
  function valid(s){
    if(!s.orders.every(o=>!o.line500||(validQuote(o.line500)&&o.line500.code===o.freight400?.route&&o.line500.qty===o.qty&&o.fee===o.line500.handling)))return false;
    const n=s.world?.global500;
    if(n===undefined)return true;
    if(!n||n.version!==1||!Number.isSafeInteger(n.next)||n.next<1||!Array.isArray(n.jobs)||!Array.isArray(n.recent)||n.recent.length>12||
       !n.depots||typeof n.depots!=='object'||Array.isArray(n.depots)||![n.won,n.delivered,n.units,n.margin].every(Number.isSafeInteger))return false;
    const seen=new Set(),counts={};
    for(const j of n.jobs){
      if(!j||!validQuote(j.q)||!Number.isSafeInteger(j.id)||j.id<1||j.id>=n.next||seen.has(j.id)||!Number.isSafeInteger(j.site)||
        ![j.start,j.sail,j.arrive,j.clear,j.deadline].every(Number.isFinite)||j.start>j.sail||j.sail>=j.arrive||j.arrive>j.clear||
        (j.finish!==null&&(!j.stored||!Number.isFinite(j.finish)||j.finish<j.clear))||j.stored!==(j.finish!==null))return false;
      const source=j.site===1?s:s.multiSiteSaves?.[j.site];
      const order=source?.orders?.find?.(o=>o?.id===j.order);
      if(!order||order.departed500!==j.id||order.loadedAt400!==j.start||order.shipped<order.qty||
        order.acceptedAt+j.q.race!==j.deadline||!order.line500||Object.keys(j.q).some(k=>order.line500[k]!==j.q[k]))return false;
      seen.add(j.id);
      if(j.blocked&&!['Waiting for floor','Terminal full','Manifest on hold','Waiting for dock','Unloading & storing','Manual receiving'].includes(j.blocked))return false;
      if(j.receipt){
        const target=j.q.reverse?s:s.multiSiteSaves?.[window.DocklineOwnership.codeId(j.q.code)];
        if(j.receipt!=='DL6-'+j.id||!target?.deliveries?.some?.(d=>d?.regionalShipmentId===j.receipt))return false;
      }
      if(j.stored||(j.receipt&&!j.q.reverse))counts[j.q.code]=(counts[j.q.code]||0)+j.q.qty;
    }
    for(const j of n.recent){
      if(!j||!F.route(j.code)||!modes(j.code).includes(j.mode)||![j.id,j.qty,j.payout,j.award].every(Number.isSafeInteger)||!Number.isFinite(j.at)||seen.has(j.id))return false;
      seen.add(j.id);
    }
    for(const [code,d] of Object.entries(n.depots)){
      if(!F.route(code)||!d||![0,1,2].includes(d.level)||!Number.isFinite(d.until)||!Number.isFinite(d.since)||
        !Number.isSafeInteger(d.handled)||d.units!==(counts[code]||0)||d.units>capacity(d))return false;
    }
    return Object.keys(counts).every(code=>n.depots[code]);
  }
  window.DocklineExportNetwork={lane,modes,now,ports,board,fleet,rivalPos,quote,read,build,buildCost,capacity,fuel,launch,tick,stage,ratio,valid,line,flight};
})();
