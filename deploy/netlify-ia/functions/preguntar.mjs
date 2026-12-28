import { createHash, timingSafeEqual } from 'node:crypto'
import { getStore } from '@netlify/blobs'

// El contador reserva llamadas antes de enviarlas. Solo se conserva un número
// por fecha UTC, incluso si dos instancias atienden consultas al mismo tiempo.
export async function reserve(store, day) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const entry = await store.getWithMetadata(day, { type: 'json' })
    const count = entry ? entry.data : 0
    if (!Number.isInteger(count) || count < 0 || count >= 125) return false
    if (entry && !entry.etag) return false
    const result = await store.setJSON(
      day,
      count + 1,
      entry ? { onlyIfMatch: entry.etag } : { onlyIfNew: true },
    )
    if (result.modified) return true
  }
  return false
}

function authorized(request, digest) {
  const match = /^Bearer ([a-f0-9]{64})$/.exec(
    request.headers.get('authorization'),
  )
  if (!match || !/^[a-f0-9]{64}$/.test(digest ?? '')) return false
  return timingSafeEqual(
    createHash('sha256').update(match[1]).digest(),
    Buffer.from(digest, 'hex'),
  )
}

const empty = (status, headers) =>
  new Response(null, {
    status,
    headers: { 'Cache-Control': 'no-store', ...headers },
  })
const flash = 'deepseek/deepseek-v4.1-flash'

export async function answer(request, env, storage) {
  if (request.method !== 'POST') return empty(405)
  if (!authorized(request, env.ALERTA_IA_NETLIFY_SHA256)) return empty(403)
  const key = env.OPENROUTER_API_KEY
  const base = env.OPENROUTER_BASE_URL
  if (!key || !base?.startsWith('https://')) return empty(503)
  const raw = await request.text()
  if (raw.length > 14000) return empty(413)
  let payload
  try {
    payload = JSON.parse(raw)
  } catch {
    return empty(422)
  }
  const { messages, response_format, model } = payload ?? {}
  const deepseek = model === flash
  if (
    (!deepseek && model !== 'openai/gpt-oss-20b') ||
    !Array.isArray(messages) ||
    messages.length !== 2 ||
    messages[0]?.role !== 'system' ||
    messages[1]?.role !== 'user' ||
    messages.some((m) => typeof m.content !== 'string') ||
    (response_format &&
      (response_format.type !== 'json_schema' ||
        (response_format.json_schema?.name !== 'consulta' &&
          !(deepseek && response_format.json_schema?.name === 'pasajes'))))
  )
    return empty(422)
  const now = Date.now()
  if (!(await reserve(storage(), new Date(now).toISOString().slice(0, 10))))
    return empty(429, {
      'Retry-After': String(Math.ceil((86400000 - (now % 86400000)) / 1000)),
    })
  const res = await fetch(base.replace(/\/$/, '') + '/chat/completions', {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(8500),
    headers: {
      Authorization: 'Bearer ' + key,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages: messages.map(({ role, content }) => ({ role, content })),
      response_format,
      max_tokens: deepseek
        ? response_format
          ? 1536
          : 768
        : response_format
          ? 256
          : 192,
      temperature: 0,
      reasoning: { effort: deepseek ? 'medium' : 'low', exclude: true },
    }),
  })
  if (res.status === 429 || res.status === 402)
    return empty(res.status, {
      'Retry-After': res.headers.get('Retry-After') || '60',
    })
  if (!res.ok) return empty(503)
  const { choices, usage } = await res.json()
  const choice = choices?.[0]
  const response = choice?.message?.content
  if (
    choice?.finish_reason === 'length' ||
    typeof response !== 'string' ||
    !response.trim() ||
    response.length > 1024
  )
    return empty(502)
  // Solo el servidor autenticado recibe los recuentos para cotejar el consumo.
  const headers = new Headers({ 'Cache-Control': 'no-store' })
  for (const key of ['prompt_tokens', 'completion_tokens']) {
    if (Number.isSafeInteger(usage?.[key]))
      headers.set('X-Alerta-' + key.replace('_', '-'), String(usage[key]))
  }
  return Response.json({ response }, { headers })
}

export default async (request) => {
  try {
    return await answer(request, process.env, () =>
      getStore({ name: 'consultas-ia', consistency: 'strong' }),
    )
  } catch {
    return empty(503)
  }
}
