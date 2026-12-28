# Niezniszczalna suszarka 3D · v1.0.0

Interaktywny eksperyment inspirowany rozdziałem 35 książki *What If?* Randalla Munroe. Etap 7 łączy piaskownicę wersji 5, scenariusze 6A–6C i narzędzia Gold Edition w jednej aplikacji Vite + TypeScript. Interfejs jest po polsku.

## Etap 16 — laboratorium

W panelu pomiarów otwórz **Laboratorium · A/B i eksport**. Zapisz pierwszy
przebieg jako A, uruchom drugi scenariusz i zapisz B. Porównaj końcowe odczyty
w tabeli lub pobierz serie w CSV albo JSON. W menu **Widok** wybierz płaszczyznę
i warstwę pola CFD dla mapy ciśnienia, Schlieren i wektorów.
[Instrukcja, skale i ograniczenia pomiarów](docs/instruments.md).

## Etap 15 — atmosfera i orbita

W **Scenariuszach** wybierz **Orbita kołowa · 400 km**, aby zobaczyć tor,
granicę dnia i nocy oraz parametry orbity. Dla wybranego zanurzenia porównaj
**Start 3D z ustawionej głębokości** i **Start historyczny z suwaka**.
[Założenia, interpretacja odczytów i wyniki testów](docs/orbit.md).

## Etap 14 — geologia i środowisko

Włącz **Syndrom chiński**, by obserwować odsłanianie warstw gruntu.
Klawisz **X** przełącza przekrój w pokoju i na ulicy. W scenariuszu
**Kontrast biomów** porównaj prędkość poziomą i prześwit nad lodem,
tajgą i górami. [Model terenu, skala i ograniczenia](docs/environment.md).

## Etap 13 — destrukcja termiczna

Uruchom **Scenariusze → Zawalenie pokoju** i obserwuj złącza oraz odłamki.
Klawisz **N** przełącza widok naprężeń. W **Piaskownicy** porównaj zmiany
kształtu stali i plastiku podczas nagrzewania.
[Mechanizm rozpadu, założenia i testy](docs/fracture.md).

## Etap 12 — ogień, dym i woda

W **Scenariuszach** uruchom **Rozgorzenie**. Porównaj moc ognia, zużycie
paliwa i ilość sadzy pod sufitem przed otwarciem drzwi i po nim.
W **Efekcie Leidenfrosta** wyłącz deszcz i obserwuj spływanie oraz parowanie
kałuż. W panelu pomiarów znajdziesz osobne odczyty pary i mgły.
[Opis eksperymentów i ograniczeń modelu](docs/fire-water.md).

## Etap 11 — lokalny przepływ powietrza

W pokoju wybierz **Ustawienia → Siatka przepływu**. Klawisz **V** pokazuje
wektory prędkości, napływ, odpływ i strumień pędu. Otwórz drzwi i porównaj
odczyty. Sonda pokazuje lokalną temperaturę gazu, różnicę ciśnienia i względne
ilości dymu oraz pary. Kolor strzałek zmienia się wraz z temperaturą.

Tryb Auto wybiera 64³ na WebGPU i 128 × 128 na WebGL. Możesz wymusić siatkę
3D do 192³. Przy braku zasobów obliczenia przechodzą na 2D.
[Opis modelu, ograniczenia i testy](docs/flow.md).

## Etap 10 — termodynamika materiałów

Wybierz **Scenariusze → Topnienie metali**. Telemetria pokazuje temperaturę
oraz udział stopionej masy. Podczas topnienia temperatura pozostaje stała,
a udział cieczy rośnie. Po zakończeniu przemiany próbka przekazuje masę do
terenu. W piaskownicy zmień odległość od suszarki, by porównać nagrzewanie.
Włącz **Zraszacz** lub rzuć balon klawiszem **B** i porównaj masę pary oraz odpływ.

Scenariusz metali zakłada piec z czterema torami promieniowania. W piaskownicy
strumień zależy od odległości, powierzchni i emisyjności. Czasy w obu trybach
będą różne. [Model, źródła, ograniczenia i wyniki kontrolne](docs/materials.md).

## Etap 9 — grafika i oświetlenie

![Suszarka w trybie kinowym podczas eksperymentu Leidenfrosta](docs/stage-9.jpg)

W pokoju przybliż suszarkę kółkiem myszy. Wirnik zatrzymuje się po wyłączeniu
mocy i podczas pauzy. Grzałka i obudowa mają osobne temperatury z etapu 8.
Aby zobaczyć odbicia, wybierz **Otoczenie → Deszcz**. W scenariuszu **Efekt
Leidenfrosta** porównaj żarzenie z odczytem obudowy. Klawisz **H** włącza
tryb kinowy z ostrością ustawioną na urządzenie, **Esc** przywraca panel.

| Ustawienie | Podłoże | Obraz |
|---|---|---|
| Niska | 2048² | Cienie PCF, uproszczona szyba, bez dodatkowych efektów ekranowych |
| Średnia | 2048² | Refrakcja, przyciemnienie styków, poświata, odbicia i światło okna |
| Wysoka | 4096² | Efekty jak wyżej, większy limit rozdzielczości obrazu i cząstek |

Automatyka wybiera profil według FPS. Tekstury parkietu, tynku i tkaniny
powstają lokalnie. Pęknięcia oraz sadza na ścianach wynikają z osłabienia
elementów. Mokra powierzchnia i odbicia są wizualnym przybliżeniem. Odbicia
korzystają z bufora głębokości, więc nie pokazują obiektów poza kadrem.
Światło okna jest całkowane wzdłuż promienia kamery przez uproszczony otwór.
Filtry FLIR, Schlieren i naprężeń omijają dodatkowe efekty ekranowe.

Barwa emisji pochodzi z próbkowania widma Plancka co 5 nm od 380 do 780 nm
i przybliżenia funkcji CIE 1931. Tablica barw obejmuje 300–20 300 K co 25 K.
Poza zakresem używane są wartości skrajne. Jasność jest kompresowana,
a ekspozycja AgX reaguje na żarzenie obudowy. Kolor na monitorze nie jest
pomiarem temperatury. Silnik fizyki i geometria kolizji pozostały bez zmian.

## Etap 8 — bilans cieplny

[Plan rozwoju do v2.0](roadmap.md) opisuje wszystkie etapy i kryteria walidacji.
W **Telemetrii** rozwiń **Bilans cieplny urządzenia i powietrza**. Zmień moc,
otwórz drzwi, włącz zraszacz i porównaj straty. Pauza zatrzymuje zegar.
Zmiana masy, reset lub wymuszenie temperatury początkowej przy starcie rozpoczynają
nowy pomiar. Sama zmiana mocy zachowuje liczniki.

Błąd [J] = dostarczona energia − zmiana energii rdzenia, obudowy i warstwy powietrza
− promieniowanie na zewnątrz − wymiana powietrza − chłodzenie wodą − kontakt i gaśnica. Liczymy go
przed zaokrągleniem do bufora telemetrii. Energię mierzymy względem 293,15 K.
Bilans nie obejmuje dynamiki Rapiera, gruntu GPU, przedmiotów ani energii lotu.

Od etapu 10 energia wynika z całki ciepła właściwego. Promieniowanie
przechwycone przez próbki jest częścią promieniowania wychodzącego. Nie należy
odejmować go drugi raz. Woda ma osobny bilans przepływowy.
Zegar workera zachowuje ułamki kroku. Po przerwie renderowania aplikacja przyjmuje
maksymalnie 100 ms na klatkę. Przyspieszenie lotu zmienia wyłącznie czas balistyki.
Testy powtarzalności dotyczą identycznego wejścia workera, bez asynchronicznych
zmian terenu.

## Uruchomienie

Użyj Node.js 24 i npm. W katalogu głównym repozytorium wykonaj

```sh
npm ci
npm run dev
```

Otwórz adres podany przez Vite. WebGPU wymaga bezpiecznego kontekstu, np. localhost lub HTTPS. Gdy przeglądarka nie udostępnia WebGPU, Three.js wybiera WebGL2. Parametr `?webgl` wymusza ten drugi tryb. Aktywny silnik, FPS i jakość widać pod wykresem.

## Pierwszy eksperyment

Wybierz **Wycieczkę**, żeby zobaczyć kolejne skale z opisami. Możesz też ustawić moc suwakiem lub kliknąć nazwę aktu.

| Akt | Zakres przy ręcznej zmianie mocy | Co obserwować |
| --- | --- | --- |
| I · Pokój | 0 W – 1,875 MW | Otwórz drzwi, włącz zraszacz i porównaj ciśnienie oraz temperaturę pod sufitem. |
| II · Ulica | 18,75 MW – 187,5 GW | Obserwuj opony, BLEVE, latarnię i krater. W scenariuszu „Syndrom chiński” pudełko o masie 4500 kg dociera do warstwy wodonośnej. |
| III · Kontynent | 1,875 TW – 187,5 TW | Porównaj skoki nad lodem, tajgą i skałą oraz kolor śladu zależny od liczby Macha. |
| IV · Orbita | 11 PW | Porównaj strzały z głębokości 5 i 90 m. Obserwuj Max-Q, moc grzania i znak energii właściwej. |

**Scenariusze** zawierają 13 gotowych eksperymentów, każdy z własnym stanem początkowym. Aby wykonać własny strzał, ustaw masę (100–5000 kg) i zanurzenie (0–446 m), następnie wybierz **Start 3D z ustawionej głębokości**. Zmiana głębokości podczas lotu wpływa na kolejny start. **Reset** przywraca pokój, 1,875 kW, 1200 kg i 90 m.

W **Piaskownicy** znajdziesz balon, lód, cztery metale, skrzynkę, kanister i gaśnicę CO₂. W **Otoczeniu** sterujesz deszczem, drzwiami, zraszaczem i hydrantem. Sonda pokazuje odczyt pod kursorem. Na wąskim ekranie otwórz **Telemetrię**, żeby wybrać jeden z sześciu wykresów. Dźwięk włącza się przyciskiem głośnika. Głośność i jakość obrazu zmienisz w ustawieniach.

| Skrót | Działanie |
| --- | --- |
| ← / → | Zmień moc o jeden z 14 stopni |
| B | Rzuć balon z wodą |
| V | Pokaż wektory wiatru |
| P | Mapa różnicy ciśnienia CFD |
| S / T | Przełącz Schlieren / FLIR Ironbow |
| N / X | Pokaż naprężenia / przekrój geologiczny |
| H / Esc | Przełącz tryb kinowy / przywróć panel |
| ? | Pokaż pomoc |
| Przeciąganie, kółko lub gest dwoma palcami | Obróć kamerę lub zmień odległość |

## Architektura i założenia

- `src/core` przechowuje stan, dobiera akt, liczy wymianę ciepła oraz obsługuje Web Audio. Opóźnienie zdarzeń zależy od odległości i temperatury powietrza. Powyżej 100 km dźwięk zanika.
- `src/gpu` używa Three.js i TSL. Dwie wymieniane tekstury 256 × 256 przechowują temperaturę, dym, głębokość krateru i masę metalu. Przepływ jest modelem 2,5D z adwekcją w zadanym polu konwekcji. Co 100 ms asynchroniczny odczyt siatki 64 × 64 aktualizuje teren w Rapierze. Jakość zmienia rozdzielczość obrazu i limit cząstek od 8 tys. do 250 tys.
- `src/workers` ładuje Rapier WASM w osobnym module. Worker przesyła transformacje brył w wymienianych buforach `Float32Array` po siedem liczb na obiekt. Krok lokalnej fizyki wynosi 8 ms i maleje do 0,5 ms przy gwałtownych zdarzeniach. Start z jeziora włącza spowolnienie 0,03×.
- `src/scenes` i `src/ui` odpowiadają za cztery sceny, efekty, sondę i HUD. Telemetria odświeża się co 100 ms niezależnie od renderowania.

To model edukacyjny. Akty I i II współdzielą świat Rapiera. W akcie III prędkość pozioma zmienia się pod wpływem ciągu, oporu i odbić. Akt IV obsługuje przestrzenny ruch RK4 oraz historyczny start pionowy z kalibracją oporu. Widok orbitalny kompresuje odległości. FLIR szacuje temperaturę pozorną powierzchni, a Schlieren pokazuje gradient gęstości gazu w przekroju. Do odczytów liczbowych służą sonda i telemetria.

## Testy i kompilacja

```sh
npm test
npm run build
npm run preview
```

Testy obejmują m.in. oba warianty lotu, złącza Rapiera, balon, topnienie metali i erupcję. Kompilacja sprawdza typy i budżet 400 000 bajtów gzip. Osobno raportuje moduł Rapiera z osadzonym WASM, pobierany przy inicjalizacji fizyki.

Po kompilacji można uruchomić testy przeglądarkowe. Skrypt sam otwiera tymczasowy serwer podglądu.

```sh
npx playwright install chromium firefox webkit
npm run test:browser
WEBGL=1 npm run test:browser
WEBGPU=1 npm run test:browser
BROWSER=firefox HEADED=1 npm run test:browser
BROWSER=webkit npm run test:browser
```

Wariant `WEBGPU=1` wymaga sprzętu i konfiguracji przeglądarki z dostępnym WebGPU. Wykryje przełączenie na WebGL2. Test sprawdza m.in. przepływ danych GPU → Rapier, przejścia między aktami, prędkość ucieczki i obsługę panelu przy szerokości 390 px. Pomiar na fizycznym telefonie i w Safari wymaga osobnej weryfikacji. Wydajność zależy od sprzętu i akceleracji graficznej.

## GitHub Pages

Źródłem publikacji w **Settings → Pages → Source** musi być **GitHub Actions**. Publikacja katalogu głównego gałęzi udostępnia źródłowy HTML bez kompilacji, a przeglądarka próbuje pobrać `/src/main.ts` i zatrzymuje się na ekranie ładowania.

[Workflow Pages](.github/workflows/deploy-pages.yml) wykonuje trzy zadania.

1. **build** uruchamia testy fizyki, kompilację i testy Chromium pod ścieżką projektu. Działa również dla pull requestów do `main`. Na serwerze CI testy używają WebGL2 i jakości Niska.
2. **deploy** publikuje przetestowany katalog `dist/` z `main`. Sprawdza źródło Pages i dostępność artefaktu przypisanego do próby kompilacji.
3. **verify** porównuje sumę SHA-256 publicznego HTML z wynikiem kompilacji. Chromium sprawdza pobieranie zasobów, start Workera, klatki symulacji oraz reakcję na zmianę mocy, pauzę i reset.

Aby przetestować działającą stronę z lokalnej instalacji Playwright, uruchom

```sh
PAGES_URL=https://adixt.github.io/indestructible-hairdryer-simulator/ npm run test:browser
```

Licencja [MIT](LICENSE).
