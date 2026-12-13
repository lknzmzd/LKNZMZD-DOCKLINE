const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const window={},document={readyState:'loading',addEventListener(){}};
vm.runInNewContext(fs.readFileSync(process.argv[2],'utf8'),{window,document});
const api=window.DocklineV368,s={seed:42,w:2,h:1,grid:[['road','rack']],racks:{'1,0':{levels:1}},agents:[{id:1,kind:'agv',work:10,trafficWait:1},{id:2,kind:'agv',work:99},{id:3,kind:'worker',work:11}],jobs:[{id:10,agentId:1},{id:11,agentId:3},{id:12,agentId:null},{id:13,beltActive:true}]};
const storage={total:8,occupied:4},maintenance={counts:{failed:1,repairing:1,due:0,watch:0,healthy:2,unknown:1}};
const before=JSON.stringify(s),m=api.sample(s,storage,maintenance);
assert.equal(m.assignedAgvs,1);assert.equal(m.agvWaiting,1);assert.equal(m.unclaimed,1);assert.equal(m.knownAssets,4);assert.equal(m.unavailableAssets,2);assert.equal(m.assignedHumans,1);assert.equal(JSON.stringify(s),before);
const r=api.createRecorder();assert.equal(r.start({site:1,state:s,clock:0,hours:1.2/300,warmupHours:.3/300,label:'A'}),true);
assert.equal(r.start({site:1,state:s,clock:0,hours:1}),false);
const read=()=>({storage,maintenance});
let clock=0;
for(let i=0;i<10;i++){
 assert.equal(r.before(2,s,clock,.15,read),false);
 assert.equal(r.before(1,s,clock,.15,read),true);
 if(i===0)r.event(1,s,'outbound',{loads:99,units:99,itemPicking:true});
 if(i===2){r.event(1,s,'inbound',{cartons:3});r.event(1,s,'putaway',{cartons:2});r.event(1,s,'outbound',{loads:1,units:4,itemPicking:true,completed:true,acceptedAt:.3});}
 if(i===3){r.event(1,s,'outbound',{loads:2,units:2,itemPicking:false});r.event(1,s,'outbound',{loads:1,units:4,itemPicking:true,transfer:true});}
 r.event(2,s,'outbound',{loads:100,units:100,itemPicking:true});
 clock+=.15;r.after(1,s,clock);
}
let v=r.report();assert.equal(v.status,'complete');assert.ok(Math.abs(v.elapsed-1.2)<1e-8);assert.ok(Math.abs(v.startClock-.3)<1e-8);assert.equal(v.counts.outboundLoads,4);assert.equal(v.counts.transferLoads,1);assert.equal(v.counts.customerItemUnits,4);assert.equal(v.counts.customerLegacyCartons,2);assert.equal(v.counts.customerOrdersLoaded,1);assert.equal(v.counts.cycleOrders,1);assert.equal(v.counts.inboundCartons,3);assert.equal(v.counts.basePutawayCartons,2);
assert.ok(Math.abs(v.metrics.agvAssignmentShare-.5)<1e-8);assert.ok(Math.abs(v.metrics.agvTrafficWaitShare-.5)<1e-8);assert.ok(Math.abs(v.metrics.knownAssetUnavailableShare-.5)<1e-8);assert.ok(Math.abs(v.metrics.baseSlotOccupancyShare-.5)<1e-8);assert.equal(v.configEndpointMatch,true);assert.equal(api.compare(v,v).customerItemsPerHour,0);assert.equal(api.compare({...v,site:'2'},v),null);
const bad=api.createRecorder();bad.start({site:1,state:s,clock:0,hours:1});bad.event(1,s,'inbound',{cartons:1});assert.equal(bad.report().status,'invalid');
bad.start({site:1,state:s,clock:0,hours:1});bad.before(1,s,2,.15,read);assert.equal(bad.report().reason,'clock-or-state-discontinuity');
bad.start({site:1,state:s,clock:0,hours:1});bad.before(1,s,0,.15,read);bad.after(1,s,.3);assert.equal(bad.report().status,'invalid');
bad.start({site:1,state:s,clock:0,hours:1});bad.before(1,{},0,.15,read);assert.equal(bad.report().status,'invalid');
assert.equal(api.sample({agents:[],jobs:[]},null,null).knownAssets,null);
const policy=api.createRecorder();assert.equal(policy.start({site:1,state:s,clock:0,hours:1/300,routing:'native'}),true);
assert.equal(policy.allowOptimizedRouting(1,s),false);assert.equal(policy.allowOptimizedRouting(2,s),true);assert.equal(policy.allowOptimizedRouting(1,{}),true);
policy.cancel();assert.equal(policy.allowOptimizedRouting(1,s),true);
const zero=api.createRecorder();const empty={agents:[],jobs:[]};zero.start({site:1,state:empty,clock:0,hours:1/300});for(let i=0;i<8;i++){zero.before(1,empty,i*.15,.15,()=>({}));zero.after(1,empty,(i+1)*.15);}
assert.equal(zero.report().metrics.agvAssignmentShare,null);assert.equal(zero.report().metrics.knownAssetUnavailableShare,null);assert.equal(zero.report().metrics.customerItemsPerHour,0);
console.log('PASS: native custody, separated physical units, warm-up, fixed game clock, site isolation, weighted measures, discontinuity rejection, comparison and read-only state');

 // Deterministic stress across varied tick lengths, warm-up boundaries and day rollover clocks.
 let seed=123456;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 let ticks=0,events=0;
 for(let n=0;n<100;n++){
  const state={seed:n,w:2,h:2,grid:[['road','rack'],['road','floor']],agents:[{id:1,kind:'agv',work:10},{id:2,kind:'agv',trafficWait:1}],jobs:[{id:10,agentId:1}]};
  const r=api.createRecorder(),initial=7199.5+n*7200,goal=1+random()*30,warmup=random()*3;
  let clock=initial,expected=0,warmStart=null;
  assert.equal(r.start({site:1,state,clock,hours:goal/300,warmupHours:warmup/300,routing:n%2?'native':'optimized'}),true);
  while(r.active()){
   const dt=.01+random()*.14,measuring=clock-initial+1e-7>=warmup;
   if(measuring&&warmStart===null)warmStart=clock;
   assert.equal(r.before(1,state,clock,dt,()=>({storage:{total:8,occupied:3}})),true);
   r.event(2,state,'outbound',{loads:999,units:999,itemPicking:true});
   if(random()<.2){r.event(1,state,'outbound',{loads:1,units:3,itemPicking:true});if(measuring){expected+=3;events++;}}
   clock+=dt;r.after(1,state,clock);ticks++;
  }
  const v=r.report();assert.equal(v.status,'complete');assert.ok(Math.abs(v.elapsed-(clock-warmStart))<1e-6);
  assert.ok(v.elapsed+1e-6>=goal&&v.elapsed<=goal+.150001);assert.equal(v.counts.customerItemUnits,expected);
  assert.ok(Math.abs(v.metrics.agvAssignmentShare-.5)<1e-8);assert.ok(Math.abs(v.metrics.baseSlotOccupancyShare-.375)<1e-8);
  assert.equal(r.allowOptimizedRouting(1,state),true);
 }
 console.log('PASS: 100 deterministic randomized schedules, '+ticks+' ticks, '+events+' measured cargo events');
