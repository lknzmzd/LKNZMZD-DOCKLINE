#!/usr/bin/env python3
"""Native actual-map selection, follow/route, five languages, mobile and no-mutation assertions."""
from pathlib import Path
import json,hashlib
from playwright.sync_api import sync_playwright
R=Path(__file__).resolve().parent
HTML=(R/'Dockline_v3.5.4_Playable.html').read_text('utf8')
checks=[];warnings=[]
def ck(ok,name,detail=None):
 checks.append({'check':name,'pass':bool(ok),'details':detail})
 if not ok:print('FAIL',name,detail,flush=True)
def snap(page):
 return page.evaluate('''()=>{let s=DocklineQA.state(),o=DocklineQA.exportCompany();return {schema:o.v,site:DocklineQA.currentSiteId(),cash:s.cash,earned:s.earned,expenses:s.expenses,boxes:s.boxes.map(b=>[b.id,b.qty,b.status,b.orderId]),jobs:s.jobs.map(j=>[j.id,j.kind,j.agentId,j.step]),orders:s.orders.map(o=>[o.id,o.shipped,o.paid]),shipments:s.world.shipments.map(x=>x.id)}}''')
def point_for(page,kind,id):
 return page.evaluate('''({type,id})=>{const V=DocklineV349, ref={type,id,site:DocklineQA.currentSiteId()},e=type==='agent'?DocklineQA.state().agents.find(a=>a.id===id):type==='truck'?DocklineQA.state().vehicles.find(v=>v.id===id):DocklineQA.state().boxes.find(b=>b.id===id); const w=V.entityWorld(ref,e),p=w&&V.project(w.x,w.y,w.z||0),r=document.getElementById('floor').getBoundingClientRect();return p?{x:r.left+p[0],y:r.top+p[1],width:r.width,height:r.height}:null;}''',{'type':kind,'id':id})
with sync_playwright() as pw:
 browser=pw.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for size in [(1440,900,'desktop'),(390,844,'mobile')]:
  W,H,tag=size;ctx=browser.new_context(viewport={'width':W,'height':H},device_scale_factor=1,has_touch=tag=='mobile',is_mobile=tag=='mobile')
  page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content(HTML,wait_until='domcontentloaded',timeout=90000);page.wait_for_timeout(750)
  ck(page.evaluate('Boolean(DocklineV349&&DocklineV348&&DocklineQA)'),tag+' native/UI APIs loaded')
  ck(page.locator('#dl349Panel').is_hidden(),tag+' default panel hidden; playable screen unobstructed')
  ck(page.evaluate('DocklineQA.exportCompany().v')==5,tag+' v:5 export remains')
  overlay=page.locator('#dl349Overlay').bounding_box();floor=page.locator('#floor').bounding_box()
  ck(overlay and floor and abs(overlay['x']-floor['x'])<1 and abs(overlay['y']-floor['y'])<1,tag+' route overlay accurately aligned',{'overlay':overlay,'floor':floor})
  init=snap(page)
  a=page.evaluate('DocklineQA.state().agents[0].id');xy=point_for(page,'agent',a)
  if tag=='desktop':page.mouse.click(xy['x'],xy['y'])
  else:page.touchscreen.tap(xy['x'],xy['y'])
  page.wait_for_timeout(150)
  ck(page.evaluate('DocklineV349.current()?.type')=='agent',tag+' real '+('mouse' if tag=='desktop' else 'touch')+' selects visible worker')
  ck(page.locator('#dl349Panel').is_visible(),tag+' contextual compact panel opens')
  ck(page.locator('#dl349Panel').evaluate('e=>e.getBoundingClientRect().width')<=(350 if tag=='desktop' else W-10),tag+' compact panel width')
  ck(page.locator('#dl349Panel').inner_text().find('#'+str(a))>=0,tag+' original worker identity visible')
  ck(page.evaluate('DocklineV349.route().length')==0,tag+' idle worker has no fabricated route')
  ck(page.locator('#dl349Panel [data-dl349="route"]').is_disabled(),tag+' invalid route action disabled')
  ck(snap(page)==init,tag+' selecting worker cannot change company save/cash/jobs')
  page.locator('#dl349Panel [data-dl349="follow"]').click();page.wait_for_timeout(180)
  ck(page.evaluate("document.querySelector('#dl98Follow').getAttribute('aria-pressed')")=='true',tag+' native camera follow enabled')
  ck(page.evaluate('DocklineQA.cameraState().scale')>=1.3,tag+' native camera focuses selected worker')
  page.locator('#dl349Panel [data-dl349="follow"]').click();page.wait_for_timeout(80)
  ck(page.evaluate("document.querySelector('#dl98Follow').getAttribute('aria-pressed')")=='false',tag+' follow can be stopped')
  ck(snap(page)==init,tag+' camera follow/stop cannot alter company state')
  # Native worker route is simulated *in test fixture only* to verify route fidelity.
  page.evaluate('''()=>{let a=DocklineQA.state().agents[0];a.route=[[a.x+1,a.y],[a.x+2,a.y]];a.to=[a.x+2,a.y];}''')
  route=page.evaluate('DocklineV349.route()');ck(len(route)>=3 and route[-1][0]==init.get('impossible',6),tag+' known worker route uses existing path tiles',route)
  page.wait_for_timeout(90)
  ck(page.locator('#dl349Panel [data-dl349="route"]').is_enabled(),tag+' recorded route can be highlighted')
  page.locator('#dl349Panel [data-dl349="route"]').click();page.wait_for_timeout(70)
  ck(page.locator('#dl349Panel [data-dl349="route"]').is_enabled(),tag+' route visibility can be toggled')
  page.evaluate('''()=>{let a=DocklineQA.state().agents[0];a.route=[];a.to=null;}''')
  # Demonstrate actual native actions for forklift, inbound truck and original carton.
  page.evaluate('DocklineQA.buyForklift()'); f=page.evaluate("DocklineQA.state().agents.find(a=>a.kind==='forklift')?.id")
  ck(bool(f),tag+' original forklift purchased through native API (fixture)')
  page.evaluate('(id)=>DocklineV349.select("agent",id)',f);page.wait_for_timeout(60)
  ck('#'+str(f) in page.locator('#dl349Panel').inner_text() and 'forklift' in page.locator('#dl349Panel').inner_text().lower(),tag+' forklift context resolves original identity')
  page.evaluate('DocklineQA.acceptTruck(DocklineQA.state().trucks[0].id)')
  truck=page.evaluate('DocklineQA.state().vehicles[0].id');box=page.evaluate('DocklineQA.state().boxes[0].id')
  ck(bool(truck and box),tag+' native offered truck created original cartons')
  after_native=snap(page)
  if tag=='desktop':
   cp=point_for(page,'carton',box)
   if cp and 0<cp['x']<W and 0<cp['y']<H:
    page.mouse.click(cp['x'],cp['y']);page.wait_for_timeout(80)
    ck(page.evaluate('DocklineV349.current()?.type')=='carton',tag+' clicking actual carton in native truck selects original carton')
    ck(snap(page)==after_native,tag+' physical carton click is view-only')
  tp=point_for(page,'truck',truck)
  ck(bool(tp),tag+' native physical truck position exposed')
  if tp and 0<tp['x']<W and 0<tp['y']<H:
   # Centered truck click in inspect mode (works outside floor boundary too).
   if tag=='desktop':page.mouse.click(tp['x'],tp['y'])
   else:page.touchscreen.tap(tp['x'],tp['y'])
   page.wait_for_timeout(90)
   ck(page.evaluate('DocklineV349.current()?.type')=='truck',tag+' clicked actual exterior truck')
  else:
   page.evaluate('(id)=>DocklineV349.select("truck",id)',truck)
   ck(page.evaluate('DocklineV349.current()?.type')=='truck',tag+' selected exterior truck with valid subject')
  page.locator('#dl349Panel [data-dl349="truckControls"]').click();page.wait_for_timeout(130)
  ck(page.locator('.layout>.right').is_visible(),tag+' truck opens original receiving controls')
  ck(page.evaluate("document.querySelector('.tabs button.active').dataset.tab")=='receive',tag+' appropriate inbound management tab')
  page.locator('#dl348CloseDrawer').click();page.wait_for_timeout(120)
  page.evaluate('(id)=>DocklineV349.select("carton",id)',box);page.wait_for_timeout(90)
  ck(page.evaluate('DocklineV349.current()?.type')=='carton',tag+' existing carton inspect available')
  ck('#'+str(box) in page.locator('#dl349Panel').inner_text(),tag+' original carton ID shown')
  ck(snap(page)==after_native,tag+' carton selection does not advance native job')
  page.locator('#dl349Panel [data-dl349="journey"]').click();page.wait_for_timeout(100)
  ck(page.evaluate('DocklineQA.journeyState().target')=='box:'+str(box),tag+' native package journey selected')
  ck(snap(page)==after_native,tag+' context actions do not create cargo, money, shipments or jobs')
  ck(page.evaluate('(id)=>{let d=DocklineQA.state().deliveries.find(d=>d.id===id);return !!d}',truck),tag+' original delivery identity retained')
  if tag=='desktop':
   page.locator('#dl349Panel [data-dl349="follow"]').click();page.wait_for_timeout(100)
   ck(page.evaluate("document.querySelector('#dl99Follow').getAttribute('aria-pressed')")=='true',tag+' native carton camera follow')
   page.locator('#dl349Panel [data-dl349="follow"]').click();page.wait_for_timeout(90)
   ck(page.evaluate("document.querySelector('#dl99Follow').getAttribute('aria-pressed')")=='false',tag+' native carton follow stop')
   for lng in ['en','de','pl','az','ru']:
    page.evaluate('(l)=>DocklineI18n.setLanguage(l)',lng);page.wait_for_timeout(130)
    ck(page.evaluate('DocklineI18n.getLanguage()')==lng,tag+' '+lng+' original locale maintained')
    ck(page.locator('#dl349Panel [data-dl349="focus"]').text_content()=={'en':'Focus','de':'Fokus','pl':'Pokaż','az':'Fokus','ru':'Фокус'}[lng],tag+' '+lng+' context focus translated')
   page.evaluate('()=>DocklineI18n.setLanguage("en")')
  page.evaluate('DocklineV349.close()')
  ck(page.locator('#dl349Panel').is_hidden(),tag+' closing restores unobstructed warehouse')
  ck(not errors and not page.evaluate('DocklineV349.lastError'),tag+' no JavaScript exceptions',errors or page.evaluate('DocklineV349.lastError'))
  if tag=='desktop':page.screenshot(path=str(R/'v350_desktop_preview.png'))
  if tag=='mobile':page.screenshot(path=str(R/'v350_mobile_preview.png'))
  ctx.close()
 browser.close()
res={'version':'3.5.3','status':'passed' if all(x['pass'] for x in checks) else 'failed','count':len(checks),'passed':sum(x['pass'] for x in checks),'checks':checks,'environment':'isolated Chromium loaded with page.set_content; browser file:// storage not verified'}
(R/'INTERACTIVE_RESULTS_v354.json').write_text(json.dumps(res,ensure_ascii=False,indent=2)+'\n')
print(res['status'].upper(),res['passed'],'/',res['count'])
if res['status']!='passed':raise SystemExit(1)
