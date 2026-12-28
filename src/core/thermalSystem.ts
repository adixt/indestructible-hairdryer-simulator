import { materials, sensible, temperature } from '../thermodynamics/materials'
import { Coolant, waterDemand } from '../thermodynamics/water'
import { gasEnergy, gasTemperature } from '../thermodynamics/gas'
import { ambient, sigma, boilingFlux } from './thermodynamics'

// Lumped model. Temperatures in K, capacities in J/K, conductances in W/K.
// The active fraction of the assembly is calibrated for the existing scenarios.
const airMass = 1.2
const coreMat = materials.tungsten,
  casing = materials.steel
const conductance = 48000
const radiation = 6 * 0.92 * sigma

export class ThermalSystem {
  core = ambient
  shell = ambient
  air = ambient
  aerodynamic = 0
  heatShell(j: number) {
    if (j <= 0) return
    this.shell = temperature(casing, sensible(casing, this.shell) + j / this.shellMass)
    this.aerodynamic += j
  }
  combustion = 0
  warmAir(j: number) {
    this.air = gasTemperature(gasEnergy(this.air) + j / airMass)
    this.combustion += j
  }
  input = 0
  radiated = 0
  ventilated = 0
  water = 0
  waterPower = 0
  private baseline = 0
  get change() {
    return this.stored - this.baseline
  }
  private mass = 1200
  private get coreMass() {
    return 0.08 * this.mass
  }
  private get shellMass() {
    return 0.09 * this.mass
  }
  coolant = new Coolant()
  contactJ = 0
  intercepted = 0
  emitted = 0

  get stored() {
    return (
      this.coreMass * sensible(coreMat, this.core) +
      this.shellMass * sensible(casing, this.shell) +
      airMass * gasEnergy(this.air)
    )
  }
  get residual() {
    return (
      this.baseline +
      this.aerodynamic +
      this.combustion +
      this.input -
      this.stored -
      this.radiated -
      this.ventilated -
      this.water -
      this.contactJ
    )
  }
  // A new mass or a scripted preheat starts a new measurement interval.
  reset(mass: number, temperature?: number) {
    if (!(mass > 0) || !Number.isFinite(mass)) throw RangeError('Nieprawidłowa masa')
    if (temperature !== undefined) {
      if (!Number.isFinite(temperature) || temperature < ambient) throw RangeError('Temperatura')
      this.core = this.shell = temperature
    }
    this.mass = mass
    this.coolant = new Coolant()
    this.contactJ = this.intercepted = this.emitted = 0
    this.aerodynamic =
      this.combustion =
      this.input =
      this.radiated =
      this.ventilated =
      this.water =
      this.waterPower =
        0
    this.baseline = this.stored
  }
  cool(joules: number, water = true) {
    if (!Number.isFinite(joules) || joules < 0) throw RangeError('Energia chłodzenia')
    const available = this.shellMass * sensible(casing, this.shell)
    const removed = Math.min(joules, Math.max(0, available))
    this.shell = temperature(casing, (available - removed) / this.shellMass)
    if (water) this.water += removed
    else this.contactJ += removed
    return removed
  }
  advance(dt: number, power: number, wetArea: number, vent: boolean, pressure = 101300, speed = 0) {
    if (
      ![dt, power, wetArea, pressure, speed].every(Number.isFinite) ||
      dt < 0 ||
      dt > 0.1 ||
      power < 0 ||
      pressure <= 0 ||
      wetArea < 0
    )
      throw RangeError('Nieprawidłowy krok cieplny')
    this.emitted = 0
    if (!dt || (power === 0 && this.stored === 0 && !wetArea)) {
      this.waterPower = 0
      return
    }
    const oldCore = sensible(coreMat, this.core),
      oldShell = sensible(casing, this.shell)
    const oldAir = gasEnergy(this.air)
    // Calibrated direct hot-air stream; the remaining power enters the core.
    const jet = Math.min(0.32 * power, 900000)
    const exhaust = vent ? 860 : 620
    const h =
      6 * (8.5 + 1.8 * Math.cbrt(Math.abs(this.shell - this.air)) + 3 * Math.sqrt(Math.abs(speed)))
    const kg = wetArea * 0.12 * dt
    const demand = waterDemand(kg, pressure)
    const water = Math.min(
      wetArea * boilingFlux(this.shell, pressure),
      Math.max(0, (oldShell * this.shellMass) / dt),
      demand.total / dt,
    )
    // Explicit, bounded heat exchange with the air before the implicit solid solve.
    const ventilation = Math.min(exhaust * (this.air - ambient), (oldAir * airMass) / dt)
    const convection = Math.max(
      ventilation - (oldAir * airMass) / dt,
      Math.min(h * (this.shell - this.air), (oldShell * this.shellMass) / dt - water),
    )
    const air = gasTemperature(oldAir + (dt * (jet + convection - ventilation)) / airMass)
    const loss = (t: number) => radiation * (t ** 4 - ambient ** 4)
    // Backward Euler. Eliminate air and infer core temperature from total balance.
    // The remaining transfer error increases monotonically with shell temperature.
    const transfer = (t: number) =>
      (this.shellMass * (sensible(casing, t) - oldShell)) / dt + loss(t) + convection + water
    // Include radiation between the hot core and the inner face of the shell.
    const coreAt = (t: number) =>
      temperature(
        coreMat,
        Math.max(0, oldCore + (dt * (power - jet - transfer(t))) / this.coreMass),
      )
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

    if (![core, air, t, this.input + dt * power].every(Number.isFinite))
      throw RangeError('Niestabilność modelu cieplnego')
    this.shell = t
    this.core = core
    this.air = air
    this.input += dt * power
    this.emitted = dt * loss(t)
    this.radiated += this.emitted
    this.ventilated += dt * ventilation
    this.coolant.pass(kg, dt * water, demand.sensible)
    this.waterPower = water
    this.water += dt * water
  }
}
