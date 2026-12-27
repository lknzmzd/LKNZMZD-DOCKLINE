/* Run from repository root with node src/test_freight.cjs. */
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const window={};
vm.runInNewContext(fs.readFileSync('src/freight.js','utf8'),{window});
const f=window.DocklineFreight;
const s={
  orders:[], agents:['worker','picker','packer'].map(kind=>({kind})),
  grid:[['inbound','outbound','sort','pick','pack']],
  boxes:[{sku:'MED',status:'stored',qty:2,location:{rack:'1,2'}},
         {sku:'APP',status:'stored',qty:4,location:{rack:'1,3'}}]
};
for(const status of ['reserved','upperStored','shipped','truck']){
  s.boxes.push({sku:'APP',qty:60,status,location:{rack:'1,2'}});
}
s.boxes.push({...s.boxes[0],unknown:true},{...s.boxes[0],orderId:77});
const snapshot=JSON.stringify(s);
assert.equal(f.progress(s).open.length,2);
assert.equal(f.quote(s,'RTM',false).available,true);
assert.equal(f.quote(s,'SYD',false).available,false);
assert.equal(f.quote(s,'SYD',false).missing,19);
assert.equal(f.quote(s,'BAD',false),null);
assert.equal(f.quote(s,'WAW',true).lines[0].sku,'APP');
assert.equal(f.quote(s,'RTM',false).available,true);
assert(f.quote(s,'RTM',true).fee>f.quote(s,'RTM',false).fee);
assert.equal(JSON.stringify(s),snapshot);
const o={qty:1,shipped:0,freight400:{route:'RTM',priority:true},packDeadlineAt:700};
s.orders.push(o);
assert(!f.quote(s,'WAW',true).available);
o.shipped=1;
assert.equal(f.progress(s).medals,0);
o.loadedAt400=510;
assert.equal(f.progress(s).medals,3);
s.orders.push({...o,loadedAt400:730});
assert.equal(f.progress(s).visited.size,1);
assert.equal(f.progress(s).medals,4);
assert.equal(f.progress(s).open.length,3);
s.boxes[0].qty=50;
for(const r of f.routes.slice(1)){
  const q=f.quote(s,r.code,false);
  assert(q.available&&q.fee>0&&q.packHours>q.pickHours);
  assert.equal(q.lines.reduce((a,b)=>a+b.qty,0),r.qty);
  s.orders.push({...o,freight400:{route:r.code,priority:false}});
}
assert.equal(f.progress(JSON.parse(JSON.stringify(s))).visited.size,12);
s.agents.pop();
assert.equal(f.quote(s,'RTM',false).available,false);
console.log('PASS: cargo eligibility, priority rates, concurrent order guard, replay, medals and 12 routes');
