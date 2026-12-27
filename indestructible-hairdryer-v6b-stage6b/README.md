# 🔥 Niezniszczalna Suszarka 3D — Wersja 6B (Destrukcja Konstrukcji, Leidenfrost & Syndrom Chiński)

Interaktywna, statyczna symulacja 3D w przeglądarce inspirowana rozdziałem **#35 (*Indestructible Hairdryer*)** z książki ***What If?*** Randalla Munroe — **Wersja 6B (Etap 6B)** skupiona na mechanice niszczenia konstrukcji, fizyce wrzenia i topnienia metali oraz geologii wgłębnej.

## ✨ Co nowego w wersji 6B (Etap 6B)

- **Łamliwe konstrukcje zależne od temperatury ($\sigma_{\text{yield}}(T)$):** słupy, belki stropowe i płyty dachu tracą wytrzymałość wraz ze wzrostem temperatury, uginają się, a po przekroczeniu progu krytycznego pękają, spadają i fizycznie odbijają się od niezniszczalnego pudełka. Dostępny **Widok naprężeń (`S`)** kolorujący elementy od zieleni do czerwieni.
- **Krzywa wrzenia Nukiyamy i efekt Leidenfrosta:** żywy wykres reżimu wrzenia (konwekcja → wrzenie pęcherzykowe → CHF → punkt Leidenfrosta → eksplozja parowa) sprzężony z fizyką kropel wody tańczących na izolującej poduszce parowej przy `~600°C`.
- **Rozpływające się metale na siatce `40×40`:** sztabki **ołowiu (`327°C`)**, **aluminium (`660°C`)**, **stali (`1538°C`)** i **wolframu (`3422°C`)** — pierwsze trzy topią się i rozpływają po podłożu jako lśniące kałuże (można je zamrozić przyciskiem **`🧯 Zamróź CO₂`**), podczas gdy wolfram pozostaje stały.
- **5-warstwowy przekrój geologiczny (`X`) i syndrom chiński:** widoczny przekrój wzdłuż `z = 0` (drewno → beton → gleba → **warstwa wodonośna `-3.8 m`** → skała macierzysta). Przy wysokiej masie pudełka (`>2600 kg`, gęstsze niż magma) pudełko przetapia się w głąb ziemi aż do wód gruntowych, wywołując **wybuch freatomagmowy** wyrzucający je w powietrze.

## 🎯 4 gotowe scenariusze (1-kliknięciem na górnym pasku)

1. **`🏚️ Zawalenie pokoju`** — `1.875 MW` + Widok naprężeń (`S`), obserwacja ugięcia i zawalenia belek stropowych.
2. **`💧 Test Leidenfrosta`** — `~600°C` + deszcz kropel tańczących na poduszce parowej z podglądem na krzywej Nukiyamy.
3. **`🔩 Topnienie metali`** — porównanie topnienia i rozpływania Pb, Al, stali oraz odporności wolframu (`2400 K`).
4. **`🌋 Syndrom chiński`** — masa `4500 kg` + Przekrój geologiczny (`X`), przetapianie przez 4 warstwy i erupcja freatomagmowa przy `-3.8 m`.

## ⌨️ Sterowanie

| Klawisz / Akcja | Działanie |
| :--- | :--- |
| `←` / `→` | Zmiana stopnia mocy (`0 W` – `11 PW`) |
| `S` | Włączenie / wyłączenie widoku naprężeń konstrukcji $\sigma(T)$ |
| `X` | Włączenie / wyłączenie 5-warstwowego przekroju geologicznego (`z = 0`) |
| `🧯 Zamróź CO₂` | Natychmiastowe zastygnięcie roztopionych kałuż metalu na siatce `40×40` |
| Suwak masy (`500–5000 kg`) | Regulacja masy pudełka (próg tonięcia w magmie: `2600 kg`) |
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
   git commit -m "feat: release v6B (Structural Collapse, Leidenfrost & China Syndrome)"
   git branch -M main
   git remote add origin https://github.com/<TWOJ_LOGIN>/<NAZWA_REPO>.git
   git push -u origin main
   ```
2. W repozytorium wejdź w **Settings → Pages → Build and deployment** i ustaw **Source: `GitHub Actions`**.
3. Workflow `.github/workflows/deploy-pages.yml` automatycznie opublikuje aplikację pod adresem `https://<TWOJ_LOGIN>.github.io/<NAZWA_REPO>/`.

## 📄 Licencja

Udostępniane na licencji **MIT** (zobacz plik `LICENSE`).
