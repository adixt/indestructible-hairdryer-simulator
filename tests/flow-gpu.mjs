import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
const server = await createServer({ server: { host: '127.0.0.1' } })
await server.listen()
let browser
try {
  browser = await chromium.launch({
    executablePath: process.env.BROWSER_BIN,
    args: [
      '--enable-unsafe-webgpu',
      '--ignore-gpu-blocklist',
      ...(process.env.CHROME_FLAGS ?? '').split(' ').filter(Boolean),
    ],
  })
  const page = await browser.newPage()
  page.on('console', (m) => {
    if (m.type() === 'warning' || m.type() === 'error') console.log(m.text())
  })
  await page.goto(server.resolvedUrls.local[0] + 'src/core/state.ts')
  for (const n of (process.env.FLOW_SIZES ?? '64').split(',').map(Number)) {
    const result = await page.evaluate(async (size) => {
      const { default: Flow } = await import('/src/fluids/flow.worker.ts?worker')
      const { exchange, stride } = await import('/src/fluids/field.ts')
      const worker = new Flow()
      const run = (msg) =>
        new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(Error('CFD timeout')), 90000)
          worker.onmessage = (e) => {
            clearTimeout(timer)
            resolve(e.data)
          }
          worker.onerror = (e) => {
            clearTimeout(timer)
            reject(Error(e.message))
          }
          worker.postMessage(msg)
        })
      try {
        const input = {
          axis: [-1, 0, 0],
          x: -2.25,
          y: 1.25,
          z: 1.5,
          hot: 100,
          jet: 4,
          smoke: 1,
          vapor: 0.4,
          mask: 0,
          steps: 1,
          profile: size,
          door: false,
          window: false,
          generation: 7,
        }
        const closed = await run(input)
        const open = await run({ ...input, door: true })
        const peak = (c) => Math.max(...open.data.filter((_, i) => i % stride === c))
        return {
          n: open.size,
          depth: open.depth,
          finite: open.data.every(Number.isFinite),
          heat: peak(3),
          smoke: peak(4),
          vapor: peak(5),
          up: peak(1),
          closed: exchange(closed.data),
          open: exchange(open.data),
        }
      } finally {
        worker.terminate()
      }
    }, n)
    console.log(result)
    assert.equal(result.n, n)
    assert.equal(result.depth, 16)
    assert.ok(
      result.finite && result.heat > 0 && result.smoke > 0 && result.vapor > 0 && result.up > 0,
    )
    assert.equal(result.closed.momentum, 0)
    assert.ok(result.open.momentum > 0)
  }
} finally {
  await browser?.close()
  await server.close()
}
