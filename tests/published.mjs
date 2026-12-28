// Read-only checks against Pages or the legacy site. Never submit the contact form.
import test from 'node:test'
import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { checkFoodBalance } from './food-balance.mjs'
const base = process.env.PREVIEW_URL || 'https://alerta-sanitaria.netlify.app/'
async function read(path) {
  const response = await fetch(new URL(path, base), {
    signal: AbortSignal.timeout(30000),
  })
  assert.equal(response.status, 200, path)
  return response
}
async function page(path) {
  const response = await read(path)
  assert.equal(
    response.headers.get('x-alerta-render'),
    process.env.PAGES_TEST ? 'static' : 'server',
  )
  const html = await response.text()
  const state = JSON.parse(
    html.match(
      /<script id="initial" type="application\/json">([^<]+)<\/script>/,
    )[1],
  )
  return { html, state }
}
test('Direct HTML has the requested station before JavaScript loads', async () => {
  const { html, state } = await page('/rio/SF-PMS')
  assert(
    html.includes('Estero San Francisco') && html.includes('Manganeso total'),
  )
  assert(
    state.data.batches.every(
      (b) => b.samples.length === 1 && b.samples[0].station === 'SF-PMS',
    ),
  )
})
test('News filtering and pagination happen on the server', async () => {
  const [{ state: a }, { state: b }, { state: c }] = await Promise.all(
    [
      '/noticias?tipo=oficial&pagina=1',
      '/noticias?tipo=oficial&pagina=2',
      '/noticias?tipo=empresa&pagina=1',
    ].map(page),
  )
  assert.equal(a.news.current, 1)
  assert.equal(b.news.current, 2)
  assert(a.news.rows.length === 5 && b.news.rows.length > 0)
  assert.deepEqual(
    a.news.rows.slice(0, 2).map((r) => [r[0], r[2]]),
    [
      ['2026-12-26', 'Gobierno de Chile'],
      ['2026-12-26', 'Ministerio de Salud'],
    ],
  )
  const rows = [...a.news.rows, ...b.news.rows]
  assert(rows.every((row) => row[1] === 'Oficial'))
  assert.equal(new Set(rows.map((r) => r[5])).size, rows.length)
  assert(
    c.news.rows.length > 0 && c.news.rows.every((row) => row[1] === 'Empresa'),
  )
})
test('Drinking water has its own summary and download before JavaScript loads', async () => {
  const [{ html, state }, response, food] = await Promise.all([
    page('/potable'),
    read('/data/resumen-potable.json'),
    page('/alimentos'),
  ])
  const report = await response.json()
  assert.equal(report.ultimoMuestreoMetales, '2026-12-26')
  assert.equal(report.publicacion, '2026-12-27')
  assert.equal(report.soloTerreno, null)
  assert.equal(report.muestras, 626)
  assert.equal(report.resultados, 2821)
  assert.equal(state.data, undefined)
  assert(!html.includes('mediciones.csv'))
  assert(html.includes('href="/data/resumen-potable.json"'))
  const text = html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ')
  assert.match(text, /Metales hasta el 26 de diciembre/)
  assert.match(text, /siete resultados de manganeso total/)
  assert.match(text, /2\.821 resultados de 626 muestras/)
  for (const n of ['0,078', '0,0083', '0,147']) {
    assert(text.includes(n + ' mg/L'))
  }
  assert(food.html.includes('Riego y captaciones'))
  assert(food.html.includes('Res-ex-2425-1.pdf'))
  checkFoodBalance(food.html)
  assert(food.html.includes('NCh 1333'))
  assert(food.html.includes('Máx. 0,20 mg/L'))
})
test('Data endpoints and worker point to the same checked snapshot', async () => {
  const [live, snap, metadata, csv] = await Promise.all(
    [
      '/api/revisar',
      '/data/snapshot.json',
      '/data/revision.json',
      '/data/mediciones.csv',
    ].map(read),
  )
  const stored = await live.json()
  const raw = await snap.text()
  assert.equal(stored.snapshot, raw)
  assert.deepEqual(stored.revision, await metadata.json())
  assert.equal(
    createHash('sha256').update(raw).digest('hex'),
    stored.revision.version,
  )
  assert.equal(
    (await csv.text()).trim().split('\n').length,
    1 + JSON.parse(raw).batches.length * 35,
  )
})
test('El servidor entrega el índice y la ficha correcta en cada cronología', async () => {
  for (const path of ['/cronologia', '/rios/loa/cronologia']) {
    const { state: latest } = await page(path)
    const { state: first } = await page(path + '?pagina=1')
    const { timeline } = latest
    assert.equal(timeline.number, timeline.total)
    assert.equal(timeline.current, timeline.pages)
    assert.equal(first.timeline.current, 1)
    assert.equal(first.timeline.rows.at(-1).number, 1)
    assert(first.timeline.rows.length <= 10)
    const oldest = first.timeline.rows.at(-1)
    const { state } = await page(path + '?hito=' + oldest.id)
    assert.equal(state.timeline.number, 1)
    assert.equal(state.timeline.item.title, oldest.title)
    assert.equal(state.timeline.previous, undefined)
  }
})

test('Contact registration, repository links and public timeline', async () => {
  const [contact, timeline] = await Promise.all([
    page('/contacto'),
    page('/cronologia'),
  ])
  assert(contact.html.includes('name="aportes"'))
  assert.equal(
    contact.html.match(
      /href="https:\/\/github.com\/Ruglehjs\/alerta-sanitaria"/g,
    ).length,
    2,
  )
  assert(!contact.html.includes('@gmail.com'))
  assert(
    timeline.html.includes('Hito') && timeline.html.includes('Los Bronces'),
  )
  assert(
    timeline.html.includes(
      'La DGA confirma la reapertura de las 19 bocatomas de riego',
    ),
  )
  assert(
    timeline.html.includes(
      'El Minsal acota la restricción de venta de lechugas a un predio',
    ),
  )
  if (process.env.PAGES_TEST) {
    assert(contact.html.includes('action="/api/aportes"'))
    const reply = await fetch(new URL('/api/aportes', base))
    assert.equal(reply.status, 405)
    assert.deepEqual(await reply.json(), { received: false })
    const visits = await fetch(new URL('/api/visitas', base))
    assert.equal(
      visits.status,
      ['alertasanitaria.cl', 'www.alertasanitaria.cl'].includes(
        new URL(base).hostname,
      )
        ? 403
        : 404,
    )
    assert.match(visits.headers.get('cache-control'), /no-store/)
    assert.equal(await visits.text(), '')
  } else {
    const form = await read('/aportes.html')
    assert(
      (await form.text()).match(/name=['"]form-name['"] value=['"]aportes['"]/),
    )
  }
})

test('Las dos investigaciones y sus referencias están disponibles sin JavaScript', async () => {
  for (const [path, title] of [
    ['/datos-importantes', 'Datos importantes'],
    ['/aportes-ciudadanos/los-bronces', 'Quilapilún'],
    ['/aportes-ciudadanos/los-bronces/graficos', 'manganeso'],
    ['/fuentes', '2071300009427'],
  ]) {
    const { html, state } = await page(path)
    assert.equal(state.path, path)
    assert(html.toLowerCase().includes(title.toLowerCase()), path)
  }
})

test('Las fichas y sus archivos de interfaz pertenecen al mismo despliegue', async () => {
  const { html, state } = await page('/rios/loa')
  assert.equal(state.rivers.current.id, 'loa')
  assert(state.rivers.samples.length > 0)
  assert(state.rivers.samples.every((s) => s.caso === 'loa'))
  const assets = new Set(
    [...html.matchAll(/(?:src|href)="(\/assets\/[\w-]+\.(?:css|js))"/g)].map(
      ([, path]) => path,
    ),
  )
  for (const suffix of ['.js', '.css'])
    assert(
      [...assets].some((name) => name.endsWith(suffix)),
      suffix,
    )
  await Promise.all(
    [...assets].map(async (name) => {
      const file = await read(name)
      assert.match(
        file.headers.get('content-type'),
        name.endsWith('.css') ? /^text\/css/ : /javascript/,
        name,
      )
      const bytes = await file.arrayBuffer()
      assert(bytes.byteLength > 0, name)
    }),
  )
})
