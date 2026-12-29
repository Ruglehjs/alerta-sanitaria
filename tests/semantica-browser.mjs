import assert from 'node:assert/strict'

// El estado se comprueba también en los píxeles de Compartir. El logotipo,
// las acciones y la línea de referencia quedan fuera del área de la cifra.
async function pixels(page, red, y, height) {
  await page.getByRole('button', { name: 'Compartir', exact: true }).click()
  const dialog = page.getByRole('dialog')
  const picture = dialog.locator('img.sharePreview')
  const count = await picture.evaluate(
    async (image, { red, y, height }) => {
      await image.decode()
      const ctx = new globalThis.OffscreenCanvas(1080, 1350).getContext('2d')
      ctx.drawImage(image, 0, 0)
      const rgba = ctx.getImageData(58, y, 964, height).data
      let n = 0
      for (let i = 0; i < rgba.length; i += 4)
        if (
          rgba[i] === red[0] &&
          rgba[i + 1] === red[1] &&
          rgba[i + 2] === red[2]
        )
          n++
      return n
    },
    { red, y, height },
  )
  assert.equal(
    await dialog.locator('a[download]').getAttribute('href'),
    await picture.getAttribute('src'),
  )
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  return count
}

export async function checkAdverse(base, browser) {
  for (const [theme, red] of [
    ['dark', [255, 114, 122]],
    ['light', [189, 36, 53]],
  ]) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      locale: 'es-CL',
      timezoneId: 'America/Santiago',
      reducedMotion: 'reduce',
    })
    page.setDefaultTimeout(10000)
    await page.addInitScript(
      (value) => globalThis.localStorage.setItem('tema', value),
      theme,
    )
    const open = async (path, selector) => {
      await page.goto(new URL(path, base).href)
      await page.locator('main[data-ready=true]').waitFor()
      await page.locator(selector).first().waitFor()
    }
    const color = async (selector, property = 'color', expected = true) => {
      const items = page.locator(selector)
      await items.first().waitFor()
      const values = await items.evaluateAll(
        (elements, property) =>
          elements.map((el) => globalThis.getComputedStyle(el)[property]),
        property,
      )
      assert(
        values.length > 0 &&
          values.every(
            (value) => (value === 'rgb(' + red.join(', ') + ')') === expected,
          ),
        [theme, selector, values].join(' · '),
      )
    }
    try {
      await open(
        '/mediciones?estudio=peak&fecha=2026-12-11',
        '.ex-reading[data-tone=above]',
      )
      assert.match(
        await page.locator('.ex-verdict').innerText(),
        /Sobre el límite de captación/,
      )
      await color('.ex-number, .ex-verdict strong')
      await color('.ex-point[data-tone=high][data-shape=diamond]', 'fill')
      await color('.explorerShare', 'backgroundColor', false)
      assert((await pixels(page, red, 460, 174)) > 1500)

      await open(
        '/mediciones?estudio=sma&fecha=2026-12-20',
        '.ex-reading[data-tone=above]',
      )
      await page.locator('.ex-advanced > summary').click()
      await page.locator('details.measureData > summary').click()
      const rows = page.locator('details.measureData tbody tr')
      for (const [metal, tone] of [
        ['Manganeso total', 'above'],
        ['Manganeso disuelto', 'neutral'],
        ['Arsénico total', 'within'],
      ]) {
        const cell = rows.filter({ hasText: metal }).locator('td:last-child')
        assert.equal(await cell.getAttribute('data-tone'), tone)
      }
      await color('details.measureData td[data-tone=above]')
      await color('details.measureData td[data-tone=neutral]', 'color', false)

      await open(
        '/mediciones?estudio=anam&punto=Las+Mercedes&parametro=cud&fecha=2026-12-23',
        '.ex-reading[data-tone=neutral]',
      )
      assert.match(
        await page.locator('.ex-verdict').innerText(),
        /Sin referencia/,
      )
      await color('.ex-number, .ex-verdict strong', 'color', false)
      assert.equal(await page.locator('.ex-point[data-tone=high]').count(), 0)
      assert.equal(await pixels(page, red, 460, 174), 0)

      await open('/mediciones?estudio=red', '.ex-reading[data-tone=within]')
      await color('.ex-number', 'color', false)

      await open('/mediciones?estudio=alimentos', '.foodMarks')
      await color('.foodMarks span:first-child', 'backgroundColor')
      await color('.foodMarks span:not(:first-child)', 'backgroundColor', false)
      await color('.foodBalance li:first-child')

      await open('/rios/estrecho/mediciones', '.ex-reading[data-tone=above]')
      assert.match(
        await page.locator('.ex-verdict').innerText(),
        /Bajo el rango de riego/,
      )
      await color('.ex-number, .ex-verdict strong')
      assert((await pixels(page, red, 490, 150)) > 1500)

      await open('/datos-importantes?hallazgo=cobre-maipo', '.insightBars')
      const water = await page.evaluate(() => {
        const theme = globalThis.getComputedStyle(
          globalThis.document.documentElement,
        )
        return theme.getPropertyValue('--atlas-water').trim()
      })
      assert.equal(water, theme === 'dark' ? '#92dded' : '#276e86')
      await color(
        '.insightBars [data-tone=high] .insightTrack span',
        'backgroundColor',
      )
      await color(
        '.insightBars [data-tone=ok] .insightTrack span',
        'backgroundColor',
        false,
      )
      await color('.insightStory figcaption strong', 'color', false)

      await open('/datos-importantes?hallazgo=arsenico-loa', '.insightMarks')
      await color('.insightStory figcaption strong')
      await color('.insightMarks span[data-marked=true]', 'backgroundColor')
      assert((await pixels(page, red, 710, 185)) > 8000)
    } finally {
      await page.close()
    }
  }
}
