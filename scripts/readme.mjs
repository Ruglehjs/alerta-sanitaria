// Capturas del tablero local. No se modifican fechas, muestras ni resultados.
import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'

const base = new URL(process.env.PREVIEW_URL || 'http://127.0.0.1:4793/')
if (!['127.0.0.1', 'localhost'].includes(base.hostname))
  throw Error('Usa el sitio local para generar las capturas')
const dir = 'docs/imagenes'
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || 'chrome',
})
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 980 },
    locale: 'es-CL',
    timezoneId: 'America/Santiago',
    colorScheme: 'light',
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(12000)
  async function shot(name, start, end = start) {
    await page.evaluate(() => document.fonts.ready)
    await page
      .locator('.sectionPhoto img')
      .evaluateAll((images) => Promise.all(images.map((img) => img.decode())))
    const first = await page.locator(start).boundingBox()
    const last = await page.locator(end).boundingBox()
    const margin = ['header.siteHeader', '.caseIntro'].includes(start) ? 0 : 16
    const clip = {
      x: 0,
      y: first.y - margin,
      width: page.viewportSize().width,
      height: last.y + last.height - first.y + margin,
    }
    await page.screenshot({
      path: dir + '/' + name + '.png',
      clip,
      animations: 'disabled',
    })
  }
  async function waitForLandscape() {
    await page
      .locator(
        'main[data-ready=true] .landscape[data-state=ready] canvas[data-streams=true][data-detail=true]',
      )
      .waitFor()
    await page.evaluate(() => document.fonts.ready)
    await page.evaluate(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(done)),
        ),
    )
  }
  async function waitForReading() {
    await waitForLandscape()
    await page.locator('.journeyStage a[href="#resultado-rio"]').first().click()
    await page
      .locator('.journeyStage[data-leaving]')
      .waitFor({ state: 'detached' })
    await page.locator('.heroBackdrop').evaluate((img) => img.decode())
    await page
      .locator('#resultado-rio')
      .evaluate((el) =>
        el.scrollIntoView({ block: 'start', behavior: 'instant' }),
      )
  }
  async function waitForPlot() {
    await page.waitForFunction(() => {
      const svg = document.querySelector('.ex-plot svg')
      return (
        svg &&
        Math.abs(
          svg.getBoundingClientRect().width - svg.viewBox.baseVal.width,
        ) < 1
      )
    })
  }
  async function savePoster(id) {
    const url = new URL('/datos-importantes', base)
    url.searchParams.set('hallazgo', id)
    await page.goto(url.href)
    await page
      .locator('main[data-ready="true"] [data-insight="' + id + '"]')
      .waitFor()
    await saveShare('Compartir')
  }
  async function saveShare(button, filename) {
    await page.getByRole('button', { name: button, exact: true }).click()
    const [png] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('link', { name: 'Guardar imagen' }).click(),
    ])
    await png.saveAs(dir + '/' + (filename ?? png.suggestedFilename()))
    await page.keyboard.press('Escape')
  }
  await page.goto(base.href)
  await page.locator('.heroNumber').waitFor()
  await waitForReading()
  await shot('mapocho', 'header.siteHeader', '.hero')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForFunction(
    () =>
      Math.abs(
        document.querySelector('#resultado-rio').getBoundingClientRect().top -
          document.querySelector('header.siteHeader').offsetHeight,
      ) < 2,
  )
  await page.mouse.move(0, 0)
  await page.screenshot({ path: dir + '/mapocho-movil.png' })
  const mode = page.getByRole('switch')
  await mode.click()
  await page.screenshot({ path: dir + '/mapocho-movil-claro.png' })
  await mode.click()
  await page.getByRole('button', { name: 'Más' }).click()
  await page.locator('#siteMenu[data-open=true]').waitFor()
  await page.screenshot({ path: dir + '/menu-movil.png' })
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 1200, height: 2800 })
  await page.locator('.topicArt').first().waitFor()
  await page.waitForLoadState('load')
  await page
    .locator('.riverUpdates')
    .evaluate((el) =>
      el.scrollIntoView({ block: 'center', behavior: 'instant' }),
    )
  await shot('novedades', '.riverUpdates')
  await shot('accesos', '.topics')
  await saveShare('Compartir medición', 'compartir-inicio.png')
  await page.goto(new URL('/datos-importantes', base).href)
  await page.locator('.insightArticle').waitFor()
  await shot('datos-importantes', 'header.siteHeader', '.insightFoot')
  await savePoster('aviso-los-bronces')
  await page.setViewportSize({ width: 1200, height: 980 })
  await page.goto(new URL('/rios/loa', base).href)
  await page.locator('.heroNumber').waitFor()
  await waitForReading()
  await shot('loa', 'header.siteHeader', '.hero')
  // Las capturas documentan ambos temas con la misma edición local.
  await page.getByRole('switch').click()
  await page.setViewportSize({ width: 1200, height: 2800 })
  await savePoster('cobre-maipo')
  await page.goto(new URL('/mediciones', base).href)
  await page.locator('.ex-reading').waitFor()
  await waitForPlot()
  await shot('mediciones', '.ex-intro', '.ex-advanced')
  await saveShare('Compartir', 'compartir-mediciones.png')
  const phone = await browser.newPage({
    viewport: { width: 390, height: 844 },
    locale: 'es-CL',
    timezoneId: 'America/Santiago',
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  await phone.goto(new URL('/mediciones', base).href)
  await phone.locator('main[data-ready=true] .ex-plot svg').first().waitFor()
  await phone.evaluate(() => document.fonts.ready)
  await phone.locator('.sectionPhoto img').evaluate((img) => img.decode())
  await phone.screenshot({ path: dir + '/mediciones-movil.png' })
  await phone.setViewportSize({ width: 667, height: 375 })
  const intake = phone
    .locator('.ex-nav')
    .getByRole('link', { name: 'Captación' })
  await intake.tap()
  await intake.and(phone.locator('[aria-current=page]')).waitFor()
  await phone.locator('.sectionPhoto img').evaluate((img) => img.decode())
  await phone.screenshot({ path: dir + '/mediciones-horizontal.png' })
  await phone.close()
  await page.goto(
    new URL(
      '/aportes-ciudadanos/los-bronces/graficos?estudio=monitoreo&punto=RM-LA&parametro=mnd&vista=comparar&con=nsca&otro=RM-LA&fecha=2026-12-17',
      base,
    ).href,
  )
  await page.locator('.agencyDifference').waitFor()
  await waitForPlot()
  await shot(
    'contraste-los-almendros',
    '.ex-intro',
    '.agencyContext:has(.agencyLink)',
  )
  await page.goto(
    new URL(
      '/aportes-ciudadanos/los-bronces/graficos?estudio=monitoreo&punto=SF-PMS&parametro=cu&vista=comparar&con=sma&otro=RM-LA&fecha=2026-12-19',
      base,
    ).href,
  )
  // La versión estática muestra dos puntos hasta aplicar la comparación del enlace.
  await page.locator('main[data-ready=true] .monitoringPeer').waitFor()
  await waitForPlot()
  await shot('monitoreo-anglo', '.ex-intro', '.monitoringChecks')
  await page.goto(
    new URL(
      '/aportes-ciudadanos/los-bronces/graficos?estudio=colina&segundo=1349',
      base,
    ).href,
  )
  await page.locator('.archiveDraw').waitFor()
  await waitForPlot()
  await shot('colina-2019', '.ex-intro', '.archiveMore')
  await page.goto(new URL('/aportes-ciudadanos/los-bronces', base).href)
  await page.locator('.broncesReading').waitFor()
  await shot('los-bronces', '.broncesTop', '.broncesReading')
  await page.locator('.broncesFold > summary').click()
  await page.locator('.broncesChecks').waitFor()
  await shot('cruces-archivo', '.broncesChecks')
  await page.goto(new URL('/aportes-ciudadanos?aporte=ley-19300', base).href)
  await page.locator('.lawGuide').waitFor()
  await shot('ley-19300', '.lawGuide .broncesTop', '.lawGuide .publication')
  await page.goto(
    new URL('/aportes-ciudadanos?aporte=bibliografia&referencia=5', base).href,
  )
  await page.locator('main[data-ready=true] .bibReading').waitFor()
  const theme = page.getByRole('switch')
  if ((await theme.getAttribute('aria-checked')) === 'true') await theme.click()
  await page.locator('html:not(.dark)').waitFor()
  await shot('bibliografia', '.bibStudy')
  await page.setViewportSize({ width: 390, height: 1700 })
  await theme.click()
  await page.locator('html.dark').waitFor()
  await shot('bibliografia-movil', '.bibStudy')
  await page.setViewportSize({ width: 1200, height: 2800 })
  await page.goto(new URL('/rios/loa/mediciones', base).href)
  await page.locator('.ex-reading').waitFor()
  await waitForPlot()
  await shot('loa-mediciones', '.ex-intro', '.ex-advanced')
  await page.goto(new URL('/rios', base).href)
  await page.locator('.atlasDirectory').waitFor()
  await shot('rios', '.atlas')
  await page.goto(new URL('/zona', base).href)
  await page.getByRole('tab', { name: 'Río y relaves' }).click()
  await page.locator('.waterway').first().waitFor()
  await page.locator('.mapMarker').first().waitFor()
  await page.locator('.zoneScope').click()
  await shot('estaciones', '.zoneViews')
  await page.route('https://**', (route) => route.abort())
  await page.goto(new URL('/cronologia', base).href)
  await page.locator('.sectionPhoto img').evaluate((img) => img.decode())
  await page.waitForLoadState('load')
  await shot('cronologia', '.caseIntro', '.storyControls')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(new URL('/cronologia?pagina=2', base).href)
  await page
    .locator('main[data-ready=true] .eventIndex')
    .evaluate((el) => el.scrollIntoView({ block: 'start' }))
  await page.screenshot({
    path: dir + '/cronologia-indice-movil.png',
    animations: 'disabled',
  })
  // Reproducir una primera visita mientras llega la luz del relieve.
  const light = Promise.withResolvers()
  await page.route(
    '**/territorio/sombras.webp',
    async (route) => {
      await light.promise
      await route.continue()
    },
    { times: 1 },
  )
  try {
    await page.goto(base.href, { waitUntil: 'domcontentloaded' })
    await page
      .locator('[data-position=bronces][data-opening] .openingBrand')
      .waitFor()
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({
      path: dir + '/inicio-carga-movil.png',
      animations: 'disabled',
    })
  } finally {
    light.resolve()
  }
  await page.setViewportSize({ width: 1200, height: 2800 })
  await waitForLandscape()
  for (const dark of [true, false]) {
    if ((await theme.getAttribute('aria-checked')) !== String(dark))
      await theme.click()
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 })
      await page.mouse.move(0, 0)
      await page
        .locator('main')
        .evaluate((el) => el.focus({ preventScroll: true }))
      const suffix =
        (width === 390 ? '-movil' : '') + (dark ? '-oscuro' : '-claro')
      await waitForLandscape()
      await page.screenshot({
        path: dir + '/inicio' + suffix + '.png',
        animations: 'disabled',
      })
      if ((width === 390) === dark) {
        const select = page.locator('.choosePlace select')
        await select.selectOption(width === 390 ? '5' : '3')
        await page
          .locator(
            width === 390
              ? '[data-position=neutralizacion]'
              : '[data-position=muro]',
          )
          .waitFor()
        await page
          .locator('main')
          .evaluate((el) => el.focus({ preventScroll: true }))
        await waitForLandscape()
        await page.screenshot({
          path: dir + '/cuenca' + suffix + '.png',
          animations: 'disabled',
        })
        await select.selectOption('0')
        await page.locator('[data-position=bronces]').waitFor()
        await waitForLandscape()
      }
      await page.locator('.openSearch').click()
      await page.getByRole('searchbox').fill('Manganeso')
      await page.locator('#group-mediciones').waitFor()
      await page.screenshot({
        path: dir + '/buscador' + suffix + '.png',
        animations: 'disabled',
      })
      await page.keyboard.press('Escape')
      await page.locator('.siteSearch').waitFor({ state: 'hidden' })
    }
  }
} finally {
  await browser.close()
}
