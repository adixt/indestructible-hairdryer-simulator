# 🔥 Niezniszczalna Suszarka 3D — Wersja 3 (ScaleDirector — 4 Akty)

Interaktywna, statyczna symulacja 3D w przeglądarce inspirowana rozdziałem **#35 (*Indestructible Hairdryer*)** z książki ***What If?*** Randalla Munroe — **Wersja 3 (Etap 3)** wprowadzająca architekturę wieloskalową **ScaleDirector** łączącą wszystkie 4 akty eksperymentu: od pokoju aż po orbitę okołoziemską.

## ✨ Co nowego w wersji 3 (Etap 3)

- **ScaleDirector (4 płynnie przełączane skale / akty):**
  - **AKT I: Pokój (`1:1 m`)** — start eksperymentu i wybuch balonu z wodą przenoszący akcję na ulicę.
  - **AKT II: Ulica (`1:1 m`)** — rosnące jezioro lawy i prąd wznoszący przy `18.75 GW+` wynoszący pudełko w atmosferę.
  - **AKT III: Atmosfera i Kontynent (`1:100 m`)** — proceduralny teren 3D (góry, tajga, Wielkie Jezioro Niedźwiedzie na północy), odbicia balistyczne z wypalanymi świecącymi kraterami, półsfery fal uderzeniowych (obłok Wilsona) oraz licznik dystansu do jeziora.
  - **AKT IV: Wielkie Jezioro Niedźwiedzie i Kosmos (skala orbitalna)** — wyłączenie mocy (`0 W`) i zatopienie w jeziorze, przycisk bezpieczeństwa **`⚠️ ODBLOKUJ I ODPAL 11 PW — ARMATA PAROWA`**, start powyżej prędkości ucieczki (`>11.2 km/s`), widok orbitalny proceduralnej Ziemi 3D z atmosferą oraz stopniowe zanikanie dźwięku do całkowitej ciszy w próżni powyżej `100 km`.
- **Pełna telemetria wieloskalowa:** aktywna skala, moc, temperatura, wysokość, prędkość, dystans do jeziora oraz gęstość atmosfery / tłumienie dźwięku.
- **Proceduralne audio (Web Audio API)** reagujące na przejście w próżnię.

## ⌨️ Sterowanie

| Klawisz / Akcja | Działanie |
| :--- | :--- |
| `←` / `→` | Zmiana stopnia mocy (`0 W` – `11 PW`) |
| `AKT I` – `AKT IV` | Ręczne przełączanie skali w `ScaleDirector` |
| Przycisk akcji (prawy górny róg) | Fabularne przejście do kolejnego aktu (`Balon` → `Prąd wznoszący` → `0 W Jezioro` → `11 PW`) |
| `⚠️ ODBLOKUJ I ODPAL 11 PW` | Odpalenie finałowej armaty parowej w Akcie IV |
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
   git commit -m "feat: release v3 (ScaleDirector — 4 Acts)"
   git branch -M main
   git remote add origin https://github.com/<TWOJ_LOGIN>/<NAZWA_REPO>.git
   git push -u origin main
   ```
2. W repozytorium wejdź w **Settings → Pages → Build and deployment** i ustaw **Source: `GitHub Actions`**.
3. Workflow `.github/workflows/deploy-pages.yml` automatycznie opublikuje aplikację pod adresem `https://<TWOJ_LOGIN>.github.io/<NAZWA_REPO>/`.

## 📄 Licencja

Udostępniane na licencji **MIT** (zobacz plik `LICENSE`).
