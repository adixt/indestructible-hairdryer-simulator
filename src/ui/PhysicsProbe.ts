import { sample } from '../fluids/field'
import { Raycaster, Vector2, Plane, Vector3 } from 'three/webgpu'
import { center, samples, span, state, steps } from '../core/state'
import { flux, wind } from '../core/thermodynamics'
import type { World } from '../scenes/world'

export function probe(w: World, el: HTMLElement) {
  const ray = new Raycaster(),
    uv = new Vector2(),
    point = new Vector3(),
    floor = new Plane(new Vector3(0, 1, 0), 0)
  const canvas = w.renderer.domElement
  canvas.addEventListener('pointermove', (ev) => {
    el.hidden = true
    if (!state.probe || w.act > 2) return
    const bounds = canvas.getBoundingClientRect()
    const x = ev.clientX - bounds.left,
      y = ev.clientY - bounds.top
    uv.set((x / bounds.width) * 2 - 1, 1 - (y / bounds.height) * 2)
    ray.setFromCamera(uv, w.camera)
    if (!ray.ray.intersectPlane(floor, point)) return
    const ix = Math.floor(((point.x - center) / span + 0.5) * samples),
      iz = Math.floor((point.z / span + 0.5) * samples)
    if (ix < 0 || iz < 0 || ix >= samples || iz >= samples) return
    const i = (ix + iz * samples) * 4,
      grid = w.field.grid,
      k = grid[i] + 293.15
    point.y = -grid[i + 2]
    const d = point.distanceTo(w.box.g.position),
      p = steps[state.step].p
    const air = sample(w.flow, point.x, 0.7, point.z)
    el.hidden = false
    el.style.left = Math.max(0, Math.min(x + 10, bounds.width - 206)) + 'px'
    el.style.top = Math.min(y + 10, bounds.height - 162) + 'px'
    el.innerText =
      'Sonda · ' +
      (grid[i + 3] > 0.01 ? 'Metal' : k > 1450 ? 'Magma' : k > 580 ? 'Zwęglenie' : 'Ciało stałe') +
      '\n' +
      point
        .toArray()
        .map((a) => a.toFixed(2))
        .join(' / ') +
      ' m\n' +
      k.toFixed(1) +
      ' K · ' +
      (flux(p, d * d) / 1000).toPrecision(3) +
      ' kW/m²\nWiatr ' +
      (air ? Math.hypot(air.x, air.y, air.z) : wind(p, d)).toFixed(2) +
      ' m/s' +
      (air
        ? '\nGaz · ' +
          (air.heat + 293.15).toFixed(1) +
          ' K · Δp ' +
          air.pressure.toFixed(2) +
          ' Pa\nDym ' +
          (100 * air.smoke).toFixed(1) +
          ' · Para ' +
          (100 * air.vapor).toFixed(1) +
          ' / 100'
        : '')
  })
  canvas.addEventListener('pointerleave', () => (el.hidden = true))
}
