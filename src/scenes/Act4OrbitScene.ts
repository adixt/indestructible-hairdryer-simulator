import * as T from 'three/webgpu'
import {
  normalWorld,
  positionWorld,
  cameraPosition,
  vec3,
  vec2,
  texture,
  uv,
  uniform,
  mix,
} from 'three/tsl'
import { shape, bake } from './models'
import { T as M } from '../workers/protocol'

// Seamless synthetic land, cloud and night masks in RGB.
function atlas() {
  const w = 768,
    h = 384,
    data = new Uint8Array(w * h * 4)
  let seed = 42
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < w * h; i++) {
    const lon = ((i % w) * 2 * Math.PI) / w,
      lat = (Math.floor(i / w) / h - 0.5) * Math.PI
    const x = Math.cos(lon) * Math.cos(lat),
      y = Math.sin(lat),
      z = Math.sin(lon) * Math.cos(lat)
    const f =
      Math.sin(6 * x + 2 * z) +
      Math.cos(8 * z + 3 * y) +
      Math.cos(9 * y + 4 * x) +
      0.3 * Math.sin(28 * x + 13 * y) * Math.cos(21 * z) +
      0.12 * Math.sin(86 * y + 42 * z)
    const land = f > 0.52
    const swirl =
      Math.sin(12 * y + 5 * x + 2 * Math.cos(8 * z)) +
      0.55 * Math.cos(32 * y + 7 * x + 5 * Math.sin(9 * x + 6 * z)) +
      0.25 * Math.sin(94 * y + 19 * z) +
      0.15 * rand()
    data[4 * i] = land ? Math.min(255, 80 + f * 46 + rand() * 18) : 0
    data[4 * i + 1] = Math.max(0, Math.min(255, (swirl - 0.38) * 215))
    data[4 * i + 2] =
      land &&
      Math.abs(y) < 0.78 &&
      rand() < 0.12 &&
      Math.cos(31 * x + 17 * z) + Math.sin(25 * y) > 0.85
        ? 255
        : 0
    data[4 * i + 3] = 255
  }
  const map = new T.DataTexture(data, w, h)
  map.wrapS = T.RepeatWrapping
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
export function orbit() {
  const group = new T.Group(),
    lake = new T.Group()
  const sun = vec3(-0.84, 0.5, 0.21).normalize()
  const normal = normalWorld.normalize()
  const view = cameraPosition.sub(positionWorld).normalize()
  const light = normal.dot(sun)
  const day = light.add(0.09).mul(5.5).clamp()
  const map = texture(atlas())
  const offset = uniform(0)
  const coord = uv().add(vec2(offset, 0))
  const cloud = map.sample(coord).g
  const shadow = map.sample(coord.add(vec2(0.006, -0.003))).g
  const ground = mix(
    vec3(0.008, 0.066, 0.19),
    mix(vec3(0.04, 0.23, 0.095), vec3(0.48, 0.33, 0.13), map.r),
    map.r.mul(6).clamp(),
  )
  const ice = normal.y.abs().sub(0.84).mul(11).clamp()
  const albedo = mix(ground, vec3(0.9, 0.95, 1), ice).mul(shadow.mul(0.55).oneMinus())
  const lit = mix(albedo, vec3(0.92, 0.97, 1), cloud.mul(0.92))
  const cities = vec3(3.2, 1.35, 0.32).mul(map.b).mul(day.oneMinus()).mul(cloud.oneMinus())
  const surface = new T.MeshBasicNodeMaterial()
  surface.colorNode = lit
    .mul(light.max(0).mul(1.7).add(0.03))
    .add(cities)
    .add(vec3(0.005, 0.012, 0.034))
  const globe = new T.Mesh(new T.SphereGeometry(75, 144, 96), surface)
  globe.position.y = -75
  // Single-scattering phase functions. Approximate optical thickness along
  // the curved limb, attenuating the night side across the terminator.
  const shell = new T.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const cosine = view.dot(sun).negate().clamp(-1, 1)
  const rayleigh = cosine.mul(cosine).add(1).mul(0.75)
  const g = 0.76
  const mie = cosine
    .mul(-2 * g)
    .add(1 + g * g)
    .pow(-1.5)
    .mul(1 - g * g)
  const rim = normal.dot(view).abs().oneMinus().pow(3.5)
  shell.colorNode = vec3(0.13, 0.48, 1.6)
    .mul(rayleigh)
    .add(vec3(1, 0.75, 0.49).mul(mie).mul(0.16))
  shell.opacityNode = rim.mul(day.mul(0.8).add(0.14))
  globe.add(new T.Mesh(new T.SphereGeometry(76.45, 144, 96), shell))
  group.add(globe)
  shape(lake, new T.CylinderGeometry(23, 23, 0.4, 56), 0x147da0, 0, -0.2, 0)
  for (let i = 0; i < 38; i++)
    shape(
      lake,
      new T.IcosahedronGeometry(3 + 2 * Math.cos(i * 13)),
      0xb8e0e6,
      21 * Math.cos(i),
      0,
      21 * Math.sin(i),
    )
  bake(lake)
  group.add(lake)
  const jet = new T.Mesh(
    new T.ConeGeometry(1.8, 1, 24),
    new T.MeshBasicMaterial({ color: 0xb6edff, transparent: true, opacity: 0.64 }),
  )
  group.add(jet)
  const stars = new Float32Array(4500)
  for (let i = 0; i < stars.length; i++) stars[i] = (Math.random() - 0.5) * 1400
  const sky = new T.Points(
    new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(stars, 3)),
    new T.PointsMaterial({ size: 1.35, color: 0xffffff }),
  )
  group.add(sky)
  const points = new T.BufferAttribute(new Float32Array(1024 * 3), 3)
  const track = new T.Line(
    new T.BufferGeometry().setAttribute('position', points),
    new T.LineBasicMaterial({ color: 0x63ffe4 }),
  )
  track.frustumCulled = false
  const marker = new T.Mesh(
    new T.SphereGeometry(1.6, 20, 12),
    new T.MeshBasicMaterial({ color: 0xff9d32 }),
  )
  const plasma = new T.Mesh(
    new T.SphereGeometry(1.1, 24, 16),
    new T.MeshBasicMaterial({
      color: 0x62cfff,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  // Faint reference circle in the launch plane. The bright trace is sampled flight history.
  const circle = new T.Line(
    new T.BufferGeometry().setFromPoints(
      Array.from({ length: 257 }, (_, i) => {
        const angle = (Math.PI * i) / 128
        return new T.Vector3(Math.cos(angle), Math.sin(angle), 0)
      }),
    ),
    new T.LineBasicMaterial({
      color: 0x79c6da,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    }),
  )
  circle.position.y = -75
  group.add(track, marker, plasma, circle)
  let count = 0,
    last = -1,
    epoch = -1,
    global = false
  function update(pos: T.Vector3, b: Float32Array, id: number) {
    const h = b[M.H],
      spatial = !!b[M.Spatial],
      time = b[M.FlightTime]
    const distant = spatial && h >= 100000
    if (epoch !== id || distant !== global || time < last) {
      epoch = id
      global = distant
      count = 0
      last = -1
    }
    if (spatial && (last < 0 || time - last >= (global ? 6 : 0.04))) {
      if (count === points.count) {
        points.array.copyWithin(0, 3)
        count--
      }
      points.setXYZ(count++, pos.x, pos.y, pos.z)
      points.needsUpdate = true
      last = time
    }
    track.geometry.setDrawRange(0, count)
    track.visible = spatial
    circle.visible = global && b[M.Eccentricity] < 0.0001
    circle.rotation.y = (b[M.Inclination] * Math.PI) / 180
    circle.scale.setScalar(Math.hypot(pos.x, pos.y + 75, pos.z))
    marker.visible = global || (!spatial && h > 25000)
    marker.scale.setScalar(global ? 1.35 : 1 + Math.min(1, pos.y / 150))
    marker.position.copy(pos)
    plasma.position.copy(pos)
    plasma.material.opacity =
      Math.min(0.95, b[M.AeroPower] / 2e8) * Math.min(1, Math.max(0, (b[M.V] - 2800) / 3000))
    plasma.visible = spatial && plasma.material.opacity > 0.001
    plasma.scale.setScalar(1 + plasma.material.opacity * 1.6)
    jet.scale.y = pos.length()
    jet.position.copy(pos).multiplyScalar(0.5)
    jet.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), pos.clone().normalize())
    jet.visible = h > 0 && h < 70000
    globe.visible = spatial ? global : h > 25000
    lake.visible = !globe.visible
    sky.visible = h > 10000
    globe.rotation.y = time * 7.292115e-5
    offset.value = time * 0.000016
  }
  return { group, update }
}
