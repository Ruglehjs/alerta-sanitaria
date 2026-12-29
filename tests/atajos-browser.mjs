import assert from 'node:assert/strict'

const categories = ['Ríos', 'Captación', 'Riego', 'Agua potable', 'Alimentos']

// En horizontal el menú puede estar arriba. WebKit incluye su botón en
// la caja de .siteTools incluso cuando el contenedor usa display: contents.
function contentBottom(page) {
  return page
    .locator('.siteTools')
    .evaluate((bar) =>
      globalThis.getComputedStyle(bar).position === 'fixed'
        ? bar.getBoundingClientRect().top
        : globalThis.innerHeight,
    )
}

async function checkTopics(page, iconsOnly) {
  const nav = page.getByRole('navigation', { name: 'Tipo de medición' })
  await nav.waitFor()
  const links = nav.getByRole('link')
  assert.deepEqual(await links.allTextContents(), categories)
  const images = await links
    .locator('svg.basinArt')
    .evaluateAll((icons) =>
      icons.map(
        (icon) =>
          icon.getAttribute('aria-hidden') === 'true' &&
          icon.getBoundingClientRect().width >= 22 &&
          !!icon.querySelector('path'),
      ),
    )
  assert.deepEqual(
    images,
    categories.map(() => true),
  )
  const boxes = await links.evaluateAll((nodes) =>
    nodes.map((a) => a.getBoundingClientRect().toJSON()),
  )
  const { width } = page.viewportSize()
  assert.equal(await nav.locator('a > span:visible').count(), iconsOnly ? 0 : 5)
  assert.equal(await page.locator('.ex-activeTopic').isVisible(), iconsOnly)
  for (const category of categories)
    assert.equal(
      await nav.getByRole('link', { name: category, exact: true }).count(),
      1,
    )
  for (const [i, box] of boxes.entries()) {
    assert(box.width >= 44 && box.height >= 44, categories[i])
    assert(
      Math.abs(box.width - boxes[0].width) < 1,
      'Los cinco controles deben medir lo mismo',
    )
    assert(box.left >= 0 && box.right <= width)
    if (i > 0) assert(box.left >= boxes[i - 1].right)
  }
  const title = await page.locator('.ex-study select').getAttribute('title')
  const current = page.locator('.ex-study > span')
  assert(await current.isVisible())
  assert.equal(await current.innerText(), title)
  const controls = page.locator(
    '.ex-head select, .ex-step button, .ex-study select',
  )
  assert(
    await controls.evaluateAll((els) =>
      els.every((el) => el.offsetHeight >= 44),
    ),
  )
  const reading = await page.locator('.ex-reading').boundingBox()
  assert(reading.y + reading.height <= (await contentBottom(page)))
}

async function checkRotation(page) {
  const nav = page.locator('.ex-nav')
  for (const [width, height] of [
    [844, 390],
    [568, 320],
  ]) {
    await page.setViewportSize({ width, height })
    await checkTopics(page, true)
    const positions = () =>
      nav
        .locator('a')
        .evaluateAll((links) =>
          links.map((a) => Math.round(a.getBoundingClientRect().left)),
        )
    const start = await positions()
    for (const name of [...categories.slice(1), 'Ríos']) {
      const link = nav.getByRole('link', { name, exact: true })
      await link.tap()
      await link.and(page.locator('[aria-current=page]')).waitFor()
      assert.deepEqual(
        await positions(),
        start,
        'Al tocar un ícono no se deben desplazar los otros',
      )
      assert.equal(
        (await page.locator('.ex-activeTopic').innerText()).trim(),
        name,
      )
      if (name === 'Alimentos') continue
      const value = await page.locator('.ex-reading').first().boundingBox()
      assert(
        value.y + value.height <= (await contentBottom(page)),
        name + ' en horizontal',
      )
    }
  }
}

export async function checkShortcuts(base, browser) {
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [768, 1024],
    [1440, 900],
  ]) {
    const touch = width <= 768
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: touch,
      isMobile: touch,
      locale: 'es-CL',
      timezoneId: 'America/Santiago',
      reducedMotion: 'reduce',
    })
    page.setDefaultTimeout(9000)
    const open = async (path) => {
      await page.goto(new URL(path, base).href)
      await page.locator('main[data-ready=true]').waitFor()
      await page.evaluate(() => globalThis.document.fonts.ready)
    }
    const activate = (el) => (touch ? el.tap() : el.press('Enter'))
    const jump = async (label, id) => {
      await activate(page.getByRole('link', { name: label }))
      const target = page.locator('#' + id + ':focus')
      await target.waitFor()
      const header = await page.locator('header.siteHeader').boundingBox()
      const bottom = await contentBottom(page)
      const box = await target.boundingBox()
      assert(box.y >= header.y + header.height - 1 && box.y < bottom)
    }
    try {
      await open('/mediciones')
      if (width === 320) {
        await checkRotation(page)
        await page.setViewportSize({ width, height })
      }
      await checkTopics(page, width <= 760)
      const nav = page.locator('.ex-nav')
      if (width === 320 || width === 1440) {
        const initialRow = await nav.boundingBox()
        const images = [
          'mapocho.jpg',
          'captacion.webp',
          'canal-riego.webp',
          'red-potable.webp',
          'lechugas.webp',
        ]
        for (const [i, name] of categories.entries()) {
          const link = nav.getByRole('link', { name, exact: true })
          if (i) await activate(link)
          await link.and(page.locator('[aria-current=page]')).waitFor()
          assert.deepEqual(await nav.boundingBox(), initialRow, name)
          if (width === 320)
            assert.equal(
              (await page.locator('.ex-activeTopic').innerText()).trim(),
              name,
            )
          assert.equal(
            await page.locator('.sectionPhoto img').getAttribute('src'),
            '/photos/' + images[i],
          )
          assert.equal(
            await page.locator('.journeyStage,.landscape').count(),
            0,
          )
          if (width === 320 && name === 'Riego') {
            const value = await page.locator('.ex-number').first().boundingBox()
            const bar = await page.locator('.siteTools').boundingBox()
            assert(
              value.y + value.height <= bar.y,
              'La barra tapa el valor de riego',
            )
          }
        }
        await activate(nav.getByRole('link', { name: 'Ríos', exact: true }))
        await nav.locator('a[aria-current=page][aria-label="Ríos"]').waitFor()
      }
      await activate(nav.getByRole('link', { name: 'Captación' }))
      await nav
        .locator('[aria-current=page]')
        .filter({ hasText: 'Captación' })
        .waitFor()
      assert.equal(new URL(page.url()).searchParams.get('estudio'), 'siss')
      assert.match(
        await page.locator('.ex-study > span').innerText(),
        /Lecturas puntuales/,
      )
      await page.goBack()
      await nav
        .locator('[aria-current=page]')
        .filter({ hasText: 'Ríos' })
        .waitFor()
      if (width <= 760)
        assert.equal(
          (await page.locator('.ex-activeTopic').innerText()).trim(),
          'Ríos',
        )
      await activate(page.locator('.ex-advanced > summary'))
      const tools = page.locator('.ex-tools')
      await tools.waitFor()
      // La barra fija del teléfono no debe cubrir los filtros al abrirlos.
      await page.waitForFunction(() => {
        const bottom =
          globalThis.document
            .querySelector('.siteTools')
            .getBoundingClientRect().top || globalThis.innerHeight
        return (
          globalThis.document.querySelector('.ex-tools').getBoundingClientRect()
            .bottom <= bottom
        )
      })
      if (width === 320) {
        const mode = tools.getByRole('button', { name: 'Tabla', exact: true })
        await mode.evaluate((el) => el.scrollIntoView({ block: 'center' }))
        const before = await page.evaluate(() => globalThis.scrollY)
        await activate(mode)
        const shortcut = page.getByRole('button', {
          name: 'Ver tabla',
          exact: true,
        })
        await shortcut.waitFor()
        await mode.and(page.locator(':focus')).waitFor()
        assert.equal(await page.evaluate(() => globalThis.scrollY), before)
        const title = page.locator('.ex-table > .ex-split')
        const header = await page.locator('header.siteHeader').boundingBox()
        const box = await title.boundingBox()
        assert(box.y + box.height <= header.y + header.height)
        await activate(shortcut)
        await page
          .getByRole('region', { name: 'Tabla de resultados' })
          .and(page.locator(':focus'))
          .waitFor()
        await shortcut.waitFor({ state: 'hidden' })
        const top = (await title.boundingBox()).y
        assert(top >= header.y + header.height && top < height)
      }
      await open('/rios')
      await jump('Ver lista', 'lista-rios')
      await activate(page.locator('a[data-entry=loa]'))
      await page.waitForURL('**/rios/loa')
      await page.goBack()
      await page.locator('a[data-entry=loa]:focus').waitFor()
      for (const path of ['/cronologia', '/rios/loa/cronologia']) {
        await open(path)
        const intro = page.locator('.timeline .sectionIntro')
        const calendar = await intro.locator('.sectionArt').boundingBox()
        assert(calendar?.width > 0)
        for (const item of await intro.locator('h1, h2, img').all()) {
          const box = await item.boundingBox()
          assert(
            box.x + box.width <= calendar.x ||
              box.y + box.height <= calendar.y ||
              box.x >= calendar.x + calendar.width ||
              box.y >= calendar.y + calendar.height,
            'El calendario no debe tapar el título ni la foto de la mina',
          )
        }
        await jump(/Ver índice/, 'indice-hitos')
        await jump(/Volver al hito/, 'lector-hitos')
        await page.goBack()
        await page.locator('#indice-hitos:focus').waitFor()
        await page.goBack()
        await page.locator('.storyProgress:focus').waitFor()
      }
    } finally {
      await page.close()
    }
  }
}
