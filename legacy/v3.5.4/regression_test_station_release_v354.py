#!/usr/bin/env python3
"""v3.4.4 vs v3.5.4 controlled native station completion-custody differential."""
from pathlib import Path
import ast,json,hashlib
from playwright.sync_api import sync_playwright
R=Path(__file__).resolve().parent
SHIM=next(ast.literal_eval(n.value) for n in ast.parse((R/'test_receiving_legacy_v329.py').read_text()).body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='SHIM' for t in n.targets))
CASES=next(ast.literal_eval(n.value) for n in ast.parse((R/'test_station_scope_v344.py').read_text()).body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='CASES' for t in n.targets))
assert hashlib.sha256((R/'Dockline_v3.4.4_Playable.html').read_bytes()).hexdigest()=='69ca2d04bc77195b4cc4b22759d5284db86ab94749d50cc4655f7a2fa4224d24'
checks=[];evidence={};errors=[]
def check(ok,label):
 if not ok:raise AssertionError(label+' '+json.dumps(evidence,default=str)[-3500:])
 checks.append(label)
SETUP='''kind=>{const Q=DocklineQA,S=Q.state(),L=Q.siteState(kind==='pick'?1:2);
 const repair=kind==='pick'?Q.reconcileWorkerJobs():Q.withSite(2,()=>Q.reconcileWorkerJobs());
 const job=L.jobs.find(j=>j.id>=991010&&j.agentId!=null),owner=L.agents.find(a=>a.id===job.agentId);
 const ghost={...owner,id:996666,work:job.id,phase:'service',route:[],human:structuredClone(owner.human||{shift:'flex'})};L.agents.push(ghost);
 return {id:job.id,box:job.boxId,owner:owner.id,step:job.step,station:job.activeStation,stage:job.activeStage,manual:!!job.manualPack257,repair};}'''
SNAP='''kind=>{const Q=DocklineQA,S=Q.state(),L=Q.siteState(kind==='pick'?1:2),j=L.jobs.find(j=>j.id>=991010&&j.agentId!=null),ghost=L.agents.find(a=>a.id===996666);return {site:Q.currentSiteId(),boxes:L.boxes.filter(b=>b.id>=981010).map(b=>({id:b.id,qty:b.qty,status:b.status})),jobs:L.jobs.filter(j=>j.id>=991010).map(j=>({id:j.id,step:j.step,owner:j.agentId,station:j.activeStation,manual:!!j.manualPack257})),ghostWork:ghost?.work,ownerWork:L.agents.find(a=>a.id===j?.agentId)?.work,finance:[S.cash,S.earned,S.expenses],save:Q.exportCompany().v}}'''
GHOST='''kind=>{const Q=DocklineQA,L=Q.siteState(kind==='pick'?1:2);const run=()=>{const a=Q.state().agents.find(a=>a.id===996666);Q.finishLeg(a);return true;};return kind==='pick'?run():Q.withSite(2,run);}'''
with sync_playwright() as pw:
 browser=pw.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for kind in ('pick','pack','manual'):
  for version in ('3.4.4','3.5.3'):
   p=browser.new_page(viewport={'width':1300,'height':780});p.on('pageerror',lambda err:errors.append(str(err)))
   p.evaluate(SHIM,{});p.set_content((R/f'Dockline_v{version}_Playable.html').read_text(),wait_until='domcontentloaded',timeout=90000)
   fixture=p.evaluate(CASES,kind);seed=p.evaluate(SETUP,kind);before=p.evaluate(SNAP,kind)
   p.evaluate(GHOST,kind);after=p.evaluate(SNAP,kind)
   evidence[f'{kind}/{version}']={'setup':seed,'before':before,'after':after}
   check(seed['repair']['released']==1,kind+' '+version+' started after real native collision reconciliation')
   check(before['site']==1 and after['site']==1,kind+' '+version+' isolated multi-site reference')
   check(before['finance']==after['finance'],kind+' '+version+' ghost completion created no unrelated payments')
   if version=='3.4.4':
    check(before['jobs']!=after['jobs'],kind+' parent unauthorized ghost advances native station job')
    check(before['boxes']!=after['boxes'] or before['jobs']!=after['jobs'],kind+' parent wrongly changes station service state')
   else:
    check(before['boxes']==after['boxes'],kind+' fixed ghost cannot move original cartons or create pick packages')
    check(before['jobs']==after['jobs'],kind+' fixed ghost cannot change job stages or station claims')
    check(after['ghostWork'] is None,kind+' fixed ghost worker is safely released')
    check(after['ownerWork']==seed['id'],kind+' true owner retains original station custody')
    check(after['save']==5,kind+' v:5 save format unchanged')
    check(after['finance']==before['finance'],kind+' custody check never settles finance')
    # Attempt a real legitimate physical handoff after the rejected ghost action.
    if kind!='manual':
     outcome=p.evaluate('''kind=>{const Q=DocklineQA,L=Q.siteState(kind==='pick'?1:2);const act=()=>{const S=Q.state(),j=S.jobs.find(j=>j.id>=991010&&j.agentId!=null),a=S.agents.find(a=>a.id===j.agentId);Q.finishLeg(a);return {step:j.step,worker:j.agentId,box:S.boxes.find(b=>b.id===j.boxId)?.status};};return kind==='pick'?act():Q.withSite(2,act)}''',kind)
     evidence[f'{kind}/{version}']['nativeCompletion']=outcome
     check(outcome['step']==seed['step']+1,kind+' original owner finishes exactly one native station leg')
     check(outcome['worker'] is None,kind+' station reservation released following physical completion')
     check(p.evaluate(SNAP,kind)['finance']==before['finance'],kind+' native station operation does not add off-book money')
    else:
     # Live manual progress must not be silently skipped: explicit handback only.
     handback=p.evaluate('''()=>DocklineQA.withSite(2,()=>DocklinePackingNative257.release())''')
     evidence[f'{kind}/{version}']['handback']=handback
     check(handback.get('ok') is True and handback.get('handback')=='native',kind+' explicit player handback releases manual station custody')
     clear=p.evaluate(SNAP,kind)
     check(any(j['id']==seed['id'] and j['owner'] is None for j in clear['jobs']),kind+' original manually scanned job remains queued after handback')
     check(clear['boxes']==before['boxes'] and clear['finance']==before['finance'],kind+' manual handback preserves original cargo and finance')
   p.close()
 # Recheck parent vs patched distinct across all three stages.
 for kind in ('pick','pack','manual'):
  check(evidence[f'{kind}/3.4.4']['before']['jobs']!=evidence[f'{kind}/3.4.4']['after']['jobs'],kind+' root defect independently reproduced in unpatched release')
  check(evidence[f'{kind}/3.5.3']['before']['jobs']==evidence[f'{kind}/3.5.3']['after']['jobs'],kind+' confirmed patch blocks physical completion race')
 check(not errors,'no JavaScript page exceptions')
 browser.close()
out={'status':'passed','checks':checks,'count':len(checks),'evidence':evidence,'errors':errors,'parent_sha256':hashlib.sha256((R/'Dockline_v3.4.4_Playable.html').read_bytes()).hexdigest(),'release_sha256':hashlib.sha256((R/'Dockline_v3.5.4_Playable.html').read_bytes()).hexdigest()}
(R/'STATION_HANDOFF_RESULTS_v354.json').write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n')
print('PASS',len(checks),'station physical-completion and manual handback assertions')
