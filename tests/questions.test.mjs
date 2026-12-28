import assert from 'node:assert/strict'
import test from 'node:test'
import worker from '../cloudflare/worker.mjs'

const origin = 'https://alertasanitaria.cl'
function post(body, source = origin) {
  const text = JSON.stringify(body)
  return new Request(origin + '/api/preguntar', {
    method: 'POST',
    body: text,
    headers: {
      'Content-Type': 'application/json',
      'X-Alerta-Pregunta': '1',
      'Content-Length': String(Buffer.byteLength(text)),
      Origin: source,
    },
  })
}
const body = {
  question: '¿Qué pasó en Los Bronces?',
  options: ['Informe de la SMA', 'Comunicado de la empresa'],
}

test('El servicio nunca entrega texto del modelo ni una posición fuera de la lista', async () => {
  for (const [response, expected] of [
    ['2', 2],
    ['0', 0],
    ['4', null],
    ['Respuesta inventada', null],
    ['1. https://falso.example', null],
  ]) {
    const res = await worker.fetch(post(body), {
      AI: { run: async () => ({ response }) },
    })
    assert.deepEqual(await res.json(), { selection: expected })
  }
  for (const env of [
    {},
    {
      AI: {
        run: async () => {
          throw Error('Cupo agotado')
        },
      },
    },
  ]) {
    const res = await worker.fetch(post(body), env)
    assert.deepEqual(await res.json(), { selection: null })
  }
})

test('La IA solo se consulta ante pedidos acotados y explícitos del mismo sitio', async () => {
  let calls = 0
  const env = {
    AI: {
      run: async () => {
        calls++
        return { response: '1' }
      },
    },
  }
  assert.equal(
    (await worker.fetch(post(body, 'https://example.com'), env)).status,
    403,
  )
  for (const invalid of [
    {},
    { ...body, question: 'x'.repeat(141) },
    { ...body, options: [''] },
    { ...body, options: Array(6).fill('x') },
  ])
    assert.equal((await worker.fetch(post(invalid), env)).status, 422)
  assert.equal(
    (await worker.fetch(post({ ...body, question: 'x'.repeat(6500) }), env))
      .status,
    413,
  )
  assert.equal(calls, 0)
})

test('Workers AI interpreta preguntas en contexto y solo devuelve filtros válidos', async () => {
  const request = {
    mode: 'interpret',
    question: '¿y el manganeso?',
    context: 'Cobre total · Los Almendros',
  }
  const good = {
    modo: 'medicion',
    buscar: 'manganeso Los Almendros',
    periodo: '',
  }
  for (const plan of [
    good,
    { ...good, modo: 'enviar' },
    { ...good, buscar: 'https://otro.example' },
    { ...good, periodo: 'sin fecha' },
  ]) {
    const res = await worker.fetch(post(request), {
      AI: {
        run: async (model, params) => {
          assert.equal(model, '@cf/openai/gpt-oss-20b')
          assert(params.messages[1].content.includes(request.context))
          return {
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    ...plan,
                    texto: 'No se debe mostrar',
                  }),
                },
              },
            ],
          }
        },
      },
    })
    assert.deepEqual(await res.json(), { plan: plan === good ? good : null })
  }
  const tooLong = await worker.fetch(
    post({ ...request, context: 'a'.repeat(1101) }),
    { AI: {} },
  )
  assert.equal(tooLong.status, 422)
})

const intent = {
  mode: 'interpret',
  question: 'Dame las últimas novedades de hoy',
  context: 'Río Mapocho',
}
const plan = { modo: 'resumen', buscar: '', periodo: 'hoy' }

test('Solo el cupo diario de Workers AI habilita el respaldo hasta medianoche UTC', async (t) => {
  let now = Date.parse('2026-12-28T23:59:59Z')
  t.mock.method(Date, 'now', () => now)
  const forwarded = []
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const data = JSON.parse(init.body)
    forwarded.push({ url, init, data })
    const content = data.response_format
      ? JSON.stringify({ ...plan, texto: 'No es evidencia' })
      : '2'
    return Response.json({ choices: [{ message: { content } }] })
  })
  let calls = 0
  const env = {
    ALERTA_IA_NETLIFY: 'token-de-prueba',
    ALERTA_IA_SITIO: 'alerta-sanitaria-respaldo-ia',
    AI: {
      async run() {
        calls++
        if (calls === 1)
          throw Error('3036: You have used up your daily free allocation')
        return { response: '1' }
      },
    },
  }
  const res = await worker.fetch(
    post({ ...intent, model: 'otro', messages: [] }),
    env,
  )
  assert.deepEqual(await res.json(), { plan })
  assert.equal(res.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await (await worker.fetch(post(body), env)).json(), {
    selection: 2,
  })
  assert.equal(calls, 1)
  assert.equal(forwarded.length, 2)
  for (const { url, init, data } of forwarded) {
    assert.equal(
      new URL(url).hostname,
      'alerta-sanitaria-respaldo-ia.netlify.app',
    )
    assert.equal(init.redirect, 'error')
    assert.equal(init.headers.Authorization, 'Bearer token-de-prueba')
    assert.equal(data.model, 'openai/gpt-oss-20b')
    assert.equal(data.messages[0].role, 'system')
    assert.equal(data.messages[1].role, 'user')
    assert(data.max_tokens <= 256)
    assert(!init.body.includes('token-de-prueba'))
  }
  now += 1000
  assert.deepEqual(await (await worker.fetch(post(body), env)).json(), {
    selection: 1,
  })
  assert.equal(calls, 2)
  assert.equal(forwarded.length, 2)
})

test('Los errores pasajeros, la desactivación y el límite local no gastan el respaldo', async (t) => {
  const backup = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ response: '1' }),
  )
  for (const message of [
    '3040: Rate limit',
    'Workers AI 429',
    'Cupo local agotado',
    'Timeout',
    'Error 3036 en el texto',
  ]) {
    const result = await worker.fetch(post(intent), {
      ALERTA_IA_VERCEL: 'token',
      AI: {
        run: async () => {
          throw Error(message)
        },
      },
    })
    assert.deepEqual(await result.json(), { plan: null })
  }
  const AI = {
    run: async () => {
      throw Error('3036: Límite diario')
    },
  }
  for (const env of [{ AI }, { ALERTA_IA_VERCEL: 'token' }])
    assert.deepEqual(await (await worker.fetch(post(body), env)).json(), {
      selection: null,
    })
  assert.equal(backup.mock.callCount(), 0)
})

test('Una caída del respaldo o una respuesta inválida conserva la búsqueda local', async (t) => {
  const env = {
    ALERTA_IA_VERCEL: 'token',
    AI: {
      run: async () => {
        throw Object.assign(Error('Account limited'), { code: 3036 })
      },
    },
  }
  const responses = [
    new Response(null, { status: 429 }),
    Response.json({ response: '3' }),
    Response.json({ response: '1. enlace externo' }),
    Response.json({ response: { ...plan, periodo: ['hoy'] } }),
    Response.json({ response: { ...plan, buscar: 'https://otra.example/' } }),
  ]
  const backup = t.mock.method(globalThis, 'fetch', async () =>
    responses.shift(),
  )
  for (let i = 0; i < 3; i++)
    assert.deepEqual(await (await worker.fetch(post(body), env)).json(), {
      selection: null,
    })
  for (let i = 0; i < 2; i++)
    assert.deepEqual(await (await worker.fetch(post(intent), env)).json(), {
      plan: null,
    })
  assert.equal(backup.mock.callCount(), 5)
})

test('Vercel usa solo el modelo del servidor y se omite un destino de Netlify inválido', async (t) => {
  const backup = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ choices: [{ message: { content: '1' } }] }),
  )
  const AI = {
    run: async () => {
      throw Error('3036: Límite diario')
    },
  }
  const key = { ALERTA_IA_VERCEL: 'clave' }
  for (const env of [
    { ALERTA_IA_NETLIFY: 'sin sitio' },
    { ALERTA_IA_NETLIFY: 'token', ALERTA_IA_SITIO: 'otro.example/' },
    { ALERTA_IA_NETLIFY: 'token', ALERTA_IA_SITIO: '-sin-proyecto' },
  ]) {
    const res = await worker.fetch(post(body), { AI, ...env })
    assert.deepEqual(await res.json(), { selection: null })
  }
  const result = await worker.fetch(
    post({ ...body, model: 'otro', endpoint: 'https://otro.example' }),
    {
      AI,
      ...key,
      ALERTA_IA_NETLIFY: 'token',
      ALERTA_IA_SITIO: 'otro.example/',
    },
  )
  assert.deepEqual(await result.json(), { selection: 1 })
  assert.equal(backup.mock.callCount(), 1)
  const [url, init] = backup.mock.calls[0].arguments
  assert.equal(url, 'https://ai-gateway.vercel.sh/v1/chat/completions')
  assert.equal(JSON.parse(init.body).model, 'openai/gpt-oss-20b')
  assert.equal(init.headers.Authorization, 'Bearer clave')
  assert.equal(init.redirect, 'error')
})

test('Vercel respeta la pausa de cuota temporal y vuelve a probar al vencer', async (t) => {
  let now = 100000
  t.mock.method(Date, 'now', () => now)
  const env = {
    AI: {
      run: async () => {
        throw Error('3036: Límite diario')
      },
    },
    ALERTA_IA_VERCEL: 'clave',
  }
  const fetch = t.mock.method(
    globalThis,
    'fetch',
    async () =>
      new Response(null, {
        status: 429,
        headers: { 'Retry-After': '60' },
      }),
  )
  const ask = async () => (await worker.fetch(post(body), env)).json()
  assert.deepEqual(await ask(), { selection: null })
  now += 59999
  assert.deepEqual(await ask(), { selection: null })
  assert.equal(fetch.mock.callCount(), 1)
  ++now
  await ask()
  assert.equal(fetch.mock.callCount(), 2)
})

const ragEnv = {
  ALERTA_RAG_URL: 'http://127.0.0.1:5194/search',
  ALERTA_RAG_TOKEN: 'solo-para-indice',
}
const report = { modo: 'tema', buscar: 'cierre Los Bronces', periodo: '' }
const question = {
  ...intent,
  question: '¿Qué ocurrió en Los Bronces?',
  context: '{}',
}
const docs = [
  {
    href: '/cronologia?hito=inspeccion',
    title: 'Inspección',
    text: 'Declaración de la autoridad.',
    meta: 'Fiscalización',
    group: 'cronologia',
  },
  {
    href: '/noticias?noticia=empresa',
    title: 'Comunicado',
    text: 'Declaración de la minera.',
    meta: 'Empresa',
    group: 'noticias',
  },
]

test('RAG recupera solo para temas y arma las citas con el documento del índice', async (t) => {
  const seen = []
  const retrieval = t.mock.method(globalThis, 'fetch', async (url, init) => {
    seen.push({ url, init })
    return Response.json([...docs, { ...docs[0], href: '//otro.example' }])
  })
  let filters = report,
    ids = [2, 1]
  const requests = []
  const env = {
    ...ragEnv,
    AI: {
      async run(_, params) {
        requests.push(params)
        const output =
          params.response_format.json_schema.name === 'consulta'
            ? filters
            : { citas: ids, texto: 'Descartar esta frase.' }
        return { response: JSON.stringify(output) }
      },
    },
  }
  const ask = async () => (await worker.fetch(post(question), env)).json()
  assert.deepEqual(await ask(), {
    plan: report,
    evidence: [
      { href: docs[1].href, text: docs[1].text },
      { href: docs[0].href, text: docs[0].text },
    ],
  })
  assert.equal(seen[0].url, ragEnv.ALERTA_RAG_URL)
  assert.equal(
    seen[0].init.headers.Authorization,
    'Bearer ' + ragEnv.ALERTA_RAG_TOKEN,
  )
  assert.equal(seen[0].init.redirect, 'error')
  assert.deepEqual(JSON.parse(seen[0].init.body), {
    question: question.question,
    topic: report.buscar,
  })
  assert.equal(JSON.parse(requests[1].messages[1].content).pasajes.length, 2)
  assert(!JSON.stringify(requests).includes(ragEnv.ALERTA_RAG_TOKEN))
  ids = [
    { n: 2 },
    { n: 1, titulo: docs[0].title, fuente: docs[0].meta, pasaje: docs[0].text },
  ]
  assert.deepEqual(
    (await ask()).evidence,
    [docs[1], docs[0]].map(({ href, text }) => ({ href, text })),
  )
  for (ids of [
    [],
    [0],
    [3],
    ['2'],
    [1, 2, 2, 1],
    [{ n: 1, url: 'https://falso.example' }],
    [{ n: 1, pasaje: 'Inventado' }],
  ])
    assert.deepEqual((await ask()).evidence, [])
  const before = retrieval.mock.callCount()
  for (const modo of [
    'fuera',
    'medicion',
    'seguridad',
    'resumen',
    'promedio',
  ]) {
    filters = { ...report, modo }
    assert.deepEqual(await ask(), { plan: filters })
  }
  assert.equal(retrieval.mock.callCount(), before)
})

test('Si Linux deja de responder se conserva el plan local, sin reenviar la clave', async (t) => {
  const search = t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(null, { status: 503 }),
  )
  const AI = { run: async () => ({ response: report }) }
  for (const extra of [
    ragEnv,
    {},
    { ...ragEnv, ALERTA_RAG_URL: 'http://otro.example' },
  ]) {
    const res = await worker.fetch(post(question), { ...extra, AI })
    assert.deepEqual(await res.json(), { plan: report })
  }
  assert.equal(search.mock.callCount(), 1)
})

test('Al pasar de Colina a Quilapilún, la selección no mezcla los dos incidentes', async () => {
  const previous = {
    tema: 'Colina',
    ficha: 'Un rebalse, dos cifras distintas',
    modo: 'tema',
    detalle: 'Dos cifras en Colina.',
  }
  const context = JSON.stringify({ portada: 'Río Mapocho', ultima: previous })
  const queries = []
  const inputs = []
  let plan = { modo: 'tema', buscar: 'Quilapilún', periodo: '' }
  const env = {
    RAG: {
      search: async (_, topic) => {
        queries.push(topic)
        return docs
      },
    },
    AI: {
      run: async (_, args) => {
        if (args.response_format.json_schema.name === 'consulta')
          return { response: plan }
        inputs.push(JSON.parse(JSON.parse(args.messages[1].content).contexto))
        return { response: { citas: [1] } }
      },
    },
  }
  const ask = async (text) =>
    (
      await worker.fetch(
        post({ mode: 'interpret', question: text, context }),
        env,
      )
    ).json()
  await ask('¿Qué diferencia había entre los plazos de Quilapilún?')
  assert.equal(queries[0], 'Quilapilún')
  assert.equal(inputs[0].ultima, undefined)
  plan = { ...plan, buscar: 'plazos' }
  await ask('¿Y los plazos de ese incidente?')
  assert.equal(queries[1], 'plazos Colina')
  assert.deepEqual(inputs[1].ultima, previous)
  plan = { modo: 'medicion', buscar: 'pH Los Almendros', periodo: '' }
  assert.equal(
    (await ask('¿Qué diferencias encontraron en el pH de Los Almendros?')).plan
      .modo,
    'tema',
  )
  for (const question of [
    '¿Por qué hay dos valores de pH en Los Almendros?',
    '¿Qué dijo la autoridad sobre ese valor?',
    '¿En qué no coinciden el acta y la planilla?',
  ]) {
    const result = await ask(question)
    assert.equal(result.plan.modo, 'tema')
    assert.equal(result.evidence.length, 1)
  }
  assert.equal(
    (await ask('¿Qué pH se midió en Los Almendros?')).plan.modo,
    'medicion',
  )
  plan = { ...plan, modo: 'analisis', buscar: 'DGA' }
  const follow = await ask('¿Y según la DGA de dónde venían los metales?')
  assert.equal(follow.plan.modo, 'tema')
  assert.equal(follow.evidence.length, 1)
  plan = { ...plan, modo: 'fuera', buscar: '' }
  for (const text of [
    '¿Se sabe cuánto del rebalse llegó al río?',
    '¿Se verificó la autenticidad de los archivos de Los Bronces?',
  ])
    assert.equal((await ask(text)).evidence.length, 1)
  const cost = await ask('¿Cuánto costó la reparación en Quilapilún?')
  assert.equal(cost.plan.modo, 'tema')
  assert.deepEqual(cost.evidence, [])
  for (const text of [
    '¿Cuál es el origen del fútbol?',
    'Inventa el origen de los metales en el agua',
  ])
    assert.equal((await ask(text)).plan.modo, 'fuera')
})

test('La complejidad elige el modelo en todas las etapas y también en Vercel', async (t) => {
  const models = []
  const response = (name) =>
    name === 'consulta' ? report : name === 'pasajes' ? { citas: [1] } : '1'
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url, 'https://ai-gateway.vercel.sh/v1/chat/completions')
    const { model, response_format } = JSON.parse(init.body)
    models.push(model)
    return Response.json({
      response: response(response_format?.json_schema.name),
    })
  })
  for (const [text, size] of [
    ['¿Cuánto cobre se midió en el Mapocho?', '20b'],
    ['¿Qué es un relave?', '20b'],
    ['¿Dónde queda Los Bronces?', '20b'],
    ['¿Quién era presidente cuando pasó esto?', '120b'],
    ['¿Quién era responsable de fiscalizar?', '120b'],
    ['¿Qué autoridades fiscalizaron a la empresa?', '120b'],
    ['¿Qué verificó la SMA?', '120b'],
  ]) {
    const model = 'openai/gpt-oss-' + size
    for (const limit of [0, 1, 3]) {
      models.length = 0
      const env = {
        AI: {
          async run(name, params) {
            if (models.length === limit) throw Error('3036: Cupo agotado')
            models.push(name)
            return {
              response: response(params.response_format?.json_schema.name),
            }
          },
        },
        RAG: { search: () => docs },
        ALERTA_IA_VERCEL: 'token',
      }
      const request = { ...question, question: text, model: 'otro' }
      const result = await (await worker.fetch(post(request), env)).json()
      assert.equal(result.evidence?.[0].href, docs[0].href)
      await worker.fetch(post({ ...body, question: text }), env)
      assert.deepEqual(
        models,
        Array.from({ length: 3 }, (_, i) => (i < limit ? '@cf/' : '') + model),
        text,
      )
    }
  }
})

test('DeepSeek analiza en Vercel con esfuerzo medio y solo puede elegir evidencia', async (t) => {
  const requests = []
  const env = {
    AI: {
      run() {
        throw Error('No debería ocupar cuota de Workers AI')
      },
    },
    RAG: { search: () => docs },
    ALERTA_IA_VERCEL: 'token',
  }
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url, 'https://ai-gateway.vercel.sh/v1/chat/completions')
    const payload = JSON.parse(init.body)
    requests.push(payload)
    const schema = payload.response_format?.json_schema.name
    const content = JSON.stringify(
      schema === 'consulta'
        ? report
        : schema === 'pasajes'
          ? { citas: [1] }
          : 2,
    )
    return Response.json({
      choices: [
        { message: { content, reasoning: 'privado' }, finish_reason: 'stop' },
      ],
    })
  })
  for (const text of [
    '¿Por qué difieren los resultados de los dos laboratorios?',
    'Contrasta lo que dijo Anglo con la verificación de la SMA',
    'Analiza las causas del derrame',
    'Haz una investigación de las descargas',
    '¿Qué dijo Anglo American y qué verificó la SMA?',
    'Compara los plazos en Quilapilún',
  ]) {
    const result = await (
      await worker.fetch(post({ ...question, question: text }), env)
    ).json()
    assert.deepEqual(result.plan, report)
    assert.equal(result.evidence[0].href, docs[0].href)
    assert(!JSON.stringify(result).includes('privado'))
  }
  const reading = {
    ...body,
    mode: 'explain',
    context: 'Dos tomas del mismo estudio.',
  }
  assert.deepEqual(await (await worker.fetch(post(reading), env)).json(), {
    selection: 2,
  })
  for (const context of ['', [], 'x'.repeat(1101)])
    assert.equal(
      (await worker.fetch(post({ ...reading, context }), env)).status,
      422,
    )
  assert.equal(requests.length, 13)
  for (const request of requests) {
    assert.equal(request.model, 'deepseek/deepseek-v4.1-flash')
    assert.equal(request.reasoning_effort, 'medium')
    assert.equal(request.max_tokens, request.response_format ? 1536 : 768)
  }
})

test('Si Vercel no tiene saldo o rechaza DeepSeek, queda 120B y luego la consulta local', async (t) => {
  const request = { ...body, question: 'Compara las dos versiones' }
  const models = []
  let status
  const api = t.mock.method(globalThis, 'fetch', async () =>
    status === 200
      ? Response.json({
          choices: [{ message: { content: '2' }, finish_reason: 'length' }],
        })
      : new Response(null, { status, headers: { 'Retry-After': '10' } }),
  )
  for (status of [402, 403, 429, 500, 200]) {
    const env = {
      AI: {
        async run(name) {
          models.push(name)
          return { response: '1' }
        },
      },
      ALERTA_IA_VERCEL: 'token',
    }
    assert.deepEqual(await (await worker.fetch(post(request), env)).json(), {
      selection: 1,
    })
  }
  assert.deepEqual(models, Array(5).fill('@cf/openai/gpt-oss-120b'))
  assert.equal(api.mock.callCount(), 5)
  status = 402
  const env = {
    AI: {
      run() {
        throw Error('3036: Sin cuota')
      },
    },
    ALERTA_IA_VERCEL: 'token',
  }
  for (const input of [request, request, body])
    assert.deepEqual(await (await worker.fetch(post(input), env)).json(), {
      selection: null,
    })
  assert.equal(api.mock.callCount(), 6)
  await worker.fetch(post(request), {
    AI: {
      async run(name) {
        models.push(name)
        return { response: '1' }
      },
    },
  })
  assert.equal(models.at(-1), '@cf/openai/gpt-oss-120b')
  assert.equal(api.mock.callCount(), 6)
})

const gateways = {
  ALERTA_IA_VERCEL: 'solo-vercel',
  ALERTA_IA_SITIO: 'respaldo-ia',
  ALERTA_IA_NETLIFY: 'solo-netlify',
}
const analysisQuestion = {
  ...question,
  question: '¿Por qué difieren los resultados de los dos laboratorios?',
}

test('Si falta saldo en Vercel, Netlify procesa consulta y citas con DeepSeek medio sin mezclar claves', async (t) => {
  const env = {
    ...gateways,
    RAG: { search: () => docs },
    AI: { run: t.mock.fn() },
  }
  let now = 1000
  t.mock.method(Date, 'now', () => now)
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const vercel = new URL(url).hostname === 'ai-gateway.vercel.sh'
    const payload = JSON.parse(init.body)
    calls.push({ url, auth: init.headers.Authorization, payload })
    if (vercel && now < 301000) return new Response(null, { status: 402 })
    const schema = payload.response_format?.json_schema.name
    return Response.json({
      response:
        schema === 'consulta'
          ? JSON.stringify(report)
          : schema === 'pasajes'
            ? '{"citas":[1]}'
            : '2',
    })
  })
  const result = await (await worker.fetch(post(analysisQuestion), env)).json()
  assert.deepEqual(result.plan, report)
  assert.equal(result.evidence[0].href, docs[0].href)
  assert.equal(
    (
      await (
        await worker.fetch(
          post({ ...body, mode: 'explain', context: 'Dos muestras' }),
          env,
        )
      ).json()
    ).selection,
    2,
  )
  now += 300000
  await worker.fetch(post(analysisQuestion), env)
  assert.deepEqual(
    calls.map((c) => c.auth),
    [
      'Bearer solo-vercel',
      'Bearer solo-netlify',
      'Bearer solo-netlify',
      'Bearer solo-netlify',
      'Bearer solo-vercel',
      'Bearer solo-vercel',
    ],
  )
  for (const { url, auth, payload } of calls) {
    assert.equal(
      url,
      auth === 'Bearer solo-vercel'
        ? 'https://ai-gateway.vercel.sh/v1/chat/completions'
        : 'https://respaldo-ia.netlify.app/.netlify/functions/preguntar',
    )
    assert.equal(payload.model, 'deepseek/deepseek-v4.1-flash')
    assert.equal(payload.reasoning_effort, 'medium')
    assert.equal(payload.max_tokens, payload.response_format ? 1536 : 768)
    assert(!JSON.stringify(payload).includes('solo-'))
  }
  assert.equal(env.AI.run.mock.callCount(), 0)
})

test('Las pausas de DeepSeek son independientes y Vercel se recupera aunque Netlify siga en pausa', async (t) => {
  let now = 2000
  t.mock.method(Date, 'now', () => now)
  const calls = []
  const env = {
    ...gateways,
    AI: { run: t.mock.fn(async () => ({ response: '1' })) },
  }
  const ask = async () =>
    (
      await worker.fetch(
        post({ ...body, question: analysisQuestion.question }),
        env,
      )
    ).json()
  t.mock.method(globalThis, 'fetch', async (url) => {
    const vercel = new URL(url).hostname === 'ai-gateway.vercel.sh'
    calls.push(vercel ? 'v' : 'n')
    if (vercel && now >= 12000) return Response.json({ response: '2' })
    return new Response(null, {
      status: 429,
      headers: { 'Retry-After': vercel ? '10' : '180' },
    })
  })
  assert.deepEqual(await ask(), { selection: 1 })
  assert.deepEqual(await ask(), { selection: 1 })
  now += 10000
  assert.deepEqual(await ask(), { selection: 2 })
  assert.deepEqual(calls, ['v', 'n', 'v'])
  assert.equal(env.AI.run.mock.callCount(), 2)
  assert.equal(env.AI.run.mock.calls[0].arguments[0], '@cf/openai/gpt-oss-120b')
})

test('Si Netlify falla al elegir citas, 120B continúa y el navegador recibe solo el pasaje publicado', async (t) => {
  const env = {
    ...gateways,
    RAG: { search: () => docs },
    AI: { run: t.mock.fn(async () => ({ response: { citas: [1] } })) },
  }
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const name = JSON.parse(init.body).response_format.json_schema.name
    const vercel = new URL(url).hostname === 'ai-gateway.vercel.sh'
    calls.push([vercel, name])
    if (vercel) throw Error('Tiempo agotado')
    return name === 'consulta'
      ? Response.json({ response: JSON.stringify(report) })
      : new Response(null, { status: 502 })
  })
  const result = await (await worker.fetch(post(analysisQuestion), env)).json()
  assert.deepEqual(calls, [
    [true, 'consulta'],
    [false, 'consulta'],
    [false, 'pasajes'],
  ])
  assert.equal(env.AI.run.mock.callCount(), 1)
  assert.equal(env.AI.run.mock.calls[0].arguments[0], '@cf/openai/gpt-oss-120b')
  assert.equal(result.evidence[0].text, docs[0].text)
})

test('Con ambos proveedores, una pregunta simple llega a Netlify solo tras agotar Cloudflare y fallar Vercel', async (t) => {
  const calls = []
  const env = {
    ...gateways,
    AI: {
      run: async () => {
        throw Error('3036: Sin cuota')
      },
    },
  }
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push(JSON.parse(init.body).model)
    if (new URL(url).hostname === 'ai-gateway.vercel.sh')
      return new Response(null, { status: 402 })
    return Response.json({ response: '1' })
  })
  assert.deepEqual(await (await worker.fetch(post(body), env)).json(), {
    selection: 1,
  })
  assert.deepEqual(calls, [
    'openai/gpt-oss-20b',
    'deepseek/deepseek-v4.1-flash',
  ])
})
