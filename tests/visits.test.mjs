import test from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { timingSafeEqual } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import worker from '../cloudflare/worker.mjs'
import { countVisit } from '../src/visits.ts'

const origin = 'https://alertasanitaria.cl'
const url = origin + '/api/visitas'
const headers = { origin, 'X-Alerta-Visita': '1' }
const post = (extra = {}, target = url) =>
  new Request(target, { method: 'POST', headers, ...extra })

test('Cada visita incrementa una sola fila del día de Santiago y la lectura es privada', async (t) => {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  db.exec(readFileSync('cloudflare/visits.sql', 'utf8'))
  // Match D1's bound statement interface and the Workers Web Crypto extension.
  const env = {
    VISITAS_READ_TOKEN: 'prueba',
    VISITAS: {
      prepare(sql) {
        const statement = db.prepare(sql)
        return {
          bind: (...values) => ({
            run: () => statement.run(...values),
            all: () => ({ results: statement.all(...values) }),
          }),
        }
      },
    },
  }
  crypto.subtle.timingSafeEqual = timingSafeEqual
  t.after(() => delete crypto.subtle.timingSafeEqual)
  const read = (query = '', token = 'prueba') =>
    worker.fetch(
      new Request(url + query, {
        headers: { Authorization: 'Bearer ' + token },
      }),
      env,
    )
  t.mock.timers.enable({
    apis: ['Date'],
    now: Date.parse('2026-12-23T02:59:59Z'),
  })
  const visits = await Promise.all([
    worker.fetch(post(), env),
    worker.fetch(post({ body: '' }), env),
  ])
  for (const response of visits) {
    assert.equal(response.status, 204)
    assert.equal(await response.text(), '')
  }
  t.mock.timers.tick(1000)
  const www = 'https://www.alertasanitaria.cl'
  const other = post(
    { headers: { ...headers, origin: www } },
    www + '/api/visitas',
  )
  assert.equal((await worker.fetch(other, env)).status, 204)
  assert.equal((await worker.fetch(new Request(url), env)).status, 403)
  assert.equal((await read('', 'falso!')).status, 403)
  assert.equal((await read('?from=no')).status, 400)
  const result = await read()
  assert.match(result.headers.get('cache-control'), /no-store/)
  const days = [
    { day: '2026-12-22', visits: 2 },
    { day: '2026-12-23', visits: 1 },
  ]
  assert.deepEqual(await result.json(), { days })
  assert.deepEqual(await (await read('?from=2026-12-23')).json(), {
    days: days.slice(1),
  })
})

test('Visitas ignora robots y señales de privacidad y descarta tráfico ajeno', async () => {
  // A write without a database would return 503.
  const status = async (request) => (await worker.fetch(request, {})).status
  for (const extra of [
    { 'user-agent': 'Googlebot' },
    { DNT: '1' },
    { 'Sec-GPC': '1' },
  ])
    assert.equal(await status(post({ headers: { ...headers, ...extra } })), 204)
  for (const invalid of [
    { origin },
    { ...headers, origin: 'https://example.org' },
    { ...headers, 'sec-fetch-site': 'cross-site' },
  ])
    assert.equal(await status(post({ headers: invalid })), 403)
  assert.equal(
    await status(
      post({}, 'https://pr-8.alerta-sanitaria.pages.dev/api/visitas'),
    ),
    404,
  )
  assert.equal(await status(post({ body: 'datos' })), 400)
  assert.equal(await status(post({}, url + '?visits=500')), 400)
  assert.equal(await status(new Request(url, { method: 'PUT' })), 405)
  assert.equal(await status(new Request(url)), 403)
  assert.equal(await status(post()), 503)
})

test('Una sesión abarca recargas y navegación hasta 30 minutos de inactividad', async (t) => {
  const memory = new Map()
  const storage = {
    getItem: (key) => memory.get(key) || null,
    setItem: (key, value) => memory.set(key, value),
  }
  const tab = {}
  tab.top = tab
  const page = { visibilityState: 'hidden' }
  const location = { origin: 'https://pr-5.alerta-sanitaria.pages.dev' }
  const navigator = { doNotTrack: '1', globalPrivacyControl: false }
  for (const [key, value] of Object.entries({
    window: tab,
    document: page,
    localStorage: storage,
    location,
    navigator,
  })) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { value, configurable: true })
    t.after(() => {
      if (original) Object.defineProperty(globalThis, key, original)
      else delete globalThis[key]
    })
  }
  const send = t.mock.method(globalThis, 'fetch', async () => new Response())
  t.mock.timers.enable({ apis: ['Date'], now: 10_000_000 })
  await countVisit()
  navigator.doNotTrack = '0'
  page.visibilityState = 'visible'
  await countVisit()
  location.origin = origin
  page.visibilityState = 'hidden'
  await countVisit()
  page.visibilityState = 'visible'
  navigator.globalPrivacyControl = true
  await countVisit()
  navigator.globalPrivacyControl = false
  navigator.doNotTrack = '1'
  await countVisit()
  assert.equal(memory.size, 0)
  navigator.doNotTrack = '0'
  await countVisit()
  await countVisit()
  t.mock.timers.tick(29 * 60_000)
  await countVisit()
  t.mock.timers.tick(29 * 60_000)
  await countVisit()
  assert.equal(send.mock.callCount(), 1)
  const [target, options] = send.mock.calls[0].arguments
  assert.equal(target, '/api/visitas')
  assert.equal(options.credentials, 'omit')
  assert.equal(options.referrerPolicy, 'no-referrer')
  assert.equal(options.body, undefined)
  assert.deepEqual([...memory.values()], [String(Date.now())])
  t.mock.timers.tick(30 * 60_000)
  send.mock.mockImplementationOnce(async () => {
    throw Error('offline')
  })
  await countVisit()
  assert.equal(send.mock.callCount(), 2)
  storage.getItem = () => {
    throw Error('private')
  }
  await countVisit()
  assert.equal(send.mock.callCount(), 2)
})
