import { FlowController } from './fluids/controller'
import './style.css'
import { state } from './core/state'
import { AudioEngine } from './core/audioEngine'
import { makeRenderer, Quality } from './gpu/renderer'
import { World } from './scenes/world'
import { Hud, el } from './ui/HudRoot'
import { probe } from './ui/PhysicsProbe'
import { T, type Message, type Reply } from './workers/protocol'

async function boot() {
  const renderer = await makeRenderer(el('scene') as HTMLCanvasElement)
  const worker = new Worker(new URL('./workers/physics.worker.ts', import.meta.url), {
    type: 'module',
  })
  const audio = new AudioEngine(),
    quality = new Quality()
  const send = (data: Message, transfer: Transferable[] = []) => worker.postMessage(data, transfer)
  const world = new World(renderer, (heights) =>
    send({ type: 'terrain', heights, epoch: state.epoch }, [heights.buffer]),
  )
  let currentFlow: import('./fluids/field').Frame | undefined
  const flow = new FlowController('isWebGLBackend' in renderer.backend, (frame) => {
    world.flow = frame
    currentFlow = frame
    send({ type: 'flow', epoch: state.epoch, frame })
  })
  const resize = () => {
    world.quality(quality.level)
    world.resize(el('viewport').clientWidth, el('viewport').clientHeight, quality.ratio)
  }
  resize()
  new ResizeObserver(resize).observe(el('viewport'))
  let elapsed = 0
  let epoch = -1,
    dirty = false
  let current = new Float32Array(T.Count)
  const hud = new Hud(
    () => {
      dirty = true
      if (epoch !== state.epoch) {
        elapsed = 0
        world.field.reset()
        audio.queue.length = 0
        epoch = state.epoch
      }
      if (state.paused) audio.update(0, current[T.H], state.step, true)
      send({ type: 'settings', settings: state })
      flow.sync()
    },
    (kind) => {
      dirty = true
      if (kind < 0) world.field.cool()
      send({ type: 'item', kind })
    },
    audio,
    quality,
    resize,
  )
  probe(world, el('probe'))
  const tick = { type: 'tick', buffer: new Float32Array(T.Count), dt: 0 } satisfies Message
  const transfer: Transferable[] = [tick.buffer.buffer]
  let busy = false,
    ready = false,
    frames = 0,
    last = performance.now(),
    sample = last
  worker.onerror = () => (el('running').textContent = 'Błąd silnika fizyki')
  worker.onmessage = ({ data }: MessageEvent<Reply>) => {
    busy = false
    if (data.epoch !== state.epoch) {
      tick.buffer = data.buffer
      return
    }
    tick.buffer = current
    current = data.buffer
    flow.update(current)
    world.receive(current)
    ready = true
    if (current[T.Blast]) {
      const far = state.scenario === 'thunder'
      audio.schedule(
        current[T.Blast],
        far ? 2000 : world.camera.position.distanceTo(world.box.g.position),
        far ? 293.15 : current[T.Ceiling],
        current[T.Time],
      )
    }
    if (audio.update(current[T.Time], current[T.H], state.step, state.paused)) world.shake = 0.23
  }
  function frame(now: number) {
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000))
    last = now
    if (!state.paused) {
      hud.tour.tick(dt)
      elapsed += dt
    }
    if (!busy && (!ready || !state.paused || dirty)) {
      dirty = false
      busy = true
      tick.dt = state.paused ? 0 : Math.min(0.1, elapsed)
      elapsed -= tick.dt
      transfer[0] = tick.buffer.buffer
      send(tick, transfer)
    }
    if (ready && world.epoch === state.epoch) {
      world.draw(state.paused ? 0 : dt, current, quality.count)
      frames++
    }
    requestAnimationFrame(frame)
  }
  // Sample the HUD independently of rendering. Reuse the two transfer buffers
  // until the worker has finished with the previous frame.
  setInterval(() => {
    if (ready && world.epoch === state.epoch) hud.refresh(current, currentFlow)
  }, 100)
  setInterval(() => {
    if (!ready || document.hidden) {
      sample = performance.now()
      frames = 0
      return
    }
    const now = performance.now()
    const fps = Math.round((1000 * frames) / (now - sample))
    sample = now
    frames = 0
    if (quality.sample(fps)) resize()
    el('perf').textContent =
      ('isWebGLBackend' in renderer.backend ? 'WebGL2' : 'WebGPU') +
      '   ·   ' +
      fps +
      ' FPS   ·   ' +
      (quality.auto ? 'Auto' : ['Niska', 'Średnia', 'Wysoka'][quality.level])
  }, 1000)

  requestAnimationFrame(frame)
}
boot().catch((error) => {
  el('running').textContent = 'Nie udało się uruchomić 3D. Sprawdź WebGL2.'
  console.error(error)
})
