# Geologia i środowisko

## Przekrój lokalny

W pokoju lub na ulicy naciśnij **X**. Przekrój biegnie przez z = 0.
W scenariuszu **Syndrom chiński** obejrzyj rozwój krateru i porównaj jego
głębokość z granicą warstwy wodonośnej. Panel podaje głębokość najniższego
punktu całego terenu z odczytu przekazanego do Rapiera. Może się różnić
od głębokości widocznej w wybranej płaszczyźnie.

| Warstwa | Głębokość [m] | Względne tempo erozji |
|---|---|---|
| Nawierzchnia | 0–0,22 | 1,25 |
| Podbudowa | 0,22–1,10 | 0,83 |
| Grunt | 1,10–3,80 | 1,00 |
| Warstwa wodonośna | 3,80–4,55 | 1,42 |
| Skała macierzysta | od 4,55 | 0,51 |

Granice warstw, tempo erozji GPU, kolory przekroju i próg erupcji korzystają
z jednej tabeli w `src/core/geology.ts`. Woda może wywołać erupcję po dotarciu
gorącej suszarki do warstwy wodonośnej przy masie powyżej 2600 kg i temperaturze
powyżej 1600 K. Widok gruntu wykorzystuje pole temperatury powierzchni
i głębokości krateru. Kolor pod powierzchnią zakłada wykładniczy zanik nadwyżki
temperatury. Przekrój urządzenia interpoluje odczyty rdzenia i obudowy.
Oba rozkłady są poglądowe. Struga hydrantu ilustruje zasilanie modelu chłodzenia.

Przejście między pokojem a ulicą przez zmianę mocy zachowuje stan obiektów,
wody i terenu. Wybór nowego scenariusza rozpoczyna nowy eksperyment.

## Kontrast biomów

Trasa nad lodem, tajgą i skałą obejmuje 216 km. Po przekroczeniu brzegu
powtarza się, a licznik drogi rośnie dalej. Panel oddziela wysokość nad
poziomem morza od prześwitu nad gruntem. Startowe 1500 m/s maleje lub rośnie
w zależności od napędu i oporu. W poziomie obowiązuje równanie

```text
m dv/dt = 0,000007 P / max(300, v) − ½ ρ(h) v² Cd(v/343) A
```

Przyjęto efektywną powierzchnię 0,055 m² i umowną część mocy napędzającą
ruch poziomy. Metoda punktu środkowego aktualizuje prędkość i drogę.
Ruch pionowy korzysta z RK4. Przy kontakcie z profilem terenu następuje
ponowne wybicie oraz utrata od 2 do 5,4% prędkości poziomej zależna od biomu.
Model rozdziela osie ruchu i nie uwzględnia nachylenia normalnej przy odbiciu.

Geometria i fizyka próbkują tę samą funkcję wysokości. Trzy poziomy
szczegółowości zmieniają gęstość siatki i lasu zależnie od odległości kamery.
Jednostka sceny odpowiada 1200 m w poziomie i 120 m w pionie. Krzywizna
jest przybliżeniem parabolicznym stosowanym w obrazie. Pasma skał na krawędzi
mapy, chmury, stożek Macha i kręgi uderzeń są wizualizacją. Nie symulujemy
pogody ani propagacji ciśnienia w atmosferze. Teren jest syntetyczny.
