#!/usr/bin/env python3
"""Source-grounded v3.3.9 -> v3.4.0 multi-site UI and save audit in Chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import ast,hashlib,json
R=Path(__file__).resolve().parent
OLD=R/'Dockline_v3.4.5_Playable.html';NEW=R/'Dockline_v3.5.4_Playable.html'
assert hashlib.sha256(OLD.read_bytes()).hexdigest()=='e615b9d53a49e64b721a5ba8d41da5f4e5e713dbd8744edc34f956225959adca'
SHIM=next(ast.literal_eval(n.value) for n in ast.parse((R/'test_receiving_legacy_v329.py').read_text()).body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='SHIM' for t in n.targets))
assertions=[];evidence={};errors=[]
def check(cond,msg):
 if not cond:raise AssertionError(msg+' :: '+json.dumps(evidence,default=str)[-1800:])
 assertions.append(msg)
CREATE="""()=>{
 const Q=DocklineQA,S=Q.state(),world=S.world;
 for(const [id,type,x,y] of [[2,'warehouse',19,19],[3,'packing',29,19]]){
  if(world.sites.some(s=>s.id===id))continue;
  const lot={id,name:type==='packing'?'Regional Packing #3':'Regional Warehouse #2',type,constructed:true,x,y,w:3,h:3,area:900,capacity:1000,stock:{},facility:{yard:0,office:0,storage:0,automation:0,floors:1}};
  world.sites.push(lot);Q.registerNewSite(lot);
 }
 const s1=Q.siteState(1),s2=Q.siteState(2),s3=Q.siteState(3),k=s=>s.grid.flatMap((row,y)=>row.map((v,x)=>v==='inbound'?x+','+y:null).filter(Boolean));
 // Distinct incoming truck/rail arrivals; UI never executes their receipt.
 const next=Math.max(900,...world.shipments.map(s=>Number(s.id)||0))+1;
 const ids=[next,next+1,next+2];
 world.shipments.push(
  {id:ids[0],from:1,to:2,method:'truck',status:'waiting_dock',time:10,duration:10,sku:'APP',qty:4,manifest:[{sku:'APP',qty:4}],receivingPriority330:0,waitReason:'Dock blocked'},
  {id:ids[1],from:2,to:3,method:'rail',status:'waiting_dock',time:10,duration:10,sku:'APP',qty:4,manifest:[{sku:'APP',qty:4}],receivingPriority330:2,waitReason:'No receiving capacity'},
  {id:ids[2],from:3,to:1,method:'truck',status:'transit',time:1,duration:10,sku:'APP',qty:4,manifest:[{sku:'APP',qty:4}],receivingPriority330:1});
 const dock2=k(s2)[0],dock3=k(s3)[0],dock1=k(s1)[0];
 if(!dock1||!dock2||!dock3)throw Error('Missing native receiving dock');
 // Physical-capacity fixture uses genuine existing local box records, never new inventory.
 const use = s2.boxes.find(b=>b.inboundDock===dock2);
 if(use){use.status='truck';use.dockBuffered=true;}
 Q.persist();return {ids,site2Dock:dock2,site3Dock:dock3,site1Dock:dock1,boxes:[s1.boxes.length,s2.boxes.length,s3.boxes.length]};
}"""
SUMMARY="""()=>{const Q=DocklineQA,S=Q.state(),w=S.world;return {site:Q.currentSiteId(),day:S.day,time:S.time,v:Q.exportCompany().v,cash:S.cash,earned:S.earned,expenses:S.expenses,boxIDs:[1,2,3].map(id=>(Q.siteState(id)?.boxes||[]).map(b=>b.id).sort()),jobIDs:[1,2,3].map(id=>(Q.siteState(id)?.jobs||[]).map(j=>j.id).sort()),shipments:w.shipments.map(sh=>({id:sh.id,status:sh.status,priority:sh.receivingPriority330,dock:sh.receivingDock330})).filter(s=>s.id>=900),active:Q.currentSiteId()};}"""
with sync_playwright() as pw:
 browser=pw.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 context=browser.new_context(viewport={'width':1400,'height':1000})
 def boot(path,store=None):
  p=context.new_page();p.on('pageerror',lambda e:errors.append(str(e)));p.evaluate(SHIM,store or {});p.set_content(path.read_text(),wait_until='domcontentloaded',timeout=100000);return p
 p=boot(OLD);fixture=p.evaluate(CREATE);before=p.evaluate(SUMMARY);evidence['setup']={'fixture':fixture,'company':{k:v for k,v in before.items() if k not in ('boxIDs','jobIDs')}}
 check(before['v']==5,'baseline v3.3.9 v:5 company save');check(len(before['boxIDs'])==3,'three native independent site states exist')
 parent_store=p.evaluate('({...window.__dockTestStore})');p.close()
 p=boot(NEW,parent_store);initial=p.evaluate(SUMMARY);evidence['upgrade']={'before':{k:v for k,v in before.items() if k not in ('boxIDs','jobIDs')},'after':{k:v for k,v in initial.items() if k not in ('boxIDs','jobIDs')}}
 check(initial==before,'exact v3.3.9 company save restores original site, cargo, jobs, finances and shipment state')
 snap=p.evaluate('DocklineReceiving340.snapshot()');sr={r['id']:r for r in snap['sites']};evidence['sites']=[{k:v for k,v in row.items() if k not in ('site','queue')} for row in snap['sites']]
 check(len(snap['sites'])==3 and len(sr)==3,'exactly three constructed playable receiving sites; no duplicate rows')
 check([len(sr[i]['queue']) for i in (1,2,3)]==[1,1,1],'incoming truck/rail shipments attributed only to correct destination')
 check(sr[2]['queue'][0]['method']=='truck' and sr[3]['queue'][0]['method']=='rail','mixed truck and rail queue attribution')
 check(all(r['available'] and r['docks'] for r in snap['sites']),'all three warehouses report native inbound dock capacity')
 before_snapshot=p.evaluate(SUMMARY)
 for _ in range(3):
  p.evaluate('DocklineReceiving340.snapshot()')
 p.evaluate("()=>{document.querySelector('#worldOpen').click();document.querySelector('#worldTabReceiving340').click();document.querySelector('[data-dl340-refresh]').click();}")
 check(p.evaluate("document.querySelector('#worldTabContent').textContent.includes('Company Receiving Coordination')"),'company receiving dashboard opens in the existing regional UI')
 check(before_snapshot==p.evaluate(SUMMARY),'opening, refreshing, rendering and snapshotting cause no cargo/worker/finance mutations')
 check(p.evaluate("document.querySelectorAll('[data-dl340-select]').length")==3,'all three receiving sites rendered as selectable rows')
 # Status and capacity can differ by warehouse without cross-site leakage.
 s2=sr[2];s3=sr[3]
 check(s2['capacity']>=75 and s3['capacity']>=75,'per-site capacity read from native inbound dock tiles')
 invalid=p.evaluate('(m)=>DocklineReceiving340.update(m.ids[0],3,"priority","2")',fixture)
 check(not invalid,'cross-site shipment spoofing rejected by destination validation')
 invalid=p.evaluate('(m)=>DocklineReceiving340.update(m.ids[0],2,"dock","999,999")',fixture)
 check(not invalid,'invalid preferred receiving dock rejected')
 invalid=p.evaluate('(m)=>DocklineReceiving340.update(m.ids[0],2,"priority","urgent")',fixture)
 check(not invalid,'invalid priority value rejected')
 check(before_snapshot==p.evaluate(SUMMARY),'invalid mutations leave original cargo and shipment unchanged')
 changed=p.evaluate('(m)=>DocklineReceiving340.update(m.ids[0],2,"priority","2")',fixture)
 check(changed,'valid remote priority command accepted')
 check(p.evaluate('(m)=>DocklineReceiving340.update(m.ids[1],3,"dock",m.site3Dock)',fixture),'valid local dock preference accepted for remote rail arrival')
 changed_summary=p.evaluate(SUMMARY)
 check(changed_summary['site']==before_snapshot['site'],'remote operator edits do not switch active site')
 check(changed_summary['boxIDs']==before_snapshot['boxIDs'] and changed_summary['jobIDs']==before_snapshot['jobIDs'],'commands do not create, steal or transfer workers/cargo/jobs')
 check([changed_summary[k] for k in ('cash','earned','expenses')]==[before_snapshot[k] for k in ('cash','earned','expenses')],'remote commands do not create payments or expenses')
 relevant={x['id']:x for x in changed_summary['shipments']}
 check(relevant[fixture['ids'][0]]['priority']==2 and relevant[fixture['ids'][1]]['dock']==fixture['site3Dock'],'operator decisions persisted on original shipment records')
 p.evaluate('(id)=>document.querySelector(`[data-dl340-select="${id}"]`).click()',3)
 check(p.evaluate('document.querySelector("#worldTabContent").textContent.includes("Regional Packing #3")'),'remote site navigation shows local capacity and queue')
 check(p.evaluate('DocklineQA.currentSiteId()')==1,'dashboard selection alone never switches the active warehouse')
 # Verify all five language labels via existing game language API.
 langs={}
 for lang in ('en','de','pl','az','ru'):
  langs[lang]=p.evaluate('lang=>{const T=window.DocklineI18n;if(T?.setLanguage)T.setLanguage(lang);document.querySelector("#worldTabReceiving340").click();return {lang:T?.getLanguage?.(),title:document.querySelector("#worldTabContent h3")?.textContent||"",rows:document.querySelectorAll("[data-dl340-select]").length}}',lang)
 evidence['languages']=langs
 check(all(langs[k]['rows']==3 and langs[k]['title'].strip() and langs[k]['lang']==k for k in langs),'five new translations render all three warehouses')
 p.evaluate('()=>DocklineQA.persist()')
 saved=p.evaluate('({...window.__dockTestStore})');post=p.evaluate(SUMMARY);p.close()
 p=boot(NEW,saved);again=p.evaluate(SUMMARY)
 check(post==again,'fresh-page v:5 import preserves company site, cargo, worker jobs, finances and remote edits')
 fresh_snap=p.evaluate('DocklineReceiving340.snapshot()')
 check(len(fresh_snap['sites'])==3 and {r['id']:len(r['queue']) for r in fresh_snap['sites']}=={1:1,2:1,3:1},'fresh-page receiving dashboard preserves every original queue')
 # Freeze shipment ETA before advancing the company clock to avoid artificial deliveries.
 p.evaluate('()=>{const S=DocklineQA.state();S.time=7199.86;for(const sh of S.world.shipments)if(sh.id>=900){sh.time=0;sh.duration=999999;}DocklineQA.advanceCompany(.15);DocklineQA.persist()}')
 midnight=p.evaluate(SUMMARY);evidence['midnight']={k:v for k,v in midnight.items() if k not in ('boxIDs','jobIDs')}
 check(midnight['day']==post['day']+1 and midnight['v']==5,'native midnight rollover advances shared company clock without changing save schema')
 check(midnight['boxIDs']==post['boxIDs'],'midnight preserves original site-specific carton identities')
 saved2=p.evaluate('({...window.__dockTestStore})');p.close()
 p=boot(NEW,saved2);restored=p.evaluate(SUMMARY)
 check(restored==midnight,'repeated midnight import preserves cargo, finances and shipment preferences')
 check(not errors,'no page JavaScript exceptions during overview, mutations, translations and imports')
 p.close();context.close();browser.close()
result={'status':'passed','count':len(assertions),'checks':assertions,'evidence':evidence,'errors':errors,'parent_sha256':hashlib.sha256(OLD.read_bytes()).hexdigest(),'release_sha256':hashlib.sha256(NEW.read_bytes()).hexdigest()}
(R/'UPGRADE_RESULTS_v354.json').write_text(json.dumps(result,indent=2)+'\n')
print('PASS',len(assertions),'company receiving integration checks')
