
/* Dockline v2.5.1 — Native forklift driving + continuous steering, neutral practice. */
(()=>{'use strict';
const N=()=>window.DocklineForkliftNative250,Q=()=>window.DocklineQA,Academy=()=>window.DocklineForkliftAcademy255,Board256=()=>window.DocklineForkliftBoard256;
const L={
 en:['Drive forklift','Real native jobs','Driving school','Go to blue pickup','Lower forks, then pick up','Carry cargo to green destination','Lower forks and deliver','Hand back to automation','No claimable jobs. Start a delivery or order supplier parts.','Claim job','This lesson does not change company stock, money or XP.','Close','Forks up','Forks down','Pick up','Deliver','Start lesson','Blocked: wall, vehicle, pallet or unsafe forks','Job complete','Lesson complete','Beginner coach','Keep forks low while travelling. Blue = pickup; green = destination.','Training is paused during a real job.','Resume manual job','Move forklift with arrows or WASD','No idle forklift / blocked job route','Lesson locked','Level','Best','Progress','Fork height','Carrying','Not carrying','Automate remaining route','Touch controls','Next action','Press fork down to deliver','Open forklifts','Loading…','Release this reserved job','Lessons: controls → pickup → safe delivery','Level 1: drive and raise/lower','Level 2: pick up and deliver','Level 3: navigate safely around obstacles','Goal: reach blue marker and raise forks once, then lower them','Goal: retrieve the pallet and deliver it to green','Goal: finish a longer route without hitting obstacles','Complete the earlier lesson first','Safety violation: lower forks before travel'],
 de:['Gabelstapler fahren','Echte Aufträge','Fahrschule','Zur blauen Abholung fahren','Gabeln senken und aufnehmen','Fracht zum grünen Ziel transportieren','Gabeln senken und abliefern','An Automatik übergeben','Keine freien Aufträge. Lieferung oder Ersatzteile bestellen.','Auftrag übernehmen','Kein Firmenbestand, Geld oder XP im Training.','Schließen','Gabel hoch','Gabel runter','Aufnehmen','Abliefern','Lektion starten','Blockiert: Wand, Fahrzeug, Palette oder Gabelhöhe','Auftrag erledigt','Lektion geschafft','Einsteigerhilfe','Beim Fahren Gabeln niedrig halten. Blau: Aufnahme, Grün: Ziel.','Training bei echtem Auftrag pausiert.','Manuellen Auftrag fortsetzen','Mit Pfeiltasten oder WASD fahren','Kein freier Stapler oder Weg blockiert','Lektion gesperrt','Stufe','Bestwert','Fortschritt','Gabelhöhe','Beladen','Leer','Restliche Route automatisieren','Touch-Steuerung','Nächster Schritt','Gabeln zum Abliefern senken','Stapler öffnen','Wird geladen…','Reservierten Auftrag freigeben','Lernen: Steuerung → Aufnahme → sicherer Transport','Stufe 1: Fahren, Gabel hoch/runter','Stufe 2: Aufnehmen und abliefern','Stufe 3: Hindernisse sicher umfahren','Ziel: blaue Markierung, Gabel heben und senken','Ziel: Palette abholen und grün abliefern','Ziel: längeren Weg ohne Kollision schaffen','Zuerst vorherige Lektion abschließen','Sicherheit: Gabeln vor Fahrt senken'],
 pl:['Prowadź wózek','Prawdziwe zadania','Szkoła jazdy','Jedź do niebieskiego punktu','Opuść widły i pobierz','Przewieź ładunek do zielonego celu','Opuść widły i dostarcz','Przekaż automatyce','Brak wolnych zadań. Przyjmij dostawę lub zamów części.','Przejmij zadanie','Trening nie zmienia zapasów, pieniędzy ani XP.','Zamknij','Widły w górę','Widły w dół','Podnieś','Dostarcz','Zacznij lekcję','Blokada: ściana, pojazd, paleta lub widły','Zadanie ukończone','Lekcja ukończona','Poradnik','Podczas jazdy trzymaj widły nisko. Niebieski: odbiór, zielony: cel.','Trening niedostępny podczas pracy.','Wznów prowadzenie','Strzałki lub WASD','Brak wolnego wózka lub trasy','Lekcja zablokowana','Poziom','Rekord','Postęp','Wysokość wideł','Załadowany','Pusty','Automatyzuj resztę trasy','Dotykowe sterowanie','Następny krok','Opuść widły przed oddaniem','Otwórz wózek','Ładowanie…','Zwolnij zarezerwowane zadanie','Nauka: sterowanie → odbiór → bezpieczny przewóz','Poziom 1: jazda, widły w górę i dół','Poziom 2: odbiór i dostawa','Poziom 3: omijaj przeszkody','Cel: niebieski punkt, podnieś i opuść widły','Cel: odbierz paletę i dostarcz do zielonego','Cel: dłuższa trasa bez przeszkód','Najpierw ukończ poprzednią lekcję','Bezpieczeństwo: opuść widły do jazdy'],
 az:['Forklift sür','Real tapşırıqlar','Sürücülük məktəbi','Mavi qəbul nöqtəsinə sür','Çəngəli endir və götür','Yükü yaşıl təyinat nöqtəsinə apar','Çəngəli endir və çatdır','Avtomatik idarəyə qaytar','Boş tapşırıq yoxdur. Çatdırılma və ya ehtiyat hissəsi sifariş et.','Tapşırığı götür','Təlim şirkət stokunu, pulunu və XP-ni dəyişmir.','Bağla','Çəngəl yuxarı','Çəngəl aşağı','Yükü götür','Çatdır','Dərsi başlat','Maneə: divar, nəqliyyat, palet və ya çəngəl','Tapşırıq tamamlandı','Dərs tamamlandı','Yeni başlayanlar üçün bələdçi','Hərəkətdə çəngəli aşağıda saxla. Mavi: qəbul, yaşıl: təyinat.','Real tapşırıq vaxtı təlim dayandırılır.','İdarəni davam etdir','Ox düymələri və ya WASD','Boş forklift və ya yol yoxdur','Dərs bağlıdır','Səviyyə','Ən yaxşı','İrəliləyiş','Çəngəl hündürlüyü','Yüklü','Boş','Qalan yolu avtomatik tamamla','Toxunma idarəsi','Növbəti addım','Çatdırmadan əvvəl çəngəli endir','Forklifti aç','Yüklənir…','Tapşırıqdan imtina et','Dərslər: sürmə → götürmə → təhlükəsiz çatdırma','Səviyyə 1: sür, qaldır və endir','Səviyyə 2: götür və çatdır','Səviyyə 3: maneələrdən yayın','Məqsəd: mavi nöqtəyə get, çəngəli qaldır və endir','Məqsəd: paleti götür və yaşıl yerə çatdır','Məqsəd: uzun yolu təhlükəsiz bitir','Əvvəlki dərsi tamamla','Təhlükəsizlik: sürməzdən əvvəl çəngəli endir'],
 ru:['Управление погрузчиком','Реальные задания','Школа вождения','К синей точке погрузки','Опустить вилы и взять','Довезти груз до зелёной точки','Опустить вилы и доставить','Передать автоматике','Нет доступных заданий. Примите груз или закажите запчасти.','Взять задание','Обучение не изменяет запасы, деньги и XP компании.','Закрыть','Вилы вверх','Вилы вниз','Взять','Доставить','Начать урок','Препятствие: стена, техника, палета или вилы','Задание выполнено','Урок пройден','Подсказки новичку','Держите вилы низко. Синий: загрузка, зелёный: доставка.','Урок недоступен во время работы.','Продолжить работу','Стрелки или WASD','Нет свободного погрузчика или маршрута','Урок закрыт','Уровень','Рекорд','Прогресс','Высота вил','С грузом','Пустой','Продолжить автоматически','Сенсорные кнопки','Следующий шаг','Опустите вилы перед доставкой','Открыть погрузчик','Загрузка…','Освободить заказ','Уроки: управление → подбор → безопасная доставка','Уровень 1: езда, вилы вверх/вниз','Уровень 2: забрать и доставить','Уровень 3: объехать препятствия','Цель: синяя точка, поднять и опустить вилы','Цель: забрать палету и доставить на зелёную','Цель: закончить длинный путь без столкновений','Сначала завершите предыдущий урок','Безопасность: опустите вилы до движения']};
const ROUTE252={
 en:['Route guidance','No safe native route','Steer left','Steer right','Continue straight','Slow down near target','Precision aligned — ready to handle','Stop at the marker and lower forks','Nearby traffic: proceed carefully','Lower forks before driving','Tight turn: brake, then steer','Pickup','Drop-off','Route shown is guidance only — you drive','Remaining','tiles','Route hidden','Route visible'],
 de:['Routenhilfe','Keine sichere Route','Links lenken','Rechts lenken','Geradeaus','Am Ziel abbremsen','Präzise ausgerichtet','An Markierung anhalten, Gabeln senken','Verkehr in der Nähe','Gabeln vor Fahrt senken','Enge Kurve: bremsen, dann lenken','Abholung','Ablage','Route ist nur eine Hilfe — selbst fahren','Entfernung','Felder','Route ausgeblendet','Route sichtbar'],
 pl:['Nawigacja','Brak bezpiecznej trasy','Skręć w lewo','Skręć w prawo','Jedź prosto','Zwolnij przy celu','Prawidłowe ustawienie','Zatrzymaj się i opuść widły','Ruch w pobliżu','Opuść widły przed jazdą','Ciasny zakręt: hamuj i skręcaj','Odbiór','Dostawa','Trasa tylko pomaga — kierujesz sam','Pozostało','pól','Trasa ukryta','Trasa widoczna'],
 az:['Marşrut köməyi','Təhlükəsiz marşrut yoxdur','Sola dön','Sağa dön','Düz get','Hədəfdə yavaşla','Dəqiq düzülüş hazırdır','Nöqtədə dayan, çəngəli endir','Yaxında nəqliyyat var','Sürməzdən əvvəl çəngəli endir','Dar döngə: əyləclə, sonra dön','Götürmə','Çatdırma','Marşrut yalnız köməkdir — özün sür','Qalan','xana','Marşrut gizlidir','Marşrut görünür'],
 ru:['Подсказки маршрута','Нет безопасного маршрута','Руль влево','Руль вправо','Прямо','Замедлитесь у цели','Точное положение достигнуто','Остановитесь у метки и опустите вилы','Рядом транспорт','Опустите вилы перед движением','Узкий поворот: тормозите и поворачивайте','Погрузка','Разгрузка','Маршрут лишь подсказывает — ведите сами','Осталось','клеток','Маршрут скрыт','Маршрут виден']};
// v2.5.3: clearance and dynamic-obstacle diagnostics in all five languages.
const ROUTE253={
 en:['Replanning around changing traffic','Temporarily blocked by warehouse traffic','Not enough body clearance — reverse slowly','Turning radius too tight — use a wider approach','Route clear · keep forks low','Route recalculated','Turn slowly; pallet needs extra clearance','Do not force the aisle — stop and reposition','Live obstacle avoidance · guidance only'],
 de:['Route wegen Verkehr neu berechnet','Durch Hallenverkehr vorübergehend blockiert','Zu wenig Platz — langsam zurücksetzen','Wenderadius zu groß — breitere Anfahrt wählen','Route frei · Gabeln niedrig halten','Route neu berechnet','Langsam wenden: Palette braucht mehr Platz','Nicht erzwingen — anhalten und neu positionieren','Dynamische Hindernisse · nur Hinweise'],
 pl:['Nowa trasa z powodu ruchu','Tymczasowa blokada przez ruch w magazynie','Za mało miejsca — cofnij powoli','Zbyt ciasny skręt — wybierz szerszy dojazd','Trasa wolna · trzymaj widły nisko','Trasa przeliczona','Skręcaj powoli: paleta wymaga miejsca','Zatrzymaj i zmień pozycję','Ruchome przeszkody · tylko wskazówki'],
 az:['Hərəkətə görə marşrut yenilənir','Anbar nəqliyyatı yolu müvəqqəti bağlayıb','Yer dar — yavaşca geri çəkil','Dönmə radiusu çatmır — geniş yol seç','Yol açıqdır · çəngəli aşağı saxla','Marşrut yeniləndi','Yüklə yavaş dön — əlavə yer lazımdır','Dayan və yeni mövqe seç','Hərəkətli maneələr · yalnız göstəriş'],
 ru:['Маршрут перестраивается из-за движения','Путь временно закрыт транспортом','Не хватает места — медленно сдайте назад','Радиус поворота велик — выберите широкий проезд','Путь свободен · держите вилы низко','Маршрут обновлён','С грузом поворачивайте медленно','Остановитесь и измените положение','Динамические препятствия · только подсказки']
};
// Fork alignment and mobile fine-positioning messages. Existing translations
// remain untouched; these are shown only for the new physical controls.
const PRECISION254={
 en:['Fork-entry alignment','Aligned — safe to handle','Brake to a stop','Lower forks for handling','Drive onto the target marker','Align the fork entry angle','Center the tines on the pallet','Adjust fork insertion depth','Turn slightly left','Turn slightly right','Keep heading','Load center','Angle error','Side offset','Fork depth','Creep forward','Creep reverse','Guidance only — you drive','Precision on','Tile-compatible mode'],
 de:['Gabelausrichtung','Ausgerichtet — bereit','Bis zum Stillstand bremsen','Gabeln zum Handling senken','Zur Zielmarkierung fahren','Gabelwinkel ausrichten','Gabeln mittig an Palette setzen','Eintauchtiefe anpassen','Etwas links lenken','Etwas rechts lenken','Gerade halten','Lastschwerpunkt','Winkelfehler','Seitlicher Versatz','Gabeleintauchen','Langsam vor','Langsam zurück','Nur Hinweise — du steuerst','Präzision aktiv','Kachel-Kompatibilität'],
 pl:['Ustawienie wideł','Wyrównano — gotowe','Zahamuj do zera','Opuść widły','Podjedź do znacznika','Wyrównaj kąt wideł','Wyśrodkuj widły na palecie','Popraw głębokość wsunięcia','Skręć lekko w lewo','Skręć lekko w prawo','Utrzymaj kierunek','Środek ciężkości','Błąd kąta','Przesunięcie boczne','Głębokość wideł','Powoli naprzód','Powoli wstecz','Tylko wskazówki — kierujesz sam','Precyzja włączona','Tryb zgodności'],
 az:['Çəngəl uyğunluğu','Düzgün düzülüb — hazırdır','Tam dayanmaq üçün əyləclə','Yük üçün çəngəli endir','Hədəf nöqtəsinə sür','Çəngəlin giriş bucağını düzəlt','Çəngəli paletin ortasına gətir','Giriş dərinliyini düzəlt','Azca sola dön','Azca sağa dön','Düz saxla','Yük mərkəzi','Bucaq xətası','Yan fərq','Çəngəl dərinliyi','Yavaş irəli','Yavaş geri','Yalnız bələdçidir — özün sür','Dəqiqlik aktivdir','Köhnə xana rejimi'],
 ru:['Точное положение вил','Выровнено — можно работать','Полностью затормозите','Опустите вилы','Подъедьте к метке','Выровняйте угол вил','Выровняйте вилы по центру','Исправьте глубину захода','Немного влево','Немного вправо','Держите прямо','Центр груза','Ошибка угла','Боковое смещение','Глубина вил','Медленно вперёд','Медленно назад','Только подсказки — ведите сами','Точная настройка','Совместимый режим']
};
// Separate new messages avoid changing the original 1–3 course/save IDs.
const ACADEMY255={
 en:['Precision Training Academy','Precision Pickup','Reverse & Recover','Load Center Challenge','Precision Safety Exam','Align forks and pick up; deliver to green','Reverse at least 0.7 tiles, pick up and deliver','Center cargo to at least 86% before pickup','Reverse safely, center cargo to 82%, then deliver','Forks must enter from the highlighted side','Reverse first, forks low','Fork angle: turn toward target','Center forks: make a small sideways adjustment','Insertion depth: creep toward marker','Release throttle and brake fully','Lower forks to handle cargo','High load center needed: adjust position','Ready to pick up','Ready to unload','Safe recovery: reverse gently or reposition','Obstacle: stop, brake and choose open space','Time','Mistakes','Reverse distance','Center','Estimated score','Practice only — no inventory, cash or XP','Start','Best','Completed','Locked','Micro-adjust (tap)','Forward','Backward','Shift left','Shift right','Rotate left','Rotate right','Retry exercise','Score','stars','Continue with next course','Open training to learn precise pallet handling','Use hold-to-drive or micro-adjust buttons; no automatic movement','Forks raised too high — lower before driving','Practice finished','No active cargo may be claimed during training'],
 de:['Präzisionstraining','Präzises Aufnehmen','Rückwärts und retten','Lastschwerpunkt','Sicherheitsprüfung','Gabeln ausrichten, aufnehmen und grün abliefern','Mindestens 0,7 Felder rückwärts, aufnehmen, abliefern','Last auf mindestens 86 % zentrieren','Sicher rückwärts, 82 % zentrieren, abliefern','Gabeln an markierter Seite einführen','Zuerst rückwärts, Gabeln unten','Gabelwinkel zum Ziel korrigieren','Gabeln seitlich fein ausrichten','Eintauchtiefe: vorsichtig vorfahren','Gas loslassen und ganz bremsen','Gabeln zum Handhaben senken','Lastschwerpunkt korrigieren','Bereit zur Aufnahme','Bereit zur Ablage','Sicher zurücksetzen oder neu positionieren','Hindernis: stoppen und Weg suchen','Zeit','Fehler','Rückwärtsstrecke','Zentrierung','Vorläufige Punkte','Nur Training — kein Bestand, Geld oder XP','Start','Bestwert','Abgeschlossen','Gesperrt','Feinjustierung (tippen)','Vor','Zurück','Links versetzen','Rechts versetzen','Links drehen','Rechts drehen','Übung neu starten','Punkte','Sterne','Nächste Übung','Präzises Palettenhandling lernen','Tasten halten oder feinjustieren; kein Autopilot','Gabeln zu hoch — vor Fahrt senken','Übung geschafft','Keine realen Aufträge im Training'],
 pl:['Akademia precyzji','Precyzyjny odbiór','Cofanie i wyjazd','Środek ciężkości','Egzamin bezpieczeństwa','Ustaw widły, odbierz i dostarcz na zielone','Cofnij co najmniej 0,7 pola, odbierz i dostarcz','Wyśrodkuj ładunek do co najmniej 86%','Bezpiecznie cofnij, 82% środka i dostarcz','Wsuń widły od oznaczonej strony','Najpierw cofnij z opuszczonymi widłami','Skoryguj kąt wideł','Przesuń widły lekko w bok','Głębokość wsunięcia: podjedź powoli','Puść gaz i zatrzymaj się','Opuść widły przed operacją','Popraw środek ciężkości','Gotowe do podjęcia','Gotowe do oddania','Cofnij ostrożnie lub zmień pozycję','Przeszkoda: zatrzymaj się i omiń','Czas','Błędy','Droga wstecz','Środek','Wynik szacunkowy','Tylko trening — bez zapasów, pieniędzy i XP','Start','Rekord','Ukończono','Zablokowano','Drobna korekta (dotknij)','Przód','Tył','Przesuń w lewo','Przesuń w prawo','Obrót w lewo','Obrót w prawo','Powtórz ćwiczenie','Wynik','gwiazdki','Następna lekcja','Nauka dokładnej obsługi palet','Przytrzymaj jazdę lub koryguj; bez autopilota','Widły za wysoko — opuść','Ćwiczenie ukończone','Trening nie przejmuje zadań firmowych'],
 az:['Dəqiq idarəetmə akademiyası','Dəqiq götürmə','Geriyə sür və bərpa et','Yük mərkəzi sınağı','Təhlükəsizlik imtahanı','Çəngəli düzəlt, götür və yaşıl nöqtəyə apar','Ən az 0.7 xana geri get, yükü götür və çatdır','Yükü ən az 86% mərkəzləşdir','Təhlükəsiz geri get, 82% mərkəzləşdir, çatdır','Çəngəli göstərilən tərəfdən daxil et','Əvvəl çəngəl aşağı ikən geriyə sür','Çəngəl bucağını düzəlt','Çəngəli yandan azca dəyiş','Giriş dərinliyi: yavaş irəlilə','Qazı burax və tam dayan','Yük üçün çəngəli endir','Yük mərkəzini düzəlt','Götürməyə hazırsan','Çatdırmağa hazırsan','Yavaş geri çəkil və ya yerini düzəlt','Maneə: dayan və açıq yol seç','Vaxt','Səhvlər','Geri məsafə','Mərkəz','Təxmini bal','Yalnız təlim — stok, pul və XP dəyişmir','Başla','Ən yaxşı','Tamamlandı','Bağlıdır','Xırda düzəliş (toxun)','İrəli','Geri','Sola sürüşdür','Sağa sürüşdür','Sola çevir','Sağa çevir','Dərsi yenidən başlat','Bal','ulduz','Növbəti dərsə keç','Paletlə dəqiq işləməyi öyrən','Düymələri basılı saxla və ya azca düzəlt; avtopilot yoxdur','Çəngəl yuxarıdadır — endir','Dərs bitdi','Təlim zamanı real yük tapşırığı olmur'],
 ru:['Академия точности','Точный захват','Задний ход и выход','Центр груза','Экзамен безопасности','Выровняйте вилы, возьмите и доставьте на зелёную метку','Сдайте назад на 0,7 клетки, затем возьмите и доставьте','Выровняйте центр груза не ниже 86%','Безопасный задний ход, центр 82%, доставка','Вводите вилы с отмеченной стороны','Сначала сдайте назад с опущенными вилами','Исправьте угол вил','Сдвиньте вилы немного вбок','Глубина захода: медленно подайте вперёд','Отпустите газ и остановитесь','Опустите вилы для работы','Исправьте центр груза','Готово к подъёму','Готово к разгрузке','Медленно сдайте назад или смените позицию','Препятствие: остановитесь и объедьте','Время','Ошибки','Дистанция назад','Центр','Предварительный балл','Только обучение — без запасов, денег и XP','Начать','Рекорд','Пройдено','Закрыто','Точная настройка (нажать)','Вперёд','Назад','Сдвиг влево','Сдвиг вправо','Повернуть влево','Повернуть вправо','Повторить упражнение','Баллы','звёзды','Следующий урок','Учитесь точно работать с палетами','Держите кнопку или подправьте; без автопилота','Вилы слишком высоко — опустите','Урок завершён','Реальные задания недоступны в обучении']
};
const a255=i=>(ACADEMY255[lang()]||ACADEMY255.en)[i];
function academyTitle(level){return a255(level-3);}
const p254=i=>(PRECISION254[lang()]||PRECISION254.en)[i];
const r253=i=>(ROUTE253[lang()]||ROUTE253.en)[i];
let routeVisible252=true;
const r252=i=>(ROUTE252[lang()]||ROUTE252.en)[i];
const lang=()=>window.DocklineI18n?.getLanguage?.()||'en';const t=i=>(L[lang()]||L.en)[i];
// v2.5.1: every new player-facing control is localized independently so the
// already shipped 2.5.0 tutorial translations and saved lesson IDs stay intact.
const T251={
 en:['Driving controls','Forward','Reverse','Steer left','Steer right','Brake','Assist ON','Assist OFF','Speed','Load stability','Collision: stop and steer around the obstacle','Lower forks before moving','Loaded turn: reduce steering and speed','Precise pickup: stop over the blue marker','Precise delivery: stop over the green marker','Drive slowly, steer gently and release the controls to brake','Hold buttons to drive. WASD/arrows: forward, reverse and steer. Space: brake.','Speed capped while carrying cargo','Low-speed assist slows loaded turns but never drives automatically','Stop before picking up or delivering','Metres travelled','Impacts','Steering','Forks raised: travel blocked'],
 de:['Fahrsteuerung','Vorwärts','Rückwärts','Links lenken','Rechts lenken','Bremsen','Hilfe AN','Hilfe AUS','Tempo','Ladungsstabilität','Kollision: anhalten und ausweichen','Vor der Fahrt Gabeln absenken','Beladene Kurve: langsamer fahren','Genau an der blauen Markierung anhalten','Genau an der grünen Markierung anhalten','Langsam fahren und sanft lenken','Tasten halten: WASD/Pfeile fahren und lenken, Leertaste bremst','Mit Ladung ist die Geschwindigkeit begrenzt','Fahrhilfe bremst Kurven, fährt aber nicht selbst','Vor Aufnahme oder Ablage anhalten','Strecke','Kollisionen','Lenkwinkel','Gabeln zu hoch: Fahrt gesperrt'],
 pl:['Sterowanie jazdą','Do przodu','Wstecz','Skręt w lewo','Skręt w prawo','Hamulec','Asysta WŁ.','Asysta WYŁ.','Prędkość','Stabilność ładunku','Kolizja: zatrzymaj i omiń przeszkodę','Opuść widły przed jazdą','Z ładunkiem zwolnij na zakręcie','Zatrzymaj się dokładnie na niebieskim znaczniku','Zatrzymaj się dokładnie na zielonym znaczniku','Jedź powoli i skręcaj łagodnie','Przytrzymaj przyciski; WASD/strzałki i spacja','Z ładunkiem prędkość jest ograniczona','Asysta zmniejsza prędkość, nie prowadzi pojazdu','Zatrzymaj przed podjęciem lub oddaniem','Droga','Uderzenia','Skręt','Widły za wysoko: jazda zablokowana'],
 az:['Sürmə idarəsi','İrəli','Geri','Sola döndər','Sağa döndər','Əyləc','Kömək AÇIQ','Kömək BAĞLI','Sürət','Yük sabitliyi','Toqquşma: dayan və maneəni dolan','Sürməzdən əvvəl çəngəli endir','Yüklə dönərkən yavaşla','Mavi nöqtənin üstündə dəqiq dayan','Yaşıl nöqtənin üstündə dəqiq dayan','Yavaş sür, sükanı yumşaq döndər','Düymələri basılı saxla; WASD/oxlar, Space əyləc','Yüklə sürət məhdudlaşdırılır','Kömək döngədə yavaşıdır, özü sürmür','Götürmə və çatdırmadan əvvəl dayan','Məsafə','Toqquşmalar','Sükan','Çəngəl yüksəkdir: hərəkət olmaz'],
 ru:['Управление','Вперёд','Назад','Руль влево','Руль вправо','Тормоз','Помощь ВКЛ','Помощь ВЫКЛ','Скорость','Устойчивость груза','Столкновение: остановитесь и объедьте','Опустите вилы перед движением','С грузом снижайте скорость в повороте','Точно остановитесь на синем маркере','Точно остановитесь на зелёном маркере','Двигайтесь медленно и плавно поворачивайте','Удерживайте кнопки: WASD/стрелки, пробел — тормоз','С грузом скорость ограничена','Помощник замедляет, но не ведёт автоматически','Остановитесь перед захватом или сдачей','Дистанция','Столкновения','Руль','Вилы подняты: движение запрещено']
};const t251=i=>(T251[lang()]||T251.en)[i];

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let visible=false,practice=null,academy=null,message='',selectedLesson=1,lastAcademyResult=null;
const board256={filter:'all',sort:'priority',selected:null};let boardPreview256=null;
const held=new Set();let prevFrame=0,uiAge=0,lastImpact=-1;
const CAM303={
 en:{camera:'Camera',follow:'Follow vehicle',full:'Full map',practice:'PRACTICE — NO COMPANY INVENTORY',live:'LIVE WAREHOUSE — NATIVE JOB'},
 de:{camera:'Kamera',follow:'Fahrzeug folgen',full:'Gesamtkarte',practice:'ÜBUNG — KEIN FIRMENBESTAND',live:'LAGER — ORIGINALAUFTRAG'},
 pl:{camera:'Kamera',follow:'Śledź pojazd',full:'Cała mapa',practice:'TRENING — BEZ ZMIAN MAGAZYNU',live:'MAGAZYN — PRAWDZIWE ZADANIE'},
 az:{camera:'Kamera',follow:'Nəqliyyatı izlə',full:'Tam xəritə',practice:'MƏŞQ — ŞİRKƏT STOKU DƏYİŞMİR',live:'ANBAR — ORİJİNAL TAPŞIRIQ'},
 ru:{camera:'Камера',follow:'Следить за машиной',full:'Вся карта',practice:'ТРЕНИРОВКА — БЕЗ СПИСАНИЯ ТОВАРА',live:'СКЛАД — РЕАЛЬНОЕ ЗАДАНИЕ'}
};
const cam303=()=>CAM303[lang()]||CAM303.en;
let cameraMode303=window.matchMedia?.('(max-width:760px)').matches?'follow':'full';
let cameraFocus303={x:0,y:0,ready:false};
function motionControls(){return {throttle:(held.has('forward')?1:held.has('creepForward')?.24:0)-(held.has('reverse')?1:held.has('creepReverse')?.24:0),steer:(held.has('right')?1:0)-(held.has('left')?1:0),brake:held.has('brake')};}
function academyStatus(){if(!academy)return;const g=Academy()?.guide(academy),node=root.querySelector('#dl255Coach');if(!g||!node)return;
 const reason=g.reason,phr=reason==='reverse'?a255(10):reason==='angle'?a255(11):reason==='lateral'?a255(12):reason==='entry'||reason==='position'?a255(13):reason==='brake'?a255(14):reason==='forks'?a255(15):reason==='center'?a255(16):reason==='ready'?(academy.carrying?a255(18):a255(17)):a255(19);
 node.dataset.ready=String(g.ready);
 node.innerHTML=`<b>${esc(phr)}</b><div class="dl255-metrics">${esc(p254(12))}: ${g.angleDeg.toFixed(0)}° / 22° · ${esc(p254(13))}: ${Math.abs(g.lateral).toFixed(2)} / .115 · ${esc(p254(14))}: ${Math.abs(g.depth).toFixed(2)} / .145</div><div class="dl255-metrics">${esc(a255(23))}: ${g.reverse.toFixed(2)} / ${g.requiredReverse.toFixed(2)} · ${esc(a255(24))}: ${g.center}% / ${g.requiredCenter}% · ${esc(a255(25))}: ${g.score}/100</div>`;
 const stats=root.querySelector('#dl255Status');if(stats)stats.textContent=`${a255(21)} ${g.elapsed.toFixed(1)}s · ${a255(22)} ${g.mistakes} · ${t251(8)} ${Math.abs(academy.drive.speed).toFixed(2)} tile/s`;
}
function liveStatus(){if(academy){academyStatus();return;}const a=N()?.active?.();if(!a||practice)return;
 const cell=root.querySelector('#dl251Readout'),hint=root.querySelector('#dl251Safety');
 if(cell)cell.textContent=`${t251(8)} ${Math.abs(a.speed||0).toFixed(2)} tile/s · ${t251(9)} ${Math.round(a.stability??100)}% · ${t251(22)} ${Math.round((a.steer||0)*100)}% · ${t251(21)} ${a.bumps||0}`;
 const alignment=N()?.alignment?.(),precision=root.querySelector('#dl254Precision');
 if(precision&&alignment){
  const correction=alignment.reason==='ready'?p254(1):alignment.reason==='brake'?p254(2):alignment.reason==='forks'?p254(3):alignment.reason==='position'?p254(4):alignment.reason==='angle'?p254(5):alignment.reason==='lateral'?p254(6):p254(7);
  precision.dataset.ready=String(!!alignment.ready);
  precision.textContent=`${p254(0)} · ${alignment.strict?p254(18):p254(19)} · ${correction} · ${p254(12)} ${alignment.angleDeg.toFixed(0)}° / 22° · ${p254(13)} ${Math.abs(alignment.lateral).toFixed(2)} / 0.115 · ${p254(14)} ${Math.abs(alignment.depth).toFixed(2)} / 0.145 · ${p254(11)} ${alignment.loadCenter}%`;
 }
 const g=N()?.guidance?.();const guide=root.querySelector('#dl252Route');
 if(guide&&g){const message=g.blocked?(g.reason==='traffic'?r253(1):g.reason==='turning'?r253(3):r253(2)):g.aligned?r252(6):g.warning==='reroute'?r253(5):g.warning==='traffic'?r252(8):g.warning==='forks'?r252(9):g.warning==='tight-turn'?r252(10):g.warning==='slow'?r252(5):g.distance<.4?r252(7):g.steer==='left'?r252(2):g.steer==='right'?r252(3):r252(4);
  guide.textContent=`${g.carrying?r252(12):r252(11)} · ${r252(14)} ${g.distance.toFixed(1)} ${r252(15)} · ${message}`;
  const details=root.querySelector('#dl253Clearance');if(details)details.textContent=g.blocked?r253(7):g.carrying?r253(6):r253(4);}
 if(hint)hint.textContent=a.safety==='obstacle'?t251(10):a.safety==='high-forks'?t251(23):a.safety==='load-sway'||a.safety==='load-off-center'?t251(12):a.carrying?t251(17):t251(15);
}
function animationFrame(timestamp){
 if(visible){const dt=Math.max(.01,Math.min(.055,(timestamp-prevFrame)/1000||.017)),a=N()?.active?.();
  if(academy){const controls=motionControls();if(controls.throttle||controls.steer||controls.brake||Math.abs(academy.drive.speed)>.006)Academy().step(academy,controls,dt);else academy.elapsed+=dt;}
  if(a&&!practice&&!academy){const controls=motionControls();if(controls.throttle||controls.steer||controls.brake||Math.abs(a.speed||0)>.006){
   const out=N().drive(controls,dt);if(out?.blocked&&a.bumps!==lastImpact){message=t251(10);lastImpact=a.bumps;}
  }
  draw();uiAge+=dt;if(uiAge>.15){uiAge=0;liveStatus();}
  }
 }
 prevFrame=timestamp;requestAnimationFrame(animationFrame);
}

// Job board interactions keep filter/selection transient; they never create a
// parallel job list or change the company. Native claim/release remains the
// only state-changing gateway. The board can refresh without losing steering.
function renderBoard256(){
 const el=root.querySelector('#dl256Board'),model=Board256(),native=N();
 if(!el||!model||!native?.board)return;
 const snapshot=native.board(),view=model.format(snapshot,board256,lang());
 if(view.selected)board256.selected=view.selected.id;
 else board256.selected=null;
 boardPreview256=view.selected?{from:view.selected.from,to:view.selected.to}:null;
 el.innerHTML=view.html;
 el.querySelectorAll('[data-board-filter]').forEach(b=>b.onclick=()=>{board256.filter=b.dataset.boardFilter;board256.selected=null;renderBoard256();draw();});
 const sorter=el.querySelector('[data-board-sort]');if(sorter)sorter.onchange=()=>{board256.sort=sorter.value;board256.selected=null;renderBoard256();draw();};
 el.querySelectorAll('[data-board-select]').forEach(b=>b.onclick=()=>{board256.selected=Number(b.dataset.boardSelect);renderBoard256();draw();});
 el.querySelector('[data-board-refresh]')?.addEventListener('click',()=>{renderBoard256();draw();});
 el.querySelectorAll('[data-board-claim]').forEach(b=>b.onclick=()=>{
  const result=N()?.claim?.(Number(b.dataset.boardClaim));
  if(result?.ok){practice=null;academy=null;held.clear();message='';}
  else message=result?.reason||t(17);
  render();
 });
 el.querySelector('[data-board-release]')?.addEventListener('click',()=>{
  held.clear();const result=N()?.release?.();
  message=result?.ok?'':result?.reason||t(17);
  render();
 });
}
const root=document.createElement('section');root.id='dl250Forklift';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.hidden=true;
const style=document.createElement('style');style.textContent=`#dl250Forklift[hidden]{display:none!important}#dl250Forklift{position:fixed;inset:3%;z-index:999999;background:#101d2b;color:#f0f5ff;border:2px solid #6b98ac;border-radius:15px;padding:16px;overflow:auto;font:14px/1.45 system-ui;box-shadow:0 0 0 100vmax #000b}#dl250Forklift button,#dl250Open{background:#24526a;color:white;border:1px solid #6b9eb5;border-radius:8px;padding:10px 13px;margin:3px;cursor:pointer;touch-action:manipulation}#dl250Forklift button:disabled{opacity:.43;cursor:not-allowed}#dl250Forklift button:hover:not(:disabled){background:#32667d}#dl250Forklift .dl250-grid{display:grid;grid-template-columns:repeat(3,minmax(74px,1fr));max-width:450px}#dl250Forklift .dl250-panel{display:grid;grid-template-columns:minmax(260px,1.35fr) minmax(245px,1fr);gap:16px}#dl250Forklift .dl250-card{background:#182f3c;padding:11px;border:1px solid #395d70;border-radius:12px;margin:10px 0}#dl250Forklift .dl250-lesson{display:flex;align-items:center;flex-wrap:wrap;gap:6px}#dl250Forklift canvas{width:100%;max-width:840px;max-height:250px;object-fit:contain;background:#172d3a;border:1px solid #5e8595;aspect-ratio:1.5;display:block;border-radius:10px}#dl250Forklift .dl250-indicator{color:#92e8d2;font-weight:650}#dl250Forklift button[data-active=true]{background:#28645b;border-color:#7fe4b9}#dl250Open{position:fixed;bottom:74px;right:12px;z-index:9000;background:#154f66}
#dl250Forklift button[data-camera303]{border:1px solid #74b3ae;background:#23515c;color:#edfff8;min-height:44px;font-weight:700}
#dl250Forklift button[data-camera303][aria-pressed="true"]{background:#246b58}
#dl250Forklift button:focus-visible{outline:3px solid #f9dc83;outline-offset:2px}
@media(max-width:760px){#dl250Forklift{inset:1.5%;padding:10px}#dl250Forklift button[data-hold]{min-height:64px;font-size:15px}#dl250Forklift button[data-camera303]{min-height:48px}}
@media(prefers-reduced-motion:reduce){#dl250Forklift button{transition:none!important;animation:none!important}}
#dl250Forklift .dl251-drive{display:grid;grid-template-columns:repeat(3,minmax(65px,1fr));gap:5px;max-width:460px}
#dl250Forklift button[data-hold]{touch-action:none;user-select:none;min-height:52px;margin:0;font-weight:650;background:#21526a;border:1px solid #558ba3}
#dl250Forklift button[data-hold]:active,#dl250Forklift button[data-pressed="true"]{background:#358d84;border-color:#8ce4c8;transform:translateY(1px)}
#dl250Forklift .dl251-readout{font-variant-numeric:tabular-nums;color:#98eee0;min-height:25px;font-weight:650}
#dl250Forklift .dl251-hint{min-height:24px;color:#cfe1ad}
#dl250Forklift button[data-assist]{border-color:#7d9c94}
#dl250Forklift .dl254-creep{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;max-width:460px;margin-top:7px}
#dl250Forklift .dl254-precision{margin:8px 0;padding:10px;border:1px solid #ad865b;border-radius:9px;color:#ffe0a4;line-height:1.65;font-variant-numeric:tabular-nums}
#dl250Forklift .dl254-precision[data-ready="true"]{color:#93edc5;border-color:#3d9174}

#dl250Forklift .dl255-coach{padding:11px;margin:8px 0;border:1px solid #d6ad77;background:#243945;border-radius:9px;color:#ffe0a4}
#dl250Forklift .dl255-coach[data-ready="true"]{border-color:#56c99c;color:#98efc5}
#dl250Forklift .dl255-metrics{font-size:12px;line-height:1.6;overflow-wrap:anywhere;margin-top:4px}
#dl250Forklift .dl255-nudge{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin:8px 0}
#dl250Forklift button[data-nudge]{min-height:48px;touch-action:manipulation;margin:0}
#dl250Forklift .dl255-progress{color:#89eac5;font-variant-numeric:tabular-nums}
#dl250Forklift .dl256-head{display:flex;align-items:center;justify-content:space-between;gap:10px}#dl250Forklift .dl256-head h3{margin:4px 0}#dl250Forklift .dl256-head button{min-width:44px;min-height:44px}#dl250Forklift .dl256-muted{color:#aec9d1;font-size:12px;margin:5px 0}#dl250Forklift .dl256-stats{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}#dl250Forklift .dl256-stats span{display:inline-flex;gap:8px;align-items:center;background:#284b56;border-radius:8px;padding:6px 10px;font-size:12px}#dl250Forklift .dl256-filters{display:flex;flex-wrap:wrap;gap:3px;margin:9px 0}#dl250Forklift button.dl256-filter{padding:6px 8px;font-size:12px;min-height:38px}#dl250Forklift button.dl256-filter[aria-pressed=true]{background:#357669;border-color:#8ae8bd}#dl250Forklift .dl256-sort{display:flex;gap:10px;align-items:center;margin:7px 0;font-size:12px}#dl250Forklift .dl256-sort select{flex:1;min-width:0;background:#102d3c;color:#e6f6f1;border:1px solid #698c9c;border-radius:8px;min-height:40px;padding:5px}#dl250Forklift .dl256-tasks{max-height:300px;overflow-y:auto;overscroll-behavior:contain}#dl250Forklift button.dl256-task{display:flex;width:100%;justify-content:space-between;align-items:center;gap:8px;text-align:left;padding:10px 8px;margin:5px 0;background:#143441;border-color:#3e6975}#dl250Forklift button.dl256-task[data-current=true]{border:2px solid #80d9b2;background:#20515a}#dl250Forklift .dl256-task span{min-width:0;overflow-wrap:anywhere}#dl250Forklift .dl256-task small{display:block;color:#c7d7dd;line-height:1.5}#dl250Forklift .dl256-tags{display:flex;align-items:flex-end;flex-direction:column;gap:3px;white-space:nowrap}#dl250Forklift .dl256-tags em{font-style:normal;font-size:11px;color:#cae9df}#dl250Forklift .dl256-tags small{font-size:11px}#dl250Forklift .dl256-ok{color:#87f0b7!important}#dl250Forklift .dl256-wait{color:#f3c795!important}#dl250Forklift .dl256-detail{background:#213d48;border:1px solid #507a86;border-radius:9px;padding:10px;margin-top:9px;font-size:12px}#dl250Forklift .dl256-detail p{margin:8px 0}#dl250Forklift button.dl256-primary{background:#2d7865;border-color:#8ae8b5;min-height:48px;width:100%;font-weight:bold}#dl250Forklift .dl256-active{border:1px solid #a1cfb1;background:#23433d;padding:10px;border-radius:9px}#dl250Forklift .dl256-active button{display:block;width:100%;min-height:44px}

@media(max-width:700px){#dl250Forklift{inset:1%;padding:9px;font-size:13px}#dl250Forklift .dl250-panel{grid-template-columns:minmax(0,1fr)}#dl250Forklift button{min-height:42px;padding:10px 8px}#dl250Forklift canvas{max-height:280px}#dl250Forklift .dl250-grid{max-width:100%}}`;
function training(){const s=Q()?.state?.();if(!s)return {completed:0,bests:{}};s.forklift250Training ||= {completed:0,bests:{}};const v=s.forklift250Training;v.bests ||= {};return v;}
function academyTraining(){const s=Q()?.siteState?.(1)||Q()?.state?.();if(!s)return {completed:0,bests:{},attempts:{}};
 s.forklift255Training ||= {completed:0,bests:{},attempts:{}};
 const v=s.forklift255Training;v.bests ||= {};v.attempts ||= {};v.completed=Math.max(0,Math.min(4,Number(v.completed)||0));return v;}
function academyStart(level){const A=Academy(),v=academyTraining();if(!A||N()?.active?.()){message=t(22);render();return;}
 if(level<4||level>7||level>v.completed+4){message=a255(30);render();return;}
 practice=null;held.clear();academy=A.start(level);lastAcademyResult=null;message='';render();}
function academyFinish(result){const v=academyTraining(),level=academy.level;
 v.completed=Math.max(v.completed,level-3);v.bests[level]=Math.max(v.bests[level]||0,result.score);v.attempts[level]=(v.attempts[level]||0)+1;
 Q()?.persist?.();lastAcademyResult={level,...result};academy=null;held.clear();
 message=`${a255(45)} · ${a255(39)} ${result.score}/100 · ${result.stars} ${a255(40)}!`;}
function finishLesson(){const level=practice.level,score=Math.max(10,100-practice.steps*2-practice.hits*10),v=training();v.completed=Math.max(v.completed,level);v.bests[level]=Math.max(v.bests[level]||0,score);Q()?.persist?.();message=`${t(19)} · ${score}/100`;practice=null;}
function lessonStart(level){if(level>=4)return academyStart(level);if(N()?.active?.()){message=t(22);render();return;}if(level>training().completed+1){message=t(47);render();return;}selectedLesson=level;practice={level,x:1,y:1,height:0,carrying:false,steps:0,hits:0,raised:false};message='';render();}
function practiceAct(name,...args){const p=practice;if(!p)return {ok:false};
 if(name==='move'){
  const [dx,dy]=args,nx=p.x+dx,ny=p.y+dy,obs=p.level===3?[[4,2],[4,3],[5,3],[5,4]]:[[4,3],[5,3]];
  if(nx<0||ny<0||nx>8||ny>6||obs.some(v=>v[0]===nx&&v[1]===ny)||p.height>1){p.hits++;return {ok:false,reason:p.height>1?t(48):t(17)};}
  p.x=nx;p.y=ny;p.steps++;
 }else if(name==='lift'){
  p.height=Math.max(0,Math.min(2,p.height+args[0]));if(p.height>0)p.raised=true;
 }else if(name==='pickup'){
  if(p.level===1||p.x!==2||p.y!==2||p.height!==0||p.carrying)return {ok:false,reason:t(4)};
  p.carrying=true;p.height=1;
 }else if(name==='drop'){
  if(p.level===1||!p.carrying||p.x!==7||p.y!==5||p.height!==0)return {ok:false,reason:t(6)};
  finishLesson();return {ok:true};
 }
 if(p.level===1&&p.x===2&&p.y===2&&p.raised&&p.height===0){finishLesson();return {ok:true};}
 return {ok:true};
}
function act(name,...args){if(academy){const result=Academy()?.action(academy,name,...args);
  if(!result?.ok){const reason=result?.reason||'position';message=reason==='reverse'?a255(10):reason==='angle'?a255(11):reason==='lateral'?a255(12):reason==='center'?a255(16):reason==='brake'?a255(14):reason==='forks'?a255(15):reason==='obstacle'?a255(20):a255(13);}
  else {message='';if(result.finished)academyFinish(result);}
  render();return;}
 const wasPractice=!!practice,result=practice?practiceAct(name,...args):N()?.[name]?.(...args);
 if(!result?.ok)message=result?.reason||t(17);else if(!(wasPractice&&!practice))message=name==='drop'?t(18):'';render();}
function draw(){const c=root.querySelector('canvas');if(!c)return;const ctx=c.getContext('2d'),s=Q()?.state?.(),a=N()?.active?.(),p=practice,ap=academy,ac=ap?Academy()?.course(ap.level):null;
 c.width===720||(c.width=720);c.height===480||(c.height=480);const w=(p||ap)?9:s?.w||26,h=(p||ap)?7:s?.h||18,u=Math.min(54,665/w,415/h),ox=(720-w*u)/2,oy=(480-h*u)/2;
 ctx.clearRect(0,0,720,480);ctx.fillStyle='#132833';ctx.fillRect(0,0,720,480);
 const cameraPos303=!p&&!ap?a?.position:null;
 const cameraOn303=cameraMode303==='follow'&&Array.isArray(cameraPos303)&&cameraPos303.length===2;
 if(cameraOn303){const cx=ox+(cameraPos303[0]+.5)*u,cy=oy+(cameraPos303[1]+.5)*u;
  if(!cameraFocus303.ready){cameraFocus303={x:cx,y:cy,ready:true};}
  else {cameraFocus303.x+=(cx-cameraFocus303.x)*.16;cameraFocus303.y+=(cy-cameraFocus303.y)*.16;}
  ctx.save();ctx.translate(360,240);ctx.scale(1.65,1.65);ctx.translate(-cameraFocus303.x,-cameraFocus303.y);
 }else cameraFocus303.ready=false;
 ctx.strokeStyle='#335464';ctx.lineWidth=.8;
 const obstacles=ap?ac.obstacles:p?(p.level===3?[[4,2],[4,3],[5,3],[5,4]]:[[4,3],[5,3]]):null;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const cell=s?.grid?.[y]?.[x],blocked=(p||ap)?obstacles.some(v=>v[0]===x&&v[1]===y):cell==='rack'||Q()?.interiorSolid?.(x,y);
  ctx.strokeRect(ox+x*u,oy+y*u,u,u);if(blocked){ctx.fillStyle='#74535b';ctx.fillRect(ox+x*u+2,oy+y*u+2,u-4,u-4);}
  if(!p&&!ap&&['inbound','forkdrop'].includes(cell)){ctx.fillStyle=cell==='inbound'?'#405b8e':'#51795e';ctx.fillRect(ox+x*u+3,oy+y*u+3,u-6,u-6);}
 }
 const pos=ap?[ap.drive.x,ap.drive.y]:p?[p.x,p.y]:a?.position,from=ap?ac.pickup:p?[2,2]:(a?.from||boardPreview256?.from),to=ap?ac.drop:p?(p.level===1?null:[7,5]):(a?.to||boardPreview256?.to);
 const dot=(at,color,r)=>{if(!at)return;ctx.fillStyle=color;ctx.beginPath();ctx.arc(ox+(at[0]+.5)*u,oy+(at[1]+.5)*u,r,0,Math.PI*2);ctx.fill();};
 if(a&&!p&&!ap&&routeVisible252){const g=N()?.guidance?.();if(g?.route?.length){
  ctx.save();ctx.strokeStyle=g.blocked?'#f49c6d':'#f5d275';ctx.lineWidth=Math.max(2,u*.085);ctx.setLineDash([Math.max(3,u*.2),Math.max(3,u*.12)]);
  ctx.beginPath();ctx.moveTo(ox+(a.position[0]+.5)*u,oy+(a.position[1]+.5)*u);
  for(const pt of g.route.slice(1)){ctx.lineTo(ox+(pt[0]+.5)*u,oy+(pt[1]+.5)*u);}ctx.stroke();ctx.restore();
  const end=g.goal;ctx.strokeStyle=g.aligned?'#6ee6a3':'#ffcf79';ctx.lineWidth=3;
  ctx.strokeRect(ox+(end[0]+.23)*u,oy+(end[1]+.23)*u,u*.54,u*.54);
  const alignment=N()?.alignment?.();if(alignment){
   const gx=ox+(alignment.goal[0]+.5)*u,gy=oy+(alignment.goal[1]+.5)*u;
   ctx.save();ctx.strokeStyle=alignment.ready?'#58edb7':'#f7bd78';ctx.lineWidth=Math.max(2,u*.065);
   for(const d of [-.12,.12]){const dx=Math.cos(alignment.desired),dy=Math.sin(alignment.desired),nx=-dy,ny=dx;
    ctx.beginPath();ctx.moveTo(gx-dx*u*.45+nx*u*d,gy-dy*u*.45+ny*u*d);
    ctx.lineTo(gx+dx*u*.4+nx*u*d,gy+dy*u*.4+ny*u*d);ctx.stroke();}
   ctx.restore();}

 }}
 if(a&&!p&&!ap){for(const other of s?.agents||[]){if(other.id===a.forkliftId)continue;
   if(!Number.isFinite(other.x)||!Number.isFinite(other.y))continue;
   const cx=ox+(other.x+.5)*u,cy=oy+(other.y+.5)*u;
   ctx.fillStyle='#f59a73';ctx.beginPath();ctx.arc(cx,cy,u*.22,0,Math.PI*2);ctx.fill();
   ctx.strokeStyle='#f5bb85';ctx.lineWidth=1.5;ctx.stroke();
  }}
 dot(from,'#5bcfff',u*.36);dot(to,'#6ee6a3',u*.36);dot(pos,'#ffd45d',u*.42);
 if(ap){const g=Academy()?.guide(ap),tg=g.target,cx=ox+(tg[0]+.5)*u,cy=oy+(tg[1]+.5)*u;
  ctx.save();ctx.strokeStyle=g.ready?'#61eeb4':'#f0b978';ctx.lineWidth=3;ctx.strokeRect(cx-u*.24,cy-u*.24,u*.48,u*.48);
  const v=Math.cos(g.desired),n=Math.sin(g.desired);for(const shift of [-.12,.12]){ctx.beginPath();ctx.moveTo(cx-v*u*.54-n*shift*u,cy-n*u*.54+v*shift*u);ctx.lineTo(cx+v*u*.43-n*shift*u,cy+n*u*.43+v*shift*u);ctx.stroke();}ctx.restore();
  const px=ox+(ap.drive.x+.5)*u,py=oy+(ap.drive.y+.5)*u;ctx.strokeStyle='#a6f0e1';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+Math.cos(ap.drive.angle)*u*.53,py+Math.sin(ap.drive.angle)*u*.53);ctx.stroke();
 }
 if(a&&!p&&!ap&&pos){const angle=Number(a.heading)||0,cx=ox+(pos[0]+.5)*u,cy=oy+(pos[1]+.5)*u;
  ctx.strokeStyle='#153a47';ctx.lineWidth=Math.max(2,u*.13);ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.cos(angle)*u*.33,cy+Math.sin(angle)*u*.33);ctx.stroke();
  ctx.strokeStyle=a.stability<70?'#f49c6d':'#9de7c8';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.cos(angle)*u*.57,cy+Math.sin(angle)*u*.57);ctx.stroke();}

 if(pos){ctx.font=`bold ${Math.max(12,u*.4)}px system-ui`;ctx.textAlign='center';ctx.fillStyle='#18303b';ctx.fillText(ap?.carrying||p?.carrying||a?.carrying?'▣':'F',ox+(pos[0]+.5)*u,oy+(pos[1]+.64)*u);}
 if(cameraOn303)ctx.restore();
 ctx.textAlign='left';ctx.fillStyle='#d3eaf3';ctx.font='bold 15px system-ui';ctx.fillText((p||ap)?cam303().practice:cam303().live,18,26);
}
function next(p,a){if(p){if(p.level===1)return t(44);return !p.carrying?(p.x===2&&p.y===2?t(4):t(3)):p.x===7&&p.y===5?t(36):t(5);}return !a?(N()?.board?.()?.ready>0?(Board256()?.locale?.(lang())?.choose||t(8)):t(8)):!a.carrying?(Math.hypot(a.position[0]-a.from[0],a.position[1]-a.from[1])<.16?t(4):t(3)):Math.hypot(a.position[0]-a.to[0],a.position[1]-a.to[1])<.16?t(36):t(5);}
function render(){if(!visible)return;held.clear();const a=N()?.active?.(),jobs=N()?.list?.()||[],v=training(),p=practice,ap=academy,av=academyTraining();
 root.hidden=false;const status=ap?`${academyTitle(ap.level)} · ${a255(21)} ${Math.round(ap.elapsed)}s · ${a255(22)} ${ap.mistakes}`:p?`${t(27)} ${p.level} · ${t(29)} ${p.steps} · ${t(30)} ${p.height}`:a?`#${a.jobId} · ${esc(a.type)} · ${t(30)} ${a.forkHeight} · ${a.carrying?t(31):t(32)}`:(N()?.board?.()?.ready>0?(Board256()?.locale?.(lang())?.choose||t(8)):t(8));
 root.innerHTML=`<header style="display:flex;justify-content:space-between;gap:6px;align-items:center"><h2 style="margin:0">🚜 ${esc(t(0))} · Dockline 3.0.5</h2><button data-cmd="close">${esc(t(11))} ✕</button></header>
 <div class="dl250-panel"><section><canvas aria-label="${esc(t(0))}"></canvas><div class="dl250-card"><div class="dl250-indicator">${esc(t(35))}: ${esc(ap?(Academy()?.guide(ap)?.ready?(ap.carrying?a255(18):a255(17)):a255(9)):next(p,a))}</div><p style="margin:6px 0">${esc(t(21))}</p><p role="status" style="color:#ffdca1">${esc(message)}</p><p>${esc(status)}</p></div>
 <h3>${esc((a&&!p)||ap?t251(0):t(34))}</h3><button type="button" data-camera303="toggle" aria-pressed="${cameraMode303==='follow'}">▣ ${esc(cam303().camera)} · ${esc(cameraMode303==='follow'?cam303().follow:cam303().full)}</button>
 ${(a&&!p)||ap?`<div class="dl251-drive"><span></span><button data-hold="forward" aria-label="${esc(t251(1))}">▲ ${esc(t251(1))}</button><span></span><button data-hold="left" aria-label="${esc(t251(3))}">↶ ${esc(t251(3))}</button><button data-hold="brake" aria-label="${esc(t251(5))}">■ ${esc(t251(5))}</button><button data-hold="right" aria-label="${esc(t251(4))}">↷ ${esc(t251(4))}</button><span></span><button data-hold="reverse" aria-label="${esc(t251(2))}">▼ ${esc(t251(2))}</button><span></span></div><div class="dl254-creep"><button data-hold="creepForward">⇡ ${esc(p254(15))}</button><button data-hold="creepReverse">⇣ ${esc(p254(16))}</button></div>
 ${ap?`<div class="dl250-card"><div class="dl255-progress" id="dl255Status"></div><div id="dl255Coach" role="status" aria-live="polite" class="dl255-coach"></div><p>${esc(a255(43))}</p><p>${esc(a255(26))}</p>
 <h4>${esc(a255(31))}</h4><div class="dl255-nudge">${['turnLeft','forward','turnRight','left','back','right'].map((key,i)=>`<button data-nudge="${key}">${esc(a255(32+i))}</button>`).join('')}</div><button data-retry255="1">↻ ${esc(a255(38))}</button></div>`:
 `<div class="dl250-card"><div id="dl251Readout" class="dl251-readout"></div><div id="dl251Safety" class="dl251-hint"></div><div id="dl252Route" role="status" class="dl251-hint"></div><div id="dl253Clearance" class="dl251-hint"></div><div id="dl254Precision" role="status" aria-live="polite" class="dl254-precision"></div><button data-route252="toggle">🧭 ${esc(r252(0))}</button><p style="margin:5px 0">${esc(r253(8))}</p><button data-assist="toggle">${esc(a.assist?t251(6):t251(7))}</button><p style="margin:5px 0">${esc(t251(16))}</p></div>`}`:
 `<div class="dl250-grid"><span></span><button data-move="0,-1" aria-label="${esc(t(24))}">↑</button><span></span><button data-move="-1,0">←</button><button data-cmd="pickup" ${!p&&!a&&!ap?'disabled':''}>${esc(t(14))}</button><button data-move="1,0">→</button><span></span><button data-move="0,1">↓</button><span></span></div>`}
 ${(a&&!p)||ap?`<button data-cmd="pickup">${esc(t(14))}</button>`:''}
 <button data-lift="1">⬆ ${esc(t(12))}</button><button data-lift="-1">⬇ ${esc(t(13))}</button><button data-cmd="drop" ${!p&&!a&&!ap?'disabled':''}>📦 ${esc(t(15))}</button>
 ${a&&!ap?`<button data-cmd="release">↪ ${esc(t(7))}</button>`:''}</section>
 <aside><div class="dl250-card" id="dl256Board" aria-label="Forklift native job board"></div>
 <div class="dl250-card"><h3>${esc(t(2))}</h3><p>${esc(t(40))}</p><p>${esc(t(10))}</p>
 ${[1,2,3].map(i=>`<div class="dl250-lesson"><button data-lesson="${i}" ${a||i>v.completed+1?'disabled':''} data-active="${p?.level===i}">${i}. ${esc(t(40+i))}</button><small>${i<=v.completed?'✓ '+(v.bests?.[i]||0)+'/100':i===v.completed+1?'▶':'🔒'}</small></div>`).join('')}
 ${p?`<p class="dl250-indicator">${esc(t(43+p.level))}</p>`:''}</div>
 <div class="dl250-card" id="dl255Academy"><h3>🎓 ${esc(a255(0))}</h3><p>${esc(a255(42))}</p><p>${esc(a255(26))}</p>
 ${[4,5,6,7].map(i=>`<div class="dl250-lesson"><button data-lesson="${i}" ${a||i>av.completed+4?'disabled':''} data-active="${ap?.level===i}">${i-3}. ${esc(academyTitle(i))}</button><small>${av.bests?.[i]?`★ ${av.bests[i]}/100`:i<=av.completed+3?'✓':i===av.completed+4?'▶': '🔒'}</small></div>`).join('')}
 ${ap?`<p class="dl250-indicator">${esc(a255(ap.level+1))}</p>`:''}
 ${lastAcademyResult?`<p role="status" class="dl255-progress">${esc(a255(39))} ${lastAcademyResult.score}/100 · ${lastAcademyResult.stars} ${esc(a255(40))}</p>`:''}
 </div><p>${esc(t(24))}</p></aside></div>`;
 root.querySelector('[data-camera303]')?.addEventListener('click',()=>{held.clear();cameraMode303=cameraMode303==='follow'?'full':'follow';cameraFocus303.ready=false;render();});
 root.querySelectorAll('[data-hold]').forEach(b=>{
  const key=b.dataset.hold;
  b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture?.(e.pointerId);}catch(_captureError){}held.add(key);b.dataset.pressed='true';});
  const release=()=>{held.delete(key);b.dataset.pressed='false';};
  b.addEventListener('pointerup',release);b.addEventListener('pointercancel',release);b.addEventListener('lostpointercapture',release);
  if(!window.PointerEvent){b.addEventListener('touchstart',e=>{e.preventDefault();held.add(key);b.dataset.pressed='true';},{passive:false});
   b.addEventListener('touchend',release);b.addEventListener('touchcancel',release);}
 });
 root.querySelectorAll('[data-nudge]').forEach(b=>b.onclick=()=>{if(!academy)return;held.clear();const result=Academy()?.nudge(academy,b.dataset.nudge);message=result?.ok?'':a255(20);render();});
 root.querySelectorAll('[data-retry255]').forEach(b=>b.onclick=()=>{if(academy)academyStart(academy.level);});
 root.querySelectorAll('[data-route252]').forEach(b=>b.onclick=()=>{routeVisible252=!routeVisible252;render();});
 root.querySelectorAll('[data-assist]').forEach(b=>b.onclick=()=>{N()?.assist?.(!N()?.assist?.().assist);render();});
 root.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>act('move',...b.dataset.move.split(',').map(Number)));
 root.querySelectorAll('[data-lift]').forEach(b=>b.onclick=()=>act('lift',Number(b.dataset.lift)));
 root.querySelectorAll('[data-claim]').forEach(b=>b.onclick=()=>{practice=null;academy=null;act('claim',Number(b.dataset.claim));});
 root.querySelectorAll('[data-lesson]').forEach(b=>b.onclick=()=>lessonStart(Number(b.dataset.lesson)));
 root.querySelectorAll('[data-cmd]').forEach(b=>b.onclick=()=>{const k=b.dataset.cmd;if(k==='close')return close();held.clear();act(k);});renderBoard256();draw();liveStatus();
}
function close(){held.clear();if(N()?.active?.()){const r=N().release();if(!r?.ok){message=r?.reason||t(17);render();return false;}}
 visible=false;practice=null;academy=null;root.hidden=true;return true;}
function open(){visible=true;held.clear();message='';render();}
function boot(){document.body.append(style,root);const b=document.createElement('button');b.id='dl250Open';b.textContent='🚜 '+t(37);b.onclick=open;document.body.append(b);
 document.addEventListener('keydown',e=>{if(!visible||e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('input,textarea,select,[contenteditable="true"]') )return;
 if(e.key==='Escape'){e.preventDefault();close();return;}
 if(e.key===' '&&e.target.closest?.('button,a,[role="button"]'))return;
 const key=e.key.toLowerCase(),live=(!!N()?.active?.()&&!practice)||!!academy;
 if(live){const mapping={arrowup:'forward',w:'forward',arrowdown:'reverse',s:'reverse',arrowleft:'left',a:'left',arrowright:'right',d:'right',' ':'brake'};
  if(mapping[key]){e.preventDefault();held.add(mapping[key]);}return;}
 const d={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],w:[0,-1],s:[0,1],a:[-1,0],d:[1,0]}[e.key];
 if(d&&!e.repeat){e.preventDefault();act('move',...d);}
 });
 document.addEventListener('keyup',e=>{const mapping={arrowup:'forward',w:'forward',arrowdown:'reverse',s:'reverse',arrowleft:'left',a:'left',arrowright:'right',d:'right',' ':'brake'};held.delete(mapping[e.key.toLowerCase()]);});
 window.addEventListener('blur',()=>{held.clear();if(academy)academy.drive.speed=0;
  if(N()?.active?.())N()?.drive?.({brake:true},.05);});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){held.clear();if(academy)academy.drive.speed=0;if(N()?.active?.()){N()?.drive?.({brake:true},.05);Q()?.persist?.();}}});
 requestAnimationFrame(animationFrame);
 setInterval(()=>{if(!visible||held.size||root.querySelector('#dl256Board')?.contains(document.activeElement))return;renderBoard256();},2700);
 document.querySelector('#languageSelect')?.addEventListener('change',()=>{b.textContent='🚜 '+t(37);if(visible)render();});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
window.DocklineForklift250={open,close,training:()=>({...training()}),held:()=>[...held],camera:()=>({mode:cameraMode303,focus:{...cameraFocus303}})};
window.DocklineForklift251=window.DocklineForklift250;
window.DocklineForklift252=window.DocklineForklift250;
window.DocklineForklift253=window.DocklineForklift250;
window.DocklineForklift254=window.DocklineForklift250;
window.DocklineForklift255={...window.DocklineForklift250,academy:()=>academy?{...academy,drive:{...academy.drive}}:null,progress:()=>({...academyTraining(),bests:{...academyTraining().bests}}),start:academyStart};
window.DocklineForklift256={...window.DocklineForklift255,board:()=>({filter:board256.filter,sort:board256.sort,selected:board256.selected}),refresh:renderBoard256};
})();

