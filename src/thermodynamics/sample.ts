import { materials, sensible, temperature, type Material, type Substance } from './materials'
import { ambient, sigma, saturation } from '../core/thermodynamics'

// Specific enthalpy relative to the solid at room temperature, J/kg.
// Liquid water and ice share the same reference across both transitions.
export class Sample {
  get material(): Material {
    return this.water
      ? this.fraction === 1
        ? materials.water
        : materials.ice
      : materials[this.substance]
  }
  pressure = 101300
  readonly water: boolean
  readonly melting: number
  readonly latent: number
  h: number
  constructor(
    readonly substance: Substance,
    readonly kg: number,
  ) {
    if (!(kg > 0) || !Number.isFinite(kg)) throw RangeError('Masa próbki')
    this.water = substance === 'water' || substance === 'ice'
    const solid = this.water ? materials.ice : materials[substance]
    this.melting = solid.melt ? sensible(solid, solid.melt) : Infinity
    this.latent = solid.fusion ?? 0
    this.h =
      substance === 'ice'
        ? sensible(materials.ice, 263.15)
        : substance === 'water'
          ? this.liquidAt(ambient)
          : 0
  }
  liquidAt(k: number) {
    return this.melting + this.latent + (k - materials.ice.melt!) * materials.water.cp
  }
  get fraction() {
    if (this.latent && this.h >= this.melting + this.latent) return 1
    return this.latent ? Math.max(0, Math.min(1, (this.h - this.melting) / this.latent)) : 0
  }
  get k() {
    if (!this.latent || this.h < this.melting) return temperature(this.material, this.h)
    if (this.fraction < 1) return this.material.melt!
    return this.water
      ? Math.min(
          saturation(this.pressure),
          materials.ice.melt! + (this.h - this.melting - this.latent) / materials.water.cp,
        )
      : temperature(this.material, this.h - this.latent)
  }
  add(j: number) {
    if (!Number.isFinite(j)) throw RangeError('Energia próbki')
    this.h += j / this.kg
  }
  maxHeat(pressure: number) {
    const limit = this.water
      ? this.liquidAt(saturation(pressure)) + materials.water.vaporization
      : this.melting + this.latent
    return Math.max(0, limit - this.h) * this.kg
  }
  get area() {
    const expansion = 1 + this.material.expansion * Math.min(2000, this.k - ambient)
    return 6 * (this.kg / this.material.density) ** (2 / 3) * expansion ** 2
  }
  // Exchange with a background reservoir, limited to equilibrium in one step.
  exchange(dt: number, speed: number) {
    const k = this.k,
      m = this.material
    const power =
      this.area *
      ((6 + 4 * Math.sqrt(Math.abs(speed))) * (ambient - k) +
        m.emissivity * sigma * (ambient ** 4 - k ** 4))
    const eq = this.water ? this.liquidAt(ambient) : 0
    const j = Math.sign(power) * Math.min(Math.abs(power) * dt, Math.abs(eq - this.h) * this.kg)
    this.add(j)
    return j
  }
  // Fourier contact through an effective 1 cm layer of each material.
  contact(shell: number, dt: number) {
    const k = this.material.conductivity,
      area = this.area / 6
    return (
      (Math.max(0, shell - this.k) * area * dt) / (0.01 / k + 0.01 / materials.steel.conductivity)
    )
  }
}
