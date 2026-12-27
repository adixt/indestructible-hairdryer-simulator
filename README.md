# 🔥 Niezniszczalna Suszarka 3D — Wersja 2 (Pokój, Ulica i Piaskownica 3D)

Interaktywna, statyczna symulacja 3D w przeglądarce inspirowana rozdziałem **#35 (*Indestructible Hairdryer*)** z książki ***What If?*** Randalla Munroe — **Wersja 2 (Etap 2)** łącząca Akt I (pokój z meblami, drzwiami i kotem) z Aktem II (ulica, samochód, drzewa i domy) oraz interaktywną piaskownicą 3D.

## ✨ Co nowego w wersji 2 (Etap 2)

- **Połączony Akt I (Pokój) i Akt II (Ulica):** niskopoligonowy pokój z biurkiem, krzesłem, regałem i wyłamywalnymi drzwiami wychodzącymi na chodnik, asfaltową ulicę, samochód, drzewa i sąsiednie domy.
- **Kot z *What If?*:** podchodzi ogrzać się przy `1.875 kW` (~60°C), a od `18.75 kW` bezpiecznie ucieka na zewnątrz.
- **Panel Piaskownicy 3D (fizyka obiektów):** rzucaj w pudełko:
  - **💧 Balonem z wodą (`B`)** — od `187.5 MW` wywołuje eksplozję pary, roztrzaskuje drzwi i wyrzuca pudełko na ulicę;
  - **🧱 Sztabką ołowiu (`327°C`), 🔩 stali (`1538°C`) i 🛡️ wolframu (`3422°C`)** — nagrzewają się radiacyjnie i topią w swoich realnych temperaturach;
  - **📦 Drewnianą skrzynką**.
- **Propagacja pożaru i eskalacja do `11 PW`:** meble, samochód, drzewa i budynki zwęglają się i rozżarzają od promieniowania cieplnego, pod pudełkiem rośnie jezioro lawy, a przy `11 PW` pudełko startuje w kosmos.
- **Przełącznik kamer (`🏠 Pokój` / `🛣️ Ulica`)** oraz proceduralne audio (Web Audio API).

## ⌨️ Sterowanie

| Klawisz / Akcja | Działanie |
| :--- | :--- |
| `←` / `→` | Zmiana stopnia mocy (`0 W` – `11 PW`) |
| `B` | Rzut balonem z wodą w kierunku pudełka |
| Przyciski Piaskownicy | Rzut ołowiem, stalą, wolframem lub drewnianą skrzynką |
| `🏠 Pokój` / `🛣️ Ulica` | Szybkie przełączenie widoku kamery |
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
   git commit -m "feat: release v2 (Room, Street & 3D Sandbox)"
   git branch -M main
   git remote add origin https://github.com/<TWOJ_LOGIN>/<NAZWA_REPO>.git
   git push -u origin main
   ```
2. W repozytorium wejdź w **Settings → Pages → Build and deployment** i ustaw **Source: `GitHub Actions`**.
3. Workflow `.github/workflows/deploy-pages.yml` automatycznie opublikuje aplikację pod adresem `https://<TWOJ_LOGIN>.github.io/<NAZWA_REPO>/`.

## 📄 Licencja

Udostępniane na licencji **MIT** (zobacz plik `LICENSE`).
