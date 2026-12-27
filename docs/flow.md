# Lokalny przepływ powietrza

W aktach Pokój i Ulica obliczenia obejmują stały obszar 6 × 3,2 × 6 m
wokół początkowej pozycji urządzenia. Źródło podąża za położeniem i obrotem
dyszy. Poza siatką przedmioty korzystają z wcześniejszego modelu wiatru.

## Obliczenia

Oddzielny worker wykonuje kroki po 1/30 s. W jednym zleceniu nadrabia
najwyżej trzy kroki, pomijając starsze zaległości. Przy wolnym GPU przepływ
może więc pozostawać w tyle za fizyką. Zmiana profilu rozpoczyna obliczenia
pola od zera. Siatki 3D zajmują około 15, 51, 120 i 405 MiB na same pola.
Tryb 192³ służy do eksperymentów.

1. Adwekcja półlagranżowska przenosi prędkość, nadwyżkę temperatury względem
   293,15 K oraz znaczniki dymu i pary. Dysza wprowadza nadmuch ze składową
   wirową. Wypór zależy od nadwyżki temperatury.
2. Projekcja prędkości wykorzystuje 16 iteracji Jacobiego dla równania
   Poissona. Sonda pokazuje ciśnienie względne tej projekcji w Pa.
   Ciśnienie całego pomieszczenia w kPa pochodzi z modelu termicznego.
3. Ściany zerują normalną składową prędkości. Otwarte drzwi, wybite okno
   i uszkodzenia konstrukcji włączają strefy tłumienia o zerowym ciśnieniu
   względnym. Uszkodzenia są grupowane według ściany.
4. Na granicy stref sumujemy osobno napływ i odpływ (ρ |uₙ| A) oraz
   strumień pędu normalnego (ρ uₙ² A), przy ρ = 1,2 kg/m³. Są to chwilowe
   oszacowania. Skończona liczba iteracji i tłumienie pozostawiają błąd bilansu.

W 2D liczymy przekrój XZ na wysokości 1,4 m o umownej grubości 1 m.
Wypór jest dodatkową składową prędkości bez transportu pionowego.
Otwarcie dachu zwiększa tłumienie, a pomiar obejmuje tylko otwory boczne.
W 3D sonda i strzałki próbkują warstwę na wysokości 0,7 m.

## Interpretacja

Do wizualizacji i Rapiera trafiają średnie z bloków (16² lub 16³).
Opór zależy od prędkości względnej przedmiotu i gazu. Przepływ wpływa
też na konwekcję próbek i dryf cząstek. Przedmioty nie przekazują pędu
z powrotem do siatki. Dym i para mają skalę umowną 0–100. Temperatura
źródła zależy od warstwy podsufitowej, a sygnał pary od przyrostu masy
odparowanej wody. Pole nie zastępuje bilansu energii i masy z etapów 8 i 10.

Model niskomachowy ogranicza nadmuch do 9 m/s i nadwyżkę temperatury źródła
do 450 K. Przy szybkich zmianach ciśnienia i przepływie naddźwiękowym
nie odwzorowuje fal uderzeniowych. Efekty wybuchów pozostają osobne.

## Kontrola

Uruchom testy po instalacji zależności i Chromium z obsługą WebGPU.

```sh
node --import tsx --test tests/*.test.ts
FLOW_SIZES=64,96,128,192 node tests/flow-gpu.mjs
```

Test 2D wymaga spadku średniokwadratowej normy dywergencji o ponad 80%
dla pojedynczego impulsu. Test 3D kieruje dyszę ku drzwiom i otwiera je
w drugim kroku. W Chromium ze SwiftShaderem strumień pędu przy zamknięciu
wyniósł 0 N na każdej siatce, a po otwarciu odpowiednio 0,152, 0,195,
0,193 i 0,213 N. To krótka kontrola działania, bez oceny zbieżności
ani wydajności na sprzętowych GPU.
