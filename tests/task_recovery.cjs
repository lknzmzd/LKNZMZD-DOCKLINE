const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const window={},document={readyState:'loading',addEventListener(){}};
vm.runInNewContext(fs.readFileSync('src/scripts/script_147.js','utf8'),{window,document});
const api=window.DocklineTaskRecovery;
function fixture(){
 const b={id:2,sku:'APP',qty:4,orderId:1,status:'reserved',location:{rack:'A',level:1,column:2}};
 const j={id:3,boxId:2,kind:'retrieve',flow:4,step:0,pickQty:2,agentId:4};
 const a={id:4,kind:'worker',work:3,x:1,y:1,phase:'routeBlocked',blockedPhase:'toStart',carrying:false};
 const s={racks:{A:{levels:4}},boxes:[b],jobs:[j],agents:[a,{id:5,kind:'worker',work:null}],orders:[{id:1,shipped:0}],taskRecovery376:{enabled:true}};
 api.assigned(s,j,b,a,0);return {s,j,b,a};
}
const ops={blocked:()=>false,idle:a=>{a.work=null;a.phase='idle'},leg:()=>({roles:['worker']}),available:()=>true,reachable:()=>true};
let {s,j,b,a}=fixture();assert.equal(api.tick(s,0,ops),false);assert.equal(api.tick(s,59,ops),false);assert.equal(api.tick(s,65,ops),true);assert.equal(j.agentId,null);assert.equal(a.work,null);assert.equal(b.status,'reserved');assert.equal(b.qty,4);assert.equal(j.step,0);assert.equal(api.excluded(j,a,100),true);assert.equal(api.excluded(j,a,185),false);assert.equal(s.taskRecovery376.history.length,1);
for(const mutate of [f=>f.a.carrying=true,f=>f.a.phase='service',f=>f.a.x=1.5,f=>f.j.step=1,f=>f.b.status='lowered',f=>f.s.agents.pop(),f=>f.s.taskRecovery376.enabled=false,f=>f.j.retry376={count:3}]){
 const f=fixture();mutate(f);api.tick(f.s,0,ops);assert.equal(api.tick(f.s,65,ops),false);assert.equal(f.j.agentId,4);
}
console.log('PASS: pre-pick requeue, retry cap, cooldown and custody guards');
