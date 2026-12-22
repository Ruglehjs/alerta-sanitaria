import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'
import { strict as assert } from 'node:assert'
import { mkdir, writeFile } from 'node:fs/promises'

const base = process.env.PREVIEW_URL || 'http://localhost:4298/'
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || 'chrome',
  headless: true,
})
const issues = [],
  audits = []
await mkdir('qa', { recursive: true })
try {
  for (const [width, height] of [
    [390, 844],
    [1440, 900],
    [375, 812],
    [768, 1024],
    [320, 680],
  ]) {
    const ctx = await browser.newContext({
      viewport: { width, height },
      locale: 'es-CL',
      timezoneId: 'America/Santiago',
      colorScheme: 'light',
      reducedMotion: 'reduce',
    })
    const p = await ctx.newPage()
    p.setDefaultTimeout(9000)
    p.on('pageerror', (e) => {
      console.log(e.message.slice(0, 130))
      issues.push(e.message)
    })
    p.on('response', (r) => {
      if (r.status() >= 400) issues.push([r.status(), r.url()])
    })
    const btn = (name) => p.getByRole('button', { name })
    const nav = async (name) =>
      p.getByRole('navigation').getByRole('link', { name, exact: true }).click()
    const overflow = async (step) => {
      const extra = await p.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      )
      assert(extra < 2, step + ' overflow ' + extra + ' at ' + width)
    }
    async function shot(step) {
      await p.evaluate(() => document.fonts.ready)
      await overflow(step)
      await p.screenshot({ path: 'qa/' + step + width + '.png' })
    }
    async function audit(title) {
      const { violations } = await new AxeBuilder({ page: p })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
      if (violations.length)
        audits.push([
          title,
          violations.map((v) => [
            v.id,
            v.nodes.map((n) => [n.target, n.failureSummary]).slice(0, 3),
          ]),
        ])
    }
    await p.goto(base)
    await p.evaluate(() => {
      window.navigationProbe = 'same-document'
    })
    await p.locator('.reading strong').waitFor()
    assert(
      await p.locator('.picture img').evaluate((img) => img.naturalWidth > 0),
    )
    assert.equal(
      await p.locator('footer a[href*=instagram]').getAttribute('href'),
      'https://www.instagram.com/elrulodev/',
    )
    await p.locator('.recharts-area-curve').waitFor()
    await shot('rio')
    if (width === 390 || width === 1440) {
      await p.keyboard.press('Tab')
      assert(
        await p.locator('.skip').evaluate((e) => document.activeElement === e),
      )
      await p.getByRole('switch').click()
      await p.reload()
      await p.evaluate(() => {
        window.navigationProbe = 'same-document'
      })
      await p.locator('.reading').waitFor()
      assert(await p.getByRole('switch').isChecked())
      await p.locator('.recharts-area-curve').waitFor()
      await shot('noche')
      if (width === 390) await audit('dark')
      await p.getByRole('switch').click()
      if (width === 390) await audit('river')
      await btn(/Fuente de la fotografía/).click()
      await p.getByRole('link', { name: /Deensel/ }).waitFor()
      await p.keyboard.press('Escape')
      await btn(/^20 dic 2026/).click()
      await p
        .getByRole('dialog')
        .getByText('72604-1/2026.0', { exact: true })
        .waitFor()
      if (width === 390) await audit('detail')
      await p.keyboard.press('Escape')
      await btn(/^Tabla$/).click()
      assert.equal(await p.locator('tbody tr').count(), 7)
      await p
        .getByRole('row')
        .filter({ hasText: '17 dic' })
        .getByText('Ficha')
        .click()
      await p.getByText(/La planilla indica/).waitFor()
      await p.keyboard.press('Escape')
      await btn('Gráfico').click()
      await p.getByRole('radio', { name: '1 mes', exact: true }).click()
      await p.locator('.archiveRows button').first().waitFor()
      await btn('Tabla').click()
      await p
        .getByRole('navigation', { name: 'Muestras certificadas' })
        .getByLabel('Página siguiente')
        .click()
      assert.equal(await p.locator('tbody tr').count(), 5)
      await btn('Gráfico').click()
      await p.getByRole('radio', { name: '1 año', exact: true }).click()
      await p.getByRole('combobox', { name: 'Laboratorio histórico' }).click()
      await p.getByRole('option', { name: /023-01/ }).click()
      await p.locator('.archiveRows button').first().click()
      await p.getByText(/DatosMonitoreo · fila/).waitFor()
      await p.keyboard.press('Escape')
      await p.locator('.archive').scrollIntoViewIfNeeded()
      await shot('archivo')
      if (width === 390) await audit('archivo')
      await btn(/Molibdeno total/).click()
      assert((await p.locator('.reading strong').innerText()).includes('<'))
      await p.getByRole('combobox', { name: 'Estación de monitoreo' }).click()
      await p.getByRole('option', { name: /SF-PMS/ }).click()
      await p.locator('img[src*="san-francisco"]').waitFor()
      await p.getByRole('combobox', { name: 'Estación de monitoreo' }).click()
      await p.getByRole('option', { name: /YL-ASF/ }).click()
      await p.locator('img[src*="yerba-loca"]').waitFor()
      const dl = p.waitForEvent('download')
      await p.getByRole('link', { name: 'Descargar mediciones CSV' }).click()
      assert.equal((await dl).suggestedFilename(), 'mediciones.csv')
    }
    await nav('Mi zona')
    await p.locator('#address').waitFor()
    await shot('zona-final')
    if (width === 390 || width === 1440) {
      await p.locator('#address').fill('Moneda 1137')
      await btn('Buscar dirección').click()
      await p.getByText('Sanitaria según la SISS').waitFor()
      assert.match(await p.locator('.answer').innerText(), /Aguas Andinas/)
      await shot('address')
      if (width === 390) await audit('zone')
      await btn('Acercar').click()
      await btn('Alejar').click()
      await p.getByRole('combobox', { name: 'Comuna' }).click()
      await p.getByRole('option', { name: 'Maipú', exact: true }).click()
      await p.locator('.answer').getByText(/SMAPA/).waitFor()
      await p.locator('#address').fill('Sin calle 99999')
      await btn('Buscar dirección').click()
      await p.getByText(/No hay una coincidencia/).waitFor()
      await ctx.grantPermissions([])
      await btn('Usar mi ubicación').click()
      await p.getByText(/No se obtuvo tu ubicación/).waitFor()
      await ctx.grantPermissions(['geolocation'])
      await ctx.setGeolocation({
        latitude: -33.44186,
        longitude: -70.65257,
        accuracy: 25,
      })
      await btn('Usar mi ubicación').click()
      await p.getByText(/Ubicación aproximada/).waitFor()
      assert.match(await p.locator('.answer').innerText(), /Aguas Andinas/)
      await p.getByRole('switch').click()
      await shot('zone-dark')
      if (width === 390) await audit('zone-dark')
      await p.getByRole('switch').click()
    }
    for (const name of ['Agua potable', 'Alimentos', 'Noticias', 'Fuentes']) {
      await nav(name)
      await p.getByRole('heading', { name, level: 2 }).waitFor()
      await p
        .locator('[data-slot=skeleton]')
        .first()
        .waitFor({ state: 'hidden' })
      await shot(name.split(' ')[0])
      if (width === 390) await audit(name)
      if (name === 'Agua potable' && [390, 1440].includes(width)) {
        await p.getByRole('combobox', { name: 'Comuna de la red' }).click()
        await p.getByRole('option', { name: 'Vitacura' }).click()
        await btn(/Cobre total/).click()
        await p.getByRole('link', { name: 'Página siguiente' }).click()
        assert(
          (await p.locator('.tapTable tbody tr').allTextContents()).every((t) =>
            t.includes('Vitacura'),
          ),
        )
      }
      if (name === 'Noticias') {
        await p.getByRole('link', { name: 'Página siguiente' }).click()
        await p.getByText(/Página 2 de/).waitFor()
        await p.getByRole('tab', { name: 'Empresa' }).click()
        await p.getByText('Anglo American vía Reuters').waitFor()
        assert.equal(await p.locator('.articles [data-slot=card]').count(), 1)
      }
    }
    await nav('Cronología')
    await p.getByText('Hito 1 de 11').waitFor()
    await shot('historia')
    await btn(/José Antonio Kast/).click()
    await p.getByText('Hito 6 de 11').waitFor()
    await btn('Siguiente').click()
    await p.getByText('Hito 7 de 11').waitFor()
    await btn('Ir al hito de Los Almendros').click()
    await p.getByText('Hito 10 de 11').waitFor()
    await btn('Siguiente').click()
    await p.getByText('Hito 11 de 11').waitFor()
    await p.locator('.storyControls').evaluate((e) => e.scrollIntoView())
    await shot('kst')
    if (width === 390) await audit('cronologia')
    await nav('Contacto')
    await p.locator('#email').waitFor()
    assert.equal(
      await p.evaluate(() => window.navigationProbe),
      'same-document',
    )
    await p
      .locator('main a[href="https://github.com/Ruglehjs/alerta-sanitaria"]')
      .waitFor()
    assert.equal(
      await p.locator('footer a[href*=github]').getAttribute('target'),
      '_blank',
    )
    await shot('contacto')
    if (width === 390) {
      await p.goBack()
      await p.getByText('Hito 1 de 11').waitFor()
      await p.goForward()
      await p.locator('#email').waitFor()
      assert.equal(
        await p.evaluate(() => window.navigationProbe),
        'same-document',
      )
    }
    if (width === 390) await audit('contacto')
    await p.route('**/aportes.html', async (r) => {
      const body = new URLSearchParams(r.request().postData())
      assert.equal(body.get('form-name'), 'aportes')
      assert.equal(body.get('email'), 'prueba@example.org')
      assert(body.get('mensaje').includes('simulado'))
      await r.fulfill({ status: 200, body: 'Gracias' })
    })
    await p.locator('#email').fill('prueba@example.org')
    await p.locator('#mensaje').fill('Prueba local con envío simulado')
    await btn('Enviar aporte').click()
    await p.getByText('Recibimos tu aporte').waitFor()
    await nav('Río y afluentes')
    await p.locator('.reading').waitFor()
    console.log('OK', width)
    await ctx.close()
  }
  const p = await browser.newPage()
  const url = '**/data/snapshot.json'
  let state = 'slow'
  await p.route(url, async (r) => {
    if (state === 'fail') return r.abort()
    if (state === 'empty')
      return r.fulfill({ json: { version: 1, batches: [] } })
    await new Promise((resolve) => setTimeout(resolve, 800))
    return r.continue()
  })
  // Exercise the static fallback without the embedded SSR bootstrap.
  await p.route('**/prueba-carga', async (r) =>
    r.fulfill({ path: 'dist/index.html', contentType: 'text/html' }),
  )
  await p.goto(new URL('prueba-carga', base).href, {
    waitUntil: 'domcontentloaded',
  })
  await p.locator('[data-slot=skeleton]').first().waitFor()
  await p.locator('.reading').waitFor()
  state = 'empty'
  await p.reload()
  await p.getByText(/Sin mediciones/).waitFor()
  state = 'fail'
  await p.reload()
  await p.getByText(/No pudimos cargar/).waitFor()
  state = 'ok'
  await p.getByText('Reintentar').click()
  await p.locator('.reading').waitFor()
  console.log('Estados OK')
} finally {
  await browser.close()
  await writeFile(
    'qa/validation.json',
    JSON.stringify({ issues, audits }, null, 2),
  )
  console.log(
    'Incidentes',
    issues.length,
    'auditorías con hallazgos',
    audits.map((a) => a[0]),
  )
}
assert.equal(issues.length, 0)
assert.equal(audits.length, 0)
