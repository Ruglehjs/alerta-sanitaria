import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'

export async function checkRivers(base, browser) {
  for (const [width, height] of [
    [320, 680],
    [1440, 900],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      locale: 'es-CL',
      timezoneId: 'America/Santiago',
      reducedMotion: 'reduce',
    })
    try {
      const page = await context.newPage()
      page.setDefaultTimeout(9000)
      const errors = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('response', (response) => {
        const path = new URL(response.url()).pathname
        if (response.status() >= 400) errors.push([response.status(), path])
        if (/^\/(?:data\/snapshot\.json|series\/(?!rios\/loa\.csv))/.test(path))
          errors.push(['Descarga ajena a la ficha', path])
      })
      const control = (name) =>
        page.getByRole('combobox', { name, exact: true })
      const button = (name) => page.getByRole('button', { name, exact: true })
      const main = page.locator('main[data-ready="true"]')
      const result = main.locator('.caseResult')
      const focused = (el) => el.and(page.locator(':focus')).waitFor()

      async function open(path, id) {
        await page.goto(new URL(path, base).href)
        await main.waitFor()
        const embedded = page.locator('#initial')
        if (!process.env.PAGES_TEST && !(await embedded.count())) return
        const { rivers, data } = JSON.parse(await embedded.textContent())
        assert.equal(data, undefined)
        assert.equal(rivers.current?.id, id)
        if (id) {
          const nav = page.locator('header nav')
          for (const name of ['mediciones', 'cronologia']) {
            assert.equal(
              await nav.locator('a[href="#' + name + '"]').count(),
              1,
            )
            assert.equal(await main.locator('#' + name).count(), 1)
          }
        }
        assert(rivers.samples.every((row) => id && row.caso === id))
        assert(rivers.stations.every((row) => id && row.caso === id))
        assert.equal(
          rivers.samples.length,
          rivers.directory.find((r) => r.id === id)?.samples ?? 0,
        )
      }
      async function checkPage(audit = false) {
        await page.evaluate(() => globalThis.document.fonts.ready)
        assert.equal(await main.locator('.bullet').count(), 0)
        assert.doesNotMatch(
          await main.innerText(),
          /alerta sanitaria en la Región Metropolitana/i,
        )
        const extra = await page.evaluate(
          () =>
            globalThis.document.documentElement.scrollWidth -
            globalThis.innerWidth,
        )
        assert(extra < 2, page.url() + ' desborda ' + extra + ' px a ' + width)
        if (!audit) return
        const { violations } = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
          .analyze()
        assert.deepEqual(
          violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
          [],
          page.url(),
        )
      }
      async function download(name) {
        const [file] = await Promise.all([
          page.waitForEvent('download'),
          page.getByRole('link', { name }).press('Enter'),
        ])
        assert.equal(await file.failure(), null)
        return readFile(await file.path())
      }

      await open('/rios')
      const theme = page.getByRole('switch')
      if (width > 320) await theme.press('Space')
      assert.equal(await theme.isChecked(), width === 320)
      await checkPage(true)
      const region = control('Región')
      await region.focus()
      await region.selectOption('Antofagasta')
      await page.waitForURL('**/rios?region=Antofagasta')
      await focused(region)
      const filtered = main.locator('.atlasDirectory a')
      assert.equal(await filtered.count(), 1)
      assert.equal(await filtered.getAttribute('href'), '/rios/loa')
      await filtered.press('Enter')
      await main
        .getByRole('heading', { name: 'Río Loa', exact: true })
        .waitFor()
      await focused(main)
      assert.equal(await main.locator('details[open]').count(), 0)
      await checkPage(true)

      // Dos tomas del mismo día y lugar. El laboratorio distingue sus enlaces.
      await control('Parámetro').selectOption('Nitrógeno total')
      await result.getByText('Nitrógeno total', { exact: true }).waitFor()
      const sampling = control('Muestreo')
      await sampling.focus()
      await sampling.selectOption({
        label: '13 mar 1997 · Toma de D.P.A. y análisis de CESMEC',
      })
      await result.getByText('<0,2 ppm', { exact: true }).waitFor()
      await focused(sampling)
      const chosen = page.url()
      assert.match(chosen, /\/rios\/loa\?dato=1997-03-13-.*cesmec$/)
      const next = button('Resultado siguiente')
      await next.press('Enter')
      await page.waitForURL((url) => url.href !== chosen)
      await result
        .getByText('<0,2 ppm', { exact: true })
        .waitFor({ state: 'hidden' })
      await focused(next)
      await page.goBack()
      await page.waitForURL(chosen)
      await result.getByText('<0,2 ppm', { exact: true }).waitFor()
      await focused(next)

      await main.getByText('Método y descarga', { exact: true }).press('Enter')
      const csv = (await download(/Descargar .* en CSV/)).toString('utf8')
      const rows = csv.trim().split(/\r?\n/).slice(1)
      assert(rows.every((line) => line.startsWith('"Río Loa";')))
      assert(
        rows.some((row) =>
          /"1997-03-13";"";"Nitrógeno total";"total";"<";"0,2";"ppm".*CESMEC/.test(
            row,
          ),
        ),
      )
      await main.locator('.caseStations summary').press('Enter')
      await main.getByText(/02112001/).waitFor()
      await checkPage()

      const share = button('Compartir')
      await share.press('Enter')
      const modal = page.getByRole('dialog')
      const shared = await modal
        .getByLabel('Enlace de la selección')
        .inputValue()
      assert.equal(shared, chosen)
      const image = modal.locator('img.sharePreview')
      await image.waitFor()
      assert.match(
        await image.getAttribute('alt'),
        /Río Loa.*Nitrógeno total.*<0,2 ppm.*Sloman.*CESMEC/,
      )
      await checkPage(width === 320)
      const png = await download('Guardar imagen')
      assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
      assert.deepEqual(
        [png.readUInt32BE(16), png.readUInt32BE(20)],
        [1080, 1350],
      )
      await page.keyboard.press('Escape')
      await modal.waitFor({ state: 'hidden' })
      await focused(share)
      await open(shared, 'loa')
      assert.equal(
        await result.locator('time').getAttribute('datetime'),
        '1997-03-13',
      )
      assert.equal(await result.locator('.caseValue').textContent(), '<0,2 ppm')
      assert.match(await result.innerText(), /CESMEC/)
      assert.equal(
        await sampling.inputValue(),
        new URL(shared).searchParams.get('dato'),
      )

      await control('Cambiar río').selectOption('damas')
      await control('Punto de muestreo').selectOption(
        'Río Damas, aguas abajo de la descarga de Watt’s',
      )
      await result.getByText('>2.419,6 ger/100ml', { exact: true }).waitFor()
      await checkPage()
      await control('Cambiar río').selectOption('estrecho')
      await main
        .getByRole('heading', { name: 'Mediciones pendientes' })
        .waitFor()
      assert.equal(
        await main.locator('.caseResult, .caseStations, a[download]').count(),
        0,
      )
      await checkPage(width > 320)
      await page.goBack()
      await result.getByText('>2.419,6 ger/100ml', { exact: true }).waitFor()
      await focused(main)

      if (width > 320) {
        // Un enlace con el identificador del Loa no puede mostrar ese dato en el Damas.
        await open('/rios/damas' + new URL(shared).search, 'damas')
        await main.getByText(/Ese resultado no está disponible/).waitFor()
        assert.doesNotMatch(await result.innerText(), /CESMEC|Sloman/)
      } else {
        for (const size of [320, 375, 390]) {
          await page.setViewportSize({ width: size, height })
          const brand = await page.locator('.brand > span').boundingBox()
          const icon = await page.locator('.riverAtlasLink svg').boundingBox()
          assert(
            brand.x + brand.width <= icon.x,
            'Marca sobre el mapa a ' + size,
          )
        }
      }
      assert.deepEqual(errors, [])
    } finally {
      await context.close()
    }
  }

  // En una primera visita lenta font-display: optional puede dejar activa
  // la fuente del teléfono. El acceso a Ríos debe dejar espacio al menú.
  const phone = await browser.newPage({
    viewport: { width: 320, height: 680 },
    locale: 'es-CL',
    reducedMotion: 'reduce',
  })
  try {
    await phone.route('**/*.woff2', (request) => request.abort())
    await phone.goto(new URL('/', base).href)
    await phone.locator('main[data-ready=true]').waitFor()
    await phone.evaluate(() => globalThis.document.fonts.ready)
    const menu = phone.locator('.siteHeader .menuButton')
    for (const width of [
      320, 335, 360, 371, 375, 390, 415, 416, 430, 540, 541, 768,
    ]) {
      await phone.setViewportSize({ width, height: 680 })
      const boxes = await phone.locator('.siteHeader').evaluate((header) => {
        const measure = (selector) =>
          header.querySelector(selector).getBoundingClientRect().toJSON()
        return {
          brand: measure('.brand > span'),
          rivers: measure('.riverAtlasLink'),
          theme: measure('.theme'),
          menu: measure('.menuButton'),
          header: header.getBoundingClientRect().toJSON(),
          pageWidth: header.ownerDocument.documentElement.scrollWidth,
        }
      })
      const { brand, rivers, theme, menu: button, header, pageWidth } = boxes
      assert(
        brand.top >= header.top - 1 && brand.bottom <= header.bottom + 1,
        'Altura de marca a ' + width,
      )
      assert(
        brand.right <= rivers.left + 1 &&
          rivers.right <= theme.left + 1 &&
          theme.right <= button.left + 1,
        'Controles superpuestos a ' + width,
      )
      assert(
        button.right <= width && pageWidth <= width + 1,
        'Menú fuera de la pantalla a ' + width,
      )
    }
    await phone.setViewportSize({ width: 320, height: 680 })
    await menu.press('Enter')
    await phone.locator('.siteHeader nav a[href="/mediciones"]').waitFor()
    await phone.keyboard.press('Escape')
    assert.equal(await menu.getAttribute('aria-expanded'), 'false')

    // Con JavaScript todavía en tránsito, la edición estática no debe
    // mostrar otra muestra o todas las regiones en un enlace filtrado.
    await phone.route('**/assets/*.js', (request) => request.abort())
    for (const [url, selector] of [
      ['/rios/loa?dato=pendiente', '.caseMeasurements'],
      ['/rios?region=Antofagasta', '.atlasBody'],
    ]) {
      await phone.goto(new URL(url, base).href)
      const first = phone.locator('main[data-ready="false"] ' + selector)
      assert.equal(await first.count(), 1)
      assert.equal(await first.isVisible(), false)
    }
  } finally {
    await phone.close()
  }
}
