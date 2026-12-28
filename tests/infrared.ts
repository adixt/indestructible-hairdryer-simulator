import * as THREE from 'three/webgpu'
import { Infrared } from '../src/science/views'
import { makeRenderer } from '../src/gpu/renderer'
import { T, capacity } from '../src/workers/protocol'
import type { World } from '../src/scenes/world'

export async function check() {
  const canvas = document.createElement('canvas')
  const renderer = await makeRenderer(canvas)
  renderer.setSize(128, 128)
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 10)
  camera.position.z = 3
  const ir = new Infrared()
  const light = new THREE.DirectionalLight()
  ir.scene.add(light)
  const world = {
    act: 3,
    camera,
    renderer,
    box: { g: new THREE.Group() },
    objects: Array.from({ length: capacity }, () => ({ visible: false })),
  } as unknown as World
  const b = new Float32Array(T.Temp + 1)
  const capture = (k: number) => {
    b[T.Temp] = k
    ir.render(world, b)
    return canvas.toDataURL()
  }
  const first = capture(900)
  light.intensity = 9000
  renderer.toneMappingExposure = 10
  const second = capture(900)
  return {
    invariant: first === second,
    responsive: second !== capture(1400),
    backend: renderer.backend.constructor.name,
  }
}
