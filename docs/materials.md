# Etap 10 — jak interpretować pomiary

## Próba kontrolna

Wybierz „Topnienie metali” i pozostaw domyślne ustawienia. W teście workera
z płaskim terenem, bez asynchronicznych aktualizacji z GPU, zegar startuje
przy 2400 K na obudowie i 293,15 K w próbkach. Moc wynosi 18,75 MW.
Odczyt co 0,1 s daje następujące wyniki.

| Próbka | Masa | Koniec topnienia |
|---|---:|---:|
| Ołów | 80 kg | ok. 2 s |
| Aluminium | 20 kg | ok. 6,5 s |
| Stal (przybliżona żelazem) | 60 kg | ok. 19,5 s |
| Wolfram | 140 kg | pozostaje stały w ciągu 45 s |

Są to wyniki demonstracji, nie prognozy dla rzeczywistego pokoju. Piec przekazuje
każdej próbce do 1/4 promieniowania obudowy, ze współczynnikiem wymiany
max(0, 1 − (T próbki / T obudowy)⁴). Po stopieniu metalu jego tor pozostaje pusty.
Zwykłe przedmioty używają powierzchni rzutu i strumienia malejącego z kwadratem
odległości. Suma pobrana w jednym kroku nie przekracza wypromieniowanej energii.
Przy nasyceniu priorytet ma wcześniejszy slot. Otoczenie odbiera ciepło z próbek
przez promieniowanie oraz konwekcję zależną od prędkości wiatru. Kontakt
z gorętszą obudową stosuje prawo Fouriera dla dwóch warstw po 1 cm.

## Jednostki i zakres danych

W [bibliotece](../src/thermodynamics/materials.ts) gęstość jest w kg/m³,
ciepło właściwe w J/(kg·K), jego nachylenie w J/(kg·K²), przewodność w W/(m·K),
temperatury w K, ciepła przemian w J/kg. Emisyjność jest bezwymiarowa. Konstruktor
przelicza rozszerzalność z µm/(m·K) na 1/K i wytrzymałość z MPa na Pa.
Typy reprezentują przykładowe materiały. Parametry zależne od stopu, powierzchni
i wilgotności są przybliżeniami. Brak danych przemiany oznacza brak jej modelu.

- Całkujemy liniowe ciepło właściwe względem 293,15 K. Powyżej pola `limit`
  ciepło właściwe pozostaje stałe. To ograniczona ekstrapolacja, szczególnie
  dla niezniszczalnego urządzenia. Aktywne cieplnie udziały masy to 8% wolframu
  i 9% stali. Powietrze reprezentuje 1,2 kg gazu. Pozostała masa daje bezwładność
  mechaniczną. Urządzenie zachowuje kształt i skład niezależnie od temperatury.
- Entalpia próbki obejmuje ciepło topnienia. Lód zaczyna w −10 °C.
  Przykładowo 1 kg wymaga 20,9 kJ do 0 °C, 333,5 kJ na stopienie i kolejnych
  83,6 kJ do 20 °C. Po stopieniu metalu jego dalsze zachowanie przejmuje
  uproszczone pole GPU. Nie śledzimy par metali. Wytrzymałość w bazie to
  parametr do dalszego modelowania. Złącza Rapiera nadal mają własne progi.
- Woda przepływa jednorazowo z wydatkiem 0,12 kg/(m²·s). Ciśnienie 50–200 kPa
  przesuwa temperaturę nasycenia według przybliżenia Clausiusa–Clapeyrona.
  Poza zakresem używamy najbliższej granicy. Ciepło parowania jest stałe.
  Pobranie ciepła ogranicza dostępna energia i masa dopływu.
- W kontakcie balonu przyjęto film 5% i impuls odpowiadający 1 s wymiany.
  Reszta spływa. Licznik wody dotyczy strumieni i rozliczonych porcji, bez
  lecących balonów i brył lodu. Dopływ = para + odpływ. Nie ma jeszcze
  kondensacji ani magazynowania kałuż. Energia ruchu, masy wyrzucone poza
  scenę i grunt są poza bilansem cieplnym urządzenia.
- Powyżej 2500 K dodatkowe pasma entalpii powietrza przybliżają pochłanianie
  energii przez dysocjację (2500–9000 K) i jonizację (10–25 tys. K).
  Przyjęto odpowiednio 30 i 95 MJ/kg. To parametry poglądowe, bez wyznaczania
  składu gazu, równowagi chemicznej i stopnia jonizacji.

## Źródła i kalibracja

- [OpenStax, Energy Basics](https://openstax.org/books/chemistry-atoms-first-2e/pages/9-1-energy-basics)
  oraz [tablice fizyczne](https://openstax.org/books/physics/pages/a-reference-tables)
  — odniesienia dla ciepła właściwego, gęstości i przemian fazowych.
- [WebElements, Pb](https://www.webelements.com/lead/thermochemistry.html)
  — dla ołowiu użyto ok. 23 kJ/kg z przeliczenia 4,77 kJ/mol.
- [NIST, woda](https://webbook.nist.gov/cgi/cbook.cgi?ID=C7732185&Mask=C0F)
  — odniesienie dla ciśnienia pary nasyconej. Krzywa w aplikacji jest uproszczona.
- [NIST, wolfram](https://webbook.nist.gov/cgi/cbook.cgi?ID=C7440337&Mask=7EF)
  — odniesienie dla zależności cieplnych od temperatury. Model nie implementuje
  pełnych wielomianów Shomate.

Nachylenia, granice liniowych przybliżeń, parametry powierzchniowe, właściwości
materiałów zbiorczych i udziały mas są założeniami demonstracji. Testy w
`tests/materials.test.ts` sprawdzają równania i jednostki, nie zastępują
pomiarów laboratoryjnych. Uruchom `npm test` w Node 24.
