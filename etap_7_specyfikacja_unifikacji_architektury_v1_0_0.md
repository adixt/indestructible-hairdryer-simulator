# Etap 7 (`v1.0.0`) — Unifikacja Architektury: Niezniszczalna Suszarka 3D (*What If? #35*)

## 1. Cel etapu
Celem **Etapu 7** jest scalenie niezależnych prototypów realizmu fizycznego (**6A + 6B + 6C**) oraz funkcji produkcyjnych z **Etapu 4 (Gold Edition)** w jedną, spójną i wydajną aplikację statyczną **Vite + TypeScript**, działającą w stabilnych $60\text{ FPS}$ na desktopie i urządzeniach mobilnych.

Główne przejście technologiczne polega na odejściu od jednowątkowego monolitu HTML na rzecz **architektury trójwarstwowej**:
1. **GPU Compute (Three.js WebGPURenderer + TSL z fallbackiem WebGL2):** siatki termiczne, kraterowe, ciekłe metale i solver płynów $256 \times 256$ oraz do $250\,000$ cząsteczek.
2. **Web Worker (Rapier3D WASM + RK4):** fizyka brył sztywnych, łamliwe złącza konstrukcyjne, dynamiczny `HeightfieldCollider` oraz integrator balistyczno-orbitalny RK4.
3. **Wątek główny (Three.js + lekki UI):** wyłącznie renderowanie sceny, post-processing (AgX HDR, FLIR Ironbow, Schlieren), Web Audio API oraz HUD telemetryczny.

---

## 2. Docelowa struktura repozytorium (Vite + TypeScript)

```text
indestructible-hairdryer/
├── .github/workflows/deploy-pages.yml   # Build Vite + deploy na GitHub Pages
├── index.html                           # Punkt wejścia aplikacji
├── package.json
├── tsconfig.json
├── vite.config.ts                       # Konfiguracja WASM, Workerów i base path
└── src/
    ├── main.ts                          # Bootstrap aplikacji i Quality Manager
    ├── core/
    │   ├── state.ts                     # Wspólny stan symulacji (bez re-renderów)
    │   ├── scaleDirector.ts             # Maszyna stanów 4 Aktów (1:1 m -> Orbita)
    │   ├── thermodynamics.ts            # Równanie Stefana-Boltzmanna, Wien, Nukiyama
    │   └── audioEngine.ts               # Web Audio API, opóźnienie t = d/c_s, próżnia
    ├── gpu/
    │   ├── renderer.ts                  # WebGPURenderer + automatyczny fallback WebGL2
    │   ├── thermalFluidCompute.ts       # Compute Shaders / Ping-Pong FBO 256x256
    │   ├── particleSystem.ts            # Cząsteczki GPU (ogień, para, plazma, iskry)
    │   └── postProcessing.ts            # AgX HDR, EV/ND, Schlieren, FLIR Ironbow
    ├── workers/
    │   ├── physics.worker.ts            # Rapier3D WASM + adaptacyjny sub-stepping
    │   ├── breakableStructures.ts       # Łamliwe złącza pokoju i ulicy σ_yield(T)
    │   ├── rk4Ballistics.ts             # Integrator RK4, atmosfera ISA ρ(h), lufa 11 PW
    │   └── protocol.ts                  # Kontrakt buforów Float32Array (Transferable)
    ├── scenes/
    │   ├── Act1RoomScene.ts             # Pokój, kot, flashover, zraszacz, okno/drzwi
    │   ├── Act2StreetScene.ts           # Ulica, auto (BLEVE), latarnia, hydrant, przekrój
    │   ├── Act3ContinentScene.ts        # Biomy (Lód/Las/Skała), kratery, obłok Wilsona
    │   └── Act4OrbitScene.ts            # Wielkie Jezioro Niedźwiedzie, Ziemia 3D, kosmos
    └── ui/
        ├── HudRoot.ts                   # Panel telemetrii, pokrętło 0 W -> 11 PW
        ├── ScientificCharts.ts          # Wykresy Canvas 2D (Planck, Nukiyama, RK4, lufa)
        ├── PhysicsProbe.ts              # Raycastingowa Sonda Fizyczna
        └── AutoTour.ts                  # Wycieczka z przewodnikiem + 1-klik scenariusze
```

---

## 3. Integracja modułów 6A + 6B + 6C w jednym silniku

### 3.1. Warstwa 6A — Radiacja, Plazma i Optyka
* **Kula plazmy UV/X-Ray:** powyżej $T \approx 10\,000\text{ K}$ (szczyt Wiena $\lambda_{\max} < 185\text{ nm}$) silnik automatycznie przełącza emisję z gołej obudowy na nieprzezroczystą fotosferę plazmową o promieniu efektywnym $R_{\text{eff}}(P, \rho_{\text{air}})$.
* **Solver płynów i termiki $256 \times 256$ (GPU):** 4-krotnie większa rozdzielczość niż w prototypie 6A; maska przeszkód aktualizowana dynamicznie w momencie wybicia okna, otwarcia drzwi lub zawalenia ścian z modułu 6B.
* **Radiosity i *Flashover*:** gdy górna warstwa gazów pod sufitem przekroczy $560^\circ\text{C}$ ($q'' > 20\text{ kW/m}^2$), następuje rozgorzenie pokoju sprzężone z ciśnieniem i tlenem $O_2$.
* **Optyka i akustyka:** post-processing **Schlieren / Heat Haze** (gradient współczynnika załamania Gladstone’a–Dale’a) oraz kolejka opóźnienia prędkości dźwięku $t = d / c_s(T)$.

### 3.2. Warstwa 6B — Rapier3D, Destrukcja i Geologia
* **Łamliwe konstrukcje w Rapier3D (`ImpulseJoint`):** ściany, belki stropowe, dach i elementy ulicy połączone złączami, których wytrzymałość spada z temperaturą:
  $$\sigma_{\text{yield}}(T) = \sigma_0 \cdot \max\left(0,\; 1 - \left(\frac{T - T_0}{T_{\text{crit}} - T_0}\right)^2\right)$$
* **Krzywa wrzenia Nukiyamy (efekt Leidenfrosta):** wspólny model kontaktu wody z pudełkiem dla balonu z wodą, zraszacza, deszczu, hydrantu i Wielkiego Jeziora Niedźwiedziego (konwekcja $\rightarrow$ CHF $\rightarrow$ przejściowe $\rightarrow$ Leidenfrost $\rightarrow$ eksplozja parowa).
* **Rozpływające się metale i wielowarstwowy grunt:** stopione bryły z piaskownicy (ołów, aluminium, stal) przekazują masę do warstwy ciekłej na siatce GPU, a ciężkie pudełko ($m > 2600\text{ kg}$) przetapia 5 warstw geologicznych aż do warstwy wodonośnej ($-3{,}8\text{ m}$), wywołując wybuch freatomagmowy.

### 3.3. Warstwa 6C — Hipersonika, Lufa 11 PW i Kamera EV/ND
* **Integrator RK4 w Workerze:** ciągła integracja równania ruchu z grawitacją centralną $g(h) = \mu / (R_{\oplus} + h)^2$, gęstością atmosfery $\rho(h) = \rho_0 e^{-h/H}$ i zmiennym oporem $C_d(\text{Mach})$.
* **Kontrast biomów (Akt III):** różne współczynniki konwersji pędu $\eta$ dla lodu ($\eta = 1{,}00$), tajgi ($\eta = 0{,}55$) i skały ($\eta = 0{,}28$).
* **Lufa parowa Wielkiego Jeziora Niedźwiedziego (Akt IV):** prędkość wylotowa $v_0(d_0, P, m)$ zależna od głębokości zanurzenia $d_0 \in [0, 446]\text{ m}$, z automatycznym **Bullet-Time ($0{,}03\times$)** w fazie startu i przebicia Max-Q.
* **Fizyczna kamera EV/ND:** jeden spójny wskaźnik ekspozycji (`EV 10`–`EV 32`) i filtra ND sterujący przyciemnianiem nieba we wszystkich 4 aktach.

---

## 4. Kontrakt komunikacji i synchronizacja czasu

Aby uniknąć przycięć (*GC spikes*) między wątkiem głównym a Web Workerem:
1. **Zero alokacji w pętli `requestAnimationFrame`:** pozycje i kwaterniony wszystkich brył sztywnych przesyłane są jednym płaskim buforem `Float32Array` (7 liczb na obiekt: `x, y, z, qx, qy, qz, qw`) przekazywanym jako `Transferable` (lub `SharedArrayBuffer` z nagłówkami COOP/COEP).
2. **Synchronizacja krateru:** co 100 ms GPU/CPU aktualizuje uproszczoną mapę wysokości (`64x64`) dla `HeightfieldCollider` w Rapier3D, dzięki czemu gruz i pudełko fizycznie wpadają do krateru.
3. **Adaptacyjny sub-stepping:** w chwilach gwałtownych zdarzeń (wybuch balonu, BLEVE, wybuch freatomagmowy, start `11 PW`) krok fizyki zagęszcza się automatycznie z `16 ms` do `0.5 ms` przy opcjonalnym spowolnieniu czasu (*Bullet-Time*).

---

## 5. Plan wdrożenia (Checklista krok po kroku)

- [ ] **Krok 1 — Szkielet projektu:** inicjalizacja `Vite + TypeScript`, konfiguracja `vite-plugin-wasm` (dla `rapier3d-compat`) oraz workflow `.github/workflows/deploy-pages.yml` budującego `dist/`.
- [ ] **Krok 2 — Rdzeń i `ScaleDirector`:** przeniesienie stanu symulacji, 14-stopniowego pokrętła mocy, solvera Stefana–Boltzmanna i płynnych przejść między 4 aktami.
- [ ] **Krok 3 — Pipeline GPU:** wdrożenie `WebGPURenderer` z fallbackiem `WebGL2`, siatki termiczno-płynowej $256 \times 256$ oraz post-processingu (`AgX`, `Schlieren`, `FLIR`).
- [ ] **Krok 4 — Worker Rapier3D + RK4:** przeniesienie fizyki brył, łamliwych złączy pokoju (6B) oraz integratora balistyczno-orbitalnego (6C) do Web Workera.
- [ ] **Krok 5 — UI, Wykresy i Audio:** spięcie wszystkich wykresów Canvas 2D (Planck, Nukiyama, RK4, lufa parowa), Sondy Fizycznej, Auto-Tour i Web Audio API z opóźnieniem $t = d/c_s$.
- [ ] **Krok 6 — Optymalizacja i testy (DoD):** weryfikacja Quality Managera (`Auto` / `Niska` / `Średnia` / `Wysoka`), testy w Chrome/Firefox/Safari i na mobile, publikacja `v1.0.0` na GitHub Pages.

---

## 6. Kryteria akceptacji (Definition of Done)
* Stabilne **$60\text{ FPS}$** na desktopie w trybie `Wysoka` oraz **$\ge 30\text{ FPS}$** na urządzeniach mobilnych w trybie `Auto`.
* Bezproblemowy fallback z **WebGPU** na **WebGL2** bez utraty kluczowych funkcji symulacji.
* Rozmiar paczki startowej (bez leniwie ładowanego WASM) poniżej **$400\text{ KB}$ gzip**.
* Pełna ciągłość fizyczna od `0 W` w pokoju aż po prędkość ucieczki $> 11{,}186\text{ km/s}$ na orbicie Ziemi w jednej aplikacji.