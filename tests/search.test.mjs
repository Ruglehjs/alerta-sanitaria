import assert from 'node:assert/strict'
import test from 'node:test'
import { testVite } from './vite.mjs'
import snapshot from '../public/data/snapshot.json' with { type: 'json' }

const vite = await testVite('pages')
const { publication } = await vite.ssrLoadModule('/src/edition.ts')
const { searchIndex } = await vite.ssrLoadModule('/src/search/build.tsx')
const { prepare, matches, labels } = await vite.ssrLoadModule(
  '/src/search/model.ts',
)
const { casePath, laboratory } = await vite.ssrLoadModule('/src/rios/model.ts')
const { selectData, readSelection } = await vite.ssrLoadModule(
  '/src/explorer/model.ts',
)
const { catalog } = await vite.ssrLoadModule('/src/explorer/catalog.ts')
const { riverSelection } = await vite.ssrLoadModule('/src/navigation.ts')

const { questionPlan } = await vite.ssrLoadModule('/src/search/passages.ts')
const edition = publication(snapshot)
const entries = searchIndex(snapshot, edition)
const index = prepare(entries)
const find = (q, group) =>
  matches(index, q).find((g) => g.id === group)?.items ?? []

test('La búsqueda cubre las secciones, documentos, hitos, noticias y todos los ríos', () => {
  const groups = Object.groupBy(entries, (e) => e.group)
  assert.deepEqual(Object.keys(groups).sort(), Object.keys(labels).sort())
  for (const [group, list] of Object.entries(groups)) {
    assert.equal(new Set(list.map((e) => e.href)).size, list.length, group)
    for (const e of list) {
      assert(e.title && e.meta)
      assert.match(e.href, /^(?:\/(?!\/)|https?:\/\/)/)
    }
  }
  const { cases, news } = edition.rivers
  assert.equal(
    groups.cronologia.length,
    edition.events.length + cases.reduce((n, r) => n + r.hitos.length, 0),
  )
  assert.equal(
    groups.noticias.length,
    edition.reports.filter((r) => !r[6] || r[6] === 'mapocho').length +
      news.length,
  )
  assert(groups.noticias.some((n) => n.href.includes('pagina=2&noticia=')))
  assert(
    groups.fuentes.some(
      (e) => e.href === '/fuentes?seccion=mediciones-y-certificados',
    ),
  )
  assert(
    find('DEIS', 'fuentes').some(
      (e) => e.href === '/fuentes?seccion=consulta-historica-del-minsal-y-la-dga',
    ),
  )
  assert(
    find('DGA 423/26', 'fuentes').some((r) => r.href.includes('423-26.pdf')),
  )
  assert(
    find('Ley 19.300', 'aportes').some((r) =>
      r.href.includes('aporte=ley-19300'),
    ),
  )
  assert(
    find('Maipu', 'lugares').some((r) => r.href.includes('comuna=Maip%C3%BA')),
  )
  for (const r of cases)
    assert(find(r.nombre, 'lugares').some((e) => e.href === '/rios/' + r.id))
})

test('Cada medición lleva a su toma, incluidas las antiguas y los dos laboratorios del Maipo', () => {
  const studies = catalog(snapshot)
  const regional = new Set(
    edition.rivers.samples
      .filter((r) => !laboratory(r))
      .map((r) => casePath(r.caso, r)),
  )
  const all = entries.filter((e) => e.group === 'mediciones')
  assert.equal(
    all.length,
    studies.reduce((n, s) => n + s.points.length, 0) + regional.size,
  )
  for (const { href, detail } of all) {
    if (regional.delete(href)) continue
    const { pathname, search } = new URL(href, 'http://localhost')
    const { station, metal } = riverSelection(pathname, search)
    const selection = readSelection(search, station, metal)
    const { selected } = selectData(studies, selection).display
    assert.equal(selected.day, selection.day, href)
    assert.equal(selected.site, selection.site, href)
    assert.equal(selected.parameter, selection.metal, href)
    assert.equal(selected.sample, selection.sample, href)
    assert.equal(selected.time || undefined, selection.time, href)
    assert(detail.startsWith(selected.raw), href)
  }
  assert.equal(regional.size, 0)
  const maipo = find('M3 cobre Maipo', 'mediciones')
  assert.equal(maipo.length, 2)
  assert(
    maipo.some(
      (r) => r.meta.includes('UPLA') && r.detail.includes('0,098 mg/L · Bajo'),
    ),
  )
  assert(
    maipo.some(
      (r) => r.meta.includes('PUCV') && r.detail.includes('0,764 mg/L · Sobre'),
    ),
  )
})

test('Se ordenan las coincidencias sin perder tildes, signos, fechas, grupos ni resultados', () => {
  assert.equal(matches(index, 'manganeso')[0].id, 'mediciones')
  assert.equal(matches(index, 'DGA')[0].id, 'fuentes')
  assert.equal(
    matches(index, 'agua potable')[0].items[0].href,
    '/mediciones?estudio=red',
  )
  assert.deepEqual(
    matches(index, '  arsENICO loa '),
    matches(index, 'Arsénico   Loa'),
  )
  assert.equal(
    find('arsenico loa', 'mediciones').length,
    edition.rivers.samples.filter(
      (r) => r.caso === 'loa' && r.parametro.startsWith('Arsénico'),
    ).length,
  )
  assert(
    find('23 de diciembre cobre los almendros', 'mediciones').some((e) =>
      e.href.includes('fecha=2026-12-23'),
    ),
  )
  assert(
    find('Lo Barnechea SISS 0.016', 'mediciones').some(
      (e) =>
        e.detail.includes('<0,016 mg/L') && e.detail.includes('agua potable'),
    ),
  )
  assert.deepEqual(matches(index, '   '), [])
  assert.deepEqual(matches(index, 'xyzsincoincidencia'), [])
})

test('La búsqueda muestra primero la toma más reciente y respeta las consultas específicas', () => {
  const readings = (query) => find(query, 'mediciones')
  const latest = snapshot.batches.at(-1)
  const [total, dissolved] = readings('manganeso Los Almendros')
  assert.equal(total.day, latest.day)
  assert.equal(total.measure.series, 'sma|RM-LA|mn|')
  assert.equal(dissolved.day, total.day)
  assert.equal(dissolved.measure.time, total.measure.time)
  assert.equal(dissolved.measure.series, 'sma|RM-LA|mnd|')
  assert.equal(
    readings('manganeso disuelto Los Almendros')[0].href,
    dissolved.href,
  )
  assert.equal(
    readings('manganeso NSCA')[0].measure.series.split('|')[0],
    'nsca',
  )
  for (const day of ['17 de diciembre', '17/12/2026', '2026-12-17'])
    assert.equal(readings(day + ' Los Almendros')[0].day, '2026-12-17')
  assert.equal(readings('manganeso SF-AYL')[0].measure.series, 'sma|SF-AYL|mn|')
  const sample = snapshot.batches[0].samples[0]
  const result = readings(sample.sample)[0]
  assert.equal(
    new URL(result.href, 'http://localhost').searchParams.get('muestra'),
    sample.sample,
  )
})

test('Se prioriza el código exacto y se conserva el orden editorial de otros grupos', () => {
  const first = { title: 'M3', meta: 'Estación', day: '2026-12-01' }
  const recent = { title: 'M30', meta: 'Estación', day: '2026-12-02' }
  const rows = prepare([
    { ...first, group: 'mediciones', href: '/m3' },
    { ...recent, group: 'mediciones', href: '/m30' },
    { ...first, group: 'noticias', href: '/nota' },
    { ...recent, group: 'noticias', href: '/otra' },
  ])
  assert.deepEqual(
    matches(rows, 'M3').map(({ id, items }) => [
      id,
      ...items.map((entry) => entry.href),
    ]),
    [
      ['noticias', '/nota', '/otra'],
      ['mediciones', '/m3', '/m30'],
    ],
  )
  const [readings, news] = matches(rows, 'Estación')
  assert.equal(readings.items[0].href, '/m30')
  assert.equal(news.items[0].href, '/nota')
})

const ask = (text) => questionPlan(index, text)

test('Las preguntas conservan la toma, la fracción y la fuente original', () => {
  const copper = ask('¿Cuánto cobre se midió en Los Almendros?')
  const sample = copper.options[0]
  assert.equal(sample.title, 'Cobre total · Los Almendros')
  assert.match(sample.document, /^https:\/\/snifa\.sma\.gob\.cl\//)
  assert(sample.href.includes('fecha=' + sample.day))
  const dissolved = ask('¿Cuánto cobre disuelto se midió en Los Almendros?')
  assert.match(dissolved.options[0].title, /Cobre disuelto/)
  assert(!dissolved.options[0].measure.series.startsWith('sma|'))
  const censored = ask('Lo Barnechea SISS 0.016')
  assert.match(censored.options[0].detail, /^<0,016 mg\/L/)
  const count = ask(
    '¿Cuántas veces se superó el límite de cobre en Los Almendros?',
  )
  assert.match(count.note, /serie de la SMA/)
  const matching = catalog(snapshot)
    .find((s) => s.id === 'sma')
    .points.filter((p) => p.site === 'RM-LA' && p.parameter === 'cu')
  assert(
    count.note.includes(
      matching.filter((p) => p.value > 0.2).length +
        ' de ' +
        matching.length +
        ' mediciones',
    ),
  )
  assert.equal(
    ask('¿Cuántas veces se superó el límite de cobre en el río Mapocho?').note,
    '',
  )
  assert.equal(
    ask('¿Cuánto cobre se midió en Los Almendros el 3 de enero de 1991?')
      .options.length,
    0,
  )
  assert.equal(ask('¿Es seguro beber agua del Mapocho?').options.length, 0)
  assert.equal(ask('¿Quién ganó la copa del mundo?').options.length, 0)
})

test('Las respuestas editoriales solo seleccionan pasajes publicados y citables', () => {
  const { options } = ask('¿Qué pasó en Los Bronces?')
  assert(options.length > 1 && options.length <= 5)
  for (const e of options) {
    assert(e.excerpt && e.document)
    assert(
      entries.some(
        (entry) => entry.href === e.href && entry.excerpt === e.excerpt,
      ),
    )
    assert(
      entries.some(
        (entry) => entry.group === 'fuentes' && entry.href === e.document,
      ),
    )
  }
})

test('Las citas se verifican con la ficha y el texto de la edición local', async () => {
  const { readEvidence } = await vite.ssrLoadModule('/src/search/passages.ts')
  const note = entries.find(
    (e) => e.group === 'noticias' && e.href.includes('pagina=2&'),
  )
  const section = entries.find((e) => e.passages?.length > 1)
  const first = { href: note.href, text: note.excerpt }
  const second = { href: section.href, text: section.passages[1] }
  const intent = {
    modo: 'tema',
    buscar: 'antecedentes',
    periodo: '',
    citations: readEvidence(index, [first, second, first]),
  }
  const plan = questionPlan(index, '¿Qué se publicó?', intent, '2030-01-01')
  assert.equal(plan.digest, true)
  assert.deepEqual(
    plan.options.map((e) => e.excerpt),
    [first.text, second.text],
  )
  assert.equal(plan.options[0].document, note.document)
  assert.equal(plan.citations.length, 2)
  assert(plan.citations.every((id) => /^[a-z0-9]+$/.test(id)))
  for (const rejected of [
    null,
    [null],
    [{ ...first, text: 'Respuesta inventada' }],
    [{ ...first, href: 'https://otro.example/' }],
    [{ ...first, text: second.text }],
    [first, first, first, first],
  ])
    assert.deepEqual(readEvidence(index, rejected), [])
  const moved = { ...note, href: note.href.replace('pagina=2&', 'pagina=3&') }
  const restore = (entry) =>
    questionPlan(prepare([entry]), '¿Qué se publicó?', intent, '2030-01-01')
      .options
  assert.equal(restore(moved)[0].href, moved.href)
  assert.deepEqual(restore({ ...moved, excerpt: 'Texto corregido' }), [])
  assert.deepEqual(restore({ ...moved, document: 'https://otro.example/' }), [])
  assert.deepEqual(restore({ ...moved, day: '2031-01-01' }), [])
})

test('La selección documental respeta la fecha, el rechazo y las rutas exactas', async (t) => {
  const { understand } = await vite.ssrLoadModule('/src/search/passages.ts')
  const day = '2026-12-26'
  const known = entries.find((e) => e.group === 'noticias' && e.day === day)
  const old = entries.find((e) => e.group === 'noticias' && e.day < day)
  const evidence = [old, known].map((e) => ({ href: e.href, text: e.excerpt }))
  const reply = {
    plan: { modo: 'tema', buscar: 'Los Bronces', periodo: '' },
    evidence,
  }
  t.mock.method(globalThis, 'fetch', async () => Response.json(reply))
  const answer = async (q) => {
    const intent = await understand(
      index,
      q,
      '',
      [],
      new AbortController().signal,
    )
    return questionPlan(index, q, intent, day)
  }
  const latest = await answer('¿Qué se informó hoy?')
  assert.deepEqual(
    latest.options.map((e) => e.href),
    [known.href],
  )
  assert.equal(
    (await answer('¿Cómo encuentro los certificados?')).options[0].href,
    '/fuentes?seccion=mediciones-y-certificados',
  )
  assert.equal(
    (await answer('¿Es seguro beber agua del río?')).mode,
    'seguridad',
  )
  assert(
    (await answer('¿Cuánto cobre se midió en Los Almendros?')).options[0]
      .measure,
  )
  assert.equal(
    (await answer('Dame las últimas novedades de hoy')).mode,
    'resumen',
  )
  reply.evidence = []
  const rejected = await answer('¿Qué pasó en Los Bronces?')
  assert.deepEqual(rejected.options, [])
  assert.deepEqual(rejected.citations, [])
  delete reply.evidence
  assert((await answer('¿Qué ocurrió en Los Bronces?')).options.length)
})

test('La siguiente pregunta conserva las fuentes sin enviar JSON truncado', async (t) => {
  const { understand } = await vite.ssrLoadModule('/src/search/passages.ts')
  const last = {
    title: 'La empresa informó el cese de las descargas',
    topic: 'cese de las descargas',
    mode: 'tema',
    question: '"'.repeat(140),
    detail: '"'.repeat(180),
    sources: ['A'.repeat(110), 'B'.repeat(110), 'C'.repeat(110)],
  }
  let context
  t.mock.method(globalThis, 'fetch', async (_, init) => {
    context = JSON.parse(init.body).context
    return Response.json({ plan: null })
  })
  await understand(
    index,
    '¿Y qué dice la segunda fuente?',
    'Río Mapocho · Los Almendros · Manganeso total · 2026-12-23',
    [last],
    new AbortController().signal,
  )
  assert(context.length <= 1100)
  const { ultima } = JSON.parse(context)
  assert.deepEqual(ultima.fuentes, last.sources)
  assert.equal(ultima.ficha, last.title)
  assert.equal(ultima.detalle, undefined)
})

test('Una explicación sobre una medición conserva las citas o el rechazo del recuperador', async (t) => {
  const { understand } = await vite.ssrLoadModule('/src/search/passages.ts')
  const article = entries.find(
    (e) => e.title === 'Dos valores de pH para una misma toma',
  )
  const reply = {
    plan: { modo: 'tema', buscar: 'pH Los Almendros', periodo: '' },
    evidence: [{ href: article.href, text: article.excerpt }],
  }
  t.mock.method(globalThis, 'fetch', async () => Response.json(reply))
  const sample = ask('pH Los Almendros').options[0]
  const last = { mode: 'medicion', topic: sample.title, href: sample.href }
  const follow = async (q) => {
    const intent = await understand(
      index,
      q,
      '',
      [last],
      new AbortController().signal,
    )
    return questionPlan(index, q, intent)
  }
  const plan = await follow(
    '¿Y por qué hay dos valores de pH en Los Almendros?',
  )
  assert.equal(plan.mode, 'tema')
  assert.deepEqual(
    plan.options.map((e) => e.href),
    [article.href],
  )
  assert.equal(plan.options[0].excerpt, article.excerpt)
  reply.evidence = []
  const rejected = await follow(
    '¿Qué dijo la autoridad sobre ese valor de pH en Los Almendros?',
  )
  assert.deepEqual(rejected.citations, [])
  assert.deepEqual(rejected.options, [])
})

test('Novedades usa el día de Chile, incluye la portada y avisa si falta un día', () => {
  const q = 'dame las ultimas novedades de hoy'
  const today = questionPlan(index, q, undefined, '2026-12-27')
  assert.equal(today.mode, 'resumen')
  assert(today.options.every((e) => e.document && e.day === '2026-12-27'))
  assert(today.options.some((e) => e.measure?.area === 'captacion'))
  const updated = questionPlan(index, q, undefined, '2026-12-29')
  assert(
    updated.options.some((e) => e.title === 'Riego' && e.day === '2026-12-29'),
  )
  assert(updated.options.some((e) => e.measure?.area === 'captacion'))
  assert(!updated.options.some((e) => e.title === 'Agua potable'))
  assert(today.options.some((e) => e.title === 'Agua potable'))
  const later = questionPlan(index, q, undefined, '2030-01-01')
  assert.match(later.note, /No encontré novedades/)
  assert(later.options.every((e) => e.day < '2030-01-01'))
  const yesterday = questionPlan(index, '¿y ayer?', undefined, '2026-12-27')
  assert(
    yesterday.options.length &&
      yesterday.options.every((e) => e.day === '2026-12-26'),
  )
})

test('Una edición con varias noticias conserva los controles del día', () => {
  const day = '2026-12-27'
  const stories = entries.filter(e => e.group === 'noticias' && e.document)
    .slice(0, 5).map(e => ({...e, day}))
  const sample = prepare([...stories, ...entries.filter(e => e.group !== 'noticias')])
  const reply = questionPlan(sample, 'Novedades de hoy', undefined, day)
  assert.equal(reply.options.length, 4)
  assert(reply.options.some(e => e.title === 'Agua potable'))
  assert(reply.options.some(e => e.measure?.area === 'captacion'))
  assert(reply.options.some(e => e.group === 'noticias'))
})

test('El resumen semanal incluye distintos días y conserva el río al cambiar de fecha', async () => {
  const { resolveIntent } = await vite.ssrLoadModule('/src/search/passages.ts')
  const day = '2026-12-27'
  for (const when of [
    'esta semana',
    'los últimos siete días',
    'los últimos 7 días',
  ]) {
    const question = '¿Qué novedades hay en el Mapocho ' + when + '?'
    const plan = questionPlan(
      index,
      question,
      resolveIntent(index, question, null),
      day,
    )
    assert.equal(plan.mode, 'resumen')
    assert.equal(plan.query, 'mapocho')
    assert.equal(plan.period, 'semana')
    assert.match(
      plan.note,
      /21 de diciembre de 2026 al 27 de diciembre de 2026/,
    )
    assert(new Set(plan.options.map((e) => e.day)).size > 1)
    assert(
      plan.options.every(
        (e) => e.document && e.day >= '2026-12-21' && e.day <= day,
      ),
    )
    const next = resolveIntent(index, '¿Y ayer?', null, {
      mode: plan.mode,
      topic: plan.query,
    })
    assert.deepEqual(next, {
      modo: 'resumen',
      buscar: 'mapocho',
      periodo: 'ayer',
    })
    const river = resolveIntent(index, '¿Y las del Maipo?', null, {
      mode: plan.mode,
      topic: plan.query,
      period: plan.period,
    })
    assert.deepEqual(river, {
      modo: 'resumen',
      buscar: 'rio maipo',
      periodo: 'semana',
    })
  }
})

test('La continuación respeta lugar, fracción y serie aunque la IA confunda conversaciones', async () => {
  const { resolveIntent, readIntent } = await vite.ssrLoadModule(
    '/src/search/passages.ts',
  )
  const cover = 'Río Mapocho · Los Almendros · Manganeso total · 2026-12-23'
  const wrong = {
    modo: 'medicion',
    buscar: 'Manganeso San Enrique',
    periodo: 'ayer',
  }
  function turn(options) {
    const e = options[0]
    return { mode: 'medicion', topic: e.title, title: e.title, href: e.href }
  }
  const copper = turn(ask('cobre total Los Almendros').options)
  const q = '¿y el manganeso?'
  for (const model of [wrong, null]) {
    const intent = resolveIntent(index, q, model, copper, cover)
    assert.equal(intent.periodo, '')
    const mn = turn(questionPlan(index, q, intent).options)
    assert.equal(mn.title, 'Manganeso total · Los Almendros')
    for (const [question, mode] of [
      ['¿cuál fue el valor máximo?', 'maximo'],
      ['¿y cuántas veces superó el límite?', 'excesos'],
      ['¿y el promedio?', 'promedio'],
    ]) {
      const follow = resolveIntent(index, question, model, mn, cover)
      const plan = questionPlan(index, question, follow)
      assert.equal(plan.mode, mode)
      assert.equal(plan.options[0].measure.series, 'sma|RM-LA|mn|')
      assert(plan.note)
    }
  }
  assert.equal(readIntent({ ...wrong, periodo: '2026-02-30' }), null)
  const loa = resolveIntent(
    index,
    'Qué está pasando con el río Loa',
    { ...wrong, modo: 'fuera' },
    copper,
    cover,
  )
  assert.equal(loa.buscar, 'rio loa')
  const summary = resolveIntent(
    index,
    '¿y ayer?',
    wrong,
    { mode: 'resumen', topic: '' },
    cover,
  )
  assert.deepEqual(summary, { modo: 'resumen', buscar: '', periodo: 'ayer' })
})

test('La consulta de portada admite el nombre completo del río sin perder los reportes del día', () => {
  const q = '¿Qué hay de nuevo sobre el Mapocho hoy?'
  const day = '2026-12-29'
  const reply = questionPlan(
    index,
    q,
    { modo: 'resumen', buscar: 'Río Mapocho', periodo: 'hoy' },
    day,
  )
  assert(reply.options.some((e) => e.measure?.area === 'captacion'))
  assert(!reply.options.some((e) => e.title === 'Agua potable'))
  assert(reply.options.some((e) => e.title === 'Riego'))
  assert(reply.options.every((e) => e.day === day && e.document))
  assert(!reply.note.includes('No encontré'))
})

test('Una pregunta de navegación se resuelve en su sección y las fuentes respaldan las respuestas', () => {
  for (const [q, path] of [
    ['¿Cómo puedo aportar un estudio?', '/contacto'],
    [
      '¿Cómo encuentro los certificados?',
      '/fuentes?seccion=mediciones-y-certificados',
    ],
    ['¿Qué sanitaria entrega agua en mi comuna?', '/zona'],
  ]) {
    const r = ask(q)
    assert.equal(r.options[0].href, path)
    assert(r.options[0].excerpt)
  }
  const pair = ask(
    '¿Qué diferencia hay entre el agua de la llave y la bocatoma?',
  )
  assert.equal(pair.options.length, 2)
  assert.match(pair.note, /antes del tratamiento/)
  const sma = ask('¿Qué es la SMA?')
  assert.match(sma.options[0].excerpt, /Superintendencia del Medio Ambiente/)
  const sample = ask('cobre total Los Almendros').options[0]
  const previous = {
    modo: 'anterior',
    buscar: sample.title,
    periodo: '',
    serie: sample.measure.series,
    anchor: sample.href,
  }
  const before = questionPlan(index, '¿y la anterior?', previous).options[0]
  const earlier = questionPlan(index, '¿y la anterior?', {
    ...previous,
    anchor: before.href,
  }).options[0]
  assert.notEqual(earlier.href, before.href)
  assert.equal(earlier.measure.series, sample.measure.series)
})

test('El cambio respecto a la toma anterior parte de la ficha en conversación', async () => {
  const { resolveIntent } = await vite.ssrLoadModule('/src/search/passages.ts')
  const sample = ask('manganeso total Los Almendros 20 diciembre 2026')
    .options[0]
  const last = {
    mode: 'medicion',
    topic: sample.title,
    title: sample.title,
    href: sample.href,
    period: sample.day,
  }
  const news = 'Dame las últimas novedades de hoy'
  const intent = resolveIntent(index, news, null, last)
  assert.equal(intent.modo, 'resumen')
  assert.equal(intent.buscar, '')
  const q = '¿subió o bajó?'
  const plan = questionPlan(index, q, resolveIntent(index, q, null, last))
  assert.equal(plan.options[0].href, sample.href)
  assert.equal(plan.options[1].day, '2026-12-19')
  assert.match(plan.note, /subió/)
})

test('Los seguimientos coloquiales mantienen la serie y el intervalo solicitados', async () => {
  const { resolveIntent } = await vite.ssrLoadModule('/src/search/passages.ts')
  const sample = ask('cobre total Los Almendros').options[0]
  const last = { mode: 'medicion', topic: sample.title, href: sample.href }
  const follow = (q, previous = last) => {
    const intent = resolveIntent(index, q, null, previous)
    return questionPlan(index, q, intent, '2026-12-27')
  }
  for (const [question, mode] of [
    ['¿Cuál fue el más alto?', 'maximo'],
    ['¿Y la más baja?', 'minimo'],
    ['¿Cómo ha variado?', 'evolucion'],
    ['¿Y la lectura previa?', 'anterior'],
    ['¿Y el de antes?', 'anterior'],
    ['¿Cuál es el límite permitido?', 'medicion'],
  ]) {
    const result = follow(question)
    assert.equal(result.mode, mode)
    assert(result.options.length)
    assert(
      result.options.every((e) => e.measure?.series === sample.measure.series),
    )
    if (mode === 'anterior') assert(result.options[0].day < sample.day)
  }
  const yesterday = follow('¿Y la toma de ayer?')
  assert.equal(yesterday.options[0].href, sample.href)
  assert.match(yesterday.note, /No hay una medición para el 26 de diciembre/)
  const week = follow('¿Y el promedio de esta semana?')
  assert.equal(week.mode, 'promedio')
  assert.match(
    week.note,
    /del 21 de diciembre de 2026 al 23 de diciembre de 2026/,
  )
  const nextRiver = follow('¿Y en el río Loa?')
  assert.match(nextRiver.options[0].title, /^Cobre total · Río Loa/)
  assert.notEqual(nextRiver.options[0].measure.series, sample.measure.series)
  assert.match(
    follow('¿Y en el canal Las Mercedes?').options[0].title,
    /· Canal Las Mercedes$/,
  )
  assert.match(
    follow('¿Y en la bocatoma Las Mercedes?').options[0].title,
    /· Bocatoma Las Mercedes$/,
  )
  const capture = ask('Manganeso Bocatoma San Enrique').options[0]
  assert.deepEqual(
    follow('¿Y el cobre?', { ...last, href: capture.href }).options,
    [],
  )
})

test('Una fecha explícita prevalece sobre la que propone el modelo y se valida antes de buscar', async () => {
  const { resolveIntent, readIntent } = await vite.ssrLoadModule(
    '/src/search/passages.ts',
  )
  const proposed = {
    modo: 'medicion',
    buscar: 'manganeso Los Almendros',
    periodo: 'hoy',
  }
  const first =
    '¿Cuánto manganeso se midió el 17 de diciembre de 2026 en Los Almendros?'
  const plan = questionPlan(index, first, resolveIntent(index, first, proposed))
  const sample = plan.options[0]
  assert.equal(sample.day, '2026-12-17')
  assert.equal(sample.title, 'Manganeso total · Los Almendros')
  const last = {
    mode: plan.mode,
    topic: plan.query,
    href: sample.href,
    period: plan.period,
  }
  for (const question of [
    '¿Y el 16/12/2026?',
    '¿Y el 2026-12-16?',
    '¿Y el 16 de diciembre?',
  ]) {
    const intent = resolveIntent(index, question, proposed, last)
    const next = questionPlan(index, question, intent)
    assert.equal(next.options[0].day, '2026-12-16')
    assert.equal(next.options[0].measure.series, sample.measure.series)
  }
  for (const q of [
    '¿Y el promedio del 17 al 19 de diciembre?',
    '¿Y el promedio entre el 17 y el 19 de diciembre?',
  ]) {
    const intent = resolveIntent(index, q, proposed, last)
    assert.equal(intent.periodo, '2026-12-17/2026-12-19')
    const restored = readIntent(intent)
    assert.equal(restored.periodo, intent.periodo)
    assert.match(questionPlan(index, q, restored).note, /promedio de 3 tomas/)
  }
  for (const periodo of [
    '2026-12-19/2026-12-17',
    '2026-02-30/2026-12-17',
    'hoy/ayer',
  ])
    assert.equal(readIntent({ ...proposed, periodo }), null)
  const invalid = '¿Y el 30 de febrero de 2026?'
  const bad = questionPlan(
    index,
    invalid,
    resolveIntent(index, invalid, proposed, last),
  )
  assert.match(bad.note, /fecha no existe/)
  assert.deepEqual(bad.options, [])
})

test('La comparación se detiene en el inicio de cada serie sin tomar el máximo diario', async () => {
  const { resolveIntent } = await vite.ssrLoadModule('/src/search/passages.ts')
  const readings = entries.filter((e) =>
    e.measure?.series.startsWith('siss|Bocatoma San Enrique|'),
  )
  const first = readings.at(-1)
  const q = '¿Subió respecto de la toma anterior?'
  const compare = (e) =>
    questionPlan(
      index,
      q,
      resolveIntent(index, q, null, {
        mode: 'medicion',
        href: e.href,
        topic: e.title,
      }),
    )
  const pair = compare(readings.at(-2))
  assert.deepEqual(
    pair.options.map((e) => e.href),
    readings.slice(-2).map((e) => e.href),
  )
  const edge = compare(first)
  assert.deepEqual(
    edge.options.map((e) => e.href),
    [first.href],
  )
  assert.match(edge.note, /No hay una toma anterior/)
  const before = questionPlan(index, '¿La anterior?', {
    modo: 'anterior',
    buscar: first.title,
    periodo: '',
    anchor: first.href,
  })
  assert.deepEqual(before.options, [])
  assert.match(before.note, /No hay una toma anterior/)
  const censored = compare(ask('Lo Barnechea SISS 0.016').options[0])
  assert.match(censored.note, /Falta un valor exacto/)
  assert.match(censored.options[0].detail, /^<0,016 mg\/L/)
})

test('Las colecciones publicadas responden con sus fichas, aun sin proveedor', async (t) => {
  const { understand } = await vite.ssrLoadModule('/src/search/passages.ts')
  const api = t.mock.method(globalThis, 'fetch', async () => Response.json({}))
  const past = []
  const askArchive = async (question) => {
    const intent = await understand(
      index,
      question,
      '',
      past,
      new AbortController().signal,
    )
    const result = questionPlan(index, question, intent)
    const first = result.options[0]
    past.push({
      question,
      mode: result.mode,
      topic: result.query,
      href: first?.href,
      title: first?.title,
      sources: result.digest
        ? result.options.map((e) => e.title.slice(0, 110))
        : undefined,
    })
    return result
  }
  const intro = await askArchive(
    'que se sabe de los archivos filtrados de los bronces?',
  )
  const base = '/aportes-ciudadanos/los-bronces?ficha='
  assert.deepEqual(
    intro.options.map((e) => e.href),
    ['monitoreo', 'quilapilun', 'colina'].map((key) => base + key),
  )
  assert.match(intro.note, /carecen de certificación independiente/)
  assert.match(intro.options[0].meta, /544889.*fila 70/)
  assert.match(intro.options[1].excerpt, /no prueba un atraso/)
  assert.match(intro.options[2].excerpt, /260 m³.*408 m³/)
  assert.deepEqual(
    ask('Resúmeme los archivos filtrados de Anglo American').options.map(
      (e) => e.href,
    ),
    intro.options.map((e) => e.href),
  )
  const fromSummary = await askArchive('¿Cuánto llegó al río?')
  assert.equal(fromSummary.options[0].href, base + 'colina')
  assert.match(fromSummary.options[0].excerpt, /Ninguno de los documentos mide/)
  const second = await askArchive('¿Y qué pasó en Colina?')
  assert.equal(second.options[0].href, base + 'colina')
  const third = await askArchive('¿Cuánto llegó al río?')
  assert.equal(third.options[0].href, base + 'colina')
  past.length = 0
  const standalone = await askArchive('¿Cuánto llegó al río Colina?')
  assert.equal(standalone.options[0].href, base + 'colina')
  assert.match(third.options[0].excerpt, /Ninguno de los documentos mide/)
  assert.equal(api.mock.callCount(), 0)
  for (const question of [
    '¿Cuánto costaron los archivos filtrados de Los Bronces?',
    '¿Quién filtró los archivos de Los Bronces?',
    '¿Qué dicen los documentos de otra minera?',
  ]) {
    assert.deepEqual(
      questionPlan(index, question, {
        modo: 'tema',
        buscar: 'archivos filtrados',
        periodo: '',
        citations: [],
      }).options,
      [],
    )
  }
})

test('Cada aporte tiene evidencia y las subpáginas respetan el cotejo de la edición', async () => {
  const { compareReports } = await vite.ssrLoadModule('/src/aportes/cotejo.ts')
  const { findingViews, findingPath } = await vite.ssrLoadModule(
    '/src/aportes/informe.ts',
  )
  const { default: findings } = await vite.ssrLoadModule(
    '/src/explorer/data/los-bronces.json',
  )
  const facts = compareReports(snapshot)
  const records = entries.filter((e) => e.group === 'aportes')
  for (const e of records) {
    assert(e.excerpt, e.href)
    for (const text of [e.excerpt, ...(e.passages ?? [])]) {
      assert(
        text.length <= 1200 && text.trim() && !text.includes('undefined'),
        e.href,
      )
    }
  }
  for (const f of findings) {
    for (const view of findingViews(f, facts)) {
      const path = findingPath(f.id, view)
      assert(
        records.some((e) => e.href === path),
        path,
      )
    }
  }
  const ph = records.find((e) => e.href.endsWith('vista=terreno'))
  assert.match(ph.excerpt, /10,153.*6,153/)
  assert.match(ph.meta, /Acta E-IAT1406/)
  assert(!findingViews(findings[0], undefined).includes('terreno'))
  assert(
    records.some(
      (e) =>
        e.href.includes('ficha=colina&vista=fuentes') &&
        e.passages.some((text) => /Hoja 2019, H8 y L8 a N8/.test(text)),
    ),
  )
})

test('El permiso de ensayo y cualquier ampliación vencen en la fecha de Chile', async () => {
  const { testAllowance } = await vite.ssrLoadModule('/scripts/ia-local.ts')
  const date = '2026-12-27'
  assert.equal(testAllowance(date, date), 4000)
  assert.equal(testAllowance(date + ' 6000', date), 6000)
  for (const setting of [
    '',
    '2026-12-26 6000',
    date + ' 12000',
    date + ' 4000 6000',
    date + ' x',
  ])
    assert.equal(testAllowance(setting, date), 0)
})

test('Solo la activación persistente y local sobrevive a medianoche', async () => {
  const { localAllowance, localRequest } = await vite.ssrLoadModule(
    '/scripts/ia-local.ts',
  )
  const setting = '2026-12-27 6000'
  for (const day of ['2026-12-27', '2026-12-28', '2027-01-01']) {
    assert.equal(localAllowance('1', setting, day), Infinity)
    assert.equal(localAllowance('0', setting, day), 0)
    assert.equal(localAllowance('otro', setting, day), 0)
  }
  assert.equal(localAllowance(undefined, setting, '2026-12-28'), 0)
  assert.equal(localAllowance(undefined, setting, '2026-12-27'), 6000)
  assert.equal(localRequest('127.0.0.1', '127.0.0.1:4297'), true)
  assert.equal(localRequest('::1', 'localhost:4297'), true)
  assert.equal(localRequest('127.0.0.1', 'localhost.example.org:4297'), false)
  assert.equal(localRequest('192.168.1.4', 'localhost:4297'), false)
})
