const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const window={},document={readyState:'loading',addEventListener(){}};
for(const n of [141,145,146])vm.runInNewContext(fs.readFileSync('src/scripts/script_'+n+'.js','utf8'),{window,document});
const api=window.DocklineRecovery;
const fixture=()=>({running:false,cash:100,racks:{A:{levels:4}},agents:[],vehicles:[],outOffers:[],orders:[{id:1,cancellable375:true,itemPicking:true,deadlineVersion:1,qty:2,shipped:0,pickDoneJobs:0,packDoneJobs:0,pickPenaltyCharged:false,packPenaltyCharged:false,pickDeadlineAt:20,packDeadlineAt:40,pickTotalJobs:1,lines:[{sku:'APP',qty:2}]}],boxes:[{id:2,orderId:1,status:'reserved',sku:'APP',qty:4,location:{rack:'A',level:1,column:2}}],jobs:[{id:3,boxId:2,kind:'retrieve',flow:4,step:0,agentId:null,pickQty:2,origin375:{orderId:1,sku:'APP',qty:4,pickQty:2,rack:'A',level:1,column:2}}],waves374:[{id:1,clock:0,orders:[1],failed:[]}]});
for(const mutate of [s=>s.running=true,s=>delete s.jobs[0].origin375,s=>s.jobs[0].step=1,s=>s.agents.push({work:3}),s=>s.orders[0].worldDestination=2,s=>s.boxes[0].qty=3,s=>s.orders[0].pickPenaltyCharged=true]){
 const s=fixture();mutate(s);const before=JSON.stringify(s);assert.equal(api.assess(s,1,10).ok,false);assert.equal(JSON.stringify(s),before);
}
const s=fixture();let saves=0;const q={state:()=>s,gameTimeAbsolute:()=>10,persist(){saves++}};
assert.equal(api.assess(s,1,20).ok,false);
assert.equal(api.cancel(q,1).ok,true);assert.equal(s.boxes[0].status,'stored');assert.equal(s.boxes[0].qty,4);assert.equal(s.cash,100);assert.equal(s.jobs.length,0);assert.equal(s.orders.length,0);assert.equal(saves,1);assert.equal(api.cancel(q,1).ok,false);assert.equal(window.DocklineWaves.inspect(s,10)[0].orders[0].stage,'cancelled');
console.log('PASS: untouched cancellation, custody guards, idempotency, stock and cash conservation');
