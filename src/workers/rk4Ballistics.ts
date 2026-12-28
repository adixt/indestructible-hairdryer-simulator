import { biomeAt, elevation, horizontalMetres } from '../core/geology'
import { eta } from '../core/state'
import { boilingFlux } from '../core/thermodynamics'
export const mu = 3.986004418e14,
  radius = 6371000
export const density = (h: number) => 1.225 * Math.exp(-Math.max(0, h) / 8500)
export const energy = (h: number, v: number) => 0.5 * v * v - mu / (radius + h)
export const pressure = (h: number, v: number) => 0.5 * density(h) * v * v
export const drag = (mach: number) =>
  0.75 + 0.65 * Math.exp(-((mach - 1) ** 2) / 0.16) + (0.4 * mach) / (mach + 3)
export function muzzle(depth: number, power: number, mass: number, k = 95000) {
  const efficiency = Math.min(1, (Math.max(0, depth) / 85) ** 0.52)
  return (
    (5200 + 11600 * efficiency) *
    Math.sqrt(((((power / 1.1e16) * 1200) / mass) * boilingFlux(k)) / 2e6)
  )
}

// The steam plume shields the projectile in the lower atmosphere. Its effective
// drag area returns to the full 1 m² after the plume disperses.
function acceleration(h: number, v: number, m: number) {
  const area = v < 0 ? 1 : 0.055 + 0.945 * Math.min(1, Math.max(0, h - 40000) / 20000)
  return (
    -mu / (radius + Math.max(0, h)) ** 2 -
    (Math.sign(v) * pressure(h, v) * drag(Math.abs(v) / 343) * area) / m
  )
}
export class Flight {
  h = 0
  v = 0
  maxQ = 0
  scale = 1
  flying = false
  launch(v: number) {
    this.h = 0
    this.v = v
    this.scale = v > 0 ? 0.03 : 1
    this.maxQ = pressure(0, v)
    this.flying = true
  }
  advance(dt: number, m: number) {
    const { h, v } = this
    const a = acceleration(h, v, m)
    const v2 = v + (a * dt) / 2,
      b = acceleration(h + (v * dt) / 2, v2, m)
    const v3 = v + (b * dt) / 2,
      c = acceleration(h + (v2 * dt) / 2, v3, m)
    const v4 = v + c * dt,
      d = acceleration(h + v3 * dt, v4, m)
    this.h += (dt * (v + 2 * v2 + 2 * v3 + v4)) / 6
    this.v += (dt * (a + 2 * b + 2 * c + d)) / 6
    this.maxQ = Math.max(this.maxQ, pressure(this.h, this.v))
    if (this.h <= 0 && this.v < 0) {
      this.h = this.v = 0
      this.flying = false
    }
  }
  tick(dt: number, m: number) {
    if (!this.flying) {
      this.scale = 1
      return
    }
    this.scale = this.h < 1000 && this.v > 0 ? 0.03 : this.h < 100000 ? 1 : 100
    let left = dt * this.scale
    while (left > 0 && this.flying) {
      const step = Math.min(left, this.scale === 0.03 ? 0.0005 : this.h < 100000 ? 0.016 : 0.25)
      this.advance(step, m)
      left -= step
    }
  }
}

// The continental view compresses 1200 m horizontally and 120 m vertically
// per scene unit. The vertical component follows the same SI integrator as the lake.
export class ContinentalFlight {
  readonly vertical = new Flight()
  readonly scale = 16
  horizontalSpeed = 1500
  distance = 0
  get ground() {
    return elevation(this.x, 0)
  }
  get clearance() {
    return Math.max(0, this.vertical.h - this.ground)
  }
  x = -82
  biome = 0

  constructor() {
    this.vertical.h = this.ground + 1320
    this.vertical.flying = true
  }
  get speed() {
    return Math.hypot(this.horizontalSpeed, this.vertical.v)
  }
  tick(dt: number, mass: number, power: number) {
    let impact = false
    for (let left = dt * this.scale; left > 0;) {
      const step = Math.min(left, 0.016)
      // Effective horizontal jet power and shielded frontal area.
      const accelerationX = (v: number) =>
        ((power * 7e-6) / Math.max(300, v) - pressure(this.vertical.h, v) * drag(v / 343) * 0.055) /
        mass
      const mid = Math.max(
        0,
        this.horizontalSpeed + 0.5 * step * accelerationX(this.horizontalSpeed),
      )
      this.horizontalSpeed = Math.max(0, this.horizontalSpeed + step * accelerationX(mid))
      this.distance += mid * step
      this.x += (mid * step) / horizontalMetres
      if (this.x > 90) this.x -= 180
      this.biome = biomeAt(this.x)
      this.vertical.advance(step, mass)
      if (this.vertical.h <= this.ground) {
        this.vertical.h = this.ground
        this.horizontalSpeed *= 0.94 + 0.04 * eta[this.biome]
        const impulse = 90 + 195 * eta[this.biome]
        this.vertical.launch(impulse * ((power / 1.875e13) * (1200 / mass)) ** 0.12)
        this.vertical.h = this.ground
        impact = true
      }
      left -= step
    }
    return impact
  }
}
