import { chooseOnMap } from './river-navigation.mjs'
import assert from 'node:assert/strict'
import AxeBuilder from '@axe-core/playwright'
import records from '../src/aportes/antecedentes.json' with { type: 'json' }

async function checkArchiveRecord(page, base) {
  if (!records.length) return
  const record = records.find((item) => item.id === 'registro-agua')
  assert(record, 'Falta la ficha pública registro-agua')
  const path = base + 'aportes-ciudadanos/los-bronces'
  const url = path + '?antecedente=registro-agua'
  const main = page.locator('main[data-ready=true]')
  const title = main.getByRole('heading', { name: record.titulo, exact: true })
  await page.goto(url)
  await title.waitFor()
  await main.getByText(record.texto, { exact: true }).waitFor()
  await main.getByText(record.alcance, { exact: true }).waitFor()
  const sources = main.locator('.broncesSources li')
  assert.equal(await sources.count(), record.fuentes.length)
  for (const [i, { tipo, codigo, ubicacion }] of record.fuentes.entries()) {
    const source = sources.nth(i)
    assert.equal(
      await source.locator('strong').textContent(),
      tipo + ' ' + codigo,
    )
    assert.equal(await source.locator('p').textContent(), ubicacion)
  }
  assert(await main.evaluate((el) => el.scrollWidth <= el.clientWidth))

  await main.getByRole('button', { name: 'Compartir esta ficha' }).click()
  const dialog = page.getByRole('dialog', { name: 'Compartir esta ficha' })
  assert.equal(
    await dialog.getByLabel('Enlace de la selección').inputValue(),
    url,
  )
  await dialog.getByRole('button', { name: 'Copiar enlace' }).click()
  await dialog.getByText('Enlace copiado').waitFor()
  assert.equal(
    await page.evaluate(() => globalThis.navigator.clipboard.readText()),
    url,
  )
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  await main.getByRole('link', { name: 'Ver investigación' }).click()
  await main.locator('.broncesTopics').waitFor()
  assert.equal(page.url(), path)
  await page.goBack()
  await title.waitFor()
  assert.equal(page.url(), url)

  await page.goForward()
  const list = main.locator('details.broncesArchive')
  const summary = list.getByText('Otros antecedentes del archivo', {
    exact: true,
  })
  await summary.waitFor()
  assert.equal(await list.getAttribute('open'), null)
  await summary.press('Enter')
  const links = list.getByRole('link')
  await links.first().waitFor()
  assert.equal(await links.count(), records.length)
  assert(await main.evaluate((el) => el.scrollWidth <= el.clientWidth))
  const last = records.at(-1)
  await links.last().press('Enter')
  await main.getByRole('heading', { name: last.titulo, exact: true }).waitFor()
  assert.equal(page.url(), path + '?antecedente=' + last.id)
  assert.equal(await page.evaluate(() => globalThis.scrollY), 0)
  await page.goBack()
  await list.locator('summary:focus').waitFor()
  await links.first().waitFor()

  await page.goto(path + '?antecedente=sin-ficha-de-prueba')
  await main.getByText(/Esta ficha no está disponible/).waitFor()
  assert.doesNotMatch(await main.innerText(), /sin-ficha-de-prueba/)
  assert.equal(await main.locator('#finding-title, .broncesShare').count(), 0)
}

async function checkQuestions(chat, opening = false) {
  const group = chat.getByRole('group', {
    name: opening ? 'Preguntas para empezar' : 'Preguntas sugeridas',
    exact: true,
  })
  await group.waitFor()
  const buttons = group.getByRole('button')
  const texts = await buttons.allTextContents()
  assert.equal(texts.length, 3)
  assert.equal(new Set(texts).size, 3)
  assert(texts.every((text) => text.trim() && text.length <= 140))
  assert.equal(await chat.locator('.askPast .askExamples').count(), 0)
  if (opening) assert.equal(await chat.locator('.askPast').count(), 0)
  else {
    assert.equal(
      await chat.locator('.askCurrent .askExamples button').count(),
      3,
    )
    assert.equal(await chat.locator('.askLinks > button').count(), 1)
  }
  const { width } = chat.page().viewportSize()
  const brand = chat.locator('.chatBrand')
  assert.equal(await brand.isVisible(), width <= 680)
  if (width <= 680) {
    const rect = await brand.boundingBox()
    assert(Math.abs(rect.x + rect.width / 2 - width / 2) < 1)
    assert.equal((await brand.innerText()).split('\n')[0], 'alertasanitaria.cl')
    assert.equal(
      await brand.locator('img').getAttribute('src'),
      await chat.page().locator('.brand img').getAttribute('src'),
    )
    assert(
      (await chat.locator('.chatCaption button').first().boundingBox()).x +
        44 <=
        rect.x,
    )
    const last = await chat.locator('.chatCaption button').last().boundingBox()
    if (last.x > width / 2) assert(last.x >= rect.x + rect.width)
  }
  const boxes = await buttons.evaluateAll((nodes) =>
    nodes.map((el) => {
      const { x, y, width, height } = el.getBoundingClientRect()
      return { x, y, width, height, fits: el.scrollWidth <= el.clientWidth }
    }),
  )
  const oneLine = await group.evaluate((el) => {
    const gap = parseFloat(globalThis.getComputedStyle(el).columnGap)
    const total = [...el.children].reduce((sum, b) => sum + b.offsetWidth, 0)
    return total + gap * (el.children.length - 1) <= el.clientWidth
  })
  for (const [i, box] of boxes.entries()) {
    assert(
      box.fits && box.height >= 44 && box.x >= 0 && box.x + box.width <= width,
    )
    if (width <= 680) {
      assert(Math.abs(box.x + box.width / 2 - width / 2) < 1)
      if (i) assert(box.y >= boxes[i - 1].y + boxes[i - 1].height)
    } else if (oneLine) {
      const center = boxes[0].y + boxes[0].height / 2
      assert(Math.abs(box.y + box.height / 2 - center) < 1)
    }
  }
  return texts
}

async function checkMeasurementActions(page, base, calls) {
  await page.goto(base)
  await page.locator('main[data-ready=true]').waitFor()
  await page.locator('#askWater').click()
  const chat = page.locator('dialog[data-chat]')
  const first = chat.locator('.askIntro textarea')
  assert.deepEqual(await checkQuestions(chat, true), [
    'Última toma',
    'Analizar gráfico',
    'Los Bronces',
  ])
  await first.fill('¿Cuánto cobre se midió en Los Almendros?')
  await first.press('Enter')
  const current = chat.locator('.askCurrent')
  const button = (name) => current.getByRole('button', { name, exact: true })
  const dates = current.locator('.askAnswer time')
  const compare = 'Comparar con la anterior'
  assert.deepEqual(await checkQuestions(chat), [
    '¿Y la anterior?',
    compare,
    '¿Qué significa?',
  ])
  const count = calls.length
  const url = page.url()
  const day = await dates.first().getAttribute('datetime')
  assert(await current.evaluate((el) => el.scrollWidth <= el.clientWidth))

  await button('¿Y la anterior?').focus()
  await page.keyboard.press('Tab')
  await button(compare).and(chat.locator(':focus')).waitFor()
  await page.keyboard.press('Tab')
  await button('¿Qué significa?').and(chat.locator(':focus')).waitFor()
  await page.keyboard.press('Enter')
  await current.getByText('Cómo leer esta toma').waitFor()
  await checkQuestions(chat)
  await chat.locator('.askContinue textarea:focus').waitFor()
  assert.equal(await dates.first().getAttribute('datetime'), day)
  assert.equal(
    await current.locator('.askBubble').innerText(),
    '¿Qué significa?',
  )

  await page.goto(url)
  await button('¿Y la anterior?').click()
  await current.locator('.askAnswer time').waitFor()
  assert.equal(
    await current.locator('.askBubble').innerText(),
    '¿Y la anterior?',
  )
  assert((await dates.first().getAttribute('datetime')) < day)
  await checkQuestions(chat)

  await page.goto(url)
  await button(compare).click()
  await current.getByText('Comparación de mediciones').waitFor()
  await checkQuestions(chat)
  assert.equal(await current.locator('.askBubble').innerText(), compare)
  assert.equal(await dates.count(), 2)
  assert.equal(await dates.first().getAttribute('datetime'), day)
  const previous = await dates.last().getAttribute('datetime')
  assert(previous < day)
  await button('Ver evolución').press('Enter')
  await current
    .locator('.askBubble')
    .filter({ hasText: 'Ver evolución' })
    .waitFor()
  await current.getByText('Comparación de mediciones').waitFor()
  await chat.locator('.askContinue textarea:focus').waitFor()
  assert.equal(await dates.first().getAttribute('datetime'), day)
  const period = await dates.evaluateAll((nodes) =>
    nodes.map((node) => node.dateTime),
  )
  assert(period.some((date) => date < previous))
  assert.equal(await button('Ver evolución').count(), 0)
  await checkQuestions(chat)
  assert.equal(calls.length, count)

  // El período visible en la portada termina en la última toma de la serie,
  // aunque la fecha del teléfono sea posterior. El enlace restaura el análisis.
  await chat.getByRole('button', { name: 'Nuevo chat' }).click()
  const analyze = chat.getByRole('button', { name: 'Analizar gráfico' })
  await analyze.press('Enter')
  await current.getByText('Comparación de mediciones').waitFor()
  const note = await current.locator('.askCount').innerText()
  assert.match(note, /Manganeso total en Los Almendros/)
  assert.equal(calls.at(-1).mode, 'explain')
  const glossary = current.getByRole('link', { name: 'Ver en el glosario' })
  await glossary.waitFor()
  const explanation = await glossary.getAttribute('href')
  const afterAnalysis = calls.length
  assert.equal(await dates.first().getAttribute('datetime'), day)
  assert.equal(
    Date.parse(day) - Date.parse(await dates.last().getAttribute('datetime')),
    6 * 86400000,
  )
  assert(await current.evaluate((el) => el.scrollWidth <= el.clientWidth))
  await page.reload()
  await current.getByText('Comparación de mediciones').waitFor()
  assert.equal(await current.locator('.askCount').innerText(), note)
  assert.equal(await glossary.getAttribute('href'), explanation)
  assert.equal(calls.length, afterAnalysis)
  await checkQuestions(chat)
}

async function checkHistoricalContext(page, base, calls) {
  const before = calls.length
  const hito = 'cronologia?hito=la-conama-aprueba-desarrollo-los-bronces'
  await page.goto(base + hito)
  await page.locator('main[data-ready=true]').waitFor()
  await page.locator('#chatTrigger').press('Enter')
  const chat = page.locator('dialog[data-chat]')
  const first = chat.locator('.askIntro textarea')
  await first.fill('¿Quién era presidente cuando pasó esto?')
  await first.press('Enter')
  const answer = chat.locator('.askAnswer')
  await answer
    .locator('.askCount')
    .filter({ hasText: 'Michelle Bachelet' })
    .waitFor()
  await checkQuestions(chat)
  const shared = page.url()
  assert.equal(
    new URLSearchParams(new URL(shared).hash.slice(1)).get('desde'),
    '/' + hito,
  )
  await page.reload()
  await answer
    .locator('.askCount')
    .filter({ hasText: 'Michelle Bachelet' })
    .waitFor()
  const more = chat.locator('.askContinue textarea')
  await more.fill('¿Qué significa RCA?')
  await more.press('Enter')
  await answer.getByText(/Resolución de Calificación Ambiental/).waitFor()
  await checkQuestions(chat)
  await answer.locator('.chatSource').press('Enter')
  await page.locator('#termino-rca:focus').waitFor()
  await page.goBack()
  await answer.locator('.chatSource:focus').waitFor()
  await more.fill('¿Qué autoridad intervino?')
  await more.press('Enter')
  await answer.locator('.askCount').filter({ hasText: 'Conama' }).waitFor()
  assert.equal(calls.length, before)
  await more.fill('¿Cuánto costó la reparación en Quilapilún?')
  await more.press('Enter')
  await answer.getByText(/contrato, la factura/).waitFor()
  await answer.locator('.chatSource[href*="ficha=quilapilun"]').waitFor()
  await checkQuestions(chat)
  const missing = await answer.innerText()
  const withHint = calls.length
  await page.reload()
  await answer.getByText(/contrato, la factura/).waitFor()
  assert.equal(await answer.innerText(), missing)
  assert.equal(calls.length, withHint)
  await more.fill('¿Qué hago si el agua sale turbia?')
  await more.press('Enter')
  const complaint = answer.getByRole('link', { name: /Reclamar ante la SISS/ })
  await complaint.waitFor()
  assert.equal(
    await complaint.getAttribute('href'),
    'https://www.chileatiende.gob.cl/fichas/4674',
  )
  assert.equal(await complaint.getAttribute('target'), '_blank')
  assert(await answer.evaluate((el) => el.scrollWidth <= el.clientWidth))
  assert.equal(calls.length, withHint)
  await checkQuestions(chat)
}

async function checkChatMotion(page, base) {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto(base)
  await page.locator('main[data-ready=true]').waitFor()
  const chat = page.locator('dialog[data-chat]')
  // Registrar la animación en el primer cuadro aunque la CPU esté ocupada.
  await page.evaluate(() => {
    const events = (globalThis.chatMotion = [])
    globalThis.document.addEventListener('animationstart', (event) => {
      if (
        event.target.closest('dialog[data-chat]') ||
        event.target.matches('main')
      )
        events.push(event.animationName)
    })
    globalThis.document.addEventListener('transitionrun', (event) => {
      if (
        event.target.matches('dialog[data-chat]:not([open])') &&
        event.propertyName === 'opacity'
      )
        events.push('close')
    })
  })
  await page.locator('#askWater').click()
  await page.waitForFunction(() =>
    globalThis.chatMotion.includes('moveComposer'),
  )
  const first = chat.locator('.askIntro textarea')
  await first.fill('¿Cuánto cobre se midió en Los Almendros?')
  await first.press('Enter')
  const link = chat.locator('.askAnswer .chatSource').first()
  await link.click()
  await page.locator('main .ex-reading').waitFor()
  await page.waitForFunction(() =>
    globalThis.chatMotion.includes('chatArrival'),
  )
  await page.goBack()
  await chat.locator('.askAnswer .chatSource:focus').waitFor()
  await page.keyboard.press('Escape')
  await chat.waitFor({ state: 'hidden' })
  const events = await page.evaluate(() => globalThis.chatMotion)
  assert.equal(events.filter((name) => name === 'moveComposer').length, 2)
  for (const name of ['chatIn', 'sendQuestion', 'chatArrival', 'close'])
    assert(events.includes(name), name)
}

async function checkSectionChat(page, base, calls) {
  await page.goto(base + 'rios/loa/noticias')
  await page.locator('main[data-ready=true]').waitFor()
  await page.evaluate(async () => {
    await globalThis.document.fonts.ready
    globalThis.scrollTo(0, 320)
  })
  const section = page.url()
  const top = await page.evaluate(() => globalThis.scrollY)
  assert(top > 0)
  const button = page.locator('#chatTrigger')
  const chat = page.locator('dialog[data-chat]')
  const first = chat.locator('.askIntro textarea')
  // El clic automático de Playwright intenta centrar la barra fija antes
  // de pulsarla. Pulsar donde está visible permite comprobar el scroll real.
  const box = await button.boundingBox()
  const { width, height } = page.viewportSize()
  assert(box.height >= 44 && box.width >= 44 && box.y >= 0)
  if (width <= 680) {
    assert(Math.abs(box.x + box.width / 2 - width / 2) < 1)
    assert(box.y > height - 90 && box.y + box.height <= height)
  } else assert(box.y < 100)
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  await first.waitFor()
  assert(await first.evaluate((el) => el === el.ownerDocument.activeElement))
  assert.equal(
    await chat.locator('.askOrigin').innerText(),
    'Río Loa · Noticias',
  )
  await checkQuestions(chat, true)
  assert.equal(calls.length, 0)
  await page.goBack()
  await chat.waitFor({ state: 'hidden' })
  assert.equal(page.url(), section)
  assert.equal(await page.evaluate(() => globalThis.scrollY), top)
  assert(await button.evaluate((el) => el === el.ownerDocument.activeElement))
  await page.keyboard.press('Enter')
  await chat.getByRole('button', { name: '¿Qué pasó?' }).click()
  await chat.locator('.askAnswer h3').waitFor()
  assert.match(await chat.locator('.askBubble').innerText(), /Río Loa/)
  await checkQuestions(chat)
  const more = chat.locator('.askContinue textarea')
  await more.fill('Consulta pendiente')
  const count = calls.length
  await chat.getByRole('button', { name: 'Volver al sitio' }).click()
  await chat.waitFor({ state: 'hidden' })
  assert.equal(await page.evaluate(() => globalThis.scrollY), top)
  if (width <= 680) {
    await chooseOnMap(page, 'mapocho')
    await page.locator('.mobileTabs a[href="/noticias"]').press('Enter')
  } else await page.getByLabel('Cambiar río').selectOption('mapocho')
  await page.waitForURL(base + 'noticias')
  await button.press('Enter')
  await more.waitFor()
  assert.equal(await more.inputValue(), 'Consulta pendiente')
  assert.equal(calls.length, count)
  assert.match(await chat.locator('.askBubble').innerText(), /Río Loa/)
  await chat.getByRole('button', { name: 'Nuevo chat' }).click()
  await first.waitFor()
  assert.equal(
    await chat.locator('.askOrigin').innerText(),
    'Río Mapocho · Noticias',
  )
  await checkQuestions(chat, true)
  await chat.getByRole('button', { name: 'Últimas noticias' }).click()
  const current = chat.locator('.askCurrent')
  const [next] = await checkQuestions(chat)
  assert.match(await current.locator('.askBubble').innerText(), /Río Mapocho/)
  const before = calls.length
  await more.fill('Una pregunta en preparación')
  await current.getByRole('button', { name: next, exact: true }).click()
  await checkQuestions(chat)
  assert.equal(await current.locator('.askBubble').innerText(), next)
  assert.equal(await more.inputValue(), 'Una pregunta en preparación')
  assert.equal(await chat.locator('.askPast').count(), 1)
  assert.equal(calls.length, before)
  await page.keyboard.press('Escape')
  await chat.waitFor({ state: 'hidden' })
  assert.equal(page.url(), base + 'noticias')

  await page.goto(base + 'contacto')
  await page.locator('main[data-ready=true]').waitFor()
  await button.click()
  await checkQuestions(chat, true)
  await chat.getByRole('button', { name: 'Enviar una fuente' }).click()
  await current.locator('.chatSource[href="/contacto"]').waitFor()
  await checkQuestions(chat)
  await more.fill('¿Cuánto cobre se midió el 31 de febrero de 2026?')
  await more.press('Enter')
  await current.getByText('Sin evidencia suficiente').waitFor()
  await checkQuestions(chat)
}

export async function checkChat(base, browser) {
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
    })
    const calls = []
    await page.route('**/api/preguntar', (route) => {
      const data = route.request().postDataJSON()
      calls.push(data)
      if (data.mode === 'explain')
        return route.fulfill({ json: { selection: 1 } })
      return route.fulfill({ json: { plan: null, selection: null } })
    })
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
      const launch = page.locator('#askWater')
      const first = page.getByRole('textbox', {
        name: 'Tu pregunta sobre este caso',
      })
      const chat = page.locator('dialog[data-chat]')
      const center = async (el) => {
        const box = await el.boundingBox()
        assert(Math.abs(box.x + box.width / 2 - width / 2) < 1)
      }
      assert.equal(
        await page
          .locator('.openSearch, [role="search"], input[type="search"]')
          .count(),
        0,
      )
      assert.equal(
        await page
          .getByRole('button', { name: 'Buscar en todo el sitio' })
          .count(),
        0,
      )
      await center(launch)
      const prompt = 'Pregunta a la IA sobre este caso…'
      assert.equal(await launch.innerText(), prompt)
      const home = page.url()
      await launch.click()
      assert.equal(await first.getAttribute('placeholder'), prompt)
      assert.equal(
        await chat.locator('.askIntro h3').innerText(),
        '¿Qué quieres saber de este caso?',
      )
      await page.keyboard.type('Mi borrador')
      await first.waitFor()
      assert(await focus(first))
      assert.equal(await first.inputValue(), 'Mi borrador')
      await first.press('Shift+Enter')
      assert.equal(await first.inputValue(), 'Mi borrador\n')
      assert(!page.url().includes('borrador'))
      assert.deepEqual(await chat.boundingBox(), {
        x: 0,
        y: 0,
        ...page.viewportSize(),
      })
      await center(chat.locator('.askIntro form'))
      await checkQuestions(chat, true)
      assert.equal(
        await chat.evaluate((el) => el.getAnimations({ subtree: true }).length),
        0,
      )
      assert.equal(requests.length, 0)
      if (width === 390 || width === 1440) await audit()
      await page.keyboard.press('Escape')
      await chat.waitFor({ state: 'hidden' })
      assert(await focus(launch))
      assert.equal(page.url(), home)
      await launch.press('Enter')
      await first.waitFor()
      assert.equal(await first.inputValue(), 'Mi borrador\n')
      await first.fill('')
      await page.goBack()
      await chat.waitFor({ state: 'hidden' })
      assert(await focus(launch))
      assert.equal(requests.length, 0)
      assert.equal(calls.length, 0)
      // Un enlace guardado del antiguo buscador solo rellena el campo.
      await page.goto(base + '#buscar=Los+Almendros&grupo=mediciones&pagina=2')
      await first.waitFor()
      assert.equal(await first.inputValue(), 'Los Almendros')
      assert(await focus(first))
      assert.equal(await page.getByRole('searchbox').count(), 0)
      assert.equal(requests.length, 0)
      assert.equal(calls.length, 0)
      await chat.getByRole('button', { name: 'Volver al sitio' }).click()
      await chat.waitFor({ state: 'hidden' })
      assert.equal(page.url(), home)
      if (width === 390) {
        const documents = page
          .waitForResponse('**/series/busqueda.json')
          .then((r) => r.json())
        const questions = []
        const topic = '¿Qué pasó en Los Bronces?'
        let sources
        let topicCalls = 0
        await page.route('**/api/preguntar', (route) => {
          const data = route.request().postDataJSON()
          if (data.mode === 'interpret') questions.push(data)
          if (data.question === topic) {
            topicCalls++
            return route.fulfill({
              json: {
                plan: { modo: 'tema', buscar: 'Los Bronces', periodo: '' },
                evidence: [
                  ...sources.map((e) => ({ href: e.href, text: e.excerpt })),
                  { href: sources[0].href, text: 'Cita inventada' },
                ],
              },
            })
          }
          return route.fulfill({ json: { plan: null, selection: null } })
        })
        await launch.click()
        await first.fill('¿Cuánto cobre se midió en Los Almendros?')
        await first.press('Enter')
        const answer = page.locator('.askAnswer')
        await answer.getByText('Cobre total · Los Almendros').waitFor()
        await checkQuestions(chat)
        sources = (await documents)
          .filter((e) => e.group === 'noticias' && /Los Bronces/.test(e.title))
          .filter(
            (e, i, all) =>
              all.findIndex((a) => a.document === e.document) === i,
          )
          .slice(0, 2)
        assert.equal(requests.length, 1)
        assert.equal(await chat.getByText('Ver coincidencias').count(), 0)
        await audit()
        assert.match(
          await answer.locator('a[target="_blank"]').getAttribute('href'),
          /^https:\/\/snifa\.sma\.gob\.cl\//,
        )
        const answerURL = page.url()
        await answer.locator('a.chatSource').click()
        await page.locator('main .ex-reading').waitFor()
        await page.goBack()
        await answer.locator('a.chatSource:focus').waitFor()
        await checkQuestions(chat)
        assert.equal(page.url(), answerURL)
        const more = page.getByRole('textbox', {
          name: 'Continuar la conversación',
        })
        await more.fill('¿y el manganeso?')
        await more.press('Enter')
        await answer.getByText('Manganeso total · Los Almendros').waitFor()
        const callsBeforeHistory = questions.length
        assert.match(JSON.parse(questions.at(-1).context).ultima.ficha, /Cobre/)
        const historyLinks = new Set()
        for (let step = 0; step < 2; step++) {
          historyLinks.add(
            await answer.locator('a.chatSource').getAttribute('href'),
          )
          await more.fill('¿y la anterior?')
          await more.press('Enter')
          await page
            .locator('.askPast')
            .nth(step + 1)
            .waitFor()
          assert(await focus(more))
          await answer.getByText('Manganeso total · Los Almendros').waitFor()
        }
        assert(
          !historyLinks.has(
            await answer.locator('a.chatSource').getAttribute('href'),
          ),
        )
        const past = page.locator('.askPast')
        assert.equal(await past.count(), 3)
        await checkQuestions(chat)
        assert.match(await past.first().innerText(), /Cobre total/)
        assert.equal(questions.length, callsBeforeHistory)
        assert.equal(
          await chat.evaluate(
            (el) => el.getAnimations({ subtree: true }).length,
          ),
          0,
        )
        assert.equal(await chat.getByRole('searchbox').count(), 0)
        await chat.getByRole('button', { name: 'Copiar enlace' }).click()
        await chat.getByText('Enlace copiado').waitFor()
        const shared = await page.evaluate(() =>
          globalThis.navigator.clipboard.readText(),
        )
        assert.equal(shared, page.url())
        assert(!shared.includes('cobre'))
        const total = questions.length
        await more.fill('Borrador sin enviar')
        const position = await chat
          .locator('.chatScroll')
          .evaluate((el) => el.scrollTop)
        await chat.getByRole('button', { name: 'Volver al sitio' }).click()
        await chat.waitFor({ state: 'hidden' })
        assert(await focus(launch))
        const resume = page.getByRole('button', { name: 'Retomar chat' })
        await resume.press('Enter')
        await answer.getByText('Manganeso total · Los Almendros').waitFor()
        assert.equal(await more.inputValue(), 'Borrador sin enviar')
        assert.equal(await past.count(), 3)
        assert.equal(page.url(), shared)
        assert.equal(questions.length, total)
        await page.waitForFunction(
          (y) =>
            globalThis.document.querySelector('.chatScroll').scrollTop === y,
          position,
        )
        await past.first().locator('.chatSource').click()
        await page.locator('main .ex-reading').waitFor()
        await page.goBack()
        await past.first().locator('.chatSource:focus').waitFor()
        assert.equal(await more.inputValue(), 'Borrador sin enviar')
        assert.equal(questions.length, total)
        await more.fill('dame las ultimas novedades de hoy')
        await more.press('Enter')
        await answer.getByText('Novedades del sitio').waitFor()
        const suggested = await checkQuestions(chat)
        await more.fill('Borrador de la siguiente pregunta')
        await page.locator('.askEdit').click()
        assert(await focus(more))
        assert.equal(await chat.locator('.askExamples').count(), 0)
        assert.equal(
          await more.inputValue(),
          'dame las ultimas novedades de hoy',
        )
        await chat.getByRole('button', { name: 'Cancelar' }).press('Enter')
        assert(await focus(more))
        assert.equal(
          await more.inputValue(),
          'Borrador de la siguiente pregunta',
        )
        assert.deepEqual(await checkQuestions(chat), suggested)
        await page.locator('.askEdit').click()
        await more.fill('¿Es seguro beber agua del Mapocho?')
        await more.press('Enter')
        assert.equal(await past.count(), 4)
        await answer.getByText('Sobre el consumo de agua').waitFor()
        await checkQuestions(chat)
        assert.equal(
          await answer.locator('a[href="/mediciones?estudio=red"]').count(),
          1,
        )
        await answer
          .getByText(/El límite de riego no evalúa el agua potable/)
          .waitFor()
        await more.fill(topic)
        await more.press('Enter')
        const citations = answer.locator('.askStatement')
        await citations.nth(1).waitFor()
        await checkQuestions(chat)
        assert.equal(await citations.count(), 2)
        assert(!(await answer.innerText()).includes('Cita inventada'))
        for (const [i, source] of sources.entries()) {
          const cite = citations.nth(i)
          await cite.getByText(source.excerpt, { exact: true }).waitFor()
          assert.equal(
            await cite.locator('a[target="_blank"]').getAttribute('href'),
            source.document,
          )
        }
        const linked = page.url()
        assert.match(linked, /&citas=[a-z0-9]+%2C[a-z0-9]+$/)
        await more.fill('¿Quién fiscaliza?')
        await chat.getByRole('button', { name: 'Volver al sitio' }).click()
        await chat.waitFor({ state: 'hidden' })
        await resume.press('Enter')
        await citations.nth(1).waitFor()
        assert.equal(await more.inputValue(), '¿Quién fiscaliza?')
        assert.equal(page.url(), linked)
        await chat.getByRole('button', { name: 'Nuevo chat' }).click()
        await first.waitFor()
        assert(await focus(first))
        assert.equal(await first.inputValue(), '')
        await checkQuestions(chat, true)
        assert.equal(new URL(page.url()).hash, '#buscar=&pregunta=1')
        await chat.getByRole('button', { name: 'Retomar chat' }).click()
        await citations.nth(1).waitFor()
        assert.equal(await more.inputValue(), '¿Quién fiscaliza?')
        assert.equal(page.url(), linked)
        const tab = await context.newPage()
        try {
          await tab.route('**/api/preguntar', (route) => {
            topicCalls++
            return route.abort()
          })
          await tab.goto(linked)
          await tab.locator('.askAnswer .askStatement').nth(1).waitFor()
          await checkQuestions(tab.locator('dialog[data-chat]'))
          assert.equal(
            await tab.locator('.askAnswer').innerText(),
            await answer.innerText(),
          )
          assert.equal(await tab.locator('.askPast').count(), 0)
          assert.equal(
            await tab.locator('.askContinue textarea').inputValue(),
            '',
          )
        } finally {
          await tab.close()
        }
        await citations.nth(1).locator('a.chatSource').click()
        await page.locator('.feed [id^="noticia-"]:focus').waitFor()
        await page.goBack()
        await citations.nth(1).locator('a.chatSource:focus').waitFor()
        assert.equal(await more.inputValue(), '¿Quién fiscaliza?')
        assert.equal(topicCalls, 1)
        await page.keyboard.press('Escape')
        await answer.waitFor({ state: 'hidden' })
      }
      if (width === 320 || width === 1440) {
        await checkSectionChat(page, base, calls)
        await checkMeasurementActions(page, base, calls)
        await checkHistoricalContext(page, base, calls)
        const before = calls.length
        await checkArchiveRecord(page, base)
        assert.equal(calls.length, before)
      }
      if (width === 390 || width === 1440) await checkChatMotion(page, base)
    } finally {
      await context.close()
    }
  }
  assert.deepEqual(problems, [])
  console.log(
    'Chat, enlaces anteriores, transiciones, teclado y vuelta desde las fuentes OK',
  )
}
