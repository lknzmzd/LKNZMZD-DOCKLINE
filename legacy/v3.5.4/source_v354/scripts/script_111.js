
/* Dockline 2.7.3: interactive schematics bound to ORIGINAL native carton.
 * Native recovery remains the only actor for repair, reseal and QC handoff.
 */
(()=>{'use strict';
const api=()=>window.DocklineTools273;
const translations={
 en:{title:'Precision recovery tools',mode:'Require tool verification for this site',intro:'These are simulated game instruments tied to the original forklift incident; they do not measure real cartons.',damage:'Damage magnifier',damageNote:'Focus the magnifier (70+), then select the damage category recorded by the forklift incident.',focus:'Magnifier focus',category:'Observed report',impact:'Collision impact',unstable:'Unstable load',verify:'Verify',gauge:'Impact gauge',gaugeNote:'Align the simulated gauge with the index calculated from recorded forklift telemetry (within ±8).',reading:'Gauge reading',target:'Simulated reference',left:'Left restraint tension',right:'Right restraint tension',strapNote:'Adjust each virtual strap to the safe 65–85% training band, then validate before its native securing animation.',tension:'Tension',seal:'Seal coverage tester',sealNote:'After the original native resealing animation, inspect the tape seam (90%+ coverage).',coverage:'Coverage',passed:'Verified',waiting:'Waiting',failed:'Instrument rejected',success:'Instrument verified',off:'Optional verification is OFF. The original recovery flow remains playable.',on:'Optional verification is ON. Verified tools now gate securing, repair and QC handoff.',stage:'Finish the native inspection first.',complete:'Only native QC can approve and release this carton.',telemetry:'Reported forklift telemetry',scene:'Schematic evidence — not a photographed defect',needed:'Calibrate the highlighted instrument before proceeding.',invalid:'Reading or condition did not match. Adjust and retry.',noCase:'No original damaged carton selected.'},
 de:{title:'Präzise Bergungswerkzeuge',mode:'Werkzeugprüfung an diesem Standort verlangen',intro:'Simulierte Spielinstrumente für den Originalvorfall; keine echten Messungen.',damage:'Schadenslupe',damageNote:'Lupe mindestens 70 einstellen und die gespeicherte Schadenskategorie wählen.',focus:'Lupenfokus',category:'Schadensbericht',impact:'Aufprall',unstable:'Instabile Ladung',verify:'Prüfen',gauge:'Aufprallmessgerät',gaugeNote:'Den simulierten Wert an die Staplertelemetrie anpassen (±8).',reading:'Messwert',target:'Simulierter Sollwert',left:'Linke Gurtspannung',right:'Rechte Gurtspannung',strapNote:'Gurte auf 65–85 % stellen und vor der nativen Befestigung prüfen.',tension:'Spannung',seal:'Siegelprüfung',sealNote:'Nach dem nativen Versiegeln die Naht auf mindestens 90 % Abdeckung prüfen.',coverage:'Abdeckung',passed:'Bestätigt',waiting:'Ausstehend',failed:'Prüfung abgelehnt',success:'Werkzeug bestätigt',off:'Zusatzprüfung AUS; normale Bergung bleibt möglich.',on:'Zusatzprüfung EIN; Befestigung, Reparatur und QC benötigen Nachweise.',stage:'Zuerst native Inspektion abschließen.',complete:'Nur QC kann diesen Karton freigeben.',telemetry:'Erfasste Staplerdaten',scene:'Schematischer Befund – kein Foto',needed:'Vor dem Fortfahren das Werkzeug kalibrieren.',invalid:'Messwert oder Bedingung falsch. Erneut prüfen.',noCase:'Kein Originalkarton ausgewählt.'},
 pl:{title:'Precyzyjne narzędzia naprawy',mode:'Wymagaj kontroli narzędzi w tym magazynie',intro:'Symulowane narzędzia gry powiązane z oryginalnym incydentem, nie prawdziwe pomiary.',damage:'Lupa uszkodzeń',damageNote:'Ustaw ostrość co najmniej 70 i wybierz kategorię z oryginalnego zdarzenia.',focus:'Ostrość lupy',category:'Rodzaj uszkodzenia',impact:'Uderzenie',unstable:'Niestabilny ładunek',verify:'Sprawdź',gauge:'Miernik uderzenia',gaugeNote:'Dopasuj symulowany indeks do telemetrii wózka (±8).',reading:'Odczyt',target:'Cel symulacji',left:'Napięcie lewego pasa',right:'Napięcie prawego pasa',strapNote:'Ustaw każdy pas na 65–85% i sprawdź przed natywnym mocowaniem.',tension:'Napięcie',seal:'Kontrola taśmy',sealNote:'Po natywnym zaklejeniu sprawdź pokrycie szwu (min. 90%).',coverage:'Pokrycie',passed:'Potwierdzono',waiting:'Oczekiwanie',failed:'Kontrola odrzucona',success:'Narzędzie sprawdzone',off:'Dodatkowa kontrola WYŁ.; stara naprawa działa.',on:'Dodatkowa kontrola WŁ.; wymagane dowody przed QC.',stage:'Najpierw zakończ natywną inspekcję.',complete:'Tylko QC może zwolnić ten karton.',telemetry:'Dane wózka',scene:'Widok schematyczny, nie zdjęcie',needed:'Skalibruj narzędzie przed kontynuacją.',invalid:'Odczyt nie pasuje. Popraw i spróbuj ponownie.',noCase:'Nie wybrano oryginalnego kartonu.'},
 az:{title:'Dəqiq bərpa alətləri',mode:'Bu anbarda alət yoxlamasını tələb et',intro:'Orijinal hadisəyə bağlı oyun simulyasiyasıdır, real ölçü cihazı deyil.',damage:'Zədə böyüdücüsü',damageNote:'Fokusu ən azı 70 et və qeydə alınmış zədə növünü seç.',focus:'Böyüdücü fokusu',category:'Zədə hesabatı',impact:'Toqquşma zərbəsi',unstable:'Qeyri-sabit yük',verify:'Yoxla',gauge:'Zərbə göstəricisi',gaugeNote:'Simulyasiya göstəricisini forklift telemetriyasına uyğunlaşdır (±8).',reading:'Göstərici',target:'Simulyasiya hədəfi',left:'Sol qayış gərginliyi',right:'Sağ qayış gərginliyi',strapNote:'Qayışları 65–85% aralığına gətir və əsas bərkitmədən əvvəl təsdiqlə.',tension:'Gərginlik',seal:'Möhür yoxlaması',sealNote:'Əsas mühürləmədən sonra lentin örtüyünü yoxla (90%+).',coverage:'Örtük',passed:'Təsdiqlənib',waiting:'Gözləyir',failed:'Alət rədd edildi',success:'Alət təsdiqləndi',off:'Əlavə yoxlama SÖNÜKDÜR; əvvəlki bərpa işləyir.',on:'Əlavə yoxlama AKTİVDİR; bərkitmə və QC üçün təsdiq lazımdır.',stage:'Əvvəl orijinal yoxlamanı bitir.',complete:'Qutunu yalnız QC buraxa bilər.',telemetry:'Forklift telemetriyası',scene:'Sxematik zədə — real foto deyil',needed:'Davam etmək üçün aləti tənzimlə.',invalid:'Göstərici uyğun gəlmir. Yenidən sına.',noCase:'Orijinal zədələnmiş qutu seçilməyib.'},
 ru:{title:'Точные инструменты восстановления',mode:'Требовать проверку инструментов на площадке',intro:'Игровые приборы по исходному событию, не реальные измерения.',damage:'Лупа повреждений',damageNote:'Установите фокус от 70 и выберите категорию записанного происшествия.',focus:'Фокус лупы',category:'Категория повреждения',impact:'Удар',unstable:'Нестабильный груз',verify:'Проверить',gauge:'Индикатор удара',gaugeNote:'Сопоставьте условный индекс с телеметрией погрузчика (±8).',reading:'Показание',target:'Игровой эталон',left:'Натяжение слева',right:'Натяжение справа',strapNote:'Установите каждую стяжку на 65–85 % и проверьте до штатного крепления.',tension:'Натяжение',seal:'Контроль шва',sealNote:'После штатной заклейки проверьте покрытие шва (не менее 90%).',coverage:'Покрытие',passed:'Подтверждено',waiting:'Ожидает',failed:'Проверка не пройдена',success:'Инструмент подтверждён',off:'Дополнительный контроль ВЫКЛ.; обычное восстановление доступно.',on:'Дополнительный контроль ВКЛ.; перед QC нужны проверки.',stage:'Сначала завершите штатный осмотр.',complete:'Только QC может разрешить выпуск.',telemetry:'Данные погрузчика',scene:'Схема, а не фотография дефекта',needed:'Настройте прибор перед продолжением.',invalid:'Значение неверно. Повторите попытку.',noCase:'Исходная коробка не выбрана.'}
};
const esc=v=>String(v??'').replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[a]));
const lang=()=>{let v='en';try{v=window.DocklineI18n?.getLanguage?.()||'en';}catch{}return translations[v]?v:'en';};
const tr=()=>translations[lang()]||translations.en;
let caseId=null,message='',draft={focus:80,category:'impact',gauge:50,left:74,right:74,seal:96};
function field(tool,label,note,value,ready,done,target){
 const t=tr();const disabled=!ready||done;
 const isDamage=tool==='damage';
 return `<section class="dl273-instrument ${done?'dl273-verified':''}" data-instrument="${tool}"><header><strong>${esc(label)}</strong><span>${done?'✓ '+esc(t.passed):esc(t.waiting)}</span></header><p>${esc(note)}</p>
 ${isDamage?`<label>${esc(t.category)} <select data-273-select="category" ${disabled?'disabled':''}><option value="impact" ${draft.category==='impact'?'selected':''}>${esc(t.impact)}</option><option value="unstable-load" ${draft.category==='unstable-load'?'selected':''}>${esc(t.unstable)}</option></select></label>`:''}
 <label class="dl273-range-label"><span>${esc(isDamage?t.focus:tool==='gauge'?t.reading:tool==='seal'?t.coverage:t.tension)}</span><output data-273-output="${tool}">${Number(value)}${['left','right','seal'].includes(tool)?'%':''}</output></label>
 <input aria-label="${esc(label)}" type="range" data-273-slider="${tool}" min="0" max="100" step="1" value="${Number(value)}" ${disabled?'disabled':''}/>
 ${target!=null?`<small>${esc(t.target)}: ${target} ±8</small>`:''}
 <button type="button" data-273-verify="${tool}" ${disabled?'disabled':''}>${done?'✓ ':''}${esc(t.verify)}</button></section>`;
}
function decorate(root,c){
 if(!root||root.hidden)return;const t=tr(),s=api()?.snapshot?.(c?.boxId),intro=root.querySelector('.dl271-intro');if(!intro||!s)return;
 if(c?.caseId!==caseId){caseId=c?.caseId??null;message='';draft={focus:80,category:'impact',gauge:s.inspectionTarget??50,left:74,right:74,seal:96};}
 const need=s.policy.requireVerification,phase=s.phase,active=s.ready;
 const inspected=active&&['inspected','secured','repaired','readyQC'].includes(phase),readySeal=phase==='readyQC';
 const d=s.verified;
 const panel=document.createElement('section');panel.id='dl273Tools';panel.className='dl273-tools';panel.setAttribute('aria-label',t.title);
 panel.innerHTML=`<div class="dl273-top"><div><small>DOCKLINE v2.7.4 · INSTRUMENT BAY</small><h3>🔬 ${esc(t.title)}</h3></div><label class="dl273-policy"><input id="dl273Strict" type="checkbox" ${need?'checked':''}/><span>${esc(t.mode)}</span></label></div>
 <p class="dl273-note">${esc(t.intro)}</p><p class="dl273-condition">${esc(need?t.on:t.off)}</p>
 ${!c?`<p>${esc(t.noCase)}</p>`:`<div class="dl273-evidence">${esc(t.telemetry)}: ${esc(s.category||'—')} · speed ${esc(s.impactSpeed??'—')} · stability ${esc(s.stability??'—')} <small>${esc(t.scene)}</small></div>
 <div class="dl273-grid">${field('damage',t.damage,t.damageNote,draft.focus,inspected,d.damage,null)}${field('gauge',t.gauge,t.gaugeNote,draft.gauge,inspected&&d.damage,d.gauge,s.inspectionTarget)}
 ${field('left',t.left,t.strapNote,draft.left,inspected&&d.gauge&&!c.straps.left,d.left,null)}${field('right',t.right,t.strapNote,draft.right,inspected&&d.gauge&&!c.straps.right,d.right,null)}
 ${field('seal',t.seal,t.sealNote,draft.seal,readySeal,d.seal,null)}</div>`}
 <p class="dl273-response" role="status">${esc(message)}</p><p class="dl273-note">${esc(t.complete)}</p>`;
 (root.querySelector('#dl272Coach')||intro).after(panel);
 // Original scene: only a schematic rendering of the category actually recorded.
 const scene=root.querySelector('.dl271-scene');if(scene){scene.setAttribute('data-impact-type',s.category||'unknown');
  const defect=document.createElement('div');defect.className='dl273-crack';defect.setAttribute('aria-label',t.scene);
  defect.innerHTML=s.category==='impact'?'╱╲<span>╲╱</span>':s.category==='unstable-load'?'≋≋<span>↘</span>':'⚠';
  scene.querySelector('.dl271-crate')?.appendChild(defect);
  const beam=document.createElement('div');beam.className='dl273-inspection-beam';scene.appendChild(beam);
  scene.dataset.toolsVerified=String(d.damage&&d.gauge&&d.left&&d.right&&d.seal);
 }
 // A single v2.7.1 native-action handler remains in charge of every transaction.
 if(need&&c){const checks={left:d.damage&&d.gauge&&d.left,right:d.damage&&d.gauge&&d.right,
   repair:d.left&&d.right,handoff:d.damage&&d.gauge&&d.left&&d.right&&d.seal};
  for(const [op,ok] of Object.entries(checks))if(!ok){root.querySelectorAll(`button[data-271-op="${op}"]`).forEach(btn=>{btn.disabled=true;btn.title=t.needed;});}
 }
}
function attach(){const root=document.getElementById('dl271Overlay');if(!root||root.dataset.tools273Bound)return;
 root.dataset.tools273Bound='true';
 root.addEventListener('input',e=>{const key=e.target.dataset['273Slider'];if(!key)return;
  const value=Number(e.target.value);draft[key]=value;
  const out=root.querySelector(`[data-273-output="${key}"]`);if(out)out.textContent=String(value)+(['left','right','seal'].includes(key)?'%':'');
 });
 root.addEventListener('change',e=>{if(e.target.id==='dl273Strict'){api().policy(!!e.target.checked);message='';window.DocklineRecovery271UI?.render?.();}
  else if(e.target.dataset['273Select']==='category'){draft.category=e.target.value;}
 });
 root.addEventListener('click',e=>{const b=e.target.closest('button[data-273-verify]');if(!b)return;
  const tool=b.dataset['273Verify'];const selectedCase=Number(root.querySelector('#dl271-case')?.value);
  const selected=api()&&window.DocklineRecovery271?.snapshot?.().cases.find(c=>c.caseId===selectedCase)?.boxId;
  const res=api().verify(selected,tool,draft[tool==='damage'?'focus':tool],tool==='damage'?draft.category:undefined);
  message=(res.ok?'✓ '+tr().success:'⚠ '+tr().failed)+(!res.ok?' — '+tr().invalid:'');
  window.DocklineRecovery271UI?.render?.();
 });
 window.DocklineTools273UI={decorate,version:'2.7.3'};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',attach,{once:true});else attach();
})();

