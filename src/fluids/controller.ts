import { state, steps } from '../core/state'
import { actOf } from '../core/scaleDirector'
import { T } from '../workers/protocol'
import { dt, nozzle, type Input, type Frame } from './field'

export class FlowController {
  private worker?: Worker
  private busy = false
  private generation = 0
  private epoch = -1
  private time = 0
  private profile = -1
  private vapor = 0
  constructor(
    private webgl: boolean,
    private publish: (frame?: Frame) => void,
  ) {}
  sync() {
    const profile = actOf(state) > 2 ? -1 : state.flow
    if (this.epoch === state.epoch && this.profile === profile) return
    if (this.epoch !== state.epoch) this.time = this.vapor = 0
    this.epoch = state.epoch
    this.profile = profile
    this.generation++
    this.worker?.terminate()
    this.worker = undefined
    this.busy = false
    this.publish()
    if (profile < 0) return
    const worker = (this.worker = new Worker(new URL('./flow.worker.ts', import.meta.url), {
      type: 'module',
    }))
    worker.onmessage = ({ data }: MessageEvent<Frame>) => {
      if (data.generation !== this.generation) return
      this.busy = false
      this.publish(data)
    }
    worker.onerror = () => {
      if (this.worker !== worker) return
      this.worker = undefined
      worker.terminate()
      this.publish()
    }
  }
  update(b: Float32Array) {
    const elapsed = b[T.Time] - this.time
    if (this.busy || !this.worker || state.paused || elapsed < dt) return
    const jet = Math.min(9, Math.log1p(steps[state.step].p / 500) * 1.8)
    const stepsDue = Math.floor(elapsed / dt)
    const msg: Input = {
      generation: this.generation,
      profile: this.profile === 0 && this.webgl ? 1 : this.profile,
      axis: nozzle(b),
      x: b[0],
      y: b[1],
      z: b[2],
      jet,
      hot: Math.max(0, Math.min(450, b[T.Ceiling] - 293.15)),
      smoke: Math.min(2, Math.max(0, b[T.SootRate] * 450)),
      vapor: Math.min(2, (Math.max(0, b[T.Vapor] + b[T.Reboiled] - this.vapor) / elapsed) * 100),
      door: state.door,
      window: !!b[T.Window],
      mask: b[T.Mask],
      steps: Math.min(stepsDue, 3),
    }
    this.vapor = b[T.Vapor] + b[T.Reboiled]
    this.time += stepsDue * dt
    this.busy = true
    this.worker.postMessage(msg)
  }
}
