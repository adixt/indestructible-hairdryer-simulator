# 🔥 Niezniszczalna Suszarka 3D — Wersja 1 (MVP)

Interaktywna, statyczna symulacja 3D w przeglądarce inspirowana rozdziałem **#35 (*Indestructible Hairdryer*)** z książki ***What If?*** Randalla Munroe — pierwsza, lekka wersja kodu (**Etap 1 / MVP**).

## ✨ Funkcje w wersji 1 (MVP)

- **Niezniszczalne pudełko $1 \times 1 \times 1\text{ m}$** w Three.js z 14 stopniami mocy z książki (`0 W` → `1.875 kW` → ... → `11 PW`).
- **Solver termodynamiczny Stefana–Boltzmanna:** fizyczne nagrzewanie i stygnięcie napędzające kolorowanie ciała doskonale czarnego (krzywa Plancka) i adaptacyjną ekspozycję kamery (AgX / ACES Filmic).
- **Shader topnienia podłogi (GLSL):** płynne przejście od drewnianych desek przez zwęglenie po falujące jezioro lawy i krater plazmy.
- **Interakcje i fizyka:**
  - rzut balonem z wodą (`B` lub przycisk w HUD) — od `187.5 MW` wywołuje eksplozję pary i wyrzut pudełka;
  - odbicia atmosferyczne od `187.5 GW` z falą uderzeniową;
  - finałowe `11 PW` — start w kosmos z wyłaniającymi się gwiazdami i tłumieniem dźwięku w próżni.
- **Proceduralne audio (Web Audio API):** synteza w locie bez zewnętrznych plików dźwiękowych.

## ⌨️ Sterowanie

| Klawisz / Akcja | Działanie |
| :--- | :--- |
| `←` / `→` | Zmiana stopnia mocy (`0 W` – `11 PW`) |
| `B` | Rzut balonem z wodą |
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
   git commit -m "feat: initial v1 MVP release"
   git branch -M main
   git remote add origin https://github.com/<TWOJ_LOGIN>/<NAZWA_REPO>.git
   git push -u origin main
   ```
2. W repozytorium wejdź w **Settings → Pages → Build and deployment** i ustaw **Source: `GitHub Actions`**.
3. Workflow `.github/workflows/deploy-pages.yml` automatycznie opublikuje aplikację pod adresem `https://<TWOJ_LOGIN>.github.io/<NAZWA_REPO>/`.

## 📄 Licencja

Udostępniane na licencji **MIT** (zobacz plik `LICENSE`).
