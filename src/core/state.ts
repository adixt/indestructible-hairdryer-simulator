export const steps = [
  { p: 0, label: '0 W', tag: 'Wyłączona' },
  { p: 1.875e3, label: '1.875 kW', tag: 'Grzejnik' },
  { p: 1.875e4, label: '18.75 kW', tag: 'Piec' },
  { p: 1.875e5, label: '187.5 kW', tag: 'Żar' },
  { p: 1.875e6, label: '1.875 MW', tag: 'Lawa' },
  { p: 1.875e7, label: '18.75 MW', tag: 'Stal' },
  { p: 1.875e8, label: '187.5 MW', tag: 'Biel' },
  { p: 1.875e9, label: '1.875 GW', tag: 'Krater' },
  { p: 1.875e10, label: '18.75 GW', tag: 'Start' },
  { p: 1.875e11, label: '187.5 GW', tag: 'Skoki' },
  { p: 1.875e12, label: '1.875 TW', tag: 'Fale' },
  { p: 1.875e13, label: '18.75 TW', tag: 'Kontynent' },
  { p: 1.875e14, label: '187.5 TW', tag: 'Plazma' },
  { p: 1.1e16, label: '11 PW', tag: 'Kosmos' },
]
export const items = [
  { name: 'Balon', color: 0x28bfff, kg: 4, material: 'water' as const },
  { name: 'Lód', color: 0xb1eeff, kg: 18, material: 'ice' as const },
  { name: 'Ołów', color: 0x697f99, kg: 80, material: 'lead' as const },
  { name: 'Aluminium', color: 0xe6eaf2, kg: 20, material: 'aluminium' as const },
  { name: 'Stal', color: 0x819eb1, kg: 60, material: 'steel' as const },
  { name: 'Wolfram', color: 0x434658, kg: 140, material: 'tungsten' as const },
  { name: 'Skrzynka', color: 0xc67635, kg: 12, material: 'wood' as const },
  { name: 'Kanister BLEVE', color: 0xe7312a, kg: 15, material: 'steel' as const },
  { name: 'Plastik', color: 0x31c7a0, kg: 5, material: 'polymer' as const },
]
export const initial = () => ({
  step: 1,
  flow: 0,
  mass: 1200,
  depth: 90,
  door: false,
  sprinkler: false,
  rain: false,
  hydrant: false,
  stress: false,
  slice: false,
  probe: false,
  vectors: false,
  pressureMap: false,
  plane: 'xz' as import('../science/instruments').Axis,
  layer: 7,
  schlieren: false,
  flir: false,
  paused: false,
  scenario: '',
  epoch: 0,
})
export type Settings = ReturnType<typeof initial>
export const state = initial()
export const biomes = ['Lód', 'Tajga', 'Skała']
export const eta = [1, 0.55, 0.28]
export const span = 24,
  center = 4,
  resolution = 256,
  samples = 64
