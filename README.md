# 🔥 Niezniszczalna Suszarka 3D — Wersja 4 (Gold Edition)

Interaktywna, statyczna symulacja 3D w przeglądarce inspirowana rozdziałem **#35 (*Indestructible Hairdryer*)** z książki ***What If?*** Randalla Munroe — **Wersja 4 (Etap 4 — Gold Edition)** wzbogacona o kamerę termowizyjną FLIR Ironbow, Tryb Kinowy, automatyczną wycieczkę z przewodnikiem, żywe wykresy fizyczne Canvas 2D oraz Quality Manager.

## ✨ Co nowego w wersji 4 (Gold Edition)

- **Kamera Termowizyjna FLIR Ironbow (`T`):** przełącznik w locie między realistycznym renderingiem optycznym AgX HDR a paletą termowizyjną FLIR Ironbow ze skalą temperatur.
- **Tryb Kinowy (`H`):** płynne ukrycie całego interfejsu HUD do pełnoekranowej obserwacji i zrzutów ekranu.
- **Wycieczka z przewodnikiem (`▶ Wycieczka` / Auto-Tour):** automatyczny, oskryptowany przelot przez cały eksperyment od `1.875 kW` przez etapy lawy i atmosfery aż po finałowe `11 PW` i orbitę.
- **Wykresy Fizyczne na żywo (`📈 Wykresy`):** dwa dynamiczne wykresy Canvas 2D — logarytmiczna krzywa dochodzenia do równowagi Stefana–Boltzmanna oraz wykres wysokości lotu z zaznaczoną Linią Kármána (`100 km`).
- **Rozbudowane Audio (Web Audio API):** suwak głośności, żywy wizualizator spektrum w pasku HUD oraz stopniowe tłumienie dźwięku w próżni (całkowita cisza powyżej `100 km`).
- **Quality Manager & FPS HUD:** automatyczne (`Auto`) lub ręczne (`Wysoka`, `Średnia`, `Niska`) zarządzanie jakością obrazu z bieżącym licznikiem FPS, ilustracja SVG w stylu *xkcd* oraz okno pomocy (`?`).

## ⌨️ Sterowanie

| Klawisz / Akcja | Działanie |
| :--- | :--- |
| `←` / `→` | Zmiana stopnia mocy (`0 W` – `11 PW`) |
| `T` | Przełączenie kamery termowizyjnej FLIR Ironbow |
| `H` | Tryb Kinowy (ukrycie / przywrócenie HUD) |
| `?` | Otwarcie / zamknięcie okna pomocy i skrótów |
| `▶ Wycieczka` | Start / pauza automatycznej wycieczki przez wszystkie fazy eksperymentu |
| Mysz (przeciąganie / scroll) | Obrót i przybliżenie kamery (`OrbitControls`) |

## 🚀 Uruchomienie lokalne

Ze względu na użycie modułów ES (`<script type="module">` i `importmap`), uruchom prosty serwer statyczny w rozpakowanym folderze:

```bash
# Python 3
python3 -m http.server 8080

# lub Node.js
npx serve .
```

Następnie otwórz w przeglądarce adres `http://localhost:8080`.

## 🌐 Wdrożenie na GitHub Pages

1. Utwórz nowe repozytorium na GitHubie i wypchnij zawartość paczki na gałąź `main`:
   ```bash
   git init
   git add .
   git commit -m "feat: release v4 (Gold Edition — FLIR, Auto-Tour & Charts)"
   git branch -M main
   git remote add origin https://github.com/<TWOJ_LOGIN>/<NAZWA_REPO>.git
   git push -u origin main
   ```
2. W repozytorium wejdź w **Settings → Pages → Build and deployment** i ustaw **Source: `GitHub Actions`**.
3. Workflow `.github/workflows/deploy-pages.yml` automatycznie opublikuje aplikację pod adresem `https://<TWOJ_LOGIN>.github.io/<NAZWA_REPO>/`.

## 📄 Licencja

Udostępniane na licencji **MIT** (zobacz plik `LICENSE`).
