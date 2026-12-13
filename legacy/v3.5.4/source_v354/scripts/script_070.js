
/* Dockline v2.2.8: transactional repair-versus-replace decisions. */
(()=>{'use strict';
const Q=()=>window.DocklineQA,M=()=>window.DocklineMaintenance225,R=()=>window.DocklineReliability227,T=()=>window.DocklineMaintenanceTeams226;
const PRICE=2400,lang=()=>window.DocklineI18n?.getLanguage?.()||'en';
const L={en:['Repair vs Replace','Compare costs, downtime and replacement history.','Replace machine','Replacement costs €2,400. Confirm purchase?','Machine replaced','Replacement blocked: technician already assigned','Insufficient cash','Repair price','New unit','Recorded downtime','Historical faults','Replacement history','Replace only after considering actual faults; future savings are not guaranteed.'],de:['Reparieren oder ersetzen','Kosten, Stillstand und Austauschverlauf vergleichen.','Maschine ersetzen','Austausch kostet €2.400. Kauf bestätigen?','Maschine ersetzt','Techniker bereits zugewiesen','Zu wenig Geld','Reparaturpreis','Neugerät','Stillstand','Historische Ausfälle','Austauschverlauf','Vor dem Austausch tatsächliche Ausfälle prüfen; Ersparnis ist nicht garantiert.'],pl:['Naprawa czy wymiana','Porównaj koszty, przestoje i historię wymian.','Wymień maszynę','Wymiana kosztuje 2 400 €. Potwierdzić?','Maszyna wymieniona','Technik już przypisany','Brak środków','Koszt naprawy','Nowa maszyna','Przestój','Historia awarii','Historia wymian','Przyszłe oszczędności nie są gwarantowane.'],az:['Təmir yoxsa dəyişdirmə','Xərcləri, dayanmanı və dəyişdirmə tarixçəsini müqayisə et.','Avadanlığı dəyiş','Dəyişdirmə €2,400 təşkil edir. Təsdiq edilsin?','Avadanlıq dəyişdirildi','Texnik artıq təyin edilib','Pul kifayət deyil','Təmir qiyməti','Yeni qurğu','Dayanma','Nasazlıq tarixçəsi','Dəyişdirmə tarixçəsi','Gələcək qənaətə zəmanət verilmir.'],ru:['Ремонт или замена','Сравните затраты, простой и историю замены.','Заменить машину','Замена стоит €2 400. Подтвердить?','Машина заменена','Техник уже назначен','Недостаточно денег','Стоимость ремонта','Новый узел','Простой','Отказы','История замен','Будущая экономия не гарантирована.']};
const words=()=>L[lang()]||L.en;
function history(s){if(!s.repairReplace228||typeof s.repairReplace228!=='object')s.repairReplace228={units:{},log:[]};return s.repairReplace228;}
function pending(key){const data= T()?.data?.()||{};const raw=JSON.stringify(data);return raw.includes('"'+key+'"') && /"(travelling|inspecting|repairing|servicing|returning)"/.test(raw);}
function replacement(key,confirm=true){const q=Q(),s=q?.state?.(),unit=M()?.unit?.(key,s);if(!s||!unit)return {ok:false,reason:'missing'};
 if(pending(key))return {ok:false,reason:'busy'};if(!unit.fault&&unit.wear<55&&(unit.repairs||0)<2)return {ok:false,reason:'not-needed'};if(s.cash<PRICE)return {ok:false,reason:'funds'};
 if(confirm&&!window.confirm(words()[3]))return {ok:false,reason:'cancel'};
 const h=history(s),now=q.gameTimeAbsolute?.()||0,r=R()?.observed?.(s,key)||{};
 const record={at:now,day:s.day,key,spent:PRICE,priorWear:unit.wear,priorFault:unit.fault,priorPasses:unit.passes,priorRepairs:unit.repairs||0,priorDowntime:r.down||0,priorFailures:r.faults||0};
 s.cash-=PRICE;s.expenses=(s.expenses||0)+PRICE;window.DocklineFinance?.tagCapex?.(PRICE,q.currentSiteId?.()||1,'warehouse.maintenance.replacement','Existing machine replacement');h.log.push(record);h.log=h.log.slice(-100);
 h.units[key]={installedAt:now,serial:(h.units[key]?.serial||0)+1,prior:record};
 Object.assign(unit,{wear:0,passes:0,fault:null,serviceCount:0,repairs:0,checkpoints:0});
 const reliability=R()?.db?.(s);if(reliability?.units)delete reliability.units[key];
 q.persist?.();M()?.refresh?.();R()?.refresh?.();render();return {ok:true,spent:PRICE};}
function model(){const s=Q()?.state?.();if(!s)return [];const h=history(s);return (M()?.units?.(s)||[]).map(({key,unit})=>({key,unit,repair:M()?.unit?.(key,s)?.fault?{signal:650,gate:900,sensor:350}[unit.fault]||900:180,old:h.units[key],measured:R()?.observed?.(s,key)}));}
let open=false;
function render(){const root=document.getElementById('dl228Replace');if(!root)return;const s=Q()?.state?.();if(!s)return;const w=words(),h=history(s);
 document.getElementById('dl228Title').textContent=w[0];document.getElementById('dl228Sub').textContent=w[1];document.getElementById('dl228Toggle').textContent=open?'−':'+';document.getElementById('dl228Body').hidden=!open;if(!open)return;
 const body=document.getElementById('dl228Rows');body.replaceChildren();for(const item of model()){
 const card=document.createElement('div');card.className='dl228-item';const repair=item.repair;
 const old=h.log.filter(x=>x.key===item.key);const stats=`${w[7]} €${repair} · ${w[8]} €${PRICE} · ${w[9]} ${(item.measured?.down||0).toFixed(1)}s · ${w[10]} ${item.measured?.faults||0} · ${w[11]} ${old.length}`;
 const text=document.createElement('p');text.textContent=`${item.key} · ${stats}`;card.append(text);
 const compare=document.createElement('p');compare.className='dl228-economics';const previous=item.old?.prior||{};const faults=Number(item.measured?.faults||0);const down=Number(item.measured?.down||0);compare.textContent=`Recorded: ${faults} failure(s), ${down.toFixed(1)}s fault downtime. Repair now €${repair} vs replacement €${PRICE}. Replacement would cost €${PRICE-repair} more upfront. Previous machine: ${previous.priorPasses||0} carton passages, ${previous.priorFailures||0} faults. Future savings not established.`;card.append(compare);
 const btn=document.createElement('button');btn.type='button';btn.dataset.replace=item.key;btn.textContent=w[2];btn.disabled=!!pending(item.key)||s.cash<PRICE||(!item.unit.fault&&item.unit.wear<55&&(item.unit.repairs||0)<2);card.append(btn);body.append(card);
 }
 const foot=document.getElementById('dl228Foot');foot.textContent=w[12]+` ${h.log.length} recorded replacement(s).`;
}
function bind(){const root=document.getElementById('dl228Replace');if(!root)return;
 document.getElementById('dl228Toggle').addEventListener('click',()=>{open=!open;render();});
 document.getElementById('dl228Rows').addEventListener('click',e=>{const b=e.target.closest('[data-replace]');if(!b)return;const out=replacement(b.dataset.replace,true);if(!out.ok&&out.reason!=='cancel')alert(words()[out.reason==='busy'?5:6]);render();});
 setInterval(()=>{if(open)render();},1600);render();}
window.DocklineRepairReplace228={replacement,model,history,refresh:render};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
})();

