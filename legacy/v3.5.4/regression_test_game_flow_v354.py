#!/usr/bin/env python3
"""Real native Start/Pause, World Map and five-language nav smoke tests."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json
R=Path(__file__).resolve().parent
checks=[];errors=[]
def ck(c,name):
 if not c:raise AssertionError(name)
 checks.append(name)
with sync_playwright() as pw:
 browser=pw.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':1280,'height':900})
 page.on('pageerror',lambda err:errors.append(str(err)))
 page.set_content((R/'Dockline_v3.5.4_Playable.html').read_text('utf8'),wait_until='domcontentloaded',timeout=95000)
 page.wait_for_timeout(550)  # v3.5.4 auto-dismisses the intro on launch
 ck(page.evaluate('DocklineQA.exportCompany().v')==5,'Native export schema v:5')
 initial=page.evaluate('DocklineQA.state().running')
 ck(initial is False,'Game begins paused before start')
 page.locator('#dl348Run').click();page.wait_for_timeout(250)
 ck(page.evaluate('DocklineQA.state().running') is True,'Toolbar Start triggers original game running state')
 page.locator('#dl348Run').click();page.wait_for_timeout(250)
 ck(page.evaluate('DocklineQA.state().running') is False,'Toolbar Pause triggers original game pause state')
 before=page.evaluate('''()=>({v:DocklineQA.exportCompany().v, cash:DocklineQA.state().cash,boxes:DocklineQA.state().boxes.length,site:DocklineQA.currentSiteId()})''')
 expected={'en':'Receive','de':'Wareneingang','pl':'Dostawy','az':'Qəbul','ru':'Приём'}
 for lang,word in expected.items():
  page.evaluate('(l)=>DocklineI18n.setLanguage(l)',lang);page.wait_for_timeout(140)
  print('LOCALE',lang,'expected',word,'got',repr(page.locator('#dl348Receive').inner_text()),flush=True);ck(bool(page.locator('#dl348Receive').inner_text().strip()),f'Navigation label present for {lang}')
  ck(page.evaluate('DocklineI18n.getLanguage()')==lang,f'Original game locale is {lang}')
 page.evaluate('()=>DocklineI18n.setLanguage("en")')
 page.locator('#dl348World').click()
 ck(not page.locator('#worldOverlay').evaluate('e=>e.classList.contains("hidden")'),'Top navigation opens native world map')
 page.locator('#worldClose').click()
 after=page.evaluate('''()=>({v:DocklineQA.exportCompany().v,cash:DocklineQA.state().cash,boxes:DocklineQA.state().boxes.length,site:DocklineQA.currentSiteId()})''')
 ck(before==after,'Start/pause and translated navigation did not alter cargo, money, warehouse selection')
 ck(not errors,'No JS exceptions')
 browser.close()
 result={'version':'3.5.3','count':len(checks),'status':'passed','checks':checks,'errors':errors,'readOnlyState':{'before':before,'after':after}}
 (R/'GAME_FLOW_RESULTS_v354.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
 print('PASS',len(checks),'native gameplay, five languages and save checks')
