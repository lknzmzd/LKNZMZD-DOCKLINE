
/* Dockline 2.7.4 — tactile gestures on ORIGINAL recovery case; UI never mutates
   inventory, shipping, cash or QC. Pointer + keyboard/click controls. */
(()=>{'use strict';
const api=()=>window.DocklineTools274,prec=()=>window.DocklineTools273;
const labels={
 en:{title:'Tactile precision workbench',mode:'Require interactive tool gestures',intro:'Move the magnifier over the marked defect, ratchet the actual virtual strap settings, and inspect all five seam sections. Simulated instruments only.',move:'Drag the magnifier over the highlighted mark',found:'Defect located',search:'Move the lens onto the mark',align:'Align lens with marked defect',strap:'Ratchet this tension',loose:'Too loose',tight:'Too tight',safe:'Safe training band',seal:'Touch or swipe across all seam segments',seams:'Seam sections inspected',inspected:'Inspected',pending:'Pending',failed:'Correct the tool position or tension.',success:'Procedure recorded',noCase:'Select a recorded damaged carton to use this workbench.',policy:'Strict gestures apply only to future checks. Existing recovery remains available.',len:'Magnifier',tension:'Strap',sections:'Seal',notReady:'Finish original recovery stage first'},
 de:{title:'Interaktive Präzisionswerkbank',mode:'Interaktive Werkzeugbewegungen verlangen',intro:'Lupe über den Defekt führen, virtuelle Gurte spannen und alle fünf Nahtabschnitte prüfen. Nur Simulation.',move:'Lupe über die markierte Stelle ziehen',found:'Schaden gefunden',search:'Lupe zur Markierung bewegen',align:'Lupe auf Schaden ausrichten',strap:'Spannung mit Ratsche sichern',loose:'Zu locker',tight:'Zu fest',safe:'Sicherer Übungsbereich',seal:'Alle Nahtabschnitte antippen oder streichen',seams:'Geprüfte Nahtabschnitte',inspected:'Geprüft',pending:'Offen',failed:'Position oder Spannung korrigieren.',success:'Schritt gespeichert',noCase:'Beschädigten Originalkarton auswählen.',policy:'Bewegungspflicht betrifft nur künftige Prüfungen.',len:'Lupe',tension:'Gurt',sections:'Naht',notReady:'Erst den Originalschritt abschließen'},
 pl:{title:'Interaktywny warsztat precyzyjny',mode:'Wymagaj gestów narzędzi',intro:'Przesuń lupę nad uszkodzenie, napnij pasy i sprawdź pięć segmentów taśmy. Tylko symulacja.',move:'Przeciągnij lupę nad oznaczone uszkodzenie',found:'Uszkodzenie znalezione',search:'Przesuń lupę na znak',align:'Ustaw lupę na oznaczeniu',strap:'Zablokuj napięcie grzechotką',loose:'Za luźno',tight:'Za mocno',safe:'Bezpieczny zakres treningowy',seal:'Dotknij lub przesuń palcem po pięciu segmentach',seams:'Sprawdzone segmenty',inspected:'Sprawdzono',pending:'Oczekuje',failed:'Popraw pozycję lub napięcie.',success:'Zapisano działanie',noCase:'Wybierz oryginalny uszkodzony karton.',policy:'Obowiązek gestów dotyczy tylko przyszłych kontroli.',len:'Lupa',tension:'Pas',sections:'Taśma',notReady:'Najpierw zakończ wcześniejszy etap'},
 az:{title:'İnteraktiv dəqiq təmir masası',mode:'Alət hərəkətlərini məcburi et',intro:'Böyüdücünü işarələnmiş zədəyə apar, qayışları sıx və beş lent hissəsini yoxla. Yalnız oyun simulyasiyasıdır.',move:'Böyüdücünü zədə işarəsinə sürüşdür',found:'Zədə tapıldı',search:'Linzəni işarəyə apar',align:'Linzəni zədə üzərinə gətir',strap:'Bu gərginliyi təsdiqlə',loose:'Çox boş',tight:'Çox sıx',safe:'Təhlükəsiz təlim aralığı',seal:'Beş lent hissəsinə toxun və ya üzərindən keç',seams:'Yoxlanan hissələr',inspected:'Yoxlanıb',pending:'Gözləyir',failed:'Mövqeyi və ya gərginliyi düzəlt.',success:'Addım yadda saxlandı',noCase:'Orijinal zədələnmiş qutunu seç.',policy:'Məcburi hərəkətlər gələcək yoxlamalara aiddir.',len:'Böyüdücü',tension:'Qayış',sections:'Lent',notReady:'Əvvəlki əməliyyatı tamamla'},
 ru:{title:'Интерактивный стенд точности',mode:'Требовать действия с инструментами',intro:'Наведите лупу на дефект, натяните ремни и проверьте пять участков шва. Только игровая симуляция.',move:'Переместите лупу на отмеченный дефект',found:'Дефект найден',search:'Наведите линзу на метку',align:'Навести лупу на отметку',strap:'Зафиксировать натяжение',loose:'Слабо',tight:'Слишком сильно',safe:'Безопасный диапазон',seal:'Коснитесь или проведите по пяти участкам шва',seams:'Проверено участков',inspected:'Проверено',pending:'Ожидание',failed:'Исправьте позицию или натяжение.',success:'Действие сохранено',noCase:'Выберите исходный поврежденный картон.',policy:'Обязательные жесты только для будущих проверок.',len:'Лупа',tension:'Ремень',sections:'Шов',notReady:'Сначала закончите исходный этап'}
};
const language=()=>{let l='en';try{l=window.DocklineI18n?.getLanguage?.()||'en'}catch{}return labels[l]?l:'en'};
const tr=()=>labels[language()];const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let message='',selectedCase=null,dragLens=false,dragSide=null,dragSeam=false;
function selectedBox(root){const id=Number(root.querySelector('#dl271-case')?.value);
 return window.DocklineRecovery271?.snapshot?.().cases.find(c=>Number(c.caseId)===id)?.boxId??null;}
function status(tension){return tension<65?tr().loose:tension>85?tr().tight:tr().safe;}
function syncBand(root,side,value){const box=root.querySelector(`[data-274-strap="${side}"]`);if(!box)return;
 const safe=value>=65&&value<=85;
 box.classList.toggle('is-danger',!safe);
 const needle=box.querySelector('.dl274-needle');if(needle)needle.style.left=value+'%';
 const info=box.querySelector('.dl274-strap-status strong');if(info)info.textContent=status(value)+' · '+value+'%';}
function syncOriginal(root,side,n){const slider=root.querySelector(`input[data-273-slider="${side}"]`);
 if(!slider||slider.disabled)return false;slider.value=String(Math.max(0,Math.min(100,Math.round(n))));
 slider.dispatchEvent(new Event('input',{bubbles:true}));syncBand(root,side,Number(slider.value));return true;}
function toolBand(side,snap){const t=tr();const v=Number(document.getElementById('dl271Overlay')?.querySelector(`input[data-273-slider="${side}"]`)?.value??74);
 const done=snap.record?.ratchets?.[side]!=null;
 return `<div class="dl274-strap-visual ${v<65||v>85?'is-danger':''}" data-274-strap="${side}"><div class="dl274-band" data-274-band="${side}" aria-label="${escape(t.tension)} ${side}" role="presentation"><div class="dl274-needle" style="left:${v}%"></div></div><div class="dl274-strap-status"><span>0% · 65–85% · 100%</span><strong>${escape(status(v))} · ${v}%</strong></div><button type="button" class="dl274-ratchet" data-274-ratchet="${side}" ${done?'disabled':''}>${done?'✓ ':''}${escape(t.strap)} · ${side}</button></div>`;
}
function decorate(root,c){if(!root||root.hidden)return;const t=tr(),s=api()?.snapshot(c?.boxId),intro=root.querySelector('#dl273Tools');if(!intro||!s)return;
 if(selectedCase!==c?.caseId){selectedCase=c?.caseId??null;message='';}
 const hasCase=!!c&&!!s.target;
 const lens=s.record?.lens||{x:20,y:22,located:false};
 const all=(s.record?.seam||[]),readySeal=s.phase==='readyQC';
 const section=document.createElement('section');section.id='dl274Workbench';section.className='dl274-workbench';section.setAttribute('aria-label',t.title);
 section.innerHTML=`<div class="dl274-header"><div><small>DOCKLINE · v2.7.5 · TOUCH WORKBENCH</small><h3>🛠️ ${escape(t.title)}</h3></div><label class="dl274-toggle"><input id="dl274Strict" type="checkbox" ${s.policy.gestureProofs?'checked':''}/><span>${escape(t.mode)}</span></label></div><p class="dl274-description">${escape(t.intro)}</p>
 ${!hasCase?`<p class="dl274-description">${escape(t.noCase)}</p>`:`<div class="dl274-row"><div class="dl274-lens-block"><h4>🔎 ${escape(t.len)} · ${lens.located?'✓ '+escape(t.found):escape(t.search)}</h4><div class="dl274-stage" data-274-lens-stage role="img" aria-label="${escape(t.move)}"><div class="dl274-box-face"></div><div class="dl274-mark" style="left:${s.target.x}%;top:${s.target.y}%"></div><div class="dl274-lens ${lens.located?'is-located':''}" style="left:${lens.x}%;top:${lens.y}%"></div></div><p class="dl274-hintline">${escape(t.move)}</p><button class="dl274-focus-button" type="button" data-274-focus ${lens.located?'disabled':''}>${lens.located?'✓ ':''}${escape(t.align)}</button></div><div class="dl274-progress-block"><h4>${escape(t.inspected)} / ${escape(t.pending)}</h4><div class="dl274-proofs"><span class="dl274-proof ${lens.located?'is-done':''}">${escape(t.len)} ${lens.located?'✓':'…'}</span><span class="dl274-proof ${s.record?.ratchets?.left!=null?'is-done':''}">${escape(t.tension)} L ${s.record?.ratchets?.left!=null?'✓':'…'}</span><span class="dl274-proof ${s.record?.ratchets?.right!=null?'is-done':''}">${escape(t.tension)} R ${s.record?.ratchets?.right!=null?'✓':'…'}</span><span class="dl274-proof ${all.length===5?'is-done':''}">${escape(t.sections)} ${all.length}/5</span></div><p class="dl274-description">${escape(t.policy)}</p></div></div>`}
 <p class="dl274-response" role="status">${escape(message)}</p>`;
 intro.after(section);
 if(!hasCase)return;
 for(const side of ['left','right']){const node=root.querySelector(`.dl273-instrument[data-instrument="${side}"]`);
  if(node){const wrap=document.createElement('div');wrap.innerHTML=toolBand(side,s);node.querySelector('button[data-273-verify]')?.before(wrap.firstElementChild);}}
 const seal=root.querySelector('.dl273-instrument[data-instrument="seal"]');if(seal){const wrapper=document.createElement('div');
  wrapper.innerHTML=`<div class="dl274-seam" aria-label="${escape(t.seal)}">${[0,1,2,3,4].map(n=>`<button type="button" data-274-seam="${n}" class="dl274-seam-segment ${all.includes(n)?'is-scanned':''}" ${!readySeal||all.includes(n)?'disabled':''} aria-label="${escape(t.sections)} ${n+1}">${all.includes(n)?'✓':n+1}</button>`).join('')}</div><p class="dl274-seam-status">${escape(t.seal)} · ${all.length}/5</p>`;
  seal.querySelector('button[data-273-verify]')?.before(...Array.from(wrapper.children));}
 const scene=root.querySelector('.dl271-scene');if(scene)scene.classList.add('dl274-live-recovery');
}
function notice(root,res){message=res?.ok?'✓ '+tr().success:'⚠ '+tr().failed+' '+(res?.reason||'');
 window.DocklineRecovery271UI?.render?.();}
function updateLensUI(root,x,y){const lens=root.querySelector('#dl274Workbench .dl274-lens');
 if(lens){lens.style.left=Math.round(x)+'%';lens.style.top=Math.round(y)+'%';}}
function coords(el,event){const r=el.getBoundingClientRect();return {x:Math.max(0,Math.min(100,(event.clientX-r.left)/r.width*100)),
 y:Math.max(0,Math.min(100,(event.clientY-r.top)/r.height*100))};}
function applyLens(root,event,commit){const stage=root.querySelector('[data-274-lens-stage]');if(!stage)return;
 const p=coords(stage,event);updateLensUI(root,p.x,p.y);
 if(commit)notice(root,api().lens(selectedBox(root),p.x,p.y));}
function pointerBand(root,event,side){const el=root.querySelector(`[data-274-band="${side}"]`);if(!el)return;
 const n=coords(el,event).x;syncOriginal(root,side,n);}
function applySeam(root,event){const el=document.elementFromPoint(event.clientX,event.clientY)?.closest?.('[data-274-seam]');
 if(el&&root.contains(el)&&!el.disabled){const n=Number(el.dataset['274Seam']);const r=api().seam(selectedBox(root),n);
 if(r.ok){el.classList.add('is-scanned');el.textContent='✓';el.disabled=true;
  const st=root.querySelector('.dl274-seam-status');if(st)st.textContent=tr().seams+' '+r.scanned+'/5';
  message='✓ '+tr().success;
 }else message='⚠ '+r.reason;}
}
function attach(){const root=document.getElementById('dl271Overlay');if(!root||root.dataset.tools274Bound)return;
 root.dataset.tools274Bound='true';
 root.addEventListener('change',e=>{if(e.target.id==='dl274Strict'){api()?.policy(!!e.target.checked);message='';window.DocklineRecovery271UI?.render?.();}});
 root.addEventListener('click',e=>{const f=e.target.closest('[data-274-focus]');if(f){const s=api().snapshot(selectedBox(root));
  if(s.target)notice(root,api().lens(selectedBox(root),s.target.x,s.target.y));return;}
  const r=e.target.closest('[data-274-ratchet]');if(r){const side=r.dataset['274Ratchet'];const n=Number(root.querySelector(`input[data-273-slider="${side}"]`)?.value);
   notice(root,api().ratchet(selectedBox(root),side,n));return;}
  const seg=e.target.closest('[data-274-seam]');if(seg){const out=api().seam(selectedBox(root),Number(seg.dataset['274Seam']));notice(root,out);return;}
 });
 root.addEventListener('pointerdown',e=>{const lens=e.target.closest('[data-274-lens-stage]');if(lens){dragLens=true;lens.setPointerCapture(e.pointerId);updateLensUI(root,coords(lens,e).x,coords(lens,e).y);return;}
  const band=e.target.closest('[data-274-band]');if(band){dragSide=band.dataset['274Band'];band.setPointerCapture(e.pointerId);pointerBand(root,e,dragSide);return;}
  const seam=e.target.closest('[data-274-seam]');if(seam&&!seam.disabled){dragSeam=true;applySeam(root,e);}
 });
 root.addEventListener('pointermove',e=>{if(dragLens){const stage=root.querySelector('[data-274-lens-stage]');if(stage){const p=coords(stage,e);updateLensUI(root,p.x,p.y);}return;}
  if(dragSide)pointerBand(root,e,dragSide);
  if(dragSeam)applySeam(root,e);
 });
 root.addEventListener('pointerup',e=>{if(dragLens){dragLens=false;applyLens(root,e,true);}dragSide=null;
  if(dragSeam){dragSeam=false;window.DocklineRecovery271UI?.render?.();}
 });
 root.addEventListener('pointercancel',()=>{dragLens=false;dragSide=null;dragSeam=false;});
 window.DocklineTools274UI={decorate,version:'2.7.4'};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',attach,{once:true});else attach();
})();

