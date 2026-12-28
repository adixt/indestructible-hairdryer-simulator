# Ogień, dym i obieg wody

## Eksperyment

W scenariuszu **Rozgorzenie** obserwuj moc ognia, pozostałą masę paliwa,
zwęglenie, tlen i sadzę pod sufitem. Wybicie okna lub otwarcie drzwi
jednocześnie usuwa dym i uzupełnia tlen. Przy trwającym spalaniu dopływ
tlenu może zwiększyć moc ognia. Aby porównać samo usuwanie sadzy,
test automatyczny najpierw wyłącza źródło ciepła.

W scenariuszu **Efekt Leidenfrosta** obserwuj odbicia kropel i kałuże.
Wyłącz deszcz i porównaj masy wody w kolejnych chwilach. Niewidoczna para
może opuścić pokój albo skroplić się w widoczną mgłę.

## Spalanie i widoczność

W modelu pokoju znajduje się 6 kg paliwa. Rozgrzana skrzynka zasila wspólny
zapas. Powyżej 510 K piroliza wytwarza gaz i pozostawia 22% zwęglonej masy.
Woda spowalnia ten proces. Powyżej 610 K gaz może się spalać, o ile stężenie
tlenu przekracza 10%. Po wyczerpaniu paliwa i gazu moc spada do zera.
Przyjęto 16 MJ/kg spalonego gazu i przekazanie 22% ciepła do modelowanej
warstwy powietrza. Pozostałe ciepło jest poza bilansem urządzenia i warstwy.

Dolna i górna strefa wymieniają sadzę. Strumień jej produkcji zasila też
znacznik dymu w CFD. Renderer całkuje gęstość w 12 punktach od wejścia
promienia do pokoju po najbliższą powierzchnię lub wyjście. Głębokość
optyczna τ określa transmisję exp(−τ). Barwa rozproszenia zależy od udziału
sadzy i mgły. Rozkład przestrzenny przybliżają smuga i warstwa podsufitowa.
To uproszczona optyka dwóch stref, bez wielokrotnego rozpraszania.

## Granice bilansu wody

Licznik na wyjściu urządzenia rozdziela dopływ na odparowaną część i wodę
spływającą na posadzkę. Panel pokazuje stan całego obszaru.

**Dopływ = kałuże + para + mgła + odpływ ciekły + masa wyniesiona z powietrzem.**

Posadzka ma 12 × 12 pól i umowny spadek w kierunku +X. W każdym polu
pozostaje do 2 g wody. Kałuża pod źródłem może przejąć do 5% promieniowania
pozostałego po ogrzaniu próbek, zależnie od wysokości urządzenia. Koszt
odparowania obejmuje ogrzanie wody od temperatury otoczenia i ciepło przemiany.
Przy kontakcie kropli z urządzeniem obowiązuje krzywa wrzenia z etapu 10.
Krople i rozpryski ilustrują ruch, masę rozlicza model zbiorczy.

Próg kondensacji zależy od temperatury i przybliża chłodną strefę mieszania.
Ciepło kondensacji raportowane jest osobno poza urządzeniem. Mgła osiada
na podłożu lub wypływa przez otwory. Zmiana masy urządzenia rozpoczyna
nowy okres pomiarowy. Parametry skalibrowano na potrzeby demonstracji.
Model nie służy do prognozowania bezpieczeństwa pożarowego.

Testy w `tests/fire-water.test.ts` i `tests/simulation.test.ts` sprawdzają
wygasanie, wymianę przez otwory, energię i masę, także po odcięciu zraszacza,
podczas pauzy i po zmianie masy.
