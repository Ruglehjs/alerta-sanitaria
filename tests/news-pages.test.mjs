import { strict as assert } from 'node:assert'
import test from 'node:test'
import { testVite } from './vite.mjs'

const vite = await testVite()

const { categories, newsPageAsset, newsPageSize } =
  await vite.ssrLoadModule('/src/newsPages.ts')
const { newsPageCounts, newsRows, selectNews, taggedArticles } =
  await vite.ssrLoadModule('/src/reports.ts')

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
