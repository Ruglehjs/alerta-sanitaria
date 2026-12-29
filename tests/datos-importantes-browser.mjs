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

async function checkPoster(page, expected) {
  const dialog = page.getByRole('dialog')
  const image = dialog.locator('img.sharePreview')
  await image.waitFor()
  assert.match(await image.getAttribute('alt'), expected)
  assert(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth))
  const result = await image.evaluate(async (img) => {
    await img.decode()
    const ctx = new globalThis.OffscreenCanvas(1080, 1350).getContext('2d')
    ctx.drawImage(img, 0, 0)
    const palette = globalThis.getComputedStyle(img)
    function ink(token, x, y, w, h) {
      ctx.fillStyle = palette.getPropertyValue(token).trim()
      ctx.fillRect(0, 0, 1, 1)
      const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
      const pixels = ctx.getImageData(x, y, w, h).data
      let matches = 0
      for (let i = 0; i < pixels.length; i += 4)
        if (pixels[i] === r && pixels[i + 1] === g && pixels[i + 2] === b)
          matches++
      return matches
    }
    return {
      symbol: ink('--highlight', 775, 420, 245, 258),
      graphic: ink('--highlight', 60, 710, 960, 350),
      river: ink('--atlas-water', 0, 416, 1080, 263),
      high: ink('--reading-high', 60, 740, 460, 160),
      low: ink('--reading-ok', 555, 740, 460, 160),
      labels: globalThis.insightLabels,
    }
  })
  const path = new URL(await dialog.locator('input').inputValue())
  if (path.searchParams.get('hallazgo') === 'cobre-maipo') {
    assert(result.river > 30000 && result.high > 4000 && result.low > 4000)
  } else {
    assert(result.symbol > 2500 && result.graphic > 8000)
  }
  const [brand, x, y, font] = result.labels[0]
  assert.equal(brand, 'alertasanitaria.cl')
  assert.deepEqual([x, y], [142, 79])
  assert.match(font, /630 38px "IBM Plex Sans"/)
  const labels = result.labels.map(([value]) => value).join(' ')
  assert.equal(labels.match(/alertasanitaria\.cl/gi)?.length, 1)
  assert.doesNotMatch(labels, /hallazgo=|vista=|Alerta Sanitaria/i)
  const view = path.searchParams.get('vista')
  if (view)
    assert.equal(
      result.labels.at(-1)[0],
      view === 'tabla' ? 'Tabla de datos' : 'Fuentes',
    )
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
    await page.addInitScript(() => {
      const proto = globalThis.CanvasRenderingContext2D.prototype
      const original = proto.fillText
      let previous
      proto.fillText = function (...args) {
        if (this.canvas.width === 1080 && this.canvas.height === 1350) {
          if (previous !== this.canvas) globalThis.insightLabels = []
          previous = this.canvas
          globalThis.insightLabels.push([...args.slice(0, 3), this.font])
        }
        return original.apply(this, args)
      }
    })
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
      await button('Más').click()
      await link('Datos importantes').click()
      await current('aviso-los-bronces')
      const art = await page.locator('.insightIntro .sectionArt').boundingBox()
      const title = await page.locator('#insightHeading').boundingBox()
      assert(art.x + art.width <= title.x && art.y < title.y + title.height)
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
      await button('Compartir').press('Enter')
      await checkPoster(page, /20 h 46 min[\s\S]*24 horas de plazo/)
      await page.keyboard.press('Escape')
      await page.getByRole('dialog').waitFor({ state: 'hidden' })
      // El diálogo devuelve el foco al disparador después de desmontarse.
      await page.locator('.insightShare:focus').waitFor()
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
      if (width <= 680) await page.locator('.insightIndex a[href*="arsenico-loa"]').press('Enter')
      else await page.getByLabel('Cambiar río').selectOption('loa')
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
      await checkPoster(page, /16 de 17[\s\S]*Paso Marchant/)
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
      await page.goto(
        new URL(
          '/rios/maipo/noticias' + (width === 390 ? '' : '?tipo=universidad'),
          base,
        ).href,
      )
      await page.locator('main[data-ready="true"]').waitFor()
      const newsURL = page.url()
      await link('Ver el pozo antes del tratamiento').press('Enter')
      await page.locator('.ex-reading').waitFor()
      assert.equal(new URL(page.url()).searchParams.get('estudio'), 'cuncumen')
      await page.goBack()
      await page.waitForURL(newsURL)
      await link('Comparar el cobre en M3').press('Enter')
      await current('cobre-maipo')
      assert.equal(await page.locator('.insightSources[open]').count(), 0)
      await page.locator('.insightSources > summary').press('Space')
      const summary = page.locator(
        '.insightSources[open] .insightRecords > summary',
      )
      await summary.waitFor()
      await summary.press('Enter')
      const table = page.locator('.insightRecords[open] tbody tr')
      await table.first().waitFor()
      assert.equal(await table.count(), 6)
      const data = (
        await save(page, button('Descargar datos en CSV'))
      ).toString()
      assert.equal(data.trim().split('\r\n').length, 7)
      assert.match(data, /"PO3\/M3";"LSA-PUCV";"0,764";"0,741"/)
      assert.match(data, /"PO3\/M3";"CEAM-UPLA";"0,098";"1,080"/)
      assert.doesNotMatch(data, /PO2|Cuncumén/)
      await button('Compartir').click()
      await checkPoster(page, /0,764 mg\/L[\s\S]*0,098 mg\/L[\s\S]*0,20 mg\/L/)
      const maipo = new URL(
        await dialog.getByLabel('Enlace de la selección').inputValue(),
      )
      assert.equal(maipo.href, page.url())
      assert.equal(maipo.searchParams.get('hallazgo'), 'cobre-maipo')
      assert.equal(maipo.searchParams.get('vista'), 'tabla')
      const copper = await save(
        page,
        dialog.getByRole('link', { name: 'Guardar imagen' }),
      )
      assert.deepEqual(
        [copper.readUInt32BE(16), copper.readUInt32BE(20)],
        [1080, 1350],
      )
      await page.keyboard.press('Escape')
      await page.goto(maipo.href)
      await table.first().waitFor()
      await page.getByRole('switch').click()
      await audit(page)
      await link('Ver los dos laboratorios en el Maipo').click()
      assert.match(
        await page.locator('.caseResult').first().innerText(),
        /0,764/,
      )
      await page.goBack()
      await table.first().waitFor()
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
