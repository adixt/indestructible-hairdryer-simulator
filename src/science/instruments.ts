import { ambient, sigma } from '../core/thermodynamics'
import { side, stride, type Frame } from '../fluids/field'
import { materials } from '../thermodynamics/materials'
import { T } from '../workers/protocol'
import { steps, type Settings } from '../core/state'

// Grey surface in an isothermal enclosure. Inverse bolometric brightness temperature.
export function apparent(k: number, epsilon: number) {
  return (epsilon * k ** 4 + (1 - epsilon) * ambient ** 4) ** 0.25
}
export function iron(k: number, epsilon: number) {
  const stops = [0x090321, 0x8728c4, 0xfb4927, 0xffffaa]
  const x = Math.min(3, Math.max(0, ((apparent(k, epsilon) - ambient) * 3) / 1480))
  const i = Math.min(2, Math.floor(x))
  let rgb = 0
  for (const shift of [16, 8, 0]) {
    const a = (stops[i] >> shift) & 255,
      b = (stops[i + 1] >> shift) & 255
    rgb |= Math.round(a + (b - a) * (x - i)) << shift
  }
  return rgb
}
// Spectral exitance W/(m² µm), Planck law integrated over the outward hemisphere.
export function spectrum(k: number, nm: number, epsilon: number) {
  const m = nm * 1e-9
  return (epsilon * 3.741771852e-16 * 1e-6) / (m ** 5 * Math.expm1(0.01438776877 / (m * k)))
}
export type Axis = 'xz' | 'xy' | 'zy'
export function section(frame: Frame, axis: Axis, layer: number, schlieren: boolean) {
  const values = new Float32Array(side ** 2)
  const horizontal = frame.depth === 1 || axis === 'xz'
  const index = (u: number, v: number) => {
    const y = frame.depth === 1 ? 0 : horizontal ? layer : v
    const x = !horizontal && axis === 'zy' ? layer : u
    const z = horizontal ? v : axis === 'xy' ? layer : u
    return stride * (x + side * (z + side * y))
  }
  const rho = (u: number, v: number) => {
    const i = index(u, v)
    return (101300 + frame.data[i + 6]) / (287.05 * (ambient + frame.data[i + 3]))
  }
  let max = 0
  for (let v = 0; v < side; v++)
    for (let u = 0; u < side; u++) {
      const left = Math.max(0, u - 1),
        right = Math.min(side - 1, u + 1)
      const value = schlieren
        ? (rho(right, v) - rho(left, v)) / (((right - left) * 6) / side)
        : frame.data[index(u, v) + 6]
      values[u + side * v] = value
      max = Math.max(max, Math.abs(value))
    }
  return { values, max, horizontal }
}

export function record(b: Float32Array, s: Settings, nm: number) {
  const k = b[T.Temp],
    eps = materials.steel.emissivity
  const supplied = b[T.InputJ] + b[T.FireJ] + b[T.AeroJ]
  const losses = b[T.RadiatedJ] + b[T.ContactJ] + b[T.VentilatedJ] + b[T.WaterJ]
  return {
    time_s: b[T.Time],
    scenario: s.scenario || 'manual',
    step: s.step,
    power_W: steps[s.step].p,
    door: s.door,
    rain: s.rain,
    sprinkler: s.sprinkler,
    hydrant: s.hydrant,
    flow_profile: s.flow,
    mass_kg: s.mass,
    depth_m: s.depth,
    shell_K: k,
    core_K: b[T.Core],
    apparent_K: apparent(k, eps),
    emissivity: eps,
    emission_W_m2: eps * sigma * k ** 4,
    wavelength_nm: nm,
    spectral_W_m2_um: spectrum(k, nm, eps),
    pressure_Pa: b[T.Pressure],
    stress_Pa: b[T.MaxStress],
    altitude_m: b[T.H],
    velocity_m_s: b[T.V],
    water_kg: b[T.WaterIn],
    input_J: b[T.InputJ],
    fire_J: b[T.FireJ],
    aero_J: b[T.AeroJ],
    supplied_J: supplied,
    stored_J: b[T.StoredJ],
    radiated_J: b[T.RadiatedJ],
    vent_J: b[T.VentilatedJ],
    water_J: b[T.WaterJ],
    contact_J: b[T.ContactJ],
    losses_J: losses,
    residual_J: b[T.ResidualJ],
    relative_error:
      Math.abs(b[T.ResidualJ]) /
      Math.max(1, Math.abs(supplied), Math.abs(b[T.StoredJ]), Math.abs(losses)),
  }
}
export type Reading = ReturnType<typeof record>
export function csv(rows: Reading[]) {
  if (!rows.length) return ''
  const keys = Object.keys(rows[0]) as (keyof Reading)[]
  return [
    keys.join(','),
    ...rows.map((row) =>
      keys
        .map((key) =>
          typeof row[key] === 'string'
            ? '"' + String(row[key]).replaceAll('"', '""') + '"'
            : String(row[key]),
        )
        .join(','),
    ),
  ].join('\r\n')
}
