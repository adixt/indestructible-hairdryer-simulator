# Lot przestrzenny i atmosfera

## Trzy eksperymenty

- **Orbita** lub **Scenariusze → Start 3D z ustawionej głębokości** uruchamia
  start z jeziora. Przed startem wybierz masę i głębokość. Kierunek początkowy
  ma elewację 72° i azymut 30° w lokalnym układzie modelu.
- **Start historyczny z suwaka** zachowuje pionowy model prototypu. Gotowe
  scenariusze **Płytki strzał** i **Armata** używają tej samej kalibracji.
- **Orbita kołowa · 400 km** zaczyna się na zadanej wysokości z prędkością
  styczną √(μ/r) i nachyleniem 51,6°. Pozwala sprawdzić integrator niezależnie
  od startu z jeziora. Jasna linia pokazuje dotychczasową drogę, słabsza
  wyznacza okrąg odniesienia. Pomarańczowy znacznik jest powiększony.

## Obliczenia

Położenie i prędkość w układzie inercjalnym integruje RK4. Przyjęto kulistą
Ziemię o promieniu 6371 km, parametrze μ = 3,986004418 × 10¹⁴ m³/s²
i nieruchomym powietrzu o gęstości 1,225 exp(−h/8500) kg/m³ dla h w metrach.
Przyspieszenie grawitacyjne ma wartość μ/r² i jest skierowane do środka Ziemi.
Opór działa przeciwnie do wektora prędkości i wynosi ½ ρ v² Cd A.
Zachowano wspólny model prędkości wylotowej i funkcję Cd prototypu.

Lot przestrzenny używa A = 1 m². W trybie historycznym podczas wznoszenia
osłona parowa zmniejsza A do 0,055 m² poniżej 40 km i zanika do 60 km.
W modelu 3D przyjęto przekazanie obudowie 2% pracy oporu. Współczynnik
jest założeniem demonstracyjnym. Ciepło liczone jest w czasie lotu, także
przy przyspieszeniu zegara. Pozostałe źródła i straty cieplne urządzenia
działają na podstawowym zegarze symulacji. Bilans pokazuje te wkłady osobno.

Z wektorów położenia i prędkości wyznaczane są energia właściwa, mimośród,
nachylenie względem płaszczyzny XY, perygeum, apogeum i okres. Są to parametry
chwilowej orbity bez dalszego oporu. Ujemna wysokość perygeum oznacza
przecięcie Ziemi. Tor otwarty nie ma okresu ani apogeum. Panel oznacza orbitę
związaną przy obu apsydach powyżej umownej granicy 100 km. Przekroczenie
100 km zmienia skalę widoku, a nie równanie ruchu.

## Kontrola numeryczna

Przykładowy przebieg dla 1200 kg i 11 PW z krokiem wywołania 0,05 s
i wewnętrznymi podkrokami RK4 dał następujące wyniki.

| Zanurzenie | Maksymalna wysokość 3D | Czas lotu 3D | Wynik historyczny |
|---|---:|---:|---|
| 5 m | 11,26 km | 102,80 s | powrót |
| 90 m | 15,78 km | 126,73 s | ucieczka |

Oba starty 3D kończą się powrotem. Test porównuje maksymalne wysokości po
zmniejszeniu kroku z 10 do 5 ms z tolerancją 1 m. Dla orbity kołowej okres
wynosi 5544,86 s. Po 24 000 kroków test wymaga powrotu do pozycji początkowej
z błędem poniżej 1 cm. To kontrola zgodności numerycznej z modelem dwóch ciał.

## Obraz i ograniczenia

Atmosfera wykorzystuje przybliżenie pojedynczego rozpraszania Rayleigha
i funkcję fazową Henyeya–Greensteina dla składowej Miego. Chmury, ich cienie,
lądy i światła miast pochodzą z syntetycznych masek. Obrót globu jest wizualny.
Niebieska poświata ilustruje zjonizowany gaz zależnie od prędkości i grzania.
Model nie oblicza składu plazmy, ablacji, wiatru ani zmian gęstości termosfery.
Wyniki są przeznaczone do porównywania założeń symulacji.
