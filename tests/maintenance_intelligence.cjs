const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const window={},document={readyState:'loading',addEventListener(){}};
vm.runInNewContext(fs.readFileSync(process.argv[2],'utf8'),{window,document});
const api=window.DocklineV363;
const s={grid:[['sort','conveyor','pack','charge']],agents:[{id:1,kind:'agv',x:0,y:0},{id:2,kind:'lift',x:1,y:0},{id:3,kind:'worker'}],
 equipment229:{units:{'sort:0,0':{wear:60,serial:2,downSeconds:12},'conveyor:1,0':{wear:80,fault:'failure',serial:1},'pack:2,0':{wear:40,serial:1},'sort:8,8':{wear:99,fault:'failure'}}},
 warehouseTechnicians230:{jobs:[{key:'sort:0,0',serial:1,stage:'queued'},{id:4,key:'conveyor:1,0',serial:1,stage:'queued',blocked:'stock'}]},
 maintenancePlan238:{plans:{'sort:0,0':{serial:2,status:'planned'},'pack:2,0':{serial:1,status:'done'}}},
 maintenance:{version:1,assets:{'robot:1':{condition:60},'robot:2':{condition:90}},incidents:[{id:6,kind:'conveyor',key:'conveyor:1,0',status:'open',downtime:3},{id:7,kind:'robot',key:'robot:2',status:'repairing',downtime:8}]}};
const before=JSON.stringify(s),v=api.snapshotState(s);
assert.equal(JSON.stringify(s),before);assert.equal(v.total,6);assert.equal(v.counts.failed,1);assert.equal(v.counts.repairing,1);assert.equal(v.counts.due,2);assert.equal(v.counts.watch,1);assert.equal(v.counts.unknown,1);
assert.equal(v.planned,1);assert.equal(v.queued,1);assert.equal(v.assets[0].key,'conveyor:1,0');assert.equal(v.assets[0].incidentDowntime,3);assert.equal(v.assets[0].downtime,null);
assert.equal(v.assets.find(a=>a.key==='sort:0,0').job,null);assert.equal(v.assets.find(a=>a.key==='pack:2,0').plan,null);
assert.equal(api.snapshotState({grid:[['charge']],agents:[]}).counts.unknown,1);
console.log('PASS: installed asset filtering, dual-model fault deduplication, serial checks, priorities, unknown data and read-only state');
