export const ambient = 293.15,
  sigma = 5.670374419e-8
export const wien = (kelvin: number) => 2.89777e6 / kelvin
export const soundSpeed = (kelvin: number) => Math.sqrt(1.4 * 287.05 * kelvin)
export const flux = (power: number, d2: number) => power / (4 * Math.PI * Math.max(0.25, d2))
export const wind = (power: number, r: number) =>
  (Math.max(0, Math.log10(Math.max(1000, power)) - 3) * 3.5) / (1 + r * 0.35)

export function photosphere(k: number, p: number, rho: number) {
  if (k < 10000 || wien(k) >= 185 || rho <= 0 || p <= 0) return 0.5
  return 0.8 + 1.4 * (p / 1.875e8) ** 0.34 * (1.225 / rho) ** 0.25
}

// Backward Euler for radiation, with a bracketed equilibrium at very high power.
export function heat(k: number, p: number, dt: number, mass: number, water = 0) {
  const h = 6 * (8.5 + 1.8 * Math.cbrt(Math.max(0, k - ambient)))
  const a = 6 * 0.92 * sigma
  const c = ((65000 * mass) / 1200) * (1 + (p / 1e7) ** 0.55)
  const input = Math.max(0, p - water)
  const limit = (input / a + ambient ** 4) ** 0.25
  let t = Math.max(k, Math.min(limit, k + (dt * input) / c))
  for (let i = 0; i < 6; i++) {
    const error = c * (t - k) + dt * (a * (t ** 4 - ambient ** 4) + h * (t - ambient) - p + water)
    t = Math.max(ambient, t - error / (c + dt * (4 * a * t ** 3 + h)))
  }
  return t
}

export const regimes = [
  'Konwekcja',
  'Pęcherzyki',
  'CHF',
  'Przejściowe',
  'Leidenfrost',
  'Eksplozja parowa',
]
export function regime(k: number) {
  return k < 373 ? 0 : k < 403 ? 1 : k < 413 ? 2 : k < 520 ? 3 : k < 1400 ? 4 : 5
}
export function boilingFlux(k: number) {
  const d = k - 373
  if (d < 0) return Math.max(0, (k - ambient) * 125)
  if (d < 30) return 1e4 + 9.9e5 * (d / 30) ** 2
  if (d < 40) return 1e6
  if (d < 147) return 1e6 * Math.exp(-(d - 40) / 34)
  return d < 1027 ? 43000 + 170 * (d - 147) : 2e6
}
