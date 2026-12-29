import assert from 'node:assert/strict'
import AxeBuilder from '@axe-core/playwright'

async function checkSearchMotion(page, base, width) {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto(base)
  await page.locator('main[data-ready=true]').waitFor()
  const panel = page.locator('.siteSearch')
  const input = panel.getByRole('searchbox')
  const hit = panel.locator('.searchHit').first()
  const examples = panel.locator('.searchExamples')
  const settle = () =>
    panel.evaluate(async (el) => {
      await new Promise((resolve) =>
        globalThis.requestAnimationFrame(() =>
          globalThis.requestAnimationFrame(resolve),
        ),
      )
      await Promise.allSettled(
        el.getAnimations({ subtree: true }).map((a) => a.finished),
      )
    })
  // Registrar las transiciones reales, aun si terminan antes del próximo paso.
  await panel.evaluate((el) => {
    const events = (globalThis.searchMotion = [])
    el.ownerDocument.addEventListener('animationstart', (e) => {
      if (el.contains(e.target) || e.target.matches('main'))
        events.push(e.animationName)
    })
    el.addEventListener('transitionrun', (e) => {
      if (e.target !== el || e.propertyName !== 'opacity') return
      if (el.open) events.push('open')
      else if (el.querySelector('.searchHit'))
        events.push(e.pseudoElement === '::backdrop' ? 'backdrop' : 'close')
    })
  })
  await page.locator('.openSearch').click()
  await examples.waitFor()
  await settle()
  const compact = await panel.evaluate((el) => el.offsetHeight)
  await input.fill('Manganeso')
  await hit.waitFor()
  await settle()
  const expanded = await panel.evaluate((el) => el.offsetHeight)
  if (width > 680) assert(expanded > compact)
  else assert.equal(expanded, compact)
  await panel.getByRole('button', { name: 'Borrar' }).click()
  await examples.waitFor()
  await settle()
  assert.equal(await panel.evaluate((el) => el.offsetHeight), compact)
  assert(await input.evaluate((el) => el.ownerDocument.activeElement === el))
  await input.fill('DGA')
  await hit.waitFor()
  await input.press('ControlOrMeta+a')
  await input.press('Backspace')
  await input.fill('Arsénico Loa')
  await panel.locator('#group-mediciones').waitFor()
  await settle()
  assert.equal(await input.inputValue(), 'Arsénico Loa')
  await hit.click()
  await page.waitForURL(/\/rios\/loa\/mediciones\?dato=/)
  await panel.waitFor({ state: 'hidden' })
  // La llegada tiene un retardo. Atrás puede desmontar la ficha antes
  // del primer cuadro si solo esperamos a que se cierre el buscador.
  await page.waitForFunction(() =>
    globalThis.searchMotion.includes('searchArrival'),
  )
  await page.goBack()
  await panel.locator('.searchHit:focus').waitFor()
  await settle()
  if (width > 680) await page.mouse.click(10, 10)
  else await panel.getByRole('button', { name: 'Cerrar buscador' }).click()
  await panel.waitFor({ state: 'hidden' })
  const events = await page.evaluate(() => globalThis.searchMotion)
  for (const name of ['open', 'searchGroupIn', 'clearSearch', 'searchArrival'])
    assert(events.includes(name), name + ' · ' + width)
  for (const name of ['close', 'backdrop'])
    assert.equal(
      events.filter((e) => e === name).length,
      2,
      name + ' · ' + width,
    )
}

export async function checkSearch(base, browser) {
  const problems = []
  for (const width of [320, 390, 768, 1440]) {
    const context = await browser.newContext({
      viewport: { width, height: width === 320 ? 680 : 844 },
      locale: 'es-CL',
      timezoneId: 'America/Santiago',
      reducedMotion: 'reduce',
      permissions: ['clipboard-read', 'clipboard-write'],
    })
    const page = await context.newPage()
    page.setDefaultTimeout(10000)
    const requests = []
    page.on('pageerror', (e) => problems.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') problems.push(m.text())
    })
    page.on('request', (r) => {
      if (r.url().includes('/series/busqueda.json')) requests.push(r.url())
      if (/\/api\/preguntar|ChatDialog/.test(r.url())) problems.push(r.url())
    })
    const trigger = page.getByRole('button', {
      name: 'Buscar en todo el sitio',
    })
    const dialog = page.getByRole('dialog', { name: 'Buscar en todo el sitio' })
    const input = dialog.getByRole('searchbox')
    const focus = (locator) =>
      locator.evaluate((el) => el.ownerDocument.activeElement === el)
    async function audit() {
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
      assert.deepEqual(
        violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
        [],
      )
    }
    try {
      await page.goto(base)
      await page.locator('main[data-ready=true]').waitFor()
      assert.equal(requests.length, 0)
      if (width === 390 || width === 768) await page.getByRole('switch').click()
      await trigger.press('Enter')
      await input.waitFor()
      assert(await focus(input))
      await input.fill('Manganeso')
      await dialog.locator('#group-mediciones').waitFor()
      assert.equal(requests.length, 1)
      assert.equal(await input.count(), 1)
      await dialog.locator('#group-fuentes').waitFor()
      await dialog.locator('#group-cronologia').waitFor()
      assert.equal(
        await dialog.evaluate(
          (el) => el.getAnimations({ subtree: true }).length,
        ),
        0,
      )
      assert(
        await dialog
          .locator('.searchScroll')
          .evaluate((el) => el.scrollWidth === el.clientWidth),
      )
      await page.screenshot({ path: 'qa/pages/buscador' + width + '.png' })
      if (width === 390 || width === 1440) await audit()
      await input.press('ArrowDown')
      assert(await focus(dialog.locator('.searchHit').first()))
      await page.keyboard.press('ArrowUp')
      assert(await focus(input))
      await input.fill('xyznuncaexiste')
      await dialog.getByText('Sin resultados').waitFor()
      await dialog.getByRole('button', { name: 'Borrar' }).click()
      assert.equal(await input.inputValue(), '')
      await dialog.getByRole('button', { name: 'Los Almendros' }).click()
      await dialog
        .getByRole('button', { name: 'Ver más en Mediciones' })
        .click()
      const pager = dialog.getByRole('navigation')
      await pager.getByLabel('Página siguiente').click()
      assert.equal(await dialog.locator('.searchHit').count(), 15)
      const url = page.url()
      assert(url.endsWith('#buscar=Los+Almendros&grupo=mediciones&pagina=2'))
      const hit = dialog.locator('.searchHit').nth(6)
      const target = new URL(await hit.getAttribute('href'), base)
      await hit.click()
      await page.waitForURL(target.href)
      await page.locator('main .ex-reading').waitFor()
      await page.goBack()
      await dialog.locator('.searchHit:focus').waitFor()
      assert.equal(page.url(), url)
      assert(await focus(hit))
      assert(
        await dialog
          .locator('.searchScroll')
          .evaluate((el) => el.scrollTop > 0),
      )
      await page.keyboard.press('Escape')
      await dialog.waitFor({ state: 'hidden' })
      assert(await focus(trigger))
      if (width === 390) {
        await trigger.click()
        await input.fill('Arsénico Loa')
        await dialog.getByRole('button', { name: 'Copiar enlace' }).click()
        await dialog.getByText('Enlace copiado').waitFor()
        const copied = await page.evaluate(() =>
          globalThis.navigator.clipboard.readText(),
        )
        assert.equal(copied, page.url())
        await page.reload()
        await dialog.locator('#group-mediciones').waitFor()
        assert.equal(await input.inputValue(), 'Arsénico Loa')
        await input.press('Enter')
        await page.keyboard.press('Enter')
        await page.waitForURL(/\/rios\/loa\/mediciones\?dato=/)
        await page.locator('.caseMeasurements').waitFor()
        await trigger.click()
        await input.fill('Mediciones y certificados')
        await dialog
          .locator('a[href="/fuentes?seccion=mediciones-y-certificados"]')
          .click()
        await page
          .locator('#fuente-mediciones-y-certificados[data-state=open]')
          .waitFor()
        await trigger.click()
        await input.fill('querella por las descargas')
        const news = dialog.locator('a[href*="noticia="]').first()
        const headline = await news.locator('strong').innerText()
        await news.click()
        await page.locator('.feed [id^="noticia-"]:focus').waitFor()
        assert.equal(
          await page.locator('.feed [id^="noticia-"]:focus h3').textContent(),
          headline,
        )
        await trigger.click()
        await input.fill('Maipu')
        await dialog
          .getByRole('link', { name: /Maipú.*Mi comuna/ })
          .first()
          .click()
        await page.locator('#town').filter({ hasText: 'Maipú' }).waitFor()
        // La segunda selección apunta a la página que ya está bajo el diálogo.
        for (let i = 0; i < 2; i++) {
          await trigger.click()
          await input.fill('La disputa por la empresa')
          await dialog.locator('a[href$="#conflicto"]').click()
          await page.locator('#conflicto:focus').waitFor()
          assert(page.url().endsWith('/aportes-ciudadanos#conflicto'))
          await dialog.waitFor({ state: 'hidden' })
        }
      }
      await page.goto(
        new URL('/#buscar=Cuánto+cobre&pregunta=1&tema=cobre+total', base).href,
      )
      await dialog.locator('#group-mediciones').waitFor()
      assert.equal(await input.inputValue(), 'cobre total')
      assert.equal(new URL(page.url()).hash, '#buscar=cobre+total')
      await page.keyboard.press('Escape')
      await dialog.waitFor({ state: 'hidden' })
      if (width === 390 || width === 1440)
        await checkSearchMotion(page, base, width)
    } finally {
      await context.close()
    }
  }
  assert.deepEqual(problems, [])
  console.log(
    'Buscador global, transiciones, teclado, enlaces y vuelta a resultados OK',
  )
}
