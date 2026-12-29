import assert from 'node:assert/strict'
import AxeBuilder from '@axe-core/playwright'
import cameras from '../src/recorrido/encuadres.json' with { type: 'json' }

const ids = Object.keys(cameras)
const canvas =
  '.landscape[data-state=ready] canvas[data-detail=true][data-streams=true]'
const stage = '.journeyStage'
const stop = (name) => stage + '[data-position="' + name + '"]'

async function open(browser, width, height, theme, motion = false) {
  const touch = width < 1024
  const context = await browser.newContext({
    viewport: { width, height },
    isMobile: touch,
    hasTouch: touch,
    deviceScaleFactor: 1,
    locale: 'es-CL',
    timezoneId: 'America/Santiago',
    reducedMotion: motion ? 'no-preference' : 'reduce',
  })
  const page = await context.newPage()
  page.setDefaultTimeout(12000)
  await page.addInitScript((name) => {
    globalThis.localStorage.setItem('tema', name)
    Object.defineProperty(globalThis.navigator, 'share', {
      configurable: true,
      value: (item) => {
        globalThis.copiedPlace = item.url
        return Promise.resolve()
      },
    })
  }, theme)
  return page
}

async function visit(page, base, name = 'bronces') {
  await page.goto(
    new URL(name === 'bronces' ? '/' : '/#recorrido/' + name, base).href,
  )
  await page.locator(stop(name)).waitFor()
  await page.evaluate(() => globalThis.document.fonts.ready)
}

async function inspect(page, name) {
  await page.locator(stop(name)).waitFor()
  const layout = await page.locator(stage).evaluate((section) => {
    const rect = (el) => el.getBoundingClientRect()
    const buttons = [
      ...section.querySelectorAll(
        '.tourFloor button,.tourFloor a,.tourTop a,.tourTop button,.tourTop select,.currentControl',
      ),
    ]
    const story = section.querySelector('.tourStory')
    const words = rect(story)
    const bar = rect(section.querySelector('.tourTop'))
    const controls = rect(section.querySelector('.tourFloor'))
    const collides = (r) =>
      r.left < words.right - 1 &&
      r.right > words.left + 1 &&
      r.top < words.bottom - 1 &&
      r.bottom > words.top + 1
    return {
      overflow:
        globalThis.document.documentElement.scrollWidth - globalThis.innerWidth,
      buttons: buttons
        .filter((el) => {
          const r = rect(el)
          return (
            r.width < 43 ||
            r.height < 43 ||
            r.left < -1 ||
            r.right > globalThis.innerWidth + 1 ||
            r.top < rect(section).top - 1 ||
            r.bottom > rect(section).bottom + 1
          )
        })
        .map((el) => el.outerHTML.slice(0, 125)),
      collision: collides(bar) || collides(controls),
      fits: story.scrollHeight <= story.clientHeight + 1,
    }
  })
  assert.deepEqual(
    layout,
    { overflow: 0, buttons: [], collision: false, fits: true },
    JSON.stringify([page.viewportSize(), name, layout]),
  )
}

async function responsive(base, browser, width, height, theme) {
  const page = await open(browser, width, height, theme)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const requests = []
  page.on('request', (r) => requests.push(new URL(r.url()).pathname))
  const select = page.locator('.choosePlace select')
  const next = page.locator('.tourNext')
  try {
    await visit(page, base)
    await page.locator(canvas).waitFor()
    assert.equal(await select.locator('option').count(), ids.length)
    assert.equal(
      await page.locator(stage).getAttribute('data-running'),
      'false',
    )
    assert.equal(await page.locator('.tourCredits,.currentMark').count(), 0)
    assert(
      !requests.some((path) =>
        /territorio\/(francisco|mapocho)-altitud/.test(path),
      ),
    )
    await inspect(page, 'bronces')
    await (width < 1024 ? next.tap() : next.press('Enter'))
    await page.locator(stop('confluencia')).waitFor()
    await page.getByRole('button', { name: 'Parada anterior' }).click()
    await page.locator(stop('bronces')).waitFor()
    for (const [index, id] of ids.entries()) {
      if (index > 0) await select.selectOption(String(index))
      await inspect(page, id)
      assert.equal(
        await page.locator('.journeyJump').getAttribute('href'),
        '#resultado-rio',
      )
      assert.equal(new URL(page.url()).hash, index ? '#recorrido/' + id : '')
      if (['muro', 'camara', 'neutralizacion'].includes(id)) {
        assert.equal(
          await page.locator(stage).getAttribute('data-alert'),
          'true',
        )
        assert.match(
          await page.locator('.tourDate').innerText(),
          id === 'neutralizacion' ? /3 dic 2026/ : /25 nov 2026/,
        )
      }
      if (
        ['san-francisco', 'paso-marchant', 'yerba-loca', 'mapocho'].includes(id)
      ) {
        assert.match(
          await page.locator('.tourReading').innerText(),
          /mg\/L[\s\S]+límite de riego/,
        )
        assert.match(await page.locator('.tourDate').innerText(), /\d{4}/)
      }
      if (
        ['perez-caldera', 'yerba-loca'].includes(id) &&
        (width === 390 || width === 320)
      ) {
        await page.locator(canvas).waitFor()
        await page.locator('.terrainPin:visible').nth(1).waitFor()
      }
      if (id === 'yerba-loca') {
        const choices = page.locator('.tourLinks button[aria-pressed]')
        await choices.nth(1).click()
        assert.equal(new URL(page.url()).hash, '#recorrido/yerba-loca/yl-asf')
        assert.match(await page.locator('.tourDate').innerText(), /Yerba Loca/)
        assert.equal(
          await page.locator('.sampleJump').getAttribute('href'),
          '/mediciones?estacion=YL-ASF',
        )
        await choices.first().click()
        assert.equal(new URL(page.url()).hash, '#recorrido/yerba-loca')
      }
    }
    await page.locator(canvas).waitFor()
    assert.equal(
      await page.locator('.sampleJump').getAttribute('href'),
      '/mediciones?estudio=siss',
    )
    if (width === 390 || width === 1440) {
      await select.selectOption('5')
      await page.locator(stop('neutralizacion')).waitFor()
      await page.getByRole('button', { name: 'Compartir este lugar' }).click()
      assert.equal(
        await page.evaluate(() => globalThis.copiedPlace),
        page.url(),
      )
      const explain = page.getByRole('button', { name: 'Ver antecedentes' })
      await explain.press('Enter')
      const dialog = page.getByRole('dialog')
      await dialog.waitFor()
      assert.match(await dialog.innerText(), /2 de diciembre/)
      const link = dialog.locator('a[href*="recorrido-en-3d"]')
      assert.equal(
        await link.getAttribute('href'),
        '/fuentes?seccion=recorrido-en-3d',
      )
      await page.keyboard.press('Escape')
      await page.locator('.tourLinks button:focus').waitFor()
      await page.locator('.tourExplore').click()
      await page.locator(stage + '[data-mode=libre]').waitFor()
      const needle = page.locator('.worldTools .north')
      const bearing = () =>
        needle.evaluate((e) => globalThis.getComputedStyle(e).transform)
      const before = await bearing()
      await page.keyboard.press('ArrowRight')
      assert.notEqual(await bearing(), before)
      await page.getByRole('button', { name: 'Restablecer vista' }).click()
      assert.equal(await bearing(), before)
      await page.keyboard.press('Escape')
      await page.locator('.tourExplore:focus').waitFor()
      await page.locator('.journeyJump').click()
      await page.waitForURL('**/#resultado-rio')
      await page
        .locator('.journeyStage[data-leaving]')
        .waitFor({ state: 'detached' })
      await page.waitForFunction(
        () =>
          globalThis.document
            .getElementById('resultado-rio')
            .getBoundingClientRect().y < 100,
      )
      await page.goBack()
      await page.locator(stop('neutralizacion')).waitFor()
      await page.reload()
      await page.locator(stop('neutralizacion')).waitFor()
      await page.locator(canvas).waitFor()
      await page.locator('.journeyJump').press('ArrowLeft')
      await page.locator(stop('camara')).waitFor()
      if (width === 390) {
        await page.setViewportSize({ width: 844, height: 390 })
        await inspect(page, 'camara')
        await page.setViewportSize({ width, height })
        await inspect(page, 'camara')
      }
      await select.selectOption('6')
      await page.locator(stop('san-francisco')).waitFor()
      await page.locator('.sampleJump').click()
      await page.waitForURL('**/mediciones?estacion=SF-VTO')
      await page.locator('.ex-reading').waitFor()
      await page.goBack()
      await page.locator(stop('san-francisco')).waitFor()
      const { violations } = await new AxeBuilder({ page })
        .include(stage)
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
      assert.deepEqual(
        violations.map((v) => [
          v.id,
          v.nodes.map((n) => [n.target, n.failureSummary]),
        ]),
        [],
      )
    }
    assert.deepEqual(errors, [])
  } finally {
    await page.context().close()
  }
}

// Muestrear lo que el navegador presenta. Una captura tras el primer cuadro
// de la animación debe contener terreno, corriente roja y corriente azul.
async function pixels(page) {
  const screenshot = await page.screenshot({
    clip: { x: 18, y: 151, width: 354, height: 270 },
  })
  return page.evaluate(async (image) => {
    const bitmap = await globalThis.createImageBitmap(
      await (await fetch('data:image/png;base64,' + image)).blob(),
    )
    const { width, height } = bitmap
    const ctx = new globalThis.OffscreenCanvas(width, height).getContext('2d')
    ctx.drawImage(bitmap, 0, 0)
    bitmap.close()
    const rgba = ctx.getImageData(0, 0, width, height).data
    let land = 0,
      red = 0,
      blue = 0,
      check = 1
    for (let i = 0; i < rgba.length; i += 4) {
      const r = rgba[i],
        g = rgba[i + 1],
        b = rgba[i + 2]
      if (Math.min(r, g, b) > 38) land++
      if (r > 120 && r > g * 1.65 && r > b * 1.6) red++
      if (b > 105 && g > r * 1.6 && b > r * 1.8) blue++
      check = (check * 31 + r * 17 + g * 7 + b) | 0
    }
    return { land, red, blue, check }
  }, screenshot.toString('base64'))
}

async function moving(base, browser) {
  const page = await open(browser, 390, 844, 'dark', true)
  try {
    await page.addInitScript(() => {
      const prototype = globalThis.WebGL2RenderingContext.prototype
      const draw = prototype.drawElements
      globalThis.frames = { land: 0, river: 0 }
      prototype.drawElements = function (...args) {
        if (this.canvas.closest('.landscape')) {
          if (args[1] > 320000) globalThis.frames.land++
          else globalThis.frames.river++
        }
        return draw.apply(this, args)
      }
    })
    await visit(page, base, 'neutralizacion')
    await page.locator(canvas).waitFor()
    await page.waitForTimeout(850)
    const frames = () => page.evaluate(() => globalThis.frames)
    const before = await frames()
    const first = await pixels(page)
    await page.waitForTimeout(250)
    const second = await pixels(page)
    for (const frame of [first, second]) {
      assert(
        frame.land > 50000 && frame.red > 400 && frame.blue > 400,
        JSON.stringify(frame),
      )
    }
    assert.notEqual(first.check, second.check)
    const after = await frames()
    assert(after.river > before.river)
    assert.equal(
      after.land,
      before.land,
      'La corriente debe reutilizar el relieve ya dibujado',
    )
    await page.getByRole('button', { name: 'Pausar la corriente' }).tap()
    await page.locator(stage + '[data-running=false]').waitFor()
    await page.waitForTimeout(220)
    const still = await frames()
    await page.waitForTimeout(210)
    assert.deepEqual(
      await frames(),
      still,
      'Pausar detiene los cuadros del motor sin ocultar el agua',
    )
    assert((await pixels(page)).red > 400)
    await page.evaluate(() => {
      const el = globalThis.document.querySelector('.guided')
      const step = (el.offsetHeight - el.firstElementChild.offsetHeight) / 11
      globalThis.scrollBy({ top: step, behavior: 'instant' })
    })
    await page.locator(stop('san-francisco')).waitFor()
    await page.waitForTimeout(580)
    assert(
      (await pixels(page)).red < 300,
      'El rojo de la descarga no sigue por todo el río',
    )
    await page.getByRole('button', { name: 'Animar la corriente' }).tap()
    await page.locator(stage + '[data-running=true]').waitFor()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.locator(stage + '[data-running=false]').waitFor()
  } finally {
    await page.context().close()
  }
}

// Seguir cuadros intermedios. Mirar solo la URL final no detectaría un corte
// brusco ni el destello de la última parada detrás del botón para saltar.
async function passage(base, browser) {
  const page = await open(browser, 390, 844, 'dark', true)
  const requests = []
  page.on('request', (r) => requests.push(new URL(r.url()).pathname))
  try {
    await visit(page, base)
    await page.locator(canvas).waitFor()
    assert.equal(await page.locator('.weekPlot[data-awaiting]').count(), 1)
    const frames = await page.evaluate(async () => {
      const scene = globalThis.document.querySelector('.journeyStage')
      const data = globalThis.document.getElementById('resultado-rio')
      const button = scene.querySelector('.journeyJump')
      button.click()
      const fade = scene.getAnimations()[0]
      const enter = data
        .getAnimations()
        .find((animation) =>
          animation.effect
            ?.getKeyframes()
            .some((frame) => frame.opacity === '0'),
        )
      if (!fade || !enter) return []
      // Inspeccionar los dos tramos incluso si el dispositivo pierde cuadros.
      const duration = fade.effect.getTiming().duration
      const samples = []
      for (const part of [0.2, 0.4, 0.6, 0.8]) {
        for (const animation of [fade, enter]) {
          animation.pause()
          animation.currentTime = duration * part
        }
        samples.push([
          Number(globalThis.getComputedStyle(scene).opacity),
          Number(globalThis.getComputedStyle(data).opacity),
          scene.dataset.position,
        ])
      }
      fade.play()
      enter.play()
      await fade.finished
      return samples
    })
    assert(
      frames.some(
        ([fade, appear]) => fade > 0 && fade < 1 && appear > 0 && appear < 1,
      ),
      'El atajo debe fundir la escena y la lectura',
    )
    assert(
      frames.every(([, , id]) => id === 'bronces'),
      'El botón no debe pasar por otras paradas',
    )
    await page.locator('#resultado-rio:focus').waitFor()
    await page.locator('.weekPlot:not([data-awaiting])').waitFor()
    const gap = await page
      .locator('#resultado-rio')
      .evaluate(
        (el) =>
          el.getBoundingClientRect().top -
          globalThis.document
            .querySelector('header.siteHeader')
            .getBoundingClientRect().bottom,
      )
    assert(Math.abs(gap) < 2)
    assert(
      !requests.some((path) =>
        /territorio\/(francisco|mapocho)-altitud/.test(path),
      ),
    )
    await page.goBack()
    await page.locator(stop('bronces') + ' select:focus').waitFor()
    await page.locator('.choosePlace select').selectOption('5')
    await page.locator(stop('neutralizacion')).waitFor()
    await page.locator(canvas).waitFor()
    const turn = (delta) =>
      page.evaluate(async (delta) => {
        const stage = globalThis.document.querySelector('.journeyStage')
        const step =
          (stage.parentElement.offsetHeight - stage.offsetHeight) / 11
        globalThis.scrollBy({
          top: delta === 1 ? step * 0.43 : delta,
          behavior: 'instant',
        })
        await new Promise((resolve) =>
          globalThis.requestAnimationFrame(() =>
            globalThis.requestAnimationFrame(resolve),
          ),
        )
        return parseFloat(
          stage
            .querySelector('.terrainTags')
            .style.getPropertyValue('--bearing'),
        )
      }, delta)
    const angle = await turn(1)
    await page.waitForTimeout(580)
    assert.equal(
      await turn(0),
      angle,
      'La vista se queda donde se detuvo el gesto',
    )
    const change = Math.abs(angle - (await turn(4)))
    assert(
      change > 0 && change < 1.2,
      'Un gesto corto debe continuar la misma curva',
    )
    await page.locator('.journeyJump').press('Enter')
    await page.locator('#resultado-rio:focus').waitFor()
    await page.goBack()
    await page
      .locator(stop('neutralizacion') + ':not([data-leaving])')
      .waitFor()
    // Abrir el enlace compartido a los datos no debe descargar la malla 3D.
    requests.length = 0
    await page.goto(new URL('/?metal=mn#resultado-rio', base).href)
    await page.locator('.guided .journeyStage').waitFor()
    await page.locator('.heroBackdrop').evaluate((el) => el.decode())
    await page.waitForTimeout(250)
    assert(!requests.some((path) => /territorio\/.*-altitud/.test(path)))
    assert.equal(await page.locator('.landscape[data-state=ready]').count(), 0)
    await page.evaluate(() =>
      globalThis.scrollTo({ top: 0, behavior: 'instant' }),
    )
    await page.locator(canvas).waitFor()
    await page.goto(new URL('/fuentes?seccion=recorrido-en-3d', base).href)
    const credit = page.locator('#fuente-recorrido-en-3d')
    await credit.waitFor()
    for (const source of ['OpenStreetMap', 'Copernicus']) {
      await page.getByText(source, { exact: false }).first().waitFor()
    }
    assert.equal(await page.locator('.journeyStage').count(), 0)
  } finally {
    await page.context().close()
  }
}

const modulePath =
  /\/(?:assets\/Journey-[^/]+\.js|src\/recorrido\/Journey\.tsx)(?:\?.*)?$/

// Ni el módulo ni los mapas están en caché. Detener la última capa permite
// observar el estado intermedio sin depender de la velocidad del equipo.
async function opening(base, browser, width, height, theme, motion) {
  const page = await open(browser, width, height, theme, motion)
  const code = Promise.withResolvers()
  const shade = Promise.withResolvers()
  const requests = []
  page.on('request', (r) => requests.push(new URL(r.url()).pathname))
  const geometry = () =>
    page.locator(stage).evaluate((el) => {
      const box = (node) => {
        const { x, y, width, height } = node.getBoundingClientRect()
        return [x, y, width, height].map(Math.round)
      }
      return {
        scroll: globalThis.scrollY,
        track: box(el.parentElement),
        scene: box(el),
        skip: box(el.querySelector('.journeyJump')),
        data: Math.round(
          globalThis.document
            .getElementById('resultado-rio')
            .getBoundingClientRect().top,
        ),
      }
    })
  try {
    await page.route(modulePath, async (route) => {
      await code.promise
      await route.fallback()
    })
    await page.route('**/territorio/sombras.webp', async (route) => {
      await shade.promise
      await route.fallback()
    })
    await page.goto(new URL('/', base).href, { waitUntil: 'domcontentloaded' })
    const jump = page.locator('.journeyJump')
    const logo = page.locator('.openingBrand svg')
    await page.locator('main[data-ready=true] .journeyCover').waitFor()
    await page.evaluate(() => globalThis.document.fonts.ready)
    await logo.waitFor()
    assert.equal(await logo.locator('title').textContent(), 'Alerta Sanitaria')
    const mark = await logo.boundingBox()
    const start = await geometry()
    assert.equal(start.scroll, 0)
    await jump.focus()
    const elevation = page.waitForResponse('**/territorio/bronces-altitud.webp')
    code.resolve()
    await elevation
    await page.locator(stop('bronces')).waitFor()
    await page.locator('.journeyJump:focus').waitFor()
    assert.deepEqual(await logo.boundingBox(), mark)
    assert.deepEqual(await geometry(), start)
    assert(await page.locator('.tourStory').isHidden())
    assert.equal(await page.locator(canvas).count(), 0)
    assert(!requests.some((path) => path.startsWith('/territorio/vistas/')))
    await page.evaluate(() => {
      globalThis.openingFrames = []
      const layer = globalThis.document.querySelector('.journeyOpening')
      function observe() {
        const { opacity, visibility } = globalThis.getComputedStyle(layer)
        globalThis.openingFrames.push(Number(opacity))
        if (visibility !== 'hidden') globalThis.requestAnimationFrame(observe)
      }
      observe()
    })
    shade.resolve()
    await page.locator(canvas).waitFor()
    await page.locator('.journeyOpening').waitFor({ state: 'hidden' })
    const frames = await page.evaluate(() => globalThis.openingFrames)
    assert.equal(
      frames.some((value) => value > 0 && value < 1),
      motion,
    )
    assert.deepEqual(await geometry(), start)
    assert(await page.locator(stop('bronces') + ' .tourStory').isVisible())
    assert.equal(new URL(page.url()).hash, '')
    if (motion) {
      // Una recarga a mitad del primer gesto conserva una URL sin parada.
      await page.evaluate(() =>
        globalThis.scrollBy({ top: 140, behavior: 'instant' }),
      )
      await page.waitForFunction(() => globalThis.scrollY === 140)
      await page.reload()
      await page.locator(canvas).waitFor()
      assert.deepEqual(await geometry(), start)
    }
  } finally {
    shade.resolve()
    code.resolve()
    await page.context().close()
  }
}

async function earlySkip(base, browser) {
  const page = await open(browser, 390, 844, 'dark', true)
  const gate = Promise.withResolvers()
  try {
    await page.route(modulePath, async (request) => {
      await gate.promise
      await request.continue()
    })
    await page.goto(new URL('/', base).href, { waitUntil: 'domcontentloaded' })
    const quick = page.locator(
      'main[data-ready=true] .journeyCover .journeyJump',
    )
    await quick.click()
    const reading = page.locator('#resultado-rio:focus')
    await reading.waitFor()
    await page
      .locator('.journeyCover[data-leaving]')
      .waitFor({ state: 'detached' })
    const top = async () =>
      Math.abs(
        (await reading.boundingBox()).y -
          (await page.locator('header.siteHeader').boundingBox()).height,
      )
    assert(
      (await top()) < 2,
      'Saltar mantiene el gráfico aunque el módulo 3D aún no llegue',
    )
    gate.resolve()
    await page.locator('.guided .journeyStage').waitFor()
    assert(
      (await top()) < 2,
      'Completar la carga no debe desplazar la medición',
    )
  } finally {
    gate.resolve()
    await page.context().close()
  }
}

async function recovery(base, browser) {
  const page = await open(browser, 390, 844, 'light')
  try {
    await page.route(
      '**/territorio/bronces-altitud.webp',
      (route) => route.abort(),
      { times: 1 },
    )
    await visit(page, base, 'muro')
    const poster = page.locator('.landscape[data-state=static] .posterCurrent')
    await poster.waitFor()
    await page.locator('.geoposter').evaluate((image) => image.decode())
    assert(await poster.locator('[data-course=disputada]').count())
    await page.route('**/territorio/cauces.json', (route) => route.abort(), {
      times: 1,
    })
    await page.getByRole('button', { name: /Reintentar 3D/ }).click()
    await poster.waitFor()
    await page.getByRole('button', { name: /Reintentar 3D/ }).click()
    await page.locator(canvas).waitFor()
    await page.locator('.tourExplore').click()
    await page
      .locator(canvas)
      .evaluate((el) =>
        el
          .getContext('webgl2')
          .getExtension('WEBGL_lose_context')
          .loseContext(),
      )
    await poster.waitFor()
    await page.locator(stage + '[data-mode=relato]').waitFor()
    await page.locator('.tourNext').click()
    await page.locator(stop('camara')).waitFor()
    await poster.waitFor()
    assert.match(
      await page.locator('.geoposter').getAttribute('src'),
      /camara.webp/,
    )
    await page.locator('.journeyJump').click()
    await page.locator('#resultado-rio .heroNumber').waitFor()
  } finally {
    await page.context().close()
  }
}

export async function checkBasin(base, browser) {
  for (const viewport of [
    [320, 568, 'light'],
    [390, 844, 'dark'],
    [568, 320, 'light'],
    [768, 1024, 'dark'],
    [1440, 900, 'light'],
  ]) {
    await responsive(base, browser, ...viewport)
  }
  await opening(base, browser, 390, 844, 'dark', true)
  await opening(base, browser, 1440, 900, 'light', false)
  await moving(base, browser)
  await passage(base, browser)
  await earlySkip(base, browser)
  await recovery(base, browser)
  console.log(
    'Recorrido 3D, movimiento, lectura, teclado, enlaces y recuperación OK',
  )
}
