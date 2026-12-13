#!/usr/bin/env python3
"""Browser validation using the complete offline HTML in an isolated Chromium document.
   The container blocks file and localhost navigation; page.set_content avoids claiming
   that physical file:// persistence has been tested.
"""
import asyncio,json,hashlib,sys
from pathlib import Path
from playwright.async_api import async_playwright
R=Path(__file__).resolve().parent
HTML=(R/'Dockline_v3.5.4_Playable.html').read_text('utf8')
checks=[]
def check(name,ok,data=None):
 checks.append({'name':name,'pass':bool(ok),'data':data})
 if not ok:print('FAIL',name,data)
async def geom(page,selector):
 return await page.locator(selector).first.evaluate('(e)=>{let r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}}')
async def run():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  for W,H,label in {'desktop':[(1440,900,'desktop')],'tablet':[(1024,768,'tablet')],'mobile':[(390,844,'mobile')],'all':[(1440,900,'desktop'),(1024,768,'tablet'),(390,844,'mobile')]}.get(sys.argv[1] if len(sys.argv)>1 else 'all',[]):
   print('START',label,flush=True)
   ctx=await browser.new_context(viewport={'width':W,'height':H},device_scale_factor=1)
   page=await ctx.new_page()
   errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   print('loading',label,flush=True);await page.set_content(HTML,wait_until='domcontentloaded',timeout=16000); print('loaded',label,flush=True)
   await page.wait_for_timeout(550)
   print('intro?',label,flush=True)
   # v3.5.4 dismisses introductory cinematic automatically
   await page.wait_for_timeout(750)
   print('start checks',label,flush=True);check(label+' cinematic auto-dismissed', await page.locator('#docklineIntro').count()==0)
   check(label+' game-first mode', await page.locator('body').evaluate("e=>e.classList.contains('dl348-game-first')"))
   before=await page.evaluate('''() => ({v:window.DocklineQA?.state?.()?.v, cash:window.DocklineQA?.state?.()?.money, site:window.DocklineQA?.currentSiteId?.(),boxes:window.DocklineQA?.state?.()?.boxes?.length})''')
   scene=await geom(page,'.scene');check(label+' map starts on screen',scene['y']<H*.4,scene)
   check(label+' map width',scene['width']>=W*.95,scene)
   check(label+' map height',scene['height']>=H*.58,scene)
   check(label+' header compact',(await geom(page,'header'))['height']<=66)
   check(label+' camera controls responsive', await page.locator('#dl348Camera').is_visible() if W>830 else not await page.locator('#dl348Camera').is_visible())
   check(label+' original guidance out of default flow',await page.locator('#dl3Focus').evaluate('e=>e.closest("#dl348InsightsContent")!==null'))
   check(label+' right initially hidden',not await page.locator('.layout>.right').is_visible())
   check(label+' native info collapsed',await page.locator('#dl206Toggle').get_attribute('aria-expanded')=='false')
   print('open ops',label,flush=True);await page.locator('#dl348Ops').click(timeout=6000);await page.wait_for_timeout(100)
   check(label+' operations drawer opens',await page.locator('.layout>.right').is_visible())
   check(label+' operations native tab preserved',await page.locator('.tabs [data-tab="receive"]').is_visible())
   await page.locator('#dl348CloseDrawer').click();check(label+' operations closes',not await page.locator('.layout>.right').is_visible())
   print('open orders',label,flush=True);await page.locator('#dl348Orders').click(timeout=6000);await page.wait_for_timeout(50)
   check(label+' orders opens native dispatch',await page.locator('.tabs [data-tab="dispatch"]').get_attribute('aria-selected')=='true')
   await page.locator('#dl348CloseDrawer').click(timeout=5000)
   print('open insights',label,flush=True);await page.locator('#dl348InsightsButton').click(timeout=6000);check(label+' insights opens',await page.locator('#dl348Insights').is_visible())
   await page.locator('#dl348InsightControls summary').click()
   check(label+' native save controls accessible',await page.locator('#export').is_visible() and await page.locator('#import').is_visible())
   check(label+' informational modules moved intact',await page.locator('#dl348InsightsContent #dl207Wizard').count()==1)
   await page.locator('#dl348CloseInsights').click();check(label+' insights closes',not await page.locator('#dl348Insights').is_visible())
   print('open guide',label,flush=True);await page.locator('#dl348Guide').click(timeout=6000);check(label+' guide disclosure opens',await page.locator('#dl348InsightMode').evaluate('e=>e.open'))
   check(label+' original gameplay explanation accessible',await page.locator('#dl348InsightsContent #dl3Action').count()==1)
   await page.keyboard.press('Escape');check(label+' Escape closes guide',not await page.locator('#dl348Insights').is_visible())
   print('open build',label,flush=True);await page.locator('#dl348Build').click(timeout=6000);await page.wait_for_timeout(200)
   check(label+' native builder opens',await page.locator('.layout>.sidebar').is_visible())
   check(label+' construction tools reachable',await page.locator('#toolSearch').count()==1)
   await page.locator('#dl348CloseDrawer').click();check(label+' builder closes',not await page.locator('.layout>.sidebar').is_visible())
   print('focus',label,flush=True);await page.locator('#dl348Focus').click(timeout=6000);check(label+' focus mode toggles',await page.locator('body').evaluate('e=>e.classList.contains("dl348-focus-only")'))
   print('focus',label,flush=True);await page.locator('#dl348Focus').click(timeout=6000);check(label+' focus reversible',not await page.locator('body').evaluate('e=>e.classList.contains("dl348-focus-only")'))
   # Read-only navigation should not change native simulation data.
   after=await page.evaluate('''() => ({v:window.DocklineQA?.state?.()?.v,cash:window.DocklineQA?.state?.()?.money,site:window.DocklineQA?.currentSiteId?.(),boxes:window.DocklineQA?.state?.()?.boxes?.length})''')
   check(label+' no native cargo/cash mutations from UI navigation',before==after,{'before':before,'after':after})
   check(label+' no browser JS exceptions',len(errors)==0,errors[:3])
   if label=='desktop':await page.screenshot(path=str(R/'screenshot_v350_desktop.png'),full_page=False)
   if label=='mobile':await page.screenshot(path=str(R/'screenshot_v350_mobile.png'),full_page=False)
   print('FINISHED',label,flush=True);await ctx.close()
  await browser.close()
 result={'version':'3.5.3','result':'pass' if all(x['pass'] for x in checks) else 'fail','passed':sum(x['pass'] for x in checks),'total':len(checks),'checks':checks,'environment':'Chromium document injection via page.set_content; no file:// navigation'}
 (R/'GAME_FIRST_RESULTS_v354.json').write_text(json.dumps(result,indent=2))
 print(result['result'].upper(),result['passed'],'/',result['total'])
 if result['result']=='fail':exit(1)
asyncio.run(run())
