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
  if (process.env.WEBGL) await page.goto(server.resolvedUrls.local[0] + 'src/core/state.ts?webgl')
  const result = await page.evaluate(async () => (await import('/tests/infrared.ts')).check())
  console.log(result)
  assert.ok(result.invariant && result.responsive)
} finally {
  await browser?.close()
  await server.close()
}
