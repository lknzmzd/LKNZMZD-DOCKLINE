/* Run node src/test_owner.cjs from the repository root. */
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const window={};
for(const name of ['freight','network','enterprise'])vm.runInNewContext(fs.readFileSync('src/'+name+'.js','utf8'),{window});
const G=window.DocklineExportNetwork,F=window.DocklineFreight,E=window.DocklineOwnership;
const fresh=()=>({world:{},cash:500000,earned:0,expenses:0,day:1,time:0,orders:[]});
const copy=o=>JSON.parse(JSON.stringify(o));
const modes=new Set();
let quotes=0;
for(const m of E.models){
  const s=fresh();
  assert(!E.transact(s,'buy',m.key,0));
  assert(E.transact(s,'buy',m.key,m.price));
  const v=E.byId(s,1);
  assert.equal(s.cash,500000-m.price);
  assert.equal(E.price(s,v,'fuel'),0);
  assert(E.check(s));
  for(const r of F.routes){
    s.time=0;
    const options={mode:m.mode,vehicle:v.id,express:true};
    const q=G.quote(s,r.code,false,options);
    if(!G.modes(r.code).includes(m.mode)||r.qty>m.capacity){
      assert(!q);
      continue;
    }
    modes.add(m.mode);
    for(let i=0;i<24;i++){
      s.time=i*300;
      const deal=G.quote(s,r.code,false,options);
      assert(deal.fuelAfter>=0&&deal.fuelAfter<=100&&deal.model===m.key);
      assert.equal(deal.total,deal.handling+deal.gross+deal.bonus-deal.customs-deal.dock-deal.energy-deal.crew);
      const order={id:1,qty:r.qty,fee:deal.handling,line500:deal,freight400:{route:r.code}};
      assert(G.valid({...s,orders:[order]}));
      quotes++;
    }
    const remote={...s,overseas600:r.code,time:0};
    const inbound=G.quote(remote,r.code,false,options);
    assert(inbound.reverse&&inbound.delay===q.delay+q.duration);
  }
  s.time=0;
  const r=F.routes.find(r=>G.modes(r.code).includes(m.mode));
  const options={mode:m.mode,vehicle:v.id};
  v.condition=25;
  assert(!G.quote(s,r.code,false,options));
  assert(E.transact(s,'repair',v.id,E.price(s,v,'repair')));
  assert.equal(E.stateOf(s,v),'In service');
  s.time=61;
  v.fuel=1;
  assert(!G.quote(s,r.code,false,options));
  assert(E.transact(s,'fuel',v.id,E.price(s,v,'fuel')));
  const q=G.quote(s,r.code,true,options);
  const o={id:9,qty:q.qty,acceptedAt:s.time,loadedAt400:s.time,shipped:q.qty,fee:q.handling,line500:q,freight400:{route:r.code}};
  s.orders.push(o);
  assert(G.launch(s,o,1));
  assert(!G.launch(s,o,1));
  assert(!G.quote(s,r.code,false,options));
  assert.equal(v.km,2*q.km);
  assert.equal(v.trips,1);
  assert(!E.transact(s,'sell',v.id,E.price(s,v,'sell')));
  assert(E.check(s)&&G.valid(s));
  const corrupt=copy(s);
  E.byId(corrupt,1).fuel=101;
  assert(!E.check(corrupt));
  s.time=v.end+200;
  G.tick(s);
  const cash=s.cash;
  G.tick(s);
  assert.equal(cash,s.cash);
  assert.equal(G.read(s).delivered,1);
  assert(v.profit>0);
  assert(E.transact(s,'sell',v.id,E.price(s,v,'sell')));
  assert(!E.byId(s,1));
  assert(E.check(s)&&G.valid(s));
}
assert.equal(modes.size,3);
assert.equal(E.models.length,6);
assert.equal(new Set(F.routes.map(r=>E.codeId(r.code))).size,12);
console.log('PASS:',quotes,'quotes, six vehicle models, all modes, blocked transactions, round trips, upkeep, resale and save validation');
