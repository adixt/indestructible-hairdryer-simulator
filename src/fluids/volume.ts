import shader from './volume.wgsl?raw'
import { side, stride, type Input } from './field'
const bytes = side ** 3 * stride * 4
export class Volume {
  private params: GPUBuffer
  private result: GPUBuffer
  private staging: GPUBuffer
  private groups: GPUBindGroup[]
  private kernels: GPUComputePipeline[]
  private constructor(
    private device: GPUDevice,
    readonly n: number,
  ) {
    const buffer = (size: number, usage: number) => {
      const b = device.createBuffer({ size, usage })
      return b
    }
    const U = GPUBufferUsage
    this.params = buffer(64, U.UNIFORM | U.COPY_DST)
    this.result = buffer(bytes, U.STORAGE | U.COPY_SRC)
    this.staging = buffer(bytes, U.MAP_READ | U.COPY_DST)
    const fields = [4, 2, 4, 2, 1, 1, 1].map((width) => buffer(n ** 3 * width * 4, U.STORAGE))
    const layout = device.createBindGroupLayout({
      entries: Array.from({ length: 9 }, (_, binding) => ({
        binding,
        visibility: GPUShaderStage.COMPUTE,
        buffer: { type: binding ? 'storage' : 'uniform' },
      })),
    })
    this.groups = [0, 1].map(() => {
      const resources = [this.params, ...fields, this.result]
      ;[fields[4], fields[5]] = [fields[5], fields[4]]
      return device.createBindGroup({
        layout,
        entries: resources.map((buffer, binding) => ({ binding, resource: { buffer } })),
      })
    })
    const pipelineLayout = device.createPipelineLayout({ bindGroupLayouts: [layout] })
    const module = device.createShaderModule({ code: shader.replace('GRID_SIZE', String(n)) })
    this.kernels = ['transport', 'divergence', 'jacobi', 'project', 'reduce'].map((entryPoint) =>
      device.createComputePipeline({ layout: pipelineLayout, compute: { module, entryPoint } }),
    )
  }
  static async create(n: number) {
    if (![64, 96, 128, 192].includes(n)) throw Error('Siatka CFD')
    const adapter = await navigator.gpu?.requestAdapter()
    if (!adapter || adapter.limits.maxStorageBufferBindingSize < 16 * n ** 3)
      throw Error('Brak WebGPU lub pamięci')
    const device = await adapter.requestDevice()
    device.pushErrorScope('validation')
    device.pushErrorScope('out-of-memory')
    try {
      const model = new Volume(device, n)
      const memory = await device.popErrorScope(),
        error = await device.popErrorScope()
      if (memory || error) throw Error((memory ?? error)!.message)
      return model
    } catch (e) {
      device.destroy()
      throw e
    }
  }
  async run(s: Input) {
    const d = this.device
    d.queue.writeBuffer(
      this.params,
      0,
      new Float32Array([
        s.x,
        s.y,
        s.z,
        s.jet,
        s.hot,
        s.smoke,
        s.vapor,
        +s.door,
        s.mask & 112,
        s.mask & 15,
        +s.window,
        s.mask & 512,
        ...s.axis,
        0,
      ]),
    )
    const enc = d.createCommandEncoder()
    const pass = enc.beginComputePass()
    const dispatch = (kernel: number, group = 0, count = this.n / 4) => {
      pass.setPipeline(this.kernels[kernel])
      pass.setBindGroup(0, this.groups[group])
      pass.dispatchWorkgroups(count, count, count)
    }
    for (let j = 0; j < s.steps; j++) {
      dispatch(0)
      dispatch(1)
      for (let i = 0; i < 16; i++) dispatch(2, i % 2)
      dispatch(3)
    }
    dispatch(4, 0, side / 4)
    pass.end()
    enc.copyBufferToBuffer(this.result, 0, this.staging, 0, bytes)
    d.queue.submit([enc.finish()])
    await this.staging.mapAsync(GPUMapMode.READ)
    const out = new Float32Array(this.staging.getMappedRange().slice(0))
    this.staging.unmap()
    if (!out.every(Number.isFinite)) throw Error('Niestabilność CFD')
    return out
  }
  dispose() {
    this.device.destroy()
  }
}
