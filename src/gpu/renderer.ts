import { PCFShadowMap, AgXToneMapping, WebGPURenderer } from 'three/webgpu'

export async function makeRenderer(canvas: HTMLCanvasElement) {
  const renderer = new WebGPURenderer({
    canvas,
    forceWebGL: location.search.includes('webgl'),
    antialias: false,
  })
  await renderer.init()
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  renderer.toneMapping = AgXToneMapping
  renderer.toneMappingExposure = 1.35
  return renderer
}
const pixelRatios = [0.75, 1, 1.5]
const particleCounts = [8000, 48000, 250000]
export class Quality {
  level = innerWidth < 760 ? 0 : 1
  auto = true
  slow = 0
  fast = 0
  set(mode: number) {
    this.auto = mode < 0
    this.level = this.auto ? (innerWidth < 760 ? 0 : 1) : mode
    this.slow = this.fast = 0
  }
  get ratio() {
    return Math.min(devicePixelRatio, pixelRatios[this.level])
  }
  get count() {
    return particleCounts[this.level]
  }
  sample(fps: number) {
    if (!this.auto) return false
    this.slow = fps < 38 ? this.slow + 1 : 0
    this.fast = fps > 56 ? this.fast + 1 : 0
    const prev = this.level
    if (this.slow >= 2) this.level = Math.max(0, this.level - 1)
    if (this.fast >= 6) this.level = Math.min(2, this.level + 1)
    if (prev === this.level) return false
    this.slow = this.fast = 0
    return true
  }
}
