// Read-only checks against Netlify. Never submit the contact form from this test.
import test from 'node:test'
import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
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
  assert.equal(response.headers.get('x-alerta-render'), 'server')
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
  const rows = [...a.news.rows, ...b.news.rows]
  assert(rows.every((row) => row[1] === 'Oficial'))
  assert.equal(new Set(rows.map((r) => r[5])).size, rows.length)
  assert(
    c.news.rows.length > 0 && c.news.rows.every((row) => row[1] === 'Empresa'),
  )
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
test('Contact registration, repository links and public timeline', async () => {
  const [contact, timeline, form] = await Promise.all([
    page('/contacto'),
    page('/cronologia'),
    read('/aportes.html'),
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
    (await form.text()).match(/name=['"]form-name['"] value=['"]aportes['"]/),
  )
})
