import assert from 'node:assert/strict'
import { test } from 'node:test'
import snapshot from '../public/data/snapshot.json' with { type: 'json' }
import { testVite } from './vite.mjs'

const vite = await testVite('pages')
const { publication } = await vite.ssrLoadModule('/src/edition.ts')
const { searchIndex } = await vite.ssrLoadModule('/src/search/build.tsx')
const { prepare } = await vite.ssrLoadModule('/src/search/model.ts')
const { questionPlan, resolveIntent, understand, readIntent } =
  await vite.ssrLoadModule('/src/search/passages.ts')
const index = prepare(searchIndex(snapshot, publication(snapshot)))
const day = '2026-12-27'
const cover = 'Río Mapocho · Bocatoma San Enrique · Manganeso · 2026-12-27'
function ask(q, previous, model = null, context = '') {
  const intent = resolveIntent(index, q, model, previous, context)
  return questionPlan(index, q, intent, day)
}
function turn(plan) {
  const primary = plan.options[0]
  return {
    mode: plan.mode,
    href: primary.href,
    topic: plan.query,
    title: primary.title,
    period: plan.period,
    question: '',
  }
}
test('El chat contrasta dos tomas y explica el cambio frente al límite original', async (t) => {
  const api = t.mock.method(globalThis, 'fetch', async () => Response.json({}))
  const original = ask(
    '¿Cuánto cobre total se midió en Los Almendros el 23 de diciembre de 2026?',
  )
  const last = turn(original)
  for (const q of ['Comparar con la anterior', '¿Qué significa?']) {
    const plan = await understand(
      index,
      q,
      cover,
      [last],
      new AbortController().signal,
    )
    const result = questionPlan(index, q, plan, day)
    assert.equal(result.options[0].href, last.href)
    assert.match(result.note, /riego/)
    assert.match(result.note, /3,18 mg\/L/)
    if (result.mode === 'evolucion') {
      assert.equal(result.comparison, 'change')
      assert.match(
        result.note,
        /bajó 2,4 mg\/L.*43,01 %.*5,58.*sobre el límite de riego/,
      )
      assert.equal(result.options[1].day, '2026-12-22')
    } else {
      assert.equal(result.mode, 'analisis')
      assert.match(result.note, /2,98 mg\/L sobre/)
    }
    assert.deepEqual(questionPlan(index, q, readIntent(plan), day), result)
  }
  assert.equal(api.mock.callCount(), 0)
})

test('La escala de una toma y el recuento de las que superaron el límite son preguntas distintas', () => {
  const last = turn(
    ask(
      '¿Cuánto cobre total se midió en Los Almendros el 23 de diciembre de 2026?',
    ),
  )
  for (const q of [
    '¿Cuántas veces el límite es eso?',
    '¿Es mucho?',
    '¿Y eso es bueno o malo?',
  ]) {
    const result = ask(q, last)
    assert.equal(result.options[0].href, last.href, q)
    assert.match(result.note, /15,9 veces el límite de riego/, q)
  }
  for (const q of [
    '¿Cuántas veces superó el límite?',
    '¿En cuántas mediciones superó el límite?',
  ]) {
    const result = ask(q, last)
    assert.equal(result.mode, 'excesos')
    assert.match(result.note, /15 de 15 mediciones comparables/)
  }
  const since = ask('¿Cómo evolucionó desde el 15 de diciembre?', last)
  assert.equal(since.options.at(-1).day, '2026-12-15')
  assert.equal(since.options[0].day, '2026-12-23')
  assert.match(since.note, /9 de 9/)
  const week = ask('¿Cómo ha estado esta semana?', last)
  assert.match(week.note, /3 de 3/)
  const summary = ask('¿Qué conclusión sacas en simple?', turn(since))
  assert.deepEqual(summary.options, since.options)
  assert.match(
    summary.note,
    /terminó más alto.*No fue una subida sostenida.*9 de 9.*no explican la causa/,
  )
  const early = turn(
    ask(
      '¿Cuánto cobre total se midió en Los Almendros el 9 de diciembre de 2026?',
    ),
  )
  assert.match(
    ask('¿Cuánto bajó respecto del día anterior?', early).note,
    /No encontré.*día anterior/,
  )
})

test('El período incluye el máximo intermedio y las fuentes de las dos fechas', () => {
  for (const text of [
    'entre el 9 y el 23 de diciembre de 2026',
    'del 9 al 23 de diciembre',
    'del 9 de diciembre de 2026 al 23 de diciembre de 2026',
    'entre 09/12/2026 y 23/12/2026',
  ]) {
    const q =
      '¿Qué conclusiones se pueden sacar de las mediciones de cobre total en Los Almendros ' +
      text +
      '?'
    const r = ask(q)
    assert.equal(r.comparison, 'period', text)
    assert.match(
      r.note,
      /45,64 %.*subidas y bajadas.*180 mg\/L.*19 dic.*15 de 15/,
    )
    assert.deepEqual(
      r.options.map((o) => o.day),
      ['2026-12-23', '2026-12-19', '2026-12-09'],
    )
    assert(
      r.options.every(
        (o) => o.document && o.measure.series === 'sma|RM-LA|cu|',
      ),
    )
  }
  assert.match(
    ask(
      'Compara el cobre en Los Almendros entre el 8 y el 23 de diciembre de 2026',
    ).note,
    /cada fecha/,
  )
  const few = ask(
    'Compara las últimas 3 mediciones de cobre total en Los Almendros',
  )
  assert.equal(few.options.at(-1).day, '2026-12-21')
  assert.match(few.note, /3 de 3/)
})

test('Conserva el tipo de agua y reconoce el cruce de la referencia en San Enrique', () => {
  const result = ask(
    'Compara el manganeso de hoy con ayer en la bocatoma San Enrique',
  )
  assert.equal(result.options.length, 2)
  assert(
    result.options.every(
      (r) =>
        r.measure.series.startsWith('siss|') && r.measure.kind === 'sample',
    ),
  )
  assert.match(
    result.note,
    /0,131 mg\/L.*21,8 %.*sobre el límite de captación.*por debajo/,
  )
  assert.deepEqual(
    ask('Compara el manganeso en San Enrique con ayer').options,
    result.options,
  )
  assert.match(ask('¿Qué significa?', turn(result)).note, /agua cruda/)
  assert.match(
    ask('¿Qué conclusiones puedes sacar del gráfico?', undefined, null, cover)
      .note,
    /San Enrique/,
  )
  assert.equal(
    ask('¿Es seguro beber esa agua?', turn(result)).mode,
    'seguridad',
  )
  assert.equal(
    ask('¿Qué significa?', turn(result), {
      modo: 'seguridad',
      buscar: 'agua',
      periodo: '',
    }).mode,
    'seguridad',
  )
  const constrained = ask('¿Puedes poner eso en perspectiva?', turn(result), {
    modo: 'analisis',
    buscar: 'Los Almendros',
    periodo: '',
  })
  assert.equal(constrained.options[0].href, result.options[0].href)
  for (const q of [
    '¿Cómo ves esa cifra en relación con el límite?',
    '¿Me lo puedes explicar en simple?',
    '¿Qué nos dice ese resultado?',
  ]) {
    const next = ask(q, turn(result))
    assert.equal(next.mode, 'analisis', q)
    assert.equal(next.options[0].href, result.options[0].href, q)
    assert.match(next.note, /captación/)
  }
})

test('Un plazo o la causa de un incidente requiere documentos, incluso después de comparar tomas', () => {
  const previous = turn(
    ask('Compara el cobre en Los Almendros y Paso Marchant'),
  )
  for (const q of [
    '¿Qué diferencia había entre los plazos de Quilapilún?',
    '¿Y según la DGA eso alcanzaba para saber de dónde venían los metales?',
    '¿Cuánto del rebalse de Colina llegó al río?',
  ]) {
    const response = ask(q, previous, {
      modo: 'analisis',
      buscar: '',
      periodo: '',
    })
    assert.equal(response.mode, 'tema', q)
    assert(response.options.every((item) => !item.measure))
  }
})

test('Entre lugares alinea parámetro y estudio, distingue las fracciones y evita cruces falsos', () => {
  const r = ask(
    'Compara el cobre en Los Almendros y Paso Marchant el 23 de diciembre',
  )
  assert.equal(r.comparison, 'sites')
  assert.deepEqual(
    r.options.map((x) => x.measure.value),
    [3.18, 6.57],
  )
  assert.match(r.note, /3,39 mg\/L.*mayor/)
  assert.doesNotMatch(r.note, /%/)
  const follow = ask('¿Y comparado con Paso Marchant?', turn(r))
  assert.equal(follow.comparison, 'sites')
  assert.deepEqual(follow.options, r.options)
  const reverse = ask(
    '¿Fue más alto en Paso Marchant o en Los Almendros?',
    turn(r),
  )
  assert.deepEqual(reverse.options, r.options)
  assert.match(reverse.note, /Paso Marchant.*3,39 mg\/L.*mayor/)
  const next = ask('Compara el cobre de Paso Marchant con la anterior', turn(r))
  assert.equal(next.comparison, 'change')
  assert(next.options.every((o) => o.measure.series === 'sma|SF-PMS|cu|'))
  assert.equal(
    ask('¿Y comparado con Lugar Inventado?', turn(r)).options.length,
    0,
  )
  const fractions = ask('Compara manganeso total con disuelto en Los Almendros')
  assert.equal(fractions.options.length, 2)
  assert.equal(fractions.options[0].meta, fractions.options[1].meta)
  assert.match(fractions.note, /no se aplica al valor disuelto/)
  const mixed = ask('Compara cobre y manganeso en Los Almendros')
  assert.equal(mixed.options.length, 2)
  assert.match(mixed.note, /propia referencia/)
  const invalid = ask('Compara el manganeso entre Los Almendros y San Enrique')
  assert.doesNotMatch(invalid.note, /%|bajó|subió/)
  const unknown = ask('Compara cobre entre Los Almendros y Lugar Inventado')
  assert.equal(unknown.options.length, 0)
  assert.match(unknown.note, /ambos nombres/)
  assert.equal(
    ask('Compara el cobre de los almendros con ayer').options.length,
    0,
  )
})
