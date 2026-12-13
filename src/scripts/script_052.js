
/* Dockline v2.0.8. Atomic, player-approved multi-floor construction.
   The wizard only changes company state after full prospective route validation. */
(()=>{'use strict';
const $=id=>document.getElementById(id),Q=()=>window.DocklineQA,A=()=>window.DocklineArchitecture,V=()=>window.DocklineVertical;
const TYPES={stairs:8200,freightLift:38000,cargoRack:6200,cargoCharge:4200};
const CARRIER_COST=24800,FLOOR_COST=24000;
const L={
 en:{title:'🏗 ONE-CLICK UPPER FLOOR',intro:'Preview stairs, storage, and freight routes together before approving any cost.',show:'Set up upper floor',hide:'Hide wizard',level:'Target level',next:'Next available',basic:'Starter access',freight:'Freight-ready storage',basicInfo:'Stairs + upper racks. People can reach the level, but cartons cannot move upstairs without a freight lift and cargo AGV.',freightInfo:'Stairs + freight lift + storage rack + charging point + freight AGV, with actual routes verified.',plan:'Find connected layout',preview:'Preview on map',buy:'Approve construction',cost:'Total price',floorCost:'New floor',equipment:'Equipment',carrier:'Freight AGV',cash:'Cash after',needs:'Missing requirements',none:'No buildable plan found',floorLocked:'Higher floors require larger purchased land. Floor 2: 2×2; floor 3: 3×3.',noFunds:'Insufficient cash. Earn more before purchasing.',noReserve:'This purchase would use your operating reserve. Lower the reserve in the budget planner or earn more first.',invalid:'No safe connected position: check ground access, existing elevators, floor layout and blocked routes.',validate:'Routes verified',saved:'Preview only — no purchase',confirm:'Build this complete level for {price}? Company cash will be charged once.',cancel:'Construction cancelled. No money spent.',done:'Level built and connected. View it using the floor selector.',stale:'The layout changed. Recalculate the plan before buying.',error:'Could not complete construction. No partial charge was made.',existing:'Already constructed',stairs:'Stairs',lift:'Freight lift',rack:'Upper rack',charge:'Charging point',routes:'Access & freight route',warning:'Carton movement needs a freight connector and cargo AGV.',status:'Ready for preview',noCarrier:'Missing freight AGV',site:'Warehouse site',close:'Close preview',view:'View floor',guide:'Choose a configuration, inspect the map, then approve the total cost.'},
 de:{title:'🏗 OBERGESCHOSS-ASSISTENT',intro:'Treppen, Lager und Frachtwege gemeinsam prüfen – vor jeder Zahlung.',show:'Obergeschoss einrichten',hide:'Assistent ausblenden',level:'Zielgeschoss',next:'Nächstes Geschoss',basic:'Basiszugang',freight:'Frachtbereites Lager',basicInfo:'Treppe + Regale. Personal erreicht die Etage, Kartons benötigen zusätzlich Frachtaufzug und AGV.',freightInfo:'Treppe + Frachtaufzug + Regal + Ladestation + AGV mit überprüften Wegen.',plan:'Plan prüfen',preview:'Auf Karte ansehen',buy:'Bau bestätigen',cost:'Gesamtpreis',floorCost:'Neues Geschoss',equipment:'Ausstattung',carrier:'Fracht-AGV',cash:'Restguthaben',needs:'Fehlende Voraussetzungen',none:'Kein gültiger Plan',floorLocked:'Für höhere Etagen muss Land erworben werden: 2×2 bzw. 3×3.',noFunds:'Nicht genug Geld. Erst Einnahmen erzielen.',noReserve:'Dieser Kauf würde Ihre Betriebsreserve aufbrauchen. Reserve im Budgetplan senken oder Geld verdienen.',invalid:'Kein sicherer Weg. Zugang, Aufzüge, Flächen und Routen prüfen.',validate:'Wege geprüft',saved:'Nur Vorschau – kein Kauf',confirm:'Komplettes Geschoss für {price} bauen?',cancel:'Abgebrochen. Kein Geld ausgegeben.',done:'Geschoss gebaut. Etagenwahl verwenden.',stale:'Layout geändert. Bitte neu prüfen.',error:'Bau nicht abgeschlossen. Keine Teilzahlung.',existing:'Schon gebaut',stairs:'Treppe',lift:'Frachtaufzug',rack:'Lagerregal',charge:'Ladepunkt',routes:'Zugang & Frachtweg',warning:'Für Kartons sind Frachtaufzug und AGV nötig.',status:'Vorschau bereit',noCarrier:'Fracht-AGV fehlt',site:'Lagerstandort',close:'Vorschau schließen',view:'Geschoss ansehen',guide:'Konfiguration auswählen, Karte prüfen und Gesamtpreis bestätigen.'},
 pl:{title:'🏗 KREATOR PIĘTRA',intro:'Sprawdź schody, regały i trasy transportowe przed zakupem.',show:'Utwórz piętro',hide:'Ukryj kreator',level:'Piętro',next:'Następne',basic:'Dostęp podstawowy',freight:'Magazyn z transportem',basicInfo:'Schody i regał. Pracownicy mogą wejść, lecz kartony potrzebują windy i AGV.',freightInfo:'Schody, winda towarowa, regał, ładowarka i AGV z weryfikacją tras.',plan:'Sprawdź plan',preview:'Podgląd mapy',buy:'Zatwierdź budowę',cost:'Koszt łączny',floorCost:'Nowe piętro',equipment:'Wyposażenie',carrier:'AGV towarowe',cash:'Pozostałe środki',needs:'Brakujące warunki',none:'Brak poprawnego planu',floorLocked:'Wyższe piętra wymagają działki 2×2 albo 3×3.',noFunds:'Za mało pieniędzy.',noReserve:'Ten zakup naruszyłby rezerwę operacyjną. Zmniejsz rezerwę w planie lub zarób więcej.',invalid:'Brak bezpiecznej trasy; sprawdź dostęp i przeszkody.',validate:'Trasy sprawdzone',saved:'Tylko podgląd — bez opłat',confirm:'Zbudować piętro za {price}?',cancel:'Anulowano bez opłat.',done:'Piętro zbudowane.',stale:'Układ się zmienił. Odśwież plan.',error:'Budowa nieudana. Bez częściowej opłaty.',existing:'Już zbudowano',stairs:'Schody',lift:'Winda towarowa',rack:'Regał',charge:'Ładowarka',routes:'Dostęp i transport',warning:'Kartony potrzebują windy towarowej i AGV.',status:'Podgląd gotowy',noCarrier:'Brak AGV',site:'Magazyn',close:'Zamknij podgląd',view:'Pokaż piętro',guide:'Wybierz plan, sprawdź mapę i zaakceptuj koszt.'},
 az:{title:'🏗 YUXARI MƏRTƏBƏ KÖMƏKÇİSİ',intro:'Ödənişdən əvvəl pilləkən, rəf və yük yolunu birlikdə yoxlayın.',show:'Mərtəbə qur',hide:'Köməkçini gizlət',level:'Hədəf mərtəbə',next:'Növbəti',basic:'Sadə giriş',freight:'Yükə hazır anbar',basicInfo:'Pilləkən və rəf. İşçilər keçə bilər, qutular üçün yük lifti və AGV lazımdır.',freightInfo:'Pilləkən, yük lifti, rəf, şarj və AGV; yollar yoxlanılıb.',plan:'Planı yoxla',preview:'Xəritədə bax',buy:'Tikintini təsdiqlə',cost:'Ümumi qiymət',floorCost:'Yeni mərtəbə',equipment:'Avadanlıq',carrier:'Yük AGV-si',cash:'Qalan balans',needs:'Çatışmayan şərtlər',none:'Uyğun plan yoxdur',floorLocked:'2-ci mərtəbə 2×2, 3-cü mərtəbə 3×3 torpaq tələb edir.',noFunds:'Pul kifayət etmir.',noReserve:'Bu alış əməliyyat ehtiyatını azaldar. Büdcə planında ehtiyatı endirin və ya pul qazanın.',invalid:'Təhlükəsiz marşrut yoxdur; giriş və maneələri yoxlayın.',validate:'Yollar yoxlanılıb',saved:'Yalnız baxış — ödəniş yoxdur',confirm:'Bu mərtəbəni {price} qiymətinə tikək?',cancel:'Ləğv edildi. Pul çıxılmadı.',done:'Mərtəbə tikildi. Seçicidən baxın.',stale:'Plan dəyişdi, yenidən yoxlayın.',error:'Tikinti alınmadı. Qismən ödəniş yoxdur.',existing:'Artıq tikilib',stairs:'Pilləkən',lift:'Yük lifti',rack:'Yuxarı rəf',charge:'Şarj',routes:'Giriş və yük yolu',warning:'Qutular üçün yük lifti və AGV lazımdır.',status:'Plan hazırdır',noCarrier:'AGV yoxdur',site:'Anbar',close:'Baxışı bağla',view:'Mərtəbəyə bax',guide:'Seçin, xəritədə yoxlayın və qiyməti təsdiqləyin.'},
 ru:{title:'🏗 МАСТЕР ВЕРХНЕГО ЭТАЖА',intro:'Проверьте лестницы, стеллажи и грузовые пути перед оплатой.',show:'Обустройство этажа',hide:'Скрыть мастер',level:'Целевой этаж',next:'Следующий',basic:'Базовый доступ',freight:'Грузовой склад',basicInfo:'Лестница и стеллаж. Для перемещения коробок нужен грузовой лифт и AGV.',freightInfo:'Лестница, грузовой лифт, стеллаж, зарядка и AGV с проверкой маршрутов.',plan:'Проверить план',preview:'Показать на карте',buy:'Подтвердить стройку',cost:'Общая стоимость',floorCost:'Новый этаж',equipment:'Оборудование',carrier:'Грузовой AGV',cash:'Остаток',needs:'Недостающие условия',none:'Нет подходящего плана',floorLocked:'Нужен участок 2×2 для 2-го и 3×3 для 3-го этажа.',noFunds:'Недостаточно средств.',noReserve:'Покупка затронет операционный резерв. Уменьшите резерв в плане или заработайте ещё.',invalid:'Нет безопасного пути: проверьте доступ и препятствия.',validate:'Маршруты проверены',saved:'Только просмотр — без оплаты',confirm:'Построить этаж за {price}?',cancel:'Отменено. Деньги не потрачены.',done:'Этаж построен. Выберите его на карте.',stale:'План изменился. Пересчитайте.',error:'Стройка не завершена. Без частичной оплаты.',existing:'Уже построено',stairs:'Лестница',lift:'Грузовой лифт',rack:'Стеллаж',charge:'Зарядка',routes:'Доступ и грузовой путь',warning:'Для коробок нужны грузовой лифт и AGV.',status:'План готов',noCarrier:'Нет AGV',site:'Склад',close:'Закрыть просмотр',view:'Показать этаж',guide:'Выберите набор, проверьте карту, подтвердите стоимость.'}
};
const w=()=>L[window.DocklineI18n?.getLanguage?.()]||L.en;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'€'+Math.round(n).toLocaleString('en-US');
const copy=x=>JSON.parse(JSON.stringify(x));
const coords=o=>`${o.x},${o.y}`;
let expanded=false,profile='starter',target=2,plan=null,feedback='',shown=false,siteId=null;
function lot(){return Q()?.facilityLot?.()||null;}
function floorCount(){return A()?.allowedFloors?.()||1;}
function makeLevel(s){const sx=Math.min(11,s.w-3),sy=Math.min(8,s.h-3),cells=[];for(let y=2;y<2+sy;y++)for(let x=2;x<2+sx;x++)cells.push(`${x},${y}`);return {cells,objects:[],rooms:[],workers:[],builtDay:s.day};}
function siteFingerprint(){const s=Q()?.state?.(),a=A();if(!s||!a)return '';const l=lot();return JSON.stringify([Q().currentSiteId?.(),floorCount(),l?.w,l?.h,a.floor(2)?.objects.map(o=>[o.type,o.x,o.y]),a.floor(3)?.objects.map(o=>[o.type,o.x,o.y]),s.grid?.length,s.architecture?.visits?.length,s.vertical?.carriers?.length]);}
function locations(z){const s=Q().state(),a=A(),level=a.floor(z),set=new Set(level?.cells||makeLevel(s).cells),available=[];
 for(const k of set){const [x,y]=k.split(',').map(Number);if(x<1||y<1||x>=s.w-1||y>=s.h-1||a.roomAt(z,x,y)||a.objectAt(z,x,y))continue;available.push({x,y});}
 return available;
}
function groundReachable(x,y){const a=A(),s=Q().state();if(!a.passable(x,y,1))return false;return s.agents.filter(agent=>['worker','picker','packer'].includes(agent.kind)).some(agent=>a.passable(Math.round(agent.x),Math.round(agent.y),1)&&a.route([Math.round(agent.x),Math.round(agent.y),1],[x,y,1]));}
function cargoGroundReachable(x,y){const a=A(),s=Q().state();if(!a.passable(x,y,1))return false;const source=[];
 for(let yy=0;yy<s.h;yy++)for(let xx=0;xx<s.w;xx++)if(s.grid[yy][xx]==='rack')for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])if(a.passable(xx+dx,yy+dy,1))source.push([xx+dx,yy+dy,1]);
 const cargo=V()?.cargoRoute;return source.some(p=>cargo?.(p,[x,y,1]));
}
function findCandidate(z,kind){const a=A(),s=Q().state(),l=a.floor(z),existing=l?.objects||[],previous=a.floor(z-1),cells=locations(z),occupied=new Set(existing.map(coords));
 const required=kind==='freight'?['stairs','freightLift','cargoRack','cargoCharge']:['stairs','cargoRack'];
 const objs=[],used=new Set(),below=previous?.objects||[];
 for(const type of required){const obj=existing.find(o=>o.type===type);if(obj){objs.push({...obj,existing:true});used.add(coords(obj));continue;}
  const matches=cells.filter(p=>!used.has(coords(p))&&!occupied.has(coords(p))&&(type==='cargoRack'||type==='cargoCharge'||type==='stairs'||type==='freightLift'));
  const filtered=(type==='stairs'||type==='freightLift')?matches.filter(p=>z===2?(type==='stairs'?groundReachable(p.x,p.y):cargoGroundReachable(p.x,p.y)):below.some(o=>o.type===type&&o.x===p.x&&o.y===p.y)) : matches;
  const score=p=>{const previousObj=objs[0]||{x:7,y:6},center=Math.abs(p.x-7)+Math.abs(p.y-6),near=Math.abs(p.x-previousObj.x)+Math.abs(p.y-previousObj.y),edge=Math.min(p.x-2,p.y-2,12-p.x,9-p.y);return near*1.25+center*.2+(edge<1?1.6:0);};
  filtered.sort((p,q)=>score(p)-score(q));
  const pick=filtered[0];if(!pick)return {ok:false,error:'invalid',reason:type};
  const record={type,x:pick.x,y:pick.y,existing:false};objs.push(record);used.add(coords(record));
 }
 // Ensure a rack has a traversable adjacent tile and a clear route to connectors on the proposed floor.
 const r=objs.find(o=>o.type==='cargoRack');if(!r||![[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>{const x=r.x+dx,y=r.y+dy;return cells.some(p=>p.x===x&&p.y===y)&&!objs.some(o=>o.x===x&&o.y===y&&o.type==='cargoRack');}))return {ok:false,error:'invalid'};
 return {ok:true,objects:objs};
}
function simulate(planToCheck,commit=false){const s=Q()?.state?.(),a=A();if(!s||!a)return {ok:false,error:'invalid'};const l=lot(),f=Q().facilityState?.(),current=f?.floors||1;if(!l?.constructed||!f)return {ok:false,error:'floorLocked'};
 const z=planToCheck.z;if(z>current+1||z<2||z>3||z>Q().facilityLimits(l).floors)return {ok:false,error:'floorLocked'};
 const beforeArch=copy(a.architecture()),beforeFloor=f.floors,beforeVertical=JSON.stringify(s.vertical||null),beforeCash=s.cash,beforeExpense=s.expenses;
 let success=false,reason='invalid';
 try{
  if(z>f.floors)f.floors=z;
  const arch=a.architecture();if(!arch.levels[z])arch.levels[z]=makeLevel(s);
  const targetLevel=arch.levels[z];
  for(const o of planToCheck.objects.filter(o=>!o.existing))targetLevel.objects.push({id:arch.nextId++,type:o.type,x:o.x,y:o.y,rotation:0});
  if(!a.verify())throw Error('invalid');
  const rack=planToCheck.objects.find(o=>o.type==='cargoRack');const stairs=planToCheck.objects.find(o=>o.type==='stairs');
  const ring=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[rack.x+dx,rack.y+dy,z]).filter(p=>a.passable(...p));
  if(!ring.length)throw Error('invalid');
  if(!s.agents.some(worker=>['worker','picker','packer'].includes(worker.kind)&&a.passable(Math.round(worker.x),Math.round(worker.y),1)&&ring.some(p=>a.route([Math.round(worker.x),Math.round(worker.y),1],p))))throw Error('invalid');
  if(planToCheck.kind==='freight'){
   const lift=planToCheck.objects.find(o=>o.type==='freightLift');
   if(!V()?.cargoRoute?.([lift.x,lift.y,1],[rack.x+1,rack.y,z])&&!ring.some(p=>V()?.cargoRoute?.([lift.x,lift.y,1],p)))throw Error('invalid');
  }
  if(commit){
   const cost=planToCheck.cost;
   if(s.cash<cost)throw Error('noFunds');
   if(window.DocklineFinance?.canInvest?.()===false)throw Error('invalid');
   if(planToCheck.carrier){const d=V()?.data?.();if(!d||d.carriers.length>=12)throw Error('invalid');const lift=planToCheck.objects.find(o=>o.type==='freightLift');d.carriers.push({id:d.nextId++,pos:[lift.x,lift.y,1],battery:100,jobId:null,route:[],serviceRemaining:0});}
   s.cash-=cost;s.expenses+=cost;
   window.DocklineFinance?.tagCapex?.(cost,Q().currentSiteId?.(),'warehouse.upperFloorWizard',`Upper floor ${z} ${planToCheck.kind} layout`);
   a.architecture().history.unshift({day:s.day,level:z,label:`Upper floor ${z} wizard: ${planToCheck.kind}`,cost});
   a.architecture().history=a.architecture().history.slice(0,30);
   Q()?.persist?.();
  }
  success=true;
 }catch(err){reason=err.message==='noFunds'?'noFunds':'invalid';}
 finally{
  if(!commit||!success){s.architecture=beforeArch;f.floors=beforeFloor;s.vertical=beforeVertical==='null'?undefined:JSON.parse(beforeVertical);s.cash=beforeCash;s.expenses=beforeExpense;}
 }
 return {ok:success,error:success?'':reason};
}
function propose(kind=profile,z=target){const q=Q(),a=A(),s=q?.state?.();if(!s||!a)return {ok:false,error:'invalid'};
 const l=lot();if(!l?.constructed||z>q.facilityLimits(l).floors||z>floorCount()+1)return {ok:false,error:'floorLocked'};
 const hasFloor=z<=floorCount();
 // Preflight can temporarily expose an unbuilt floor for candidate discovery, never touches cash.
 const f=q.facilityState?.(),beforeCount=f.floors,beforeArch=copy(a.architecture());let candidate;
 try{if(!hasFloor)f.floors=z;if(!a.floor(z))a.initializeLevel(z);candidate=findCandidate(z,kind);}finally{s.architecture=beforeArch;f.floors=beforeCount;}
 if(!candidate.ok)return candidate;
 const objects=candidate.objects,carrier=kind==='freight'&&!(s.vertical?.carriers||[]).length;
 const floorCost=hasFloor?0:FLOOR_COST*(z-1),equipmentCost=objects.filter(o=>!o.existing).reduce((n,o)=>n+TYPES[o.type],0),carrierCost=carrier?CARRIER_COST:0,cost=floorCost+equipmentCost+carrierCost;
 const plan={site:q.currentSiteId?.()||1,z,kind,objects,carrier,floorCost,equipmentCost,carrierCost,cost,fingerprint:siteFingerprint()};
 const check=simulate(plan,false);if(!check.ok)return {...check,reason:'no connected upper-floor path'};
 return {ok:true,plan};
}
function recalc(){shown=false;const result=propose();plan=result.ok?result.plan:null;feedback=result.ok?'status':result.error;render();return result;}
function commit(){if(!plan){feedback='none';render();return {ok:false,error:'none'};}
 if(plan.site!==(Q()?.currentSiteId?.()||1)||plan.fingerprint!==siteFingerprint()){feedback='stale';plan=null;render();return {ok:false,error:'stale'};}
 const check=propose(plan.kind,plan.z);if(!check.ok||JSON.stringify(check.plan.objects.map(o=>[o.type,o.x,o.y]))!==JSON.stringify(plan.objects.map(o=>[o.type,o.x,o.y]))){feedback='stale';plan=null;render();return {ok:false,error:'stale'};}
 if(Q().state().cash<plan.cost){feedback='noFunds';render();return {ok:false,error:'noFunds'};}
 if(window.DocklineExpansion208?.getReserve&&Q().state().cash-plan.cost<window.DocklineExpansion208.getReserve()){feedback='noReserve';render();return {ok:false,error:'noReserve'};}
 if(!window.confirm(w().confirm.replace('{price}',money(plan.cost)))){feedback='cancel';render();return {ok:false,error:'cancel'};}
 const result=simulate(plan,true);
 if(result.ok){const level=plan.z;plan=null;shown=false;expanded=false;feedback='done';window.DocklineArchitecture?.selectFloor?.(level);window.DocklineMultiFloor206?.refresh?.();window.DocklineFloors205?.sync?.(true);}
 else feedback=result.error;
 render();return result;
}
function render(){const root=$('dl207Wizard');if(!root)return;const a=A(),q=Q();if(!a||!q?.state?.())return;const t=w();if(siteId!==q.currentSiteId?.()){siteId=q.currentSiteId?.();plan=null;feedback='';}
 $('dl207Title').textContent=t.title;$('dl207Open').textContent=expanded?t.hide:t.show;$('dl207Open').setAttribute('aria-expanded',String(expanded));$('dl207Body').hidden=!expanded;if(!expanded)return;
 $('dl207Intro').textContent=t.intro;$('dl207LevelLabel').textContent=t.level;$('dl207KindLabel').textContent=t.equipment;$('dl207Plan').textContent=t.plan;$('dl207Build').textContent=t.buy;$('dl207Preview').textContent=t.preview;
 $('dl207Level').replaceChildren(...[2,3].map(z=>{const op=new Option(String(z),String(z));op.disabled=z>q.facilityLimits(lot()).floors||z>floorCount()+1;return op;}));if(+target>floorCount()+1)target=Math.min(3,floorCount()+1);$('dl207Level').value=String(target);
 const kinds=$('dl207Kind');[...kinds.options].forEach(op=>{op.textContent=op.value==='freight'?t.freight:t.basic});kinds.value=profile;
 $('dl207Details').textContent=profile==='freight'?t.freightInfo:t.basicInfo;
 const msg=$('dl207Message');msg.textContent=t[feedback]||'';
 $('dl207Build').disabled=!plan||Q().state().cash<plan.cost||(window.DocklineExpansion208?.getReserve&&Q().state().cash-plan.cost<window.DocklineExpansion208.getReserve());
 $('dl207Preview').disabled=!plan;
 const summary=$('dl207Summary');if(!plan){summary.textContent=t[feedback==='floorLocked'?'floorLocked':'none'];return;}
 const icons={stairs:'↟',freightLift:'⬍',cargoRack:'▥',cargoCharge:'ϟ'};
 summary.innerHTML=`<div class="dl207-cost"><strong>${esc(t.cost)}: ${money(plan.cost)}</strong><strong>${esc(t.cash)}: ${money(Q().state().cash-plan.cost)}</strong></div><p>✓ ${esc(t.validate)} · ${plan.z}. ${esc(t.level)}</p><div class="dl207-item">${esc(t.floorCost)}: ${money(plan.floorCost)} ${plan.floorCost===0?'✓ '+esc(t.existing):''}</div>${plan.objects.map(o=>`<div class="dl207-item">${icons[o.type]} ${esc(t[{freightLift:'lift',cargoRack:'rack',cargoCharge:'charge',stairs:'stairs'}[o.type]])}: ${o.existing?esc(t.existing):money(TYPES[o.type])} · (${o.x+1}, ${o.y+1})</div>`).join('')}${profile==='starter'?'':`<div class="dl207-item">🤖 ${esc(t.carrier)}: ${plan.carrier?money(CARRIER_COST):esc(t.existing)}</div>`}${profile==='starter'?`<p class="dl207-warning">⚠ ${esc(t.warning)}</p>`:`<p>✓ ${esc(t.routes)}</p>`}<p class="dl207-quiet">${esc(t.saved)}</p>`;
}
function preview(){if(!plan)return;shown=true;expanded=false;const a=A();if(a.activeFloor()!==1)a.selectFloor(1);window.DocklineGraphics?.manualCamera?.();Q()?.focusAt?.(plan.objects[0].x+.5,plan.objects[0].y+.5,1.3);feedback='saved';render();}
function drawPreview({ctx,camera,proj,siteId:active}){if(!shown||!plan||plan.site!==active)return;if(A()?.activeFloor?.()!==1)return;ctx.save();for(const o of plan.objects){const p=proj(o.x+.5,o.y+.5,36);ctx.fillStyle=o.type==='cargoRack'?'#ffe397bb':o.type==='freightLift'?'#80e8ffbb':'#a9f2b0bb';ctx.strokeStyle='#f5ffff';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p[0],p[1],Math.max(8,12*camera.scale),Math.max(6,7*camera.scale),0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='#11323b';ctx.font=`bold ${Math.max(11,13*camera.scale)}px system-ui`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(({stairs:'↟',freightLift:'⬍',cargoRack:'▥',cargoCharge:'ϟ'})[o.type],p[0],p[1]);}ctx.restore();}
function bind(){if(!$('dl207Wizard'))return;
 $('dl207Open').addEventListener('click',()=>{expanded=!expanded;if(!expanded)shown=false;render();});
 $('dl207Level').addEventListener('change',e=>{target=+e.target.value;plan=null;shown=false;feedback='';recalc();});
 $('dl207Kind').addEventListener('change',e=>{profile=e.target.value;plan=null;shown=false;feedback='';recalc();});
 $('dl207Plan').addEventListener('click',()=>{shown=false;recalc();});$('dl207Preview').addEventListener('click',preview);$('dl207Build').addEventListener('click',commit);
 document.addEventListener('change',e=>{if(e.target.id==='languageSelect'||e.target.id==='siteSelect')setTimeout(()=>{plan=null;render();},120)});
 setInterval(()=>{if(expanded)render();},1500);render();
}
window.DocklineWizard207={propose,assess:simulate,commit,render,drawPreview,state:()=>({expanded,profile,target,plan,shown,feedback}),choose:(type,z)=>{if(!['starter','freight'].includes(type)||![2,3].includes(+z))return {ok:false,error:'invalid'};expanded=true;profile=type;target=+z;shown=false;feedback='';return recalc();},open:()=>{expanded=true;recalc();$('dl207Wizard')?.scrollIntoView?.({behavior:'smooth',block:'center'});}};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
})();

