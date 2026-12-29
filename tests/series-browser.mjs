import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

export async function checkSeries(base, browser) {
  const file = new URL('../public/data/archivo/RM-LA-mn.json', import.meta.url)
  const { readings, unit } = JSON.parse(await readFile(file, 'utf8'))
  // Hay dos muestras distintas tomadas a la misma hora. Conservar ambas.
  const expected = readings
    .filter((r) => r.lab === '023-01')
    .sort(
      (a, b) => b.at.localeCompare(a.at) || b.sample.localeCompare(a.sample),
    )
  assert.equal(expected.length, 64)
  const url = new URL(
    '/mediciones?estudio=arc023-01&punto=RM-LA&parametro=mn&vista=tabla&periodo=todo',
    base,
  )
  for (const [width, height] of [
    [320, 680],
    [1440, 900],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      locale: 'es-CL',
      timezoneId: 'America/Santiago',
      reducedMotion: 'reduce',
    })
    try {
      page.setDefaultTimeout(9000)
      const errors = []
      const blocks = []
      const indexes = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('response', (response) => {
        const path = new URL(response.url()).pathname
        if (
          response.status() >= 400 ||
          /^\/data\/(?:archivo\/|snapshot\.json)/.test(path)
        )
          errors.push([response.status(), path])
        if (path.startsWith('/series/indice/')) indexes.push(path)
        else if (path.startsWith('/series/')) blocks.push(response)
      })
      const pager = page.getByRole('navigation', {
        name: 'Páginas de mediciones',
      })
      const next = pager.getByRole('link', { name: 'Página siguiente' })
      const table = page.getByRole('region', { name: 'Tabla de resultados' })
      async function checkPage(n, loaded) {
        await pager
          .locator('a[aria-current="page"][aria-label="Página ' + n + '"]')
          .waitFor()
        const params = new URL(page.url()).searchParams
        assert.equal(params.get('pagina'), n === 1 ? null : String(n))
        for (const [k, v] of url.searchParams) assert.equal(params.get(k), v, k)
        const start = (n - 1) * 25
        const visible = expected.slice(start, start + 25)
        const ids = await table
          .locator('tbody tr td:last-child a')
          .allTextContents()
        assert.deepEqual(
          ids,
          visible.map((r) => r.sample),
        )
        assert.equal(await next.count(), n === 3 ? 0 : 1)
        assert.equal(
          await pager.locator('a[rel=prev]').count(),
          n === 1 ? 0 : 1,
        )
        assert.equal(indexes.length, 1)
        assert.equal(blocks.length, loaded)
        const block = await blocks[loaded === 1 ? 0 : n - 1].json()
        assert.deepEqual(
          block.map((r) => r.row),
          visible.map((r) => r.row),
        )
        assert(
          block.every(
            (r, i) =>
              r.study === 'arc023-01' &&
              r.site === 'RM-LA' &&
              r.parameter === 'mn' &&
              r.position === start + i,
          ),
        )
        assert(
          await page.evaluate(
            () =>
              globalThis.document.documentElement.scrollWidth <=
              globalThis.innerWidth + 1,
          ),
        )
      }
      await page.goto(url.href)
      await checkPage(1, 1)
      await next.press('Enter')
      await checkPage(2, 2)
      await page.goBack()
      await checkPage(1, 2)
      await pager.getByRole('link', { name: 'Página 3' }).press('Enter')
      await checkPage(3, 3)
      const prev = pager.getByRole('link', { name: 'Página anterior' })
      await prev.press('Enter')
      await checkPage(2, 3)
      await prev.press('Enter')
      await checkPage(1, 3)
      await pager.locator('a[aria-current="page"]:focus').waitFor()
      await next.press('Enter')
      await checkPage(2, 3)
      await next.press('Enter')
      await checkPage(3, 3)
      await pager.locator('a[aria-current="page"]:focus').waitFor()

      // En móvil, abrir la última página directamente, sin la caché en memoria.
      // Solo la descarga del período debe reunir también las otras 50 filas.
      if (width === 320) {
        blocks.length = 0
        indexes.length = 0
        await page.reload()
        await checkPage(3, 1)
      }
      await page.locator('.ex-downloads > summary').press('Enter')
      const [csv] = await Promise.all([
        page.waitForEvent('download'),
        page
          .getByRole('button', { name: 'Descargar CSV del período completo' })
          .press('Enter'),
      ])
      assert.equal(await csv.failure(), null)
      const lines = (await readFile(await csv.path(), 'utf8'))
        .trim()
        .split(/\r?\n/)
        .slice(1)
      assert.equal(lines.length, 64)
      // El CSV ordena de antiguo a reciente, al revés que la tabla.
      const actual = lines.reverse().map((line) => {
        const fields = line.slice(1, -1).split('";"')
        assert.equal(fields[2], 'Los Almendros')
        assert.equal(fields[5], 'Manganeso total')
        assert.equal(fields[8], unit)
        return [
          fields[3] + 'T' + fields[4],
          fields[11],
          Number(fields[16]),
          Number(fields[7].replace(',', '.')),
        ]
      })
      assert.deepEqual(
        actual,
        expected.map((r) => [r.at, r.sample, r.row, r.value]),
      )
      assert.equal(blocks.length, 3)
      assert.equal(new Set(blocks.map((r) => r.url())).size, 3)

      // La lectura del 25 a las 19:00 y la del 26 a las 07:00 tienen la
      // misma cifra. La fecha y la hora deben cambiar incluso si el valor no cambia.
      await page.goto(new URL('/mediciones?estudio=siss', base).href)
      const current = page.locator(
        'main[data-ready=true] .ex-step label > span',
      )
      const earlier = page.getByRole('button', { name: 'Medición anterior' })
      await current.filter({ hasText: '29 dic · 07:00' }).waitFor()
      await page.locator('.ex-reading').filter({ hasText: '0,582' }).waitFor()
      await earlier.press('Enter')
      await current.filter({ hasText: '28 dic · 07:00' }).waitFor()
      await page.locator('.ex-reading').filter({ hasText: '0,391' }).waitFor()
      await earlier.press('Enter')
      await current.filter({ hasText: '27 dic · 07:00' }).waitFor()
      await page.locator('.ex-reading').filter({ hasText: '0,470' }).waitFor()
      await earlier.press('Enter')
      await current.filter({ hasText: '26 dic · 07:00' }).waitFor()
      await earlier.press('Enter')
      await current.filter({ hasText: '25 dic · 19:00' }).waitFor()
      const selection = new URL(page.url()).searchParams
      assert.equal(selection.get('fecha'), '2026-12-25')
      assert.equal(selection.get('hora'), '19:00')
      assert.equal(await page.locator('.ex-advanced[open]').count(), 0)
      await page
        .locator('.ex-annotation text')
        .filter({ hasText: '0,601' })
        .waitFor()
      await earlier.press('Enter')
      await current.filter({ hasText: '25 dic · 07:00' }).waitFor()
      await page.locator('.ex-reading').filter({ hasText: '0,693' }).waitFor()
      await page.goBack()
      await current.filter({ hasText: '25 dic · 19:00' }).waitFor()

      await page.goto(new URL('/alimentos?tab=muestreos', base).href)
      const plot = page.locator('.ex-graph')
      await current.filter({ hasText: '26 dic · 17:00' }).waitFor()
      // Las rondas sin hora ocupan posiciones propias en vez de caer a medianoche.
      const coords = await plot
        .locator('svg .ex-point')
        .evaluateAll((nodes) =>
          nodes.map(
            (n) => n.parentElement.getAttribute('transform').split(' ')[0],
          ),
        )
      assert.equal(new Set(coords).size, 4)
      await plot.locator('.ex-reading').filter({ hasText: '0,21' }).waitFor()
      await earlier.press('Enter')
      await current.filter({ hasText: '26 dic · Mañana' }).waitFor()
      await plot.locator('.ex-reading').filter({ hasText: '0,231' }).waitFor()
      await earlier.press('Enter')
      await current.filter({ hasText: '25 dic · Tarde' }).waitFor()
      await plot.locator('.ex-reading').filter({ hasText: '0,230' }).waitFor()
      await earlier.press('Enter')
      await current.filter({ hasText: '25 dic · 05:40' }).waitFor()
      await plot.locator('.ex-reading').filter({ hasText: '0,312' }).waitFor()
      await page.goBack()
      await current.filter({ hasText: '25 dic · Tarde' }).waitFor()
      await page.locator('.explorerShare').press('Enter')
      await page.locator('img.sharePreview').waitFor()
      const shared = new URL(
        await page.locator('.shareSheet input').inputValue(),
      )
      assert.equal(shared.searchParams.get('muestra'), 'C39 · Tarde')
      assert.equal(shared.searchParams.get('punto'), 'Bocatoma Las Mercedes')
      assert(!shared.searchParams.has('hora'))
      await page.goto(new URL(shared.pathname + shared.search, base).href)
      await current.filter({ hasText: '25 dic · Tarde' }).waitFor()
      await page.locator('.ex-advanced > summary').press('Enter')
      await page.locator('.ex-downloads > summary').press('Enter')
      const [water] = await Promise.all([
        page.waitForEvent('download'),
        page
          .getByRole('button', { name: 'Descargar CSV', exact: true })
          .press('Enter'),
      ])
      const waterCsv = (await readFile(await water.path(), 'utf8'))
        .trim()
        .split(/\r?\n/)
      assert.equal(waterCsv.length, 5)
      assert.match(waterCsv[3], /"2026-12-26";"".*"0,231".*C40.*#page=9/)
      assert.match(waterCsv[4], /"2026-12-26";"17:00".*"0,21".*C41.*#page=9/)
      assert.match(waterCsv[1], /"05:40".*"0,312".*C38.*#page=8/)
      assert.match(waterCsv[2], /"2026-12-25";"".*"0,230".*C39.*#page=9/)
      assert.deepEqual(errors, [])
    } finally {
      await page.close()
    }
  }
}
