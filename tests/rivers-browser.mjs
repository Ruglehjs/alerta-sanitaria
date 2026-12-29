import { chooseOnMap } from './river-navigation.mjs'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { runnerImport } from 'vite'
import { sampleId } from '../src/rios/model.ts'
import AxeBuilder from '@axe-core/playwright'

async function readRiverData(name) {
  const file = new URL('../src/rios/' + name + '.json', import.meta.url)
  return JSON.parse(await readFile(file, 'utf8'))
}

const labels = {
  '': 'Inicio',
  '/mediciones': 'Mediciones',
  '/cronologia': 'Cronología',
  '/noticias': 'Noticias',
  '/fuentes': 'Fuentes',
  '/contacto': 'Contacto',
}

function path(id, section = '') {
  if (id === 'mapocho') return section || '/'
  if (section === '/contacto') return section + '?rio=' + id
  return '/rios/' + id + section
}

// En móvil la navegación se fija al pie. Revisar los dos límites de la pantalla.
async function checkHeader(page) {
  const width = page.viewportSize().width
  assert.equal(
    await page
      .locator('.siteHeader #chatTrigger, .siteHeader [data-chat]')
      .count(),
    0,
  )
  const { header, dock, controls, clipped, pageWidth } = await page
    .locator('.siteHeader')
    .evaluate((bar) => {
      const controls = [
        '.brand',
        '.riverPicker',
        '.riverAtlasLink',
        '.theme',
        '.mobileTabs a:nth-child(1)',
        '.mobileTabs a:nth-child(2)',
        '.mobileTabs a:nth-child(3)',
        '.mobileTabs a:nth-child(4)',
        '.openSearch',
        '.menuButton',
        'nav ul',
      ]
        .map((selector) => ({
          selector,
          ...bar.querySelector(selector).getBoundingClientRect().toJSON(),
        }))
        .filter((rect) => rect.width > 0)
      const name = bar.querySelector('.riverPicker span')
      return {
        header: bar.getBoundingClientRect().toJSON(),
        dock: bar.querySelector('.siteTools').getBoundingClientRect().toJSON(),
        controls,
        clipped: name.scrollWidth > name.clientWidth + 1,
        pageWidth: bar.ownerDocument.documentElement.scrollWidth,
      }
    })
  assert(
    !clipped && pageWidth <= width + 1,
    'Selector recortado o desborde a ' +
      width +
      JSON.stringify({ clipped, pageWidth, controls }),
  )
  if (width <= 680) {
    assert(!controls.some((c) => c.selector === '.riverPicker'))
    const brand = page.locator('.siteHeader .brand span')
    assert(await brand.isVisible())
    assert(
      await brand.evaluate(
        (el) =>
          el.offsetHeight <=
          parseFloat(globalThis.getComputedStyle(el).lineHeight) + 1,
      ),
    )
    assert.equal(dock.bottom, page.viewportSize().height)
    assert.equal(controls.filter((a) => a.top >= dock.top).length, 5)
  }
  for (const [i, a] of controls.entries()) {
    const below = width <= 680 && a.top >= dock.top
    const bounds = below ? dock : header
    if (below) assert(a.width >= 44 && a.height >= 44)
    assert(
      a.left >= -1 &&
        a.right <= width + 1 &&
        a.top >= bounds.top - 1 &&
        a.bottom <= bounds.bottom + 1,
      a.selector + ' fuera de la cabecera a ' + width,
    )
    for (const b of controls.slice(i + 1))
      assert(
        a.right <= b.left + 1 ||
          b.right <= a.left + 1 ||
          a.bottom <= b.top + 1 ||
          b.bottom <= a.top + 1,
        a.selector + ' sobre ' + b.selector + ' a ' + width,
      )
  }
}

export async function checkRivers(base, browser) {
  const cases = await readRiverData('casos')
  // El histórico curado y las novedades revisadas del bot se guardan por separado.
  const {
    module: { taggedArticles },
  } = await runnerImport('./src/reports.ts', { envFile: false })
  const news = [...(await readRiverData('noticias')), ...taggedArticles()]
  const samples = await readRiverData('muestras')
  const options = [{ id: 'mapocho', nombre: 'Río Mapocho' }, ...cases]
  const longest = cases.reduce((a, b) =>
    a.nombre.length > b.nombre.length ? a : b,
  )
  const loaRows = samples.filter((r) => r.caso === 'loa')
  const latest = (rows) =>
    rows.toSorted(
      (a, b) =>
        b.fecha.localeCompare(a.fecha) ||
        (b.hora ?? '').localeCompare(a.hora ?? ''),
    )[0]
  const location = (url) => new URL(url, base).href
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
      let documents = 0
      page.on('request', (request) => {
        if (request.resourceType() === 'document') documents++
      })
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
      const hero = main.locator('.hero')
      const number = hero.locator('.heroNumber')
      const result = main.locator('.caseResult')
      const value = result.locator('.ex-number')
      const sampleDay = () =>
        main.locator('.caseSteps time').getAttribute('datetime')
      const focused = (el) => el.and(page.locator(':focus')).waitFor()
      const picker = page.getByLabel('Cambiar río')
      const nav = page.getByRole('navigation', { name: 'Secciones' })
      const menu = nav.locator('.menuButton')
      const theme = page.getByRole('switch')

      async function open(url, id) {
        await page.goto(location(url), { waitUntil: 'commit' })
        await main.waitFor()
        const { rivers, data } = JSON.parse(
          await page.locator('#initial').textContent(),
        )
        assert.equal(data, undefined)
        assert.equal(rivers.current?.id, id)
        for (const group of [rivers.samples, rivers.stations, rivers.news])
          assert(
            group.every((row) => row.caso === id),
            'Datos de otro río en ' + url,
          )
        if (rivers.section === 'mediciones')
          assert.equal(
            rivers.samples.length,
            samples.filter((r) => r.caso === id).length,
          )
        if (['cronologia', 'noticias'].includes(rivers.section))
          assert.equal(rivers.samples.length, 0)
      }

      async function verify(id, section) {
        await page.waitForURL(location(path(id, section)))
        await main.waitFor()
        assert.equal(await picker.inputValue(), id)
        assert.equal(
          await nav.locator('a[aria-current="page"]').textContent(),
          labels[section],
        )
        const item = options.find((c) => c.id === id)
        assert.equal(
          await page.locator('.riverPicker span').textContent(),
          item.nombre,
        )
        if (section === '/contacto') {
          await main.locator('#mensaje').waitFor()
        } else if (id !== 'mapocho') {
          await main
            .getByRole('heading', {
              name: section === '/mediciones' ? 'Mediciones' : item.nombre,
              exact: true,
            })
            .waitFor()
          assert.equal(await main.locator('details[open], .bullet').count(), 0)
          if (section === '/cronologia') {
            assert.equal(
              await main.locator('.historyTitle').textContent(),
              item.hitos[0].titulo,
            )
            assert.equal(
              await main
                .locator('.presidents [aria-pressed=true] image')
                .count(),
              1,
            )
          } else if (section === '/noticias') {
            assert.equal(
              await main.locator('.feed h3').first().textContent(),
              latest(news.filter((n) => n.caso === id)).titulo,
            )
            assert.equal(
              await main.getByRole('tab', { selected: true }).textContent(),
              'Todas',
            )
          } else if (section === '/fuentes') {
            await main.locator('.regionalSources summary').first().waitFor()
          } else {
            const newest = latest(samples.filter((r) => r.caso === id))
            if (newest && !section) {
              assert.equal(await hero.getAttribute('data-river'), id)
              assert.equal(await hero.locator('.heroBackdrop').getAttribute('src'), '/photos/' + id + '.jpg')
              await hero.evaluate(el=>el.scrollIntoView({behavior:'instant'}))
              await hero.locator('.heroBackdrop').evaluate((el) => el.decode())
              assert.equal(
                await hero
                  .locator('.samplePlace time')
                  .getAttribute('datetime'),
                newest.fecha,
              )
              assert.equal(
                await hero
                  .locator('.sampleFilters > :first-child[title]')
                  .getAttribute('title'),
                newest.lugar,
              )
              assert.equal(
                await hero
                  .locator('.heroActions .dataLink')
                  .getAttribute('href'),
                path(id, '/mediciones') + '?dato=' + sampleId(newest),
              )
              assert.equal(
                await number.getAttribute('data-tone'),
                ['loa', 'la-ligua', 'estrecho', 'maipo'].includes(id)
                  ? 'high'
                  : 'ok',
              )
              assert(
                (await hero.locator('.heroCaption').innerText()).includes(
                  'riego',
                ),
              )
              assert((await hero.locator('.weekDay').count()) > 0)
              assert.equal(await main.locator('.shortcuts a').count(), 3)
              assert.equal(await result.count(), 0)
              await page.evaluate(() => globalThis.document.fonts.ready)
              const channels = await number.evaluate((el) =>
                globalThis
                  .getComputedStyle(el)
                  .color.match(/[0-9]+/g)
                  .map(Number),
              )
              assert.equal(
                channels[0] > channels[1],
                (await number.getAttribute('data-tone')) === 'high',
              )
            } else if (newest) {
              assert.equal(await sampleDay(), newest.fecha)
              assert.equal(
                await main
                  .locator('.ex-site span[title]')
                  .getAttribute('title'),
                newest.lugar,
              )
              const graph = main.locator('.ex-graph .ex-plot')
              assert(await graph.isVisible())
              const state = await result
                .locator('.ex-reading')
                .getAttribute('data-tone')
              assert.equal(
                state,
                ['loa', 'la-ligua', 'estrecho', 'maipo'].includes(id)
                  ? 'above'
                  : 'within',
              )
              const channels = await value.evaluate((el) =>
                globalThis
                  .getComputedStyle(el)
                  .color.match(/[0-9]+/g)
                  .map(Number),
              )
              assert.equal(channels[0] > channels[1], state === 'above')
              assert.equal(
                await graph.locator('line[stroke-dasharray="6 5"]').count(),
                ['cruces', 'estrecho'].includes(id) ? 2 : 1,
              )
            } else {
              assert.equal(await result.count(), 0)
              assert((await main.innerText()).includes(item.pendiente))
            }
          }
        }
        await checkHeader(page)
      }
      async function change(id, section) {
        const before = documents
        if (width <= 680) {
          await chooseOnMap(page, id)
          if (section) await navigate(id, section)
          else await verify(id, section)
        } else {
          await picker.selectOption(id)
          await verify(id, section)
        }
        assert.equal(documents, before, 'El selector recargó el documento')
      }
      async function navigate(id, section) {
        const quick =
          width <= 680 &&
          ['', '/mediciones', '/cronologia', '/noticias'].includes(section)
        if (!quick && (await menu.isVisible())) await menu.press('Enter')
        if (width > 680 && ['/fuentes', '/contacto'].includes(section))
          await button('Más').press('Enter')
        const link = (quick ? page.locator('.mobileTabs') : nav).getByRole(
          'link',
          {
            name: labels[section],
            exact: true,
          },
        )
        assert.equal(await link.getAttribute('href'), path(id, section))
        await link.press('Enter')
        await verify(id, section)
        await focused(main)
        assert.equal(await menu.getAttribute('aria-expanded'), 'false')
      }
      async function checkPage(audit = false) {
        await page.evaluate(() => globalThis.document.fonts.ready)
        assert.equal(await main.locator('.bullet').count(), 0)
        assert.doesNotMatch(
          await main.innerText(),
          /alerta sanitaria en la Región Metropolitana/i,
        )
        await checkHeader(page)
        if (!audit) return
        const { violations } = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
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

      await page.goto(location('/'))
      await verify('mapocho', '')
      const available = await picker
        .locator('option')
        .evaluateAll((nodes) => nodes.map((n) => [n.value, n.textContent]))
      assert.deepEqual(
        available.sort(),
        options.map((c) => [c.id, c.nombre]).sort(),
      )
      if (width > 320) await theme.press('Space')
      assert.equal(await theme.isChecked(), width === 320)
      await change('loa', '')
      assert.equal(await number.textContent(), '0,186 mg/L')
      assert.match(
        await hero.locator('.heroReference').textContent(),
        /1,86×.*0,10 mg\/L/,
      )
      assert.match(
        await hero.locator('.heroCaption').innerText(),
        /Arsénico sobre el límite de riego/,
      )
      assert.equal(await control('Estudio').count(), 0)
      await checkPage(true)

      // Los controles compactos llevan al mismo resultado al copiar, descargar, abrir la ficha y volver.
      const chooseCover = async (name, option) => {
        await control(name).press('Enter')
        await page
          .getByRole('option', { name: option, exact: true })
          .press('Enter')
        await focused(control(name))
      }
      await chooseCover('Parámetro del río', 'Cobre total')
      await page.waitForURL('**/rios/loa?lectura=*cobre-total*')
      const copperURL = page.url()
      assert.equal(await number.getAttribute('data-tone'), 'ok')
      assert.equal(await number.textContent(), '<0,007 mg/L')
      assert.match(
        await hero.locator('.heroCaption').innerText(),
        /Cobre bajo el límite/,
      )
      const details = await hero.locator('.dataLink').getAttribute('href')
      assert.equal(
        await nav.locator('a[href*="mediciones"]').getAttribute('href'),
        details,
      )
      await button('Compartir medición').press('Enter')
      const heroModal = page.getByRole('dialog')
      const link = new URL(await heroModal.locator('input').inputValue())
      assert.equal(link.pathname + link.search, details)
      await heroModal.locator('img.sharePreview').waitFor()
      assert.match(
        await heroModal.locator('img.sharePreview').getAttribute('alt'),
        /Río Loa.*Cobre total.*<0,007 mg\/L/,
      )
      const coverImage = await download('Guardar imagen')
      assert.deepEqual(
        [coverImage.readUInt32BE(16), coverImage.readUInt32BE(20)],
        [1080, 1350],
      )
      await page.keyboard.press('Escape')
      await focused(button('Compartir medición'))
      const measurements =
        width <= 680
          ? page.locator('.mobileTabs a[href*="mediciones"]')
          : hero.locator('.dataLink')
      assert.equal(await measurements.getAttribute('href'), details)
      await measurements.press('Enter')
      await page.waitForURL(location(details))
      assert.equal(await value.textContent(), '<0,007 mg/L')
      await page.goBack()
      await page.waitForURL(copperURL)
      assert.equal(await number.getAttribute('data-tone'), 'ok')
      await chooseCover('Estación de monitoreo', 'Río Loa en Finca')
      await page.waitForURL('**/rios/loa?lectura=*en-finca*')
      await page.goBack()
      await page.waitForURL(copperURL)
      await chooseCover('Parámetro del río', 'Temperatura del agua')
      await page.waitForURL('**/rios/loa?lectura=*temperatura-del-agua*')
      assert.equal(await number.getAttribute('data-tone'), 'unknown')
      await page.goBack()
      await page.waitForURL(copperURL)
      await page.goBack()
      await verify('loa', '')

      // El mapa conserva el río elegido y el filtro de región en la URL.
      await page
        .getByRole('link', { name: 'Mapa de ríos de Chile', exact: true })
        .press('Enter')
      await page.waitForURL(location('/rios?rio=loa'))
      await checkPage(true)
      const region = control('Región')
      await region.focus()
      await region.selectOption('Antofagasta')
      await page.waitForURL(location('/rios?rio=loa&region=Antofagasta'))
      await focused(region)
      const filtered = main.locator('.atlasDirectory a')
      assert.equal(
        await filtered.count(),
        cases.filter((c) => c.region === 'Antofagasta').length,
      )
      await filtered.and(main.locator('a[href="/rios/loa"]')).press('Enter')
      await verify('loa', '')
      await focused(main)
      await navigate('loa', '/mediciones')
      const advanced = main.locator('details.dataViews')
      assert.equal(await advanced.evaluate((el) => el.open), false)
      assert.equal(await main.getByRole('table').count(), 0)
      assert.equal(await sampleDay(), '2025-11-20')
      assert.equal(
        await control('Estudio').inputValue(),
        'Red de calidad de agua de la DGA',
      )
      const dateOffset = () =>
        main
          .locator('.caseSteps')
          .evaluate(
            (el) =>
              el.getBoundingClientRect().top -
              el.closest('.ex-graph').getBoundingClientRect().top,
          )
      const startOffset = await dateOffset()
      await control('Punto de muestreo').selectOption(
        'Río Loa en el vado Santa Bárbara',
      )
      await page.waitForURL('**/rios/loa/mediciones?dato=*santa-barbara*')
      assert(Math.abs(startOffset - (await dateOffset())) < 2)
      await page.goBack()
      await page.waitForURL(location('/rios/loa/mediciones'))
      await main.locator('.caseSteps time[datetime="2025-11-20"]').waitFor()
      const plot = main.getByRole('slider')
      await plot.press('ArrowLeft')
      await page.waitForURL('**/rios/loa/mediciones?dato=*')
      assert((await sampleDay()) < '2025-11-20')
      await focused(plot)
      await page.goBack()
      await main.locator('.caseSteps time[datetime="2025-11-20"]').waitFor()
      const previous = button('Resultado anterior')
      await previous.press('Enter')
      await page.waitForURL('**/rios/loa/mediciones?dato=*')
      await focused(previous)
      await page.goBack()
      await main.locator('.caseSteps time[datetime="2025-11-20"]').waitFor()
      await focused(previous)

      // Dos laboratorios informaron resultados distintos el mismo día en Sloman.
      await control('Estudio').selectOption(
        'Comisión Nacional del Medio Ambiente, Región de Antofagasta',
      )
      await control('Parámetro').selectOption('Nitrógeno total')
      await main
        .locator('.ex-element span')
        .filter({ hasText: 'Nitrógeno total' })
        .waitFor()
      const sampling = control('Fecha y muestra')
      await sampling.focus()
      await sampling.selectOption({
        label: '13 mar 1997 · Toma de D.P.A. y análisis de CESMEC',
      })
      await value.filter({ hasText: '<0,2 ppm' }).waitFor()
      await focused(sampling)
      const chosen = page.url()
      assert.match(chosen, /\/rios\/loa\/mediciones\?dato=1997-03-13-.*cesmec$/)
      await button('Resultado siguiente').press('Enter')
      await value.filter({ hasText: '0,6 ppm' }).waitFor()
      assert.equal(await sampleDay(), '1997-03-13')
      await main.locator('.caseSteps button:focus').waitFor()
      assert.notEqual(page.url(), chosen)
      await page.goBack()
      await page.waitForURL(chosen)
      await value.filter({ hasText: '<0,2 ppm' }).waitFor()
      await main.locator('.caseSteps button:focus').waitFor()

      await advanced.locator('summary').press('Enter')
      await page.waitForURL(chosen + '&vista=grafico')
      await button('Tabla').press('Enter')
      const tableUrl = chosen + '&vista=tabla'
      await page.waitForURL(tableUrl)
      const currentRow = advanced.locator('tbody tr[aria-current=true]')
      await currentRow.filter({ hasText: 'CESMEC' }).waitFor()
      const readingCell = currentRow.locator('td').last()
      assert.equal(await readingCell.innerText(), '<0,2 ppm\nSin referencia')
      await open(tableUrl, 'loa')
      await currentRow.filter({ hasText: 'CESMEC' }).waitFor()
      assert.equal(await advanced.evaluate((el) => el.open), true)
      assert.equal(await button('Tabla').getAttribute('aria-pressed'), 'true')
      await button('Comparar').press('Enter')
      await page.waitForURL(chosen + '&vista=comparar')
      await advanced.locator('summary').press('Enter')
      await page.waitForURL(chosen)
      assert.equal(await advanced.evaluate((el) => el.open), false)

      await main.getByText('Método y descarga', { exact: true }).press('Enter')
      const csv = (await download(/Descargar .* en CSV/)).toString('utf8')
      const rows = csv.trim().split(/\r?\n/).slice(1)
      assert.equal(rows.length, loaRows.length)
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
      // La dirección antigua abre la misma muestra y conserva Mediciones
      // como sección activa al cambiar de río desde ese enlace.
      for (const url of [shared, '/rios/loa' + new URL(shared).search]) {
        await open(url, 'loa')
        await page.waitForURL(shared)
        await value.filter({ hasText: '<0,2 ppm' }).waitFor()
        assert.equal(await sampleDay(), '1997-03-13')
        assert.equal(
          await sampling.inputValue(),
          new URL(shared).searchParams.get('dato'),
        )
        assert.equal(await advanced.evaluate((el) => el.open), false)
      }

      await change('damas', '/mediciones')
      await control('Estudio').selectOption(
        'Laboratorio de Salud Pública y Laboral de Osorno, citado por la SMA',
      )
      await control('Punto de muestreo').selectOption(
        'Río Damas, aguas abajo de la descarga de Watt’s',
      )
      await value.filter({ hasText: '>2.419,6 ger/100ml' }).waitFor()
      assert.equal(
        await result.locator('.ex-reading').getAttribute('data-tone'),
        'neutral',
      )
      assert.match(await main.locator('.ex-legend').innerText(), /mayor/)
      const damasUrl = page.url()
      await checkPage()
      await change('estrecho', '/mediciones')
      assert.equal(await control('Estudio').count(), 0)
      assert.match(await main.locator('.ex-legend').innerText(), /Barrick/)
      await checkPage(width > 320)
      if (width <= 680) {
        await page.goBack()
        await page.waitForURL(location('/rios/estrecho'))
        await page.goBack()
        await page.waitForURL(location('/rios?rio=damas'))
      }
      await page.goBack()
      await page.waitForURL(damasUrl)
      await value.filter({ hasText: '>2.419,6 ger/100ml' }).waitFor()
      await focused(main)

      // La muestra de otro río no puede aparecer al copiar solo el filtro.
      await open('/rios/damas/mediciones' + new URL(shared).search, 'damas')
      await main
        .getByRole('status')
        .filter({ hasText: /no está disponible/ })
        .waitFor()
      assert.doesNotMatch(await result.innerText(), /CESMEC|Sloman/)

      // Una etiqueta no debe tapar otra toma próxima en el eje temporal.
      await change('la-ligua', '/mediciones')
      await control('Parámetro').selectOption('Cobre total')
      await main.locator('.ex-number').filter({ hasText: '0,011' }).waitFor()
      const covered = await main.locator('.ex-plot svg').evaluate((el) => {
        const label = el
          .querySelector('.ex-annotation rect')
          ?.getBoundingClientRect()
        if (!label) return false
        return [...el.querySelectorAll('.ex-point')].some((point) => {
          const box = point.getBoundingClientRect()
          return (
            box.left < label.right &&
            box.right > label.left &&
            box.bottom > label.top &&
            box.top < label.bottom
          )
        })
      })
      assert.equal(covered, false)
      await change('loa', '/mediciones')
      const selectedStudy = main.locator('.ex-study span')
      assert.equal(await selectedStudy.textContent(), await control('Estudio').inputValue())
      assert(await selectedStudy.evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
      await navigate('loa', '/cronologia')
      const presidents = main.locator('.presidents button')
      const frei = presidents.filter({ hasText: 'Frei' })
      await presidents.last().press('Home')
      await focused(frei)
      await frei.and(main.locator('[aria-pressed=true]')).waitFor()
      assert.match(
        await main.locator('#hito .byline').textContent(),
        /Eduardo Frei Ruiz-Tagle/,
      )
      const event = page.url()
      assert.match(event, /\/rios\/loa\/cronologia\?hito=/)
      await frei.press('ArrowRight')
      await focused(presidents.nth(1))
      await presidents.nth(1).and(main.locator('[aria-pressed=true]')).waitFor()
      await page.goBack()
      await page.waitForURL(event)
      await frei.and(main.locator('[aria-pressed=true]')).waitFor()
      await open(event, 'loa')
      await frei.and(main.locator('[aria-pressed=true]')).waitFor()
      await checkPage(true)
      await change('la-ligua', '/cronologia')
      const twins = presidents.filter({ hasText: 'Piñera' })
      assert.equal(await twins.count(), 2)
      for (const term of await twins.all())
        assert(await term.locator('small').isVisible())
      await checkPage(true)
      await open(
        '/rios/maipo/cronologia?hito=la-pucv-difundio-los-primeros-resultados-del-rio-y-del-pozo',
        'maipo',
      )
      const university = main.locator('#hito .historyTitle')
      assert.match(await university.textContent(), /El gobernador difundió/)
      assert.match(
        await main.locator('#hito article').innerText(),
        /0,764.*0,098/,
      )
      await main.getByRole('button', { name: 'Hito anterior' }).click()
      await main
        .getByRole('button', { name: 'Hito siguiente', exact: true })
        .click()
      await page.waitForURL(
        location(
          '/rios/maipo/cronologia?hito=el-gobernador-difundio-el-informe-de-la-pucv-sobre-el-rio-y-el-pozo',
        ),
      )
      assert.match(await university.textContent(), /El gobernador difundió/)
      await change('loa', '/cronologia')

      await navigate('loa', '/noticias')
      const official = main.getByRole('tab', { name: 'Oficial', exact: true })
      await official.press('Enter')
      await page.waitForURL(location('/rios/loa/noticias?tipo=oficial'))
      await open(page.url(), 'loa')
      assert.equal(await official.getAttribute('aria-selected'), 'true')
      const kinds = await main.locator('.feed .meta').allTextContents()
      assert(kinds.length && kinds.every((text) => text.includes('Oficial')))
      await change('aconcagua', '/noticias')
      // Con seis categorías, ninguna debe quedar sola en la segunda fila.
      const tabs = main.getByRole('tab')
      for (const name of ['Comunidad', 'Universidad']) {
        await main.getByRole('tab', { name, exact: true }).press('Enter')
        await main.getByRole('tab', { name, selected: true }).waitFor()
        const lines = await tabs.evaluateAll((nodes) => {
          const rows = Object.groupBy(nodes, (n) =>
            Math.round(n.getBoundingClientRect().top),
          )
          return Object.values(rows).map((row) => row.length)
        })
        assert.deepEqual(lines, width === 320 ? [3, 3] : [6])
      }
      await change('damas', '/noticias')
      await change('loa', '/noticias')
      await checkPage(true)

      await navigate('loa', '/fuentes')
      await main.locator('.regionalSources summary').first().press('Enter')
      await main.locator('.regionalSources details[open] a').first().waitFor()
      await change('damas', '/fuentes')
      await change('loa', '/fuentes')
      await navigate('loa', '/contacto')
      await change('damas', '/contacto')
      await page.reload()
      await verify('damas', '/contacto')
      await navigate('damas', '')

      // Cada opción debe abrir su propia portada con la toma más reciente.
      for (const { id } of cases) {
        if ((await picker.inputValue()) !== id) await change(id, '')
        if (!samples.some((row) => row.caso === id)) continue
        const image = hero.locator('.heroBackdrop')
        await image.evaluate((el) => el.decode())
        assert.equal(await image.getAttribute('src'), '/photos/' + id + '.jpg')
        assert.equal(await image.getAttribute('alt'), '')
        assert.equal(await hero.locator('.riverScene :is(a,button)').count(), 0)
      }
      await change('mapocho', '')
      await main.locator('.heroNumber').waitFor()
      assert.equal(await theme.isChecked(), width === 320)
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
    await phone.goto(location(path(longest.id, '/cronologia')))
    await phone.locator('main[data-ready=true]').waitFor()
    await phone.evaluate(() => globalThis.document.fonts.ready)
    const menu = phone.locator('.siteHeader .menuButton')
    for (const width of [
      320, 335, 360, 364, 365, 375, 390, 415, 416, 430, 540, 541, 680, 681, 768,
      819, 820, 1015, 1016, 1100, 1101, 1160, 1161, 1199, 1200, 1269, 1270,
      1300, 1440, 1536, 1920,
    ]) {
      await phone.setViewportSize({ width, height: 680 })
      await checkHeader(phone)
    }
    // Anchos medidos en Chromium de Linux sin las fuentes web. El selector
    // de Aconcagua debe conservar su texto completo al aparecer «Buscar».
    const fallback = await phone.addStyleTag({
      content: `
        .siteHeader .brand { min-width: 245px }
        .siteHeader .sections ul { min-width: 389px }
        .siteHeader .openSearch { min-width: 111px }
        .siteHeader .riverPicker span::before { content: ''; display: block; width: 133px }
        @media (min-width: 1270px) {
          .siteHeader .riverAtlasLink { min-width: 126px }
        }
      `,
    })
    for (const width of [1200, 1270, 1440]) {
      await phone.setViewportSize({ width, height: 680 })
      await checkHeader(phone)
    }
    await fallback.evaluate((style) => style.remove())
    await phone.setViewportSize({ width: 320, height: 680 })
    await phone
      .locator('.mobileTabs a[href="' + path(longest.id, '/cronologia') + '"]')
      .waitFor()
    await menu.press('Enter')
    await phone
      .locator('.siteHeader .sections a[href="/zona?rio=' + longest.id + '"]')
      .waitFor()
    await phone.keyboard.press('Escape')
    assert.equal(await menu.getAttribute('aria-expanded'), 'false')

    // Mientras se descarga JavaScript, no presentar un filtro, una muestra
    // o una noticia distinta de la pedida en el enlace.
    await phone.route('**/assets/*.js', (request) => request.abort())
    await phone.goto(location('/rios/loa/cronologia?pagina=1'))
    await phone
      .locator('main[data-ready="false"] .timeline .historyTitle')
      .waitFor()
    assert.equal(await phone.locator('.eventIndex time').count(), 10)
    for (const [url, selector] of [
      ['/rios/loa?dato=pendiente', '.riverCase'],
      ['/rios/loa/mediciones?dato=pendiente&vista=tabla', '.caseMeasurements'],
      ['/rios/loa/noticias?tipo=oficial', '.newsTabs'],

      ['/rios?region=Antofagasta', '.atlasBody'],
    ]) {
      await phone.goto(location(url))
      const first = phone.locator('main[data-ready="false"] ' + selector)
      assert.equal(await first.count(), 1, url)
      assert.equal(await first.isVisible(), false, url)
    }
  } finally {
    await phone.close()
  }
}
