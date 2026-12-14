const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const window={},document={readyState:'loading',addEventListener(){}};
vm.runInNewContext(fs.readFileSync(process.argv[2],'utf8'),{window,document});
const api=window.DocklineV366;
const s={boxes:[{id:1,sku:'APP',qty:4,status:'stored'},{id:2,sku:'APP',qty:2,status:'upperStored'},{id:3,sku:'APP',qty:4,status:'reserved'},{id:4,sku:'APP',qty:3,status:'upperReserved'},{id:5,sku:'APP',qty:4,status:'toScale'},{id:6,sku:'APP',qty:2,status:'atPack',isPickPackage:true},{id:7,sku:'APP',qty:1,status:'shipped',isPickPackage:true},{id:8,sku:'APP',qty:4,status:'stored',unknown:true},{id:9,sku:'APP',qty:0,status:'depleted'},{id:1,sku:'APP',qty:4,status:'stored'},{id:10,sku:'APP',qty:-1,status:'stored'},{sku:'APP',qty:4,status:'stored'}],outOffers:[{lines:[{sku:'APP',qty:5},{sku:'APP',qty:5}]},{sku:'APP',qty:8},{sku:'ELE',qty:3},{sku:'APP',qty:0}]};
const before=JSON.stringify(s),v=api.snapshotState(s,{total:20,occupied:5,planned:3,returnHeld:2,empty:15,assignable:10});
const r=v.rows.find(r=>r.sku==='APP');assert.equal(JSON.stringify(s),before);
assert.equal(r.available,6);assert.equal(r.availableCartons,2);assert.equal(r.held,7);assert.equal(r.inbound,4);assert.equal(r.packages,2);assert.equal(r.shipped,1);
assert.equal(r.maxOfferShortfall,4);assert.equal(r.offersShort,2);assert.equal(v.rows.find(r=>r.sku==='ELE').maxOfferShortfall,3);
assert.equal(v.shortOffers,3);assert.equal(v.checkedOffers,3);assert.equal(v.invalidOffers,1);
assert.equal(v.issues.unknownCartons,1);assert.equal(v.issues.unknownOnShelf,1);assert.equal(v.issues.duplicateIds,1);assert.equal(v.issues.missingIds,1);assert.equal(v.issues.invalidQty,1);assert.equal(v.slots.assignable,10);
assert.equal(api.snapshotState({boxes:[]}).slots.total,null);
console.log('PASS: SKU availability, upper-floor stock, held cartons, packages, unidentified stock, individual offer gaps, data quality and read-only state');

require('./wms.cjs');

require('./slotting.cjs');

require('./relocation.cjs');

require('./replenishment.cjs');
