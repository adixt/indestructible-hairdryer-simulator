import { density, drag, mu, pressure, radius } from './rk4Ballistics'

// Inertial Cartesian coordinates in metres, local up at launch is +Y.
type Vec = [number, number, number]
const norm = (a: Vec) => Math.hypot(...a)
const add = (a: Vec, b: Vec, t: number): Vec => [a[0] + t * b[0], a[1] + t * b[1], a[2] + t * b[2]]
const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]

export function elements(r: Vec, v: Vec) {
  const distance = norm(r),
    momentum = cross(r, v)
  const epsilon = norm(v) ** 2 / 2 - mu / distance
  const p = norm(momentum) ** 2 / mu
  const e = norm(add(cross(v, momentum), r, -mu / distance)) / mu
  const a = epsilon < 0 ? -mu / (2 * epsilon) : 0
  return {
    epsilon,
    e,
    peri: p / (1 + e) - radius,
    apo: a ? a * (1 + e) - radius : null,
    period: a ? 2 * Math.PI * Math.sqrt(a ** 3 / mu) : null,
    inclination:
      (Math.acos(Math.max(-1, Math.min(1, momentum[2] / (norm(momentum) || 1)))) * 180) / Math.PI,
  }
}

// One square metre of projected area. Model two percent of drag work
// as heat received by the shell, with the rest carried off by the gas.
export function aero(h: number, speed: number) {
  const rho = density(h)
  const force = pressure(h, speed) * drag(speed / 343)
  return { rho, force, heat: 0.02 * force * speed }
}
export class OrbitalFlight {
  r: Vec = [0, radius, 0]
  velocity: Vec = [0, 0, 0]
  flying = false
  maxQ = 0
  scale = 1
  time = 0
  get h() {
    return Math.max(0, norm(this.r) - radius)
  }
  get v() {
    return norm(this.velocity)
  }
  get radial() {
    return this.r.reduce((sum, x, i) => sum + x * this.velocity[i], 0) / norm(this.r)
  }
  launch(speed: number, elevation = 72, azimuth = 30, height = 0) {
    const pitch = (elevation * Math.PI) / 180,
      heading = (azimuth * Math.PI) / 180
    this.r = [0, radius + height, 0]
    this.velocity = [
      -speed * Math.cos(pitch) * Math.cos(heading),
      speed * Math.sin(pitch),
      speed * Math.cos(pitch) * Math.sin(heading),
    ]
    this.flying = true
    this.scale = height >= 100000 ? 100 : 0.03
    this.time = 0
    this.maxQ = pressure(height, speed)
  }
  advance(dt: number, mass: number) {
    const r = this.r,
      v = this.velocity
    const derivative = (pos: Vec, vel: Vec) => {
      const d = norm(pos),
        speed = norm(vel),
        air = aero(d - radius, speed)
      const acceleration = add(
        add([0, 0, 0], pos, -mu / d ** 3),
        vel,
        -air.force / (mass * (speed || 1)),
      )
      return { vel, acceleration, heat: air.heat }
    }
    const a = derivative(r, v)
    const stage = (prev: typeof a, t: number) =>
      derivative(add(r, prev.vel, t), add(v, prev.acceleration, t))
    const b = stage(a, dt / 2),
      c = stage(b, dt / 2),
      d = stage(c, dt)
    const integrate = (x: Vec, key: 'vel' | 'acceleration') =>
      add(add(add(add(x, a[key], dt / 6), b[key], dt / 3), c[key], dt / 3), d[key], dt / 6)
    this.r = integrate(r, 'vel')
    this.velocity = integrate(v, 'acceleration')
    this.time += dt
    this.maxQ = Math.max(this.maxQ, pressure(this.h, this.v))
    if (norm(this.r) <= radius && this.radial <= 0) {
      this.r = add([0, 0, 0], this.r, radius / norm(this.r))
      this.velocity = [0, 0, 0]
      this.flying = false
      this.scale = 1
    }
    return (dt * (a.heat + 2 * b.heat + 2 * c.heat + d.heat)) / 6
  }
  tick(dt: number, mass: number) {
    if (!this.flying || !dt) return 0
    this.scale = this.h < 1000 && this.radial > 0 ? 0.03 : this.h < 100000 ? 1 : 100
    let heat = 0
    for (let left = dt * this.scale; left > 0 && this.flying;) {
      const step = Math.min(left, this.h < 1000 ? 0.0005 : this.h < 100000 ? 0.016 : 0.25)
      heat += this.advance(step, mass)
      left -= step
    }
    return heat
  }
}
