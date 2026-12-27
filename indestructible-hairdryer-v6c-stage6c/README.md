# 🔥 Niezniszczalna Suszarka 3D — Wersja 6C (Hipersonika RK4, Armata Parowa 11 PW & Kamera EV/ND)

Interaktywna, statyczna symulacja 3D w przeglądarce inspirowana rozdziałem **#35 (*Indestructible Hairdryer*)** z książki ***What If?*** Randalla Munroe — **Wersja 6C (Etap 6C)** skupiona na fizyce makro Aktu III i IV: balistyce hipersonicznej, integracji orbitalnej RK4, lufie parowej Wielkiego Jeziora Niedźwiedziego oraz fizycznej ekspozycji optycznej.

## ✨ Co nowego w wersji 6C (Etap 6C)

- **Integrator orbitalno-balistyczny RK4:** numeryczne całkowanie ruchu z grawitacją centralną $g(r) = \mu / (R_\oplus + h)^2$, wykładniczym profilem gęstości atmosfery $\rho(h) = \rho_0 e^{-h/H}$ ($H = 8{,}5\text{ km}$), oporem hipersonicznym, obliczaniem **Max-Q** oraz właściwej energii orbitalnej $\varepsilon$.
- **Kontrast biomów w Akcie III (`18.75 TW`):** lot nad trzema strefami kanadyjskiej subarktyki — **❄️ Lód ($\eta=1{,}00$)** generujący najwyższe skoki parowe, **🌲 Las ($\eta=0{,}55$)** i **🪨 Skała ($\eta=0{,}28$)** — ze śladem trajektorii kolorowanym wg liczby Macha oraz stożkiem fali czołowej (*bow shock*).
- **Fizyka lufy parowej Wielkiego Jeziora Niedźwiedziego (`5 m` vs `90 m`):** głębokość zanurzenia $d_0$ decyduje o wydajności odrzutu parowego — płytki strzał (`5 m`) pozostaje suborbitalny ($\varepsilon < 0$) i wraca w atmosferę, natomiast zanurzenie na `90 m` nadaje prędkość ucieczki ($\varepsilon > 0$, $>11{,}19\text{ km/s}$).
- **Automatyczny Bullet-Time (`0.03×`) i Ziemia 3D z atmosferą Rayleigha:** spowolnienie czasu przy starcie w gęstej dolnej atmosferze, płynne przejście przez Linię Kármána (`100 km`, cisza w próżni) do widoku orbitalnego oraz żywy wykres profilu prędkości `RK4`.
- **Fizyczna kamera optyczna (EV / Filtr ND):** dynamiczny wskaźnik ekspozycji (`EV 14` → `EV 29+`) i gęstości filtra ND powodujący realistyczne czernienie błękitnego nieba w samo południe wraz ze wzrostem mocy pudełka.

## 🎯 4 gotowe scenariusze (1-kliknięciem na górnym pasku)

1. **`🧊 Kontrast Biomów (18.75 TW)`** — porównanie odbić nad lodem, lasem i skałą z trajektorią wg liczby Macha.
2. **`💧 Płytki Strzał (5 m)`** — start `11 PW` z płytkiej wody: para ucieka bokiem, lot suborbitalny ($\varepsilon < 0$).
3. **`🚀 Armata 11 PW (90 m)`** — pełna lufa wodna, Bullet-Time `0.03×`, Max-Q, przekroczenie `100 km` i status **`PRĘDKOŚĆ UCIECZKI OSIĄGNIĘTA!`**.
4. **`📷 Test Filtra ND`** — automatyczny wzrost mocy od `1.875 kW` do `11 PW` w samo południe, pokazujący fizyczne czernienie nieba.

## ⌨️ Sterowanie

| Klawisz / Akcja | Działanie |
| :--- | :--- |
| `←` / `→` | Zmiana stopnia mocy (`0 W` – `11 PW`) |
| Suwak głębokości (`5–150 m`) | Ustawienie głębokości zanurzenia $d_0$ w Wielkim Jeziorze Niedźwiedzim |
| Przyciski scenariuszy | Uruchomienie 1 z 4 eksperymentów makro / optycznych |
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
   git commit -m "feat: release v6C (RK4 Hypersonics, 11 PW Steam Cannon & EV/ND Camera)"
   git branch -M main
   git remote add origin https://github.com/<TWOJ_LOGIN>/<NAZWA_REPO>.git
   git push -u origin main
   ```
2. W repozytorium wejdź w **Settings → Pages → Build and deployment** i ustaw **Source: `GitHub Actions`**.
3. Workflow `.github/workflows/deploy-pages.yml` automatycznie opublikuje aplikację pod adresem `https://<TWOJ_LOGIN>.github.io/<NAZWA_REPO>/`.

## 📄 Licencja

Udostępniane na licencji **MIT** (zobacz plik `LICENSE`).
