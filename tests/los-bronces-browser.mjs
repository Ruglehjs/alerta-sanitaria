import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'
import update26 from '../src/explorer/data/gob-2026-12-26.json' with { type: 'json' }
import update27 from '../src/explorer/data/gob-2026-12-27.json' with { type: 'json' }
import update29 from '../src/explorer/data/gob-2026-12-29.json' with { type: 'json' }

async function saved(page, control) {
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    control.click(),
  ])
  return readFile(await download.path())
}

async function share(page, params, description) {
  await page.locator('main .explorerShare, main .broncesShare').click()
  const box = page.getByRole('dialog')
  const url = new URL(
    await box.getByLabel('Enlace de la selección').inputValue(),
  )
  assert.equal(
    url.pathname,
    '/aportes-ciudadanos/los-bronces' + (params.estudio ? '/graficos' : ''),
  )
  for (const [name, value] of Object.entries(params))
    assert.equal(url.searchParams.get(name), value)
  const pic = box.locator('img.sharePreview')
  await pic.waitFor()
  assert.match(await pic.getAttribute('alt'), description)
  const png = await saved(
    page,
    box.getByRole('link', { name: 'Guardar imagen' }),
  )
  assert.equal(png.subarray(1, 4).toString(), 'PNG')
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1080, 1350])
  await box.getByRole('button', { name: 'Copiar enlace' }).click()
  await box.getByText('Copia el enlace seleccionado.').waitFor()
  await page.keyboard.press('Escape')
  await box.waitFor({ state: 'hidden' })
  return url.href
}

async function audit(page) {
  // Auditar la vista completa desde su inicio. En medio de un desplazamiento
  // la cabecera fija recorta parte de la primera fila visible.
  await page.evaluate(() =>
    globalThis.scrollTo({ top: 0, behavior: 'instant' }),
  )
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze()
  assert.deepEqual(
    violations.map((v) => [
      v.id,
      v.nodes.slice(0, 3).map((n) => [n.target, n.failureSummary]),
    ]),
    [],
  )
  assert(
    await page.evaluate(
      () =>
        globalThis.document.documentElement.scrollWidth <=
        globalThis.innerWidth,
    ),
  )
}

export async function checkBronces(base, browser) {
  for (const width of [360, 1280]) {
    const context = await browser.newContext({
      viewport: { width, height: width < 600 ? 800 : 900 },
      locale: 'es-CL',
      timezoneId: 'America/Santiago',
      colorScheme: 'light',
      reducedMotion: 'reduce',
    })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    const button = (name) => page.getByRole('button', { name, exact: true })
    const query = (key, value) =>
      page.waitForURL((url) => url.searchParams.get(key) === value)
    const study = page.getByLabel('Estudio y fuente', { exact: true })
    page.setDefaultTimeout(10000)
    // La descarga y el enlace deben seguir funcionando si se deniega el portapapeles.
    await page.addInitScript(() =>
      Object.defineProperty(globalThis.navigator, 'clipboard', {
        value: undefined,
      }),
    )
    try {
      const archive = '/aportes-ciudadanos/los-bronces'
      const advanced = new URL(
        archive + '?ficha=monitoreo&vista=manganeso',
        base,
      ).href
      const topics = page.locator('.broncesTopics')
      const toggle = page.locator('.broncesFold > summary')
      const expert = page.locator('.ex-advanced > summary')
      const cases = page.locator('.broncesPair')
      const reveal = async (label, view) => {
        const summary = page
          .locator('.broncesPart > summary')
          .filter({ hasText: label })
        await summary.press('Enter')
        await query('vista', view)
        await page
          .locator('.broncesPart[open] > summary')
          .filter({ hasText: label })
          .waitFor()
        assert.equal(await page.locator('.broncesPart[open]').count(), 1)
      }
      await page.goto(base)
      await page.locator('main[data-ready=true] .riverWeek').waitFor()
      if (width === 1280) await page.getByRole('switch').click()
      assert.equal(await page.locator('.weekPlot').count(), 1)
      assert.equal(await page.locator('.riverWeek .weekDay').count(), 7)
      // Conservar solo los balances oficiales con «los-bronces» en la URL.
      // La portada sigue sin promocionar el archivo ciudadano.
      assert.deepEqual(
        await page
          .locator('a[href*="los-bronces"]')
          .evaluateAll((links) => links.map((link) => link.href)),
        [update29.previousBulletin.url, update27.bulletin, update26.bulletin],
      )
      assert.equal(await page.locator('.weekPlan, .researchTag').count(), 0)
      assert.doesNotMatch(
        await page.locator('main').innerText(),
        /archivos filtrados|plan filtrado|544889|191092|E-IAT1406/i,
      )
      await page
        .locator('main a[href="/aportes-ciudadanos"]')
        .first()
        .press('Enter')
      await page.locator('.broncesRead').waitFor()
      const intro = page.getByRole('article', {
        name: /archivos de Los Bronces/i,
      })
      assert.equal(await intro.locator('table, details, dl, figure').count(), 0)
      assert.match(
        await intro.innerText(),
        /anexos públicos.*dos valores de pH para una misma toma/s,
      )
      await page.locator('.broncesRead').press('Enter')
      await page.locator('.broncesReading').waitFor()
      assert.equal(new URL(page.url()).pathname, archive)
      assert.equal(await topics.locator('a').count(), 3)
      assert.equal(
        await topics.locator('[aria-current]').innerText(),
        'Mapocho',
      )
      assert.equal(await page.locator('.broncesStudy details[open]').count(), 0)
      assert.equal(await page.locator('.broncesEvidence').isVisible(), false)
      assert.match(
        await toggle.innerText(),
        /Mediciones, diferencias y fuentes/,
      )
      assert.doesNotMatch(
        await page.locator('.broncesStudy').innerText(),
        /10,153|6,153|E-IAT1406/,
      )
      assert.match(
        await page.locator('.broncesLead').innerText(),
        /tres puntos/i,
      )
      await audit(page)
      await toggle.press('Enter')
      await query('vista', 'analisis')
      assert.equal(
        await toggle.evaluate((el) => el === el.ownerDocument.activeElement),
        true,
      )
      await page.goBack()
      await page.locator('.broncesFold:not([open])').waitFor()
      await toggle.press('Enter')
      await query('vista', 'analisis')
      assert.equal(await page.locator('.broncesPart[open]').count(), 0)
      const openCheck = page.locator('.broncesPart[open]')
      await reveal('Tres diferencias con las actas', 'terreno')
      assert.match(
        await openCheck.innerText(),
        /F60.*10,153.*6,153.*F31855.*6,153.*pH de laboratorio fue 6,437/s,
      )
      assert.equal(await openCheck.locator('details[open]').count(), 0)
      await openCheck.locator('details > summary').press('Enter')
      assert.match(
        await openCheck.innerText(),
        /10:49 a 10:54.*10:52.*70138-1\/2026\.0/s,
      )
      const attachments = openCheck.locator('.broncesSourcesList a')
      assert.deepEqual(
        await attachments.evaluateAll((links) =>
          links.map((a) => a.pathname.split('/').at(-1)),
        ),
        ['2072100009386', '2071200009393'],
      )
      assert.match(
        await attachments.first().innerText(),
        /13 dic.*publicados el 14/,
      )
      await share(
        page,
        { ficha: 'monitoreo', vista: 'terreno' },
        /Anexos públicos.*10,153.*6,153.*6,437.*E-IAT1406/s,
      )
      const fieldChoice = page.getByRole('combobox', {
        name: 'Toma',
        exact: true,
      })
      const redoxYL = openCheck
        .locator('.broncesFieldValues')
        .filter({ hasText: /coinciden en 306,4 mV.*304,6 mV.*306,4 mV/s })
      await fieldChoice.selectOption('redox-yl')
      await query('vista', 'redox-yl')
      await redoxYL.waitFor()
      assert.equal(await openCheck.locator('details[open]').count(), 0)
      await fieldChoice.selectOption('redox-sf')
      await query('vista', 'redox-sf')
      await share(
        page,
        { ficha: 'monitoreo', vista: 'redox-sf' },
        /293,3 mV.*293,5 mV.*293,5 mV.*E-IAT1488/s,
      )
      await page.goBack()
      await query('vista', 'redox-yl')
      // Atrás cambia la URL antes de que la ficha muestre la toma anterior.
      await redoxYL.waitFor()
      assert.equal(await fieldChoice.inputValue(), 'redox-yl')
      await audit(page)
      await reveal('Controles diarios y una mención', 'plan')
      await openCheck.locator('details > summary').press('Enter')
      assert.match(
        await openCheck.innerText(),
        /45 tomas.*4 horas.*12 resultados.*otros identificadores/s,
      )
      await share(
        page,
        { ficha: 'monitoreo', vista: 'plan' },
        /descarga excepcional.*191092/s,
      )
      await audit(page)
      await reveal('Manganeso disuelto', 'manganeso')
      assert.match(
        await cases.first().innerText(),
        /2,05 mg\/L.*10:48.*0,898 mg\/L.*11:05/s,
      )
      assert.match(await cases.last().innerText(), /10 dic.*3,17.*1,340/s)
      assert.match(
        await cases.last().getAttribute('href'),
        /con=dga.*fecha=2026-12-10/,
      )
      const checks = page.locator('.broncesChecks')
      assert.match(await checks.innerText(), /10:26.*10:48.*22 minutos/s)
      const sector = page.getByRole('combobox', { name: 'Sector', exact: true })
      await sector.selectOption('san-francisco')
      await query('vista', 'san-francisco')
      const active = page.locator('.broncesPart[open]')
      assert.match(
        await active.innerText(),
        /5,79.*10:58.*5,450.*14:04.*8,09.*10:21.*5,430.*10:30/s,
      )
      assert.match(await active.innerText(), /níquel/)
      assert.equal(
        await active.locator('table a[href^="/mediciones?"]').count(),
        4,
      )
      await sector.selectOption('yerba-loca')
      await query('vista', 'yerba-loca')
      assert.match(
        await active.innerText(),
        /0,655.*11:05.*0,508.*14:26.*0,721.*10:26.*0,493.*10:50/s,
      )
      await share(
        page,
        { ficha: 'monitoreo', vista: 'yerba-loca' },
        /Yerba Loca antes de San Francisco.*CEA 0,655 11:05.*DGA 0,508 14:26.*níquel/s,
      )
      await active.getByText('Ver qué dicen los dos informes').press('Enter')
      await query('vista', 'rotulos')
      await active.locator('.broncesLabels:not([open])').waitFor()
      await active.locator('.broncesLabels > summary').press('Enter')
      assert.equal(await active.locator('table').count(), 3)
      assert.match(
        await active.locator('table').last().innerText(),
        /Mn.*0,113.*Ni.*<0,007.*0,113.*0,011/s,
      )
      assert.deepEqual(
        await active
          .locator('a[href*="sniaqa."]')
          .evaluateAll((links) => links.map((a) => a.hash)),
        ['#page=3', '#page=2', '#page=4'],
      )
      await audit(page)
      const rotulos = await share(
        page,
        { ficha: 'monitoreo', vista: 'rotulos' },
        /Informes públicos · DGA.*Manganeso 5,430 mg\/L.*Níquel 5,430 mg\/L.*Níquel 0,058 mg\/L/s,
      )
      await page.goBack()
      await query('vista', 'yerba-loca')
      assert.equal(await sector.inputValue(), 'yerba-loca')
      await page.goto(rotulos)
      await page
        .locator('main[data-ready=true] .broncesPart[open] > summary:focus')
        .waitFor()
      assert(
        await page.evaluate(() => {
          const bounds = (selector) =>
            globalThis.document.querySelector(selector).getBoundingClientRect()
          return (
            bounds('.broncesShare').top >=
              bounds('header.siteHeader').bottom - 1 &&
            bounds('.broncesShare').bottom <
              bounds('.broncesPart[open] > summary').top
          )
        }),
      )
      assert.equal(await page.locator('.broncesLabels[open]').count(), 0)
      await reveal('Cobre en los tres', 'cobre')
      assert.match(
        await checks.innerText(),
        /45 tomas del 9 al 23 superaron el límite de riego de 0,20 mg\/L/,
      )
      await reveal('Dos unidades', 'unidad')
      assert.match(await checks.innerText(), /pS\/cm.*F962.*µS\/cm/s)
      const sources = page.locator('.broncesSources')
      assert.equal(await sources.getAttribute('open'), null)
      await reveal('Fuentes y método', 'fuentes')
      assert.equal(await sources.locator('a[href$="#page=154"]').count(), 1)
      assert.equal(await sources.locator('details[open]').count(), 0)
      await sources
        .locator('summary')
        .filter({ hasText: 'Los 15 anexos' })
        .press('Enter')
      const allFiles = sources.locator('details[open] a')
      assert.equal(await allFiles.count(), 15)
      assert.equal(
        await allFiles.filter({ hasText: 'publicados el' }).count(),
        3,
      )
      assert.equal(
        await allFiles.evaluateAll(
          (links) => new Set(links.map((a) => a.href)).size,
        ),
        15,
      )
      await sources
        .locator('summary')
        .filter({ hasText: 'Los 15 anexos' })
        .press('Enter')
      await sources
        .locator('summary')
        .filter({ hasText: '450 lecturas' })
        .press('Enter')
      assert.match(await sources.innerText(), /E-IAT1580.*E-IAT1711/s)
      await audit(page)
      await reveal('Manganeso disuelto', 'manganeso')
      const shared = await share(
        page,
        { ficha: 'monitoreo', vista: 'manganeso' },
        /Informes públicos.*En dos fechas.*CEA 2,05 10:48.*DGA 0,898 11:05.*CEA 3,17.*DGA 1,340/s,
      )
      await page.goto(shared)
      await page
        .locator('main[data-ready=true] .broncesPart[open] .broncesPair')
        .first()
        .waitFor()
      await cases.first().press('Enter')
      await page.waitForURL((url) => url.pathname === archive + '/graficos')
      assert.equal(await page.locator('nav.ex-nav').count(), 0)
      await query('con', 'nsca')
      await query('parametro', 'mnd')
      const pair = page.locator('.ex-pair')
      await pair.waitFor()
      assert.equal(await study.inputValue(), 'monitoreo')
      assert.match(
        await pair.innerText(),
        /2,05[\s\S]*10:48[\s\S]*0,898[\s\S]*11:05/,
      )
      assert.match(
        await page.locator('.agencyDifference').innerText(),
        /1,152 mg\/L/,
      )
      assert.equal(await page.locator('.ex-plot svg .ex-series').count(), 2)
      assert.equal(await page.locator('.ex-plot svg .ex-trace path').count(), 0)
      assert.equal(await page.locator('.ex-plot svg .ex-point').count(), 2)
      assert.match(
        await page.locator('.monitoringChecks').innerText(),
        /10:48[\s\S]*10:26/,
      )
      await audit(page)
      await button('Medición anterior').press('Enter')
      await query('fecha', '2026-12-10')
      await query('con', 'dga')
      await pair.getByText('3,17', { exact: false }).first().waitFor()
      assert.match(await pair.innerText(), /3,17.*10:43.*1,340.*11:35/s)
      assert.match(
        await page.locator('.agencyDifference').innerText(),
        /1,83 mg/,
      )
      assert.match(await page.locator('.ex-explain').innerText(), /52 minutos/)
      assert.equal(await page.locator('.ex-plot svg .ex-trace path').count(), 0)
      assert.doesNotMatch(
        await page.locator('.monitoringChecks').innerText(),
        /10:26/,
      )
      await page.locator('.ex-downloads summary').press('Enter')
      const earlyCsv = (await saved(page, button('Descargar CSV')))
        .toString('utf8')
        .trim()
        .split(/\r?\n/)
      assert.equal(earlyCsv.length, 3)
      assert.match(earlyCsv[1], /10:43.*Disuelta.*3,17.*69315-1/)
      assert.match(earlyCsv[2], /11:35.*Disuelta.*1,340.*411-A/)
      assert.doesNotMatch(earlyCsv.join(' '), /423\/26|10:26|71674-1/)
      await page.locator('.ex-downloads summary').press('Enter')
      const earlyUrl = await share(
        page,
        {
          estudio: 'monitoreo',
          con: 'dga',
          parametro: 'mnd',
          fecha: '2026-12-10',
          muestra: '69315-1/2026.0',
        },
        /544889.*3,17 mg\/L.*1,340 mg\/L.*411-A\/26/s,
      )
      await page.goto(earlyUrl)
      await page.locator('main[data-ready=true] .ex-pair').waitFor()
      await button('Medición siguiente').press('Enter')
      await query('con', 'nsca')
      await query('fecha', '2026-12-17')
      await page.goBack()
      await query('con', 'dga')
      await page
        .getByLabel('Fecha de muestra', { exact: true })
        .selectOption({ index: 0 })
      await query('fecha', '2026-12-17')
      await query('con', 'nsca')
      const agencyUrl = await share(
        page,
        {
          estudio: 'monitoreo',
          con: 'nsca',
          parametro: 'mnd',
          fecha: '2026-12-17',
        },
        /544889[\s\S]*2,05 mg\/L[\s\S]*0,898 mg\/L/,
      )
      await page.goto(agencyUrl)
      await page.locator('.agencyContext .agencyLink').press('Enter')
      await query('parametro', 'fe')
      await pair.getByText('4,48', { exact: false }).first().waitFor()
      assert.match(
        await pair.innerText(),
        /4,48[\s\S]*Bajo[\s\S]*DGA · Fe[\s\S]*5,120[\s\S]*Fracción sin confirmar/,
      )
      const limitPosition = await page
        .locator('.ex-plot line[stroke-dasharray="6 5"]')
        .evaluate((line) => {
          const scale = line.ownerSVGElement.viewBox.baseVal
          return Number(line.getAttribute('x2')) / scale.width
        })
      assert(limitPosition > 0.47 && limitPosition < 0.58)
      assert.match(
        await page.locator('.agencyContext').last().innerText(),
        /sin especificar «total»/,
      )
      await page.locator('.ex-downloads summary').click()
      const csv = (await saved(page, button('Descargar CSV')))
        .toString('utf8')
        .trim()
        .split(/\r?\n/)
      assert.equal(csv.length, 3)
      assert.match(csv.join(' '), /"Fe";"Sin especificar";"5,120"/)
      assert.match(csv.join(' '), /"Hierro total";"Total";"4,48"/)
      assert.match(csv[1], /"riego";"5";"NCh 1333"/)
      assert.doesNotMatch(csv[2], /"riego"|NCh 1333/)
      assert.equal(
        await pair.locator('.ex-number').last().getAttribute('data-tone'),
        'neutral',
      )
      await page.goBack()
      await query('parametro', 'mnd')
      await query('con', 'nsca')
      await page.goto(advanced)
      await page
        .locator('main[data-ready=true] .broncesPair')
        .last()
        .press('Enter')
      await query('con', 'dga')
      await query('fecha', '2026-12-10')
      await page.locator('.ex-element select').selectOption('cu')
      await query('parametro', 'cu')
      await query('fecha', '2026-12-10')
      await page
        .locator('.ex-notice')
        .filter({ hasText: /solo contrastamos/ })
        .waitFor()
      assert.equal(await page.locator('.ex-pair').count(), 0)
      await page.goBack()
      await query('con', 'dga')
      await pair.waitFor()
      assert.equal(await page.locator('.ex-notice').count(), 0)
      await page.locator('.ex-closeCompare').press('Enter')
      await page.locator('.ex-reading').waitFor()
      if ((await page.locator('.ex-advanced').getAttribute('open')) === null)
        await expert.press('Enter')
      const reopen = page.locator('.monitoringChecks .agencyLink')
      assert.match(
        await reopen.getAttribute('href'),
        /con=dga.*fecha=2026-12-10/,
      )
      await reopen.press('Enter')
      await query('con', 'dga')
      await pair.waitFor()
      await page.goBack()
      await page.locator('.ex-reading').waitFor()
      await page.goBack()
      await pair.waitFor()
      await page.goBack()
      await cases.first().press('Enter')
      await query('con', 'nsca')
      await pair.waitFor()
      await page.goBack()
      await page.locator('.broncesCheck .broncesGraph').first().press('Enter')
      await query('fecha', '2026-12-17')
      assert.equal(
        await page.locator('.ex-advanced').getAttribute('open'),
        null,
      )
      assert.equal(await page.locator('.monitoringChecks').isVisible(), false)
      await expert.press('Enter')
      await page
        .locator('.agencyContext')
        .first()
        .getByText(/dos horas registradas/)
        .waitFor()
      await page.goBack()
      await reveal('Cobre en los tres', 'cobre')
      const readings = active.locator('.researchReadings')
      assert.equal(await readings.getAttribute('open'), null)
      await readings.locator('summary').press('Enter')
      const links = readings.locator('td a')
      assert.equal(await links.count(), 6)
      assert.deepEqual(await readings.locator('th small').allTextContents(), [
        'Bajó 98,7 %',
        'Bajó 98,6 %',
        'Bajó 98,2 %',
      ])
      for (const [n, day, value] of [
        [3, '2026-12-23', '5,59'],
        [2, '2026-12-19', '408'],
      ]) {
        if ((await readings.getAttribute('open')) === null)
          await readings.locator('summary').press('Enter')
        await links.nth(n).press('Enter')
        await query('punto', 'SF-AYL')
        await query('fecha', day)
        await page
          .locator('.ex-reading')
          .getByText(value, { exact: false })
          .first()
          .waitFor()
        await page.goBack()
        await readings.waitFor()
      }
      await page
        .getByRole('link', { name: 'Comparar el cobre en el gráfico' })
        .press('Enter')
      await pair.waitFor()
      assert.equal(await study.inputValue(), 'monitoreo')
      const dayLabel = page
        .locator('.ex-plot svg text[font-weight="700"]')
        .filter({ hasText: /dic/ })
      await dayLabel.filter({ hasText: /^19 dic$/ }).waitFor()
      assert.match(await pair.innerText(), /489[\s\S]*180/)
      const third = page.locator('.monitoringPeer')
      assert.match(await third.innerText(), /408 mg\/L/)
      await page.locator('.monitoringMethod > summary').press('Enter')
      const method = page.locator('.monitoringMethod')
      assert.match(await method.innerText(), /planilla filtrada/)
      assert.match(await method.innerText(), /544889/)
      await method.locator(':scope > summary').press('Enter')
      await audit(page)
      const planLink = await share(
        page,
        {
          estudio: 'monitoreo',
          punto: 'SF-PMS',
          otro: 'RM-LA',
          fecha: '2026-12-19',
        },
        /Planilla interna 544889.*489[\s\S]*180/,
      )
      await page.goto(planLink)
      const loadedPeer = page.locator('main[data-ready=true] .monitoringPeer')
      await loadedPeer.waitFor()
      assert.equal(await loadedPeer.count(), 1)
      assert.match(await loadedPeer.innerText(), /408 mg\/L/)
      await dayLabel.filter({ hasText: /^19 dic$/ }).waitFor()
      await page
        .getByLabel('Cambiar los dos puntos')
        .selectOption('SF-AYL/SF-PMS')
      await query('otro', 'SF-AYL')
      await pair.getByText('408', { exact: false }).first().waitFor()
      await third.press('Enter')
      await query('otro', 'RM-LA')
      await button('Medición siguiente').press('Enter')
      await query('fecha', '2026-12-20')
      await dayLabel.filter({ hasText: /^20 dic$/ }).waitFor()
      await pair.getByText('456', { exact: false }).first().waitFor()
      await page.locator('.ex-downloads summary').click()
      const planCsv = (await saved(page, button('Descargar CSV')))
        .toString('utf8')
        .trim()
        .split(/\r?\n/)
      assert.equal(planCsv.length, 31)
      assert(
        planCsv
          .slice(1)
          .every(
            (r) => r.includes('544889') && r.includes('Anglo American · SMA'),
          ),
      )
      await page.locator('.ex-intro .broncesBack').click()
      await page.locator('.broncesFold[open]').waitFor()
      await topics.getByText('Quilapilún').press('Enter')
      await query('ficha', 'quilapilun')
      assert.equal(await page.locator('.broncesFold[open]').count(), 0)
      assert.match(await page.locator('.broncesLead').innerText(), /136 días/i)
      await toggle.press('Enter')
      await page
        .locator('.broncesEvidence > .broncesContext .documentComparison')
        .waitFor()
      assert.match(
        await page
          .locator('.broncesEvidence > .broncesContext .documentComparison')
          .innerText(),
        /30 abr 2019.*13 sep 2019/s,
      )
      await page.goBack()
      await page.locator('.broncesFold:not([open])').waitFor()
      await page.goBack()
      await query('ficha', 'monitoreo')
      await query('vista', 'cobre')
      await reveal('Fuentes y método', 'fuentes')
      const article = await share(
        page,
        { ficha: 'monitoreo', vista: 'fuentes' },
        /Paso Marchant/,
      )
      await page.goto(article)
      await page.locator('main[data-ready=true] .broncesFold[open]').waitFor()
      await page.locator('.broncesSources[open] > summary:focus').waitFor()
      assert(
        await page.locator('.broncesSources > summary').evaluate((el) => {
          const rect = el.getBoundingClientRect()
          return rect.top >= 0 && rect.bottom < globalThis.innerHeight
        }),
      )
      assert.match(await page.locator('.broncesEvidence').innerText(), /544889/)
      assert.equal(
        await page
          .locator(
            '.broncesStudy [download], .broncesStudy a[href*="swisstransfer"]',
          )
          .count(),
        0,
      )
      await audit(page)
      await topics.getByText('Colina').press('Enter')
      await query('ficha', 'colina')
      assert.equal(await page.locator('.broncesFold[open]').count(), 0)
      assert.match(
        await page.locator('.broncesLead').innerText(),
        /260 m³.*408 m³/s,
      )
      await toggle.press('Enter')
      await page.locator('.broncesContext .broncesGraph').waitFor()
      assert.doesNotMatch(
        await page.locator('.broncesEvidence').innerText(),
        /las 14 medidas coinciden/,
      )
      await reveal('Tres plazos', 'plazos')
      assert.match(
        await page.locator('.broncesEvidence').innerText(),
        /las 14 medidas coinciden/,
      )
      await share(
        page,
        { ficha: 'colina', vista: 'plazos' },
        /Comunicación 199 días.*Contención de tuberías 92 días.*Detección de fallas 92 días/s,
      )
      await reveal('Qué medidas figuran', 'cierres')
      assert.doesNotMatch(
        await page.locator('.broncesEvidence').innerText(),
        /las 14 medidas coinciden/,
      )
      await share(
        page,
        { ficha: 'colina', vista: 'cierres' },
        /Planilla 46 14 de 14.*2019 12 de 14.*16112 14 de 14.*S19 y S20/s,
      )
      await audit(page)
      await page.goBack()
      await query('vista', 'plazos')
      await page.locator('.broncesContext .broncesGraph').click()
      await page.locator('.archiveDraw.ex-plot').waitFor()
      assert.equal(await page.locator('.archiveDraw .ex-series').count(), 1)
      assert.equal(await page.locator('.archiveDraw .ex-point').count(), 1)
      assert.equal(await page.locator('.archivePlot .ex-legend').count(), 1)
      assert.equal(await study.inputValue(), 'colina')
      assert.equal(await page.locator('.archiveSources[open]').count(), 0)
      await button('Supera la capacidad').press('Enter')
      await query('segundo', '1349')
      const slider = page.getByRole('slider', { name: /Recorrer el registro/ })
      assert.match(
        await slider.getAttribute('aria-valuetext'),
        /23:52:29.*429,055/,
      )
      await slider.press('ArrowLeft')
      await query('segundo', '1348')
      assert.match(
        await page.locator('.archiveValues').innerText(),
        /aún no supera/,
      )
      await page.goBack()
      await query('segundo', '1349')
      const previous = button('Segundo anterior')
      await previous.press('Enter')
      await query('segundo', '1348')
      assert(
        await previous.evaluate((el) => {
          const box = el.getBoundingClientRect()
          return el.contains(
            el.ownerDocument.elementFromPoint(
              box.x + box.width / 2,
              box.y + box.height / 2,
            ),
          )
        }),
      )
      await button('Segundo siguiente').press('Enter')
      await query('segundo', '1349')
      await button('Caudales').click()
      await query('parametro', 'caudal')
      await page.locator('.archiveSources summary').press('Enter')
      await query('vista', 'fuentes')
      await audit(page)
      const records = await saved(
        page,
        button('Descargar 2.701 registros (CSV)'),
      )
      const rows = records.toString('utf8').trim().split(/\r?\n/)
      assert.equal(rows.length, 2702)
      assert.match(rows[1350], /^2019-01-01;23:52:29;.*;429,055;428,7;/)
      assert.match(rows.at(-1), /^2019-01-02;00:15:00;.*;837,207;428,7;/)
      const colina = await share(
        page,
        {
          estudio: 'colina',
          parametro: 'caudal',
          segundo: '1349',
          vista: 'fuentes',
        },
        /Entrada .* L\/s.*Salida/,
      )
      await page.goto(colina)
      await page.locator('main[data-ready=true] .archiveDraw').waitFor()
      assert.equal(await slider.inputValue(), '1349')
      assert.equal(await page.locator('.archiveSources[open]').count(), 1)
      // El último segundo seleccionado debe conservarse aunque el usuario
      // termine de arrastrar fuera del gráfico.
      await slider.scrollIntoViewIfNeeded()
      const track = await slider.boundingBox()
      await page.mouse.move(
        track.x + track.width / 2,
        track.y + track.height / 2,
      )
      await page.mouse.down()
      await page.mouse.move(track.x + track.width * 0.75, track.y - 8, {
        steps: 6,
      })
      const position = await slider.inputValue()
      await page.mouse.up()
      assert(Number(position) > 1850 && Number(position) < 2250)
      await query('segundo', position)
      assert.equal(await slider.inputValue(), position)
      await page.goBack()
      await query('segundo', '1349')
      // Atrás puede actualizar la URL un cuadro antes que el control.
      await slider.and(page.locator('[value="1349"]')).waitFor({ timeout: 2000 })
      assert.equal(await slider.inputValue(), '1349')
      await study.selectOption('monitoreo')
      await page.locator('.ex-reading').waitFor()
      assert.equal(
        await page.locator('.ex-advanced').getAttribute('open'),
        null,
      )
      await study.selectOption('sma')
      await page.waitForURL((url) => url.pathname === '/mediciones')
      await page.locator('.ex-nav').waitFor()
      assert.equal(
        await study
          .locator('option[value="monitoreo"],option[value="colina"]')
          .count(),
        0,
      )
      assert.equal(
        await page.locator('.ex-advanced').getAttribute('open'),
        null,
      )
      assert.equal(
        await page.locator('a[href*="los-bronces"],.researchTag').count(),
        0,
      )
      await page.goBack()
      await query('estudio', 'monitoreo')
      assert.deepEqual(errors, [])
    } finally {
      await context.close()
    }
  }
  const page = await browser.newPage({
    viewport: { width: 320, height: 680 },
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(10000)
  try {
    // Una apertura directa no debe mostrar fugazmente la ficha o la serie
    // base mientras se cargan los módulos de la edición estática.
    if (process.env.PAGES_TEST) {
      const entry = /\/assets\/index-[\w-]+\.js$/
      for (const [suffix, selector, finalText] of [
        ['?ficha=monitoreo&vista=terreno', '.broncesReading', /10,153.*6,153/s],
        ['?ficha=monitoreo&vista=redox-yl', '.broncesReading', /304,6 mV/],
        ['?ficha=monitoreo&vista=rotulos', '.broncesReading', /Seis cifras/],
        ['?ficha=monitoreo&vista=san-francisco', '.broncesReading', /5,450/],
        ['?ficha=colina', '.broncesReading', /260 m³/],
        [
          '?ficha=quilapilun&vista=cierres',
          '.broncesReading',
          /4 de 5.*3 de 5.*5 de 5.*S73 y S76/s,
        ],
        ['?ficha=quilapilun&vista=plazos', '.broncesReading', /136 días/i],
        ['/graficos?estudio=colina', '.explorer', /Rebalse en Colina/i],
      ]) {
        const deferred = Promise.withResolvers()
        await page.route(entry, async (route) => {
          await deferred.promise
          await route.continue()
        })
        try {
          await page.goto(
            new URL('/aportes-ciudadanos/los-bronces' + suffix, base).href,
            { waitUntil: 'commit' },
          )
          await page
            .locator('main[data-ready=false] ' + selector)
            .waitFor({ state: 'attached' })
          await page.waitForFunction(
            () =>
              globalThis.document.documentElement.hasAttribute(
                'data-filtros',
              ) && globalThis.document.styleSheets.length > 0,
          )
          await page.locator(selector).waitFor({ state: 'hidden' })
        } finally {
          deferred.resolve()
        }
        await page.locator('main[data-ready=true] ' + selector).waitFor()
        assert.match(await page.locator(selector).innerText(), finalText)
        if (/vista=(plazos|cierres|terreno|redox-yl)/.test(suffix)) {
          await page.locator('.broncesPart[open] > summary:focus').waitFor()
        }
        await page.unroute(entry)
      }
    }
    let attempt = 0
    const pending = Promise.withResolvers()
    await page.route(/\/colina-2019-[\w-]+\.json$/, async (route) => {
      if (++attempt === 1) {
        await pending.promise
        return route.fulfill({ json: { acumulado: [] } })
      }
      if (attempt === 2) return route.abort()
      return route.continue()
    })
    await page.goto(new URL('/mediciones?estudio=colina&segundo=0', base).href)
    await page.getByText(/Cargando los registros de la presentación/).waitFor()
    pending.resolve()
    const retry = page.getByRole('button', { name: 'Reintentar', exact: true })
    await retry.click()
    await retry.click()
    await page.locator('.archiveDraw').waitFor()
    assert.equal(attempt, 3)
    assert.equal(await page.getByRole('slider').inputValue(), '0')
    assert(
      await page.getByRole('button', { name: 'Segundo anterior' }).isDisabled(),
    )
    await page.goto(
      new URL('/aportes-ciudadanos/los-bronces?ficha=inexistente', base).href,
    )
    await page.getByText(/No encontramos ese tema/).waitFor()
    assert.equal(
      await page.locator('.broncesTopics [aria-current]').innerText(),
      'Mapocho',
    )
  } finally {
    await page.close()
  }
  console.log('Plan de monitoreo, archivos de Los Bronces y Colina OK')
}
