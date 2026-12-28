# Laboratorium i instrumenty naukowe

## Jak porównać dwa eksperymenty

1. Uruchom scenariusz **Rozgorzenie**. Zatrzymaj symulację w wybranej chwili.
2. W panelu pomiarów otwórz **Laboratorium · A/B i eksport** i kliknij **Zapisz A**.
3. Uruchom ten sam scenariusz ponownie, otwórz drzwi i zatrzymaj symulację po podobnym czasie. Kliknij **Zapisz B**.
4. Sprawdź w tabeli czasy obu pomiarów przed porównaniem temperatur i ciśnienia. Do analizy w tej samej chwili wybierz w eksporcie wiersze o zbliżonym `time_s`.

Każda kolumna pokazuje ostatni odczyt zapisanej serii. Zapis pod tą samą literą
zastępuje poprzedni. Reset i nowy scenariusz rozpoczynają nową serię bieżącą.
A i B pozostają w pamięci do odświeżenia strony. Samo przesunięcie suwaka mocy
w pokoju pozwala obserwować zmianę w jednej serii.

HUD próbuje odczytać dane co 100 ms. Przechowuje do 3600 ostatnich próbek
o różnych czasach symulacji na serię. Pauza aktualizuje ostatni wiersz.
JSON zawiera tablice `current` i zapisane `A`, `B`. CSV oznacza je kolumną
`run` i używa przecinka jako separatora oraz kropki dziesiętnej. Eksport obejmuje
telemetrię, nastawy i pojedynczy punkt widma dla każdej próbki. Pole
`flow_profile` to wybrany profil (0 oznacza automat). Ciśnienie `pressure_Pa`
jest ciśnieniem bezwzględnym pokoju. Pełne siatki CFD nie są zapisywane.

## Co pokazują widoki

| Klawisz | Interpretacja |
| --- | --- |
| T | FLIR pokazuje temperaturę pozorną. Fiolet odpowiada 20 °C, jasny żółty 1500 °C i więcej. Dokładny odczyt obudowy pozostaje dostępny po nasyceniu skali. |
| P | Lokalna różnica ciśnienia CFD w Pa. Niebieski oznacza wartości ujemne, pomarańczowy dodatnie. |
| S | Schlieren pokazuje poziomą pochodną gęstości w kg/m⁴. Ciemny oznacza spadek, jasny wzrost, szary brak zmiany. |
| V | Strzałki pokazują kierunek prędkości. Długość rośnie z pierwiastkiem z prędkości do limitu graficznego. Przed nadejściem danych obowiązuje przybliżenie analityczne. |
| N | Błękit oznacza zerowe naprężenie, czerwień maksimum wśród części konstrukcji. Czerwone odłamki oznaczają zniszczenie. |
| X | Przekrój geologiczny i rozkład temperatury w obudowie. |

W aktach I i II wybierz **Widok** i przekrój XZ, XY lub ZY. Suwak wybiera
jedną z 16 warstw zredukowanego pola 3D. W trybie 2D obowiązuje XZ na wysokości
1,4 m niezależnie od nastaw. Skala P i S jest symetryczna i zmienia się z maksimum
wartości bezwzględnej w przekroju. Przy porównywaniu klatek sprawdź zakres w HUD.

Gęstość gazu szacujemy jako `(101300 + Δp) / (287,05 · T)` w SI.
Różnice centralne wzdłuż X (dla ZY wzdłuż Z) przechodzą na jednostronne
na brzegu. To przekrój lokalny bez całkowania wzdłuż drogi optycznej.

## Termowizja i spektrometr

Model szarej powierzchni uwzględnia odbicie otoczenia o temperaturze 293,15 K.
Temperatura pozorna to pierwiastek czwartego stopnia z
`ε · T⁴ + (1 − ε) · 293,15⁴`. Emisyjność pochodzi z materiału.
Osobna scena używa uproszczonej geometrii obudowy, próbek, zachowanych części
konstrukcji i siatki terenu. Pomija dekoracje, odłamki i dach. Poza sceną
lokalną pokazuje tylko obudowę. Model obejmuje całe widmo i pomija pochłanianie
w atmosferze oraz charakterystykę konkretnego detektora.

Spektrometr obudowy pokazuje rozkład Plancka pomnożony przez emisyjność stali.
Oś pozioma jest logarytmiczna od 1 do 100 000 nm. Tło wyróżnia pasmo 380–780 nm.
Krzywa jest skalowana do maksimum w oknie. Suwak podaje wartość bezwzględną
w W/(m²·µm), a λmax wynika z prawa Wiena.

## Bilans energii i kontrola

Dopływy obejmują zasilanie, spalanie i grzanie aerodynamiczne. Odpływy obejmują
promieniowanie, wentylację, wodę i kontakt. Energia przechwycona z promieniowania
jest już rozliczona. Błąd względny to moduł reszty podzielony przez największą
z wartości 1 J, modułu dopływów, modułu odpływów i modułu zmiany energii.
Zmiana masy rozpoczyna nowy przedział bilansu.

- `npm test` sprawdza m.in. całkę widma, maksimum Wiena, geometrię przekrojów i bilans.
- `npm run build` i następnie `npm run test:browser` sprawdzają też pliki CSV i JSON pobierane z aplikacji.
- `WEBGL=1 node tests/infrared.mjs` oraz `node tests/infrared.mjs` porównują obrazy w Chromium. Drugi wariant wymaga dostępnego WebGPU do kontroli tej ścieżki. Test wypisuje użyty backend.
