import { state } from '../core/state'
import { wien } from '../core/thermodynamics'
import { csv, record, spectrum, type Reading } from '../science/instruments'
import { scenarios } from './AutoTour'

const fields: [keyof Reading, string][] = [
  ['time_s', 'Czas · s'],
  ['power_W', 'Moc · W'],
  ['mass_kg', 'Masa · kg'],
  ['depth_m', 'Głęb. · m'],
  ['shell_K', 'Obudowa · K'],
  ['core_K', 'Rdzeń · K'],
  ['apparent_K', 'FLIR · K'],
  ['pressure_Pa', 'Ciśn. · Pa'],
  ['stress_Pa', 'Napr. · Pa'],
  ['velocity_m_s', 'v · m/s'],
  ['altitude_m', 'h · m'],
  ['stored_J', 'ΔE · J'],
  ['losses_J', 'Straty · J'],
  ['water_kg', 'Woda · kg'],
]
const short = (v: number) => (Math.abs(v) >= 1e5 ? v.toExponential(2) : String(+v.toPrecision(5)))
export class Lab {
  private history: Reading[] = []
  private saved: Record<string, Reading[]> = {}
  private epoch = -1
  private latest?: Reading
  private root = document.querySelector<HTMLDetailsElement>('#lab')!
  private wave = document.querySelector<HTMLInputElement>('#wavelength')!
  private graph = document.querySelector<HTMLCanvasElement>('#spectrometer')!
  constructor() {
    this.wave.oninput = () => {
      if (this.latest) this.plot(this.latest)
    }
    this.root.ontoggle = () => {
      if (this.latest) this.plot(this.latest)
    }
    for (const name of ['A', 'B'])
      document.getElementById('save' + name)!.onclick = () => {
        if (!this.history.length || this.epoch !== state.epoch) return
        this.saved[name] = this.history.slice()
        this.compare()
      }
    for (const format of ['csv', 'json'])
      document.getElementById('export-' + format)!.onclick = () => {
        if (!this.history.length || this.epoch !== state.epoch) return
        const runs = { current: this.history, ...this.saved }
        const content =
          format === 'json'
            ? JSON.stringify(runs)
            : csv(
                Object.entries(runs).flatMap(([run, rows]) => rows.map((row) => ({ ...row, run }))),
              )
        const link = document.createElement('a')
        link.href = URL.createObjectURL(
          new Blob([content], {
            type: format === 'csv' ? 'text/csv;charset=utf-8' : 'application/json',
          }),
        )
        link.download = 'suszarka-' + state.epoch + '.' + format
        link.click()
        setTimeout(() => URL.revokeObjectURL(link.href), 1000)
      }
  }
  update(b: Float32Array) {
    const row = record(b, state, 10 ** +this.wave.value)
    if (this.epoch !== state.epoch) {
      this.history = []
      this.epoch = state.epoch
    }
    if (this.history.at(-1)?.time_s !== row.time_s) this.history.push(row)
    else this.history[this.history.length - 1] = row
    if (this.history.length > 3600) this.history.shift()
    this.latest = row
    if (this.root.open) this.plot(row)
    return row
  }
  private plot(row: Reading) {
    const k = row.shell_K,
      nm = 10 ** +this.wave.value,
      eps = row.emissivity
    const radiance = (n: number) => spectrum(k, n, eps)
    const peak = wien(k),
      max = radiance(Math.min(1e5, Math.max(1, peak)))
    const ctx = this.graph.getContext('2d')!
    ctx.clearRect(0, 0, 500, 164)
    ctx.fillStyle = '#283649'
    ctx.fillRect(100 * Math.log10(380), 0, 100 * Math.log10(780 / 380), 136)
    ctx.beginPath()
    for (let x = 0; x <= 500; x++) ctx.lineTo(x, 135 - (128 * radiance(10 ** (x / 100))) / max)
    ctx.strokeStyle = '#ff914a'
    ctx.lineWidth = 4
    ctx.stroke()
    ctx.fillStyle = '#69e2d2'
    ctx.fillRect(100 * Math.log10(nm) - 1, 0, 3, 136)
    ctx.fillStyle = '#b8c5d4'
    ctx.font = '20px monospace'
    for (let i = 0; i < 6; i++) ctx.fillText(String(10 ** i), Math.min(422, i * 100), 160)
    document.getElementById('spectral')!.textContent =
      short(nm) +
      ' nm · ' +
      radiance(nm).toExponential(3) +
      ' W/(m²·µm) · λmax ' +
      short(peak) +
      ' nm'
    this.root.dataset.step = String(row.step)
    document.getElementById('sample-count')!.textContent = this.history.length + ' / 3600 próbek'
  }
  private compare() {
    const table = document.querySelector<HTMLTableElement>('#comparison')!
    table.replaceChildren()
    const a = this.saved.A?.at(-1),
      b = this.saved.B?.at(-1)
    const add = (...values: string[]) => {
      const row = table.insertRow()
      for (const text of values) row.insertCell().textContent = text
    }
    add('Pomiar', 'A', 'B')
    const name = (r?: Reading) => (r ? (scenarios[r.scenario]?.[0] ?? 'Ręczny') : '—')
    add('Próba', name(a), name(b))
    for (const [key, label] of fields)
      add(label, ...[a, b].map((r) => (r ? short(Number(r[key])) : '—')))
  }
}
