// Planck spectral radiance up to a common factor. Sample the visible band
// against Gaussian approximations of the CIE 1931 matching functions.
function bell(nm: number, mean: number, left: number, right: number) {
  return Math.exp(-0.5 * ((nm - mean) * (nm < mean ? left : right)) ** 2)
}
function spectrum(k: number) {
  let x = 0,
    y = 0,
    z = 0
  for (let n = 380; n <= 780; n += 5) {
    const b = (550 / n) ** 5 / Math.expm1(1.4387769e7 / (n * k))
    x +=
      b *
      (1.056 * bell(n, 599.8, 0.0264, 0.0323) +
        0.362 * bell(n, 442, 0.0624, 0.0374) -
        0.065 * bell(n, 501.1, 0.049, 0.0382))
    y += b * (0.821 * bell(n, 568.8, 0.0213, 0.0247) + 0.286 * bell(n, 530.9, 0.0613, 0.0322))
    z += b * (1.217 * bell(n, 437, 0.0845, 0.0278) + 0.681 * bell(n, 459, 0.0385, 0.0725))
  }
  const r = Math.max(0, 3.2406 * x - 1.5372 * y - 0.4986 * z)
  const g = Math.max(0, -0.9689 * x + 1.8758 * y + 0.0415 * z)
  const b = Math.max(0, 0.0557 * x - 0.204 * y + 1.057 * z)
  const peak = Math.max(r, g, b, 1e-30)
  // Compress visible radiance for a display while retaining chromaticity.
  const intensity = Math.min(12, Math.log1p(y * 1e11) * 0.36)
  return [(r / peak) * intensity, (g / peak) * intensity, (b / peak) * intensity] as const
}
const lut = Array.from({ length: 801 }, (_, i) => spectrum(300 + 25 * i))
export function emission(k: number, emissivity = 0.92) {
  const u = Math.max(0, Math.min(800, (k - 300) / 25))
  const i = Math.min(799, Math.floor(u))
  const weight = Math.max(0, Math.min(1, emissivity))
  return lut[i].map((v, j) => weight * (v + (lut[i + 1][j] - v) * (u - i)))
}
