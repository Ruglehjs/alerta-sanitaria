import { strict as assert } from 'node:assert'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { testVite } from './vite.mjs'

const vite = await testVite()
const {
  readings,
  readBibliography,
  readingPath,
  searchReadings,
  readingSummary,
  bibliographyCsv,
  topics,
  source,
  fileDate,
  closingDate,
} = await vite.ssrLoadModule('/src/aportes/referencias.ts')
const { default: Contributions } = await vite.ssrLoadModule(
  '/src/pages/aportes-ciudadanos.tsx',
)
const { head } = await vite.ssrLoadModule('/src/seo.ts')
const index = '/aportes-ciudadanos'
function render(search = '', id = 'mapocho', path = index) {
  return renderToStaticMarkup(
    createElement(Contributions, {
      search,
      path,
      river: { id, nombre: 'Río ' + id },
    }),
  )
}

test('El aporte conserva las 35 referencias, los 36 enlaces y la numeración impresa', () => {
  assert.equal(fileDate, '2026-12-23')
  assert.equal(closingDate, '2026-12-26')
  assert.match(source, /^https:\/\/drive\.google\.com\/file\/d\//)
  assert.equal(topics.length, 8)
  assert.deepEqual(
    topics.flatMap((t) => t.items),
    readings,
  )
  assert.deepEqual(
    readings.map((r) => r.numero),
    Array.from({ length: 35 }, (_, i) => i + 1),
  )
  const urls = readings.flatMap((r) => r.enlaces)
  assert.equal(urls.length, 36)
  assert.equal(new Set(urls).size, 36)
  assert.deepEqual(
    readings.filter((r) => r.enlaces.length > 1).map((r) => r.numero),
    [32],
  )
  assert.equal(new Set(readings.map((r) => r.documento)).size, 35)
  const dois = readings
    .flatMap((r) => [r.doi, r.otroDoi])
    .filter(Boolean)
    .map((v) => v.toLowerCase())
  assert.equal(dois.length, 26)
  assert.equal(new Set(dois).size, 26)
  for (const r of readings) {
    assert.equal(r.pagina, r.numero <= 11 ? 1 : r.numero <= 22 ? 2 : 3)
    for (const value of [
      r.titulo,
      r.tema,
      r.fecha,
      r.lugar,
      r.autor,
      r.documento,
      r.ubicacion,
      r.alcance,
      r.resumen,
    ])
      assert(value.trim())
    assert.doesNotMatch(
      JSON.stringify(r),
      /@|\/srv\/|\/var\/|filestore|[?&](?:key|token|signature|auth)=/i,
    )
    for (const href of [...r.enlaces, r.consulta?.[1], r.anexo?.url].filter(
      Boolean,
    )) {
      const url = new URL(href)
      assert.equal(url.protocol, 'https:')
      assert(!url.username && !url.password)
    }
  }
})

test('Las fichas de catálogo, la tesis, las notas y los identificadores discrepantes quedan separados', () => {
  assert.deepEqual(
    readings
      .filter((r) => r.acceso === 'Ficha bibliográfica')
      .map((r) => r.numero),
    [7, 13],
  )
  assert.equal(readings.filter((r) => r.acceso === 'Resumen').length, 14)
  assert.equal(readings[2].fecha, '2008')
  assert.equal(readings[2].relacionada, 6)
  assert.equal(readings[5].relacionada, 3)
  assert.match(readings[5].ubicacion, /OpenAIRE/)
  assert.match(readings[2].resumen, /2001 y 2002/)
  assert.equal(readings[9].fecha, '22 dic 2026')
  assert.equal(readings[9].enSitio, '/alimentos')
  assert.equal(readings[8].enSitio, '/fuentes')
  assert.match(readings[17].nota, /2011.*2012/)
  assert.match(readings[23].fecha, /Sin fecha/)
  assert.match(readings[25].documento, /Sonora/i)
  assert.match(readings[25].fecha, /2026/)
  assert.match(readings[31].nota, /cuatro autores/)
  assert.match(readings[34].nota, /dos identificadores/)
  assert.notEqual(readings[34].doi, readings[34].otroDoi)
  assert.equal(readings.filter((r) => r.otroDoi).length, 1)
  assert.match(readings[21].alcance, /riego|agrícola/)
  assert.match(readings[21].alcance, /potable/)
})

test('El índice conserva los demás aportes y da una entrada propia al Maipo', () => {
  const main = render()
  assert.match(main, /Javier Zúñiga Tapia/)
  assert.match(main, /href="\/aportes-ciudadanos\/los-bronces"/)
  assert.match(main, /href="\/aportes-ciudadanos\?aporte=bibliografia"/)
  assert.doesNotMatch(main, /bibControls|bibSources/)
  assert.match(
    render('rio=maipo', 'maipo'),
    /aporte=bibliografia&amp;rio=maipo/,
  )
  assert.doesNotMatch(
    render('rio=maipo', 'maipo'),
    /Javier Zúñiga|Aún no hay aportes/,
  )
  assert.doesNotMatch(render('rio=loa', 'loa'), /aporte=bibliografia/)
  assert.doesNotMatch(
    render('aporte=bibliografia', 'mapocho', index + '/los-bronces'),
    /bib-heading/,
  )
  assert.doesNotMatch(render('aporte=invalido'), /bib-heading/)
  assert.match(
    head({
      path: index,
      search: 'rio=maipo',
      options: [{ id: 'maipo', nombre: 'Río Maipo' }],
    }),
    /bibliografía ciudadana sobre la cuenca del Maipo/,
  )
  assert.equal(readBibliography('maipo', '').item.numero, 7)
  assert.equal(readBibliography('mapocho', '').item.numero, 1)
  assert.match(
    head({ path: index, search: 'aporte=bibliografia' }),
    /<title [^>]*>Bibliografía del Mapocho y el Maipo/,
  )
  assert.match(
    head({ path: index, search: 'aporte=bibliografia' }),
    /rel="canonical"[^>]+aporte=bibliografia/,
  )
})

test('Cada enlace recupera el río, la lectura y una sola sección opcional', () => {
  for (const entry of readings) {
    for (const river of ['mapocho', 'maipo'])
      for (const panel of [undefined, 'fuentes', 'indice', 'metodo']) {
        const path = readingPath(river, entry.numero, panel)
        const url = new URL(path, 'https://example.org')
        assert.equal(url.searchParams.get('rio') ?? 'mapocho', river)
        const state = readBibliography(river, url.search)
        assert.equal(state.item, entry)
        assert.equal(state.panel, panel)
        assert(state.group.items.includes(entry))
      }
    const summary = readingSummary(entry)
    assert.equal(summary.titulo, entry.titulo)
    assert.equal(summary.alcance, entry.alcance)
    assert(summary.referencia.includes(entry.autor))
    assert.equal(summary.filas[0].valor, entry.numero + ' de 35')
  }
  assert.doesNotMatch(
    render('aporte=bibliografia'),
    /<details[^>]* open|bibSources|Descargar 35|<table/,
  )
  const deep = render('aporte=bibliografia&referencia=32&vista=fuentes')
  assert.equal(deep.match(/<details[^>]* open/g)?.length, 1)
  assert.match(deep, /Ficha de la universidad/)
  assert.match(deep, /Versión en PDF/)
  assert.match(deep, /pág. 3, n.º 32/)
  for (const bad of ['0', '-1', '999', '03', '1e1', '3.0', '']) {
    const state = readBibliography(
      'maipo',
      'referencia=' + bad + '&vista=inexistente',
    )
    assert(state.invalid)
    assert.equal(state.item.numero, 7)
    assert.equal(state.panel, undefined)
  }
  assert.match(
    render('aporte=bibliografia&referencia=900'),
    /No encontramos esa lectura/,
  )
})

test('La búsqueda ignora tildes y el CSV mantiene una fila por referencia y sus fuentes', () => {
  assert(searchReadings('arSenico Chile').some((r) => r.numero === 30))
  assert.deepEqual(searchReadings('NO-EXISTE-ZZZ'), [])
  assert.deepEqual(searchReadings(''), readings)
  const csv = bibliographyCsv()
  assert.equal(csv[0], '\uFEFF')
  const rows = csv.slice(1).trimEnd().split('\r\n')
  assert.equal(rows.length, 36)
  const fields = (row) =>
    Array.from(row.matchAll(/(?:^|;)"((?:""|[^"])*)"/g), (m) =>
      m[1].replaceAll('""', '"'),
    )
  const headers = fields(rows[0])
  assert.equal(headers.length, 26)
  for (const item of readings) {
    const row = fields(rows[item.numero])
    assert.equal(row.length, headers.length)
    assert.equal(row[0], String(item.numero))
    assert.equal(row[1], String(item.pagina))
    assert.equal(row[6], item.documento)
    assert.equal(row[7], item.fecha)
    assert.equal(row[10], item.resumen)
    assert.equal(row[11], item.alcance)
    assert.equal(row[14], item.doi ?? '')
    assert.equal(row[15], item.otroDoi ?? '')
    assert.deepEqual(row.slice(16, 18).filter(Boolean), item.enlaces)
    assert.equal(row[20], item.anexo?.nombre ?? '')
    assert.equal(row[21], item.anexo?.url ?? '')
    assert.equal(row[22], item.anexo?.detalle ?? '')
    assert.deepEqual(row.slice(-3), [source, fileDate, closingDate])
    assert(row.every((field) => !/^\s*[-=@+]/.test(field)))
  }
})

test('La cartografía y los dos suplementos permanecen dentro de sus referencias', () => {
  const extras = readings.filter((item) => item.anexo)
  assert.deepEqual(
    extras.map((item) => item.numero),
    [9, 16, 25],
  )
  assert.equal(new Set(extras.map((item) => item.anexo.url)).size, 3)
  assert.equal(searchReadings('cartografia 30 estaciones')[0].numero, 9)
  assert.match(extras[0].anexo.detalle, /30 estaciones y 40 tramos/)
  assert.match(extras[0].anexo.detalle, /No indica cuándo/)
  assert.match(extras[1].anexo.url, /[.]docx$/i)
  assert.match(extras[2].anexo.url, /[.]pdf$/i)
  for (const item of extras) {
    assert(!item.enlaces.includes(item.anexo.url))
    const query = 'aporte=bibliografia&referencia=' + item.numero
    assert(!render(query).includes(item.anexo.url))
    const open = render(query + '&vista=fuentes')
    assert(open.includes(item.anexo.url))
    assert(open.includes(item.anexo.nombre))
    assert(open.includes(item.anexo.detalle))
  }
})

test('Los aportes de cada río conservan sus enlaces y la guía tiene su propia descripción', () => {
  for (const [id, total] of [
    ['mapocho', 4],
    ['maipo', 2],
    ['loa', 1],
  ]) {
    const river = { id, nombre: 'Río ' + id }
    const html = render('rio=' + id, id)
    assert.equal((html.match(/<article\b/g) ?? []).length, total, id)
    const suffix = id === 'mapocho' ? '' : '&amp;rio=' + id
    assert(
      html.includes(
        'href="/aportes-ciudadanos?aporte=ley-19300' + suffix + '"',
      ),
    )
    assert.equal(
      html.includes(
        'href="/aportes-ciudadanos?aporte=bibliografia' + suffix + '"',
      ),
      id !== 'loa',
    )
    const law = head({
      path: index,
      options: [river],
      search: 'aporte=ley-19300&rio=' + id,
    })
    assert.match(law, /<title [^>]*>¿Qué dice la Ley 19.300/)
    assert.match(
      law,
      /name="description"[^>]*Puedes pedir a los organismos públicos/,
    )
    assert.doesNotMatch(law, /rel="canonical"[^>]+aporte=bibliografia/)
  }
})
