import { ambient, sigma, boilingFlux } from './thermodynamics'

// Lumped model. Temperatures in K, capacities in J/K, conductances in W/K.
// The active fraction of the assembly is calibrated for the existing scenarios.
const airCapacity = 1200
const conductance = 48000
const radiation = 6 * 0.92 * sigma

export class ThermalSystem {
  core = ambient
  shell = ambient
  air = ambient
  input = 0
  radiated = 0
  ventilated = 0
  water = 0
  waterPower = 0
  private baseline = 0
  get change() {
    return this.stored - this.baseline
  }
  private capacity = 65000

  get stored() {
    return (
      this.capacity * (0.2 * (this.core - ambient) + 0.8 * (this.shell - ambient)) +
      airCapacity * (this.air - ambient)
    )
  }
  get residual() {
    return this.baseline + this.input - this.stored - this.radiated - this.ventilated - this.water
  }
  // A new mass or a scripted preheat starts a new measurement interval.
  reset(mass: number, temperature?: number) {
    if (!(mass > 0) || !Number.isFinite(mass)) throw RangeError('Nieprawidłowa masa')
    if (temperature !== undefined) {
      if (!Number.isFinite(temperature) || temperature < ambient) throw RangeError('Temperatura')
      this.core = this.shell = temperature
    }
    this.capacity = 65000 * (mass / 1200)
    this.input = this.radiated = this.ventilated = this.water = this.waterPower = 0
    this.baseline = this.stored
  }
  cool(joules: number) {
    if (!Number.isFinite(joules) || joules < 0) throw RangeError('Energia chłodzenia')
    const capacity = this.capacity * 0.8
    const removed = Math.min(joules, capacity * (this.shell - ambient))
    this.shell = Math.max(ambient, this.shell - removed / capacity)
    this.water += removed
    return removed
  }
  advance(dt: number, power: number, wetArea: number, vent: boolean) {
    if (
      ![dt, power, wetArea].every(Number.isFinite) ||
      dt < 0 ||
      dt > 0.1 ||
      power < 0 ||
      wetArea < 0
    )
      throw RangeError('Nieprawidłowy krok cieplny')
    if (!dt || (power === 0 && this.stored === 0)) {
      this.waterPower = 0
      return
    }
    const coreC = this.capacity * 0.2,
      shellC = this.capacity * 0.8
    // Calibrated direct hot-air stream; the remaining power enters the core.
    const jet = Math.min(0.32 * power, 900000)
    const exhaust = vent ? 860 : 620
    const h = 6 * (8.5 + 1.8 * Math.cbrt(Math.abs(this.shell - this.air)))
    const water = Math.min(
      wetArea * boilingFlux(this.shell),
      (shellC * (this.shell - ambient)) / dt,
    )
    const airAt = (t: number) =>
      (airCapacity * this.air + dt * (jet + h * t + exhaust * ambient)) /
      (airCapacity + dt * (h + exhaust))
    const loss = (t: number) => radiation * (t ** 4 - ambient ** 4)
    // Backward Euler. Eliminate air and infer core temperature from total balance.
    // The remaining transfer error increases monotonically with shell temperature.
    const transfer = (t: number) =>
      (shellC * (t - this.shell)) / dt + loss(t) + h * (t - airAt(t)) + water
    // Include radiation between the hot core and the inner face of the shell.
    const coreAt = (t: number) => this.core + (dt * (power - jet - transfer(t))) / coreC
    let lo = ambient
    let hi = Math.max(this.core, this.shell, this.air, (ambient ** 4 + power / radiation) ** 0.25)
    for (let i = 0; i < 60 && hi > lo; i++) {
      const t = (lo + hi) / 2
      if (t === lo || t === hi) break
      const q = transfer(t)
      const c = coreAt(t)
      if (c < ambient || q > conductance * (c - t) + radiation * (c ** 4 - t ** 4)) hi = t
      else lo = t
    }
    const t = (lo + hi) / 2
    const core = Math.max(ambient, coreAt(t))
    const air = airAt(t)
    if (![core, air, t, this.input + dt * power].every(Number.isFinite))
      throw RangeError('Niestabilność modelu cieplnego')
    this.shell = t
    this.core = core
    this.air = air
    this.input += dt * power
    this.radiated += dt * loss(t)
    this.ventilated += dt * exhaust * (air - ambient)
    this.waterPower = water
    this.water += dt * water
  }
}
