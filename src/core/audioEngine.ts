import { soundSpeed } from './thermodynamics'
import { EventBit } from '../workers/protocol'

export class AudioEngine {
  ctx?: AudioContext
  master?: GainNode
  hum?: GainNode
  noise?: AudioBuffer
  enabled = false
  volume = 0.65
  analyser?: AnalyserNode
  bins = new Uint8Array(32)
  queue: { time: number; event: number }[] = []
  toggle() {
    if (!this.ctx) {
      const c = (this.ctx = new AudioContext())
      this.master = c.createGain()
      this.analyser = c.createAnalyser()
      this.analyser.fftSize = 64
      this.master.connect(this.analyser).connect(c.destination)
      this.hum = c.createGain()
      this.hum.gain.value = 0
      this.hum.connect(this.master)
      const motor = c.createOscillator()
      motor.type = 'triangle'
      motor.frequency.value = 95
      motor.connect(this.hum)
      motor.start()
      this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate)
      const samples = this.noise.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    }
    this.ctx.resume()
    this.enabled = !this.enabled
  }
  schedule(event: number, distance: number, k: number, t: number) {
    const item = { time: t + distance / soundSpeed(k), event }
    this.queue.push(item)
    this.queue.sort((a, b) => a.time - b.time)
  }
  update(t: number, alt: number, step: number, paused = false) {
    const c = this.ctx,
      volume = this.enabled && !paused ? this.volume * Math.max(0, 1 - alt / 100000) : 0
    if (c) {
      this.master!.gain.setTargetAtTime(volume, c.currentTime, 0.02)
      this.hum!.gain.setTargetAtTime(step * 0.004, c.currentTime, 0.1)
    }
    if (paused) return false
    let arrived = false
    while (this.queue.length && this.queue[0].time <= t) {
      const { event } = this.queue.shift()!
      arrived = true
      if (!c || !volume) continue
      const src = c.createBufferSource(),
        filter = c.createBiquadFilter(),
        gain = c.createGain()
      src.buffer = this.noise!
      filter.frequency.value = event & EventBit.Glass ? 3500 : event & EventBit.Steam ? 1200 : 120
      gain.gain.value = 0.45
      gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.85)
      src.connect(filter).connect(gain).connect(this.master!)
      src.start()
    }
    return arrived
  }
}
