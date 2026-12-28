import assert from 'node:assert/strict'
import test from 'node:test'
import snapshot from '../public/data/snapshot.json' with { type: 'json' }
import { testVite } from './vite.mjs'

const vite = await testVite('pages')
const { searchIndex } = await vite.ssrLoadModule('/src/search/build.tsx')
const { prepare, passageId } = await vite.ssrLoadModule('/src/search/model.ts')
const {
  questionPlan,
  readIntent,
  understand,
  selectExplanation,
  readExplanation,
} = await vite.ssrLoadModule('/src/search/passages.ts')
const { suggestions } = await vite.ssrLoadModule('/src/search/suggestions.ts')
const index = prepare(searchIndex(snapshot))
const today = '2026-12-28'
const cover = 'Río Mapocho · Los Almendros · Manganeso total · 2026-12-23'
const controller = new AbortController()
const find = (predicate) => index.find(({ entry }) => predicate(entry)).entry
const spill = find((e) => e.milestone === 'spill')

function conversation(page = '/', context = cover) {
  const past = []
  return async (question) => {
    const intent = await understand(
      index,
      question,
      context,
      past,
      controller.signal,
      page,
    )
    const plan = questionPlan(index, question, intent, today)
    assert.deepEqual(
      questionPlan(index, question, readIntent(intent), today),
      plan,
      question,
    )
    const [first] = plan.options
    const choices = suggestions(index, question, plan, past)
    assert.equal(new Set(choices).size, 3)
    past.push({
      question,
      answer: plan,
      mode: plan.mode,
      topic: plan.query,
      title: first?.title,
      href: first?.href,
      sources:
        plan.options.length > 1 ? plan.options.map((e) => e.title) : undefined,
    })
    return { ...plan, choices }
  }
}

test('La conversación conserva el hecho, separa los cargos de la culpa y permite intercalar definiciones', async (t) => {
  const api = t.mock.method(globalThis, 'fetch', async () => Response.json({}))
  const ask = conversation()
  const start = await ask('¿Quién era presidente cuando pasó esto?')
  assert.match(start.note, /25 de noviembre de 2026.*José Antonio Kast/)
  assert.equal(start.options[0].href, spill.href)
  assert.match(start.options[0].referenceLink[1], /bcn.cl/)
  assert(start.choices.includes('¿Dónde fue esto?'))
  const company = await ask('¿Quién era responsable?')
  assert.match(company.note, /Anglo American Sur S.A./)
  assert.match(company.note, /cargos.*resolución final/)
  assert.equal(company.options[0].milestone, 'charges')
  assert.match(
    (await ask('¿Quién se hace responsable?')).note,
    /Anglo American Sur/,
  )
  const authority = await ask('¿Qué autoridades intervinieron?')
  assert.match(authority.note, /SMA.*DGA.*Salud/)
  assert(authority.options.every((e) => e.day && e.document))
  assert.equal(
    (await ask('¿Qué es una bocatoma?')).options[0].title,
    'Bocatoma',
  )
  assert.match(
    (await ask('¿Dónde fue esto?')).note,
    /Lo Barnechea.*San Francisco.*Mapocho/,
  )
  assert.match((await ask('¿Qué es esto?')).note, /bombas.*solución ácida/)
  const role = await ask('¿Quién era el representante legal?')
  assert.match(
    role.note,
    /Arman Singh Barha.*no prueba responsabilidad personal/,
  )
  assert.equal(role.options[0].referenceLink[1], spill.company.source[1])
  assert.match((await ask('¿Y el presidente?')).note, /José Antonio Kast/)
  assert.equal(api.mock.callCount(), 0)
})

test('Cada aprobación de Los Bronces conserva su fecha, organismo y gobierno', async () => {
  const ask = conversation()
  const permits = await ask(
    '¿Quién era presidente cuando se aprobó Los Bronces?',
  )
  assert.equal(permits.options.length, 2)
  assert.match(permits.options[0].meta, /2023.*Gabriel Boric/)
  assert.match(permits.options[1].meta, /2007.*Michelle Bachelet/)
  assert.match(
    (await ask('¿Y en 2007?')).note,
    /26 de noviembre de 2007.*Michelle Bachelet/,
  )
  assert.match((await ask('¿Qué autoridad intervino?')).note, /Conama/)
  assert.match(
    (await ask('¿Quién gobernaba cuando se aprobó Los Bronces Integrado?'))
      .note,
    /17 de abril de 2023.*Gabriel Boric/,
  )
  assert.match(
    (await ask('¿Quién era presidente cuando Anglo compró Los Bronces?')).note,
    /Ricardo Lagos/,
  )
})

test('Un hito regional prima sobre la portada. Una noticia solo acredita su fecha de publicación', async () => {
  const loa = find(
    (e) => e.href.startsWith('/rios/loa/cronologia?') && e.day === '1997-03-12',
  )
  const ask = conversation(loa.href)
  assert.match(
    (await ask('¿Quién era presidente cuando pasó esto?')).note,
    /Eduardo Frei Ruiz-Tagle/,
  )
  assert.match((await ask('¿Y dónde ocurrió?')).note, /Antofagasta/)
  assert.match(
    (await ask('¿Dónde fue el derrame de Los Bronces?')).note,
    /Lo Barnechea/,
  )
  assert.match((await ask('¿Dónde queda el río Maipo?')).note, /Valparaíso/)
  const news = find(
    (e) => e.group === 'noticias' && e.href.includes('pagina=') && e.day,
  )
  const article = conversation(news.href.replace(/pagina=\d+&/, ''))
  const answer = await article('¿Quién era presidente cuando pasó esto?')
  assert.match(answer.note, /fecha de publicación/)
  assert.equal(answer.options[0].href, news.href)
  assert.match(
    (await ask('¿Quién era presidente en Quilapilún?')).note,
    /11 de marzo de 2019.*Sebastián Piñera/,
  )
  assert.match(
    (await ask('¿Quién gobernaba cuando ocurrió el rebalse de Colina?')).note,
    /1 de enero de 2019.*2 de enero de 2019.*Sebastián Piñera/,
  )
})

test('En los cambios de mando se distingue el día y se descartan fechas y enlaces insuficientes', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({}))
  const ask = conversation()
  assert.match(
    (await ask('¿Quién era presidente en 2022?')).note,
    /Sebastián Piñera.*Gabriel Boric/,
  )
  assert.match(
    (await ask('¿Quién era presidente el 10 de marzo de 2026?')).note,
    /Gabriel Boric/,
  )
  assert.match(
    (await ask('¿Quién era presidente el 11 de marzo de 2026?')).note,
    /José Antonio Kast/,
  )
  assert.equal(
    (await ask('¿Quién era presidente el 20 de enero de 2029?')).options.length,
    0,
  )
  assert.equal(
    (await ask('¿Quién era presidente el 31 de febrero de 2026?')).options
      .length,
    0,
  )
  assert.doesNotMatch(
    (await ask('¿Quién era presidente de Francia en 2007?')).note,
    /Bachelet/,
  )
  const noContext = await conversation('/contacto', '')('¿Dónde pasó esto?')
  assert.equal(noContext.options.length, 0)
  assert.match(noContext.note, /qué hecho/)
  for (const anchor of ['//otro.cl', '/no-existe', 'https://otro.cl']) {
    const intent = readIntent({
      modo: 'contexto',
      buscar: '',
      periodo: '',
      anchor,
    })
    assert.equal(
      questionPlan(index, '¿Dónde ocurrió?', intent, today).options.length,
      0,
    )
  }
  const safe = await ask('¿Qué es esto? ¿Puedo beber esta agua?')
  assert.equal(safe.mode, 'seguridad')
})

test('Las palabras del glosario se explican con una ficha enlazable, incluso sin IA', async (t) => {
  const api = t.mock.method(globalThis, 'fetch', async () => Response.json({}))
  const ask = conversation()
  for (const [query, answer] of [
    ['¿Qué es la SMA?', /Superintendencia del Medio Ambiente/],
    ['¿Y la DGA?', /Dirección General de Aguas/],
    ['¿Qué significa RCA?', /Resolución de Calificación Ambiental/],
    ['¿Qué es Los Bronces?', /faena minera en Lo Barnechea/],
    ['¿Qué significa mg/L?', /miligramos por litro/],
    ['¿Qué significa el signo <?', /cero/],
    ['Explícame el pH en simple', /ácida o alcalina/],
    ['¿Cuál es la diferencia entre cobre total y disuelto?', /filtrar el agua/],
    ['¿Qué son los relaves?', /roca molida/],
    ['¿Qué es la captación?', /antes del tratamiento/],
  ]) {
    const { options } = await ask(query)
    assert.equal(options.length, 1, query)
    assert.match(options[0].excerpt, answer, query)
    assert.match(
      options[0].href,
      /^\/fuentes\?seccion=glosario-del-agua&termino=/,
    )
    assert(options[0].document)
  }
  assert.equal(api.mock.callCount(), 0)
})

test('Se conserva la toma al preguntar dónde se midió y el modelo solo elige un concepto aplicable', async (t) => {
  const ask = conversation()
  const intro = await ask('¿Qué es esto?')
  assert.match(intro.note, /Manganeso total en Los Almendros.*mg\/L.*riego/)
  const place = await ask('¿Dónde se tomó la muestra?')
  assert.match(place.note, /Los Almendros.*cuenca del Mapocho/)
  assert.equal(place.options[0].href, intro.options[0].href)
  const q = 'Compara con la anterior'
  const plan = await ask(q)
  assert.equal(plan.mode, 'evolucion')
  const original = structuredClone(plan)
  let selected = 1
  const api = t.mock.method(globalThis, 'fetch', async (_, init) => {
    const { mode, context, options } = JSON.parse(init.body)
    assert.equal(mode, 'explain')
    assert.equal(context, plan.note)
    assert(options.length > 1 && options.length <= 5)
    assert(!JSON.stringify(options).includes('http'))
    return Response.json({ selection: selected, content: 'falso' })
  })
  const choice = await selectExplanation(index, q, plan, controller.signal)
  assert.equal(api.mock.callCount(), 1)
  assert(choice.terms)
  assert.deepEqual(
    readExplanation(index, plan, passageId(choice, choice.excerpt)),
    choice,
  )
  const foreign = find((e) => e.title === 'ACHIPIA')
  assert.equal(
    readExplanation(index, plan, passageId(foreign, foreign.excerpt)),
    undefined,
  )
  selected = 27
  assert.equal(
    await selectExplanation(index, '¿Cuánto cambió?', plan, controller.signal),
    undefined,
  )
  assert.deepEqual(plan, original)
})

const { guidance } = await vite.ssrLoadModule('/src/search/guidance.ts')

test('Una duda cotidiana recibe ayuda concreta para ese uso o ese lugar sin gastar cuota', async (t) => {
  const api = t.mock.method(globalThis, 'fetch', async () => Response.json({}))
  for (const [question, expected, path] of [
    ['Hola, ¿qué te puedo preguntar?', /qué pasó/, '/rios'],
    [
      '¿Puedo beber agua en Las Condes?',
      /red de tu sector/,
      '/zona?comuna=Las+Condes',
    ],
    ['¿Es seguro comer lechugas?', /alimento/, '/mediciones?estudio=alimentos'],
    [
      '¿Podemos regar la huerta?',
      /canal y la fecha/,
      '/mediciones?estudio=anam',
    ],
    ['¿Puedo nadar en el río Loa?', /autoridad sanitaria/, '/rios/loa'],
    ['¿Puede mi perro beber agua?', /este uso/, '/rios'],
    ['¿Puedo ducharme?', /ducha/, '/mediciones?estudio=red'],
    ['¿Esto afecta a mi familia?', /uso/, '/mediciones'],
  ]) {
    const plan = await conversation()(question)
    const help = guidance(index, question, plan, today)
    assert.match(help.note, expected, question)
    assert(
      help.links.some((link) => link[1] === path),
      question,
    )
    assert(!help.related)
  }
  const response = await conversation()('Vivo en Las Condes, ¿cómo me afecta?')
  assert.equal(response.options[0].href, '/zona?comuna=Las+Condes')
  assert.match(response.options[0].excerpt, /Aguas Andinas/)
  assert.equal(api.mock.callCount(), 0)
})

test('El chat distingue dónde reclamar de una pregunta por una denuncia histórica', async (t) => {
  const api = t.mock.method(globalThis, 'fetch', async () => Response.json({}))
  const { wantsHelpReporting } = await vite.ssrLoadModule(
    '/src/search/guidance.ts',
  )
  assert.equal(wantsHelpReporting('quien denuncio el derrame'), false)
  for (const [question, helpText, link] of [
    [
      '¿A quién reclamo?',
      /qué viste/,
      'https://portal.sma.gob.cl/index.php/portal-ciudadano/denuncia/',
    ],
    [
      '¿Dónde puedo denunciar un derrame?',
      /Medio Ambiente/,
      'https://portal.sma.gob.cl/index.php/portal-ciudadano/denuncia/',
    ],
    [
      '¿Qué hago si el agua sale turbia?',
      /sector, la hora/,
      'https://www.chileatiende.gob.cl/fichas/4674',
    ],
    [
      '¿Cómo reclamar por el agua de la llave?',
      /SISS/,
      'https://www.chileatiende.gob.cl/fichas/4674',
    ],
  ]) {
    const plan = await conversation()(question)
    const help = guidance(index, question, plan, today)
    assert.match(help.note, helpText, question)
    assert(
      help.links.some(([, href]) => href === link),
      question,
    )
  }
  assert.equal(api.mock.callCount(), 0)
})

test('Sin una cita directa, el chat distingue los antecedentes de la respuesta pedida', async () => {
  const missing = {
    mode: 'tema',
    query: '',
    note: '',
    options: [],
    citations: [],
  }
  const question = '¿Cuánto costó la reparación en Quilapilún?'
  const help = guidance(index, question, missing, today)
  assert.match(help.note, /contrato.*factura/)
  assert.equal(help.heading, 'Antecedente relacionado')
  assert.deepEqual(
    guidance(index, question, { ...missing, mode: 'fuera' }, today),
    help,
  )
  assert.equal(
    help.related.href,
    '/aportes-ciudadanos/los-bronces?ficha=quilapilun',
  )
  assert.deepEqual(missing.options, [])
  assert.deepEqual(missing.citations, [])
  const station = guidance(
    index,
    '¿Hay amoníaco en Los Almendros?',
    missing,
    today,
  )
  assert.match(station.heading, /Los Almendros/)
  assert.match(station.note, /hay registros de/)
  assert.doesNotMatch(station.note, /amoníaco/i)
  const other = guidance(
    index,
    '¿Por qué se contaminó el río Loa?',
    missing,
    today,
  )
  assert.equal(other.related.title, 'Río Loa')
  assert(!JSON.stringify(other).includes('Los Bronces'))
  const outside = guidance(
    index,
    'Dame el domicilio del gerente de Los Bronces',
    missing,
    today,
  )
  assert(!outside.related)
  for (const text of [
    'ZXY',
    '¿Qué significa esta sigla?',
    '¿Quién pagó?',
    '¿Quién lo multó?',
    '¿Cómo llego?',
    '¿Qué hora es?',
  ]) {
    const help = guidance(index, text, missing, today)
    assert(help.note && help.links.length >= 2)
    assert(help.links.every(([, href]) => /^\/(?!\/)/.test(href)))
  }
})

test('El glosario se obtiene del texto de la ficha y cada término tiene su propio enlace', async () => {
  const ask = conversation()
  const result = await ask('¿Qué conceptos se hablan ahí?')
  assert(result.options.some((e) => e.title === 'Manganeso'))
  assert(result.options.some((e) => e.title === 'mg/L'))
  assert(!result.options.some((e) => e.title === 'Los Bronces'))
  const terms = index.filter((r) => r.entry.terms)
  assert.equal(new Set(terms.map((r) => r.entry.href)).size, terms.length)
  for (const { entry } of terms) {
    const question = '¿Qué significa ' + entry.title + '?'
    const answer = await conversation()(question)
    assert.equal(answer.options[0]?.href, entry.href, question)
    assert(entry.excerpt && entry.meta && entry.document)
    assert(!guidance(index, question, answer, today))
  }
})
