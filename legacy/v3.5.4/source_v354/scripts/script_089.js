
/* Dockline v2.4.7 — simulation-derived pallet load stability.
   Pure geometry / mechanical safety checks. Never moves cargo or money.
   Safety-proof mode is additive: legacy native callers and older saves continue
   to use the same guarded v2.4.6 inventory transaction. */
(()=>{'use strict';
 const BASE=()=>window.DocklineCargoRules246;
 const clean=(n)=>Number.isFinite(Number(n))?Math.max(0,Number(n)):0;
 function inspect(ledger,item,slot,kind){
  const base=BASE()?.validate?.(ledger,item,slot,kind);
  if(!base?.ok)return {ok:false,key:base?.key||'slot',base,requiredSpreader:false};
  const prior=Array.isArray(ledger?.placed)?ledger.placed:[];
  const section=Math.floor(slot/5),cartons=prior.filter(x=>Math.floor(x.slot/5)===section);
  const weight=clean(item?.weight),sectionKg=cartons.reduce((a,x)=>a+clean(x.weight),0)+weight;
  // One pallet section has five floor positions, a 140kg handling limit.
  // If a heavy carton follows light cartons in the same pallet section,
  // a load-spreader board is required before strapping to prevent crush load.
  const requiredSpreader=cartons.some(x=>weight>clean(x.weight)*1.45);
  if(sectionKg>140.000001)return {ok:false,key:'overweight',sectionKg,requiredSpreader};
  const balance=BASE()?.weightBalance?.(prior,item,slot)||{left:0,right:0,total:0,ratio:0};
  const frontKg=prior.concat([{...item,slot}]).reduce((sum,c)=>sum+(Math.floor(c.slot/5)<3?clean(c.weight):0),0);
  const rearKg=Math.max(0,balance.total-frontKg);
  return {ok:true,requiredSpreader,sectionKg,section,cartons:cartons.length,balance,frontKg,rearKg,
   ratio:balance.ratio,stackStatus:requiredSpreader?'spreader':'normal'};
 }
 function validate(ledger,item,slot,kind,proof){
  const x=inspect(ledger,item,slot,kind);if(!x.ok)return x;
  // Proof is scoped to the live native box ID and the current saved ledger
  // generation. A previous carton, pallet page or accepted placement cannot
  // accidentally authorise another native transaction.
  if(!proof||Number(proof.boxId)!==Number(item.boxId)||Number(proof.slot)!==slot||
      Number(proof.page)!==Number(ledger.page||0)||Number(proof.handled)!==Number(ledger.handled||0))return {...x,ok:false,key:'staleProof'};
  if(proof.left!==true||proof.right!==true)return {...x,ok:false,key:'straps'};
  if(x.requiredSpreader&&proof.spreader!==true)return {...x,ok:false,key:'spreader'};
  return {...x,ok:true,proof:true};
 }
 function proof(ledger,item,slot,lock){return {boxId:item.boxId,slot,page:Number(ledger.page||0),handled:Number(ledger.handled||0),
  left:lock?.left===true,right:lock?.right===true,spreader:lock?.spreader===true};}
 window.DocklineCargoStability247={inspect,validate,proof,version:'2.4.7'};
})();

