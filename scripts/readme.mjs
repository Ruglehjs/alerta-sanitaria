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
    viewport: { width: 1200, height: 2800 },
    locale: 'es-CL',
    timezoneId: 'America/Santiago',
    colorScheme: 'light',
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(12000)
  async function shot(name, start, end = start) {
    await page.evaluate(() => document.fonts.ready)
    const first = await page.locator(start).boundingBox()
    const last = await page.locator(end).boundingBox()
    const margin = start === 'header.siteHeader' ? 0 : 16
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
  await page.locator('.picture img').evaluate((img) => img.decode())
  await shot('mapocho', 'header.siteHeader', '.hero')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('.picture img').evaluate((img) => img.decode())
  await page.screenshot({ path: dir + '/mapocho-movil.png' })
  await page.getByRole('button', { name: 'Menú' }).click()
  await page.locator('#siteMenu[data-open=true]').waitFor()
  await page.screenshot({ path: dir + '/menu-movil.png' })
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 1200, height: 2800 })
  await page.locator('.topicArt').first().waitFor()
  await page.waitForLoadState('load')
  await shot('accesos', '.topics')
  await saveShare('Compartir medición', 'compartir-inicio.png')
  await page.goto(new URL('/datos-importantes', base).href)
  await page.locator('.insightArticle').waitFor()
  await shot('datos-importantes', 'header.siteHeader', '.insightFoot')
  await savePoster('aviso-los-bronces')
  await page.goto(new URL('/rios/loa', base).href)
  await page.locator('.heroNumber').waitFor()
  await page.locator('.picture img').evaluate((img) => img.decode())
  await shot('loa', 'header.siteHeader', '.hero')
  // Las capturas documentan ambos temas con la misma edición local.
  await page.getByRole('switch').click()
  await savePoster('cobre-maipo')
  await page.goto(new URL('/mediciones', base).href)
  await page.locator('.ex-reading').waitFor()
  await waitForPlot()
  await shot('mediciones', '.ex-intro', '.ex-advanced')
  await saveShare('Compartir', 'compartir-mediciones.png')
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
  await page.locator('.caseIntro img').evaluate((img) => img.decode())
  await page.waitForLoadState('load')
  await shot('cronologia', '.caseIntro', '.storyControls')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(new URL('/cronologia?pagina=2', base).href)
  await page.locator('main[data-ready=true] .eventIndex').evaluate((el) => el.scrollIntoView({ block: 'start' }))
  await page.screenshot({ path: dir + '/cronologia-indice-movil.png', animations: 'disabled' })
  await page.setViewportSize({ width: 1200, height: 2800 })
  await page.goto(base.href)
  await page.locator('main[data-ready=true] .picture img').evaluate((img) => img.decode())
  // Simular solo la interpretación. Las dos tomas y sus fuentes vienen del índice.
  await page.route('**/api/preguntar', (route) => {
    const { question } = route.request().postDataJSON()
    return route.fulfill({
      json: {
        plan: {
          modo: question.includes('anterior') ? 'anterior' : 'medicion',
          buscar: 'cobre total los almendros',
          periodo: '',
        },
        selection: 1,
      },
    })
  })
  for (const dark of [true, false]) {
    if ((await theme.getAttribute('aria-checked')) !== String(dark))
      await theme.click()
    await page.locator('#askWater').click()
    const field = page.getByRole('textbox', { name: 'Tu pregunta sobre este caso' })
    await field.waitFor()
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 })
      const name = width === 390 ? 'chat-inicio-movil' : 'chat-inicio'
      await page.screenshot({
        path: dir + '/' + name + (dark ? '-oscuro' : '-claro') + '.png',
        animations: 'disabled',
      })
    }
    await field.fill('¿Cuánto cobre se midió en Los Almendros?')
    await field.press('Enter')
    const questions = page.getByRole('group', { name: 'Preguntas sugeridas' })
    await questions.getByRole('button', { name: '¿Y la anterior?' }).click()
    await page.locator('.askPast .askValue').waitFor()
    await page.locator('.askAnswer .askValue').waitFor()
    await questions.getByRole('button').nth(2).waitFor()
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 960 })
      const name = width === 390 ? 'chat-movil' : 'chat'
      await page.screenshot({
        path: dir + '/' + name + (dark ? '-oscuro' : '-claro') + '.png',
        animations: 'disabled',
      })
    }
    await page.keyboard.press('Escape')
    await page.locator('dialog[data-chat]').waitFor({ state: 'hidden' })
  }
} finally {
  await browser.close()
}
