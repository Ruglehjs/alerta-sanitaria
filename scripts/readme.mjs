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
  await page.goto(base.href)
  await page.locator('.heroNumber').waitFor()
  await page.locator('.picture img').evaluate((img) => img.decode())
  await shot('mapocho', 'header.siteHeader', '.hero')
  await page.locator('.topicArt').first().waitFor()
  await page.waitForLoadState('load')
  await shot('accesos', '.topics')
  await page.goto(new URL('/rios/loa', base).href)
  await page.locator('.heroNumber').waitFor()
  await page.locator('.picture img').evaluate((img) => img.decode())
  await shot('loa', 'header.siteHeader', '.hero')
  // Las capturas documentan ambos temas con la misma edición local.
  await page.getByRole('switch').click()
  await page.goto(new URL('/mediciones', base).href)
  await page.locator('.ex-reading').waitFor()
  await page.waitForFunction(() => {
    const svg = document.querySelector('.ex-plot svg')
    return (
      Math.abs(svg.getBoundingClientRect().width - svg.viewBox.baseVal.width) <
      1
    )
  })
  await shot('mediciones', '.ex-intro', '.ex-advanced')
  await page.goto(new URL('/rios/loa/mediciones', base).href)
  await page.locator('.ex-reading').waitFor()
  await page.waitForFunction(() => {
    const svg = document.querySelector('.ex-plot svg')
    return (
      Math.abs(svg.getBoundingClientRect().width - svg.viewBox.baseVal.width) <
      1
    )
  })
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
  await shot('cronologia', '.caseIntro', '.presidents')
} finally {
  await browser.close()
}
