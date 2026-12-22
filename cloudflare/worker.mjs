// Only direct news URLs and form submissions enter this function.
const reply = (status) =>
  Response.json(
    { received: status === 201 },
    {
      status,
      headers: {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    },
  )

// The existing Netlify form owns the verified email notification. Only pass
// validated fields, never arbitrary client headers or a recipient.
async function notify({ email, mensaje, fuente }) {
  const response = await fetch(
    'https://alerta-sanitaria.netlify.app/aportes.html',
    {
      method: 'POST',
      // Pages supports manual redirects. Reject any 3xx below without following it.
      redirect: 'manual',
      signal: AbortSignal.timeout(8000),
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        'form-name': 'aportes',
        'bot-field': '',
        email,
        mensaje,
        fuente,
      }),
    },
  )
  // The static form can also return HTTP 200 if form handling is off.
  return (
    response.status === 200 &&
    (await response.text()).includes('Your form submission has been received')
  )
}

async function submit(request, env) {
  if (request.method !== 'POST') return reply(405)
  if (request.headers.get('origin') !== new URL(request.url).origin)
    return reply(403)
  if (
    request.headers.get('content-type')?.split(';')[0].trim() !==
    'application/x-www-form-urlencoded'
  )
    return reply(415)
  // A legitimate form fits even with percent-encoding. Never buffer arbitrary bodies.
  const limit = 64 * 1024
  if (!request.body || Number(request.headers.get('content-length')) > limit)
    return reply(413)
  const reader = request.body.getReader()
  const decoder = new TextDecoder()
  let size = 0,
    text = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > limit) {
      await reader.cancel()
      return reply(413)
    }
    text += decoder.decode(value, { stream: true })
  }
  const fields = new URLSearchParams(text + decoder.decode())
  const field = (name) => (fields.get(name) || '').trim()
  const email = field('email')
  const mensaje = field('mensaje')
  const fuente = field('fuente')
  if (
    field('form-name') !== 'aportes' ||
    field('bot-field') ||
    email.length > 254 ||
    !/^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$/.test(email) ||
    mensaje.length < 10 ||
    mensaje.length > 3500 ||
    fuente.length > 1500 ||
    (fuente && (!URL.canParse(fuente) || !/^https?:\/\//i.test(fuente)))
  )
    return reply(422)
  if (!env.APORTES) return reply(503)
  const createdAt = new Date().toISOString()
  const key = 'aporte:' + createdAt + ':' + crypto.randomUUID()
  const aporte = { createdAt, email, mensaje, fuente }
  try {
    await env.APORTES.put(key, JSON.stringify(aporte))
    return reply((await notify(aporte)) ? 201 : 502)
  } catch {
    return reply(503)
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname === '/api/aportes') return submit(request, env)
    if (url.pathname !== '/noticias' && url.pathname !== '/noticias/')
      return env.ASSETS.fetch(request)
    if (!['GET', 'HEAD'].includes(request.method)) return reply(405)
    const editions = /* NEWS_COUNTS */ {}
    const type = url.searchParams.get('tipo')
    const category = Object.hasOwn(editions, type) ? type : 'todas'
    const page = Math.min(
      editions[category],
      Math.max(1, Math.floor(Number(url.searchParams.get('pagina')) || 1)),
    )
    url.search = ''
    url.pathname =
      category === 'todas' && page === 1
        ? '/noticias'
        : '/ediciones/' + category + '-' + page
    return env.ASSETS.fetch(new Request(url, request))
  },
}
