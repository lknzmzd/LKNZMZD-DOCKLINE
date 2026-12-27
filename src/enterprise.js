/* Dockline 6 • company vehicles and overseas warehouse interiors.
   The original warehouse engine handles every physical carton and hire. */
(() => {
  'use strict';
  const G=window.DocklineExportNetwork,F=window.DocklineFreight;
  const qa=()=>window.DocklineQA;
  const models=[
    ['swift','Swift 75','Road',9800,5,85,1550,260,32],
    ['titan','Titan 440','Road',24700,26,76,3300,540,47],
    ['coaster','Coaster 14','Sea',36500,14,39,12000,1720,103],
    ['meridian','Meridian 40','Sea',94000,40,44,26000,3500,142],
    ['kite','Kite 12','Air',46500,12,580,4200,1740,78],
    ['stratus','Stratus 30','Air',132000,30,920,14600,4320,129]
  ].map(([key,name,mode,price,capacity,speed,range,tank,crew])=>({key,name,mode,price,capacity,speed,range,tank,crew}));
  const model=key=>models.find(m=>m.key===key);
  const vehicles=s=>s.world?.ownership600?.vehicles||[];
  const byId=(s,id)=>vehicles(s).find(v=>v.id===id);
  const codeId=code=>600001+F.routes.findIndex(r=>r.code===code);
  const lots=s=>Object.values(s.world?.global500?.depots||{}).filter(d=>d.level&&d.lot600).map(d=>d.lot600);
  const lot=(s,id)=>id>=600001?lots(s).find(l=>l.id===id):null;
  function commission(s,code,register=qa()?.registerNewSite){
    const d=G.read(s).depots[code],r=F.route(code);
    if(!d?.level||!r||!register)return false;
    const id=codeId(code);
    const l=d.lot600??={id,overseas600:code,name:r.city+' · '+code,type:'warehouse',
      w:2,h:2,constructed:true,area:400,stock:{},capacity:G.capacity(d),pricePaid:7800};
    l.capacity=G.capacity(d);
    if(d.level===2){l.w=3;l.h=3;l.area=900}
    return register(l);
  }
  function hydrate(s,register){
    for(const code of Object.keys(G.read(s).depots))commission(s,code,register);
  }
  function stateOf(s,v){
    const t=G.now(s);
    if(v.service>t)return 'In service';
    if(v.end>t)return t<v.sail?(v.reverse?'Positioning':'Port queue'):t<v.arrive?'In transit':t<v.turn?'Turnaround':'Returning';
    if(v.reserved){
      const o=qa()?.siteState(v.reserved.site)?.orders.find(o=>o.id===v.reserved.order);
      if(o&&o.shipped<o.qty&&o.line500?.vehicle===v.id)return 'Reserved';
    }
    return v.condition<35?'Service due':v.fuel<8?'Refuel':'Ready';
  }
  const idle=(s,v)=>['Ready','Service due','Refuel'].includes(stateOf(s,v));
  const price=(s,v,kind)=>{
    const m=model(v.model);
    if(kind==='sell')return Math.round(m.price*(.38+.34*v.condition/100)*Math.max(.58,1-v.km/850000));
    if(kind==='repair')return Math.round(m.price*.0016*(100-v.condition));
    if(kind==='fuel')return Math.ceil(m.tank*(100-v.fuel)/100*G.fuel(s));
    return null;
  };
  function transact(s,action,id,expected){
    if(!s.world||qa()?.operationBusy?.())return false;
    const v=byId(s,id),buy=action==='buy',m=model(buy?id:v?.model);
    if(!m||(!buy&&(!v||!idle(s,v))))return false;
    const amount=buy?m.price:price(s,v,action);
    const sale=action==='sell';
    if(!(amount>0)||amount!==expected||(!sale&&s.cash<amount))return false;
    if(buy&&(vehicles(s).length>=50||window.DocklineFinance?.canInvest?.()===false))return false;
    const reg=s.world.ownership600??={serial:1,vehicles:[]};
    if(buy)reg.vehicles.push({id:reg.serial++,model:m.key,condition:100,fuel:100,km:0,trips:0,
      service:0,end:0,profit:0,reserved:null,spent:0});
    else if(sale)reg.vehicles.splice(reg.vehicles.indexOf(v),1);
    else if(action==='repair'){v.condition=100;v.service=G.now(s)+60;v.spent+=amount}
    else if(action==='fuel'){v.fuel=100;v.spent+=amount}
    else return false;
    const site=qa()?.currentSiteId?.()||1,fin=window.DocklineFinance;
    if(sale){
      s.cash+=amount;s.earned+=amount;
      fin?.tagRevenue(amount,site,'fleet.resale',m.name+' resale');
    }else{
      s.cash-=amount;s.expenses+=amount;
      if(buy)fin?.tagCapex(amount,site,'fleet.purchase',m.name+' purchase');
      else fin?.tagExpense(amount,site,'fleet.'+action,m.name+' '+action);
    }
    qa()?.persist?.();
    return true;
  }
  // Quote a round trip, including the empty leg. Each en-route stop replenishes fuel.
  function plan(s,v,q){
    const m=model(v.model),status=stateOf(s,v);
    if(m.mode!==q.mode)return {error:'Wrong transport mode'};
    if(m.capacity<q.qty)return {error:'Capacity '+m.capacity+' units'};
    if(status!=='Ready')return {error:status};
    const distance=q.km*2,load=1+.12*q.qty/m.capacity;
    const burn=Math.max(7,Math.ceil(100*distance*load/m.range));
    const stops=Math.floor((burn-1)/100),required=Math.min(burn,100);
    if(v.fuel<required)return {error:'Refuel to '+required+'%'};
    const fuelAfter=v.fuel+stops*100-burn;
    const energy=Math.ceil(stops*m.tank*q.litre);
    const crew=Math.ceil(m.crew*(1+distance/m.speed/18));
    const duration=Math.max(20,Math.round(q.km/m.speed*12.5+stops*7));
    const wear=Math.min(30,Math.ceil(3+burn*.031));
    return {duration,crew,energy,wear,stops,fuelAfter,burn};
  }
  function rate(s,base,options){
    const q={...base,network600:true,reverse:s.overseas600===base.code};
    if(!options.vehicle)return q;
    const v=byId(s,options.vehicle);
    if(!v)return null;
    const trip=plan(s,v,q);if(trip.error)return null;
    // The operator retains the carrier's margin. Tank fuel was paid for at purchase/refill.
    const extra=Math.round(q.gross*.24);
    const costs=trip.energy+trip.crew+q.dock+q.customs;
    const payout=q.gross+extra+q.bonus-costs;
    return {...q,...trip,vehicle:v.id,model:v.model,gross:q.gross+extra,costs,payout,
      delay:q.delay+(q.reverse?trip.duration:0),total:q.handling+payout};
  }
  function reserve(s,o,site){
    const v=byId(s,o.line500?.vehicle);
    if(v)v.reserved={site,order:o.id};
  }
  function depart(s,j){
    const q=j.q,v=byId(s,q.vehicle);if(!v)return;
    v.reserved=null;v.sail=j.sail;v.arrive=j.arrive;v.code=q.code;v.reverse=q.reverse;
    v.turn=j.arrive+({Road:15,Sea:55,Air:30})[q.mode];
    v.end=v.turn+(q.reverse?0:q.duration);
    v.fuel=q.fuelAfter;v.condition=Math.max(0,v.condition-q.wear);
    v.km+=2*q.km;v.trips++;
  }
  function destination(j){return j.q.reverse?1:codeId(j.q.code)}
  function handoff(s,j,t){
    const q=j.q,d=G.read(s).depots[q.code],Q=qa();
    if(!q.network600||!Q||j.stored||(!q.reverse&&!d?.level))return null;
    const target=destination(j);
    const site=Q.siteState(target);
    if(!site)return 'Waiting for floor';
    if(!j.receipt){
      if(j.retryAt>t)return j.blocked;
      if(!q.reverse&&d.units+q.qty>G.capacity(d))return 'Terminal full';
      const source=Q.siteState(j.site),o=source?.orders.find(o=>o.id===j.order);
      if(!o)return 'Manifest on hold';
      const token='DL6-'+j.id;
      const receipt=Q.receiveRegionalShipment(target,{id:token,from:q.reverse?F.route(q.code).city:'Hamburg',
        method:'truck',qty:q.qty,manifest:o.lines});
      if(!receipt?.ok){j.retryAt=t+4;return 'Waiting for dock'}
      // The sending warehouse already scanned this stock against the signed manifest.
      const inbound=site.deliveries.find(del=>del.regionalShipmentId===token);
      if(!inbound)return 'Waiting for dock';
      for(const b of site.boxes)if(b.deliveryId===inbound.id)b.unknown=false;
      j.receipt=token;j.receivedAt=t;
      if(!q.reverse)d.units+=q.qty;
    }
    const del=site.deliveries.find(x=>x.regionalShipmentId===j.receipt);
    if(!del?.stored600)return site.autoReceiving?'Unloading & storing':'Manual receiving';
    if(!q.reverse){d.units-=q.qty;d.handled+=q.qty}
    return 'complete';
  }
  function putaway(s,d,b){
    if(typeof d?.regionalShipmentId!=='string'||!d.regionalShipmentId.startsWith('DL6-'))return;
    b.inRack600=true;
    if(d.boxIds.every(id=>s.boxes.some(x=>x.id===id&&x.inRack600))){
      d.stored600=true;d.step='done';
    }
  }
  function check(s){
    const reg=s.world?.ownership600;
    if(reg!==undefined){
      if(!reg||!Number.isSafeInteger(reg.serial)||reg.serial<1||!Array.isArray(reg.vehicles)||reg.vehicles.length>50)return false;
      const ids=new Set();
      for(const v of reg.vehicles){
        if(!v||!model(v.model)||!Number.isSafeInteger(v.id)||v.id<1||v.id>=reg.serial||ids.has(v.id)||
          ![v.condition,v.fuel,v.km,v.trips,v.service,v.end,v.spent].every(n=>Number.isFinite(n)&&n>=0)||
          !Number.isFinite(v.profit)||v.fuel>100||v.condition>100)return false;
        if(v.end&&(!G.modes(v.code).includes(model(v.model).mode)||![v.sail,v.arrive,v.turn].every(Number.isFinite)||
           v.sail>v.arrive||v.arrive>v.turn||v.turn>v.end))return false;
        ids.add(v.id);
      }
    }
    if(s.overseas600&&!F.route(s.overseas600))return false;
    for(const o of s.orders){
      const q=o.line500;if(!q?.network600)continue;
      if(q.reverse!==!!s.overseas600||q.reverse&&s.overseas600!==q.code)return false;
      if(q.vehicle&&o.shipped<o.qty&&s.world){
        const v=byId(s,q.vehicle);
        if(!v||v.model!==q.model||v.reserved?.order!==o.id)return false;
      }
    }
    if(s.world?.global500){
      for(const [id,floor] of Object.entries(s.multiSiteSaves||{})){
        if(floor?.overseas600&&(+id!==codeId(floor.overseas600)||!s.world.global500.depots[floor.overseas600]?.lot600))return false;
        if(!Array.isArray(floor?.orders))return false;
        for(const o of floor.orders){
          if(!o?.line500?.vehicle||o.shipped>=o.qty)continue;
          const v=byId(s,o.line500.vehicle);
          if(!v||v.model!==o.line500.model||v.reserved?.order!==o.id||v.reserved?.site!==+id)return false;
        }
      }
      for(const [code,d] of Object.entries(s.world.global500.depots||{})){
        if(!d?.lot600)continue;
        const id=codeId(code),l=d.lot600;
        if(l.id!==id||l.overseas600!==code||l.name!==F.route(code)?.city+' · '+code||l.type!=='warehouse'||!l.constructed||
          s.multiSiteSaves?.[id]?.overseas600!==code)return false;
      }
    }
    return true;
  }
  window.DocklineOwnership={models,model,vehicles,byId,lots,lot,codeId,commission,hydrate,stateOf,idle,price,transact,plan,rate,reserve,depart,handoff,destination,putaway,check};
})();
