/* node src/test_network.cjs • no DOM or timers required */
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const window={};
for(const name of ['freight','network'])vm.runInNewContext(fs.readFileSync('src/'+name+'.js','utf8'),{window});
const G=window.DocklineExportNetwork,F=window.DocklineFreight;
const fresh=()=>({world:{},cash:68000,earned:0,expenses:0,day:1,time:0,orders:[]});
const copy=x=>JSON.parse(JSON.stringify(x));
function dispatch(s,code,mode,express=false){
  const q=G.quote(s,code,false,{mode,express}),o={id:s.orders.length+1,qty:q.qty,shipped:0,acceptedAt:G.now(s),
    freight400:{route:code,priority:false},line500:q,fee:q.handling,loadedAt400:G.now(s)};
  s.orders.push(o);
  assert(!G.launch(s,o,1));o.shipped=q.qty;
  assert(G.launch(s,o,1));assert(!G.launch(s,o,1));assert(G.valid(s));
  return G.read(s).jobs.at(-1);
}
let n=0;
for(const r of F.routes){
  for(const mode of G.modes(r.code)){
    n++;
    const s=fresh(),j=dispatch(s,r.code,mode),path=G.lane(r.code,mode);
    assert(path.km>0&&path.locate(0).every(Number.isFinite));
    for(let i=0;i<100;i++){
      const [x,y,a]=path.locate(i/99);assert(Math.abs(x)<=180&&Math.abs(y)<=90&&Number.isFinite(a));
    }
    const mid=(j.sail+j.arrive)/2;
    assert(Math.abs(G.ratio(j,mid)-.5)<.0001);
    assert.equal(G.stage(j,mid),'In transit');
    if(mode==='Sea')assert.equal(G.stage(j,j.start),'Port queue');
    if(j.q.inspection)assert.equal(G.stage(j,j.arrive),'Customs');
    s.time=j.clear-.01;G.tick(s);assert.equal(s.earned,0);
    const reloaded=copy(s);assert(G.valid(reloaded));
    reloaded.time=j.clear+.1;G.tick(reloaded);G.tick(reloaded);
    assert.equal(reloaded.cash,68000+j.q.payout+j.q.prize);
    assert.equal(reloaded.earned-reloaded.expenses,j.q.payout+j.q.prize);
    assert.equal(G.read(reloaded).delivered,1);assert(G.valid(reloaded));
    const replay=copy(reloaded);G.read(replay).jobs.push(j);assert(!G.valid(replay));
    const invalid=copy(s);G.read(invalid).jobs[0].q.payout+=10;assert(!G.valid(invalid));
  }
}
const late=fresh(),delivery=dispatch(late,'RTM','Road');
late.time=delivery.deadline+100;G.tick(late);
assert.equal(late.cash,68000+delivery.q.payout);
assert.equal(G.read(late).won,0);
const s=fresh();
assert(!G.build(s,'SYD',7800));assert(!G.build(s,'WAW',2));
assert(G.build(s,'RTM',7800));assert(!G.build(s,'RTM',7800));
assert.equal(s.cash,60200);s.time=90;G.tick(s);
const d=G.read(s).depots.RTM;assert.equal(d.level,1);
const j=dispatch(s,'RTM','Sea');assert.equal(j.q.bonus,92);
s.time=j.clear;G.tick(s);assert.equal(d.units,1);assert(G.valid(s));
const restore=copy(s);restore.time+=31;G.tick(restore);
assert.equal(G.read(restore).depots.RTM.handled,1);
assert.equal(G.read(restore).depots.RTM.units,0);
assert(G.build(restore,'RTM',14000));restore.time+=181;G.tick(restore);
assert.equal(G.capacity(G.read(restore).depots.RTM),100);assert(!G.build(restore,'RTM',7800));
const a=G.quote(s,'GYD',false),b=G.quote(s,'GYD',false,{express:true});
assert(b.inspection<a.inspection&&a.payout>b.payout);
assert.notEqual(G.fuel(s),G.fuel(fresh()));
assert.notDeepEqual(G.rivalPos(G.fleet[0],0),G.rivalPos(G.fleet[0],30));
assert(!G.quote(s,'RTM',false,{mode:'Air'}));
assert(!G.quote(s,'BAD',false));
assert(G.valid(fresh()));
console.log('PASS:',n,'corridors, fuel, border fees, queues, arrivals, rival motion, two construction levels and save integrity');
