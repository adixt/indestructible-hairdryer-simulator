# Destrukcja termiczna

Wybierz **Scenariusze → Zawalenie pokoju**. Klawisz **N** przełącza
widok naprężeń. Zieleń oznacza wyższą pozostałą wytrzymałość, czerwień
oznacza zniszczenie. Panel pokazuje maksymalne naprężenie cieplne
(w tym ostatni wynik elementów pękniętych), najsłabsze zachowane złącze
oraz liczbę fragmentów. Wybicie szyby otwiera okno dla modelu wentylacji.

## Mechanizm

Każdy z 13 elementów konstrukcji ma temperaturę powierzchni i wnętrza.
Temperatura powierzchni podąża za strumieniem źródła, a wnętrze reaguje
z opóźnieniem. Przybliżone naprężenie wynosi σ = c E α |Tₛ − Tᵣ|.
Współczynnik ograniczenia rozszerzalności c wynosi 0,18 dla betonu
i 0,55 dla pozostałych materiałów. Przyjęte moduły Younga wynoszą
30 GPa dla betonu, 70 dla szkła, 10 dla drewna i 200 dla stali.

Obciążenie łączy stosunek naprężenia do wytrzymałości materiału z wpływem
nadciśnienia. Powyżej 0,25 narasta trwałe uszkodzenie. Po ostygnięciu wraca
tylko część wytrzymałości zależna od bieżącej temperatury. Przekroczenie
nośności usuwa złącze i zastępuje element osobnymi ciałami Rapier.

Deterministyczne cięcia wzdłuż najdłuższych wymiarów dają 16 kawałków
szyby, po 4 fragmenty płyt betonowych i po 2 fragmenty belek oraz słupów.
Limit wynosi 56 odłamków. Każdy otrzymuje masę proporcjonalną do objętości,
obrót i prędkość kątową rodzica oraz prędkość liniową w swoim środku masy.
Rozsunięcie wzdłuż promienia od środka rodzica dodaje energię kinetyczną
bez zmiany sumarycznego pędu i momentu pędu. Nie modelujemy energii pękania.
Kształty są prostopadłościenne. Model pomija propagację rys i lokalne
odkształcenia ciągłe.

## Próbki

- Dla drewna wysychanie jest wskaźnikiem postępu. Po wysuszeniu i nagrzaniu
  skrzynka zasila model pirolizy i zwęglania z etapu 12.
- Próbki stali i plastiku rozszerzają się i trwale spłaszczają po osłabieniu.
  Geometria kolizji zmienia się razem z obrazem. Plastik po przekroczeniu
  650 K zasila pulę gazów palnych. To uproszczenie bez kinetyki rozkładu.
- Aluminium i lód korzystają z wcześniejszego modelu entalpii, a woda
  z bilansu chłodzenia, parowania i odpływu.

Testy w `tests/fracture.test.ts` porównują objętość, masę, środek masy,
pęd i moment pędu przed i po podziale, przed pierwszą kolizją. Sprawdzają
także nieodwracalność uszkodzeń, pauzę, geometrię kolizji i rozkład próbek.
