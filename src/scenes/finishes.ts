import * as T from 'three/webgpu'

// Repeatable surface relief. R/G encode the tangent normal, G also modulates roughness.
export function finish(fabric: boolean) {
  const n = 256,
    data = new Uint8Array(n * n * 4)
  let seed = 819
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const j = 4 * (y * n + x)
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const grit = seed / 4294967296 - 0.5
      data[j] = 128 + grit * 26 + (fabric ? 22 * Math.sin((x * Math.PI) / 2) : 0)
      data[j + 1] = 128 + grit * 17 + (fabric ? 24 * Math.sin((y * Math.PI) / 2) : 0)
      data[j + 2] = 248
      data[j + 3] = 255
    }
  const map = new T.DataTexture(data, n, n)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(3, 3)
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
export function landscape() {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 640
  const ctx = c.getContext('2d')!
  const sky = ctx.createLinearGradient(0, 0, 0, 520)
  sky.addColorStop(0, '#548bb8')
  sky.addColorStop(0.57, '#ffdeae')
  sky.addColorStop(1, '#ff995d')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 1024, 640)
  ctx.fillStyle = '#fffee1'
  ctx.beginPath()
  ctx.arc(670, 246, 57, 0, Math.PI * 2)
  ctx.fill()
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = ['#bda4a0', '#827f90', '#50647a', '#244353'][i]
    for (let x = 0; x < 1024; x++) {
      const y =
        320 +
        i * 74 +
        44 * Math.sin(x * 0.009 + i * 4) +
        19 * Math.sin(x * 0.023 + i) +
        7 * Math.cos(x * 0.054)
      ctx.fillRect(x, y, 1, 640 - y)
      if (i > 1 && x % 11 === 0) {
        const h = 12 + Math.sin(x * 11) ** 2 * 67
        ctx.beginPath()
        ctx.moveTo(x - 12, y + 15)
        ctx.lineTo(x, y - h)
        ctx.lineTo(x + 12, y + 15)
        ctx.fill()
      }
    }
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return map
}

// One shared albedo mask. Deterministic branches avoid temporal shimmer.
export function scorchedPlaster() {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#fffcf8'
  ctx.fillRect(0, 0, 512, 512)
  const soot = ctx.createLinearGradient(0, 0, 0, 512)
  soot.addColorStop(0, '#1c130ff5')
  soot.addColorStop(0.68, '#301e1255')
  soot.addColorStop(1, '#29170c00')
  ctx.fillStyle = soot
  ctx.fillRect(0, 0, 512, 512)
  ctx.strokeStyle = '#170f0bba'
  function crack(x: number, y: number, angle: number, n: number) {
    ctx.beginPath()
    ctx.moveTo(x, y)
    for (let j = 0; j < n; j++) {
      x += Math.sin(angle) * 9 + Math.sin(j * 31 + y) * 6
      y += Math.cos(angle) * 9
      ctx.lineTo(x, y)
    }
    ctx.lineWidth = n > 16 ? 2 : 1
    ctx.stroke()
    if (n > 9) for (const d of [-0.61, 0.64]) crack(x, y, angle + d, Math.floor(n * 0.64))
  }
  for (let i = 0; i < 5; i++) crack(47 + 105 * i, 0, Math.sin(i) * 0.56, 16 + i * 3)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return map
}
