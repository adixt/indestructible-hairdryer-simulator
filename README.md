# 🔥 Niezniszczalna Suszarka 3D — Wersja 5 (Termodynamika 32×32, Wyporność & Sonda Fizyczna)

Interaktywna, statyczna symulacja 3D w przeglądarce inspirowana rozdziałem **#35 (*Indestructible Hairdryer*)** z książki ***What If?*** Randalla Munroe — **Wersja 5 (Etap 5)** skupiona na głębokim, dwukierunkowym sprzężeniu termodynamiki i fizyki z otoczeniem.

## ✨ Co nowego w wersji 5 (Etap 5)

- **Siatka termiczna, fazowa i kraterowa 32×32 (2.5D):** każdy kafelek podłoża liczy promieniowanie z okluzją ścian pokoju, przewodzenie 2D ($\alpha\nabla^2 T$), egzotermiczne spalanie drewna, endotermiczne ciepło utajone oraz **fizycznie zapada się w krater lawy**, z którym kolidują wszystkie obiekty.
- **Wyporność Archimedesa w magmie & Masa pudełka (`100–5000 kg`):** regulacja masy wpływa na odrzut przy eksplozjach, wysokość skoków oraz to, czy pudełko unosi się na ciekłej magmie ($\rho = 2600\text{ kg/m}^3$), czy w niej tonie.
- **Termodynamika pokoju i środowisko:** model ciśnienia $P_{\text{room}}$ (gaz doskonały), zużycia tlenu $O_2$, pękające okno, zraszacz, deszcz oraz uliczny hydrant generujący ciągły odrzut pary.
- **Sprzężona aerodynamika (`💨 Wektory` / klawisz `V`):** komin konwekcyjny i radialny napływ powietrza przy ziemi oddziałują realnym oporem na bryły sztywne.
- **Materiałoznawstwo otoczenia:** samochód z pękającymi oponami (`185°C`) i wybuchem **BLEVE** (`320°C`), wyginająca się od temperatury stalowa latarnia (`>650°C`).
- **Rozbudowana Piaskownica 3D (8 narzędzi):** balon z wodą (`B`), `🧊 Lód`, ołów, stal, wolfram, skrzynka, `⛽ Kanister BLEVE` oraz `🧯 Gaśnica CO₂` (chłodząca bezpośrednio siatkę termiczną).
- **Interaktywna Sonda Fizyczna (`🔬 Sonda`):** inspektor raycastingowy pokazujący pod kursorem współrzędne, temperaturę siatki, fazę materii, strumień cieplny $q''$ i prędkość wiatru konwekcyjnego.

## ⌨️ Sterowanie

| Klawisz / Akcja | Działanie |
| :--- | :--- |
| `←` / `→` | Zmiana stopnia mocy (`0 W` – `11 PW`) |
| `B` | Rzut balonem z wodą w kierunku pudełka |
| `V` | Pokaż / ukryj wektory 3D przepływu konwekcyjnego |
| `🔬 Sonda` + ruch myszą | Odczyt lokalnych parametrów fizycznych siatki 32×32 |
| Suwak masy (`100–5000 kg`) | Zmiana masy pudełka (test wyporności vs tonięcia w magmie) |
| Przyciski środowiska & piaskownicy | Zraszacz, deszcz, hydrant oraz 8 rzucanych / aktywnych obiektów |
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
   git commit -m "feat: release v5 (Thermodynamics 32x32, Buoyancy & Physics Probe)"
   git branch -M main
   git remote add origin https://github.com/<TWOJ_LOGIN>/<NAZWA_REPO>.git
   git push -u origin main
   ```
2. W repozytorium wejdź w **Settings → Pages → Build and deployment** i ustaw **Source: `GitHub Actions`**.
3. Workflow `.github/workflows/deploy-pages.yml` automatycznie opublikuje aplikację pod adresem `https://<TWOJ_LOGIN>.github.io/<NAZWA_REPO>/`.

## 📄 Licencja

Udostępniane na licencji **MIT** (zobacz plik `LICENSE`).
