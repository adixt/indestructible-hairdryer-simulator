import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'

// The Pages CDN can briefly serve the previous index after a successful deployment.
export async function openSimulator(page, url, expectedHash) {
  const issues = []
  page.on('pageerror', (error) => issues.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') issues.push(message.text())
  })
  page.on('requestfailed', (request) => issues.push(request.url() + ' ' + request.failure().errorText))
  page.on('response', (response) => {
    if (response.status() >= 400) issues.push(response.status() + ' ' + response.url())
  })
  try {
    if (expectedHash) {
      // Poll over HTTP before running any scripts. Do not accept a working but stale version.
      for (let attempt = 1; attempt <= 18; attempt++) {
        const response = await page.request.get(url.href, { timeout: 10000 })
        const hash = createHash('sha256')
          .update(await response.body())
          .digest('hex')
        if (response.ok() && hash === expectedHash) break
        if (attempt === 18) assert.fail('Pages did not serve the tested index.html at ' + url.href)
        console.log('Waiting for the deployed index.html', response.status(), hash)
        await delay(5000)
      }
    }
    const response = await page.goto(url.href, { waitUntil: 'domcontentloaded' })
    assert.equal(response.status(), 200)
    if (expectedHash) {
      assert.equal(
        createHash('sha256')
          .update(await response.body())
          .digest('hex'),
        expectedHash,
      )
    }
    const entry = await page.locator('script[type="module"][src]').first().getAttribute('src')
    const css = await page
      .locator('link[rel="stylesheet"]')
      .first()
      .getAttribute('href', { timeout: 3000 })
    for (const asset of [entry, css]) {
      const resolved = new URL(asset, url)
      assert.ok(
        resolved.href.startsWith(new URL('assets/', url).href),
        'Invalid Pages asset: ' + resolved,
      )
    }
    assert.deepEqual(issues, [])
    await page.waitForFunction(
      () =>
        document.querySelector('#running')?.textContent === 'Symulacja aktywna' &&
        /[1-9]\d* FPS/.test(document.querySelector('#perf')?.textContent) &&
        document.querySelectorAll('#acts button').length === 4,
      undefined,
      { timeout: 45000 },
    )
    assert.ok(
      page
        .workers()
        .some((worker) => worker.url().startsWith(new URL('assets/physics.worker-', url).href)),
      'Physics worker did not load from the Pages prefix',
    )
    assert.deepEqual(issues, [])
    return issues
  } catch (error) {
    console.error(
      'Simulator failed at',
      url.href,
      await page
        .locator('#running')
        .textContent({ timeout: 1000 })
        .catch(() => null),
      issues,
    )
    throw error
  }
}
