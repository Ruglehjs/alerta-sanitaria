import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'

export async function checkLawGuide(base, browser) {
  for (const width of [320, 390, 1440]) {
    const context = await browser.newContext({
      viewport: { width, height: width === 320 ? 680 : 900 },
      locale: 'es-CL',
      reducedMotion: 'reduce',
    })
    const page = await context.newPage()
    await page.addInitScript(() => {
      let text = ''
      Object.defineProperty(globalThis.navigator, 'clipboard', {
        value: {
          writeText: async (value) => {
            text = value
          },
          readText: async () => text,
        },
      })
    })
    page.setDefaultTimeout(8000)
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    const guide = page.locator('.lawGuide')
    const current = guide.locator('details[open]')
    const button = (name) => page.getByRole('button', { name, exact: true })
    try {
      const index = new URL('/aportes-ciudadanos', base)
      await page.goto(index.href)
      await page.locator('main[data-ready=true]').waitFor()
      if (width === 1440) await page.getByRole('switch').click()
      await page.locator('a[href*="aporte=ley-19300"]').press('Enter')
      await guide.waitFor()
      assert.equal(await current.count(), 0)
      assert.equal(await page.evaluate(() => globalThis.scrollY), 0)
      await guide.locator('summary').filter({ hasText: /pido/ }).press('Space')
      await current.locator('summary:focus').waitFor()
      if (width <= 680) {
        const maipo = new URL(page.url())
        maipo.searchParams.set('rio', 'maipo')
        await page.goto(maipo.href)
        await current.locator('summary:focus').waitFor()
      } else await page.getByLabel('Cambiar río').selectOption('maipo')
      await page.waitForURL((url) => url.searchParams.get('rio') === 'maipo')
      await button('Copiar ejemplo').press('Enter')
      await page.getByText(/Ejemplo copiado/).waitFor()
      const readClipboard = () =>
        page.evaluate(() => globalThis.navigator.clipboard.readText())
      assert.match(await readClipboard(), /Río Maipo en \[sector\]/)
      await guide
        .locator('summary')
        .filter({ hasText: /manganeso/ })
        .press('Enter')
      await current
        .locator('summary:focus')
        .filter({ hasText: /manganeso/ })
        .waitFor()
      const share = button('Compartir esta ficha')
      await share.press('Enter')
      const dialog = page.getByRole('dialog')
      const link = await dialog
        .getByLabel('Enlace de la selección')
        .inputValue()
      assert.equal(
        link,
        index.href + '?aporte=ley-19300&rio=maipo&vista=cuenca',
      )
      await button('Copiar enlace').press('Enter')
      await dialog.getByText('Enlace copiado').waitFor()
      assert.equal(await readClipboard(), link)
      const image = dialog.locator('img.sharePreview')
      await image.waitFor()
      assert.match(
        await image.getAttribute('alt'),
        /Cuenca del río Maipo.*manganeso.*NCh 1333/,
      )
      const [file] = await Promise.all([
        page.waitForEvent('download'),
        dialog.getByRole('link', { name: 'Guardar imagen' }).press('Enter'),
      ])
      assert.equal(file.suggestedFilename(), 'ley-19300-maipo-cuenca.png')
      const png = await readFile(await file.path())
      assert.equal(png.subarray(1, 4).toString(), 'PNG')
      assert.deepEqual(
        [png.readUInt32BE(16), png.readUInt32BE(20)],
        [1080, 1350],
      )
      await page.keyboard.press('Escape')
      await page.goBack()
      await current.locator('summary').filter({ hasText: /pido/ }).waitFor()
      await page.goto(link)
      await current.locator('summary:focus').waitFor()
      assert.equal(await current.count(), 1)
      assert.match(await current.innerText(), /12 parámetros/)
      const header = await page.locator('.siteHeader').boundingBox()
      const action = await share.boundingBox()
      const question = await current.locator('summary').boundingBox()
      assert(
        action.y >= header.y + header.height &&
          question.y > action.y + action.height,
      )
      assert(
        await page.evaluate(
          () =>
            globalThis.document.documentElement.scrollWidth <=
            globalThis.innerWidth,
        ),
      )
      await page.evaluate(() =>
        globalThis.scrollTo({ top: 0, behavior: 'instant' }),
      )
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
      assert.deepEqual(
        violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
        [],
      )
      await guide
        .getByRole('link', { name: 'Aportes ciudadanos', exact: true })
        .press('Enter')
      await page.waitForURL(index.href + '?rio=maipo')
      await page
        .getByRole('heading', {
          name: /Aportes ciudadanos · Río Maipo/,
          level: 2,
        })
        .waitFor()
      await page.goto(index.href + '?aporte=ley-19300&rio=loa&vista=permiso')
      await current.locator('summary:focus').waitFor()
      await share.press('Enter')
      await image.waitFor()
      const place = await image.getAttribute('alt')
      assert.match(place, /Los Bronces · Lo Barnechea/)
      assert.doesNotMatch(place, /Río Loa/)
      assert.match(
        await dialog.getByLabel('Enlace de la selección').inputValue(),
        /rio=loa&vista=permiso/,
      )
      assert.deepEqual(errors, [])
    } finally {
      await context.close()
    }
  }
  console.log('Ley 19.300 · enlaces, teclado, descarga y accesibilidad OK')
}
