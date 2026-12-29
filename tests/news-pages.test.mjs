import { strict as assert } from 'node:assert'
import test from 'node:test'
import maipo from '../src/explorer/data/maipo-2026-12-20.json' with { type: 'json' }
import news from '../src/rios/noticias.json' with { type: 'json' }
import cases from '../src/rios/casos.json' with { type: 'json' }
import { testVite } from './vite.mjs'

const vite = await testVite()

const { categories, newsPageAsset, newsPageSize } =
  await vite.ssrLoadModule('/src/newsPages.ts')
const { newsPageCounts, newsRows, selectNews, taggedArticles } =
  await vite.ssrLoadModule('/src/reports.ts')

test('Maipo distingue muestreo, informe, aclaraciones, red y denuncia', () => {
  const stories = news.filter((r) => r.caso === 'maipo')
  const story = (url, day, kind) => {
    const rows = stories.filter((r) => r.url === url)
    assert.equal(rows.length, 1, url)
    assert.equal(rows[0].tipo, kind)
    assert.equal(rows[0].fecha, day)
    assert.equal(rows[0].publicacion, day)
    return rows[0].titulo + ' ' + rows[0].texto
  }
  assert.match(
    story(maipo.report + '#page=3', '2026-12-24', 'Universidad'),
    /seis resultados de manganeso.*20 de diciembre.*Cinco de los seis.*0,20 mg\/L.*pozo/,
  )
  assert.match(
    story(maipo.clarification, '2026-12-25', 'Universidad'),
    /no se puede concluir/,
  )
  assert.match(
    story(maipo.dga, '2026-12-25', 'Oficial'),
    /no bastan.*descargas mineras/,
  )
  const water = stories.find((r) => r.url.includes('w3-article-24075'))
  assert.match(water.texto, /red de agua potable/)
  const coast = stories.find((r) => r.url.includes('directemar-realiza-cuarto'))
  assert.match(
    story(coast.url, '2026-12-26', 'Oficial'),
    /cuarto muestreo.*no entrega concentraciones/,
  )
  const events = cases.find((c) => c.id === 'maipo').hitos
  assert.equal(events.filter((e) => e.url === coast.url).length, 1)
  assert(
    events.some(
      (h) =>
        h.fecha === '2026-12-25' && /pidió evaluar una alerta/.test(h.titulo),
    ),
  )
  assert(
    events.some((h) => h.fecha === '2026-12-26' && /denuncia/.test(h.titulo)),
  )
})

test('El anuncio de la SMA y el ingreso de la solicitud son hitos distintos', async () => {
  const { events } = await vite.ssrLoadModule('/src/events.ts')
  const { renewalRequest } = await vite.ssrLoadModule('/src/sources.ts')
  const rows = newsRows('Oficial').filter((row) => row[5] === renewalRequest)
  assert.equal(rows.length, 1)
  assert.equal(rows[0][0], '2026-12-26')
  assert.match(rows[0][4], /28.*autorización/)
  assert(
    events.some(
      (e) => e.date === '25 dic 2026' && /anuncia que pedirá/.test(e.title),
    ),
  )
  const request = events.find((e) =>
    e.refs.some(([, url]) => url === renewalRequest),
  )
  assert.equal(request.date, '26 dic 2026')
  assert.match(request.text, /hasta 30 días corridos/)
  assert.match(request.scope, /Sernageomin/)
})

test('La prórroga, la orden de la SMA y el estado del estero tienen fechas y alcances propios', async () => {
  const { events } = await vite.ssrLoadModule('/src/events.ts')
  const { order3562, notice3562, order3563, renewalCourt } =
    await vite.ssrLoadModule('/src/sources.ts')
  const orders = events.filter((e) =>
    e.refs.some(([, url]) => url === order3562 + '#page=13'),
  )
  assert.equal(orders.length, 1)
  const [order] = orders
  assert.equal(order.date, '28 dic 2026')
  assert.match(
    order.text,
    /29 de diciembre al 15 de enero de 2027 inclusive.*autorizó.*26/,
  )
  assert.match(
    order.scope,
    /30 días corridos.*al menos 17 episodios.*desde el 25 de noviembre/,
  )
  const refs = order.refs.map(([, url]) => url)
  assert(refs.includes(renewalCourt) && refs.includes(notice3562))
  assert(refs.includes(order3563 + '#page=3'))
  assert.match(order.scope, /Resolución 3563.*MP-016.*MP-018.*riesgo persistía/)
  const report = events.find(
    (e) => e.date === '29 dic 2026' && e.place === 'Estero San Francisco',
  )
  assert.match(report.text, /07:00.*no había nuevas descargas.*filtraciones/)
  assert.match(
    report.scope,
    /Anglo American estimó.*10 litros de agua por segundo/,
  )
  assert(report.refs.some(([, url]) => url === order3562 + '#page=11'))
  assert(
    report.refs.some(([, url]) => url === 'https://www.gob.cl/reportemapocho/'),
  )
})

test('La evaluación del tranque es una declaración de la empresa, con fecha de análisis propia', () => {
  const statement = newsRows('Todas').filter((row) =>
    row[5].endsWith('/pr-2026/2026-12-26'),
  )
  assert.equal(statement.length, 1)
  assert.deepEqual(statement[0].slice(0, 3), [
    '2026-12-26',
    'Empresa',
    'Anglo American',
  ])
  assert.match(
    statement[0][4],
    /Arcadis.*22 de diciembre.*no evalúa.*ni autoriza/,
  )
})

test('Las notas universitarias usan la fecha de difusión y conservan su fuente', async () => {
  const { default: articles } = await vite.ssrLoadModule(
    '/src/explorer/data/analisis-mapocho.json',
  )
  const rows = newsRows('Universidad')
  for (const host of [
    'www.cr2.cl',
    'informatica.usach.cl',
    'observatoriosalud.udp.cl',
  ]) {
    const found = rows.filter((r) => new URL(r[5]).hostname === host)
    assert.equal(found.length, 1)
    const [day, , , , , url] = found[0]
    assert.equal(articles.find((a) => a.url === url).day, day)
    if (host === 'observatoriosalud.udp.cl') assert.equal(day, '2026-12-16')
  }
})

test('Cada enlace interno apunta a la edición que entrega el servidor', () => {
  const counts = newsPageCounts()
  for (const filter of categories) {
    const tipo = filter.toLowerCase()
    const rows = newsRows(filter).filter(
      (row) => !row[6] || row[6] === 'mapocho',
    )
    assert.equal(counts[tipo], Math.ceil(rows.length / newsPageSize))
    const collected = []
    for (let page = 1; page <= counts[tipo]; page++) {
      const params = new URLSearchParams({ tipo, pagina: String(page) })
      const edition = selectNews(params)
      assert.equal(
        newsPageAsset(params, counts),
        tipo === 'todas' && page === 1
          ? '/noticias'
          : '/ediciones/' + tipo + '-' + page,
      )
      assert.equal(edition.filter, filter)
      assert.equal(edition.current, page)
      assert.equal(edition.ranges.length, counts[tipo])
      assert.deepEqual(edition.ranges[page - 1], [
        edition.rows.at(-1)[0],
        edition.rows[0][0],
      ])
      assert(edition.rows.length <= newsPageSize)
      collected.push(...edition.rows)
    }
    assert.deepEqual(collected, rows)
  }
})

test('Las páginas fuera de rango y las categorías inválidas conservan el filtro resuelto', () => {
  const counts = newsPageCounts()
  for (const query of [
    '',
    'tipo=constructor&pagina=-3',
    'tipo=../oficial&pagina=2.5',
    'tipo=empresa&pagina=999',
    'tipo=oficial&pagina=Infinity',
    'tipo=prensa&pagina=NaN',
    'tipo=desconocida&pagina=999',
  ]) {
    const params = new URLSearchParams(query)
    const { filter, current } = selectNews(params)
    const key = filter.toLowerCase()
    assert.equal(
      newsPageAsset(params, counts),
      key === 'todas' && current === 1
        ? '/noticias'
        : '/ediciones/' + key + '-' + current,
      query,
    )
  }
})

test('El índice, los rangos y las filas provienen de la edición entregada por PostgreSQL', () => {
  const source = newsRows('Oficial')
    .filter((row) => !row[6] || row[6] === 'mapocho')
    .slice(0, newsPageSize + 1)
  const counts = newsPageCounts(source)
  const params = new URLSearchParams('tipo=oficial&pagina=999')
  assert.deepEqual(counts, {
    todas: 2,
    oficial: 2,
    prensa: 1,
    empresa: 1,
    universidad: 1,
  })
  assert.equal(newsPageAsset(params, counts), '/ediciones/oficial-2')
  const page = selectNews(params, source)
  assert.deepEqual(page.rows, [source.at(-1)])
  assert.equal(page.total, source.length)
  assert.deepEqual(page.ranges, [
    [source[newsPageSize - 1][0], source[0][0]],
    [source.at(-1)[0], source.at(-1)[0]],
  ])
  const empty = selectNews(new URLSearchParams('tipo=prensa'), source)
  assert.deepEqual(empty.rows, [])
  assert.deepEqual(empty.ranges, [])
  assert.equal(empty.pages, 1)
})

test('Las noticias del bot llevan río, consulta y ubicación sin alterar la portada del Mapocho', () => {
  const standard = newsRows('Todas')
    .filter((row) => !row[6])
    .slice(0, newsPageSize)
  const story = [
    '2026-01-14',
    'Universidad',
    'Universidad',
    'Informe del río Loa',
    'Un estudio del Loa.',
    'https://example.org/loa',
    'loa',
    '2026-01-22',
    'Página 8',
  ]
  const withRiver = [story, ...standard]
  assert.deepEqual(newsPageCounts(withRiver), newsPageCounts(standard))
  assert.deepEqual(selectNews(new URLSearchParams(), withRiver).rows, standard)
  const entries = taggedArticles(withRiver)
  assert.equal(entries.length, 1)
  assert.deepEqual(entries[0], {
    caso: 'loa',
    fecha: story[0],
    publicacion: story[0],
    consulta: story[7],
    tipo: story[1],
    titulo: story[3],
    documento: story[3],
    texto: story[4],
    url: story[5],
    fuente: story[2],
    ubicacion: story[8],
  })
})
