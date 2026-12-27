# 🔥 Niezniszczalna Suszarka 3D — Wersja 6A (Kula Plazmy UV/X-Ray, GPGPU 128×128 & Schlieren)

Interaktywna, statyczna symulacja 3D w przeglądarce inspirowana rozdziałem **#35 (*Indestructible Hairdryer*)** z książki ***What If?*** Randalla Munroe — **Wersja 6A (Etap 6A)** skupiona na fizyce wysokich energii, solverze GPGPU w teksturach WebGL oraz optyce i akustyce propagacji fal.

## ✨ Co nowego w wersji 6A (Etap 6A)

- **Fizyczny model kuli plazmy UV/X-Ray:** z prawa przesunięć Wiena ($\lambda_{\max} = b/T$) wynika, że w zakresie GW–PW szczyt widma spada poniżej `185 nm` (próg absorpcji tlenu i azotu) — powietrze jonizuje się i tworzy nieprzezroczystą, turbulentną kulę plazmy o promieniu fotosfery $R_{\text{eff}}$. Towarzyszy jej żywy wykres **widma Plancka** z zaznaczoną ścianą UV `<185 nm`.
- **Prawdziwy solver GPGPU `128×128` (ping-pong FBO):** dwa bufory renderowania WebGL liczą bezpośrednio na GPU dyfuzję cieplną, konwekcję 2.5D i gęstość dymu z fizyczną maską ścian pokoju (otwieraną w momencie rozgorzenia).
- **Radiosity i rozgorzenie (*Flashover*):** model nagrzewania sufitu w pokoju; po przekroczeniu `560°C` uruchamia się arkusz płomieni sufitowych (*rollover*), a w solverze GPGPU otwiera się przepływ.
- **Post-processing Schlieren / Heat Haze (`S`):** wizualizacja gradientów gęstości gorącego powietrza (efekt Gladstone’a–Dale’a), widoczna już od najniższej mocy `1.875 kW` (~65°C).
- **Fale uderzeniowe Sedova–Taylora i opóźnienie prędkości dźwięku ($c_s = 343\text{ m/s}$):** przy scenariuszu z odległości `2 km` błysk i falę uderzeniową widać natychmiast, a radar akustyczny odlicza `~5.8 s` do nadejścia gromu i wstrząsu kamery.

## 🎯 4 gotowe scenariusze (1-kliknięciem na górnym pasku)

1. **`🌡️ 1.875 kW: Schlieren`** — laboratoryjny podgląd załamania gorącego powietrza nad lekko rozgrzanym pudełkiem.
2. **`🔥 Rozgorzenie (Flashover)`** — gwałtowne przejście pokoju do fazy *rollover* powyżej `560°C` pod sufitem.
3. **`☀️ Kula Plazmy UV/X-Ray`** — `18.75 GW`, widmo Plancka przechodzące poniżej `185 nm` i rosnąca fotosfera plazmy z przyciemnieniem nieba.
4. **`💥 Grom i Opóźnienie (2 km)`** — impuls `187.5 TW` obserwowany z 2 kilometrów z fizycznym opóźnieniem dźwięku.

## ⌨️ Sterowanie

| Klawisz / Akcja | Działanie |
| :--- | :--- |
| `←` / `→` | Zmiana stopnia mocy (`0 W` – `11 PW`) |
| `S` | Przełączenie laboratoryjnego trybu **Schlieren** |
| Przyciski scenariuszy | Natychmiastowe uruchomienie 1 z 4 eksperymentów naukowych |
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
   git commit -m "feat: release v6A (Plasma Fireball, GPGPU 128x128 & Schlieren)"
   git branch -M main
   git remote add origin https://github.com/<TWOJ_LOGIN>/<NAZWA_REPO>.git
   git push -u origin main
   ```
2. W repozytorium wejdź w **Settings → Pages → Build and deployment** i ustaw **Source: `GitHub Actions`**.
3. Workflow `.github/workflows/deploy-pages.yml` automatycznie opublikuje aplikację pod adresem `https://<TWOJ_LOGIN>.github.io/<NAZWA_REPO>/`.

## 📄 Licencja

Udostępniane na licencji **MIT** (zobacz plik `LICENSE`).
