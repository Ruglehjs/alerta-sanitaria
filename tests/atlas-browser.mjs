import assert from 'node:assert/strict'
import cases from '../src/rios/casos.json' with { type: 'json' }

async function layout(page) {
  const tags = page.locator('.atlasTag')
  await tags.first().waitFor()
  const names = await tags.evaluateAll((links) =>
    links.map((a) => a.dataset.label),
  )
  assert.deepEqual(names.sort(), ['mapocho', ...cases.map((c) => c.id)].sort())
  const problems = await page.locator('.atlasViewport').evaluate((viewport) => {
    const map = viewport.getBoundingClientRect()
    const boxes = [
      ...viewport.querySelectorAll('.atlasTag, .atlasTools, .atlasPause'),
    ]
      .map((el) => ({
        name: el.textContent,
        ...el.getBoundingClientRect().toJSON(),
      }))
      .filter((box) => box.height)
    return boxes
      .filter(
        (a, i) =>
          a.left < map.left - 1 ||
          a.right > map.right + 1 ||
          a.top < map.top ||
          a.bottom > map.bottom ||
          boxes
            .slice(i + 1)
            .some(
              (b) =>
                a.left < b.right &&
                a.right > b.left &&
                a.top < b.bottom &&
                a.bottom > b.top,
            ),
      )
      .map((a) => a.name)
  })
  assert.deepEqual(problems, [], 'Rótulos recortados o superpuestos')
}

async function onCourse(map, id, fraction) {
  return map.locator('#course-' + id).evaluate((path, position) => {
    const matrix = path.ownerSVGElement
      .querySelector('.atlasStreams')
      .getScreenCTM()
    const { x, y } = path
      .getPointAtLength(path.getTotalLength() * position)
      .matrixTransform(matrix)
    const link = path.ownerDocument.elementFromPoint(x, y)?.closest('a')
    return { x, y, href: link?.getAttribute('href') }
  }, fraction)
}

async function checkSelection(map) {
  const { diameter, stroke, hit } = await map
    .locator('.atlasMap')
    .evaluate((svg) => {
      const width = (el) =>
        parseFloat(
          el.ownerDocument.defaultView.getComputedStyle(el).strokeWidth,
        )
      return {
        // El antiguo degradado ocupaba cientos de píxeles al acercar el mapa.
        diameter: Math.max(
          ...Array.from(svg.querySelectorAll('ellipse, circle'), (el) => {
            const { width, height } = el.getBoundingClientRect()
            return Math.max(width, height)
          }),
        ),
        stroke: Math.max(
          ...Array.from(
            svg.querySelectorAll('[data-stream][data-active=true] use'),
            width,
          ),
        ),
        hit: width(svg.querySelector('.atlasHit')),
      }
    })
  assert(
    diameter >= 10 && diameter <= 14,
    'Halo del marcador de ' + diameter + ' px',
  )
  assert(stroke > 0 && stroke <= 8, 'Halo del cauce de ' + stroke + ' px')
  assert(hit >= 15, 'El área de toque se redujo')
}

// Un tap completo puede ocultar la lupa antes de que la prueba la detecte.
// Mantener el dedo sobre el marcador y cancelar sin navegar.
async function pressMarker(page, map) {
  const marker = map.locator('.atlasLines a[href="/rios/choapa"] circle')
  await marker.scrollIntoViewIfNeeded()
  const { x, y, width, height } = await marker.boundingBox()
  const session = await page.context().newCDPSession(page)
  try {
    await marker.evaluate((point) => {
      point.addEventListener(
        'pointerdown',
        (e) => {
          point.dataset.pressed = e.pointerType
        },
        { once: true },
      )
    })
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: x + width / 2, y: y + height / 2 }],
    })
    await map.locator('circle[data-pressed=touch]').waitFor()
    await page.evaluate(
      () =>
        new Promise((done) => {
          globalThis.requestAnimationFrame(() =>
            globalThis.requestAnimationFrame(() => done()),
          )
        }),
    )
    assert.equal(await map.locator('.atlasDetail').isVisible(), false)
  } finally {
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchCancel',
      touchPoints: [],
    })
    await session.detach()
  }
}

async function pinch(page) {
  const viewport = page.locator('.atlasViewport')
  const { x, y, width, height } = await viewport.boundingBox()
  const session = await page.context().newCDPSession(page)
  // El protocolo confirma el envío incluso si el navegador aún está
  // procesando el gesto. Esperar al último dedo antes de iniciar otro toque.
  await viewport.evaluate((map) => {
    function end(e) {
      if (e.touches.length) return
      map.removeEventListener('touchend', end)
      map.removeEventListener('touchcancel', end)
      map.dataset.gestureEnd = e.type
      map.dataset.releasedAt = String(e.timeStamp)
    }
    map.addEventListener('touchend', end)
    map.addEventListener('touchcancel', end)
  })
  const input = (type, offset) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: offset
        ? [-offset, offset].map((d, id) => ({
            id,
            x: x + width / 2 + d,
            y: y + height / 2,
          }))
        : [],
    })
  try {
    await input('touchStart', 40)
    await input('touchMove', 70)
    await input('touchMove', 110)
    await page.locator('.atlasViewport[data-dragging=true]').waitFor()
    await input('touchEnd')
    await page
      .locator(
        '.atlasViewport[data-gesture-end][data-zoomed=true][data-dragging=false]',
      )
      .waitFor()
    assert.equal(await viewport.getAttribute('data-gesture-end'), 'touchend')
    // Simular dos gestos independientes. Chromium puede interpretar el toque
    // inmediato como el fin de la inercia del anterior y omitir su clic.
    // Medir desde que se levantó el último dedo, fuera de la ventana de 400 ms
    // de GestureConfiguration, sin reintentar el toque si falla.
    await page.waitForFunction(() => {
      const map = globalThis.document.querySelector(
        '.atlasViewport[data-dragging=false][data-zoomed=true]',
      )
      return (
        map &&
        globalThis.performance.now() - Number(map.dataset.releasedAt) >= 450
      )
    })
  } finally {
    await session.detach()
  }
}

export async function checkAtlas(base, browser) {
  for (const touch of [false, true]) {
    const page = await browser.newPage({
      viewport: touch
        ? { width: 390, height: 844 }
        : { width: 1440, height: 900 },
      hasTouch: touch,
      isMobile: touch,
      locale: 'es-CL',
      reducedMotion: touch ? 'reduce' : 'no-preference',
    })
    page.setDefaultTimeout(7000)
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    let documents = 0
    page.on('request', (r) => {
      if (r.resourceType() === 'document') documents++
    })
    const url = (path) => new URL(path, base).href
    const map = page.locator('main[data-ready=true] .atlasViewport')
    const transform = () =>
      map.locator('.atlasMap>g').first().getAttribute('transform')
    const button = (name) => page.getByRole('button', { name, exact: true })
    try {
      await page.goto(url('/rios'))
      await map.waitFor()
      await page.evaluate(() => globalThis.document.fonts.ready)
      await layout(page)
      const before = await transform()
      // El toque puede terminar antes de que Chrome despache el clic.
      // Comprobar el encuadre exacto, igual que al volver con el teclado.
      const waitForOverview = () =>
        page.waitForFunction(
          (t) =>
            globalThis.document
              .querySelector('.atlasMap>g')
              ?.getAttribute('transform') === t,
          before,
        )
      if (touch) {
        const theme = page.getByRole('switch')
        const wasDark = await theme.isChecked()
        await theme.tap()
        await page.getByRole('switch', { checked: !wasDark }).waitFor()
        assert.equal(await page.locator('.atlasPause').isVisible(), false)
        assert.equal(
          await page.locator('.atlasFlow').first().isVisible(),
          false,
        )
        await pressMarker(page, map)
        await pinch(page)
        assert.notEqual(await transform(), before)
        const reset = button('Restablecer mapa')
        await reset.evaluate((button) => {
          button.addEventListener(
            'pointerdown',
            (event) => {
              button.dataset.pointer = event.pointerType
            },
            { once: true },
          )
          button.addEventListener('click', () => {
            button.dataset.clicked = String(
              Number(button.dataset.clicked ?? 0) + 1,
            )
          })
        })
        await reset.tap()
        await map.locator('button[data-pointer=touch]').waitFor()
        await map.locator('button[data-clicked="1"]').waitFor()
        await waitForOverview()
        assert.equal(await reset.getAttribute('data-clicked'), '1')
        await button('Centrar el mapa en el Río Mapocho').tap()
        await map.locator('[data-label=mapocho][data-active=true]').waitFor()
        await map.locator('[data-stream=mapocho] .atlasArrow').waitFor()
        await checkSelection(map)
        const close = await transform()
        assert.notEqual(close, before)
        await map.locator('[data-label=mapocho]').tap()
        await page.waitForURL(url('/'))
        await page.locator('.heroTitle').waitFor()
        await page.goBack()
        await map.locator('[data-label=mapocho]:focus').waitFor()
        assert.equal(await transform(), close)
      } else {
        const flow = map.locator('[data-stream=loa] .atlasFlow')
        const state = () =>
          flow.evaluate(
            (el) =>
              el.ownerDocument.defaultView.getComputedStyle(el)
                .animationPlayState,
          )
        await map.locator('.atlasMap').waitFor()
        await page.locator('[data-flowing=true]').waitFor()
        assert.equal(await state(), 'running')
        await button('Pausar flujo').click()
        assert.equal(await state(), 'paused')
        await map.locator('[data-stream=loa] .atlasArrow').waitFor()
        await button('Reanudar flujo').click()
        const locate = button('Centrar el mapa en el Río Choapa')
        await locate.focus()
        await locate.hover()
        await map.locator('.atlasDetail').waitFor()
        await page.mouse.down()
        assert.equal(await map.locator('.atlasDetail').isVisible(), false)
        await page.mouse.up()
        await page.locator('.atlasViewport[data-zoomed=true]').waitFor()
        await button('Restablecer mapa').click()
        await waitForOverview()
        await map.focus()
        await page.keyboard.press('+')
        await page.locator('.atlasViewport[data-zoomed=true]').waitFor()
        await page.keyboard.press('Home')
        await waitForOverview()
        const loa = map.locator('[data-label=loa]')
        await loa.focus()
        await map.locator('.atlasDetail').waitFor()
        await loa.locator('span').evaluate((el) => {
          const style = el.ownerDocument.defaultView.getComputedStyle(el)
          if (
            style.outlineStyle === 'none' ||
            parseFloat(style.outlineWidth) < 2
          )
            throw Error('Falta el foco de teclado del rótulo')
        })
        await page.locator('li[data-active=true] [data-entry=loa]').waitFor()
        await page.keyboard.press('Enter')
        await page.locator('.country[data-opening=true]').waitFor()
        await page.keyboard.press('Escape')
        await page.locator('.country[data-opening=false]').waitFor()
        assert.equal(page.url(), url('/rios'))
        assert.equal(await transform(), before)

        // Las áreas de toque del Maipo y del Blanco se solapan con estos cauces.
        assert.equal((await onCourse(map, 'mapocho', 0.88)).href, '/')
        assert.equal(
          (await onCourse(map, 'aconcagua', 0.075)).href,
          '/rios/aconcagua',
        )
        const { x, y } = await onCourse(map, 'choapa', 0.4)
        await page.mouse.move(x, y)
        await map.locator('[data-label=choapa][data-active=true]').waitFor()
        await map.locator('.atlasDetail').waitFor()
        await page.mouse.down()
        assert.equal(
          await map.locator('.atlasDetail').isVisible(),
          false,
          'La lupa se superpone al pulsar un punto',
        )
        assert.equal(
          await map
            .locator('.atlasMap a:focus:not(:focus-visible)')
            .evaluateAll((links) =>
              links.some(
                (link) =>
                  link.ownerDocument.defaultView.getComputedStyle(link)
                    .outlineStyle !== 'none',
              ),
            ),
          false,
          'El clic dibuja un recuadro sobre el cauce',
        )
        await page.mouse.up()
        await page
          .locator('.country[data-opening=true] [data-zoomed=true]')
          .waitFor()
        await checkSelection(map)
        await page.waitForURL(url('/rios/choapa'))
        await page
          .locator(':root:not([data-atlas-transition]) main:focus .heroTitle')
          .waitFor()
        await page.goBack()
        await map.locator('[data-label=choapa]:focus').waitFor()
        assert.equal(await transform(), before)
      }
      assert.equal(
        documents,
        1,
        'La entrada y la vuelta deben conservar el documento',
      )
      assert.deepEqual(errors, [])
    } finally {
      await page.close()
    }
  }
  // Los estilos del mapa deben llegar junto al HTML, incluso si el paquete
  // de JavaScript tarda en cargar o se pierde la conexión.
  const plain = await browser.newPage({
    javaScriptEnabled: false,
    viewport: { width: 1280, height: 880 },
  })
  try {
    await plain.goto(new URL('/rios', base).href)
    await layout(plain)
    const map = await plain.locator('.atlasViewport').boundingBox()
    assert(map.height < 880 && map.width < 800)
    await plain.locator('[data-label=loa]').click()
    await plain.waitForURL(new URL('/rios/loa', base).href)
  } finally {
    await plain.close()
  }
  console.log('Mapa de ríos · flujo, zoom, selección y vuelta OK')
}
