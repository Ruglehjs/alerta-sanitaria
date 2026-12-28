import assert from 'node:assert/strict'
import { readFile, mkdir } from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'
import catalog from '../src/aportes/lecturas.json' with { type: 'json' }

async function download(page, locator) {
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    locator.press('Enter'),
  ])
  return {
    name: file.suggestedFilename(),
    bytes: await readFile(await file.path()),
  }
}

async function audit(page) {
  await page.locator('.bibStudy').evaluate(async (article) => {
    // La apertura enfoca el resumen en el próximo cuadro, incluso sin movimiento.
    // Esperar ese desplazamiento antes de fijar la vista que examina Axe.
    await new Promise(globalThis.requestAnimationFrame)
    const animations = article.getAnimations({ subtree: true })
    await Promise.allSettled(animations.map((animation) => animation.finished))
    globalThis.scrollTo({ top: 0, behavior: 'instant' })
  })
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze()
  assert.deepEqual(
    violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
    [],
  )
  assert(
    await page.evaluate(
      () =>
        globalThis.document.documentElement.scrollWidth <=
        globalThis.innerWidth,
    ),
  )
}

export async function checkBibliography(base, browser) {
  const folder = 'qa/pages'
  await mkdir(folder, { recursive: true })
  for (const width of [320, 390, 1440]) {
    const ctx = await browser.newContext({
      viewport: { width, height: width === 320 ? 720 : 900 },
      locale: 'es-CL',
      timezoneId: 'America/Santiago',
      reducedMotion: width === 390 ? 'no-preference' : 'reduce',
    })
    const page = await ctx.newPage()
    const errors = [],
      external = []
    page.setDefaultTimeout(12000)
    page.on('pageerror', (e) => errors.push(e.message))
    await page.route('https://**', (route) => {
      external.push(new URL(route.request().url()).hostname)
      return route.abort()
    })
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
    const article = page.locator('main .bibStudy')
    const button = (name) => page.getByRole('button', { name, exact: true })
    const reference = article.getByRole('combobox', {
      name: 'Lectura',
      exact: true,
    })
    const topic = article.getByRole('combobox', { name: 'Tema', exact: true })
    const summary = (name) =>
      article.locator('summary').filter({ hasText: name })
    const current = article.locator('details[open]')
    const waitForItem = async (n) => {
      await article
        .locator('#bib-title')
        .filter({ hasText: catalog.referencias[n - 1].titulo })
        .waitFor()
      assert.equal(await reference.inputValue(), String(n))
      assert.equal(await topic.inputValue(), catalog.referencias[n - 1].tema)
    }
    try {
      const index = new URL('/aportes-ciudadanos', base)
      await page.goto(index.href)
      await page.locator('main[data-ready=true]').waitFor()
      if (width !== 320) await page.getByRole('switch').click()
      await page.getByRole('link', { name: 'Ver bibliografía' }).press('Enter')
      await waitForItem(1)
      assert.equal(await current.count(), 0)
      assert.equal(await button('Lectura anterior').isDisabled(), true)
      assert.equal(await topic.locator('option').count(), 8)
      await page.waitForFunction(() => globalThis.scrollY === 0)
      await audit(page)
      await button('Lectura siguiente').press('Space')
      await waitForItem(2)
      assert.equal(
        await button('Lectura siguiente').evaluate((el) =>
          el.matches(':focus'),
        ),
        true,
      )
      await page.goBack()
      await waitForItem(1)
      await topic.selectOption('Cuenca del Maipo')
      await waitForItem(7)
      await button('Lectura anterior').press('Enter')
      await waitForItem(6)
      await button('Lectura siguiente').press('Enter')
      await waitForItem(7)
      await reference.selectOption('8')
      await waitForItem(8)
      if (width === 320)
        assert.equal(
          await article.evaluate(
            (el) => el.getAnimations({ subtree: true }).length,
          ),
          0,
        )
      await summary(/Buscar en/).press('Enter')
      const search = article.getByRole('searchbox')
      await search.fill('ninguna-coincidencia-zzz')
      await article.getByText(/Sin coincidencias/).waitFor()
      await search.fill('arsenico chile')
      await article.locator('.bibIndex a[href*="referencia=30"]').waitFor()
      await search.fill('')
      assert.equal(await article.locator('.bibIndex li').count(), 35)
      await article.locator('.bibIndex a[href*="referencia=32"]').press('Enter')
      await waitForItem(32)
      assert.equal(await current.count(), 0)
      await summary('Fuente y autoría').press('Space')
      await current.getByText(/cuatro autores/).waitFor()
      // Comprueba el contraste durante la apertura, antes de la auditoría en reposo.
      if (width === 390) {
        const opacity = await current.locator('.bibSources').evaluate((panel) => [
          globalThis.getComputedStyle(panel).opacity,
          globalThis.getComputedStyle(panel.parentElement, '::details-content')
            .opacity,
        ])
        assert.deepEqual(opacity, ['1', '1'])
      }
      assert.equal(await current.count(), 1)
      assert.equal(
        await current
          .locator('a[target="_blank"]:not([rel=noreferrer])')
          .count(),
        0,
      )
      for (const href of catalog.referencias[31].enlaces) {
        assert.equal(
          await current
            .locator('a')
            .evaluateAll(
              (links, u) => links.filter((a) => a.href === u).length,
              href,
            ),
          1,
        )
      }
      await audit(page)
      await page.screenshot({
        path: folder + '/bibliografia-' + width + '.png',
        fullPage: true,
        animations: 'disabled',
      })
      const share = button('Compartir esta lectura')
      await share.press('Enter')
      const dialog = page.getByRole('dialog')
      const link = await dialog
        .getByLabel('Enlace de la selección')
        .inputValue()
      assert.equal(
        link,
        index.href + '?aporte=bibliografia&referencia=32&vista=fuentes',
      )
      await button('Copiar enlace').press('Enter')
      await dialog.getByText('Enlace copiado').waitFor()
      assert.equal(
        await page.evaluate(() => globalThis.navigator.clipboard.readText()),
        link,
      )
      const image = dialog.locator('img.sharePreview')
      await image.waitFor()
      assert.match(await image.getAttribute('alt'), /Referencia 32.*Página 3/)
      const png = await download(
        page,
        dialog.getByRole('link', { name: 'Guardar imagen' }),
      )
      assert.equal(png.name, 'bibliografia-mapocho-maipo-32.png')
      assert.equal(png.bytes.subarray(1, 4).toString(), 'PNG')
      assert.deepEqual(
        [png.bytes.readUInt32BE(16), png.bytes.readUInt32BE(20)],
        [1080, 1350],
      )
      await page.keyboard.press('Escape')
      await page.goBack()
      await current.waitFor({ state: 'hidden' })
      await page.goto(link)
      await waitForItem(32)
      await current.locator('summary:focus').waitFor()
      assert.equal(await current.count(), 1)
      await summary('Revisión y descarga').press('Enter')
      const csv = await download(
        page,
        button('Descargar 35 referencias en CSV'),
      )
      assert.equal(csv.name, 'bibliografia-mapocho-maipo-2026-12-23.csv')
      assert.equal(csv.bytes.toString().trim().split('\r\n').length, 36)
      for (const item of catalog.referencias)
        for (const target of item.enlaces)
          assert(csv.bytes.toString().includes(target))
      await page.goBack()
      await current.locator('.bibSources').waitFor()
      if (width <= 680) await page.goto(index.href + '?rio=maipo')
      else await page.getByLabel('Cambiar río').selectOption('maipo')
      await page.getByRole('link', { name: 'Ver bibliografía' }).press('Enter')
      await waitForItem(7)
      await button('Lectura siguiente').press('Enter')
      await waitForItem(8)
      assert.equal(new URL(page.url()).searchParams.get('rio'), 'maipo')
      await article
        .getByRole('link', { name: 'Aportes ciudadanos' })
        .press('Enter')
      await page.waitForURL((url) => url.search === '?rio=maipo')
      await page.goBack()
      await waitForItem(8)
      await button('Lectura siguiente').press('Enter')
      await waitForItem(9)
      await summary('Fuente y autoría').press('Enter')
      await current.getByText(/30 estaciones y 40 tramos/).waitFor()
      assert.equal(
        await current
          .getByRole('link', { name: 'Cartografía del ministerio (ZIP)' })
          .getAttribute('href'),
        catalog.referencias[8].anexo.url,
      )
      await page.goto(
        index.href + '?aporte=bibliografia&referencia=35&vista=fuentes',
      )
      await waitForItem(35)
      assert.equal(await button('Lectura siguiente').isDisabled(), true)
      assert.equal(
        await current.locator('a[href^="https://doi.org"]').count(),
        2,
      )
      await page.goto(index.href + '?aporte=bibliografia&referencia=900')
      await article.getByText(/No encontramos esa lectura/).waitFor()
      await waitForItem(1)
      await page.goto(
        index.href + '?aporte=bibliografia&referencia=3&vista=fuentes',
      )
      await current
        .getByRole('link', { name: 'Ver lectura 6 del mismo período' })
        .press('Enter')
      await waitForItem(6)
      await article.getByText(/mismas muestras/).waitFor()
      await page.goBack()
      await waitForItem(3)
      await current.locator('.bibSources').waitFor()
      assert.deepEqual(errors, [])
      assert.deepEqual(external, [])
      console.log('Bibliografía verificada', width)
    } finally {
      await ctx.close()
    }
  }
}
