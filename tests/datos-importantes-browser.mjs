import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'

async function save(page, control) {
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    control.click(),
  ])
  return readFile(await file.path())
}

async function audit(page) {
  await page.evaluate(() =>
    globalThis.scrollTo({ top: 0, behavior: 'instant' }),
  )
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze()
  assert.deepEqual(
    violations.map((v) => [
      v.id,
      v.nodes.slice(0, 3).map((n) => [n.target, n.failureSummary]),
    ]),
    [],
  )
}

export async function checkInsights(base, browser) {
  for (const width of [390, 1440]) {
    const context = await browser.newContext({
      viewport: { width, height: width === 390 ? 844 : 900 },
      locale: 'es-CL',
      timezoneId: 'America/Santiago',
      reducedMotion: 'reduce',
    })
    const page = await context.newPage()
    page.setDefaultTimeout(9500)
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    const current = async (id) =>
      page.locator('[data-insight="' + id + '"]').waitFor()
    const link = (name) => page.getByRole('link', { name, exact: true })
    const button = (name) => page.getByRole('button', { name, exact: true })
    try {
      await page.goto(base)
      await page.locator('main[data-ready="true"]').waitFor()
      if (width === 390) await button('Menú').click()
      await button('Más').click()
      await link('Datos importantes').click()
      await current('aviso-los-bronces')
      assert.equal(await page.locator('.insightSources[open]').count(), 0)
      assert.equal(await page.locator('.insightIndex a').count(), 20)
      assert.equal(
        await page
          .getByRole('heading', { level: 1 })
          .innerText()
          .then((s) => s.toLowerCase()),
        'datos importantes',
      )
      await audit(page)
      const forward = link('Hallazgo siguiente')
      await forward.focus()
      await page.keyboard.press('Enter')
      await current('derrame-rio-cruces')
      assert(
        await forward.evaluate(
          (node) => node === node.ownerDocument.activeElement,
        ),
      )
      assert.equal(await page.getByLabel('Cambiar río').inputValue(), 'cruces')
      assert.equal(
        new URL(page.url()).searchParams.get('hallazgo'),
        'derrame-rio-cruces',
      )
      await page.goBack()
      await current('aviso-los-bronces')
      await page.getByLabel('Cambiar río').selectOption('loa')
      await current('arsenico-loa')
      await page.locator('.insightIndex a[href*="molibdeno-17-puntos"]').click()
      await current('molibdeno-17-puntos')
      assert(
        await page
          .locator('#hallazgo')
          .evaluate((node) => node === node.ownerDocument.activeElement),
      )
      assert.equal(await page.getByLabel('Cambiar río').inputValue(), 'mapocho')
      await page.locator('.insightSources > summary').focus()
      await page.keyboard.press('Space')
      const csv = await save(page, button('Descargar datos en CSV'))
      assert.equal(csv.toString().trim().split('\r\n').length, 35)
      assert.match(csv.toString(), /"<0,00002"/)
      assert.match(csv.toString(), /"73052-1\/2026.0";"F219"/)
      await page.locator('.insightRecords summary').click()
      await page.locator('tbody tr').first().waitFor()
      assert.equal(new URL(page.url()).searchParams.get('vista'), 'tabla')
      assert.equal(await page.locator('.insightRecords tbody tr').count(), 34)
      await page.getByRole('switch').click()
      await audit(page)
      await button('Compartir').click()
      const dialog = page.getByRole('dialog')
      const selected = new URL(
        await dialog.getByLabel('Enlace de la selección').inputValue(),
      )
      assert.equal(selected.href, page.url())
      const png = await save(
        page,
        dialog.getByRole('link', { name: 'Guardar imagen' }),
      )
      assert.equal(png.subarray(1, 4).toString(), 'PNG')
      assert.deepEqual(
        [png.readUInt32BE(16), png.readUInt32BE(20)],
        [1080, 1350],
      )
      await page.keyboard.press('Escape')
      await page.goto(selected.href)
      await page.locator('.insightRecords[open] tbody').waitFor()
      await current('molibdeno-17-puntos')
      await page.locator('.insightSources > summary').click()
      await page.locator('.insightSources:not([open])').waitFor()
      await page.goBack()
      await page
        .locator('.insightSources[open] .insightRecords[open]')
        .waitFor()
      await link('Hallazgo anterior').click()
      await current('horas-las-mercedes')
      assert.equal(await page.locator('.insightTrack i').count(), 0)
      await page.locator('.insightIndex a[href*="maximo-cadmio"]').click()
      await current('maximo-cadmio')
      assert.equal(await page.locator('.insightTrack i').count(), 2)
      assert(
        await page.locator('.insightTrack').evaluateAll((bars) =>
          bars.every((bar) => bar.scrollWidth === bar.clientWidth),
        ),
      )
      await link('Ver las tomas de Esperanza Bajo').click()
      const reading = page.locator('.ex-reading')
      await reading.waitFor()
      assert.match(await reading.innerText(), /0,00429/)
      assert.equal(new URL(page.url()).searchParams.get('hora'), '05:45')
      await page.goBack()
      await current('maximo-cadmio')
      assert(
        await page.evaluate(
          () =>
            globalThis.document.documentElement.scrollWidth <=
            globalThis.innerWidth,
        ),
      )
      assert.deepEqual(errors, [])
    } finally {
      await context.close()
    }
  }
  console.log(
    'Datos importantes · teclado, navegación, accesibilidad, enlaces, CSV y PNG OK',
  )
}
