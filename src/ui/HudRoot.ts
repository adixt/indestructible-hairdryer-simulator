import { Lab } from './Lab'
import { section } from '../science/instruments'
import { profiles, labels, sample, exchange, nozzle, type Frame } from '../fluids/field'
import { layerAt } from '../core/geology'
import { state, steps, items, biomes, eta } from '../core/state'
import { acts, actOf, entry, exposure } from '../core/scaleDirector'
import { photosphere, regimes, regime } from '../core/thermodynamics'
import { density } from '../workers/rk4Ballistics'
import { T, capacity, kinds, temperatures, fractions, deformation } from '../workers/protocol'
import { Charts } from './ScientificCharts'
import { AutoTour, scenarios } from './AutoTour'
import type { AudioEngine } from '../core/audioEngine'
import type { Quality } from '../gpu/renderer'

export const el = (id: string) => document.getElementById(id)!
const icons: Record<string, string> = {
  audio: 'M3 9h4l5-4v14l-5-4H3z M16 9q3 3 0 6 M19 6q6 6 0 12',
  reset: 'M4 10a8 8 0 1 1 2 8 M4 4v6h6',
  options: 'M3 6h6m4 0h8M3 12h10m4 0h4M3 18h4m4 0h10 M9 4v4M17 10v4M7 16v4',
  pause: 'M8 5v14M16 5v14',
  play: 'M6 4v16l13-8z',
  pulse: 'M2 12h5l3-9 4 18 3-9h5',
  scenarios: 'M4 5h16v14H4z M10 9l5 3-5 3z M8 2h8',
  items: 'M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10 M8 5l9 5',
  env: 'M3 13a4 4 0 0 1 3-7 6 6 0 0 1 11 2 4 4 0 1 1 1 8H5 M7 19l-1 2 M12 19l-1 2 M17 19l-1 2',
  view: 'M2 12Q12-3 22 12 12 27 2 12Z M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  probe: 'M3 12h5m8 0h5M12 3v5m0 8v5M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0',
  tour: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16m6-14v16',
}
function icon(key: string) {
  return '<svg viewBox="0 0 24 24"><path d="' + icons[key] + '"/></svg>'
}
const toggles = {
  rain: 'Deszcz',
  door: 'Drzwi',
  sprinkler: 'Zraszacz',
  hydrant: 'Hydrant',
  schlieren: 'Schlieren  ·  S',
  flir: 'FLIR Ironbow  ·  T',
  pressureMap: 'Ciśnienie CFD · P',
  vectors: 'Wektory  ·  V',
  stress: 'Naprężenia  ·  N',
  slice: 'Przekrój  ·  X',
  probe: 'Sonda',
}
type Toggle = keyof typeof toggles
const range = (key: string) => el(key) as HTMLInputElement
function button(parent: HTMLElement, label: string, fn: () => void, key = '') {
  const b = document.createElement('button')
  b.innerHTML = (key ? icon(key) : '') + label
  b.onclick = fn
  parent.append(b)
  return b
}
export class Hud {
  lab = new Lab()
  charts = new Charts(el('graph') as HTMLCanvasElement, el('legend'))
  chart = el('chart') as HTMLSelectElement
  private readings = new Map<string, HTMLElement>()
  tour = new AutoTour(() => this.sync(), el('caption'))
  pop = el('pop')
  menu = ''
  epoch = -1
  act = 0
  constructor(
    private send: () => void,
    private spawn: (i: number) => void,
    private audio: AudioEngine,
    private quality: Quality,
    private resize: () => void,
  ) {
    for (const key of ['audio', 'reset', 'options', 'pulse']) el(key).innerHTML = icon(key)
    acts.forEach((name, i) =>
      button(el('acts'), '<span>0' + (i + 1) + '</span>' + name, () => this.setPower(entry[i])),
    )
    steps.forEach((step, i) => button(el('ticks'), step.label, () => this.setPower(i)))
    range('step').oninput = () => this.setPower(+range('step').value)
    for (const key of ['mass', 'depth'] as const)
      range(key).oninput = () => {
        state[key] = +range(key).value
        this.sync()
      }
    for (const [key, name] of Object.entries({
      scenarios: 'Scenariusze',
      items: 'Piaskownica',
      env: 'Otoczenie',
      view: 'Widok',
      probe: 'Sonda',
      tour: 'Wycieczka',
    })) {
      const b = button(el('tools'), '<span>' + name + '</span>', () => this.open(key), key)
      b.id = 'tool-' + key
      b.title = name
    }
    el('leave').onclick = () => document.body.classList.remove('cinema')
    el('options').onclick = () => this.open('options')
    el('audio').onclick = () => {
      audio.toggle()
      el('audio').classList.toggle('on', audio.enabled)
    }
    el('pause').onclick = () => {
      state.paused = !state.paused
      this.sync()
    }
    el('reset').onclick = () => {
      this.close()
      this.tour.stop()
      this.tour.run('')
    }
    el('scene').onpointerdown = () => this.close()
    el('close').onclick = () => document.body.classList.remove('show')
    el('metrics').onclick = () => document.body.classList.toggle('show')
    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLSelectElement && e.key.startsWith('Arrow')) return
      const key = e.key.toLowerCase()
      if (key === 'h') document.body.classList.toggle('cinema')
      if (key === '?') this.open('help')
      if (key === 'escape') {
        document.body.classList.remove('cinema')
        this.close()
        document.body.classList.remove('show')
        return
      }
      if (key.startsWith('arrow') && e.target instanceof HTMLInputElement) return
      if (key === 'arrowleft' || key === 'arrowright')
        this.setPower(state.step + (key === 'arrowleft' ? -1 : 1))
      if (key === 'b') this.throwItem(0)
      const map: Record<string, Toggle> = {
        t: 'flir',
        s: 'schlieren',
        v: 'vectors',
        p: 'pressureMap',
        n: 'stress',
        x: 'slice',
      }
      if (map[key]) this.toggle(map[key])
    })
    this.sync()
  }
  setPower(i: number) {
    this.tour.stop()
    this.close()
    if (i === 13 && state.step === 13) state.epoch++
    state.step = Math.min(13, Math.max(0, i))
    state.scenario = ''
    if (actOf(state) > 2) state.slice = state.pressureMap = state.schlieren = state.stress = false
    this.sync()
  }
  close() {
    this.menu = ''
    this.pop.hidden = true
  }
  throwItem(i: number) {
    if (actOf(state) > 2) this.setPower(1)
    this.spawn(i)
  }
  toggle(k: Toggle) {
    if (actOf(state) > 2 && k !== 'flir') this.setPower(1)
    const views = ['flir', 'schlieren', 'pressureMap', 'stress', 'slice'] as const
    if (!state[k] && views.some((v) => v === k)) for (const v of views) state[v] = false
    state[k] = !state[k]
    this.sync()
  }
  open(key: string) {
    if (this.menu === key) {
      this.close()
      return
    }
    this.close()
    if (key === 'probe') {
      this.toggle('probe')
      return
    }
    if (key === 'tour') {
      if (this.tour.index >= 0) {
        this.tour.stop()
        this.sync()
      } else this.tour.start()
      return
    }
    const p = this.pop
    p.hidden = false
    this.menu = key
    p.replaceChildren()
    const title = document.createElement('h3')
    title.textContent = el('tool-' + key)?.title || 'Jakość obrazu'
    p.append(title)
    if (key === 'help') {
      title.textContent = 'Sterowanie'
      const help = document.createElement('p')
      help.innerText =
        '← →    Zmiana mocy\nB    Balon z wodą\nP    Mapa ciśnienia CFD\nT    Termowizja\nS    Schlieren\nN    Naprężenia\nV    Wektory wiatru\nX    Przekrój gruntu\nH    Tryb kinowy\n?    Pomoc\n\nObracaj kamerę przeciągnięciem. Użyj kółka lub dwóch palców do zmiany odległości. Wybierz 11 PW, aby wystartować z jeziora.'
      p.append(help)
    } else if (key === 'scenarios') {
      for (const [id, [name]] of Object.entries(scenarios))
        button(p, name, () => {
          this.close()
          this.tour.stop()
          this.tour.run(id)
        })
      for (const legacy of [false, true])
        button(
          p,
          legacy ? 'Start historyczny z suwaka' : 'Start 3D z ustawionej głębokości',
          () => {
            this.close()
            this.tour.stop()
            state.scenario = legacy ? 'legacy' : ''
            state.epoch++
            state.step = 13
            state.paused = false
            state.slice = state.schlieren = state.pressureMap = state.stress = state.flir = false
            this.sync()
          },
        )
    } else if (key === 'items') {
      items.forEach((it, i) => button(p, it.name, () => this.throwItem(i)))
      button(p, 'Gaśnica CO₂', () => this.throwItem(-1))
    } else if (key === 'options') {
      ;['Auto', 'Niska', 'Średnia', 'Wysoka'].forEach((name, i) =>
        button(p, name, () => {
          this.quality.set(i - 1)
          this.resize()
          this.close()
        }).classList.toggle('on', this.quality.auto ? i === 0 : this.quality.level === i - 1),
      )
      const label = document.createElement('label')
      const title = document.createElement('h3')
      title.textContent = 'Siatka przepływu'
      const profile = document.createElement('select')
      profile.id = 'flow-profile'
      profile.setAttribute('aria-label', 'Siatka przepływu')
      profiles.forEach((value, i) => profile.add(new Option(labels[i], String(value))))
      profile.value = String(state.flow)
      profile.onchange = () => {
        state.flow = Number(profile.value)
        this.sync()
      }
      p.append(title, profile)
      label.textContent = 'Głośność'
      const volume = document.createElement('input')
      volume.type = 'range'
      volume.value = String(this.audio.volume * 100)
      volume.oninput = () => {
        this.audio.volume = +volume.value / 100
        volume.style.setProperty('--at', volume.value + '%')
      }
      volume.style.setProperty('--at', volume.value + '%')
      label.append(volume)
      p.append(label)
      button(p, 'Tryb kinowy  ·  H', () => {
        this.close()
        document.body.classList.add('cinema')
      })
      button(p, 'Pomoc  ·  ?', () => this.open('help'))
    } else {
      const keys: Toggle[] =
        key === 'env'
          ? ['rain', 'sprinkler', 'hydrant', 'door']
          : ['schlieren', 'flir', 'pressureMap', 'vectors', 'stress', 'slice']
      for (const k of keys) {
        const btn = button(p, toggles[k], () => {
          this.toggle(k)
          keys.forEach((v, i) => p.querySelectorAll('button')[i].classList.toggle('on', state[v]))
        })
        btn.classList.toggle('on', state[k])
      }
      if (key === 'view') {
        const axis = document.createElement('select')
        axis.id = 'plane-axis'
        axis.setAttribute('aria-label', 'Przekrój CFD')
        for (const v of ['xz', 'xy', 'zy']) axis.add(new Option('CFD · ' + v.toUpperCase(), v))
        axis.value = state.plane
        axis.onchange = () => {
          state.plane = axis.value as typeof state.plane
          this.sync()
        }
        const layer = document.createElement('input')
        layer.id = 'plane-layer'
        layer.type = 'range'
        layer.min = '0'
        layer.max = '15'
        layer.value = String(state.layer)
        layer.setAttribute('aria-label', 'Warstwa CFD')
        layer.oninput = () => {
          state.layer = +layer.value
          this.sync()
        }
        p.append(axis, layer)
      }
    }
  }
  sync() {
    const step = steps[state.step],
      act = actOf(state)
    for (const k of ['step', 'mass', 'depth'] as const) {
      const r = range(k)
      r.value = String(state[k])
      r.style.setProperty(
        '--at',
        ((state[k] - Number(r.min)) / (Number(r.max) - Number(r.min))) * 100 + '%',
      )
    }
    el('kg').textContent = state.mass + ' kg'
    el('meters').textContent = state.depth + ' m'
    el('power').textContent = step.label
    el('tag').textContent = step.tag
    el('pause').innerHTML = icon(state.paused ? 'play' : 'pause')
    el('pause').title = state.paused ? 'Wznów' : 'Pauza'
    el('tool-probe').classList.toggle('on', state.probe)
    el('tool-tour').classList.toggle('on', this.tour.index >= 0)
    el('probe').hidden = true
    el('scale').hidden = !state.flir
    for (const [i, b] of Array.from(el('acts').children).entries())
      b.classList.toggle('on', act === i + 1)
    for (const [i, b] of Array.from(el('ticks').children).entries())
      b.classList.toggle('on', i === state.step)
    if (this.epoch !== state.epoch || act !== this.act) {
      this.epoch = state.epoch
      this.act = act
      this.charts.reset()
      this.chart.selectedIndex = act > 2 ? 2 : state.rain || state.scenario === 'metals' ? 1 : 0
    }
    this.send()
  }
  refresh(b: Float32Array, flow?: Frame) {
    const k = b[T.Temp],
      ev = exposure(steps[state.step].p),
      h = b[T.H],
      r = photosphere(k, steps[state.step].p, density(h))
    el('running').textContent = state.paused
      ? 'Pauza'
      : this.tour.index >= 0
        ? 'Wycieczka'
        : scenarios[state.scenario]?.[0] || 'Symulacja aktywna'
    el('temp').textContent =
      (k - 273.15).toLocaleString('pl-PL', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) +
      ' °C'
    el('bar').style.setProperty('--at', Math.max(2, Math.log10(Math.max(1, k - 292)) * 18) + '%')
    el('speed').textContent = Number(b[T.Scale].toFixed(2)) + '×'
    const spectrum = el('spectrum') as HTMLCanvasElement
    spectrum.hidden = !this.audio.enabled
    if (!spectrum.hidden) {
      const ctx = spectrum.getContext('2d')!
      this.audio.analyser!.getByteFrequencyData(this.audio.bins)
      ctx.clearRect(0, 0, 72, 22)
      ctx.fillStyle = '#61dec8'
      for (let i = 0; i < 24; i++) ctx.fillRect(3 * i, 22, 2, -this.audio.bins[i] / 12)
    }
    const reading = this.lab.update(b)
    const rows: Record<string, string> = {}
    if (state.flir)
      rows['FLIR · obudowa'] =
        (reading.apparent_K - 273.15).toFixed(1) + ' °C · ε ' + reading.emissivity
    if (state.pressureMap || state.schlieren) {
      const label = state.pressureMap ? 'Δp · nieb. − / czerw. +' : 'Schlieren · ∂ρ'
      if (flow) {
        const cut = section(flow, state.plane, state.layer, state.schlieren)
        rows[label] = '±' + cut.max.toPrecision(3) + (state.pressureMap ? ' Pa' : ' kg/m⁴')
        rows['Przekrój CFD'] =
          flow.depth === 1
            ? '2D · XZ · 1,4 m'
            : state.plane.toUpperCase() + ' · ' + (state.layer + 1) + '/16'
      } else rows[label] = 'Oczekiwanie na CFD'
    }
    if (this.act <= 2) {
      rows['Głębokość krateru'] = b[T.Crater].toFixed(2) + ' m'
      if (state.slice) {
        rows['Warstwa dna'] = layerAt(b[T.Crater]).name
        rows['Rdzeń / obudowa'] = b[T.Core].toFixed(0) + ' / ' + k.toFixed(0) + ' K'
      }
      if (flow) {
        rows['Przepływ'] =
          flow.depth === 1
            ? flow.fallback
              ? '2D · tryb zastępczy'
              : '2D · 128²'
            : 'WebGPU · ' + flow.size + '³'
        const axis = nozzle(b)
        const air = sample(
          flow,
          b[0] + axis[0] * 0.62,
          b[1] + axis[1] * 0.62,
          b[2] + axis[2] * 0.62,
        )
        if (state.vectors) {
          const q = exchange(flow.data)
          rows['Napływ / odpływ'] = q.inflow.toFixed(3) + ' / ' + q.out.toFixed(3) + ' kg/s'
          rows['Strumień pędu'] = q.momentum.toFixed(3) + ' N'
        }
        if (air) rows['Przy wylocie'] = Math.hypot(air.x, air.y, air.z).toFixed(2) + ' m/s'
        rows['Model gazu'] = 'Przybliżenie niskomachowe'
      }
      rows['Ciśnienie'] = (b[T.Pressure] / 1000).toFixed(1) + ' kPa'
      rows['Tlen O₂'] = b[T.Oxygen].toFixed(1) + ' %'
      rows['Pod sufitem'] = (b[T.Ceiling] - 273.15).toFixed(1) + ' °C'
      if (state.stress || b[T.Fragments]) rows['Odłamki'] = String(b[T.Fragments])
      if (state.stress) {
        rows['Mapa MPa'] = 'Niebieski 0 → czerwony maks.'
        rows['Naprężenie maks.'] = (b[T.MaxStress] / 1e6).toFixed(1) + ' MPa'
        rows['Najsłabsze złącze'] = (100 * b[T.Weakest]).toFixed(1) + '%'
      }
      rows['Okno'] = b[T.Window] ? 'Wybite' : 'Całe'
      rows['Paliwo / zwęglenie'] = b[T.Fuel].toFixed(2) + ' / ' + b[T.Char].toFixed(2) + ' kg'
      rows['Moc ognia'] = (b[T.FireW] / 1000).toFixed(1) + ' kW'
      rows['Sadza pod sufitem'] = (1000 * b[T.Upper]).toFixed(2) + ' g'
      rows['Rozgorzenie'] = b[T.Flash] ? 'Aktywne' : 'Brak'
      rows['W magmie'] = b[T.Erup] ? 'Erupcja' : state.mass > 2600 ? 'Tonie' : 'Unosi się'
      if (this.act === 2)
        rows['Auto · latarnia'] =
          ['OK', 'Opony', 'BLEVE'][b[T.Car]] + ' · ' + (b[T.Lamp] ? 'Zgięta' : 'OK')
      if (b[T.Steam]) rows.Wrzenie = regimes[regime(k, b[T.Pressure])]
    } else {
      rows['Wysokość'] = (h / 1000).toFixed(1) + ' km'
      rows['Prędkość'] = (b[T.V] / 1000).toFixed(3) + ' km/s'
      if (h < 100000) rows.Mach = (Math.abs(b[T.V]) / 343).toFixed(2)
      if (this.act === 3) {
        rows.Biom = biomes[b[T.Biome]] + ' · η ' + eta[b[T.Biome]]
        rows['Droga pozioma'] = (b[T.Distance] / 1000).toFixed(2) + ' km'
        rows['Prędkość pozioma'] = b[T.Horizontal].toFixed(1) + ' m/s'
        rows['Teren n.p.m.'] = b[T.Ground].toFixed(0) + ' m'
        rows['Nad gruntem'] = b[T.Clearance].toFixed(0) + ' m'
      } else {
        const spatial = !!b[T.Spatial]
        rows['Model lotu'] = spatial
          ? 'Przestrzenny 3D'
          : state.scenario === 'nd'
            ? 'Test ND'
            : 'Historyczny'
        rows['Start'] =
          state.scenario === 'circular' ? 'Orbita · 400 km' : 'Wielkie Jezioro Niedźwiedzie'
        if (spatial) {
          rows['Czas lotu'] = b[T.FlightTime].toFixed(1) + ' s'
          rows['Gęstość'] = b[T.AirDensity].toExponential(2) + ' kg/m³'
          rows['Grzanie aero.'] = (b[T.AeroPower] / 1e6).toFixed(3) + ' MW'
          rows['Prędkość radialna'] =
            (Math.abs(b[T.Radial]) < 0.05 ? 0 : b[T.Radial]).toFixed(1) + ' m/s'
          if (b[T.V] > 0) {
            rows['Mimośród'] = b[T.Eccentricity].toFixed(4)
            rows['Nachylenie'] = b[T.Inclination].toFixed(1) + '°'
            rows['Perygeum'] = (b[T.Periapsis] / 1000).toFixed(1) + ' km'
            rows['Apogeum'] = b[T.Period] ? (b[T.Apoapsis] / 1000).toFixed(1) + ' km' : 'Otwarte'
            if (b[T.Period] && b[T.Periapsis] > 0)
              rows['Okres'] = (b[T.Period] / 60).toFixed(2) + ' min'
          }
        }
        rows['Max-Q'] = (b[T.Q] / 1e6).toFixed(1) + ' MPa'
        rows['Energia ε'] = (b[T.Energy] / 1e6).toFixed(2) + ' MJ/kg'
        rows['Tor lotu'] =
          spatial && b[T.V] === 0
            ? 'Kontakt z gruntem'
            : spatial && b[T.Periapsis] >= 100000 && b[T.Period] > 0
              ? 'Orbita związana'
              : b[T.Energy] > 0
                ? h >= 100000
                  ? 'Ucieczka'
                  : 'ε > 0'
                : h
                  ? 'Suborbitalny'
                  : 'Jezioro'
      }
    }
    if (r > 0.5 && h < 100000) rows['Fotosfera'] = r.toFixed(1) + ' m'
    if (this.act <= 2) {
      for (let i = 0; i < capacity; i++) {
        const kind = b[kinds + i] - 1
        if (kind < 0) continue
        const melt =
          kind >= 1 && kind <= 5 ? ' · ' + (100 * b[fractions + i]).toFixed(1) + '% cieczy' : ''
        rows[items[kind].name + ' #' + (i + 1)] =
          (b[temperatures + i] - 273.15).toFixed(1) +
          ' °C' +
          melt +
          (b[deformation + i] > 0
            ? ' · ' +
              (100 * b[deformation + i]).toFixed(0) +
              '% ' +
              (kind === 6 ? 'wysuszenia' : 'odkształcenia')
            : '')
      }
      if (b[T.WaterIn] > 0) {
        rows['Kałuże / mgła'] = b[T.Liquid].toFixed(3) + ' / ' + b[T.Fog].toFixed(3) + ' kg'
        rows['Wyniesione z powietrzem'] = b[T.Exhausted].toFixed(3) + ' kg'
        rows['Woda na wejściu'] = b[T.WaterIn].toFixed(3) + ' kg'
        rows['Para / odpływ'] = b[T.GasWater].toFixed(3) + ' / ' + b[T.Outlet].toFixed(3) + ' kg'
      }
    }
    const joules = (j: number) => j.toExponential(3).replace('.', ',') + ' J'
    el('budget').textContent = [
      'Rdzeń: ' + b[T.Core].toPrecision(5).replace('.', ',') + ' K',
      'Grzanie aerodynamiczne: ' + joules(b[T.AeroJ]),
      'Od ognia do powietrza: ' + joules(b[T.FireJ]),
      'Dostarczono: ' + joules(b[T.InputJ]),
      'Zmiana energii: ' + joules(b[T.StoredJ]),
      'Promieniowanie: ' + joules(b[T.RadiatedJ]),
      'W tym do próbek i kałuż: ' + joules(b[T.InterceptedJ]),
      'Kontakt i gaśnica: ' + joules(b[T.ContactJ]),
      'Wymiana powietrza: ' + joules(b[T.VentilatedJ]),
      'Chłodzenie wodą: ' + joules(b[T.WaterJ]),
      'Skraplanie poza urządzeniem: ' + joules(b[T.CondensedJ]),
      'Suma dopływów: ' + joules(reading.supplied_J),
      'Suma odpływów: ' + joules(reading.losses_J),
      'Błąd względny: ' + (reading.relative_error * 100).toExponential(2) + '%',
      'Błąd bilansu: ' + joules(b[T.ResidualJ]),
    ].join('\n')
    rows['Ekspozycja'] = 'EV ' + ev.toFixed(1)
    rows['Filtr ND'] = Math.round(2 ** Math.max(0, ev - 14)) + '×'
    if (this.audio.queue.length && this.audio.queue[0].time - b[T.Time] > 0.05)
      rows['Grom za'] = Math.max(0, this.audio.queue[0].time - b[T.Time]).toFixed(1) + ' s'
    for (const [label, element] of this.readings) {
      if (!(label in rows)) {
        element.parentElement!.remove()
        this.readings.delete(label)
      }
    }
    for (const [label, value] of Object.entries(rows)) {
      let element = this.readings.get(label)
      if (!element) {
        const row = document.createElement('div')
        element = document.createElement('b')
        row.append(label, element)
        el('values').append(row)
        this.readings.set(label, element)
      }
      if (element.textContent !== value) element.textContent = value
    }
    this.charts.draw(this.chart.selectedIndex, b)
  }
}
