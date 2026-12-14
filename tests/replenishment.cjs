const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const window={},document={readyState:'loading',addEventListener(){}};
for(const n of [141,142,144])vm.runInNewContext(fs.readFileSync('src/scripts/script_'+n+'.js','utf8'),{window,document});
const w=window.DocklineReplenishment,slot=window.DocklineSlotting;
const s={boxes:[{id:1,sku:'APP',qty:4,status:'stored',location:{rack:'1,1',level:3}},{id:2,sku:'APP',qty:4,status:'stored',location:{rack:'1,1',level:4}}],jobs:[],agents:[],racks:{'1,1':{},'2,2':{}},outOffers:[]};
slot.configure(s,'APP',3,10);
let calls=0;const start=()=>{calls++;return true;};
assert.equal(w.tick(s,0,start),false);assert.equal(calls,0);
w.configure(s,'minmax');assert.equal(w.tick(s,0,start),true);assert.equal(w.tick(s,1,start),false);
s.boxes[0].location.level=1;assert.equal(w.tick(s,15,start),true); // armed until max, even after passing min
s.jobs.push({kind:'relocate372',id:10,boxId:2,step:1,lastProgress373:0});assert.equal(w.tick(s,30,start),false);assert.equal(w.inspect(s,90).active.stalled,true);
w.record(s,s.jobs[0],s.boxes[1],'scheduled',0);w.record(s,s.jobs[0],s.boxes[1],'scheduled',1);assert.equal(s.replenishment373.history.length,1);
s.jobs=[];w.configure(s,'demand');s.outOffers=[{id:20,sku:'APP',qty:9},{id:21,sku:'APP',qty:8}];
assert.equal(w.priorities(s,s.replenishment373)[0].gap,5);
w.delay(s,120);assert.equal(w.tick(s,119,start),false);
w.configure(s,'off');assert.equal(w.tick(s,200,start),false);
console.log('PASS: opt-in site policy, min-max hysteresis, offer demand cap, cooldown, concurrency guard, history deduplication and stall detection');
