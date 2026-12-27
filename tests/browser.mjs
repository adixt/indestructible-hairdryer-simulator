import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'

const engine = process.env.BROWSER ?? 'chromium'
const browser = await { chromium, firefox, webkit }[engine].launch({
  executablePath: process.env.BROWSER_BIN,
  headless: process.env.HEADED !== '1',
  args:
    engine === 'chromium'
      ? [
          '--ignore-gpu-blocklist',
          ...(process.env.WEBGPU ? [] : ['--enable-unsafe-swiftshader']),
          ...(process.env.CHROME_FLAGS ?? '').split(' ').filter(Boolean),
        ]
      : [],
})
const server = await preview({ preview: { port: 4180, host: '127.0.0.1' } })
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 850 } })
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto(server.resolvedUrls.local[0] + (process.env.WEBGL ? '?webgl' : ''))
  const click = (selector) => page.locator(selector).click()
  const waitFor = (value) => page.waitForFunction(value, undefined, { timeout: 60000 })
  const stats = async () =>
    console.log(await page.locator('#running').textContent(), await page.locator('#perf').textContent())
  await waitFor(() => document.querySelector('#perf').innerText.includes('FPS'))
  if (process.env.WEBGL) assert.match(await page.textContent('#perf'), /WebGL2/)
  if (process.env.WEBGPU) assert.match(await page.textContent('#perf'), /WebGPU/)
  await click('#options')
  await page.getByText('Wysoka', { exact: true }).click()
  await waitFor(() => document.querySelector('#perf').textContent.includes('Wysoka'))
  await stats()
  await page.keyboard.press('ArrowLeft')
  assert.equal(await page.inputValue('#step'), '0')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('b')
  await page.keyboard.press('v')
  await page.keyboard.press('t')
  assert.ok(await page.isVisible('#scale'))
  await page.keyboard.press('t')
  await click('#tool-probe')
  await page.mouse.move(530, 460)
  assert.match(await page.innerText('#probe'), /kW/)
  await click('#pause')
  await waitFor(() => document.querySelector('#running').textContent === 'Pauza')
  await click('#reset')
  const scenario = async (name) => {
    await click('#tool-scenarios')
    await page.locator('#pop button', { hasText: name }).first().click()
  }
  await scenario('Efekt Leidenfrosta')
  await waitFor(() => document.querySelector('#legend').textContent.includes('Leidenfrost'))
  await scenario('Grom')
  await waitFor(() => document.querySelector('#values').textContent.includes('Grom za'))
  await scenario('Rozgorzenie')
  await waitFor(() => document.querySelector('#values').textContent.includes('Aktywne'))
  await stats()
  await scenario('Syndrom')
  await waitFor(() => document.querySelector('#values').textContent.includes('Erupcja'))
  await stats()
  await scenario('Kontrast')
  await waitFor(() => document.querySelector('#values').textContent.includes('Tajga'))
  await stats()
  await scenario('Armata')
  await waitFor(() => document.querySelector('#values').textContent.includes('Ucieczka'))
  await stats()
  await click('#reset')
  await click('#options')
  await page.getByText('Auto', { exact: true }).click()
  await page.setViewportSize({ width: 390, height: 820 })
  await waitFor(() => document.querySelector('#perf').textContent.includes('Auto'))
  await page.waitForTimeout(1200)
  await stats()
  await click('#metrics')
  await click('#close')
  await click('#tool-tour')
  await waitFor(() => document.querySelector('#running').textContent === 'Wycieczka')
  await click('#tool-tour')
  assert.equal(await page.evaluate(() => document.body.scrollWidth), 390)
  assert.deepEqual(errors, [])
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
  server.httpServer.close()
}
