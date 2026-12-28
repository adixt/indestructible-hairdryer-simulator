# Niezniszczalna Suszarka 3D — droga do v2.0

Celem jest interaktywne laboratorium What If? w przeglądarce. Obraz powinien pokazywać
wynik obliczeń. Użytkownik musi móc odróżnić pomiar, założenie scenariusza i efekt
artystyczny. Niezniszczalność suszarki pozostaje założeniem fantastycznym.

## Punkt wyjścia — v1.0

Three.js i TSL obsługują WebGPU oraz WebGL2. Rapier WASM pracuje w osobnym wątku.
Obecne ograniczenia to proste bryły, podobne materiały, uproszczone światło, zadana
konwekcja na siatce 256 × 256, dym z pola 2D i cząstek, chłodzenie bez zasobu wody,
progowe uszkodzenia oraz balistyka RK4 z kalibracją oporu. FLIR koloruje jasność
obrazu, a Schlieren używa syntetycznego rozkładu gęstości. Audyt kodu nie zastępuje
benchmarku wizualnego. Zachowujemy cztery akty, 12 scenariuszy i interfejs po polsku.

## Kolejność i priorytety

| Etap | Cel wydania | Zakres | Priorytet |
|---|---|---|---|
| 8 | 1.1 | Fundamenty fizyki i diagnostyka | Krytyczny |
| 9 | 1.2 | Fotorealistyczna grafika | Bardzo wysoki |
| 10 | 1.3 | Termodynamika materiałów | Krytyczny |
| 11 | 1.4 | Przepływy CFD | Krytyczny |
| 12 | 1.5 | Ogień, dym, woda i para | Bardzo wysoki |
| 13 | 1.6 | Destrukcja | Wysoki |
| 14 | 1.7 | Geologia i środowisko | Wysoki |
| 15 | 1.8 | Atmosfera i przestrzeń kosmiczna | Wysoki |
| 16 | 1.9 | Instrumenty naukowe | Wysoki |
| 17 | 2.0 | Optymalizacja i walidacja | Krytyczny |

## 8. Fundamenty fizyki i diagnostyka

- [x] Stosować SI w bilansie (s, kg, K, W, J) i przesyłać ciśnienie w Pa.
- [x] Rozdzielić rdzeń, obudowę, lokalną warstwę powietrza i stałe tło 293,15 K.
- [x] Rozliczać dopływ, zmianę energii wewnętrznej, promieniowanie, wymianę
  powietrza i chłodzenie wodą. Pokazać resztę bilansu w telemetrii.
- [x] Uniezależnić krok workera od renderowania, zagęścić go po gwałtownym
  zdarzeniu, zachować resztę czasu i respektować pauzę.
- [x] Wykrywać niepoprawne dane i wyniki NaN i Infinity. Sprawdzić powtarzalność
  przy 30, 60 i 144 FPS dla tych samych wejść.
- [ ] Rozszerzać bilans na kolejne układy wraz z wdrażaniem modeli masy i pędu
  w etapach 10–13. Weryfikować wymianę z otoczeniem i unikać podwójnego
  naliczania strumieni na granicach modeli.

Dla pojedynczego elementu stosujemy dU/dt = P_in − P_rad − P_conv − P_cond − P_phase.
W bilansie całego układu transfery wewnętrzne się znoszą. Każdy odpływ ma odbiorcę
lub przekracza granicę układu. W pierwszej wersji granica obejmuje urządzenie
i warstwę powietrza. Teren GPU, przedmioty, reakcje chemiczne i ruch nie są jeszcze
objęte wspólnym bilansem. Zgodność księgowania energii nie potwierdza kalibracji.

## 9. Grafika i oświetlenie

**Pierwsze wdrożenie** obejmuje model suszarki, wyposażenie pokoju, materiały
proceduralne i efekty HDR. [Profile i sposób sprawdzenia](README.md#etap-9--grafika-i-oświetlenie).
Dalsza ocena fotorealizmu wymaga porównania na docelowych GPU.

Wymodelować suszarkę z wirnikiem, grzałką i przewodami oraz wyposażone mieszkanie.
Wprowadzić PBR, tekstury 2K/4K, normalne, chropowatość, metaliczność, refrakcję
szkła, mokre powierzchnie, sadzę, pęknięcia i stopiony metal. Dodać HDR, automatyczną
ekspozycję, światło od gorących powierzchni, miękkie cienie kontaktowe, ambient
occlusion, odbicia ekranowe, promienie wolumetryczne, bloom od emisji i opcjonalną
głębię ostrości w trybie kinowym.

Wyliczać emisję z temperatury, widma i emisyjności. Przy tej samej ekspozycji
porównać render z orientacyjnymi barwami ciała doskonale czarnego.

| Temperatura | Oczekiwany wygląd |
|---|---|
| 300 K | Brak widocznego żarzenia |
| 800 K | Ciemnoczerwony żar |
| 1200 K | Czerwono-pomarańczowy |
| 1800 K | Intensywnie pomarańczowy |
| 3000 K | Ciepła biel |
| 6000 K | Biel dzienna |
| 10 000 K | Niebieskawa biel |

## 10. Termodynamika materiałów

**Wdrożenie** obejmuje bibliotekę 13 materiałów, entalpię próbek i urządzenia,
bilans przepływu wody oraz zależność wrzenia od ciśnienia. Zobacz
[założenia, dane i testy](docs/materials.md). Przestrzenny transport i kondensacja
pozostają w etapach 11–12.

Zastąpić efektywne pojemności cieplne parametrami materiałów. Baza obejmie wodę,
lód, powietrze, drewno, beton, szkło, stal, aluminium, miedź, wolfram, tworzywa
i skały. Zapisać gęstość, ciepło właściwe w funkcji temperatury, przewodność,
emisyjność, temperatury i ciepła przemian, rozszerzalność oraz wytrzymałość.
Podać źródła danych i zakres stosowalności.

Zastosować prawo Fouriera, konwekcję zależną od przepływu, promieniowanie
Stefana–Boltzmanna, metodę entalpii przy topnieniu, bilans masy i energii przy
parowaniu oraz krzywą wrzenia zależną od warunków. Dla skrajnych temperatur
oznaczyć przybliżenia dysocjacji i jonizacji. Sprawdzić schładzanie i topnienie
na przypadkach z rozwiązaniem analitycznym.

## 11. Przepływy CFD

Lokalne pole prędkości i ciśnienia wokół źródła ma przenosić ciepło, wilgoć i dym.
Uwzględnić nadmuch, wypór, konwekcję naturalną, wiry, ściany, drzwi, okna,
wymianę z otoczeniem oraz siły na przedmiotach. Sprawdzać przepływ masy i pędu
przez granice. Dla małych liczb Macha użyć modelu niskomachowego. Przy szybkich
zmianach ciśnienia i przepływie naddźwiękowym wybrać model ściśliwy lub oznaczyć
przybliżenie. Obliczenia 3D prowadzić lokalnie w shaderach obliczeniowych WebGPU.

| Profil obliczeń | Siatka | Platforma docelowa |
|---|---|---|
| Niski | 128 × 128, 2D | Telefony i tryb zgodności |
| Średni | 64³ | Laptopy |
| Wysoki | 96³ | Komputery gamingowe |
| Ultra | 128³ | Wydajne GPU |
| Eksperymentalny | 192³ | Badanie zbieżności |

Wdrożono profile 2D i 3D oraz odczyty sondy i strumieni pod klawiszem V.
[Metoda i walidacja](docs/flow.md) opisują ograniczenia przybliżenia
niskomachowego i warunków brzegowych.

## 12. Ogień, dym i woda

- Powiązać spalanie z temperaturą, paliwem i tlenem. Modelować pirolizę,
  zwęglanie, sadzę, przekazywanie ciepła i wygasanie po wyczerpaniu paliwa.
- Renderować dym wolumetrycznie metodą ray marching. Powiązać rozpraszanie,
  pochłanianie i widoczność z gęstością. Sprawdzić gromadzenie pod sufitem
  oraz odpływ przez otwory.
- Dodać krople, rozpryski, kałuże, spływanie, parowanie ograniczone energią
  i masą wody, kondensację oraz efekt Leidenfrosta. Odróżnić niewidoczną parę
  wodną od widocznej mgły. Rozliczać zasoby cieczy, pary i odpływów.

Wdrożono model spalania, wolumetryczny dym i mgłę oraz bilans wody.
[Opis założeń i kontroli](docs/fire-water.md) obejmuje również uproszczenia
dwustrefowego modelu dymu i spływu po posadzce.

## 13. Destrukcja

Połączyć Rapier z naprężeniami termicznymi, degradacją złączy i proceduralnym
podziałem geometrii. Testować zachowanie masy i pędu fragmentów przy rozpadzie.

| Materiał | Reakcja |
|---|---|
| Drewno | Wysychanie, piroliza, zwęglenie |
| Szkło | Naprężenia i pękanie |
| Beton | Pękanie i odpryski |
| Stal | Rozszerzanie, osłabienie i deformacja |
| Aluminium | Nagrzewanie i topnienie |
| Plastik | Mięknięcie, odkształcenie i rozkład |
| Lód | Topnienie, parowanie i chłodzenie |

Wdrożono degradację złączy, podział brył w Rapier i deformację próbek.
[Model i testy](docs/fracture.md) opisują zachowanie masy, pędu i momentu pędu.

## 14–15. Cztery akty i zmiana skali

1. **Pokój.** Pierwszy demonstrator. Parkiet, tynk, meble, szyby z odbiciami,
   szczegółowa obudowa, falowanie powietrza, dym pod sufitem, postępujące
   uszkodzenia i przekrój temperatury wewnątrz obiektów.
2. **Ulica.** Asfalt, chodniki, budynki, pojazdy z różnymi materiałami, deformacja
   gruntu, topnienie i przepływ materiałów, deszcz, instalacje wodne i światło
   rozgrzanych powierzchni. Zachować stan podczas przejścia z pokoju.
3. **Kontynent.** Proceduralne poziomy szczegółowości, morza, lasy, góry,
   lodowce, warstwy geologiczne, krzywizna Ziemi, chmury i fale ciśnienia.
   Zastąpić stałe 1500 m/s poziomym równaniem ruchu.
4. **Orbita.** Rozpraszanie Rayleigha i Miego, zakrzywiona atmosfera, cienie chmur,
   światła miast i granica dnia i nocy. Uwzględnić gęstość, opór, nagrzewanie
   aerodynamiczne, emisję zjonizowanego gazu, zmienną grawitację, tor przestrzenny
   i parametry orbitalne. Zachować historyczny tryb z kalibracją powierzchni oporu.
   Nowy model oceniać niezależnie od wyniku prototypu dla 5 i 90 m.

Etap 14 obejmuje lokalny przekrój termiczny i geologiczny, otoczenie ulicy
oraz teren i ruch w akcie kontynentalnym. [Opis modelu i uproszczeń](docs/environment.md).
Etap 15 wprowadza przestrzenny lot RK4, grzanie aerodynamiczne, parametry
orbitalne i warstwy atmosferyczne. Zachowano scenariusze historyczne.
[Porównanie modeli i kontrola orbity kołowej](docs/orbit.md).

## 16. Instrumenty naukowe

Etap 16 wdraża termowizję opartą na temperaturze i emisyjności, Schlieren
z gradientu gęstości oraz mapy ciśnienia i naprężeń. Przekroje pola 3D i wektory
korzystają z wybranej warstwy. Laboratorium udostępnia spektrometr, porównanie
A/B oraz eksport CSV i JSON. Bilans pokazuje sumy i względny błąd domknięcia.

Test obrazu potwierdza niezależność FLIR od światła i ekspozycji w WebGL2
i WebGPU oraz reakcję na zmianę temperatury.
[Obsługa, założenia fizyczne i testy](docs/instruments.md).

## Architektura docelowa

Migrować moduły stopniowo, zachowując istniejące scenariusze i testy.

| Katalog | Odpowiedzialność i planowane moduły |
|---|---|
| src/core | simulationClock, thermalSystem, energyLedger, units, physicalConstants |
| src/thermodynamics | materialDatabase, conduction, convection, radiation, phaseTransitions, combustion |
| src/fluids | fluidSolver3D, advection, pressureSolver, buoyancy, boundaryConditions |
| src/rendering | pbrMaterials, volumetricSmoke, thermalEmission, atmosphere, heatDistortion, postProcessing |
| src/destruction | thermalStress, fracture, deformation |
| src/science | thermalCamera, schlieren, energyBalance, measurementProbe |
| src/workers, src/scenes, src/ui | Integracja fizyki, cztery widoki, telemetria i sterowanie |

## 17. Wydajność i walidacja

Skalować szczegółowość grafiki automatycznie. Profil obliczeń wybierać osobno,
aby spadek FPS nie zmieniał fizyki. Poniższe wartości są celami do pomiaru.

| Grafika | Rozdzielczość | FPS |
|---|---|---|
| Mobile | 720p | 30 |
| Medium | 1080p | 45–60 |
| High | 1080p | 60 |
| Ultra | 1440p | 60 |
| Cinematic | 4K | 30 |
| Scientific | Adaptacyjna | Zależnie od dokładności |

| Eksperyment referencyjny | Cel |
|---|---|
| Energia w układzie zamkniętym | Błąd < 1% |
| Zachowanie masy wody | Błąd < 0,5% |
| Chłodzenie Newtona | Błąd < 2% |
| Promieniowanie cieplne | Błąd < 1% |
| Kontrolowane topnienie lodu | Błąd < 3% |
| Ruch w próżni | Błąd < 0,1% |
| Zmiana FPS przy stałym czasie symulacji | Różnica < 1% |
| Długi eksperyment | Brak NaN i Infinity |

Wyniki kontrolowane nie określają dokładności przy ekstremalnych mocach.
Raportować sprzęt, backend, krok, siatkę, warunki początkowe i miarę błędu.

## Pierwszy demonstrator — Realistic Thermal Chamber

Przekrojowy cel rozpoczynający się w etapie 8. Przed przeniesieniem efektów
na ulicę, kontynent i orbitę potwierdzić działanie w pokoju.

- [ ] Szczegółowa suszarka i fotorealistyczne materiały.
- [ ] Dynamiczne cienie, HDR i emisja zależna od temperatury.
- [x] Bilans cieplny rdzenia, obudowy i warstwy powietrza.
- [ ] Przewodzenie między obiektami i konwekcja 3D.
- [ ] Wolumetryczny dym i fizyczne parowanie wody.
- [ ] Termowizja temperaturowa i falowanie powietrza z pola gęstości.
- [ ] Pełny zestaw automatycznych testów fizycznych i porównań obrazu.

## Szacunek prac

Dla jednego doświadczonego programisty, w tygodniach, przy edukacyjnym modelu
interaktywnym. To orientacyjna pracochłonność, bez gwarancji terminów.

| Faza | Tygodnie |
|---|---|
| Fundamenty i diagnostyka | 1–2 |
| Grafika i światło | 3–5 |
| Termodynamika materiałów | 3–5 |
| CFD i przepływy GPU | 5–9 |
| Ogień, dym i woda | 3–5 |
| Destrukcja | 3–5 |
| Geologia i atmosfera | 4–7 |
| Instrumenty naukowe | 2–3 |
| Optymalizacja i walidacja | 3–5 |
| **Razem** | **27–46** |
