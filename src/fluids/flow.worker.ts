import { type Input, type Frame } from './field'
import { PlaneFlow } from './plane'
import { Volume } from './volume'

// One request in flight. GPU readback never blocks rendering or the Rapier worker.
let volume: Volume | undefined, plane: PlaneFlow | undefined
self.onmessage = async ({ data: s }: MessageEvent<Input>) => {
  let data: Float32Array | undefined
  if (s.profile !== 1 && !plane) {
    try {
      volume ??= await Volume.create(s.profile || 64)
      data = await volume.run(s)
    } catch (error) {
      console.warn('CFD WebGPU → 2D', error)
      volume?.dispose()
      volume = undefined
    }
  }
  if (!data) {
    plane ??= new PlaneFlow()
    for (let i = 0; i < s.steps; i++) plane.step(s)
    data = plane.read()
  }
  const frame: Frame = {
    data,
    size: volume?.n ?? 128,
    depth: volume ? 16 : 1,
    generation: s.generation,
    fallback: !volume && s.profile !== 1,
  }
  self.postMessage(frame, { transfer: [data.buffer] })
}
