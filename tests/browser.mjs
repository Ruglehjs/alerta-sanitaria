import { chooseOnMap } from './river-navigation.mjs'
import { checkSearch } from './search-browser.mjs'
import { checkBibliography } from './bibliografia-browser.mjs'
import { checkRivers } from './rivers-browser.mjs'
import { checkAtlas } from './atlas-browser.mjs'
import { checkShortcuts } from './atajos-browser.mjs'
import { checkAdverse } from './semantica-browser.mjs'
import { checkBasin } from './cuenca-browser.mjs'
import { checkSeries } from './series-browser.mjs'
import { checkInsights } from './datos-importantes-browser.mjs'
import { checkBronces } from './los-bronces-browser.mjs'
import { checkLawGuide } from './ley-19300-browser.mjs'
import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'
import { strict as assert } from 'node:assert'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { crc32 } from 'node:zlib'
import photos from '../src/riverPhotos.json' with { type: 'json' }

const base = process.env.PREVIEW_URL || 'http://localhost:4298/'
const options = {
  channel: process.env.CHROME_CHANNEL || 'chrome',
  headless: true,
}
const browser = await chromium.launch(options)
const issues = [],
  audits = []
const qa = process.env.PAGES_TEST ? 'qa/pages' : 'qa'
await mkdir(qa, { recursive: true })

// Axe omite algunos textos sobre la foto. Estos controles tienen fondo opaco
// y podemos medir el contraste del valor que ve el lector en cada estado.
async function checkContrast(control) {
  const [text, background] = await control.evaluate((el) => {
    // El navegador puede devolver rgb(), color(srgb ...) u otro espacio de color.
    const ctx = new OffscreenCanvas(1, 1).getContext('2d')
    return [
      getComputedStyle(el.querySelector('[data-slot="select-value"]') ?? el)
        .color,
      getComputedStyle(el).backgroundColor,
    ].map((color) => {
      ctx.clearRect(0, 0, 1, 1)
      ctx.fillStyle = color
      ctx.fillRect(0, 0, 1, 1)
      return Array.from(ctx.getImageData(0, 0, 1, 1).data)
    })
  })
  assertContrast(text, background, control)
}

// La etiqueta del extremo derecho cae sobre la foto, donde axe no puede
// medir el fondo. Leer el área sin las letras para incluir el degradado real.
async function checkTopicLabel(page) {
  const selector = '.ex-nav a[aria-label="Alimentos"] > span'
  const label = page.locator(selector)
  await page.locator('.sectionPhoto img').evaluate((photo) => photo.decode())
  const shot = await page.screenshot({
    clip: await label.boundingBox(),
    scale: 'css',
    style: selector + ' { visibility: hidden !important }',
  })
  const [ink, pixels] = await label.evaluate(async (el, src) => {
    const image = new Image()
    image.src = src
    await image.decode()
    const { width, height } = image
    const ctx = new OffscreenCanvas(width, height).getContext('2d')
    ctx.fillStyle = getComputedStyle(el).color
    ctx.fillRect(0, 0, 1, 1)
    const ink = Array.from(ctx.getImageData(0, 0, 1, 1).data)
    ctx.drawImage(image, 0, 0)
    return [ink, Array.from(ctx.getImageData(0, 0, width, height).data)]
  }, 'data:image/png;base64,' + shot.toString('base64'))
  for (let i = 0; i < pixels.length; i += 4)
    assertContrast(ink, pixels.slice(i, i + 4), 'Alimentos sobre la foto')
}

function assertContrast(text, background, control) {
  function luminance(color) {
    assert.equal(color[3], 255, `${control} · color sin fondo opaco`)
    const [r, g, b] = color.map((v) => {
      const c = v / 255
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const a = luminance(text)
  const b = luminance(background)
  const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
  assert(
    ratio >= 4.5,
    `${control} · ${text} / ${background} · ${ratio.toFixed(2)}`,
  )
}

async function checkInterface() {
  for (const [width, height] of [
    [390, 844],
    [1440, 900],
    [440, 956],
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
    const sections = p.getByRole('navigation', { name: 'Secciones' })
    const nav = async (name) => {
      const menu = sections.locator('.menuButton')
      const quick =
        width <= 680 &&
        ['Inicio', 'Mediciones', 'Cronología', 'Noticias'].includes(name)
      if (!quick && (await menu.isVisible())) await menu.click()
      if (
        width > 680 &&
        [
          'Mi comuna',
          'Datos importantes',
          'Fuentes',
          'Aportes ciudadanos',
          'Contacto',
        ].includes(name)
      )
        await sections.getByRole('button', { name: 'Más' }).click()
      const links = quick ? p.locator('.mobileTabs') : sections
      await links.getByRole('link', { name, exact: true }).click()
      await sections.locator('details[open]').waitFor({ state: 'hidden' })
    }
    const overflow = async (step) => {
      const extra = await p.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      )
      assert(extra < 2, step + ' overflow ' + extra + ' at ' + width)
    }
    async function shot(step) {
      await p.evaluate(() => document.fonts.ready)
      await overflow(step)
      await p.screenshot({ path: qa + '/' + step + width + '.png' })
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
    await p.locator('.heroNumber').waitFor()
    if (width === 390 && process.env.PAGES_TEST) {
      // La miniatura del enlace es un JPEG estático, independiente del
      // SVG que se colorea en el navegador. Comprobar la marca en ambos.
      const difference = await p.evaluate(async () => {
        const card = new Image()
        card.src = new URL(
          document.querySelector('meta[property="og:image"]').content,
        ).pathname
        const mark = document.querySelector('.brand img')
        await Promise.all([card.decode(), mark.decode()])
        const ctx = new OffscreenCanvas(1200, 630).getContext('2d')
        ctx.drawImage(card, 0, 0)
        const jpeg = ctx.getImageData(343, 74, 1, 1).data
        ctx.drawImage(mark, 0, 0, 96, 96)
        const svg = ctx.getImageData(30, 62, 1, 1).data
        return Math.max(
          ...Array.from(svg, (value, i) => Math.abs(value - jpeg[i])),
        )
      })
      assert(
        difference < 24,
        'El logo de la portada y su miniatura deben coincidir',
      )
    }
    await p.locator('.journeyStage .landscape').waitFor()
    await shot('recorrido')
    await p.locator('#resultado-rio').evaluate(el=>el.scrollIntoView({behavior:'instant'}))
    assert(
      await p.locator('.heroBackdrop').evaluate(async (img) => {
        await img.decode()
        return img.naturalWidth > 0 && img.currentSrc.endsWith(globalThis.innerWidth <= 680 ? '/photos/mapocho-680.webp' : '/photos/mapocho.webp')
      }),
    )
    assert.equal(
      await p.locator('footer a[href*=instagram]').getAttribute('href'),
      'https://www.instagram.com/elrulodev/',
    )
    await shot('rio')
    const sampleDay = await p
      .locator('.samplePlace time')
      .getAttribute('datetime')
    assert.deepEqual(await p.locator('.shortcuts h3').allTextContents(), [
      'Mediciones',
      'Cronología',
      'Aportes ciudadanos',
    ])
    assert.deepEqual(
      await sections.locator('li > a, summary').allTextContents(),
      ['Inicio', 'Mediciones', 'Cronología', 'Noticias', 'Más'],
    )
    assert.deepEqual(
      await sections.locator('.sectionMenu a').allTextContents(),
      [
        'Mi comuna',
        'Datos importantes',
        'Fuentes',
        'Aportes ciudadanos',
        'Contacto',
      ],
    )
    assert(
      await p
        .locator('.shortcuts a')
        .evaluateAll((cards) =>
          cards.every(
            (card) => getComputedStyle(card).borderTopWidth === '0px',
          ),
        ),
    )
    assert.equal(await p.locator('.measureData').count(), 0)
    assert.equal(
      await p.locator('.shortcuts .topicArt[aria-hidden="true"]').count(),
      3,
    )
    assert.equal(
      await p.locator('.artPresidents svg:visible').count(),
      width <= 700 ? 3 : 5,
    )
    assert.equal(
      await p.locator('.shortcuts a').last().getAttribute('href'),
      '/aportes-ciudadanos',
    )
    assert.equal(
      await p.locator('#askWater, #chatTrigger, [data-chat]').count(),
      0,
    )
    assert(await p.locator('header .openSearch').isVisible())
    assert.deepEqual(
      await p
        .locator('.heroSample, .riverWeek figcaption')
        .evaluateAll((els) =>
          els.map((el) => getComputedStyle(el).borderTopWidth),
        ),
      ['0px', '1px'],
    )
    assert.equal(await p.locator('.riverScene :is(button,a),.photoSheet').count(), 0)
    assert.equal(await p.locator('.heroBackdrop').getAttribute('alt'), '')
    assert.deepEqual(await p.locator('.riverUpdate h2').allTextContents(), [
      'Lo último del caso',
      'Última medición',
    ])
    assert(await p.locator('.riverUpdates').evaluate((e) =>
      e.getBoundingClientRect().top >= document.querySelector('.weekPlot').getBoundingClientRect().bottom &&
      e.getBoundingClientRect().bottom <= document.querySelector('.topics').getBoundingClientRect().top
    ))
    assert.equal(await p.locator('details.intakeHistory[open]').count(), 0)
    const weeklySamples = await p.locator('button.weekDay time').allTextContents()
    const amount = await p.locator('.weekDay b').last().innerText()
    const headline = await p.locator('.heroReading').innerText()
    assert.equal(await p.locator('.heroNumber').textContent(), amount + ' mg/L')
    assert.equal(await p.locator('.weekDay').count(), 7)
    assert.equal(await p.getByRole('switch').isChecked(), true)
    const lastTick = await p.locator('.weekDay time').last().textContent()
    assert.equal(
      await p.locator('.riverWeek figcaption > span').textContent(),
      'Semana al ' + lastTick + ' · mg/L',
    )
    const lastDay = await p.locator('.weekDay').last().boundingBox()
    assert(lastDay.y + lastDay.height < height)
    if (process.env.PAGES_TEST && width === 390) {
      const scripts = await p.evaluate(() =>
        performance
          .getEntriesByType('resource')
          .map((r) => new URL(r.name).pathname),
      )
      assert(
        !scripts.some((path) =>
          /\/(mediciones|cronologia|fuentes|noticias|aportes-ciudadanos|potable|zona|datos-importantes|contacto|alimentos)-.*\.js$/.test(
            path,
          ),
        ),
      )
    }
    assert.equal(await sections.locator('ul > li').count(), 5)
    assert.equal(await p.locator('a[href="/links"]').count(), 0)
    assert.equal(await p.locator('.bullet, .hero .intakeReport').count(), 0)
    assert(await p.locator('.hero .measurementLink').isVisible())
    const shareButton = btn('Compartir medición')
    assert(await shareButton.locator('.shareLabel').isVisible())
    if (width <= 680) {
      const boxes = async (selector) =>
        p.locator(selector).evaluateAll((nodes) =>
          nodes.map((el) => {
            const { x, y, width, height } = el.getBoundingClientRect()
            return { x, y, width, height }
          }),
        )
      const [place, parameter] = await boxes(
        '.hero [data-slot="select-trigger"]',
      )
      assert.equal(place.y, parameter.y)
      assert(place.x + place.width < parameter.x)
      const [title] = await boxes('.heroTitle')
      assert(place.y >= title.y + title.height)
      assert.deepEqual(await p.locator('.mobileTabs a').allTextContents(), [
        'Inicio',
        'Mediciones',
        'Cronología',
        'Noticias',
      ])
      const [dock] = await boxes('.siteTools')
      assert(lastDay.y + lastDay.height <= dock.y)
      const button = await shareButton.boundingBox()
      assert(button.height >= 44 && button.width >= 44)
      const [author, github] = await boxes('footer .projectLinks a')
      assert.equal(author.y, github.y)
      assert(github.width >= 44 && github.height >= 44)
      assert(github.x + github.width <= width)
    }
    assert(
      await p.evaluate(() =>
        ['IBM Plex Sans', 'Barlow Condensed'].every((name) =>
          [...document.fonts].some(
            (face) => face.family.includes(name) && face.status === 'loaded',
          ),
        ),
      ),
    )
    if (width === 390 || width === 1440) {
      await p.reload()
      await p.locator('.heroNumber').waitFor()
      await p.keyboard.press('Tab')
      assert(
        await p.locator('.skip').evaluate((e) => document.activeElement === e),
      )
      const archiveMenu = btn('Más')
      await archiveMenu.focus()
      await p.keyboard.press('Enter')
      await sections.getByRole('link', { name: 'Mi comuna' }).waitFor()
      if (width === 390) {
        assert.deepEqual(await sections.locator('li > a').allTextContents(), [
          'Mi comuna',
          'Datos importantes',
          'Fuentes',
          'Aportes ciudadanos',
          'Contacto',
        ])
      }
      await p.keyboard.press('ArrowDown')
      assert.equal(
        await sections.locator('a:focus').getAttribute('href'),
        '/zona',
      )
      await shot('secciones')
      if (width === 390) await audit('menú')
      await p.keyboard.press('ArrowUp')
      assert.equal(
        await sections.locator('a:focus').getAttribute('href'),
        '/contacto',
      )
      await p.keyboard.press('Escape')
      assert.equal(await sections.locator('details[open]').count(), 0)
      assert(await archiveMenu.evaluate((el) => document.activeElement === el))
      if (width === 390)
        assert.equal(await archiveMenu.getAttribute('aria-expanded'), 'false')
      assert(await p.getByRole('switch').isChecked())
      await p.getByRole('switch').click()
      await p.reload()
      await p.evaluate(() => {
        window.navigationProbe = 'same-document'
      })
      await p.locator('.heroNumber').waitFor()
      assert(!(await p.getByRole('switch').isChecked()))
      await shot('rio-claro')
      assert.equal(
        await p
          .locator('.hero')
          .evaluate((el) => getComputedStyle(el).backgroundColor),
        await p.evaluate(() => getComputedStyle(document.body).backgroundColor),
      )
      const share = btn('Compartir medición')
      await checkContrast(share)
      await share.hover()
      await checkContrast(share)
      const filters = p.locator('.hero [data-slot="select-trigger"]')
      assert.equal(await filters.count(), 2)
      for (const control of await filters.all()) {
        await checkContrast(control)
        await control.hover()
        await checkContrast(control)
        await control.click()
        const option = p.locator('[data-slot="select-item"][data-highlighted]')
        await option.waitFor()
        await checkContrast(control)
        await checkContrast(option)
        await p.keyboard.press('Escape')
      }
      if (width === 390) await audit('river')
      const image = p.locator('img.sharePreview')
      await share.click()
      await image.waitFor()
      await checkContrast(p.getByRole('link', { name: 'Guardar imagen' }))
      await shot('compartir-claro')
      await p.keyboard.press('Escape')
      await p.locator('.share:focus').waitFor()
      await p.getByRole('switch').click()
      await shot('noche')
      if (width === 390) await audit('dark')
      assert.equal(await p.locator('.credit').count(), 0)
      await share.focus()
      await p.keyboard.press('Enter')
      // Comprobar una franja entre el título y el número, sin texto ni gráfica.
      const photoStrip = () =>
        image.evaluate(async (img) => {
          await img.decode()
          const canvas = document.createElement('canvas')
          canvas.width = 120
          canvas.height = 1
          const c = canvas.getContext('2d')
          c.drawImage(img, 0, 417, 1080, 4, 0, 0, 120, 1)
          return Array.from(c.getImageData(0, 0, 120, 1).data).filter(
            (_, i) => i % 4 === 0,
          )
        })
      const mapocho = await photoStrip()
      assert(new Set(mapocho).size > 10)
      assert.deepEqual(
        await image.evaluate((img) => [img.naturalWidth, img.naturalHeight]),
        [1080, 1350],
      )
      await shot('compartir')
      if (width === 390) await audit('compartir')
      const imageDownload = p.waitForEvent('download')
      await p.getByRole('link', { name: 'Guardar imagen' }).click()
      assert.equal(
        (await imageDownload).suggestedFilename(),
        `alertasanitaria-RM-LA-${sampleDay}.png`,
      )
      const png = await readFile(await (await imageDownload).path())
      const photo = photos.mapocho
      const metadata = {}
      for (let i = 8; i < png.length;) {
        const end = i + 8 + png.readUInt32BE(i)
        if (png.toString('ascii', i + 4, i + 8) === 'iTXt') {
          assert.equal(crc32(png.subarray(i + 4, end)), png.readUInt32BE(end))
          const [key, value] = png
            .toString('utf8', i + 8, end)
            .split('\0'.repeat(5))
          metadata[key] = value
        }
        i = end + 4
      }
      for (const field of ['Foto adaptada', photo.by, photo.url, photo.license])
        assert(metadata.Copyright.includes(field))
      assert(metadata.Description.includes('MP-016-2026'))
      assert(
        metadata.Description.includes(
          await p.locator('.shareSheet input').inputValue(),
        ),
      )
      await p.keyboard.press('Escape')
      await p.locator('.share:focus').waitFor()
      assert(await share.evaluate((el) => el === document.activeElement))
      await p.locator('button.weekDay').last().click()
      await p
        .getByRole('dialog')
        .getByRole('heading', { name: `Manganeso total · ${amount} mg/L` })
        .waitFor()
      await p.keyboard.press('Escape')
      const choose = async (name, option) => {
        await p.getByRole('combobox', { name }).click()
        await p
          .getByRole('option', {
            name: option,
            exact: typeof option === 'string',
          })
          .click()
      }
      if (process.env.PAGES_TEST && width === 390) {
        // El primer documento llega después de la elección del parámetro.
        const slow = '**/rio/SF-PMS'
        const release = Promise.withResolvers()
        const lateResponse = p.waitForResponse(slow)
        await p.route(
          slow,
          async (route) => {
            await release.promise
            await route.continue()
          },
          { times: 1 },
        )
        try {
          const changing = p.waitForRequest(slow)
          await choose('Estación de monitoreo', /SF-PMS/)
          await changing
          await choose('Parámetro del río', 'Cobre total')
          await p.waitForURL('**/rio/SF-PMS?metal=cu')
        } finally {
          release.resolve()
        }
        await (await lateResponse).finished()
        assert.match(await p.locator('.samplePlace').innerText(), /SF-PMS/)
        assert.equal(
          await p
            .locator('.mobileTabs a[href*="mediciones"]')
            .getAttribute('href'),
          '/mediciones?estacion=SF-PMS&metal=cu',
        )
        await p.goBack()
        await p.waitForURL(base)
        await p.locator('.samplePlace').getByText('Los Almendros').waitFor()
      }
      // Cambiar de parámetro no debe teñir la serie con el color de la marca.
      for (const [name, code] of [
        ['Cadmio total', 'cd'],
        ['Manganeso disuelto', 'mnd'],
      ]) {
        await choose('Parámetro del río', name)
        await p.waitForURL('**/?metal=' + code)
        const marks = await p.locator('button.weekDay').evaluateAll((days) =>
          days.map((day) => {
            const point = day.querySelector('.weekGuide i')
            const tone = day.dataset.tone
            const token = document.createElement('span')
            token.style.color = 'var(--reading-' + tone + ')'
            day.append(token)
            const expected = getComputedStyle(token).color
            token.remove()
            return {
              tone,
              radius: getComputedStyle(point).borderRadius,
              pointColor: getComputedStyle(point).backgroundColor,
              open: point.dataset.shape === 'open',
              color: getComputedStyle(day.querySelector('b')).color,
              expected,
            }
          }),
        )
        assert(marks.length)
        assert.equal(
          await p.locator('.riverWeek :is(.weekKey, .markKeys)').count(),
          0,
        )
        for (const {
          tone,
          radius,
          open,
          color,
          pointColor,
          expected,
        } of marks) {
          assert.equal(radius, '50%')
          assert.equal(color, expected)
          if (!open) assert.equal(pointColor, expected)
          if (code === 'mnd') {
            assert.equal(tone, 'unknown')
            assert(open)
          }
        }
      }
      await choose('Parámetro del río', 'Cobre total')
      await p.waitForURL('**/?metal=cu')
      assert.notEqual(await p.locator('.weekDay b').last().innerText(), amount)
      await choose('Estación de monitoreo', /YL-ASF/)
      await p.waitForURL('**/rio/YL-ASF?metal=cu')
      await share.click()
      const yerba = await photoStrip()
      assert(new Set(yerba).size > 10)
      assert.notDeepEqual(yerba, mapocho)
      await p.keyboard.press('Escape')
      await choose('Estación de monitoreo', /SF-PMS/)
      await p.waitForURL('**/rio/SF-PMS?metal=cu')
      await p.locator('img[src*="san-francisco"]').waitFor()
      assert.match(await p.locator('.samplePlace').innerText(), /SF-PMS/)
      await share.click()
      const francisco = await photoStrip()
      assert(new Set(francisco).size > 10)
      assert.notDeepEqual(francisco, mapocho)
      assert.notDeepEqual(francisco, yerba)
      assert.match(
        await p.locator('img.sharePreview').getAttribute('alt'),
        /Cobre total/,
      )
      assert.match(
        await p.getByRole('dialog').locator('input').inputValue(),
        /SF-PMS\?metal=cu/,
      )
      await p.keyboard.press('Escape')
      const full =
        width <= 680
          ? p.locator('.mobileTabs').getByRole('link', { name: 'Mediciones' })
          : p.getByRole('link', { name: 'Ver mediciones', exact: true })
      await full.click()
      await p.waitForURL('**/mediciones?estacion=SF-PMS&metal=cu')
      const advanced = p.locator('.ex-advanced > summary')
      await advanced.click()
      await p.locator('.measureData summary').click()
      await p
        .locator('tr[data-selected=true]')
        .getByText('Cobre total')
        .waitFor()
      assert.equal(await p.locator('.hero').count(), 0)
      await p.goBack()
      await p.locator('.heroNumber').waitFor()
      await choose('Estación de monitoreo', /Los Almendros/)
      await p.waitForURL('**/?metal=cu')
      await choose('Parámetro del río', 'Manganeso total')
      await p.waitForURL((url) => url.pathname === '/' && !url.search)
      await full.click()
      await p.waitForURL('**/mediciones')
      const combo = (name) => p.getByRole('combobox', { name, exact: true })
      const study = combo('Estudio y fuente')
      const station = combo('Punto de muestreo')
      const result = p.locator('.ex-number').first()
      const card = p.locator('.measureData summary')
      const mode = async (name) => {
        const button = p.locator('.ex-modes').getByRole('button', { name })
        // Con la cabecera del gráfico fuera de pantalla, el cambio de
        // vista no debe volver a ella ni sacar el foco de los controles.
        await button.evaluate((el) => el.scrollIntoView({ block: 'center' }))
        const before = await p.evaluate(() => scrollY)
        await button.click()
        await p
          .locator('.ex-modes')
          .getByRole('button', { name, pressed: true })
          .waitFor()
        await p.evaluate(
          () =>
            new Promise((done) =>
              requestAnimationFrame(() => requestAnimationFrame(done)),
            ),
        )
        assert.equal(await p.evaluate(() => scrollY), before, name)
        assert(await button.evaluate((el) => el === document.activeElement))
      }
      const selectDay = async (day) => {
        const menu = combo('Fecha de muestra')
        const option = menu
          .locator('option')
          .filter({ hasText: day + ' dic 2026' })
          .first()
        await menu.selectOption(await option.getAttribute('value'))
        await p.waitForURL(
          (url) => url.searchParams.get('fecha') === '2026-12-' + day,
        )
      }
      await result.waitFor()
      assert((await result.innerText()).includes(amount))
      const reading = p.locator('.ex-reading')
      const factor = (await reading.innerText()).match(
        /([\d.,]+) veces el límite/,
      )?.[1]
      assert(headline.includes(factor ?? amount))
      assert.equal(await study.isVisible(), true)
      assert.equal(await study.inputValue(), 'sma')
      await study.selectOption('nsca')
      await p.waitForURL((url) => url.searchParams.get('estudio') === 'nsca')
      assert.equal(await result.innerText(), '1,180 mg/L')
      assert.equal(await p.locator('.ex-advanced[open]').count(), 0)
      await study.selectOption('sma')
      await p.waitForURL((url) => !url.searchParams.has('estudio'))
      await selectDay(Number(sampleDay.slice(-2)))
      assert.equal(await card.isVisible(), false)
      assert.equal(await p.locator('.ex-graph').isVisible(), true)
      assert.equal(await p.locator('.ex-advanced').getAttribute('open'), null)
      assert.equal(await p.locator('.ex-modes').isVisible(), false)
      assert.equal(
        await p
          .locator('.ex-graph')
          .evaluate((el) => el.offsetWidth === el.closest('.wrap').clientWidth),
        true,
      )
      assert.match(
        await reading.locator('strong').innerText(),
        /límite de riego|Sin conclusión/,
      )
      await shot('mediciones')
      const chartColors = async () => {
        const { colors, expected, curve, highlight, action } = await p
          .locator('.ex-graph')
          .evaluate((el) => {
            const tone = el.querySelector('.ex-reading').dataset.tone
            const key = { above: 'high', within: 'ok', neutral: 'unknown' }[
              tone
            ]
            const sample = el.ownerDocument.createElement('span')
            sample.style.color = 'var(--reading-' + key + ')'
            el.appendChild(sample)
            const expected = getComputedStyle(sample).color
            sample.style.color = 'var(--chart-first)'
            const curve = getComputedStyle(sample).color
            sample.style.color = 'var(--highlight)'
            const highlight = getComputedStyle(sample).color
            sample.style.color = 'var(--action)'
            const action = getComputedStyle(sample).color
            sample.remove()
            return {
              expected,
              curve,
              highlight,
              action,
              colors: [
                getComputedStyle(el).backgroundColor,
                getComputedStyle(el.querySelector('.ex-number')).color,
                getComputedStyle(el.querySelector('.ex-plot svg')).fill,
                getComputedStyle(el.querySelector('.ex-series')).stroke,
              ],
            }
          })
        assert.equal(colors[1], expected)
        assert.equal(colors[3], curve)
        assert.notEqual(curve, highlight)
        await expectShareColor(action)
        return colors
      }
      async function expectShareColor(action) {
        const color = await p
          .locator('.explorerShare')
          .evaluate((el) => getComputedStyle(el).backgroundColor)
        assert.equal(color, action)
      }
      const darkChart = await chartColors()
      if (width === 1440) await checkTopicLabel(p)
      await p.getByRole('switch').click()
      const lightChart = await chartColors()
      await p.locator('.explorerShare').hover()
      await checkContrast(p.locator('.explorerShare'))
      assert(lightChart.every((color, i) => color !== darkChart[i]))
      await checkContrast(p.locator('.ex-graph'))
      if (width === 1440) await checkTopicLabel(p)
      await shot('mediciones-claro')
      if (width === 390) await audit('gráfico claro')
      await p.getByRole('switch').click()
      assert.deepEqual(await chartColors(), darkChart)
      if (width === 390) await audit('mediciones')
      await btn('Medición anterior').click()
      await p.waitForURL(
        (url) =>
          url.searchParams.has('fecha') &&
          url.searchParams.get('fecha') !== sampleDay,
      )
      assert.notEqual(await result.innerText(), amount + ' mg/L')
      await btn('Medición siguiente').click()
      await p.waitForURL((url) => url.searchParams.get('fecha') === sampleDay)
      assert((await result.innerText()).includes(amount))
      await advanced.click()
      await p.waitForFunction(
        () =>
          document.querySelector('.ex-tools').getBoundingClientRect().bottom <=
          innerHeight,
      )
      await study.waitFor()
      // Esperar el ajuste de la fecha al abrir el panel antes de medir
      // el desplazamiento de un cambio de vista independiente.
      await p.evaluate(
        () =>
          new Promise((done) =>
            requestAnimationFrame(() => requestAnimationFrame(done)),
          ),
      )
      if (width === 390) {
        await audit('opciones de mediciones')
        const header = await p.locator('header.siteHeader').boundingBox()
        const arrow = await btn('Medición anterior').boundingBox()
        assert(arrow.y >= header.y + header.height, 'La cabecera tapa la fecha')
      }
      // Un estudio anterior puede haber ampliado el período. Comparar
      // las fechas reales de la semana, incluidos los días sin muestreo.
      await p.locator('.ex-range').getByText('7 días', { exact: true }).click()
      await mode('Tabla')
      await p.locator('.ex-table').waitFor()
      assert.deepEqual(
        await p.locator('.ex-table table button.ex-link').allTextContents(),
        weeklySamples.toReversed(),
      )
      await mode('Comparar')
      await mode('Gráfico')
      await p.locator('.ex-range').getByText('Todo', { exact: true }).click()
      await card.click()
      assert.equal(await p.locator('.measureData tbody tr').count(), 7)
      for (const [day, sample] of [
        [22, '73681-1/2026.0'],
        [21, '73118-1/2026.0'],
        [20, '72604-1/2026.0'],
      ]) {
        await selectDay(day)
        if (day === 21) assert.equal(await result.innerText(), '4,80 mg/L')
        await btn('Ver certificado y límites').click()
        await p.getByRole('dialog').getByText(sample, { exact: true }).waitFor()
        if (width === 390 && day === 22) await audit('detail')
        await p.keyboard.press('Escape')
      }
      await selectDay(17)
      await btn('Ver certificado y límites').click()
      await p.getByText(/La planilla indica/).waitFor()
      await p.keyboard.press('Escape')
      await card.click()
      await mode('Comparar')
      const pair = p.locator('.ex-pair')
      assert.match(
        await pair.innerText(),
        /2,44 mg\/L.*10:48.*1,180 mg\/L.*11:05/s,
      )
      assert.deepEqual(
        await pair.locator('.ex-pair-status').allTextContents(),
        ['Sobre el límite de riego', 'Fracción sin confirmar'],
      )
      assert.match(
        await pair.locator('.ex-caution').innerText(),
        /Los Almendros.*10:48.*10:26/,
      )
      await shot('comparar')
      if (width === 390) await audit('comparar')
      await p.locator('.explorerShare').click()
      const direct = new URL(
        await p.getByLabel('Enlace de la selección').inputValue(),
      )
      assert.equal(direct.searchParams.get('fecha'), '2026-12-17')
      assert.equal(direct.searchParams.get('con'), 'nsca')
      await p.locator('img.sharePreview').waitFor()
      const saved = p.waitForEvent('download')
      await p.getByRole('link', { name: 'Guardar imagen' }).click()
      assert.equal(
        (await saved).suggestedFilename(),
        'alerta-sma-mn-2026-12-17-comparacion.png',
      )
      await p.keyboard.press('Escape')
      await p.locator('.ex-downloads > summary').click()
      const csv = p.waitForEvent('download')
      await btn('Descargar CSV').click()
      assert.equal(
        (await csv).suggestedFilename(),
        'alerta-sma-mn-2026-12-17-comparacion.csv',
      )
      await study.selectOption('arc023-01')
      await card.click()
      await p.locator('.ex-provenance').getByText(/Fila /).waitFor()
      await shot('archivo')
      if (width === 390) await audit('archivo')
      await p.locator('.ex-legacy > summary').click()
      const dga = p.locator('#dga')
      await dga.locator('summary').click()
      assert.equal(await dga.locator('tbody a').count(), 7)
      assert.equal(await dga.locator('tbody tr td:first-child').count(), 25)
      const param = dga.getByRole('combobox', { name: 'Parámetro de la DGA' })
      await param.selectOption('As')
      assert.equal(await dga.getByText('Sin cifra').count(), 7)
      await param.selectOption('ph')
      assert.equal(await dga.locator('tbody td').nth(2).innerText(), '7,20')
      assert.equal(new URL(p.url()).pathname, '/mediciones')
      await dga.evaluate((el) => el.scrollIntoView({ block: 'start' }))
      await shot('dga')
      if (width === 390) await audit('dga')
      await dga.locator('summary').click()
      const municipal = p.locator('#lo-barnechea')
      const followUp = municipal.locator('dl')
      assert.match(await followUp.innerText(), /45,05 mg\/L.*55,5 mg\/L/)
      assert.match(await followUp.innerText(), /8,233 mg\/L/)
      assert.equal(await followUp.getByText('Sin cifras en mg/L').count(), 1)
      assert.equal(new URL(p.url()).pathname, '/mediciones')
      await municipal.locator('summary').click()
      assert.equal(await municipal.locator('tbody td').count(), 27)
      assert.match(await municipal.locator('tbody').innerText(), /<0,200/)
      await municipal.evaluate((el) => el.scrollIntoView({ block: 'start' }))
      await shot('municipal')
      if (width === 390) await audit('municipio')
      await municipal.locator('summary').click()
      await study.selectOption('sma')
      await p.waitForURL((url) => !url.searchParams.has('estudio'))
      if ((await station.inputValue()) !== 'RM-LA') {
        await station.selectOption('RM-LA')
        await p.waitForURL((url) => !url.searchParams.has('estacion'))
      }
      await p.locator('.ex-range').getByText('Todo', { exact: true }).click()
      await selectDay(20)
      await card.click()
      await btn(/Molibdeno total/).click()
      await p.waitForURL((url) => url.searchParams.get('metal') === 'mo')
      assert((await result.innerText()).includes('Menos de'))
      assert.equal(await combo('Parámetro').inputValue(), 'mo')
      const series = p.locator('.ex-point').first()
      assert.equal(
        await series.evaluate((el) => getComputedStyle(el).animationName),
        'none',
      )
      await p.emulateMedia({ reducedMotion: 'no-preference' })
      await station.evaluate((el) =>
        el.scrollIntoView({ block: 'center', behavior: 'instant' }),
      )
      const originalTop = await p.evaluate(() => scrollY)
      const stationBox = await station.boundingBox()
      await station.focus()
      for (const site of ['SF-PMS', 'YL-ASF']) {
        const previousSeries = await series.elementHandle()
        await station.selectOption(site)
        await p.waitForURL(
          (url) =>
            url.searchParams.get('estacion') === site &&
            url.searchParams.get('metal') === 'mo',
        )
        assert.equal(await station.inputValue(), site)
        assert.equal(
          await previousSeries.evaluate((el) => el.isConnected),
          false,
        )
        assert.equal(
          await series.evaluate((el) => getComputedStyle(el).animationName),
          'risePoint',
        )
        assert.equal(
          await p.locator('main').evaluate((e) => e.getAnimations().length),
          0,
        )
        const box = await station.boundingBox()
        assert.equal(box.x, stationBox.x)
        assert.equal(box.y, stationBox.y)
        assert(await station.evaluate((el) => el === document.activeElement))
      }
      assert.equal(await p.evaluate(() => scrollY), originalTop)
      await p.emulateMedia({ reducedMotion: 'reduce' })
      const downloads = p.locator('.ex-downloads')
      if (!(await downloads.evaluate((el) => el.open)))
        await downloads.locator('summary').click()
      const [dl] = await Promise.all([
        p.waitForEvent('download'),
        downloads
          .getByRole('link', { name: /Descargar serie completa/ })
          .click(),
      ])
      assert.equal(dl.suggestedFilename(), 'mediciones.csv')
      await study.selectOption('maipo')
      await p.waitForURL((url) => url.searchParams.get('estudio') === 'maipo')
      await station.selectOption('M3')
      await p.waitForURL((url) => url.searchParams.get('punto') === 'M3')
      await combo('Parámetro').selectOption('cu')
      await p.waitForURL((url) => url.searchParams.get('parametro') === 'cu')
      await result.filter({ hasText: '0,764 mg/L' }).waitFor()
      assert.equal(await result.innerText(), '0,764 mg/L')
      const labs = p.getByRole('slider', {
        name: 'Recorrer resultados por laboratorio',
      })
      await labs.press('ArrowLeft')
      await p.waitForURL(
        (url) => url.searchParams.get('muestra') === 'CEAM-UPLA',
      )
      assert.equal(await result.innerText(), '0,098 mg/L')
      assert.match(await reading.innerText(), /Bajo el límite de riego/)
      await p.locator('.explorerShare').click()
      const labURL = new URL(
        await p.getByLabel('Enlace de la selección').inputValue(),
      )
      assert.equal(labURL.searchParams.get('muestra'), 'CEAM-UPLA')
      assert.equal(labURL.searchParams.get('punto'), 'M3')
      assert.equal(labURL.searchParams.get('parametro'), 'cu')
      await p.locator('img.sharePreview').waitFor()
      await p.keyboard.press('Escape')
      await p.locator('.ex-labs a').click()
      await p.waitForURL(
        (url) => url.searchParams.get('estudio') === 'cuncumen',
      )
      assert.match(await result.innerText(), /Menos de.*0,050/s)
      assert.match(await reading.innerText(), /riego.*0,20 mg\/L/s)
      assert.equal(
        await p
          .locator('.ex-context')
          .getByText(/Dos cifras por aclarar/)
          .count(),
        0,
      )
      await p.goBack()
      await p.waitForURL(labURL.href)
      // Atrás cambia la URL antes de que se reponga la serie del río.
      await result.filter({ hasText: '0,098 mg/L' }).waitFor()
      assert.equal(await result.innerText(), '0,098 mg/L')
      if (width === 390) await audit('laboratorios del Maipo')
    }
    await nav('Mi comuna')
    await p.locator('#address').waitFor()
    await shot('zona-final')
    if (width === 390 || width === 1440) {
      await p.locator('.providers i').first().waitFor()
      assert.match(
        await p.locator('.answer').innerText(),
        /no incluye resultados de Santiago/,
      )
      assert.equal(await p.locator('.mapMarker').count(), 0)
      await p.locator('.zoneMap .currentTown').click()
      await p.getByText('Punto elegido en el mapa').waitFor()
      await btn('Volver a la comuna').click()
      await p.getByRole('tab', { name: 'Río y relaves' }).click()
      const groups = p.locator('.mapMarker')
      await p.locator('.cluster').first().waitFor()
      const markers = await groups.evaluateAll((nodes) =>
        nodes.map((node) => {
          const { x, y } = node.getBoundingClientRect()
          return { x, y, count: Number(node.textContent) || 1 }
        }),
      )
      assert.equal(
        markers.reduce((n, m) => n + m.count, 0),
        7,
      )
      for (const [i, a] of markers.entries())
        for (const b of markers.slice(i + 1))
          assert(
            Math.hypot(a.x - b.x, a.y - b.y) >= 47,
            JSON.stringify(markers),
          )
      await p.locator('.cluster.active').click()
      await p
        .locator('.zonePopup')
        .getByRole('button', { name: /Yerba Loca/ })
        .first()
        .click()
      await p.locator('.zonePopup').waitFor({ state: 'hidden' })
      assert.match(
        await p.getByRole('combobox', { name: 'Estación en mapa' }).innerText(),
        /Yerba Loca/,
      )
      await btn('Restablecer mapa').click()
      await p.getByRole('tab', { name: 'Agua potable' }).click()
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
      await p.getByText('Ubicación aproximada · ±25 m').waitFor()
      assert.match(await p.locator('.answer').innerText(), /Aguas Andinas/)
      await p.getByRole('switch').click()
      await shot('zone-light')
      if (width === 390) await audit('zone-light')
      await p.getByRole('switch').click()
      await p.locator('#town').click()
      await p.getByRole('option', { name: 'Las Condes', exact: true }).click()
      await p.getByText(/menos de 0,016 mg\/L/).waitFor()
      assert.match(await p.locator('.answer').innerText(), /4 resultados/)
      assert.equal(await p.locator('.answer a[href*=".xlsx"]').count(), 1)
    }
    // La sección común conserva la selección de Maipo. Los cinco estudios
    // de agua, riego y alimentos de Santiago pertenecen a la vista Mapocho.
    const picker = p.getByLabel('Cambiar río')
    if ((await picker.inputValue()) !== 'mapocho') {
      if (width <= 680) {
        await chooseOnMap(p, 'mapocho')
        await nav('Mi comuna')
      } else await picker.selectOption('mapocho')
      await p.waitForURL(
        (url) => url.pathname === '/zona' && !url.searchParams.has('rio'),
      )
    }
    const topic = async (name) => {
      const link = p
        .getByRole('navigation', { name: 'Tipo de medición' })
        .getByRole('link', { name, exact: true })
      await link.click()
      // Río y agua potable comparten el gráfico. La vista anterior sigue
      // visible mientras se descarga el estudio que se acaba de elegir.
      await link.and(p.locator('[aria-current="page"]')).waitFor()
    }
    for (const name of [
      'Agua potable',
      'Riego y alimentos',
      'Noticias',
      'Aportes ciudadanos',
      'Fuentes',
    ]) {
      const simple = ['Agua potable', 'Riego y alimentos'].includes(name)
      await nav(simple ? 'Mediciones' : name)
      if (simple) {
        await topic(name === 'Agua potable' ? name : 'Alimentos')
        await p.locator('.explorer h1').waitFor()
        await p
          .locator(name === 'Agua potable' ? '.ex-graph' : '.foodBalance')
          .waitFor()
        assert.equal(await p.locator('.explorer details[open]').count(), 0)
        assert.equal(await p.locator('.explorer table:visible').count(), 0)
        assert.equal(
          await p
            .locator('.explorer')
            .evaluate(
              (el) => el.offsetWidth === el.closest('.wrap').clientWidth,
            ),
          true,
        )
      } else await p.getByRole('heading', { name, level: 2 }).waitFor()
      await p
        .locator('[data-slot=skeleton]')
        .first()
        .waitFor({ state: 'hidden' })
      await shot(name.split(' ')[0])
      if (width === 390) await audit(name)
      if (name === 'Aportes ciudadanos') {
        await overflow(name)
        await p.getByRole('article').getByText('Javier Zúñiga Tapia').waitFor()
        await p.getByRole('link', { name: 'Compartir una fuente' }).click()
        await p.getByRole('heading', { name: 'Comparte una fuente' }).waitFor()
        await p.getByRole('link', { name: 'Ver aportes ciudadanos' }).click()
        await p.getByRole('heading', { name: 'El acuerdo de 2012' }).waitFor()
      }
      if (name === 'Agua potable') {
        assert.match(
          await p.locator('.ex-verdict').innerText(),
          /Manganeso bajo el límite/,
        )
        if (width === 390) {
          const dateMenu = p.getByRole('combobox', { name: 'Fecha de muestra' })
          const selectTime = async (pattern) => {
            const option = dateMenu
              .locator('option')
              .filter({ hasText: pattern })
              .first()
            await dateMenu.selectOption(await option.getAttribute('value'))
          }
          await selectTime(/^12 dic 2026/)
          await p.waitForURL(
            (url) => url.searchParams.get('fecha') === '2026-12-12',
          )
          const town = p.getByRole('combobox', { name: 'Comuna', exact: true })
          await town.selectOption('Las Condes')
          await p.waitForURL(
            (url) => url.searchParams.get('punto') === 'Las Condes',
          )
          assert.equal(new URL(p.url()).searchParams.get('fecha'), '2026-12-12')
          await selectTime(/^8 dic 2026 · 10:30 · Muestra 1 de 2/)
          await p
            .locator('.ex-occurrence')
            .filter({ hasText: '1 de 2' })
            .waitFor()
          const row = new URL(p.url()).searchParams.get('fila')
          await btn('Medición siguiente').click()
          await p
            .locator('.ex-occurrence')
            .filter({ hasText: '2 de 2' })
            .waitFor()
          assert.notEqual(new URL(p.url()).searchParams.get('fila'), row)
          assert.equal(await p.locator('.ex-advanced[open]').count(), 0)
        }
        await p.locator('.ex-advanced > summary').click()
        await p.locator('.ex-network > summary').click()
        await p.locator('.tapTable tbody tr').first().waitFor()
      }
      if (name === 'Agua potable' && width >= 740) {
        const bars = await p
          .locator('.tapMetals .track')
          .evaluateAll((items) =>
            items.map((item) => item.getBoundingClientRect().top),
          )
        assert.equal(bars.length, 3)
        assert(Math.max(...bars) - Math.min(...bars) < 1)
      }
      if (name === 'Agua potable' && [390, 1440].includes(width)) {
        assert.match(
          await p.locator('.waterCutoff').innerText(),
          /Metales hasta el 26 de diciembre/,
        )
        assert.match(
          await p.locator('.waterCutoff').innerText(),
          /siete resultados de manganeso total/,
        )
        assert.match(
          await p.locator('.waterScope').innerText(),
          /2\.821 resultados de 626 muestras/,
        )
        assert.deepEqual(
          await p.locator('.tapMetals strong').allTextContents(),
          ['0,078 mg/L', '0,0083 mg/L', '0,147 mg/L'],
        )
        assert.match(await btn(/Manganeso total/).innerText(), /293 con «<»/)
        assert.match(await p.locator('.tapTable tbody').innerText(), /< 0,016/)
        assert.match(
          await p.locator('.tapTable tbody tr').first().innerText(),
          /26 dic/,
        )
        const download = p.waitForEvent('download')
        await p
          .getByRole('link', { name: /Descargar resumen de agua potable/ })
          .click()
        assert.equal(
          (await download).suggestedFilename(),
          'resumen-potable.json',
        )
        await p.getByRole('combobox', { name: 'Comuna de la red' }).click()
        await p.getByRole('option', { name: 'Vitacura' }).click()
        const manganese = btn(/Manganeso total/)
        assert.match(await manganese.innerText(), /Sin máximo cuantificado/)
        assert.equal(await manganese.locator('.track').count(), 0)
        await btn(/Cobre total/).click()
        await p.getByRole('link', { name: 'Página siguiente' }).click()
        assert.equal(await p.locator('.tapTable tbody tr').count(), 8)
        assert(
          (await p.locator('.tapTable tbody tr').allTextContents()).every((t) =>
            t.includes('Vitacura'),
          ),
        )
      }
      if (name === 'Riego y alimentos') {
        await p.getByText('12 muestras de suelo y hortalizas').waitFor()
        assert.equal(await p.locator('.foodMarks span').count(), 12)
        const foodBalance = p.locator('.foodBalance')
        assert.match(
          await foodBalance.innerText(),
          /qué parte de la cosecha se analizó ni cuánta resultó afectada.*5\.063 hectáreas de hortalizas/s,
        )
        await shot('alimentos')
        const scope = p.getByText('Alcance del muestreo', { exact: true })
        await scope.focus()
        await p.keyboard.press('Enter')
        const counts = p.locator('.foodStudy details[open]')
        await counts
          .getByText('Tres eran de lechuga.', { exact: true })
          .waitFor()
        assert.match(
          await counts.innerText(),
          /8 predios.*Tres eran de lechuga/s,
        )
        await p.keyboard.press('Space')
        assert.equal(await counts.count(), 0)
        await topic('Riego')
        await p.locator('.ex-graph').waitFor()
        assert.equal(await p.locator('.ex-canals').isVisible(), false)
        await p.locator('.ex-reading').filter({ hasText: '0,21' }).waitFor()
        await p
          .getByRole('combobox', { name: 'Canal', exact: true })
          .selectOption({ label: 'Mallarauco' })
        await p.locator('.ex-reading').filter({ hasText: '0,081' }).waitFor()
        await p.locator('.ex-advanced > summary').click()
        const views = p.getByRole('group', { name: 'Vista', exact: true })
        await views.getByRole('button', { name: 'Tabla' }).click()
        const table = p.locator('.ex-table')
        await table.getByText('5 registros', { exact: true }).waitFor()
        assert.equal(await table.locator('tbody button').count(), 5)
        assert.deepEqual(await table.locator('thead th').allTextContents(), [
          'Fecha',
          'Hora',
          'Resultado',
          'Referencia',
          'Fuente',
        ])
        if (width === 390) await audit('tabla con los dos turnos del 22')
        await table.locator('tbody button').last().click()
        await p.locator('.ex-graph').waitFor()
        await p.locator('.ex-gates > summary').click()
        const capture = p.locator('.ex-gates')
        assert.match(
          await capture.innerText(),
          /las 19 bocatomas de riego seguían abiertas.*El 27 ya no se mostraba/s,
        )
        assert.match(await capture.innerText(), /19 de diciembre de 2026/)
        assert.equal(
          await capture.locator('a[href$="Res-ex-2425-1.pdf"]').count(),
          1,
        )
        await p.locator('.ex-gates > summary').click()
        await p.locator('.ex-canals > summary').click()
        const irrigation = p.getByRole('region', { name: 'Agua de riego' })
        const tab = (name) => p.getByRole('tab', { name, exact: true }).click()
        assert.equal(await irrigation.locator('.barRow').count(), 1)
        assert.match(await irrigation.innerText(), /0,21/)
        assert.equal(
          await irrigation.locator('.channelBar time').innerText(),
          '17:00',
        )
        assert.equal(await irrigation.locator('.channelBar span').count(), 1)
        await btn(/Historial de muestreos/).click()
        await btn(/20 dic 2026/).click()
        const pdfs = irrigation.locator('.parTitle a')
        assert.equal(await pdfs.count(), 1)
        assert.match(await pdfs.first().getAttribute('href'), /B015_.*#page=9$/)
        await irrigation
          .getByRole('combobox', { name: 'Parámetro de riego' })
          .click()
        await p.getByRole('option', { name: 'Cadmio total' }).click()
        assert.equal(await pdfs.count(), 2)
        assert.match(
          await pdfs.last().getAttribute('href'),
          /B012-1.pdf#page=2$/,
        )
        assert.equal(
          await irrigation.locator('.origin a[href$="#page=2"]').count(),
          1,
        )
        await btn(/Historial de muestreos/).click()
        await btn(/23 dic 2026 · Mañana/).click()
        assert.equal(await irrigation.locator('.barRow').count(), 3)
        assert.match(await irrigation.innerText(), /Esperanza Bajo estaba seco/)
        await btn(/Historial de muestreos/).click()
        await btn(/22 dic 2026 · Mañana/).waitFor()
        await btn(/22 dic 2026 · Tarde/).click()
        await irrigation
          .getByRole('combobox', { name: 'Parámetro de riego' })
          .click()
        await p.getByRole('option', { name: 'Conductividad eléctrica' }).click()
        const absent = irrigation
          .locator('.barRow')
          .filter({ hasText: 'Mallarauco' })
        assert.match(await absent.innerText(), /Sin dato/)
        assert.equal(await absent.locator('.channelBar i').count(), 0)
        await btn(/Historial de muestreos/).click()
        await btn(/21 dic 2026/).click()
        assert.equal(await irrigation.locator('.barRow').count(), 4)
        assert.equal(await irrigation.locator('.channelBar').count(), 8)
        assert.match(
          await irrigation.locator('.normSummary').innerText(),
          /0,20 mg\/L.*6 de 8/s,
        )
        assert.equal(
          await irrigation.locator('.channelBar[data-level=high]').count(),
          6,
        )
        assert.equal(
          await irrigation.locator('.channelBar[data-level=within]').count(),
          2,
        )
        await irrigation
          .getByRole('combobox', { name: 'Parámetro de riego' })
          .click()
        await p.getByRole('option', { name: 'Cadmio total' }).click()
        const limit = irrigation
          .locator('.channelBar')
          .filter({ hasText: '<0,00004' })
        assert.equal(await limit.count(), 1)
        assert.equal(await limit.locator('i').count(), 0)
        assert.match(await limit.innerText(), /Sin cuantificar/)
        await btn('Ver Mallarauco').click()
        await p
          .getByRole('dialog')
          .getByText('<0,00004', { exact: true })
          .waitFor()
        await p.keyboard.press('Escape')
        await btn(/Historial de muestreos/).click()
        await p.getByRole('dialog').getByText('21 dic 2026').waitFor()
        await p.keyboard.press('Escape')
        await tab('Por canal')
        const checkVerdicts = async () => {
          const colors = await irrigation
            .locator('.numbers .verdict')
            .evaluateAll((items) => {
              const sample = document.createElement('span')
              document.body.append(sample)
              const pairs = items.map((item) => {
                sample.style.color = `var(--${item.dataset.level})`
                return [
                  getComputedStyle(item).color,
                  getComputedStyle(sample).color,
                ]
              })
              sample.remove()
              return pairs
            })
          assert.equal(new Set(colors.map(([actual]) => actual)).size, 3)
          for (const [actual, expected] of colors)
            assert.equal(actual, expected)
        }
        await checkVerdicts()
        if (width === 390) {
          await p.getByRole('switch').click()
          await checkVerdicts()
          await p.getByRole('switch').click()
        }
        let totalReadings = 0
        for (const canal of [
          'Las Mercedes',
          'Esperanza Bajo',
          'Lo Aguirre',
          'Mallarauco',
        ]) {
          if (width < 701) {
            await irrigation.getByRole('combobox', { name: 'Canal' }).click()
            await p.getByRole('option', { name: canal }).click()
          } else await btn(canal).click()
          totalReadings += await irrigation
            .locator('tbody td:not(:first-child)')
            .count()
        }
        assert.equal(totalReadings, 72)
        await irrigation.getByText('<0,00004', { exact: true }).waitFor()
        await topic('Alimentos')
        await p.locator('.foodBalance').waitFor()
        assert.match(await p.locator('.foodBalance').innerText(), /María Pinto/)
        assert.equal(new URL(p.url()).searchParams.get('estudio'), 'alimentos')
        assert.equal(await p.locator('.foodStudy details[open]').count(), 0)
        await p
          .getByText('Qué cultivos abarca la medida', { exact: true })
          .click()
        const lettuce = p.locator('.foodFurrows img')
        await lettuce.scrollIntoViewIfNeeded()
        await lettuce.evaluate((el) => el.decode())
        assert.equal(await lettuce.getAttribute('src'), '/photos/lechugas.webp')
        if (width === 390) await audit('alimentos')
        await topic('Riego')
        await p.locator('.ex-graph').waitFor()
        assert.equal(await p.locator('.ex-advanced[open]').count(), 0)
        await overflow('riego')
        if ([390, 1440].includes(width)) {
          await p.getByRole('switch').click()
          await shot('riego-claro')
          if (width === 390) await audit('riego claro')
          await p.getByRole('switch').click()
        }
      }
      if (name === 'Fuentes' && [390, 1440].includes(width)) {
        await btn('Créditos de fotografías').click()
        for (const credit of [
          'Deensel',
          'Ricardo Lagos',
          'Jeff Vanuga',
          'ErwinWoenckhaus',
          'Tony Trahar',
          'Lorenzo Menéndez',
          'TIMining',
        ]) {
          await p
            .getByRole('link', { name: new RegExp(credit) })
            .first()
            .waitFor()
        }
        await btn('Créditos de fotografías').click()
        await btn('Los Bronces y la fiscalización').click()
        await p.locator('a[href$="/Sancionatorio/Ficha/3981"]').waitFor()
        await p.locator('a[href$="/if_61.pdf#page=17"]').waitFor()
        await btn('Agua potable, riego y alimentos').click()
        await p
          .getByRole('link', { name: 'SISS · Planilla original XLSX' })
          .waitFor()
        for (const number of [2425, 2469]) {
          const name = new RegExp('DGA RMS · Resolución exenta N.º ' + number)
          await p.getByRole('link', { name }).waitFor()
        }
        await btn('Consulta histórica del Minsal y la DGA').press('Enter')
        await p.getByRole('link', { name: /Abrir el tablero del Minsal/ }).waitFor()
        await p.getByRole('link', { name: /Ver la turbiedad/ }).waitFor()
      }
      if (name === 'Noticias') {
        await p.emulateMedia({ reducedMotion: 'no-preference' })
        const pager = p.getByRole('navigation', { name: 'Páginas de noticias' })
        const jump = p.getByRole('combobox', { name: /Ir a página por fecha/ })
        await pager.getByRole('link', { name: 'Página siguiente' }).click()
        await p.waitForURL('**/noticias?pagina=2')
        await p.locator('.newsCount:focus').waitFor()
        assert.match(await jump.innerText(), /Página 2 de /)
        assert.equal(
          await pager.locator('[aria-current=page]').innerText(),
          '2',
        )
        const firstTitle = await p.locator('.feed h3').first().boundingBox()
        assert(firstTitle.y > 0 && firstTitle.y < height)
        assert.equal(
          await p.locator('main').evaluate((e) => e.getAnimations().length),
          0,
        )
        if ([390, 1440].includes(width)) {
          await p.getByRole('tab', { name: 'Oficial' }).click()
          await p.waitForURL('**/noticias?tipo=oficial')
          await jump.press('Enter')
          const options = p.getByRole('option')
          await options.first().waitFor()
          const last = await options.count()
          assert(last > 1)
          assert.match(await options.last().innerText(), /Página \d+ · .*\d{4}/)
          await p.keyboard.press('End')
          await options.last().and(p.locator(':focus')).waitFor()
          await p.keyboard.press('Enter')
          await p.waitForURL('**/noticias?tipo=oficial&pagina=' + last)
          assert.equal(await pager.locator('[rel=next]').count(), 0)
          assert.equal(
            await pager.locator('[aria-current=page]').innerText(),
            String(last),
          )
          await p.goBack()
          await p.waitForURL('**/noticias?tipo=oficial')
          await pager
            .locator('[aria-current=page][aria-label="Página 1"]')
            .waitFor()
        }
        const company = p.getByRole('tab', { name: 'Empresa' })
        await company.click()
        await p.waitForURL('**/noticias?tipo=empresa')
        await p.getByRole('tab', { name: 'Empresa', selected: true }).waitFor()
        const panel = p.getByRole('tabpanel', { name: 'Empresa' })
        const cards = panel.locator('.articles [data-slot=card]')
        await cards.first().waitFor()
        const count = await panel.locator('.newsCount').textContent()
        const total = Number(count.match(/(\d+) publicaci/)[1])
        assert.equal(await cards.count(), Math.min(5, total))
        assert.equal(await jump.count(), total > 5 ? 1 : 0)
        assert.equal(await pager.count(), total > 5 ? 1 : 0)
        for (const card of await cards.all()) {
          assert.match(await card.locator('.meta').textContent(), /^Empresa · /)
          const source = card.getByRole('link')
          assert((await source.innerText()).trim())
          assert.match(await source.getAttribute('href'), /^https:\/\//)
        }
        assert(await company.evaluate((e) => e === document.activeElement))
        assert.equal(
          await p.locator('main').evaluate((e) => e.getAnimations().length),
          0,
        )
        await p.emulateMedia({ reducedMotion: 'reduce' })
      }
    }
    // Simula un origen externo sin conexión. La ficha y un enlace alternativo siguen disponibles.
    await p.route(
      /^https:\/\/(?:chile\.angloamerican|www\.timining|consejominero|www\.enel|i0\.wp)\./,
      (route) => route.abort(),
    )
    await nav('Cronología')
    const archive = p.locator('.eventIndex')
    await archive.getByText('Todos los hitos').waitFor()
    const progress = p.locator('.storyProgress span')
    const total = Number((await progress.innerText()).split(' de ')[1])
    const pager = archive.getByRole('navigation', { name: 'Páginas de hitos' })
    const pages = Math.ceil(total / 10)
    const goPage = async (n) => {
      const current = () => pager.locator('a[aria-current=page]')
      if (Number(await current().innerText()) === n) return
      while (
        !(await pager.getByLabel('Página ' + n, { exact: true }).isVisible())
      ) {
        const older = Number(await current().innerText()) > n
        const target = Number(await current().innerText()) + (older ? -1 : 1)
        await pager
          .getByLabel(older ? 'Página anterior' : 'Página siguiente')
          .press('Enter')
        await pager
          .locator('[aria-current=page][aria-label="Página ' + target + '"]')
          .waitFor()
      }
      await pager.getByLabel('Página ' + n, { exact: true }).press('Enter')
      await pager
        .locator('[aria-current=page][aria-label="Página ' + n + '"]')
        .waitFor()
      assert.equal(new URL(p.url()).searchParams.get('pagina'), String(n))
    }
    const atStep = async (date, expected) => {
      await p.locator('.story time').filter({ hasText: date }).waitFor()
      await p.locator('.storyControls[aria-busy="false"]').waitFor()
      const activeRow = archive.locator('.eventLink[aria-current=step]')
      const index = Number(
        (await activeRow.locator('strong').innerText()).split(' ')[1],
      )
      if (expected) assert.equal(index, expected)
      const current = Math.ceil(index / 10)
      const end = Math.min(current * 10, total)
      assert.equal(
        Number(await pager.locator('[aria-current]').innerText()),
        current,
      )
      assert.deepEqual(
        await archive.locator('.eventLink strong').allTextContents(),
        Array.from(
          { length: end - (current - 1) * 10 },
          (_, i) => 'Hito ' + (end - i),
        ),
      )
      assert.equal(await progress.innerText(), 'Hito ' + index + ' de ' + total)
      assert.equal(await activeRow.locator('time').innerText(), date)
      assert.equal(
        await activeRow.locator('b').textContent(),
        await p.locator('.historyTitle').textContent(),
      )
      assert.equal(await btn('Hito anterior').isDisabled(), index === 1)
      assert.equal(await btn('Hito siguiente').isDisabled(), index === total)
      const portraits = await p
        .locator('.presidents button')
        .evaluateAll((nodes) =>
          nodes.map((node) => ({
            active: node.getAttribute('aria-pressed') === 'true',
            width: node.querySelector('.portrait').getBoundingClientRect()
              .width,
            x: node.getBoundingClientRect().x,
          })),
        )
      assert.equal(portraits.filter((p) => p.active).length, 1)
      const active = portraits.find((p) => p.active)
      assert(
        portraits.every(
          (item, i) =>
            (item.active || item.width < active.width * 0.85) &&
            (!i || item.x > portraits[i - 1].x),
        ),
      )
      return portraits
    }
    // La ficha más reciente debe coincidir con la primera fecha del índice.
    const latestDate = await archive.locator('.eventLink time').first().innerText()
    await atStep(latestDate, total)
    await btn('Hito anterior').press('Enter')
    await progress.getByText('Hito ' + (total - 1) + ' de ' + total).waitFor()
    await btn('Hito siguiente').press('Enter')
    await progress.getByText('Hito ' + total + ' de ' + total).waitFor()
    await goPage(1)
    await archive.getByText('30 may 2000').click()
    const firstPositions = await atStep('30 may 2000', 1)
    await shot('historia')
    await btn(/Michelle Bachelet/).click()
    await atStep('26 nov 2007')
    assert.match(await p.locator('.company').innerText(), /Lorenzo Menéndez/)
    await p.keyboard.press('ArrowRight')
    await atStep('19 jul 2019')
    await p.getByText('Ver retrato de Juan Carlos Román').waitFor()
    assert.equal(await p.locator('.portraitFrame').innerText(), 'JCR')
    assert.equal(await p.locator('.company a[href*="timining.com"]').count(), 1)
    assert.equal(await btn(/Crédito/).count(), 0)
    await archive.getByText('20 dic 2024').click()
    await atStep('20 dic 2024')
    await p.getByText('Gobierno de Gabriel Boric').waitFor()
    assert.deepEqual(await p.locator('.charges dt').allTextContents(), [
      'Gravísimo',
      'Grave',
      'Grave',
      'Leve',
    ])
    await p.locator('.story a[href$="/Sancionatorio/Ficha/3981"]').waitFor()
    assert.equal(await p.locator('.mapEvent[aria-pressed=true]').count(), 0)
    await btn('Hito siguiente').click()
    await atStep('2 jun 2025')
    await p.locator('.story a[href$="/if_61.pdf#page=2"]').waitFor()
    await archive.getByText('26 sep 2025').click()
    await atStep('26 sep 2025')
    await p.getByText('Gobierno de Gabriel Boric').waitFor()
    await p.locator('.story a[href$="/if_61.pdf#page=9"]').waitFor()
    await p.locator('.story a[href$="/if_61.pdf#page=18"]').waitFor()
    if (width === 390) await audit('antecedentes-dga')
    await btn('Ir al hito de San Francisco').click()
    await atStep('7 dic 2026')
    await btn(/José Antonio Kast/).click()
    const lastPositions = await atStep(latestDate, total)
    assert(lastPositions[2].x < firstPositions[2].x)
    await goPage(1)
    await archive.getByText('12 mar 2026').click()
    await atStep('12 mar 2026')
    await btn('Hito siguiente').click()
    await atStep('25 nov 2026', 11)
    await p.goBack()
    await atStep('12 mar 2026', 10)
    await p.goForward()
    await atStep('25 nov 2026', 11)
    assert.match(await p.locator('.company').innerText(), /Arman Singh Barha/)
    await btn('Ir al hito de Los Almendros').click()
    await atStep('17 dic 2026')
    await p
      .locator('.story a[href*="423"]')
      .or(p.locator('.story a[href*="nsca"]'))
      .first()
      .waitFor()
    await archive.getByText(/Salud anuncia la alerta/).click()
    await atStep('19 dic 2026')
    await goPage(3)
    await archive.getByText('20 dic 2026').click()
    await atStep('20 dic 2026')
    assert.match(await p.locator('.company').innerText(), /Carla Carreño Ramos/)
    await btn('Hito siguiente').click()
    await atStep('21 dic 2026')
    await shot('kst')
    await archive.getByText(/El CDE anuncia/).click()
    await atStep('22 dic 2026')
    assert.match(
      await p.locator('.story').innerText(),
      /Cuarto Juzgado de Garantía/,
    )
    if (width === 390) await audit('cronologia')
    await goPage(pages)
    await atStep(latestDate, total)
    await btn('Ir al derrame de 2026').click()
    await atStep('25 nov 2026')
    await btn('Ver los tres cargos').click()
    await atStep('17 dic 2026')
    assert.deepEqual(await p.locator('.charges dt').allTextContents(), [
      'Grave',
      'Gravísimo',
      'Leve',
    ])
    assert.match(
      await p.locator('.story .scope').innerText(),
      /sin sanción definitiva/,
    )
    assert.equal(
      await p.locator('.story a[href$="/Sancionatorio/Ficha/4797"]').count(),
      1,
    )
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
      await atStep('17 dic 2026')
      await p.goForward()
      await p.locator('#email').waitFor()
      assert.equal(
        await p.evaluate(() => window.navigationProbe),
        'same-document',
      )
    }
    if (width === 390) await audit('contacto')
    await p.route(/\/(aportes\.html|api\/aportes)$/, async (r) => {
      const body = new URLSearchParams(r.request().postData())
      assert.equal(body.get('form-name'), 'aportes')
      assert.equal(body.get('email'), 'prueba@example.org')
      assert(body.get('mensaje').includes('simulado'))
      await r.fulfill(
        r.request().url().endsWith('/api/aportes')
          ? { status: 201, json: { received: true } }
          : { status: 200, body: 'Gracias' },
      )
    })
    await p.locator('#email').fill('prueba@example.org')
    await p.locator('#mensaje').fill('Prueba local con envío simulado')
    if (process.env.PAGES_TEST && width === 390) {
      // A 200 without an acknowledgement must leave the form ready to retry.
      await p.route(
        '**/api/aportes',
        (r) => r.fulfill({ status: 200, json: { received: false } }),
        { times: 1 },
      )
      await btn('Enviar aporte').click()
      await p.getByText('No pudimos confirmar el envío.').waitFor()
      assert.equal(await p.locator('#email').inputValue(), 'prueba@example.org')
      assert.equal(
        await p.locator('#mensaje').inputValue(),
        'Prueba local con envío simulado',
      )
    }
    await btn('Enviar aporte').click()
    await p.getByText('Recibimos tu aporte').waitFor()
    assert.equal(await p.locator('#mensaje').inputValue(), '')
    await nav('Inicio')
    await p.locator('.heroNumber').waitFor()
    if (width === 390 || width === 1440) {
      const hero = p.locator('.hero')
      const countAnimations = () =>
        hero.evaluate((el) => el.getAnimations({ subtree: true }).length)
      assert.equal(await countAnimations(), 0)
      await hero.evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
      const position = await p.locator('.weekPlot').boundingBox()
      // En equipos con renderizado por software la animación puede terminar
      // entre las dos llamadas a Chrome. Conservar el primer cuadro para medirlo.
      const pause = await p.addStyleTag({
        content: '.hero * { animation-play-state: paused !important }',
      })
      await p.emulateMedia({ reducedMotion: 'no-preference' })
      const entry = await hero.evaluate(async (el, pause) => {
        const reading = el.querySelector('.heroReading')
        const start = Number(getComputedStyle(reading).opacity)
        const items = el.getAnimations({ subtree: true })
        const points = items.filter((a) => a.animationName === 'risePoint')
        for (const a of points) a.currentTime = 0
        const onAxis = points.every((a) => {
          const dot = a.effect.target
          const box = dot.getBoundingClientRect()
          const base = dot.parentElement.getBoundingClientRect().bottom
          return Math.abs(box.top + box.height / 2 - base) < 1
        })
        const durations = items.map((a) => a.effect.getComputedTiming().endTime)
        pause.remove()
        if (durations.every(Number.isFinite))
          await Promise.all(items.map((a) => a.finished))
        const trace = items.some((a) => a.animationName === 'riseTrace')
        return { start, durations, onAxis, points: points.length, trace }
      }, pause)
      assert(entry.start >= 0.8)
      assert(entry.trace)
      assert(entry.onAxis)
      assert.equal(entry.points, await hero.locator('.weekGuide i').count())
      assert(entry.durations.length && entry.durations.every(Number.isFinite))
      assert.equal(await countAnimations(), 0)
      assert.deepEqual(await p.locator('.weekPlot').boundingBox(), position)
      await overflow('portada animada')
    }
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
    r.fulfill({
      path: process.env.PAGES_TEST
        ? '.pages/public/index.html'
        : 'dist/index.html',
      contentType: 'text/html',
    }),
  )
  await p.goto(new URL('prueba-carga', base).href, {
    waitUntil: 'domcontentloaded',
  })
  await p.locator('[data-slot=skeleton]').first().waitFor()
  await p.locator('.heroNumber').waitFor()
  state = 'empty'
  await p.reload()
  await p.getByText(/Sin mediciones/).waitFor()
  state = 'fail'
  await p.reload()
  await p.getByText(/No pudimos cargar/).waitFor()
  state = 'ok'
  await p.getByText('Reintentar').click()
  await p.locator('.heroNumber').waitFor()
  console.log('Estados OK')
  if (process.env.PAGES_TEST) {
    // El SVG y el PNG se rasterizan fuera del árbol que hereda las variables.
    // Probar los píxeles de la marca además de los colores declarados.
    // Tomar el color final del control una vez que termine la transición.
    const settle = (control) =>
      control.evaluate(async (el) => {
        await Promise.all(el.getAnimations().map((a) => a.finished))
      })
    const marks = new Set()
    const accents = ['carbon', 'nord', 'petroleo', 'grafito', 'rojo']
    const palettes = [
      'fiordo',
      'cordillera',
      'arcilla',
      'bosque',
      'faro',
      'pizarra',
      'malva',
      'marea',
      ...accents,
    ]
    for (const palette of palettes) {
      await p.evaluate((name) => {
        document.documentElement.dataset.paleta = name
      }, palette)
      for (const dark of [true, false]) {
        const toggle = p.getByRole('switch')
        if ((await toggle.isChecked()) !== dark) await toggle.press('Space')
        await p.locator(dark ? 'html.dark' : 'html:not(.dark)').waitFor()
        const button = p.locator('.heroActions .share')
        await p.mouse.move(0, 0)
        await settle(button)
        await checkContrast(button)
        await button.click()
        const colors = await p
          .locator('img.sharePreview')
          .evaluate(async (img) => {
            const mark = document.querySelector('.brand img')
            await Promise.all([mark.decode(), img.decode()])
            const ctx = new OffscreenCanvas(1080, 1350).getContext('2d')
            const pixel = (x, y) => [...ctx.getImageData(x, y, 1, 1).data]
            ctx.drawImage(img, 0, 0)
            const poster = pixel(80, 89)
            ctx.drawImage(mark, 0, 0, 96, 96)
            const header = pixel(30, 62)
            const theme = getComputedStyle(document.documentElement)
            const rgba = (color) => {
              ctx.fillStyle = color
              ctx.fillRect(0, 0, 1, 1)
              return pixel(0, 0)
            }
            const token = (name) => rgba(theme.getPropertyValue(name))
            const bar = getComputedStyle(document.querySelector('.siteHeader'))
            const action = getComputedStyle(
              document.querySelector('.heroActions .share'),
            )
            const curve = getComputedStyle(
              document.querySelector('.weekPlot > svg'),
            )
            return {
              header,
              poster,
              logo: token('--logo-fill'),
              bar: rgba(bar.backgroundColor),
              action: rgba(action.backgroundColor),
              curve: rgba(curve.color),
              expectedAction: token('--action'),
              first: token('--chart-first'),
              second: token('--chart-second'),
              panel: token('--chart-bg'),
              icon: mark.src === document.querySelector('link[rel=icon]').href,
              highlight: theme.getPropertyValue('--highlight').trim(),
              share: theme.getPropertyValue('--share-highlight').trim(),
            }
          })
        assert.deepEqual(colors.header, colors.logo)
        assert.deepEqual(colors.poster, colors.logo)
        assertContrast(colors.logo, colors.bar, palette + ' · logo')
        assert(colors.icon)
        assert.equal(colors.highlight, colors.share)
        assert.deepEqual(colors.action, colors.expectedAction)
        assert.deepEqual(colors.curve, colors.first)
        if (accents.includes(palette)) {
          assert.notDeepEqual(colors.action, colors.first)
        }
        assert.notDeepEqual(colors.first, colors.second)
        assertContrast(
          colors.first,
          colors.panel,
          palette + ' · serie principal',
        )
        assertContrast(colors.second, colors.panel, palette + ' · comparación')
        marks.add(colors.header.join())
        await p.keyboard.press('Escape')
        await p.locator('.share:focus').waitFor()
      }
    }
    assert.equal(marks.size, palettes.length * 2)
    // El botón de ubicación usa un fondo distinto al de Compartir.
    await p.goto(new URL('zona', base).href)
    const locate = p.locator('.locate')
    for (const name of accents) {
      await p.evaluate((palette) => {
        document.documentElement.classList.add('dark')
        document.documentElement.dataset.paleta = palette
      }, name)
      await settle(locate)
      await checkContrast(locate)
    }
    console.log('Paletas, marca y descarga OK')
    await checkSearch(base, browser)
  }
}

async function checkSections(target) {
  await checkBasin(base, target)
  await checkAdverse(base, target)
  await checkShortcuts(base, target)
  await checkAtlas(base, target)
  await checkRivers(base, target)
  await checkSeries(base, target)
  await checkBronces(base, target)
  await checkLawGuide(base, target)
  await checkInsights(base, target)
  await checkBibliography(base, target)
}

try {
  if (process.env.PAGES_TEST && process.env.QA_PARALLEL === '1') {
    // Dos instancias de Chrome para que el foco, el teclado y las descargas
    // de las secciones no interfieran con las pruebas de la portada y el buscador.
    const sections = await chromium.launch(options)
    try {
      await Promise.all([checkInterface(), checkSections(sections)])
    } finally {
      await sections.close()
    }
  } else {
    await checkInterface()
    if (process.env.PAGES_TEST) await checkSections(browser)
  }
} finally {
  await browser.close()
  await writeFile(
    qa + '/validation.json',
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
