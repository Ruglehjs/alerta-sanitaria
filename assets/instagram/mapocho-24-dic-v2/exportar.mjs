// Ejecutar con node assets/instagram/mapocho-24-dic-v2/exportar.mjs desde el proyecto.
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || 'chrome',
})
try {
  const page = await browser.newPage({
    viewport: { width: 1080, height: 1350 },
    deviceScaleFactor: 1,
    offline: true,
  })
  const failures = []
  page.on('requestfailed', (request) => failures.push(request.url()))
  await page.goto(new URL('carrusel.html', import.meta.url).href)
  await page.evaluate(() => globalThis.document.fonts.ready)
  if (failures.length) throw new Error(failures.join('\n'))

  for (const slide of await page.locator('article').all()) {
    const id = await slide.getAttribute('id')
    const file = new URL(id + '.png', import.meta.url)
    await slide.screenshot({ path: fileURLToPath(file) })
    console.log(fileURLToPath(file))
  }
} finally {
  await browser.close()
}
