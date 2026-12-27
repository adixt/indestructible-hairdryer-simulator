import { dt, side, stride, vent, type Input } from './field'

// XZ slice at 1.4 m. Vertical speed is a buoyancy tracer, not a third axis.
export class PlaneFlow {
  readonly n = 128
  readonly h = 6 / this.n
  readonly count = this.n ** 2
  velocity = new Float32Array(this.count * 6)
  private tmp = new Float32Array(this.velocity.length)
  private p = new Float32Array(this.count)
  private next = new Float32Array(this.count)
  private div = new Float32Array(this.count)
  private open = new Uint8Array(this.count)
  divergence() {
    const { n, velocity: v, div } = this
    let sum = 0
    for (let i = 0; i < this.count; i++) {
      const j = i * 6
      const d = v[j] - (i % n ? v[j - 6] : 0) + v[j + 2] - (i >= n ? v[j - 6 * n + 2] : 0)
      div[i] = d
      sum += d * d
    }
    return Math.sqrt(sum / this.count) / this.h
  }
  project() {
    const { velocity: v, n, div, open } = this
    this.divergence()
    for (let iteration = 0; iteration < 16; iteration++) {
      const { p, next } = this
      for (let i = 0; i < this.count; i++) {
        const x = i % n
        next[i] = open[i]
          ? 0
          : ((x ? p[i - 1] : p[i]) +
              (x < n - 1 ? p[i + 1] : p[i]) +
              (i >= n ? p[i - n] : p[i]) +
              (i + n < this.count ? p[i + n] : p[i]) -
              div[i]) *
            0.25
      }
      this.p = next
      this.next = p
    }
    for (let i = 0; i < this.count; i++) {
      if (i % n < n - 1) v[i * 6] -= this.p[i + 1] - this.p[i]
      if (i + n < this.count) v[i * 6 + 2] -= this.p[i + n] - this.p[i]
    }
  }
  step(s: Input) {
    const { n, h, velocity: v, tmp: u } = this
    for (let i = 0; i < this.count; i++) {
      const j = i * 6,
        a = i % n,
        b = Math.floor(i / n)
      const x = (a + 0.5) * h - 3,
        z = (b + 0.5) * h - 3
      const tx = Math.max(0, Math.min(n - 1.001, a - (v[j] * dt) / h))
      const tz = Math.max(0, Math.min(n - 1.001, b - (v[j + 2] * dt) / h))
      const k = 6 * (Math.floor(tx) + Math.floor(tz) * n),
        fx = tx % 1,
        fz = tz % 1
      const exhaust = vent(s, x, 1.4, z)
      this.open[i] = +exhaust
      for (let c = 0; c < 6; c++) {
        const l = k + c,
          m = l + 6 * n
        u[j + c] =
          ((v[l] * (1 - fx) + v[l + 6] * fx) * (1 - fz) + (v[m] * (1 - fx) + v[m + 6] * fx) * fz) *
          (exhaust ? 0.76 : s.mask & 512 ? 0.97 : 0.992)
      }
      const dx = x - s.x - 0.52 * s.axis[0],
        dz = z - s.z - 0.52 * s.axis[2]
      if (Math.abs(dx) + Math.abs(dz) < 1.35) {
        const w = Math.exp(-14 * (dx * dx + dz * dz)) * dt
        u[j] += w * 6 * (s.jet * (s.axis[0] - 0.6 * dz) - u[j])
        u[j + 2] += w * 6 * (s.jet * (s.axis[2] + 0.6 * dx) - u[j + 2])
        u[j + 3] += w * 4 * (s.hot - u[j + 3])
        u[j + 4] += w * s.smoke
        u[j + 5] += w * s.vapor
      }
      u[j + 1] = Math.min(6, u[j + 1] * 0.97 + (dt * 9.81 * u[j + 3]) / (293 + u[j + 3]))
      u[j + 4] = Math.min(1, u[j + 4])
      u[j + 5] = Math.min(1, u[j + 5])
      if (a === n - 1) u[j] = 0
      if (b === n - 1) u[j + 2] = 0
    }
    this.tmp = v
    this.velocity = u
    this.project()
  }
  read() {
    const out = new Float32Array(side * side * stride)
    const scale = this.n / side
    for (let i = 0; i < this.count; i++) {
      const dst =
        stride * (Math.floor((i % this.n) / scale) + side * Math.floor(i / this.n / scale))
      for (let c = 0; c < 6; c++) out[dst + c] += this.velocity[6 * i + c] / (scale * scale)
      // Interface with the ambient layer, per metre of slice thickness.
      for (const delta of [1, this.n]) {
        if (delta === 1 ? i % this.n === this.n - 1 : i + delta >= this.count) continue
        const normal = this.open[i + delta] - this.open[i]
        if (!normal) continue
        const speed = normal * this.velocity[6 * i + (delta === 1 ? 0 : 2)]
        out[dst + 8] += 1.2 * this.h * Math.max(0, speed)
        out[dst + 9] += 1.2 * this.h * Math.max(0, -speed)
        out[dst + 10] += 1.2 * this.h * speed * speed
      }
      out[dst + 6] += (this.p[i] * 1.2 * this.h) / dt / (scale * scale)
    }
    return out
  }
}
