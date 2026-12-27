// Fixed local domain in metres. Reduced frames are shared by the HUD and Rapier.
export const side = 16,
  stride = 12,
  dt = 1 / 30
export const profiles = [0, 1, 64, 96, 128, 192] as const
export const labels = [
  'Auto',
  '2D · 128 × 128',
  '3D · 64³',
  '3D · 96³',
  '3D · 128³',
  '3D · 192³ (eksperyment)',
]
export type Input = {
  axis: [number, number, number]
  x: number
  y: number
  z: number
  jet: number
  hot: number
  smoke: number
  vapor: number
  door: boolean
  window: boolean
  mask: number
  profile: number
  generation: number
  steps: number
}
export type Frame = {
  data: Float32Array
  depth: number
  size: number
  generation: number
  fallback: boolean
}
export function sample(frame: Frame | undefined, x: number, y: number, z: number) {
  if (!frame || Math.abs(x) > 3 || Math.abs(z) > 3 || y < 0 || y > 3.2) return
  const cell = (u: number, n: number) => Math.max(0, Math.min(n - 1, Math.floor(u * n)))
  const i =
    stride *
    (cell(x / 6 + 0.5, side) + side * (cell(z / 6 + 0.5, side) + side * cell(y / 3.2, frame.depth)))
  const a = frame.data
  return {
    x: a[i],
    y: a[i + 1],
    z: a[i + 2],
    heat: a[i + 3],
    smoke: a[i + 4],
    vapor: a[i + 5],
    pressure: a[i + 6],
  }
}
export function vent(s: Input, x: number, y: number, z: number) {
  return (
    (x < -2.72 && (!!(s.mask & 112) || (s.door && Math.abs(z - 1.5) < 0.6 && y < 2.3))) ||
    (z < -2.72 &&
      (!!(s.mask & 15) || (s.window && Math.abs(x + 0.6) < 1.3 && Math.abs(y - 1.85) < 0.85))) ||
    (y > 2.95 && !!(s.mask & 512))
  )
}

// Integrated outward and inward mass flux and normal momentum magnitude.
export function exchange(data: Float32Array) {
  let out = 0,
    inflow = 0,
    momentum = 0
  for (let i = 8; i < data.length; i += stride) {
    out += data[i]
    inflow += data[i + 1]
    momentum += data[i + 2]
  }
  return { out, inflow, momentum }
}
export function nozzle(b: Float32Array): [number, number, number] {
  const x = b[3],
    y = b[4],
    z = b[5],
    w = b[6]
  return [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)]
}
