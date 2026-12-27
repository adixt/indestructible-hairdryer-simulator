import * as THREE from 'three/webgpu'
import { float, vec2, vec3, vec4, dot, mix, screenUV, texture, uniform } from 'three/tsl'
import { state } from '../core/state'

export class Optics {
  private target = new THREE.RenderTarget(1, 1, { type: THREE.HalfFloatType })
  private quad: THREE.QuadMesh
  private flir = uniform(0)
  private haze = uniform(0)
  private center = uniform(new THREE.Vector2())
  private t = uniform(0)
  private pos = new THREE.Vector3()
  constructor(private renderer: THREE.WebGPURenderer) {
    const mat = new THREE.NodeMaterial()
    const uv = screenUV
    const p = uv.sub(this.center)
    const heat = p.x.mul(12).add(this.t).sin().mul(0.018).add(p.x)
    const envelope = heat
      .mul(heat)
      .mul(-145)
      .sub(p.y.add(0.17).mul(p.y.add(0.17)).mul(22))
      .exp()
    // Gladstone–Dale: n - 1 = K rho. Deflect the ray along the density gradient.
    const rho = float(1.225).sub(envelope.mul(this.haze))
    const gradient = vec2(rho.dFdx(), rho.dFdy()).mul(0.000226)
    const rgb = texture(this.target.texture, uv.add(gradient.mul(1550))).rgb
    const l = dot(rgb, vec3(0.2126, 0.7152, 0.0722))
      .mul(1.8)
      .add(0.001)
      .pow(0.52)
      .clamp()
    const iron = mix(
      mix(vec3(0.005, 0.001, 0.04), vec3(0.42, 0.015, 0.6), l.mul(3).clamp()),
      vec3(2, 0.22, 0.025),
      l.sub(0.3).mul(3).clamp(),
    )
    const color = mix(iron, vec3(3, 3, 1.6), l.sub(0.63).mul(2.7).clamp())
    mat.fragmentNode = vec4(mix(rgb, color, this.flir), 1)
    this.quad = new THREE.QuadMesh(mat)
  }
  resize(w: number, h: number) {
    this.target.setSize(w, h)
  }
  render(scene: THREE.Scene, camera: THREE.Camera, box: THREE.Vector3, k: number, t: number) {
    const r = this.renderer
    this.flir.value = +state.flir
    this.haze.value = state.schlieren ? Math.min(1.2, 0.35 + (k - 293) / 550) : 0
    this.t.value = t * 4
    const p = this.pos.copy(box).project(camera)
    this.center.value.set(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5)
    r.setRenderTarget(this.target)
    r.render(scene, camera)
    r.setRenderTarget(null)
    this.quad.render(r)
  }
}
