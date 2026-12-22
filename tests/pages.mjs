import test from 'node:test'
import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { readFileSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { origin, paths, selectNews } from '../.pages/server/entry-server.js'

const dist = resolve(process.env.ALERTA_WORK || '.pages/site', 'dist')
const file = (name) => readFileSync(join(dist, name), 'utf8')
const parse = (name) => JSON.parse(file(name))
const { default: worker } = await import(
  pathToFileURL(join(dist, '_worker.js'))
)
const state = (text) =>
  JSON.parse(text.match(/id="initial" type="application\/json">([^<]+)</)[1])
const assets = {
  fetch(req) {
    const path = new URL(req.url).pathname
    return new Response(
      file(path === '/' ? 'index.html' : path.slice(1) + '.html'),
    )
  },
}

test('La portada mantiene acotado el JS inicial y la cronología conserva sus fuentes sin JS', () => {
  const home = file('index.html')
  const scripts = [
    ...home.matchAll(
      /<(?:script type="module"|link rel="modulepreload")[^>]+(?:src|href)="\/(assets\/[^"]+\.js)"/g,
    ),
  ]
  assert(scripts.length > 0)
  const initialBytes = scripts.reduce(
    (size, [, name]) => size + Buffer.byteLength(file(name)),
    0,
  )
  assert(
    initialBytes < 500_000,
    'JavaScript inicial: ' + initialBytes + ' bytes',
  )
  const timeline = file('cronologia.html')
  assert(timeline.includes('Los Bronces y la crisis del Mapocho'))
  assert(timeline.includes('Todos los hitos'))
  assert(timeline.includes('Cuenca alta del Mapocho'))
  assert.match(timeline, /class="citations"><a [^>]*href="https:\/\//)
})

test('Solo las noticias directas, los aportes y las visitas pasan por la función', () => {
  assert.deepEqual(parse('_routes.json'), {
    version: 1,
    include: ['/api/aportes', '/api/visitas', '/noticias', '/noticias/'],
    exclude: [],
  })
  assert(!existsSync(join(dist, 'aportes.html')))
  assert(file('contacto.html').includes('action="/api/aportes"'))
  assert(file('contacto.html').includes('Cloudflare KV. Netlify'))
  assert(!file('contacto.html').includes('@gmail.com'))
  assert(!existsSync(join(dist, 'wrangler.json')))
})

test('Cada URL pública conserva HTML, datos, tarjeta y dominio canónico', async () => {
  const raw = file('data/snapshot.json')
  const revision = parse('data/revision.json')
  assert.deepEqual(parse('api/revisar'), { snapshot: raw, revision })
  assert.equal(createHash('sha256').update(raw).digest('hex'), revision.version)
  assert.equal(
    file('data/mediciones.csv').trim().split('\n').length,
    JSON.parse(raw).batches.length * 35 + 1,
  )
  assert(file('robots.txt').includes(origin + '/sitemap.xml'))
  for (const path of paths) {
    const url = origin + path
    const html = await (
      await worker.fetch(new Request(url), { ASSETS: assets })
    ).text()
    assert(file('sitemap.xml').includes('<loc>' + url + '</loc>'))
    assert(html.includes('rel="canonical" href="' + url + '"'), path)
    const img = new URL(html.match(/property="og:image" content="([^"]+)"/)[1])
    assert.equal(img.origin, origin)
    assert(existsSync(join(dist, img.pathname)))
    const initial = state(html)
    if (initial.data) assert.equal(initial.data.checkedAt, revision.checkedAt)
    if (path === '/' || path.startsWith('/rio/')) {
      const key = path === '/' ? 'RM-LA' : path.split('/').at(-1)
      assert(
        initial.data.batches.every(
          (b) => b.samples.length === 1 && b.samples[0].station === key,
        ),
      )
    }
  }
})

test('La portada comparte la fotografía del Mapocho con el dominio en ambos formatos', () => {
  const head = file('index.html').split('</head>')[0]
  const og = head.match(/property="og:image" content="([^"]+)"/)[1]
  const twitter = head.match(/name="twitter:image" content="([^"]+)"/)[1]
  const alt = head.match(/property="og:image:alt" content="([^"]+)"/)[1]
  assert.match(alt, /Río Mapocho · alertasanitaria\.cl\. Fotografía/)
  assert(head.includes(`name="twitter:image:alt" content="${alt}"`))
  assert.equal(og, origin + '/social/v3/rm-la-630.jpg')
  assert.equal(twitter, origin + '/social/v3/rm-la-600.jpg')
  assert(existsSync(join(dist, new URL(twitter).pathname)))
  const graph = JSON.parse(
    head.match(/type="application\/ld\+json"[^>]*>([^<]+)/)[1],
  )
  const photo = graph['@graph'][1].primaryImageOfPage
  assert.equal(photo.url, og)
  assert.equal(photo.caption, alt)
})

test('Los filtros, parámetros inválidos y límites de paginación coinciden con React', async () => {
  for (const query of [
    'tipo=oficial&pagina=2',
    'tipo=empresa',
    'tipo=prensa&pagina=77',
    'tipo=constructor',
    'pagina=-5',
    'pagina=2.1',
    'tipo=oficial&pagina=NaN',
  ]) {
    const req = new Request(origin + '/noticias?' + query)
    const html = await (await worker.fetch(req, { ASSETS: assets })).text()
    assert.deepEqual(state(html).news, selectNews(new URLSearchParams(query)))
  }
})

test('Solo los aportes válidos y guardados en KV se envían al formulario de Netlify', async (t) => {
  const messages = []
  const send = t.mock.method(
    globalThis,
    'fetch',
    async () => new Response('<p>Your form submission has been received.</p>'),
  )
  const env = {
    APORTES: {
      put: async (key, value) =>
        messages.push({ key, value: JSON.parse(value) }),
    },
  }
  const url = origin + '/api/aportes'
  const valid = {
    'form-name': 'aportes',
    mensaje: 'Mensaje simulado de prueba\nMedición con ñ & +',
    email: 'prueba+aporte@example.org',
    fuente: 'https://example.org/?a=1&b=2',
  }
  const post = (overrides = {}, source = origin) =>
    new Request(url, {
      method: 'POST',
      headers: { Origin: source },
      body: new URLSearchParams({ ...valid, ...overrides }),
    })
  assert.equal((await worker.fetch(new Request(url), env)).status, 405)
  assert.equal(
    (await worker.fetch(post({}, 'https://example.org'), env)).status,
    403,
  )
  for (const invalid of [
    { mensaje: 'Hola' },
    { 'bot-field': 'sí' },
    { email: 'mal' },
    { email: 'uno@ejemplo.org,otro@ejemplo.org' },
    { email: 'prueba@example.org\r\nBcc: otro@example.org' },
    { fuente: 'file:///tmp/x' },
    { mensaje: 'a'.repeat(3501) },
  ])
    assert.equal((await worker.fetch(post(invalid), env)).status, 422)
  assert.equal(
    (await worker.fetch(post({ mensaje: 'x'.repeat(66000) }), env)).status,
    413,
  )
  assert.equal((await worker.fetch(post(), {})).status, 503)
  const failure = await worker.fetch(post(), {
    APORTES: {
      put: async () => {
        throw new Error('KV')
      },
    },
  })
  assert.equal(failure.status, 503)
  assert.equal((await failure.json()).received, false)
  assert.equal(messages.length, 0)
  assert.equal(send.mock.callCount(), 0)
  const response = await worker.fetch(post({ to: 'omit@example.org' }), env)
  assert.equal(response.status, 201)
  assert.deepEqual(await response.json(), { received: true })
  assert.equal(messages.length, 1)
  assert.match(messages[0].key, /^aporte:/)
  assert.deepEqual(Object.keys(messages[0].value).sort(), [
    'createdAt',
    'email',
    'fuente',
    'mensaje',
  ])
  assert.equal(messages[0].value.mensaje, valid.mensaje)
  assert.equal(send.mock.callCount(), 1)
  const [target, options] = send.mock.calls[0].arguments
  assert.equal(target, 'https://alerta-sanitaria.netlify.app/aportes.html')
  assert.equal(options.method, 'POST')
  assert.equal(options.redirect, 'manual')
  assert.deepEqual(Object.fromEntries(options.body), {
    ...valid,
    'bot-field': '',
  })

  for (const respond of [
    async () => Response.redirect('https://example.org/'),
    async () => new Response('<form name="aportes"></form>'),
    async () => new Response('Unavailable', { status: 503 }),
    async () => {
      throw new Error('Timeout')
    },
  ]) {
    send.mock.mockImplementationOnce(respond)
    const failed = await worker.fetch(post({ fuente: '' }), env)
    assert.equal(failed.ok, false)
    assert.deepEqual(await failed.json(), { received: false })
  }
  assert.equal(messages.length, 5)
  assert.equal(send.mock.callCount(), 5)
  assert.equal(send.mock.calls.at(-1).arguments[1].body.get('fuente'), '')
})
