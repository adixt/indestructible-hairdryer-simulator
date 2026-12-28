export type Part = [
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: number,
  crit: number,
  kind: string,
]
const wall = 0x789bac
export const parts: Part[] = [
  // Back wall, opening x = -1.9 .. 0.7
  [-2.45, 1.6, -3, 1.1, 3.2, 0.15, wall, 920, 'back'],
  [1.85, 1.6, -3, 2.3, 3.2, 0.15, wall, 920, 'back'],
  [-0.6, 0.5, -3, 2.6, 1, 0.15, wall, 810, 'back'],
  [-0.6, 2.95, -3, 2.6, 0.5, 0.15, wall, 810, 'back'],
  [-3, 1.6, -1, 0.15, 3.2, 3.85, 0x597789, 900, 'side'],
  [-3, 1.6, 2.55, 0.15, 3.2, 0.9, 0x597789, 900, 'side'],
  [-3, 2.75, 1.5, 0.15, 0.9, 1.2, 0x597789, 840, 'side'],
  [-2.8, 3.31, 0, 0.2, 0.22, 6, 0xc89060, 750, 'beam'],
  [0, 3.31, -2.8, 5.4, 0.22, 0.21, 0xc89060, 750, 'beam'],
  [0, 3.5, 0, 6, 0.16, 6, 0x8597a2, 670, 'roof'],
  [6, 2, -3, 0.16, 4, 0.16, 0x415761, 1100, 'lamp'],
  [9, 1.25, 2, 0.12, 2.5, 0.12, 0x879da1, 1030, 'sign'],
  [-0.6, 1.85, -3, 2.6, 1.7, 0.012, 0x9addf7, 620, 'glass'],
]

export const glassIndex = parts.findIndex((p) => p[8] === 'glass')
export function substance(kind: string) {
  if (kind === 'glass') return 'glass'
  if (kind === 'beam') return 'wood'
  if (kind === 'lamp' || kind === 'sign') return 'steel'
  return 'concrete'
}
type Triple = [number, number, number]
type Cell = { size: Triple; offset: Triple; share: number }
// Deterministic binary cuts. Both the renderer and Rapier use these exact cells.
export function partition(size: Triple, seed: number, depth: number) {
  const cells: Cell[] = []
  function cut(c: Cell, n: number) {
    if (!n) {
      cells.push(c)
      return
    }
    const axis = c.size.indexOf(Math.max(...c.size))
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const ratio = 0.28 + 0.44 * (seed / 4294967296)
    for (const left of [true, false]) {
      const fraction = left ? ratio : 1 - ratio
      const size: Triple = [...c.size],
        offset: Triple = [...c.offset]
      offset[axis] += c.size[axis] * (left ? ratio - 1 : ratio) * 0.5
      size[axis] *= fraction
      cut({ size, offset, share: c.share * fraction }, n - 1)
    }
  }
  cut({ size, offset: [0, 0, 0], share: 1 }, depth)
  return cells
}
export const cuts = parts.map(([, , , w, h, d, , , kind], i) =>
  partition(
    [w, h, d],
    (i + 1) * 7919,
    kind === 'glass' ? 4 : kind === 'beam' || substance(kind) === 'steel' ? 1 : 2,
  ),
)
export const fragmentCount = cuts.flat().length
