import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { answer, reserve } from '../deploy/netlify-ia/functions/preguntar.mjs'

test('El respaldo reserva un cupo por fecha UTC aunque haya pedidos simultáneos', async () => {
  let entry = null
  const store = {
    async getWithMetadata(day) {
      assert.equal(day, '2026-12-27')
      return entry
    },
    async setJSON(day, data, condition) {
      assert.equal(day, '2026-12-27')
      if (entry ? entry.etag !== condition.onlyIfMatch : !condition.onlyIfNew)
        return { modified: false }
      entry = { data, etag: String(data) }
      return { modified: true }
    },
  }
  const call = () => reserve(store, '2026-12-27')
  assert.deepEqual(await Promise.all([call(), call()]), [true, true])
  entry = { data: 124, etag: '124' }
  assert.deepEqual(await Promise.all([call(), call()]), [true, false])
  assert.equal(entry.data, 125)
})

test('La función aislada de Netlify exige la clave y limita los parámetros del modelo', async (t) => {
  const token = 'b'.repeat(64)
  const env = {
    ALERTA_IA_NETLIFY_SHA256: createHash('sha256').update(token).digest('hex'),
    OPENROUTER_BASE_URL: 'https://prueba.example/v1/',
    OPENROUTER_API_KEY: 'clave-gateway',
  }
  const store = () => ({
    getWithMetadata: async () => null,
    setJSON: async () => ({ modified: true }),
  })
  const request = (key = token, model = 'openai/gpt-oss-20b') =>
    new Request('https://respaldo.example/', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: 'Elige un pasaje' },
          { role: 'user', content: 'Pregunta' },
        ],
        max_tokens: 90000,
        stream: true,
        tools: ['otra'],
      }),
    })
  const backup = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({
      id: 'no reenviar',
      choices: [{ message: { content: '1' } }],
    }),
  )
  assert.equal((await answer(request('a'.repeat(64)), env, store)).status, 403)
  assert.equal((await answer(request(token, 'otro'), env, store)).status, 422)
  assert.equal((await answer(request(), {}, store)).status, 403)
  assert.equal(
    (
      await answer(request(), env, () => ({
        getWithMetadata: async () => ({ data: 125, etag: '125' }),
      }))
    ).status,
    429,
  )
  assert.equal(backup.mock.callCount(), 0)
  const res = await answer(request(), env, store)
  assert.deepEqual(await res.json(), { response: '1' })
  const [url, init] = backup.mock.calls[0].arguments
  assert.equal(url, 'https://prueba.example/v1/chat/completions')
  assert.equal(init.headers.Authorization, 'Bearer clave-gateway')
  const payload = JSON.parse(init.body)
  assert.equal(payload.max_tokens, 192)
  assert(!payload.tools && !payload.stream)
})

test('Netlify fija el esfuerzo medio de DeepSeek, cuenta las llamadas y oculta el razonamiento', async (t) => {
  const token = 'c'.repeat(64)
  const env = {
    ALERTA_IA_NETLIFY_SHA256: createHash('sha256').update(token).digest('hex'),
    OPENROUTER_BASE_URL: 'https://prueba.example/v1',
    OPENROUTER_API_KEY: 'clave',
  }
  let count = 0
  const store = () => ({
    getWithMetadata: async () => ({ data: count, etag: 'v' }),
    setJSON: async (_, n) => {
      count = n
      return { modified: true }
    },
  })
  const ask = (name) =>
    answer(
      new Request('https://respaldo.example', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token },
        body: JSON.stringify({
          model: 'deepseek/deepseek-v4.1-flash',
          messages: [
            { role: 'system', content: 'Escoge' },
            { role: 'user', content: 'Pregunta' },
          ],
          response_format: name
            ? { type: 'json_schema', json_schema: { name } }
            : undefined,
          reasoning: { effort: 'high' },
          max_tokens: 90000,
          stream: true,
        }),
      }),
      env,
      store,
    )
  let finish = 'stop'
  const api = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({
      choices: [
        {
          finish_reason: finish,
          message: { content: '1', reasoning: 'oculto' },
        },
      ],
      usage: { prompt_tokens: 230, completion_tokens: 90 },
    }),
  )
  assert.equal((await ask('desconocido')).status, 422)
  for (const name of ['consulta', 'pasajes', undefined]) {
    const reply = await ask(name)
    assert.equal(reply.headers.get('X-Alerta-Completion-Tokens'), '90')
    assert.deepEqual(await reply.json(), { response: '1' })
    const payload = JSON.parse(api.mock.calls.at(-1).arguments[1].body)
    assert.equal(payload.model, 'deepseek/deepseek-v4.1-flash')
    assert.deepEqual(payload.reasoning, { effort: 'medium', exclude: true })
    assert.equal(payload.max_tokens, name ? 1536 : 768)
    assert(!payload.stream)
  }
  finish = 'length'
  assert.equal((await ask('consulta')).status, 502)
  assert.equal(count, 4)
  count = 125
  const paused = await ask('consulta')
  assert.equal(paused.status, 429)
  assert(Number(paused.headers.get('Retry-After')) > 0)
  assert.equal(api.mock.callCount(), 4)
})
