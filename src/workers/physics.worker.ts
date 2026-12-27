import type { Simulation } from './physics'
import type { Message, Reply } from './protocol'

let sim: Simulation
async function loadPhysics() {
  const [{ default: R }, { Simulation }] = await Promise.all([
    import('@dimforge/rapier3d-compat'),
    import('./physics'),
  ])
  await R.init()
  return Simulation
}
let ready: ReturnType<typeof loadPhysics> | undefined
self.onmessage = async ({ data }: MessageEvent<Message>) => {
  const Simulation = await (ready ??= loadPhysics())
  switch (data.type) {
    case 'settings':
      if (!sim || sim.s.epoch !== data.settings.epoch) {
        sim?.world.free()
        sim = new Simulation(data.settings)
      } else sim.configure(data.settings)
      break
    case 'item':
      sim.spawn(data.kind)
      break
    case 'flow':
      if (sim?.s.epoch === data.epoch) sim.flow = data.frame
      break
    case 'terrain':
      if (sim.s.epoch === data.epoch) sim.setTerrain(data.heights)
      break
    case 'tick':
      sim.tick(data.dt, data.buffer)
      self.postMessage({ epoch: sim.s.epoch, buffer: data.buffer } satisfies Reply, {
        transfer: [data.buffer.buffer],
      })
  }
}
