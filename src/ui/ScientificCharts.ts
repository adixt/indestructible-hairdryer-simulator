import { boilingFlux, wien, regime, regimes } from '../core/thermodynamics'
import { muzzle } from '../workers/rk4Ballistics'
import { state, steps } from '../core/state'
import { T } from '../workers/protocol'
export class Charts {
  history = new Float32Array(180)
  temperatures = new Float32Array(180)
  heights = new Float32Array(180)
  reset() {
    this.history.fill(0)
    this.temperatures.fill(0)
    this.heights.fill(0)
  }
  constructor(
    private canvas: HTMLCanvasElement,
    private legend: HTMLElement,
  ) {}
  draw(index: number, b: Float32Array) {
    const ctx = this.canvas.getContext('2d')!,
      k = b[T.Temp],
      v = b[T.V]
    if (!state.paused) {
      this.history.copyWithin(0, 1)
      this.history[179] = v
      this.temperatures.copyWithin(0, 1)
      this.temperatures[179] = Math.log10(k) / 6
      this.heights.copyWithin(0, 1)
      this.heights[179] = b[T.H] / 150000
    }
    ctx.clearRect(0, 0, 520, 230)
    ctx.lineWidth = 1
    ctx.strokeStyle = '#344151'
    for (let i = 0; i <= 4; i++) {
      ctx.beginPath()
      ctx.moveTo(6, 12 + i * 45)
      ctx.lineTo(510, 12 + i * 45)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(6 + i * 126, 12)
      ctx.lineTo(6 + i * 126, 192)
      ctx.stroke()
    }
    const peak = wien(k),
      speed = muzzle(state.depth, steps[state.step].p, state.mass)
    const width = Math.max(1000, peak * 2)
    const maxSpeed = Math.max(18000, speed)
    const marker = [peak / width, (k - 293) / 1300, 1, state.depth / 446, 1, 1][index]
    if (!index) {
      ctx.fillStyle = '#8866f54a'
      ctx.fillRect(6, 12, (504 * 185) / width, 180)
    }
    if (index === 5) {
      ctx.strokeStyle = '#61dec8'
      ctx.beginPath()
      ctx.moveTo(6, 79)
      ctx.lineTo(510, 79)
      ctx.stroke()
      ctx.fillStyle = '#61dec8'
      ctx.fillText('100 km', 12, 72)
    }
    const grad = ctx.createLinearGradient(0, 12, 0, 192)
    grad.addColorStop(0, '#ff853855')
    grad.addColorStop(1, '#ff853800')
    ctx.beginPath()
    for (let i = 0; i <= 252; i++) {
      const x = i / 252
      const ratio = peak / Math.max(1, width * x)
      const y =
        index === 4
          ? this.temperatures[Math.floor(179 * x)]
          : index === 5
            ? this.heights[Math.floor(179 * x)]
            : index === 0
              ? (ratio ** 5 * Math.expm1(4.965)) / Math.expm1(4.965 * ratio)
              : index === 1
                ? boilingFlux(293 + x * 1300, b[T.Pressure]) / 2.1e6
                : index === 2
                  ? Math.abs(this.history[Math.floor(179 * x)]) / maxSpeed
                  : muzzle(x * 446, steps[state.step].p, state.mass) / maxSpeed
      ctx.lineTo(6 + i * 2, 192 - 170 * Math.min(1, y))
    }
    ctx.strokeStyle = '#ff904c'
    ctx.lineWidth = 4
    ctx.stroke()
    ctx.lineTo(510, 192)
    ctx.lineTo(6, 192)
    ctx.fillStyle = grad
    ctx.fill()
    const x = 6 + 504 * Math.max(0, Math.min(marker, 1))
    ctx.beginPath()
    ctx.moveTo(x, 8)
    ctx.lineTo(x, 192)
    ctx.strokeStyle = '#60ddd0'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.fillStyle = '#a1b0c1'
    ctx.font = '20px monospace'
    ctx.fillText(['0', '293 K', 'historia', '0 m', 'historia', 'historia'][index], 6, 222)
    ctx.textAlign = 'right'
    ctx.fillText(
      [Math.round(width) + ' nm', '1593 K', 'teraz', '446 m', 'teraz', 'teraz'][index],
      510,
      222,
    )
    ctx.textAlign = 'left'
    this.legend.textContent = [
      'λ max   ' + peak.toFixed(1) + ' nm',
      regimes[regime(k, b[T.Pressure])],
      'v   ' + (v / 1000).toFixed(2) + ' km/s',
      'v₀   ' + (speed / 1000).toFixed(2) + ' km/s',
      'T   ' + Math.round(k) + ' K · log',
      'h   ' + (b[T.H] / 1000).toFixed(1) + ' km',
    ][index]
  }
}
