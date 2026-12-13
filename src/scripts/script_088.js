
/* Dockline v2.4.9 — physical, inventory-backed interactive cargo placement.
   Visual state is NOT cargo state. The only live movement is the guarded
   DocklineTruckNative241.commitChecked() -> dockActionDone() transaction.
   Practice deliberately never reaches a native cargo, cash or XP API. */
(()=>{'use strict';
const SAFETY_STR={
 en:{head:'Cargo stability & pallet restraints',strapLeft:'Left lashing strap',strapRight:'Right lashing strap',spreader:'Add load-spreader board',load:'Pallet load',stack:'Stacking order',balance:'Trailer balance',risk:'Stability warning',weight:'Pallet section exceeds 140 kg. Select another position.',stackRisk:'A heavier carton is above lighter cargo. Add a load-spreader board.',straps:'Secure BOTH straps before handling this carton.',ready:'Both restraints secured. Native cargo transfer is permitted.',need:'Scan, choose a position and fasten both straps.',front:'Forward axle',rear:'Rear axle',secured:'Secured cargo',legacy:'Older placements are preserved; new placements require restraints.',center:'Left / right weight',tip:'One real carton is committed only after scan, safe position and restraint validation.'},
 de:{head:'Ladungssicherung & Palettenstabilität',strapLeft:'Linker Zurrgurt',strapRight:'Rechter Zurrgurt',spreader:'Lastverteilplatte einsetzen',load:'Palettengewicht',stack:'Stapelreihenfolge',balance:'Ladungsbalance',risk:'Stabilitätswarnung',weight:'Palettenabschnitt über 140 kg. Anderen Platz wählen.',stackRisk:'Schwerer Karton über leichter Ladung. Lastverteilplatte nötig.',straps:'Vor dem Bewegen BEIDE Gurte befestigen.',ready:'Beide Gurte befestigt. Umlagerung möglich.',need:'Etikett prüfen, Platz wählen, beide Gurte sichern.',front:'Vorderachse',rear:'Hinterachse',secured:'Gesicherte Ladung',legacy:'Bisherige Plätze bleiben bestehen; neue Ladung braucht Gurte.',center:'Links / rechts',tip:'Ein realer Karton wird erst nach Prüfung, Platzierung und Sicherung bewegt.'},
 pl:{head:'Zabezpieczenie ładunku i palet',strapLeft:'Lewy pas mocujący',strapRight:'Prawy pas mocujący',spreader:'Dodaj płytę rozkładającą nacisk',load:'Masa palety',stack:'Kolejność układania',balance:'Równowaga ładunku',risk:'Ostrzeżenie',weight:'Sekcja palety przekracza 140 kg. Zmień miejsce.',stackRisk:'Ciężki karton nad lekkim. Wymagana płyta rozkładająca nacisk.',straps:'Zapnij OBA pasy przed przeniesieniem.',ready:'Oba pasy zapięte. Można przenieść karton.',need:'Sprawdź kod, wybierz miejsce i zapnij oba pasy.',front:'Oś przednia',rear:'Oś tylna',secured:'Zabezpieczone kartony',legacy:'Stare pozycje zachowane; nowe wymagają pasów.',center:'Lewa / prawa',tip:'Tylko jeden prawdziwy karton po kontroli i zabezpieczeniu.'},
 az:{head:'Yük sabitləmə və palet dayanıqlığı',strapLeft:'Sol bağlama kəməri',strapRight:'Sağ bağlama kəməri',spreader:'Çəki paylayan lövhə əlavə et',load:'Palet çəkisi',stack:'Yığılma ardıcıllığı',balance:'Yük balansı',risk:'Dayanıqlıq xəbərdarlığı',weight:'Palet 140 kq-dan ağırdır. Başqa yer seç.',stackRisk:'Ağır qutu yüngül qutunun üstündədir. Çəki lövhəsi lazımdır.',straps:'Daşımadan əvvəl HƏR İKİ kəməri bağla.',ready:'Hər iki kəmər bağlandı. Daşımaq olar.',need:'Kodu yoxla, yer seç və iki kəməri bağla.',front:'Ön ox',rear:'Arxa ox',secured:'Bağlanmış yük',legacy:'Köhnə yerlər saxlanır; yeni yükə kəmər lazımdır.',center:'Sol / sağ',tip:'Hər real qutu yalnız yoxlama və bağlamadan sonra daşınır.'},
 ru:{head:'Крепление груза и устойчивость палет',strapLeft:'Левый крепёжный ремень',strapRight:'Правый крепёжный ремень',spreader:'Установить распределительную плиту',load:'Масса палеты',stack:'Порядок укладки',balance:'Баланс груза',risk:'Предупреждение',weight:'Секция палеты тяжелее 140 кг. Выберите другое место.',stackRisk:'Тяжёлая коробка поверх лёгкой. Нужна распределительная плита.',straps:'Закрепите ОБА ремня до перемещения.',ready:'Оба ремня затянуты. Перемещение разрешено.',need:'Проверьте код, выберите место, затяните ремни.',front:'Передняя ось',rear:'Задняя ось',secured:'Закреплено коробок',legacy:'Старые места сохранены; новые грузы требуют ремней.',center:'Лево / право',tip:'Реальная коробка перемещается только после проверки и крепления.'}
};
const VISUAL249={
 en:{heading:'Loading helper',assistOn:'Guidance on',assistOff:'Guidance off',inspect:'Step 1 · Match the carton SKU in the manifest, then verify it.',position:'Step 2 · Select an empty green bay. The carton preview does not move inventory.',invalid:'This position is unsafe. Try the recommended green bay.',left:'Step 3 · Fasten the left restraint; the carton has not moved yet.',right:'Step 3 · Fasten the right restraint before handling.',both:'Step 3 · Fasten both lashing straps before the cargo can move.',spreader:'Step 3 · Add a load-spreader board to stabilize the stack.',ready:'Ready · All safety checks passed. Confirm one cargo transfer.',done:'Manifest complete. Only native deliveries change company stock.',expired:'Training ended. Restart the lesson to try again.',chooseSafe:'Use suggested bay',preview:'Position preview · no stock moved',jump:'Show next step',staged:'Carton secured and moved',strapped:'Strap fastened',unstrapped:'Strap released',suggest:'Suggested safe bay'},
 de:{heading:'Ladehilfe',assistOn:'Hilfe an',assistOff:'Hilfe aus',inspect:'Schritt 1 · Artikelnummer im Frachtbrief prüfen.',position:'Schritt 2 · Ein freies grünes Feld wählen. Vorschau bewegt keinen Bestand.',invalid:'Dieser Platz ist unsicher. Grünes Feld wählen.',left:'Schritt 3 · Linken Gurt befestigen; noch kein Karton bewegt.',right:'Schritt 3 · Rechten Gurt befestigen.',both:'Schritt 3 · Beide Zurrgurte befestigen.',spreader:'Schritt 3 · Lastverteilplatte einsetzen.',ready:'Bereit · Sicherheit geprüft. Genau einen Karton bewegen.',done:'Frachtbrief fertig. Nur echte Aufträge ändern den Bestand.',expired:'Training beendet. Lektion neu starten.',chooseSafe:'Empfohlenes Feld',preview:'Platzierungsvorschau · kein Bestand bewegt',jump:'Nächster Schritt',staged:'Karton gesichert und bewegt',strapped:'Gurt befestigt',unstrapped:'Gurt gelöst',suggest:'Sicherer Platz'},
 pl:{heading:'Pomoc w załadunku',assistOn:'Pomoc włączona',assistOff:'Pomoc wyłączona',inspect:'Krok 1 · Wybierz właściwy kod i sprawdź etykietę.',position:'Krok 2 · Wybierz wolne zielone pole. Podgląd nie przenosi towaru.',invalid:'To miejsce jest niebezpieczne. Wybierz zielone pole.',left:'Krok 3 · Zapnij lewy pas.',right:'Krok 3 · Zapnij prawy pas.',both:'Krok 3 · Zapnij oba pasy przed przeniesieniem.',spreader:'Krok 3 · Dodaj płytę rozkładającą nacisk.',ready:'Gotowe · Sprawdzone. Potwierdź przeniesienie jednej paczki.',done:'Zadanie zakończone. Tylko prawdziwe zadania zmieniają stan.',expired:'Trening zakończony. Spróbuj ponownie.',chooseSafe:'Wybierz zalecane pole',preview:'Podgląd miejsca · bez przenoszenia',jump:'Następny krok',staged:'Paczka przeniesiona',strapped:'Pas zapięty',unstrapped:'Pas odpięty',suggest:'Bezpieczne pole'},
 az:{heading:'Yükləmə köməkçisi',assistOn:'Kömək aktiv',assistOff:'Kömək söndürülüb',inspect:'Addım 1 · Qutunun kodunu manifestlə tutuşdur və yoxla.',position:'Addım 2 · Boş yaşıl xanaya toxun. Ön baxış stok dəyişmir.',invalid:'Bu yer təhlükəlidir. Yaşıl təklif olunan yeri seç.',left:'Addım 3 · Sol kəməri bağla.',right:'Addım 3 · Sağ kəməri bağla.',both:'Addım 3 · Hər iki kəməri bağla.',spreader:'Addım 3 · Çəki paylayan lövhə əlavə et.',ready:'Hazırdır · Yoxlamalar keçdi. Bir qutunun daşınmasını təsdiqlə.',done:'Manifest bitdi. Anbar yalnız real tapşırıqda dəyişir.',expired:'Təlim bitdi. Yenidən başla.',chooseSafe:'Tövsiyə edilən yeri seç',preview:'Yerləşmə ön baxışı · stok dəyişmir',jump:'Növbəti addım',staged:'Qutu bağlanıb daşındı',strapped:'Kəmər bağlandı',unstrapped:'Kəmər açıldı',suggest:'Təhlükəsiz yer'},
 ru:{heading:'Помощник погрузки',assistOn:'Подсказки вкл.',assistOff:'Подсказки выкл.',inspect:'Шаг 1 · Выберите код из накладной и проверьте этикетку.',position:'Шаг 2 · Выберите свободное зелёное поле. Предпросмотр не меняет склад.',invalid:'Небезопасное место. Выберите зелёное.',left:'Шаг 3 · Закрепите левый ремень.',right:'Шаг 3 · Закрепите правый ремень.',both:'Шаг 3 · Закрепите оба ремня.',spreader:'Шаг 3 · Добавьте распределительную плиту.',ready:'Готово · Проверки пройдены. Переместите одну коробку.',done:'Накладная завершена. Склад меняется только реальной работой.',expired:'Тренировка окончена. Повторите урок.',chooseSafe:'Выбрать безопасное место',preview:'Предпросмотр · без движения товара',jump:'Следующий шаг',staged:'Коробка закреплена и перемещена',strapped:'Ремень закреплён',unstrapped:'Ремень отстёгнут',suggest:'Безопасное место'}
};
const visualLang=()=>VISUAL249[window.DocklineI18n?.getLanguage?.()]||VISUAL249.en;
const safetyLang=()=>SAFETY_STR[window.DocklineI18n?.getLanguage?.()]||SAFETY_STR.en;
const Stability=()=>window.DocklineCargoStability247;
const emptyStraps=()=>({left:false,right:false,spreader:false});
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const STR={
 en:{title:'Hands-on cargo workshop',sub:'Inspect a real carton, choose a safe trailer/staging position, then complete one native cargo movement.',real:'LIVE · NATIVE CARGO',practice:'PRACTICE · NO COMPANY CHANGES',inspect:'1 · Verify the manifest',place:'2 · Position the carton',secure:'3 · Complete physical handling',what:'Scan the carton label and choose the matching SKU on the manifest.',verify:'Verify carton label',position:'Tap a bay or drag the verified carton onto one.',complete:'Secure and handle one carton',practiceButton:'Practice loading',close:'Return to truck',next:'Next carton',done:'Manifest completed',loaded:'Handled cartons',left:'Remaining',balance:'Left / right weight',score:'Handling accuracy',first:'Place the heavier cartons toward the front and centre.',safe:'Safe placement. Secure this carton to move it in the actual warehouse.',wrong:'Label does not match the real manifest. Inspect again.',slot:'This position is blocked or already filled.',weight:'Heavy carton requires a front, central position.',imbalance:'Unsafe lateral weight distribution. Place toward the other side or the centre.',stale:'The carton changed in the warehouse. Recheck the current manifest.',end:'All planned cartons handled. Native warehouse work continues.',try:'Practice with sample cartons; no cash, stock, XP or deliveries will change.',confirm:'Each confirmed placement moves exactly ONE physical carton.',front:'CAB / FRONT',rear:'DOCK / REAR',recommend:'Suggested position',tutorial:'Tap **Verify carton label**, then tap a numbered empty bay, then tap **Secure and handle**. You can also drag the carton onto a bay.',nextButton:'Next carton is ready',safety:'Safety: balanced loading • clear floor positions • heavier cartons forward',missing:'Dock first, then open the workshop.',empty:'No prepared carton available. Let warehouse workers finish preparing cargo.',summary:'Finished · existing one-time manifest bonus',back:'Back to truck driving',reset:'Restart practice',inbound:'INBOUND · unload into the staging grid',outbound:'OUTBOUND · load into the trailer',pending:'Carton waiting for placement',problem:'Cannot complete yet',select:'Manifest item',error:'Native handling failed. Review the job before trying again.',good:'Correct carton scanned.',nomove:'No economy operations in training.',securing:'Securing cargo…',scoretip:'Incorrect inspections or unsafe slots reduce the handling score. Real deliveries keep the original €18 total bonus ceiling.',items:'Manifest SKUs'},
 de:{title:'Interaktive Frachtverladung',sub:'Echten Karton prüfen, sicher platzieren und denselben Lagerauftrag ausführen.',real:'ECHTE LAGERFRACHT',practice:'TRAINING · OHNE FIRMENÄNDERUNG',inspect:'1 · Frachtbrief prüfen',place:'2 · Karton platzieren',secure:'3 · Sicher verladen',what:'Kartonetikett prüfen und passende Artikelnummer wählen.',verify:'Karton prüfen',position:'Freies Feld auswählen oder Karton hineinziehen.',complete:'Einen Karton sichern und bewegen',practiceButton:'Verladen üben',close:'Zum Lkw',next:'Nächster Karton',done:'Frachtbrief abgeschlossen',loaded:'Bewegte Kartons',left:'Übrig',balance:'Gewicht links / rechts',score:'Genauigkeit',first:'Schwere Kartons möglichst vorne und mittig platzieren.',safe:'Sicher platziert. Jetzt physisch bewegen.',wrong:'Etikett stimmt nicht mit dem Frachtbrief überein.',slot:'Feld belegt oder ungültig.',weight:'Schwere Kartons gehören nach vorn und in die Mitte.',imbalance:'Unsichere Gewichtsverteilung. Andere Seite oder Mitte wählen.',stale:'Fracht hat sich geändert. Erneut prüfen.',end:'Alle Kartons bearbeitet. Lagerbetrieb läuft weiter.',try:'Übung ohne Geld, Bestand oder Erfahrung.',confirm:'Jede Bestätigung bewegt genau EINEN echten Karton.',front:'FAHRERHAUS / VORN',rear:'RAMPE / HINTEN',recommend:'Empfohlenes Feld',tutorial:'Etikett prüfen, freies Feld wählen und Ladung sichern.',nextButton:'Nächster Karton',safety:'Sicherheitsregeln: Gewichtsverteilung, freie Plätze, schwere Kartons vorn',missing:'Zuerst parken.',empty:'Noch keine Kartons am Tor bereit.',summary:'Abgeschlossen · einmaliger Lieferbonus',back:'Zurück zum Lkw',reset:'Training neu starten',inbound:'WARENEINGANG · entladen',outbound:'WARENAUSGANG · beladen',pending:'Karton wartet',problem:'Noch nicht möglich',select:'Artikel',error:'Ladevorgang fehlgeschlagen.',good:'Etikett stimmt.',nomove:'Keine Firmenbuchungen im Training.',securing:'Fracht wird gesichert…',scoretip:'Fehler senken die Bewertung. Lieferbonus bleibt auf 18 € begrenzt.',items:'Artikel im Frachtbrief'},
 pl:{title:'Interaktywny załadunek',sub:'Sprawdź prawdziwą paczkę, wybierz miejsce i wykonaj istniejące zadanie magazynu.',real:'PRAWDZIWY ŁADUNEK',practice:'TRENING · BEZ ZMIAN W FIRMIE',inspect:'1 · Sprawdź dokument',place:'2 · Ustaw karton',secure:'3 · Zabezpiecz ładunek',what:'Sprawdź kod na kartonie i wybierz go w dokumencie.',verify:'Sprawdź etykietę',position:'Dotknij miejsca lub przeciągnij karton.',complete:'Zabezpiecz i przenieś karton',practiceButton:'Ćwicz załadunek',close:'Powrót do ciężarówki',next:'Następny karton',done:'Dokument ukończony',loaded:'Przeniesiono',left:'Pozostało',balance:'Masa lewa / prawa',score:'Dokładność',first:'Ciężkie kartony układaj bliżej przodu i środka.',safe:'Bezpieczne miejsce. Zabezpiecz karton.',wrong:'Etykieta nie zgadza się z dokumentem.',slot:'Miejsce zajęte lub niedostępne.',weight:'Ciężki karton musi być z przodu i pośrodku.',imbalance:'Nierównomierne obciążenie. Wybierz drugą stronę lub środek.',stale:'Towar się zmienił. Sprawdź dokument ponownie.',end:'Wszystkie kartony obsłużone.',try:'Trening bez pieniędzy, zapasów i XP.',confirm:'Potwierdzenie przenosi tylko JEDEN prawdziwy karton.',front:'KABINA / PRZÓD',rear:'RAMPA / TYŁ',recommend:'Sugerowane miejsce',tutorial:'Sprawdź kod, wybierz wolne miejsce i zabezpiecz karton.',nextButton:'Następny karton',safety:'Bezpieczne rozmieszczenie i równowaga ciężaru',missing:'Najpierw zaparkuj.',empty:'Brak gotowych kartonów.',summary:'Ukończono · pojedyncza premia',back:'Do ciężarówki',reset:'Uruchom trening ponownie',inbound:'PRZYJĘCIE · rozładunek',outbound:'WYSYŁKA · załadunek',pending:'Karton oczekuje',problem:'Nie można kontynuować',select:'Produkt',error:'Przeniesienie nie powiodło się.',good:'Etykieta poprawna.',nomove:'Trening nie zmienia firmy.',securing:'Mocowanie ładunku…',scoretip:'Błędy zmniejszają wynik. Premia maksymalnie 18 €.',items:'Produkty'},
 az:{title:'İnteraktiv yük əməliyyatı',sub:'Real qutunu yoxla, təhlükəsiz yer seç və mövcud anbar işini tamamla.',real:'REAL ŞİRKƏT YÜKÜ',practice:'MƏŞQ · ŞİRKƏTƏ TƏSİR ETMİR',inspect:'1 · Yük sənədini yoxla',place:'2 · Qutunu yerləşdir',secure:'3 · Yükü bərkidib daşı',what:'Qutunun kodunu sənədlə tutuşdur.',verify:'Kodu təsdiqlə',position:'Boş yerə toxun və ya qutunu sürüşdür.',complete:'Bir qutunu bərkidib daşı',practiceButton:'Yükləmə məşqi',close:'Maşına qayıt',next:'Növbəti qutu',done:'Yük siyahısı tamamlandı',loaded:'Daşınan qutular',left:'Qalan',balance:'Sol / sağ çəki',score:'Dəqiqlik',first:'Ağır qutuları ön və orta hissəyə yerləşdir.',safe:'Təhlükəsiz yerləşdirmə. Qutunu daşı.',wrong:'Kod yük sənədinə uyğun deyil.',slot:'Yer tutulub və ya yararsızdır.',weight:'Ağır qutu öndə və ortada olmalıdır.',imbalance:'Çəki balansı pozulub. Digər tərəfi seç.',stale:'Yük dəyişdi. Yenidən yoxla.',end:'Bütün qutular daşındı.',try:'Məşqdə pul, stok və XP dəyişmir.',confirm:'Hər təsdiq yalnız BİR real qutunu daşıyır.',front:'KABİN / ÖN',rear:'DOK / ARXA',recommend:'Tövsiyə edilən yer',tutorial:'Kodu yoxla, boş yer seç, qutunu bərkidib daşı.',nextButton:'Növbəti qutu',safety:'Təhlükəsiz balans və düzgün yük sırası',missing:'Əvvəlcə park et.',empty:'Hazır qutu yoxdur.',summary:'Tamamlandı · tək yük bonusu',back:'Yük maşınına qayıt',reset:'Məşqi yenilə',inbound:'GƏLƏN · boşaltma',outbound:'GEDƏN · yükləmə',pending:'Qutu gözləyir',problem:'Davam etmək olmur',select:'Məhsul',error:'Yük daşınmadı.',good:'Kod düzgündür.',nomove:'Məşqdə şirkət əməliyyatı yoxdur.',securing:'Yük bərkidilir…',scoretip:'Səhvlər balı azaldır. Bonus 18 €-dan çox deyil.',items:'Yük siyahısı'},
 ru:{title:'Интерактивная погрузка',sub:'Проверьте реальную коробку, выберите место и выполните складское задание.',real:'РЕАЛЬНЫЙ ГРУЗ',practice:'ТРЕНИРОВКА · БЕЗ ИЗМЕНЕНИЙ КОМПАНИИ',inspect:'1 · Проверьте накладную',place:'2 · Разместите коробку',secure:'3 · Закрепите и переместите',what:'Сверьте код на коробке с накладной.',verify:'Проверить этикетку',position:'Нажмите на ячейку или перетащите коробку.',complete:'Закрепить и переместить коробку',practiceButton:'Тренировка погрузки',close:'Назад к грузовику',next:'Следующая коробка',done:'Накладная выполнена',loaded:'Обработано',left:'Осталось',balance:'Вес слева / справа',score:'Точность',first:'Тяжёлые коробки размещайте спереди и по центру.',safe:'Безопасное размещение. Закрепите коробку.',wrong:'Этикетка не совпадает с накладной.',slot:'Место занято или недоступно.',weight:'Тяжёлую коробку поставьте спереди ближе к центру.',imbalance:'Плохой баланс веса. Выберите другую сторону.',stale:'Груз изменился. Проверьте накладную.',end:'Все коробки обработаны.',try:'Тренировка без денег, товаров и XP.',confirm:'Подтверждение перемещает ровно ОДНУ реальную коробку.',front:'КАБИНА / ПЕРЕД',rear:'ДОК / ЗАД',recommend:'Рекомендуемое место',tutorial:'Проверьте код, выберите ячейку и закрепите коробку.',nextButton:'Следующая коробка',safety:'Баланс груза и безопасный порядок размещения',missing:'Сначала припаркуйтесь.',empty:'Нет готовых коробок.',summary:'Завершено · единственная премия',back:'К грузовику',reset:'Начать тренировку заново',inbound:'ПРИЁМКА · разгрузка',outbound:'ОТПРАВКА · погрузка',pending:'Коробка ожидает',problem:'Нельзя продолжить',select:'Товар',error:'Операция не выполнена.',good:'Код верный.',nomove:'Тренировка не меняет компанию.',securing:'Закрепление…',scoretip:'Ошибки снижают оценку. Премия не более 18 €.',items:'Товары в накладной'}
};
function weightBalance(placed,withItem=null,slot=-1){const a=withItem?[...placed,{...withItem,slot}]:placed;
 let left=0,right=0,total=0;
 for(const x of a){const weight=Math.max(.1,Number(x.weight)||1),column=x.slot%5;total+=weight;if(column<2)left+=weight*(2-column)/2;if(column>2)right+=weight*(column-2)/2;}
 return {left,right,total,ratio:total?(Math.abs(left-right)/total):0};
}
function validate(ledger,item,slot,kind){
 if(!Number.isInteger(slot)||slot<0||slot>=25)return {ok:false,key:'slot'};
 if((ledger.placed||[]).some(x=>x.slot===slot))return {ok:false,key:'slot'};
 const row=Math.floor(slot/5),col=slot%5,heavy=Number(item.weight)>=23;
 if(kind==='outbound'&&heavy){const used=new Set((ledger.placed||[]).map(x=>x.slot));
  const centerVacant=Array.from({length:15},(_,i)=>i).some(i=>i%5>=1&&i%5<=3&&!used.has(i));
  const frontVacant=Array.from({length:15},(_,i)=>i).some(i=>!used.has(i));
  if((row>=3&&frontVacant)||((col===0||col===4)&&centerVacant))return {ok:false,key:'weight'};
 }
 const b=weightBalance(ledger.placed||[],item,slot);
 if(kind==='outbound'&&(ledger.placed||[]).length>=3&&b.ratio>.63)return {ok:false,key:'imbalance'};
 return {ok:true,balance:b};
}
function bestSlot(ledger,item,kind){let win=-1,best=1e20;
 for(let slot=0;slot<25;slot++){const v=validate(ledger,item,slot,kind);if(!v.ok)continue;const row=Math.floor(slot/5),col=slot%5;
  const pref=kind==='outbound'?(Number(item.weight)>=23?0:2):1;
  const score=v.balance.ratio*8+Math.abs(col-2)*.16+Math.abs(row-pref)*.25;
  if(score<best){best=score;win=slot;}}
 return win;
}
window.DocklineCargoRules246={validate,bestSlot,weightBalance};
const native=()=>window.DocklineTruckNative241;
const Academy=()=>window.DocklineCargoAcademy248;
let root=null,mode=null,selection=null,checked=null,chosen=-1,message='',busy=false,onEnd=null,practice=null,practiceCursor=0,completedReport=null,lastFinishedLedger=null,straps=emptyStraps(),courseSession=null,courseTimer=null;
let assist249=true,lastSecured249=null,flightCount249=0,lastFlight249=null;
function nextHint249(item,current,chosen,baseAllowed,safety,allowed,courseOver){
 if(courseOver)return 'expired';if(!item)return 'done';if(!current)return 'inspect';
 if(chosen<0)return 'position';if(!baseAllowed||safety&&!safety.ok)return 'invalid';
 if(safety?.requiredSpreader&&!straps.spreader)return 'spreader';
 if(!straps.left&&!straps.right)return 'both';
 if(!straps.left)return 'left';if(!straps.right)return 'right';
 return allowed?'ready':'invalid';
}
// Purely visual transfer: called only AFTER a successful native or neutral-practice commit.
// The overlay has no callbacks into inventory, payment or driver XP functions.
function animateCommit249(item,slot,origin,target,kind){
 const id=String(item?.boxId??'');flightCount249++;
 lastFlight249={boxId:id,slot,kind,committed:true};
 if(!origin||!target||!origin.width||!target.width)return;
 const ghost=document.createElement('div');ghost.className='dl249-flight';ghost.setAttribute('aria-hidden','true');
 ghost.textContent='📦 '+String(item.sku||'').slice(0,10);
 ghost.style.left=origin.left+'px';ghost.style.top=origin.top+'px';ghost.style.width=Math.max(55,Math.min(140,origin.width))+'px';ghost.style.height=Math.min(65,origin.height)+'px';document.body.appendChild(ghost);
 const dx=target.left+target.width/2-origin.left-origin.width/2,dy=target.top+target.height/2-origin.top-origin.height/2;
 if(ghost.animate){const anim=ghost.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:`translate(${dx*.52}px,${dy*.35-38}px) scale(.86)`,opacity:1,offset:.55},{transform:`translate(${dx}px,${dy}px) scale(.45)`,opacity:0}],{duration:610,easing:'cubic-bezier(.2,.72,.3,1)',fill:'forwards'});anim.finished.catch(()=>{}).finally(()=>ghost.remove());}
 else ghost.remove();
}

function lang(){return STR[window.DocklineI18n?.getLanguage?.()]||STR.en;}
function text(k){return lang()[k]||STR.en[k]||k;}
const escAcademy=s=>esc(s);
function endTimer(){if(courseTimer!==null){clearInterval(courseTimer);courseTimer=null;}}
function courseReady(){if(!courseSession)return true;if(courseSession.closed)return false;
 if(Academy()?.remaining(courseSession)>0)return true;
 courseSession.expired=true;Academy()?.finish(courseSession,practice?.ledger?.mistakes||0,false);
 checked=null;chosen=-1;straps=emptyStraps();message=Academy()?.lang()?.expired||'';view();return false;
}
function academyHTML(){const a=Academy();if(!a)return '';const t=a.lang(),p=a.progress(),c=courseSession?a.course(courseSession.index):null;
 const ended=!!courseSession?.closed,report=courseSession?.result,clock=courseSession?a.remaining(courseSession):null;
 return `<section class="dl248-academy" aria-label="${escAcademy(t.heading)}"><div class="dl248-academy-head"><div><strong>🎓 ${escAcademy(t.heading)}</strong><small>${escAcademy(t.lead)}</small></div><div class="dl248-progress">🏆 ${escAcademy(t.stats)}: <b>${p.passed}</b> · ${escAcademy(t.attempts)}: <b>${p.attempts}</b></div></div>
 <div class="dl248-courses"><button type="button" data-cargo-free class="${!courseSession&&mode==='practice'?'dl248-current':''}">${escAcademy(t.free)}</button>${a.courses.map((x,i)=>{const locked=i>p.unlocked,personal=p.best[x.id],active=courseSession?.index===i;
 return `<button type="button" data-cargo-course="${i}" ${locked?'disabled':''} class="${active?'dl248-current':''}" title="${escAcademy(locked?t.locked:t.start)}"><b>${i+1}. ${escAcademy(t[x.id])}</b><small>${locked?'🔒':personal?`★ ${personal.stars} · ${personal.score}/100`:x.limit+' s'}</small></button>`;}).join('')}</div>
 ${c?`<div class="dl248-now"><strong>${escAcademy(t.current)}: ${escAcademy(t[c.id])}</strong><span>${escAcademy(t.timer)}: <b data-cargo-time>${clock}s</b> · ${escAcademy(t.target)} ${c.pass}/100 · ${escAcademy(t.mistakes)} <b>${practice?.ledger?.mistakes||0}</b></span></div><p class="dl248-tip">${escAcademy(t[c.id+'Tip'])}</p><div class="dl248-timebar"><div data-cargo-timebar style="width:${Math.min(100,Math.max(0,clock/c.limit*100))}%"></div></div>
 ${ended?`<div class="dl248-result ${report?.passed?'dl248-pass':'dl248-fail'}" role="status"><b>${report?.passed?'🏆 '+escAcademy(t.passed):'⚠ '+escAcademy(report?.expired?t.expired:t.failed)}</b><span>${escAcademy(t.grade)}: ${report?.score||0}/100 · ${escAcademy(t.star)}: ${'★'.repeat(report?.stars||0)||'—'} · ${report?.seconds||0}s</span><button type="button" data-cargo-course="${courseSession.index}">${escAcademy(t.retry)}</button></div>`:''}`:''}</section>`;
}
function clockTick(){if(!root||root.hidden||!courseSession||courseSession.closed){endTimer();return;}
 if(Academy()?.remaining(courseSession)<=0){courseReady();endTimer();return;}
 const t=root.querySelector('[data-cargo-time]'),bar=root.querySelector('[data-cargo-timebar]');const n=Academy().remaining(courseSession);
 if(t)t.textContent=n+'s';if(bar)bar.style.width=Math.max(0,n/Academy().course(courseSession.index).limit*100)+'%';
}
function wireAcademy(){root.querySelector('[data-cargo-free]')?.addEventListener('click',openPractice);
 root.querySelectorAll('[data-cargo-course]').forEach(button=>button.addEventListener('click',()=>openCourse(Number(button.dataset.cargoCourse))));
}

function liveLedger(){return mode==='real'?(native()?.loading(selection.kind,selection.id)||lastFinishedLedger):practice?.ledger;}
function liveItem(){return mode==='real'?native()?.peek(selection.kind,selection.id):practice?.items?.[practiceCursor]||null;}
function view(){if(!root)return;const l=liveLedger(),item=liveItem(),s=lang(),finished=!item&&!!(completedReport||mode==='practice'&&practiceCursor>=practice.items.length);
 const courseOver=!!courseSession?.closed;
 const v=mode==='real'?native()?.list().find(x=>x.kind===selection.kind&&x.id===selection.id):null;
 const manifest=item?.manifest||practice?.manifest||{};
 const balance=weightBalance(l?.placed||[]);
 const selectedOption=item?[...new Set([...Object.keys(manifest),item.sku,'APP','ELE','BAG'])].filter(Boolean).sort().slice(0,12):[];
 const rec=item&&l?bestSlot(l,item,selection?.kind||'outbound'):-1;
 const current=item?.boxId===checked,baseAllowed=!!(current&&chosen>=0&&item&&validate(l,item,chosen,selection?.kind||'outbound').ok);
 const safety=baseAllowed?Stability()?.inspect(l,item,chosen,selection?.kind||'outbound'):null;
 const proof=baseAllowed?Stability()?.proof(l,item,chosen,straps):null;
 const lockResult=baseAllowed?Stability()?.validate(l,item,chosen,selection?.kind||'outbound',proof):null;
 const allowed=!!lockResult?.ok,ss=safetyLang();
 const loadPreview=baseAllowed&&safety?.ok?[...(l?.placed||[]),{...item,slot:chosen}]:[...(l?.placed||[])];
 const totals=loadPreview.reduce((a,c)=>{const w=Number(c.weight)||0;a.total+=w;if(Math.floor(c.slot/5)<3)a.front+=w;else a.rear+=w;return a;},{total:0,front:0,rear:0});
 const projected=baseAllowed&&safety?.ok?safety.balance:balance;
 const centerWeight=Math.max(0,projected.total-projected.left-projected.right);
 const sideLeft=projected.left+centerWeight/2,sideRight=projected.right+centerWeight/2;
 const barLeft=projected.total>0?Math.round(sideLeft/(sideLeft+sideRight)*100):50;
 const securedCount=(l?.history||[]).filter(h=>h.secured247).length;
 const vt=visualLang(),coachKey=nextHint249(item,current,chosen,baseAllowed,safety,allowed,courseOver);
 const previewItem=!!(current&&chosen>=0&&baseAllowed&&item);
 root.hidden=false;
 root.innerHTML=`<div class="dl246-shell" role="dialog" aria-modal="true" aria-label="${esc(s.title)}">
 <header class="dl246-top"><div><small>DOCKLINE · v2.4.9 · ${mode==='practice'?esc(s.practice):esc(s.real)}</small><h2>📦 ${esc(s.title)}</h2><p>${esc(s.sub)}</p></div><button type="button" data-cargo-close aria-label="${esc(s.close)}">✕</button></header>
 ${academyHTML()}
 <div class="dl249-guide" aria-label="${esc(vt.heading)}"><div class="dl249-guide-copy"><strong>💡 ${esc(vt.heading)}</strong>${assist249?`<p data-cargo-hint role="status">${esc(vt[coachKey])}</p>`:''}</div><div class="dl249-guide-actions"><button type="button" data-cargo-assist aria-pressed="${assist249}">${esc(assist249?vt.assistOn:vt.assistOff)}</button>${assist249&&item&&!courseOver?`<button type="button" data-cargo-jump>${esc(vt.jump)} ↓</button>`:''}</div></div>
 <div class="dl246-stats"><span>📋 ${esc(s.loaded)}: <strong data-cargo-handled>${l?.handled||0}</strong></span><span>⏳ ${esc(s.left)}: <strong>${item?.remaining||0}</strong></span><span>🎯 ${esc(s.score)}: <strong>${(courseSession?Academy()?.score(courseSession,l?.mistakes||0,false)?.score:Math.max(0,100-(l?.mistakes||0)*7))} / 100</strong></span><span>⚖ ${esc(s.balance)}: <strong>${balance.left.toFixed(1)} / ${balance.right.toFixed(1)} kg</strong></span></div>
 <div class="dl246-content"><section class="dl246-manifest">
 <strong>📋 ${esc(s.inspect)}</strong><p>${esc(s.what)}</p>
 <div class="dl246-manifest-list"><small>${esc(s.items)}</small>${Object.entries(manifest).map(([sku,qty])=>`<span>${esc(sku)} <b>×${Number(qty)||0}</b></span>`).join('')}</div>
 ${item&&!courseOver?`<div class="dl246-carton ${current?'dl246-verified':''}" role="img" draggable="${current?'true':'false'}" data-cargo-token="1" aria-label="Carton ${esc(item.sku)}">
 <b>▣ ${esc(item.sku)}</b><span>#${item.boxId} · ${Number(item.qty)||1} u · ${Number(item.weight).toFixed(1)} kg</span><small>${current?'✓ '+esc(s.good):esc(s.pending)}</small></div>
 <label class="dl246-sku">${esc(s.select)}<select data-cargo-sku aria-label="${esc(s.select)}"><option value="">— ${esc(s.select)} —</option>${selectedOption.map(code=>`<option value="${esc(code)}" ${current&&code===item.sku?'selected':''}>${esc(code)}</option>`).join('')}</select></label>
 <button type="button" data-cargo-verify class="dl246-action">✓ ${esc(s.verify)}</button>`:`<div class="dl246-complete"><span>${courseSession?.result&&!courseSession.result.passed?'⚠':'🏆'}</span><strong>${esc(courseSession?.result&&!courseSession.result.passed?Academy().lang().failed:s.done)}</strong><p>${esc(courseSession?.result&&!courseSession.result.passed?Academy().lang().timeHint:s.summary)}</p></div>`}
 <p class="dl246-help">${esc(s.first)} ${esc(s.confirm)}</p>
 <button type="button" data-cargo-training>${esc(s.practiceButton)}</button></section>
 <section class="dl246-placement"><div class="dl246-strip"><strong>🚚 ${esc(s.place)}</strong><small>${esc(selection?.kind==='inbound'?s.inbound:s.outbound)}</small></div>
 <div class="dl246-deck"><div class="dl246-front">${esc(s.front)}</div><div class="dl246-grid">${Array.from({length:25},(_,slot)=>{const occupied=(l?.placed||[]).find(x=>x.slot===slot),isChosen=slot===chosen;
 return `<button type="button" data-cargo-slot="${slot}" data-pallet="${Math.floor(slot/5)+1}" class="dl246-slot ${occupied?'dl246-occupied':''} ${isChosen?'dl246-chosen':''} ${rec===slot&&!occupied?'dl246-recommended':''}" ${occupied?'disabled':''} aria-label="Pallet ${Math.floor(slot/5)+1}, position ${slot%5+1}${occupied?' occupied':''}">${occupied?`<span class="dl249-stock ${lastSecured249?.boxId===String(occupied.boxId)&&lastSecured249?.slot===slot?'dl249-landed':''}">📦</span><b>${esc(occupied.sku||'')}</b>`:previewItem&&isChosen?`<span class="dl249-ghost" aria-hidden="true">📦</span><small>${slot+1} ✓</small>`:`${slot+1}${isChosen?' ✓':''}`}</button>`;}).join('')}</div><div class="dl246-rear">${esc(s.rear)}</div></div>
 <div class="dl249-position-tools"><p class="dl246-legend">${esc(s.recommend)}: <b>${rec>=0?rec+1:'—'}</b></p><button type="button" data-cargo-suggest ${!current||rec<0||courseOver?'disabled':''}>↗ ${esc(vt.chooseSafe)}</button></div>
 ${previewItem?`<p class="dl249-preview-hint" role="status">◌ ${esc(vt.preview)} · ${esc(vt.suggest)} ${chosen+1}</p>`:''}
 </section><section class="dl246-steps"><strong>🧰 ${esc(s.secure)}</strong><p>${esc(s.safety)}</p>
 <div class="dl246-step ${current?'dl246-ok':''}">① ${esc(s.verify)} ${current?'✓':''}</div>
 <div class="dl246-step ${baseAllowed?'dl246-ok':''}">② ${esc(s.position)} ${allowed?'✓':''}</div>
 <div class="dl247-stability" aria-label="${esc(ss.head)}"><strong>🔗 ${esc(ss.head)}</strong>
 <p class="dl247-hint">${esc(ss.tip)}</p>
 <div class="dl247-metrics"><span>⚖ ${esc(ss.load)}: <b>${safety?.ok?safety.sectionKg.toFixed(1):'—'} / 140 kg</b></span><span>${esc(ss.secured)}: <b>${securedCount}</b></span></div>
 <div class="dl247-balance" role="img" aria-label="${esc(ss.center)}"><div style="width:${barLeft}%;background:#459ecc"></div><div style="width:${100-barLeft}%;background:#d6a65c"></div></div><small>${esc(ss.center)} · ${sideLeft.toFixed(1)} / ${sideRight.toFixed(1)} kg</small>
 <div class="dl247-axles"><span>${esc(ss.front)}: <b>${totals.front.toFixed(1)} kg</b></span><span>${esc(ss.rear)}: <b>${totals.rear.toFixed(1)} kg</b></span></div>
 ${safety?.requiredSpreader?`<p class="dl247-warn" role="status">⚠ ${esc(ss.stackRisk)}</p>`:baseAllowed?`<p class="dl247-good">✓ ${esc(ss.stack)}</p>`:''}
 ${safety&&!safety.ok?`<p class="dl247-warn" role="status">⚠ ${esc(ss[safety.key]||ss.risk)}</p>`:''}
 <div class="dl247-straps"><button type="button" data-cargo-lock="left" aria-pressed="${straps.left}" class="${straps.left?'dl247-locked':''}" ${!baseAllowed?'disabled':''}>${straps.left?'🔒':'🔓'} ${esc(ss.strapLeft)}</button><button type="button" data-cargo-lock="right" aria-pressed="${straps.right}" class="${straps.right?'dl247-locked':''}" ${!baseAllowed?'disabled':''}>${straps.right?'🔒':'🔓'} ${esc(ss.strapRight)}</button></div>
 ${safety?.requiredSpreader?`<button type="button" data-cargo-lock="spreader" aria-pressed="${straps.spreader}" class="dl247-spreader ${straps.spreader?'dl247-locked':''}">${straps.spreader?'✓':'＋'} ${esc(ss.spreader)}</button>`:''}
 <p class="dl247-diagnostic" role="status">${esc(allowed?ss.ready:baseAllowed?lockResult?.key==='spreader'?ss.stackRisk:ss.straps:ss.need)}</p>
 </div>
 <button type="button" data-cargo-commit class="dl246-confirm" ${courseOver||!allowed||busy?'disabled':''}>${esc(s.complete)} →</button>
 <p class="dl246-status" id="dl246Message" role="status">${esc(message||(!item?s.end:current?s.position:s.tutorial))}</p>
 <p class="dl246-foot">${esc(mode==='practice'?s.nomove:s.scoretip)}</p>
 <button type="button" data-cargo-back>${esc(s.back)}</button>${mode==='practice'?`<button type="button" data-cargo-reset>${esc(s.reset)}</button>`:''}
 </section></div></div>`;
 wireAcademy();root.querySelector('[data-cargo-close]').addEventListener('click',close);root.querySelector('[data-cargo-back]').addEventListener('click',close);
 root.querySelector('[data-cargo-training]').addEventListener('click',openPractice);
 root.querySelector('[data-cargo-assist]')?.addEventListener('click',()=>{assist249=!assist249;view();});
 root.querySelector('[data-cargo-jump]')?.addEventListener('click',()=>{const sel=coachKey==='inspect'?'.dl246-manifest':coachKey==='position'||coachKey==='invalid'?'.dl246-placement':'.dl246-steps';root.querySelector(sel)?.scrollIntoView({behavior:'smooth',block:'nearest'});});
 root.querySelector('[data-cargo-suggest]')?.addEventListener('click',()=>{if(rec>=0)choose(rec);});
 root.querySelector('[data-cargo-reset]')?.addEventListener('click',()=>courseSession?openCourse(courseSession.index):openPractice());
 root.querySelector('[data-cargo-verify]')?.addEventListener('click',()=>{const now=liveItem();if(!now)return;const target=root.querySelector('[data-cargo-sku]')?.value;
  if(!courseReady())return;if(target!==now.sku){reject('wrong');return;}checked=now.boxId;chosen=-1;straps=emptyStraps();message=text('good');view();if(window.innerWidth<600)root.querySelector('.dl246-placement')?.scrollIntoView({block:'start'});});
 root.querySelectorAll('[data-cargo-slot]').forEach(el=>{el.addEventListener('click',()=>choose(Number(el.dataset.cargoSlot)));
  el.addEventListener('dragover',e=>{if(!checked)return;e.preventDefault();});el.addEventListener('drop',e=>{e.preventDefault();choose(Number(el.dataset.cargoSlot));});});
 root.querySelector('[data-cargo-token]')?.addEventListener('dragstart',e=>{if(checked!==liveItem()?.boxId){e.preventDefault();return;}e.dataTransfer?.setData('text/plain',String(checked));});
 root.querySelectorAll('[data-cargo-lock]').forEach(el=>el.addEventListener('click',()=>{if(!checked||chosen<0)return;if(!courseReady())return;const which=el.dataset.cargoLock;if(!['left','right','spreader'].includes(which))return;straps[which]=!straps[which];message='';view();root.querySelector(`[data-cargo-lock="${which}"]`)?.classList.add('dl249-strap-flash');}));
 root.querySelector('[data-cargo-commit]').addEventListener('click',commit);
}
function reject(key){if(!courseReady())return;const l=liveLedger();if(l)l.mistakes=Math.min(999,(l.mistakes||0)+1);const translations=Academy()?.lang?.()||{};const tips={wrong:'scanFail',slot:'slotFail',weight:'weightFail',imbalance:'imbalanceFail',straps:'strapsFail',spreader:'spreaderFail',overweight:'overweightFail'};message=courseSession?translations[tips[key]||'genericFail']:text(key);view();}
function choose(slot){if(!courseReady())return;if(!checked||checked!==liveItem()?.boxId)return reject('wrong');const l=liveLedger(),item=liveItem();if(!l||!item)return;
 const result=validate(l,item,slot,selection?.kind||'outbound');if(!result.ok)return reject(result.key);
 chosen=slot;straps=emptyStraps();message=text('safe');view();if(window.innerWidth<600)root.querySelector('[data-cargo-commit]')?.scrollIntoView({block:'nearest'});}
function commit(){if(busy||!courseReady())return;const item=liveItem(),l=liveLedger();if(!item||checked!==item.boxId||chosen<0||!l)return;
 const gate=Stability()?.validate(l,item,chosen,selection?.kind||'outbound',Stability()?.proof(l,item,chosen,straps));
 if(!gate?.ok){message=safetyLang()[gate?.key]||safetyLang().straps;view();return;}
 busy=true;
 // Snapshot DOM geometry before synchronous native commit; actual flight starts only on success.
 const origin249=root.querySelector('[data-cargo-token]')?.getBoundingClientRect();
 const target249=root.querySelector(`[data-cargo-slot="${chosen}"]`)?.getBoundingClientRect();
 const transferSlot249=chosen;
 if(mode==='practice'){
  l.placed.push({slot:chosen,boxId:item.boxId,sku:item.sku,weight:item.weight});l.history.push({slot:chosen,boxId:item.boxId,sku:item.sku,weight:item.weight,page:l.page,secured247:true,spreader247:straps.spreader});l.handled++;l.safe++;
  if(l.placed.length===25&&practiceCursor<practice.items.length-1){l.placed=[];l.page++;}
  practiceCursor++;if(practiceCursor>=practice.items.length){const result=courseSession?Academy()?.finish(courseSession,l.mistakes,true):null;completedReport={score:result?.score??Math.max(0,100-l.mistakes*7),remaining:0,finished:true,academyResult:result};endTimer();}
  lastSecured249={boxId:String(item.boxId),slot:transferSlot249};
  checked=null;chosen=-1;straps=emptyStraps();message=practiceCursor>=practice.items.length?text('done'):text('nextButton');busy=false;view();
  animateCommit249(item,transferSlot249,origin249,target249,'practice');return;
 }
 // The verified carton can have changed while the player inspected it; the
 // native gateway enforces a fresh live box ID, job, mode, available slot,
 // weight balance and exactly one dockActionDone commitment.
 const result=native()?.commitChecked(selection.kind,selection.id,item.boxId,chosen,Stability()?.proof(l,item,chosen,straps));
 if(!result?.ok){busy=false;checked=null;chosen=-1;straps=emptyStraps();message=text('stale')+' · '+(result?.reason||text('error'));view();return;}
 if(result.finished){completedReport=result;lastFinishedLedger={...l,placed:[...(l.placed||[])],history:[...(l.history||[])]};}
 lastSecured249={boxId:String(item.boxId),slot:transferSlot249};
 checked=null;chosen=-1;straps=emptyStraps();busy=false;message=result.finished?text('summary')+` · €${Number(result.bonus)||0}`:text('nextButton');view();
 animateCommit249(item,transferSlot249,origin249,target249,'real');
 onEnd?.(result);
}
function open(kind,id,callback){lastSecured249=null;const v=native()?.list()?.find(x=>x.kind===kind&&x.id===id);if(!v||v.mode!=='cargo')return false;
 if(!native()?.loading(kind,id))return false;
 if(!root){root=document.createElement('div');root.className='dl246-overlay';root.id='dl246Overlay';document.body.append(root);}
 endTimer();courseSession=null;mode='real';selection={kind,id};onEnd=callback||null;practice=null;checked=null;chosen=-1;straps=emptyStraps();message='';completedReport=null;lastFinishedLedger=null;busy=false;view();return true;
}
function openPractice(){lastSecured249=null;endTimer();courseSession=null;if(!root){root=document.createElement('div');root.className='dl246-overlay';root.id='dl246Overlay';document.body.append(root);}
 // Entirely transient sample data. No native claim, transfer, state mutation,
 // save, or financial API is invoked by this training path.
 const raw=[['APP',18],['ELE',12],['APP',26],['BAG',10],['ELE',24],['APP',9],['BAG',11],['ELE',15]];
 const manifest={};for(const [sku] of raw)manifest[sku]=(manifest[sku]||0)+1;
 const items=raw.map(([sku,weight],i)=>({boxId:100000+i,sku,qty:1,weight,remaining:raw.length-i,total:raw.length,manifest}));
 mode='practice';selection={kind:'outbound',id:-1};onEnd=null;checked=null;chosen=-1;straps=emptyStraps();message=text('try');completedReport=null;lastFinishedLedger=null;busy=false;practiceCursor=0;
 practice={items,manifest,ledger:{page:0,placed:[],history:[],mistakes:0,handled:0,safe:0}};view();return true;
}
function openCourse(index){lastSecured249=null;const session=Academy()?.begin(index);if(!session)return false;endTimer();if(!root){root=document.createElement('div');root.className='dl246-overlay';root.id='dl246Overlay';document.body.append(root);}
 courseSession=session;const items=session.raw,manifest=session.manifest;mode='practice';selection={kind:'outbound',id:-1};onEnd=null;checked=null;chosen=-1;straps=emptyStraps();message=Academy().lang()[Academy().course(index).id+'Tip'];completedReport=null;lastFinishedLedger=null;busy=false;practiceCursor=0;practice={items,manifest,ledger:{page:0,placed:[],history:[],mistakes:0,handled:0,safe:0}};view();courseTimer=setInterval(clockTick,1000);return true;}
function close(){lastSecured249=null;endTimer();courseSession=null;if(root){root.hidden=true;root.innerHTML='';}mode=null;selection=null;onEnd=null;checked=null;chosen=-1;straps=emptyStraps();practice=null;completedReport=null;busy=false;}
window.DocklineCargoUI246={open,openPractice,close,openCourse,status:()=>({mode,selection,checked,chosen,practiceCursor,assist249,flightCount249,lastFlight249,straps:{...straps},course:courseSession?{index:courseSession.index,closed:courseSession.closed,remaining:Academy()?.remaining(courseSession),result:courseSession.result}:null}),version:'2.4.9'};
})();

