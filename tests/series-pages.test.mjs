import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { testVite } from './vite.mjs'
import snapshot from '../public/data/snapshot.json' with { type: 'json' }

const vite = await testVite('pages')
const { catalog } = await vite.ssrLoadModule('/src/explorer/catalog.ts')
const { keyAt, link, pageSize, resolveQuery, selectData } =
  await vite.ssrLoadModule('/src/explorer/model.ts')
const { assemble, loadSeries, requiredBlocks, selectionFor } =
  await vite.ssrLoadModule('/src/explorer/series.ts')
const { partition } = await vite.ssrLoadModule('/src/explorer/partition.ts')
const { publication } = await vite.ssrLoadModule('/src/edition.ts')

const wire = (value) => JSON.parse(JSON.stringify(value))
const sha = (body) => createHash('sha256').update(body).digest('hex')
const original = wire(catalog(snapshot))
const edition = publication(snapshot)
const directory = wire(edition.directory)
const blocks = Object.fromEntries(
  [...edition.files].map(([id, body]) => [id, JSON.parse(body)]),
)

// Reconstruir el orden de PostgreSQL desde el original, sin usar el modelo
// del navegador. Los ordinales empiezan en 1 dentro de cada estudio.
function latestFirst(a, b) {
  for (const key of ['day', 'time', 'sample']) {
    const diff = Buffer.compare(
      Buffer.from(b.point[key] ?? ''),
      Buffer.from(a.point[key] ?? ''),
    )
    if (diff) return diff
  }
  return (b.point.row ?? 0) - (a.point.row ?? 0) || b.ordinal - a.ordinal
}

const series = original.flatMap(({ id, area, points }) => {
  const groups = new Map()
  points.forEach((point, i) => {
    const { site, parameter } = point
    const key = JSON.stringify([site, parameter])
    if (!groups.has(key))
      groups.set(key, {
        study: id,
        area,
        site,
        metal: parameter,
        rows: [],
        days: new Set(),
      })
    groups.get(key).rows.push({ point, ordinal: i + 1 })
    groups.get(key).days.add(point.day)
  })
  for (const group of groups.values()) group.rows.sort(latestFirst)
  return [...groups.values()]
})

function address({ study, site, metal }, extra) {
  return link({ study, site, metal, view: 'tabla', period: 'todo', ...extra })
}

function open(href) {
  const { pathname, search } = new URL(href, 'https://alertasanitaria.cl')
  const ids = requiredBlocks(directory, pathname, search)
  const selected = Object.fromEntries(ids.map((id) => [id, blocks[id]]))
  const studies = assemble({ directory, blocks: selected })
  const model = selectData(studies, selectionFor(pathname, search, directory))
  return { ids, model }
}

test('El índice y cada página coinciden con el orden y el contenido originales', () => {
  assert.equal(pageSize, 25)
  assert(directory.every((s) => !s.points.length))
  assert.equal(directory.flatMap((s) => s.index.series).length, series.length)
  const sql = []
  for (const group of series) {
    const { study, site, metal, rows } = group
    const found = directory.find((s) => s.id === study).index
    const entry = found.series.find(
      (s) => s.site === site && s.parameter === metal,
    )
    assert.deepEqual(
      found.calendars[entry.calendar].map((i) => found.days[i]),
      rows.map((r) => r.point.day),
    )
    assert.equal(entry.pages.length, Math.ceil(rows.length / pageSize))
    for (const [i, id] of entry.pages.entries()) {
      const expected = rows.slice(i * pageSize, (i + 1) * pageSize)
      sql.push({
        study,
        site,
        parameter: metal,
        page: i + 1,
        positions: expected.map((r) => r.ordinal),
      })
      assert.equal(id, sha(edition.files.get(id)))
      assert.equal(blocks[id].length, expected.length)
      for (const [n, row] of blocks[id].entries()) {
        const { position, siblings, certificate, ...point } = row
        assert.equal(position, i * pageSize + n)
        assert.deepEqual(point, expected[n].point)
        if (study === 'sma') {
          assert.equal(certificate.sample, point.sample)
          assert.equal(certificate.station, point.site)
          assert.equal(certificate.day, point.day)
          assert.equal(siblings.length, Object.keys(certificate.results).length)
          assert(
            siblings.some(
              ([k, raw, n]) =>
                k === metal && raw === point.raw && n === point.row,
            ),
          )
        } else assert(!certificate)
      }
    }
  }
  assert.equal(sql.length, edition.files.size)
  const partitioned = (pages) =>
    partition(original, snapshot, (rows) => sha(JSON.stringify(rows)), pages)
  assert.deepEqual(wire(partitioned(sql)), directory)
  assert.throws(() => partitioned([...sql, sql[0]]), /duplicada/)
  assert.throws(() => partitioned(sql.slice(1)), /discrepan/)
  const wrong = structuredClone(sql)
  wrong.find((p) => p.positions.length > 1).positions.reverse()
  assert.throws(() => partitioned(wrong), /discrepan/)
})

test('Cada enlace de muestra sin número de página recupera la misma toma en tabla y gráfico', () => {
  let splitDays = 0
  for (const group of series) {
    for (const [i, { point }] of group.rows.entries()) {
      if (
        i > 0 &&
        i % pageSize === 0 &&
        point.day === group.rows[i - 1].point.day
      )
        splitDays++
      for (const view of ['tabla', 'grafico']) {
        const href = address(group, { view, ...keyAt(point) })
        assert(!href.includes('pagina='))
        const { ids, model } = open(href)
        const selected = model.display.selected
        assert.equal(selected.position, i, href)
        assert.equal(selected.raw, point.raw, href)
        assert.deepEqual(keyAt(selected), keyAt(point), href)
        if (view === 'tabla') {
          assert.equal(ids.length, 1, href)
          assert.equal(model.page, Math.floor(i / pageSize) + 1, href)
          assert(model.entries.length <= pageSize)
        }
      }
    }
  }
  assert(
    splitDays > 0,
    'La prueba debe incluir fechas repartidas entre páginas',
  )
})

test('Una fecha entre dos páginas conserva ambas tomas en una sola tabla', () => {
  const href =
    '/mediciones?estudio=arc017-01&punto=RM-LA&parametro=as&vista=tabla' +
    '&fecha=2026-11-28&hora=14%3A58&muestra=65648-1%2F2026&fila=23861'
  const table = open(href + '&periodo=todo')
  assert.equal(table.model.page, 2)
  assert.equal(table.model.display.selected.row, 23861)
  const short = open(
    href + '&periodo=fechas&desde=2026-11-28&hasta=2026-11-28&pagina=999',
  )
  assert.equal(short.ids.length, 2)
  assert.equal(short.model.pages, 1)
  assert.equal(short.model.display.selected.row, 23861)
  assert(short.model.entries.some((p) => p.row === 24137))
  assert(short.model.entries.every((p) => p.day === '2026-11-28'))
})

test('La toma de un enlace compartido tiene prioridad si se corrió el número de página', () => {
  const source = series.find(
    (s) => s.study === 'red' && s.site === 'Las Condes' && s.metal === 'mn',
  )
  // Antes de incorporarse el resultado más reciente, la fila 51 era la 50.
  const { point } = source.rows[pageSize * 2]
  const shared = address(source, { page: 2, ...keyAt(point) })
  assert(shared.includes('pagina=2'))
  const { model } = open(shared)
  assert.equal(model.page, 3)
  assert.equal(model.display.selected.row, point.row)
  assert.equal(open(address(source, { page: 2 })).model.page, 2)
  const older = address(source, {
    view: 'grafico',
    period: '7',
    ...keyAt(point),
  })
  assert(!older.includes('periodo='))
  assert.equal(open(older).model.display.selected.row, point.row)
})

test('Los períodos de 7 y 30 días usan fechas de la serie y no cantidades de filas', () => {
  for (const group of series) {
    const latest = Date.parse(group.rows[0].point.day)
    for (const period of ['7', '30']) {
      const href = address(group, { view: 'grafico', period })
      const { model } = open(href)
      const visible = group.rows.filter(
        ({ point }) =>
          latest - Date.parse(point.day) < Number(period) * 86400000,
      )
      assert.equal(model.total, visible.length, href)
      assert.deepEqual(
        model.range,
        [visible.at(-1).point.day, visible[0].point.day],
        href,
      )
      // PostgreSQL almacena las horas nulas al final. Para recorrer el día
      // en pantalla la ronda de tarde va después de la de las 05:40.
      const positions = visible.map((_, i) => i).reverse()
      if (
        group.study === 'anam' &&
        group.site === 'Bocatoma Las Mercedes' &&
        ['mn', 'cux', 'cd'].includes(group.metal)
      ) {
        assert.deepEqual(
          model.entries.map((r) => r.sample.slice(0, 3)),
          ['C38', 'C39', 'C40', 'C41'],
        )
        // El 25 la tarde carece de hora. El 26 ocurre lo inverso.
        positions.splice(0, 2, 2, 3)
      }
      assert.deepEqual(
        model.entries.map((r) => r.position),
        positions,
        href,
      )
    }
  }
})

test('Un intervalo recortado se recorre completo, sin saltos, repeticiones ni páginas vacías', () => {
  const group = series.find(
    (s) => s.study === 'red' && s.site === 'Las Condes' && s.metal === 'mn',
  )
  const from = group.rows.at(-6).point.day
  const to = group.rows[6].point.day
  const expected = group.rows
    .map((r) => r.point)
    .filter((p) => p.day >= from && p.day <= to)
  const href = address(group, { period: 'fechas', from, to })
  const { pages } = open(href).model
  assert(pages > 2)
  const observed = []
  for (let n = 1; n <= pages; n++) {
    const { model, ids } = open(href + '&pagina=' + n)
    assert.equal(ids.length, 1)
    assert.equal(model.page, n)
    assert.equal(model.total, expected.length)
    assert.deepEqual(model.range, [from, to])
    assert(model.entries.length && model.entries.length <= pageSize)
    observed.push(...model.entries.toReversed().map((p) => p.row))
  }
  assert.deepEqual(
    observed,
    expected.map((p) => p.row),
  )
  for (const invalid of ['0', '-1', '2.5', 'NaN'])
    assert.equal(open(href + '&pagina=' + invalid).model.page, 1)
  assert.equal(open(href + '&pagina=999').model.page, pages)
  assert.equal(open('/potable?estudio=sma').model.study.id, 'red')
  assert.equal(
    open('/alimentos?tab=muestreos&estudio=red').model.study.id,
    'anam',
  )
})

test('Todas las comparaciones autorizadas conservan únicamente las fechas comunes y todas sus tomas', () => {
  const programs = ['sma', 'dga', 'nsca']
  const pairKey = (study, site) => JSON.stringify([study, site])
  for (const group of series) {
    const allowed = new Map()
    for (const other of series) {
      if (
        other.metal !== group.metal ||
        other.area !== group.area ||
        other === group
      )
        continue
      if (
        group.study !== other.study &&
        !(
          group.site === 'RM-LA' &&
          other.site === 'RM-LA' &&
          programs.includes(group.study) &&
          programs.includes(other.study)
        )
      )
        continue
      const days = [...group.days].filter((d) => other.days.has(d)).sort()
      if (!days.length) continue
      allowed.set(pairKey(other.study, other.site), days)
      const href = address(group, {
        view: 'comparar',
        peer: other.study,
        peerSite: other.site,
      })
      const { model, ids } = open(href)
      const { primary, secondary } = model.display
      assert.equal(model.state.view, 'comparar', href)
      assert.deepEqual(
        model.entries.map((p) => p.day),
        days,
        href,
      )
      for (const [source, displayed] of [
        [group, primary],
        [other, secondary],
      ]) {
        assert.equal(displayed.study.id, source.study, href)
        assert.equal(displayed.site, source.site, href)
        const positions = source.rows.flatMap(({ point }, i) =>
          days.includes(point.day) ? [i] : [],
        )
        assert.deepEqual(
          displayed.points.map((p) => p.position),
          positions.reverse(),
          href,
        )
      }
      const used = new Set([...primary.points, ...secondary.points])
      assert(
        ids.every((id) => blocks[id].some((p) => used.has(p))),
        href,
      )
    }
    const { pairs } = resolveQuery(directory, group)
    const offered = new Map(
      pairs.map((p) => [pairKey(p.study.id, p.site), [...p.days]]),
    )
    assert.deepEqual(offered, allowed)
  }
  const invalid = open('/mediciones?vista=comparar&con=peak').model
  assert.equal(invalid.state.view, 'grafico')
  assert.equal(invalid.display.secondary, undefined)
})

test('El plan abre las tres estaciones sin descargar la DGA hasta pedir el contraste', () => {
  const path = '/mediciones'
  const query = '?estudio=monitoreo&punto=RM-LA&parametro=mnd&fecha=2026-12-17'
  const compact = wire(directory)
  for (const study of compact)
    if (study.id !== 'sma')
      for (const entry of study.index.series) entry.pages = []
  for (const extra of [
    '',
    '&vista=comparar',
    '&vista=comparar&con=sma&otro=SF-PMS',
  ]) {
    const ids = requiredBlocks(compact, path, query + extra)
    assert.equal(ids.length, 3)
    assert(ids.every((id) => blocks[id]?.[0].study === 'sma'))
    const { model } = open(path + query + extra)
    assert.equal(model.entries.length, 15)
    assert.equal(model.display.selected.time, '10:48')
  }
  const { ids, model } = open(
    path + query + '&vista=comparar&con=nsca&otro=RM-LA',
  )
  assert.equal(ids.length, 4)
  assert.equal(model.entries.length, 1)
  assert.equal(model.display.secondary.points[0].time, '11:05')
})

test('Ninguna gráfica ni comparación acepta bloques incompletos', () => {
  const search = '?estudio=arc023-01&punto=RM-LA&parametro=mn&periodo=todo'
  const ids = requiredBlocks(directory, '/mediciones', search)
  assert(ids.length > 1)
  const partial = assemble({ directory, blocks: { [ids[0]]: blocks[ids[0]] } })
  assert.throws(
    () => selectData(partial, selectionFor('/mediciones', search, directory)),
    /edición/,
  )
  const comparison = search + '&vista=comparar&con=arc023-01&otro=SF-PMS'
  const requested = requiredBlocks(directory, '/mediciones', comparison)
  assert(requested.filter((id) => blocks[id][0].site === 'SF-PMS').length > 1)
  const incomplete = assemble({
    directory,
    blocks: Object.fromEntries(
      requested.slice(0, -1).map((id) => [id, blocks[id]]),
    ),
  })
  assert.throws(
    () =>
      selectData(
        incomplete,
        selectionFor('/mediciones', comparison, directory),
      ),
    /edición/,
  )
})

test('Un error o una página de otra edición permiten reintentar y las consultas simultáneas comparten la descarga', async (t) => {
  const search =
    '?estudio=arc023-01&punto=RM-LA&parametro=mn&periodo=todo&vista=tabla&pagina=2'
  const base = { directory, blocks: {} }
  const ids = requiredBlocks(directory, '/mediciones', search)
  assert.equal(ids.length, 1)
  const [id] = ids
  const other = sha(JSON.stringify(blocks[id].slice(1)))
  assert.notEqual(other, id)
  const bodies = [
    new Response(null, { status: 404 }),
    new Response(JSON.stringify(blocks[id].slice(1))),
    new Response(edition.files.get(id)),
  ]
  const fetch = t.mock.method(globalThis, 'fetch', async (path) => {
    assert.equal(path, '/series/' + id + '.json')
    return bodies.shift()
  })
  const load = () => loadSeries(base, '/mediciones', search)
  await assert.rejects(load(), /no disponible/)
  await assert.rejects(load(), /otra edición/)
  const [a, b] = await Promise.all([load(), load()])
  assert.deepEqual(a.blocks, { [id]: blocks[id] })
  assert.deepEqual(b.blocks, a.blocks)
  assert.equal(fetch.mock.callCount(), 3)
})

test('Un nombre inválido no envía solicitudes. Una página vacía o demasiado larga se rechaza aunque el hash coincida', async (t) => {
  const index = structuredClone(directory)
  const main = index
    .find((s) => s.id === 'sma')
    .index.series.find((s) => s.site === 'RM-LA' && s.parameter === 'mn')
  const sample = blocks[main.pages[0]][0]
  let body
  const fetch = t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(body),
  )
  const load = () =>
    loadSeries({ directory: index, blocks: {} }, '/mediciones', '')
  main.pages[0] = '../otro'
  await assert.rejects(load(), /desconocida/)
  assert.equal(fetch.mock.callCount(), 0)
  for (const rows of [[], Array(pageSize + 1).fill(sample)]) {
    body = JSON.stringify(rows)
    main.pages[0] = sha(body)
    await assert.rejects(load(), /incompleta/)
  }
})
