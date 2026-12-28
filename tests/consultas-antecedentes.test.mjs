import assert from 'node:assert/strict'
import test from 'node:test'
import { testVite } from './vite.mjs'

const vite = await testVite('pages')
const { prepare } = await vite.ssrLoadModule('/src/search/model.ts')
const { understand, questionPlan, readEvidence } = await vite.ssrLoadModule(
  '/src/search/passages.ts',
)

// Datos inventados. No depender del número de documentos ni del contenido
// de las fichas que estén habilitadas en la edición en curso.
const path = '/aportes-ciudadanos/los-bronces?antecedente='
const caveat = 'La referencia indica dónde buscar. No confirma un incidente.'
const first = {
  group: 'aportes',
  href: path + 'revisiones',
  title: 'Revisión de las compuertas',
  meta: 'Canal Azul · Documento del 3 mar 2024 · Los Bronces · Copia de origen sin certificar · PDF 728391, página 42 · Planilla adjunta 50239, hoja 2, fila 91',
  excerpt: 'El índice menciona una revisión de las compuertas. ' + caveat,
}
const other = {
  ...first,
  href: path + 'caminos',
  title: 'Caminos de acceso',
  meta: 'Cerro Rojo · Documento sin fecha confirmada · Los Bronces · Copia de origen sin certificar · Presentación 72116, lámina 8 · PDF 74392, página 43',
  excerpt: 'El índice menciona los caminos de acceso. ' + caveat,
}
const index = prepare([other, first])
const turn = {
  question: '¿Qué dice el PDF 728391?',
  mode: 'tema',
  topic: first.title,
  title: first.title,
  href: first.href,
}

async function ask(question, past = [], edition = index) {
  const intent = await understand(
    edition,
    question,
    '',
    past,
    new AbortController().signal,
  )
  return questionPlan(edition, question, intent)
}

test('El código, el tipo y la ubicación pertenecen a la misma referencia', async (t) => {
  const api = t.mock.method(globalThis, 'fetch', async () => Response.json({}))
  for (const [question, expected] of [
    ['¿Qué dice el documento 728391 en la página 42?', first],
    ['¿Qué hay en la pág. 42 del PDF N° 728391?', first],
    ['¿Qué contiene el archivo 50239?', first],
    ['¿En qué página del PDF 728391?', first],
    ['Muéstrame la fila 91 de la planilla 50239', first],
    ['¿Cuál es la fuente de la página 43?', other],
    ['Presentación 72116, diapositiva 8', other],
    ['¿Qué se sabe de las compuertas del Canal Azul?', first],
    [
      '¿Qué dicen los archivos filtrados de Los Bronces sobre las compuertas de Canal Azul?',
      first,
    ],
    [
      '¿Qué dicen los documentos sobre los caminos de acceso en Cerro Rojo?',
      other,
    ],
  ]) {
    const plan = await ask(question)
    assert.equal(plan.mode, 'tema', question)
    assert.deepEqual(plan.options, [expected], question)
    assert.equal(plan.digest, true)
    assert.deepEqual(
      plan.citations,
      readEvidence(index, [{ href: expected.href, text: expected.excerpt }]),
    )
    assert.deepEqual(
      questionPlan(index, question).options,
      [expected],
      question,
    )
  }
  assert.equal(api.mock.callCount(), 0)
})

test('El seguimiento conserva la ficha completa y permite cambiar de documento', async (t) => {
  const api = t.mock.method(globalThis, 'fetch', async () => Response.json({}))
  for (const question of [
    '¿Y la fuente?',
    '¿En qué página?',
    '¿Y de qué fecha?',
    '¿De qué fecha es?',
    '¿Dónde aparece eso?',
    '¿Y de cuándo es?',
    '¿Qué se puede concluir?',
    '¿Y la página 42?',
    '¿Qué dice esa ficha?',
  ]) {
    const plan = await ask(question, [turn])
    assert.deepEqual(plan.options, [first], question)
    assert.ok(plan.options[0].excerpt.endsWith(caveat))
  }
  const next = await ask('¿Y qué dice el documento 72116?', [turn])
  assert.deepEqual(next.options, [other])
  assert.equal(api.mock.callCount(), 0)
  assert.deepEqual((await ask('¿Y la página 43?', [turn])).options, [])
  assert.deepEqual(
    (await ask('¿Y la fuente?', [turn], prepare([other]))).options,
    [],
  )
  assert.deepEqual(
    (
      await ask('¿Y la fuente?', [
        {
          ...turn,
          sources: [first.title, other.title],
        },
      ])
    ).options,
    [],
  )
})

test('El tema puede figurar en el texto y los recuentos conservan sus columnas', async (t) => {
  const api = t.mock.method(globalThis, 'fetch', async () => Response.json({}))
  const report = {
    ...first,
    href: path + 'revision',
    title: 'Temas del índice',
    meta: 'Valle Verde · Documento sin fecha confirmada · PDF 621, página 37',
    excerpt:
      'El índice menciona el drenaje ácido y los sulfatos en el valle. ' +
      caveat,
  }
  const numbers = {
    ...other,
    href: path + 'registros',
    title: '¿Cuántos registros mencionan agua y en qué columna?',
    meta: 'Valle Verde · Documento sin fecha confirmada · Planilla adjunta 716589, Adjunto 0, hoja Data 2015-2019, filas 5–1532, columnas C y F',
    excerpt:
      'Agua figura en 33 de 805 registros de Medio afectado y en 74 de Tipo de contaminante. Las columnas pueden incluir los mismos registros.',
  }
  const annual = {
    ...numbers,
    href: path + 'registros-anuales',
    title: '¿Cuántos registros mencionan agua en 2015?',
    meta: 'Valle Verde · Documento sin fecha confirmada · Planilla 80215, fila 4',
    excerpt: 'En 2015 hay 6 registros. ' + caveat,
  }
  const edition = prepare([annual, report, numbers])
  const past = [{ ...turn, title: report.title, href: report.href }]
  assert.deepEqual((await ask('¿Y los sulfatos?', past, edition)).options, [
    report,
  ])
  for (const [question, expected] of [
    [
      '¿Qué dicen los documentos sobre el drenaje ácido en Valle Verde?',
      report,
    ],
    ['¿Qué se sabe de los sulfatos de Valle Verde?', report],
    ['¿Cuántos registros mencionan el agua?', numbers],
    ['¿Cuántos registros mencionan agua y en qué columna?', numbers],
    ['¿Cuántos registros mencionan el agua en 2015?', annual],
    ['¿Qué figura en las filas 5 a 1532 de la planilla 716589?', numbers],
    [
      '¿Qué dice la hoja Data 2015-2019 de la planilla adjunta 716589?',
      numbers,
    ],
    [
      '¿Qué dice el adjunto 0 de la planilla 716589 sobre medio afectado?',
      numbers,
    ],
  ]) {
    const plan = await ask(question, [], edition)
    assert.deepEqual(plan.options, [expected], question)
    assert.equal(plan.note, '')
  }
  assert.equal(api.mock.callCount(), 0)
  assert.deepEqual((await ask('¿Y el cobre?', past, edition)).options, [])
  assert.deepEqual(
    (await ask('¿Y los sulfatos del Cerro Rojo?', past, edition)).options,
    [],
  )
  for (const question of [
    '¿Cuántos registros mencionan el agua en 2021?',
    '¿Cuántos registros suman ambas columnas?',
    '¿Qué dice la fila 51 de la planilla 716589?',
    '¿Qué dice la hoja Data 2017-2019 de la planilla adjunta 716589?',
    '¿Cuál es el valor de los sulfatos en Valle Verde?',
  ])
    assert.deepEqual((await ask(question, [], edition)).options, [], question)
})

const unsupported = [
  '¿Qué dice el documento 72839?',
  '¿Qué dice el documento 728391 en la página 4?',
  '¿Qué dice la planilla 728391?',
  '¿Qué dice el PDF 728391 en la fila 91?',
  '¿Qué figura en la página 42 de la planilla 50239?',
  '¿Qué dice el documento 728391 sobre Cerro Rojo?',
  '¿Qué dicen las fichas sobre las compuertas de Cerro Rojo?',
  '¿Qué se sabe de las compuertas del Canal Azul y el derrame?',
  '¿Hubo un derrame en el Canal Azul según el documento 728391?',
  '¿No hubo un derrame según el documento 728391?',
  '¿Qué precio tiene el documento 728391?',
  '¿Cuánto costaron las compuertas de Canal Azul?',
  '¿Qué medición de cobre hay en el documento 728391?',
  '¿Qué dice hoy el PDF 728391?',
  '¿Qué dice el documento 728391 del 12 de mayo de 2021?',
  '¿Qué dice el documento 728391 sobre el año 2020?',
  '¿Es seguro beber agua según el documento 728391?',
]

test('Una coincidencia parcial o ambigua no acredita el hecho preguntado', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({}))
  for (const question of unsupported) {
    assert.deepEqual((await ask(question, [turn])).options, [], question)
    assert.deepEqual(questionPlan(index, question).options, [], question)
  }
  const duplicate = prepare([first, { ...first, href: path + 'otra' }])
  for (const question of [
    '¿Qué dice el documento 728391?',
    '¿Qué dice la página 42?',
    '¿Qué se sabe de las compuertas del Canal Azul?',
  ])
    assert.deepEqual((await ask(question, [], duplicate)).options, [], question)
})

test('Las citas requieren el texto completo y la misma edición, incluida la salvedad', () => {
  const question = turn.question
  const evidence = [{ href: first.href, text: first.excerpt }]
  const intent = {
    modo: 'tema',
    buscar: 'compuertas',
    periodo: '',
    citations: readEvidence(index, evidence),
  }
  assert.deepEqual(questionPlan(index, question, intent).options, [first])
  assert.deepEqual(
    readEvidence(index, [
      { ...evidence[0], text: first.excerpt.replace(caveat, '') },
    ]),
    [],
  )
  assert.deepEqual(
    questionPlan(index, question, { ...intent, citations: [] }).options,
    [],
  )
  for (const entry of [
    { ...first, meta: first.meta.replace('42', '41') },
    { ...first, excerpt: first.excerpt + ' Rectificación.' },
    { ...first, href: path + 'otra' },
  ])
    assert.deepEqual(
      questionPlan(prepare([entry]), question, intent).options,
      [],
    )
  for (const otherQuestion of unsupported) {
    assert.deepEqual(
      questionPlan(index, otherQuestion, intent).options,
      [],
      otherQuestion,
    )
  }
})

test('Una respuesta ya sustentada conserva sus fuentes aunque haya otra ficha sobre el tema', async (t) => {
  const source = {
    group: 'noticias',
    href: '/noticias/revision',
    title: 'Revisión de las compuertas de Canal Azul',
    meta: 'Comunicado del organismo',
    excerpt: 'El organismo anunció que revisará las compuertas.',
  }
  const edition = prepare([first, source])
  const question = '¿Qué se sabe de las compuertas del Canal Azul?'
  const citations = readEvidence(edition, [
    { href: source.href, text: source.excerpt },
  ])
  const answer = questionPlan(edition, question, {
    modo: 'tema',
    buscar: 'compuertas canal azul',
    periodo: '',
    citations,
  })
  assert.deepEqual(answer.options, [source])
  assert.deepEqual(answer.citations, citations)
  const reply = {
    plan: { modo: 'tema', buscar: 'compuertas canal azul', periodo: '' },
    evidence: [{ href: source.href, text: source.excerpt }],
  }
  t.mock.method(globalThis, 'fetch', async () => Response.json(reply))
  assert.deepEqual((await ask(question, [], edition)).options, [source])
  // Una página de otro PDF sí existe, pero no en el documento de este turno.
  reply.evidence = [{ href: other.href, text: other.excerpt }]
  assert.deepEqual((await ask('¿Y qué dice la pág. 43?', [turn])).options, [])
})
