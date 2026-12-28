import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import snapshot from '../public/data/snapshot.json' with { type: 'json' }
import { testVite } from './vite.mjs'

const vite = await testVite('pages')
const { antecedentes, reviewedRecords } = await vite.ssrLoadModule(
  '/src/aportes/antecedentes.ts',
)
const { Investigation, InvestigationPreview } = await vite.ssrLoadModule(
  '/src/aportes/Investigacion.tsx',
)
const { contributions } = await vite.ssrLoadModule(
  '/src/search/contributions.ts',
)
const { prepare, matches } = await vite.ssrLoadModule('/src/search/model.ts')
const { readEvidence } = await vite.ssrLoadModule('/src/search/passages.ts')
const root = '/aportes-ciudadanos/los-bronces'
const render = (search) =>
  renderToStaticMarkup(createElement(Investigation, { search }))

const record = {
  id: 'ejemplo-de-prueba',
  titulo: 'Se propuso observar el canal de prueba',
  lugar: 'Sector de prueba',
  fecha: '2020-03-01',
  texto: 'La propuesta incluye una visita al canal experimental.',
  alcance: 'El documento no permite confirmar si la visita se hizo.',
  fuentes: [
    { tipo: 'Planilla', codigo: '001', ubicacion: 'Hoja 3 · Fila 20' },
    { tipo: 'PDF', codigo: '250', ubicacion: 'Página 15' },
  ],
  revision: '2026-11-30',
}

// Vite conserva la misma instancia en memoria para la vista y el índice.
function addExamples(t, ...records) {
  const start = antecedentes.length
  antecedentes.push(...reviewedRecords(records))
  t.after(() => antecedentes.splice(start))
}

test('El archivo permite descubrir las fichas y distingue su última revisión de la fecha documental', (t) => {
  addExamples(t, { ...record, revision: '2030-01-20' })
  const latest = ['2026-12-26', ...antecedentes.map((r) => r.revision)]
    .sort()
    .at(-1)
  const study = render('')
  const intro = renderToStaticMarkup(createElement(InvestigationPreview))
  for (const html of [study, intro])
    assert(html.includes('dateTime="' + latest + '"'))

  const list = study.match(
    /<details class="broncesArchive">[\s\S]*?<\/details>/,
  )?.[0]
  assert(list, 'La lista nace cerrada')
  assert.match(list, /Otros antecedentes del archivo/)
  for (const { id } of antecedentes)
    assert(list.includes('href="' + root + '?antecedente=' + id + '"'))
  const opened = render('?ficha=colina&vista=antecedentes')
  assert.match(opened, /<details class="broncesArchive" open/)
  assert.doesNotMatch(opened, /<details class="broncesFold" open/)
})

test('El chat cita una ficha pública completa y su enlace abre la misma evidencia', (t) => {
  addExamples(t, record, { ...record, id: 'ejemplo-sin-fecha', fecha: null })
  const entries = contributions(snapshot)
  const index = prepare(entries)
  const href = root + '?antecedente=ejemplo-de-prueba'
  const found = matches(index, 'canal experimental').find(
    (g) => g.id === 'aportes',
  )
  assert(found.items.some((e) => e.href === href))
  const entry = entries.find((e) => e.href === href)
  assert.equal(entry.title, record.titulo)
  assert.equal(entry.group, 'aportes')
  assert.equal(entry.day, undefined)
  assert.equal(entry.excerpt, record.texto + ' ' + record.alcance)
  assert.match(
    entry.meta,
    /^Sector de prueba · Documento del 1 \w+ 2020 · Los Bronces/,
  )
  assert.match(
    entry.meta,
    /Copia de origen sin certificar · Planilla 001, Hoja 3, Fila 20 · PDF 250, Página 15$/,
  )
  assert.equal(readEvidence(index, [{ href, text: entry.excerpt }]).length, 1)
  assert.deepEqual(readEvidence(index, [{ href, text: record.texto }]), [])

  const view = render(new URL(href, 'https://alertasanitaria.cl').search)
  for (const text of [
    record.titulo,
    record.texto,
    record.alcance,
    record.lugar,
    'Aporte ciudadano',
    'Compartir esta ficha',
    'Planilla 001',
    'Hoja 3 · Fila 20',
    'PDF 250',
    'Página 15',
    'certificación independiente',
    'dateTime="2020-03-01"',
    'dateTime="2026-11-30"',
  ])
    assert(view.includes(text), text)
  assert(view.includes('href="' + root + '"'))

  const unknownDate = entries.find(
    (e) => e.href === root + '?antecedente=ejemplo-sin-fecha',
  )
  assert.match(unknownDate.meta, /Documento sin fecha confirmada/)
  assert.equal(unknownDate.day, undefined)
  assert.doesNotMatch(unknownDate.meta, /2026/)
  assert.match(
    render('?antecedente=ejemplo-sin-fecha'),
    /Documento sin fecha confirmada/,
  )
  assert.equal(entries.find((e) => e.href === root).sections.length, 3)
  assert.match(
    render('?ficha=colina'),
    /aria-current="page" href="[^"]*ficha=colina"/,
  )
})

test('Una ficha ausente o ambigua no muestra otro hallazgo ni repite el parámetro recibido', (t) => {
  addExamples(t, record)
  for (const search of [
    '?antecedente=',
    '?antecedente=texto-reservado',
    '?antecedente=ejemplo-de-prueba&antecedente=texto-reservado',
  ]) {
    const view = render(search)
    assert.match(view, /Esta ficha no está disponible/)
    assert.doesNotMatch(
      view,
      /texto-reservado|ejemplo-de-prueba|finding-title|Compartir esta ficha/,
    )
  }
})

test('Se rechazan campos internos, referencias privadas, fechas imposibles e identificadores duplicados', () => {
  const [source] = record.fuentes
  for (const change of [
    { archivo: 'reservado.pdf' },
    { titulo: 'original.xlsx' },
    { texto: '/srv/reservado' },
    { alcance: 'https://example.org/interno' },
    { lugar: 'persona@example.org' },
    { id: 'consulta&vista=fuentes' },
    { revision: '2026-02-29' },
    { fecha: '' },
    { fuentes: [] },
    { fuentes: [{ ...source, codigo: 1 }] },
    { fuentes: [{ ...source, ruta: 'interna' }] },
    { fuentes: [{ ...source, tipo: 'Correo' }] },
    { fuentes: [{ ...source, ubicacion: ' ' }] },
  ])
    assert.throws(
      () => reviewedRecords([{ ...record, ...change }]),
      /Antecedente público inválido/,
    )
  assert.throws(() => reviewedRecords([record, record]), /fila 2/)
})

test('La compilación rechaza una cita demasiado larga sin recortar su salvedad', (t) => {
  addExamples(t, { ...record, texto: 'x'.repeat(1200) })
  assert.throws(() => contributions(snapshot), /cita completa/)
})

test('Las fichas de esta edición se recuperan completas con el título y las variantes de pregunta', async (t) => {
  const { understand, questionPlan } = await vite.ssrLoadModule(
    '/src/search/passages.ts',
  )
  const entries = contributions(snapshot)
  const index = prepare(entries)
  const api = t.mock.method(globalThis, 'fetch', async () => Response.json({}))
  const rows = entries.filter((e) => e.href.startsWith(root + '?antecedente='))
  assert.equal(rows.length, antecedentes.length)
  assert(rows.length > 0)
  for (const row of rows) {
    for (const q of [row.title, ...(row.questions ?? [])]) {
      const intent = await understand(
        index,
        q,
        '',
        [],
        new AbortController().signal,
      )
      const plan = questionPlan(index, q, intent)
      assert.deepEqual(
        plan.options.map((e) => e.href),
        [row.href],
        q,
      )
      assert.equal(plan.options[0].excerpt, row.excerpt)
      assert.equal(plan.citations.length, 1)
    }
  }
  assert.equal(api.mock.callCount(), 0)
})

test('Los documentos revisados conservan año, columna, tema y alcance al repreguntar', async (t) => {
  const { understand, questionPlan } = await vite.ssrLoadModule(
    '/src/search/passages.ts',
  )
  t.mock.method(globalThis, 'fetch', async () => Response.json({}))
  const index = prepare(contributions(snapshot))
  const past = []
  async function ask(question) {
    const intent = await understand(
      index,
      question,
      '',
      past,
      new AbortController().signal,
    )
    const plan = questionPlan(index, question, intent)
    const first = plan.options[0]
    if (first)
      past.push({
        question,
        mode: plan.mode,
        title: first.title,
        href: first.href,
        topic: plan.query,
        sources: plan.options.map((e) => e.title),
      })
    return plan.options
  }
  const [total] = await ask('¿Cuántos registros mencionan el agua?')
  assert.match(
    total.excerpt,
    /124 de 333.*26.*111.*13.*no acredita contaminación/,
  )
  assert.match(total.meta, /16112.*filas 8–1152.*O y Q/)
  const [year] = await ask('¿Y en 2017?')
  assert.match(year.excerpt, /2017 hubo 42.*2020.*13 de mayo/)
  const [source] = await ask('¿Dónde aparece eso?')
  assert.equal(source.href, year.href)
  const [report] = await ask(
    '¿Qué dicen los archivos filtrados de Los Bronces del drenaje ácido en Pérez Caldera?',
  )
  assert.match(report.meta, /285051, Página 18.*523163, Página 14/)
  assert.match(report.excerpt, /no permite ubicar.*ni confirmar una descarga/)
  assert.deepEqual(await ask('PDF 285051, página 14'), [])
  const multi = await ask('¿Qué dice el PDF 1223?')
  assert.equal(multi.length, 2)
  assert(multi.every((e) => e.meta.includes('PDF 1223, Página 15')))
  assert.deepEqual(
    await ask('¿Qué dice el documento 1223 sobre un derrame en Colina?'),
    [],
  )
})
