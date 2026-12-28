import { ambient, saturation } from '../core/thermodynamics'
import { materials as m } from './materials'

// Single-pass coolant. Unvaporized mass drains out of the control volume.
export function waterDemand(kg: number, pressure: number, ice = false, initial = ambient) {
  const melt = m.ice.melt!
  const warm = ice ? m.ice.cp * (melt - initial) + m.ice.fusion! : 0
  const sensible = kg * (warm + m.water.cp * (saturation(pressure) - (ice ? melt : initial)))
  const latent = kg * m.water.vaporization
  return { sensible, latent, total: sensible + latent }
}
export class Coolant {
  supplied = 0
  vapor = 0
  drain = 0
  energy = 0
  pass(kg: number, j: number, sensible: number) {
    if (
      ![kg, j, sensible].every(Number.isFinite) ||
      kg < 0 ||
      j < 0 ||
      j > sensible + kg * m.water.vaporization + 1e-5
    )
      throw RangeError('Bilans wody')
    const vapor = Math.min(kg, Math.max(0, j - sensible) / m.water.vaporization)
    this.supplied += kg
    this.vapor += vapor
    this.drain += kg - vapor
    this.energy += j
    return vapor
  }
}

// Downstream of the device. Each cell covers 0.5 x 0.5 m.
export const width = 12
export class Runoff {
  cells = new Float64Array(width ** 2)
  vapor = 0
  fog = 0
  outlet = 0
  exhausted = 0
  latentJ = 0
  evaporated = 0
  private lastDrain = 0
  private lastVapor = 0
  get liquid() {
    return this.cells.reduce((a, b) => a + b, 0)
  }
  step(
    dt: number,
    c: Coolant,
    k: number,
    vent: boolean,
    x: number,
    z: number,
    radiation = 0,
    pressure = 101300,
  ) {
    const index = (v: number) => Math.max(0, Math.min(width - 1, Math.floor(2 * (v + 3))))
    const cell = index(x) + width * index(z)
    this.cells[cell] += c.drain - this.lastDrain
    this.vapor += c.vapor - this.lastVapor
    this.lastDrain = c.drain
    this.lastVapor = c.vapor
    // Only the illuminated patch can use the remaining radiant energy.
    const cost = waterDemand(1, pressure).total
    const boiled = Math.min(this.cells[cell], Math.max(0, radiation) / cost)
    this.cells[cell] -= boiled
    this.evaporated += boiled
    this.vapor += boiled
    // Supersaturation of the cool near-floor mixing layer, initially humid.
    const capacity = 0.006 * Math.exp(Math.min(5, 0.004 * Math.max(0, k - ambient)))
    const condensed = Math.max(0, this.vapor - capacity) * (1 - Math.exp(-dt * 2))
    this.vapor -= condensed
    this.latentJ += condensed * m.water.vaporization
    this.fog += condensed
    const settle = this.fog * (1 - Math.exp(-dt * 0.7))
    this.fog -= settle
    this.cells[cell] += settle
    const loss = vent ? 1 - Math.exp(-dt * 0.85) : 0
    this.exhausted += loss * (this.vapor + this.fog)
    this.vapor *= 1 - loss
    this.fog *= 1 - loss
    // Shallow slope toward +X. Reverse traversal prevents multiple hops per step.
    for (let i = this.cells.length - 1; i >= 0; i--) {
      const move = Math.max(0, this.cells[i] - 0.002) * (1 - Math.exp(-dt * 2))
      this.cells[i] -= move
      if (i % width === width - 1) this.outlet += move
      else this.cells[i + 1] += move
    }
    return boiled * cost
  }
}
