import assert from 'node:assert/strict'
import { chromium } from 'playwright'

export async function quickCheck(base) {
  const browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || 'chrome',
  })
  try {
    for (const [width, colorScheme] of [
      [360, 'light'],
      [1280, 'dark'],
    ]) {
      const page = await browser.newPage({
        viewport: { width, height: 850 },
        colorScheme,
        locale: 'es-CL',
        timezoneId: 'America/Santiago',
        reducedMotion: 'reduce',
      })
      try {
        page.setDefaultTimeout(10000)
        const errors = []
        page.on('pageerror', (error) => errors.push(error.message))
        const visit = async (path, selector) => {
          const response = await page.goto(new URL(path, base).href, {
            waitUntil: 'domcontentloaded',
          })
          assert(response.ok(), path)
          await page
            .locator('main[data-ready=true] ' + selector)
            .first()
            .waitFor()
          await page.evaluate(() => globalThis.document.fonts.ready)
          assert(
            await page.evaluate(
              () =>
                globalThis.document.documentElement.scrollWidth <=
                globalThis.innerWidth + 1,
            ),
            path + ' · desborde a ' + width,
          )
        }
        await visit('/noticias', '.feed h3')
        const first = page.locator('.feed h3').first()
        const title = await first.innerText()
        assert(title.trim())
        await page
          .getByRole('navigation', { name: 'Páginas de noticias' })
          .getByRole('link', { name: 'Página siguiente' })
          .press('Enter')
        await page.waitForURL('**/noticias?pagina=2')
        await page.locator('.newsCount:focus').waitFor()
        assert.notEqual(await first.innerText(), title)
        await page.goBack()
        await page
          .locator('.feed h3')
          .filter({ hasText: title })
          .first()
          .waitFor()
        await visit('/mediciones', '.ex-reading')
        await page.locator('.ex-advanced > summary').press('Enter')
        await page.locator('.ex-advanced[open]').waitFor()
        await visit(
          '/fuentes?seccion=consulta-historica-del-minsal-y-la-dga',
          '#fuente-consulta-historica-del-minsal-y-la-dga button[aria-expanded=true]',
        )
        await page
          .getByRole('link', { name: /Abrir el tablero del Minsal/ })
          .waitFor()
        assert.deepEqual(errors, [])
        console.log('Noticias, Atrás, Mediciones y Fuentes OK', width)
      } finally {
        await page.close()
      }
    }
  } finally {
    await browser.close()
  }
}
