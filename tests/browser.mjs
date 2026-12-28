import { readFile } from 'node:fs/promises'
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'
import { openSimulator } from './pages.mjs'
import assert from 'node:assert/strict'

const ci = !!process.env.CI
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
const live = process.env.PAGES_URL
const server = live
  ? null
  : await preview({
      appType: 'mpa',
      base: '/indestructible-hairdryer-simulator/',
      preview: { port: 4180, host: '127.0.0.1' },
    })
const url = new URL(live || server.resolvedUrls.local[0])
if (process.env.WEBGL) url.searchParams.set('webgl', '')
const page = await browser.newPage({
  viewport: { width: 1360, height: 850 },
  deviceScaleFactor: ci ? 0.4 : 1,
})
async function exerciseSimulator() {
  const errors = await openSimulator(page, url, process.env.EXPECTED_INDEX_SHA256)
  const click = (selector) => page.locator(selector).click()
  const waitFor = (value) =>
    page.waitForFunction(value, undefined, { timeout: ci ? 150000 : 60000 })
  const stats = async () =>
    console.log(
      await page.locator('#running').textContent(),
      await page.locator('#perf').textContent(),
    )
  if (process.env.WEBGL) assert.match(await page.textContent('#perf'), /WebGL2/)
  if (process.env.WEBGPU) assert.match(await page.textContent('#perf'), /WebGPU/)
  if (live) {
    await stats()
    await page.keyboard.press('ArrowRight')
    assert.equal(await page.inputValue('#step'), '2')
    await click('#pause')
    await waitFor(() => document.querySelector('#running').textContent === 'Pauza')
    await click('#reset')
    await waitFor(() => document.querySelector('#running').textContent === 'Symulacja aktywna')
    assert.deepEqual(errors, [])
    return
  }
  const graphicsErrors = []
  page.on('console', (m) => {
    if (/GL_INVALID|shader error|validation error/i.test(m.text())) graphicsErrors.push(m.text())
  })
  await click('#options')
  await page.selectOption('#flow-profile', '1')
  await page.getByText('Wysoka', { exact: true }).click()
  await waitFor(() => document.querySelector('#perf').textContent.includes('Wysoka'))
  await page.keyboard.press('h')
  await page.waitForFunction(() => document.body.classList.contains('cinema'))
  await page.keyboard.press('Escape')
  await click('#lab summary')
  await click('#saveA')
  await page.keyboard.press('ArrowRight')
  await waitFor(() => document.querySelector('#step').value === '2')
  await waitFor(() => document.querySelector('#lab').dataset.step === '2')
  await click('#saveB')
  for (const format of ['csv', 'json']) {
    const download = page.waitForEvent('download')
    await click('#export-' + format)
    const data = await readFile(await (await download).path(), 'utf8')
    if (format === 'csv') assert.match(data, /shell_K.*apparent_K.*run/)
    else {
      const { A, B, current } = JSON.parse(data)
      assert.ok(current.length > 0 && A.at(-1).power_W < B.at(-1).power_W)
    }
  }
  await page.keyboard.press('ArrowLeft')
  await click('#lab summary')
  await click('#energy summary')
  await waitFor(() => document.querySelector('#budget').textContent.includes('Błąd bilansu'))
  assert.doesNotMatch(await page.innerText('#budget'), /NaN|Infinity/)
  await click('#energy summary')
  await click('#options')
  // GitHub-hosted runners render in software. Exercise all scenes with fewer particles.
  const quality = ci ? 'Niska' : 'Wysoka'
  await page.getByText(quality, { exact: true }).click()
  await page.waitForFunction(
    (quality) => document.querySelector('#perf').textContent.includes(quality),
    quality,
  )
  await stats()
  await page.keyboard.press('ArrowLeft')
  assert.equal(await page.inputValue('#step'), '0')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('b')
  await page.keyboard.press('v')
  await waitFor(() => document.querySelector('#values').textContent.includes('Strumień pędu'))
  await page.keyboard.press('t')
  assert.ok(await page.isVisible('#scale'))
  await page.keyboard.press('t')
  await page.keyboard.press('p')
  await waitFor(() => document.querySelector('#values').textContent.includes('Przekrój CFD'))
  await page.keyboard.press('s')
  await waitFor(() => document.querySelector('#values').textContent.includes('Schlieren'))
  await page.keyboard.press('s')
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
  await scenario('Topnienie metali')
  await waitFor(() => document.querySelector('#values').textContent.includes('Wolfram'))
  assert.match(await page.innerText('#values'), /% cieczy/)
  await scenario('Efekt Leidenfrosta')
  await waitFor(() => document.querySelector('#legend').textContent.includes('Leidenfrost'))
  await waitFor(() => document.querySelector('#values').textContent.includes('Para / odpływ'))
  assert.match(await page.innerText('#values'), /Kałuże .*mgła/)
  await scenario('Grom')
  await waitFor(() => document.querySelector('#values').textContent.includes('Grom za'))
  await scenario('Rozgorzenie')
  await waitFor(() => document.querySelector('#values').textContent.includes('Aktywne'))
  await waitFor(() => document.querySelector('#values').textContent.includes('Odłamki'))
  assert.match(await page.innerText('#values'), /Sadza pod sufitem/)
  await stats()
  await scenario('Syndrom')
  await waitFor(() => document.querySelector('#values').textContent.includes('Erupcja'))
  assert.match(await page.innerText('#values'), /Warstwa dna/)
  await stats()
  await scenario('Kontrast')
  await waitFor(() => document.querySelector('#values').textContent.includes('Tajga'))
  assert.match(await page.innerText('#values'), /Prędkość pozioma/)
  await stats()
  await scenario('Orbita kołowa')
  await waitFor(() => document.querySelector('#values').textContent.includes('Orbita związana'))
  assert.match(await page.innerText('#values'), /92[.]41 min/)
  await scenario('Start 3D')
  await waitFor(
    () =>
      document.querySelector('#running').textContent === 'Symulacja aktywna' &&
      document.querySelector('#values').textContent.includes('Grzanie aero.'),
  )
  await scenario('Armata')
  await waitFor(() => document.querySelector('#values').textContent.includes('Ucieczka'))
  await stats()
  await click('#reset')
  await click('#options')
  await page.getByRole('button', { name: 'Auto', exact: true }).click()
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
  assert.deepEqual(graphicsErrors, [])
  assert.deepEqual(errors, [])
}
try {
  await exerciseSimulator()
} finally {
  await browser.close()
  server?.httpServer.close()
}
