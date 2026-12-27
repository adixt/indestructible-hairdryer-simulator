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
