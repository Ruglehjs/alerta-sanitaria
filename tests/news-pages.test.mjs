import { strict as assert } from 'node:assert'
import test from 'node:test'
import { testVite } from './vite.mjs'

const vite = await testVite()

const { categories, newsPageAsset, newsPageSize } =
  await vite.ssrLoadModule('/src/newsPages.ts')
const { newsPageCounts, newsRows, selectNews } =
  await vite.ssrLoadModule('/src/reports.ts')

test('Cada enlace interno apunta a la edición que entrega el servidor', () => {
  const counts = newsPageCounts()
  for (const filter of categories) {
    const tipo = filter.toLowerCase()
    const rows = newsRows(filter)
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
  const source = newsRows('Oficial').slice(0, newsPageSize + 1)
  const counts = newsPageCounts(source)
  const params = new URLSearchParams('tipo=oficial&pagina=999')
  assert.deepEqual(counts, { todas: 2, oficial: 2, prensa: 1, empresa: 1 })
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
