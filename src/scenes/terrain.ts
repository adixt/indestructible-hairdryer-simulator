import * as T from 'three/webgpu'
import { biomeAt, curve, elevation, surface } from '../core/geology'
import { bake, shape } from './models'

function landscape(n: number) {
  const group = new T.Group()
  for (const sea of [false, true]) {
    const g = new T.PlaneGeometry(180, 60, n, n / 3)
    g.rotateX(-Math.PI / 2)
    const pos = g.attributes.position
    const colors = new Float32Array(3 * pos.count)
    const tint = new T.Color()
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        z = pos.getZ(i),
        h = elevation(x, z)
      pos.setY(i, sea ? curve(x, z) : Math.max(curve(x, z) - 4.5, surface(x, z)))
      const biome = biomeAt(x)
      const color = sea
        ? h < -280
          ? 0x125079
          : 0x268eaa
        : h < 42
          ? 0xc6b898
          : h > 1150
            ? 0xf2f9ff
            : biome === 0
              ? h > 370
                ? 0xe4f6ff
                : 0x91c9db
              : biome === 1
                ? 0x507c45
                : h > 600
                  ? 0x888280
                  : 0x977153
      tint
        .setHex(color)
        .multiplyScalar(sea ? 1 : 0.94 + 0.06 * Math.sin(1.7 * x + Math.cos(z) * 3))
        .toArray(colors, i * 3)
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    g.computeVertexNormals()
    group.add(
      new T.Mesh(
        g,
        new T.MeshStandardMaterial({ vertexColors: true, roughness: sea ? 0.23 : 0.87 }),
      ),
    )
  }
  // Expose folded beds along the seaward edge of the cutaway.
  for (let layer = 0; layer < 3; layer++) {
    const g = new T.PlaneGeometry(180, 1, n, 1)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        level = layer + (p.getY(i) < 0 ? 1 : 0)
      p.setXYZ(i, x, curve(x, 30) - level * 2 + Math.sin(x * 0.18 + level) * level * 0.28, 30)
    }
    g.computeVertexNormals()
    group.add(
      new T.Mesh(
        g,
        new T.MeshStandardMaterial({
          color: [0x876349, 0xc79965, 0x514b53][layer],
          side: T.DoubleSide,
        }),
      ),
    )
  }
  const trees = new T.Group()
  const cone = new T.ConeGeometry(1, 1, 6)
  for (let i = 0; i < n * 3; i++) {
    const x = 28 * Math.sin(i * 2.399),
      z = 16 * Math.cos(i * 13.7) - 7
    if (Math.abs(z) < 2 || elevation(x, z) < 55) continue
    const h = 1.2 + 1.6 * Math.cos(i * 3.47) ** 2
    shape(trees, cone, i % 3 ? 0x194f3a : 0x2b6444, x, surface(x, z) + h * 0.43, z).scale.set(
      0.64,
      h,
      0.64,
    )
  }
  bake(trees)
  group.add(trees)
  return group
}

export function terrain() {
  const lod = new T.LOD()
  lod.addLevel(landscape(288), 0)
  lod.addLevel(landscape(144), 125, 0.08)
  lod.addLevel(landscape(72), 245, 0.08)
  const clouds = new T.Group()
  const vapor = new T.MeshBasicMaterial({
    color: 0xf4faff,
    transparent: true,
    opacity: 0.27,
    depthWrite: false,
  })
  const puffs = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), vapor, 72)
  const pose = new T.Object3D()
  for (let i = 0; i < 72; i++) {
    const j = Math.floor(i / 6)
    pose.position.set(
      -79 + 14 * j + 4 * Math.sin(i * 4.2),
      16 + 6 * Math.cos(j) + Math.sin(i),
      -16 + 8 * Math.sin(j) + 2 * Math.cos(i),
    )
    pose.scale.set(3.2, 1.3 + 0.7 * Math.sin(i), 2.3)
    pose.updateMatrix()
    puffs.setMatrixAt(i, pose.matrix)
  }
  clouds.add(puffs)
  return { lod, clouds }
}
