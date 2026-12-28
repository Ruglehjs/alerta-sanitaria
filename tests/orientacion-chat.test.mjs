import assert from 'node:assert/strict'
import { test } from 'node:test'
import snapshot from '../public/data/snapshot.json' with { type: 'json' }
import { testVite } from './vite.mjs'

const vite = await testVite('pages')
const { publication } = await vite.ssrLoadModule('/src/edition.ts')
const { searchIndex } = await vite.ssrLoadModule('/src/search/build.tsx')
const { prepare } = await vite.ssrLoadModule('/src/search/model.ts')
const { questionPlan, understand, readIntent } = await vite.ssrLoadModule(
  '/src/search/passages.ts',
)
const index = prepare(searchIndex(snapshot, publication(snapshot)))
const date = '2026-12-28'
const cover = 'Río Mapocho · Los Almendros · Manganeso total · 2026-12-23'
const ask = async (question, last, context = cover) => {
  const intent = await understand(
    index,
    question,
    context,
    last ? [last] : [],
    new AbortController().signal,
  )
  const plan = questionPlan(index, question, intent, date)
  const entry = plan.options[0]
  const turn = {
    question,
    topic: plan.query,
    period: plan.period,
    mode: plan.mode,
    title: entry?.title,
    href: plan.mode !== 'resumen' ? entry?.href : undefined,
  }
  return { intent, plan, turn }
}

test('Las preguntas abiertas se sitúan en el gráfico o en la última serie, incluso sin proveedor', async (t) => {
  const api = t.mock.method(globalThis, 'fetch', async () => Response.json({}))
  for (const question of [
    '¿Cómo vamos?',
    'como esta el agua',
    '¿Está mejor que antes?',
    'comparame las mediciones',
    'Ayúdame a entender esto',
    '¿Ha bajado?',
  ]) {
    const { intent, plan } = await ask(question)
    assert.equal(plan.scope, 'inicio', question)
    assert.equal(plan.comparison, 'period')
    assert.equal(plan.period, '2026-12-17/2026-12-23')
    assert(
      plan.options.every(
        (e) => e.measure.series === 'sma|RM-LA|mn|' && e.document,
      ),
    )
    assert.match(plan.note, /7 de 7/)
    assert.deepEqual(
      questionPlan(index, question, readIntent(intent), date),
      plan,
    )
  }
  const { turn } = await ask('¿Qué fue lo más preocupante?')
  const copper = await ask('¿Y el cobre?', turn)
  assert.equal(copper.plan.scope, 'lugar')
  assert.equal(copper.plan.period, turn.period)
  assert(copper.plan.options.every((e) => e.measure.series === 'sma|RM-LA|cu|'))
  const status = await ask('¿Ha ido mejorando?', copper.turn)
  assert.deepEqual(status.plan.options, copper.plan.options)
  assert.equal(status.plan.scope, 'anterior')
  assert.equal(api.mock.callCount(), 0)
})

test('El modelo reconoce otra forma de preguntar sin elegir la cifra ni inventar una estación', async (t) => {
  const api = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ plan: { modo: 'orientar', buscar: '', periodo: '' } }),
  )
  const answer = await ask('¿Vamos remontando o seguimos igual de mal?')
  assert.equal(api.mock.callCount(), 1)
  assert.equal(answer.plan.scope, 'inicio')
  assert(answer.plan.options.every((e) => e.measure.series === 'sma|RM-LA|mn|'))
  const unknown = await ask(
    '¿Cómo está el agua en Lugar Inventado?',
    '¿Cuál fue el cobre en Lugar Inventado?',
    '¿Hay mercurio en Los Almendros?',
    '¿Hay resultados en alimentos?',
    answer.turn,
  )
  assert.equal(unknown.plan.options.length, 0)
  assert.equal(unknown.plan.scope, undefined)
  assert.equal(
    readIntent({ ...answer.intent, scope: 'texto inyectado' }).scope,
    undefined,
  )
})

test('Sin lugar se puede partir por las novedades, cambiar a la red o ir a los antecedentes', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({}))
  const summary = await ask('Resúmeme lo más importante')
  assert.equal(summary.plan.scope, 'general')
  assert.equal(summary.plan.mode, 'resumen')
  assert(summary.plan.options.every((e) => e.document))
  const fresh = await ask('¿Qué onda con el agua hoy?')
  assert.match(
    fresh.plan.note,
    /No encontré novedades.*28 de diciembre.*27 de diciembre/,
  )
  assert.equal((await ask('¿Cómo vamos?', undefined, '')).plan.mode, 'resumen')
  const contrast = await ask('Comparar las mediciones', summary.turn)
  assert.equal(contrast.plan.scope, 'inicio')
  const tap = await ask('¿Y el agua de la llave?', contrast.turn)
  assert.equal(tap.plan.options[0].href, '/mediciones?estudio=red')
  assert.match(tap.plan.note, /plantas/)
  assert.equal(
    (await ask('¿Ya puedo tomarla?', tap.turn)).plan.mode,
    'seguridad',
  )
  assert.equal(
    (await ask('¿Y el riego?', tap.turn)).plan.options[0].href,
    '/mediciones?estudio=anam',
  )
  const archive = await ask(
    'que onda con la filtración de los bronces',
    contrast.turn,
  )
  assert.equal(archive.plan.mode, 'tema')
  assert(archive.plan.options.length > 1)
  assert(archive.plan.options.every((e) => e.href.includes('/los-bronces')))
})

test('Al pasar de los archivos al cierre de Los Bronces se sugieren noticias de la faena', async (t) => {
  const { suggestions } = await vite.ssrLoadModule('/src/search/suggestions.ts')
  const api = t.mock.method(globalThis, 'fetch', async () => Response.json({}))
  const archive = await ask(
    '¿Qué se sabe de los archivos filtrados de Los Bronces?',
  )
  const article = index.find(
    ({ entry }) =>
      entry.group === 'noticias' &&
      entry.title.includes('paralización de Los Bronces'),
  ).entry
  const question = '¿Se extendió la paralización de Los Bronces?'
  const answer = {
    mode: 'tema',
    query: 'Los Bronces SMA',
    note: '',
    options: [article],
  }
  const past = [{ ...archive.turn, answer: archive.plan }]
  const texts = suggestions(index, question, answer, past)
  assert.equal(texts.length, 3)
  assert(texts.some((s) => s.includes('Los Bronces')))
  assert(!texts.some((s) => /drenaje|archivos|registros/.test(s)))
  const before = api.mock.callCount()
  for (const text of texts) {
    const intent = await understand(
      index,
      text,
      cover,
      [
        ...past,
        {
          question,
          answer,
          title: article.title,
          topic: answer.query,
          mode: 'tema',
          href: article.href,
        },
      ],
      new AbortController().signal,
    )
    const next = questionPlan(index, text, intent, date)
    assert(next.options.length)
    assert(next.options.every((e) => e.group !== 'aportes'))
  }
  assert.equal(api.mock.callCount(), before)
})

test('Cada turno ofrece tres continuaciones distintas que resuelven sobre su propia fuente', async (t) => {
  const { suggestions } = await vite.ssrLoadModule('/src/search/suggestions.ts')
  const api = t.mock.method(globalThis, 'fetch', async () => Response.json({}))
  const seed = [
    '¿Cuánto cobre se midió en Los Almendros?',
    '¿Cómo vamos?',
    'Compara el cobre en Los Almendros y Paso Marchant',
    '¿En qué situación estamos?',
    '¿Qué se sabe del agua potable?',
    '¿Puedo tomarla?',
    '¿Qué se sabe de los archivos filtrados de Los Bronces?',
    'Resúmeme lo más importante',
    '¿Cómo está el agua en Lugar Inventado?',
    ...index
      .filter((r) => r.entry.href.includes('?antecedente='))
      .map((r) => r.entry.title),
  ]
  async function visit(question, past = []) {
    const before = api.mock.callCount()
    const intent = await understand(
      index,
      question,
      cover,
      past,
      new AbortController().signal,
    )
    const answer = questionPlan(index, question, intent, date)
    if (past.length) {
      const context = past.at(-1).question + ' → ' + question
      assert.equal(api.mock.callCount(), before, context)
      assert.ok(answer.options.length, context)
      // La URL guarda por separado los identificadores de fuentes validadas.
      const restored = readIntent(intent)
      if (answer.citations) restored.citations = answer.citations
      assert.deepEqual(
        questionPlan(index, question, restored, date).options.map(
          (e) => e.href,
        ),
        answer.options.map((e) => e.href),
        context,
      )
    }
    if (past.length >= 2) return
    const texts = suggestions(index, question, answer, past)
    assert.equal(new Set(texts).size, 3, question)
    assert(!texts.includes(question))
    assert(texts.every((q) => q.length <= 140))
    if (question === seed[0])
      assert.deepEqual(texts, [
        '¿Y la anterior?',
        'Comparar con la anterior',
        '¿Qué significa?',
      ])
    if (question === 'Comparar con la anterior')
      assert(texts.includes('Ver evolución'))
    if (question.includes('drenaje ácido') && !past.length)
      assert(texts.every((q) => /documento|concluir/.test(q)))
    if (question === '¿Cómo está el agua en Lugar Inventado?')
      assert.equal(texts[0], '¿Cómo veo el agua de mi comuna?')
    if (question === '¿Cuál fue el cobre en Lugar Inventado?')
      assert(
        texts.every((q) => /cobre.* en /.test(q) && !q.includes('Inventado')),
      )
    if (question === '¿Hay mercurio en Los Almendros?')
      assert(texts.every((q) => q.includes('Los Almendros')))
    if (question === '¿Hay resultados en alimentos?')
      assert(texts.every((q) => /cultivos|lechugas/.test(q)))
    const entry = answer.options[0]
    const turn = {
      question,
      answer,
      mode: answer.mode,
      title: entry?.title || '',
      topic: answer.query,
      href: answer.mode === 'resumen' ? undefined : entry?.href,
      period: answer.period,
    }
    for (const q of texts) await visit(q, [...past, turn])
  }
  for (const q of seed) await visit(q)
})
