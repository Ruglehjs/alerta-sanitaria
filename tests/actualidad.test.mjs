import assert from 'node:assert/strict'
import test from 'node:test'
import snapshot from '../public/data/snapshot.json' with { type: 'json' }
import revision from '../public/data/revision.json' with { type: 'json' }
import { testVite } from './vite.mjs'

const vite = await testVite('pages')
const { actualidadRegional } = await vite.ssrLoadModule('/src/actualidad.ts')
const { actualidadMapocho } = await vite.ssrLoadModule(
  '/src/actualidad.server.ts',
)
const { catalog } = await vite.ssrLoadModule('/src/explorer/catalog.ts')
const { selectData } = await vite.ssrLoadModule('/src/explorer/model.ts')
const { selectionFor } = await vite.ssrLoadModule('/src/explorer/series.ts')
const { localRivers } = await vite.ssrLoadModule('/src/edition.ts')
const { riverRecord, casePath, readingText, slug } =
  await vite.ssrLoadModule('/src/rios/model.ts')
const { reference } = await vite.ssrLoadModule('/src/rios/measurements.ts')
const { newsRows, newsPageSize, selectNews } =
  await vite.ssrLoadModule('/src/reports.ts')
const live = { ...snapshot, checkedAt: revision.checkedAt }
const estudios = catalog(live)
const url = (href) => new URL(href, 'https://alertasanitaria.cl')
const portada = (id) => riverRecord(localRivers, casePath(id))

test('La captación tiene fecha, referencia y enlace propios, independientes del río', () => {
  const corte = estudios.map((s) => ({
    ...s,
    points: s.points.filter((p) => p.day <= '2026-12-28'),
  }))
  const { medicion } = actualidadMapocho(corte)
  assert.equal(medicion.fecha, '2026-12-28')
  assert.match(medicion.titulo, /Bocatoma San Enrique.*Manganeso 0,391 mg\/L/)
  assert.match(medicion.fuente, /SISS.*07:00/)
  assert.match(
    medicion.detalle,
    /Agua cruda.*Bajo el límite de captación de 0,60 mg\/L/,
  )
  assert.doesNotMatch(
    JSON.stringify(medicion),
    /Los Almendros|riego|red potable/,
  )
  const { pathname, search } = url(medicion.href)
  const { display } = selectData(corte, selectionFor(pathname, search, corte))
  assert.equal(display.primary.study.id, 'siss')
  assert.equal(display.selected.day, medicion.fecha)
  assert.equal(display.selected.time, '07:00')
  assert.equal(display.selected.raw, '0,391')

  const actual = actualidadMapocho(estudios).medicion
  assert.equal(actual.fecha, '2026-12-29')
  assert.match(actual.titulo, /Bocatoma San Enrique.*Manganeso 0,582 mg\/L/)
  assert.match(actual.fuente, /Aguas Andinas vía Gob.cl.*07:00/)
  assert.match(
    actual.detalle,
    /Agua cruda.*captación.*no confirma la reanudación/,
  )
  assert.doesNotMatch(actual.fuente, /SISS/)
  const ruta = url(actual.href)
  assert.equal(ruta.searchParams.get('estudio'), 'siss')
  assert.equal(ruta.searchParams.get('fecha'), actual.fecha)
  assert.equal(ruta.searchParams.get('hora'), '07:00')
})

test('Se elige la lectura puntual más reciente sin confundir un máximo, otro río o el día de publicación', () => {
  const puntos = estudios.find((s) => s.id === 'siss')
  const lecturas = puntos.points.filter((r) => r.day === '2026-12-25')
  const ajenos = estudios.filter((s) =>
    ['maipo', 'cuncumen', 'peak'].includes(s.id),
  )
  const dga = estudios.find((s) => s.id === 'dga')
  ajenos.push({
    ...dga,
    points: dga.points.filter((p) => /Maipo/.test(p.site)),
  })
  assert.equal(actualidadMapocho(ajenos, []).medicion, undefined)
  const hora = lecturas
    .map((p) => p.time)
    .sort()
    .at(-1)
  for (const points of [lecturas, lecturas.toReversed()]) {
    const { medicion, caso } = actualidadMapocho(
      [...ajenos, { ...puntos, points }],
      [],
    )
    assert.equal(caso, undefined)
    assert.equal(medicion.fecha, '2026-12-25')
    assert.equal(url(medicion.href).searchParams.get('hora'), hora)
  }
  const diario = estudios.find((s) => s.id === 'sma')
  const { medicion: rio } = actualidadMapocho([diario])
  const { pathname, search } = url(rio.href)
  const { display } = selectData(
    [diario],
    selectionFor(pathname, search, [diario]),
  )
  assert.equal(
    display.selected.day,
    diario.points
      .map((p) => p.day)
      .sort()
      .at(-1),
  )
  assert.equal(
    display.selected.sample,
    url(rio.href).searchParams.get('muestra'),
  )
  assert.doesNotMatch(rio.detalle, /captación/)
})

test('El canal, la red y el informe preliminar mantienen su tipo y la referencia de cada uso', () => {
  const ultima = (id, dia) => {
    const s = estudios.find((s) => s.id === id)
    return actualidadMapocho([
      { ...s, points: s.points.filter((p) => p.day === dia) },
    ]).medicion
  }
  const canal = ultima('anam', '2026-12-26')
  assert.match(canal.titulo, /Bocatoma Las Mercedes.*0,21 mg\/L/)
  assert.match(canal.detalle, /Sobre el límite de riego/)
  assert.equal(url(canal.href).searchParams.get('muestra'), 'C41 · Tarde')
  const red = ultima('red', '2026-12-26')
  assert.match(red.titulo, /<0,016 mg\/L/)
  assert.match(red.detalle, /Bajo el límite de agua potable/)
  assert(url(red.href).searchParams.has('fila'))
  assert(url(red.href).searchParams.has('planilla'))
  assert.equal(
    ultima('pre', '2026-12-23').fuente.match(/Preliminar/g)?.length,
    1,
  )
})

test('Omitir el mismo documento y las notas de otro río conserva la página de la noticia', () => {
  const datos = estudios.find((s) => s.id === 'siss')
  const siss = {
    ...datos,
    points: datos.points.filter((p) => p.day === '2026-12-28'),
  }
  const [primera, otra] = newsRows('Todas').filter((row) => !row[6])
  const documento = siss.points[0].url
  const repetida = [...primera]
  repetida[5] = documento + '#page=2'
  const notas = [
    [...primera, 'maipo'],
    ...Array(newsPageSize).fill(repetida),
    otra,
  ]
  const { caso } = actualidadMapocho([siss], notas)
  const { pathname, searchParams } = url(caso.href)
  assert.equal(pathname, '/noticias')
  assert.equal(searchParams.get('pagina'), '2')
  assert.equal(searchParams.get('noticia'), slug(otra[3]))
  assert.equal(selectNews(searchParams, notas).rows[0][3], caso.titulo)
  assert.equal(actualidadMapocho([siss], [repetida]).caso, undefined)
})

test('Cada portada regional conserva su noticia y el resultado con fecha, signo, unidad y uso', () => {
  for (const { id } of localRivers.cases) {
    const registro = portada(id)
    const { caso, medicion } = actualidadRegional(registro)
    const r = registro.samples[0]
    const nota = registro.news.find(
      (n) => n.url.split('#')[0] !== r.url.split('#')[0],
    )
    assert.equal(caso.fecha, nota.fecha, id)
    assert.equal(caso.titulo, nota.titulo, id)
    assert(caso.fuente.includes(nota.fuente))
    assert.equal(url(caso.href).pathname, casePath(id) + '/noticias')
    assert.equal(url(caso.href).searchParams.get('noticia'), slug(nota.titulo))
    assert.equal(medicion.fecha, r.fecha)
    assert.equal(medicion.href, casePath(id, r))
    assert(medicion.titulo.includes(r.lugar))
    assert((medicion.titulo + medicion.detalle).includes(readingText(r)))
    assert(medicion.detalle.includes(reference(r).text))
  }
  const hasta = (id, dia) =>
    actualidadRegional(
      riverRecord(
        {
          ...localRivers,
          samples: localRivers.samples.filter((s) => s.fecha <= dia),
        },
        casePath(id),
      ),
    )
  const maipo = hasta('maipo', '2026-12-20')
  assert.match(maipo.medicion.fuente, /Preliminar.*LSA-PUCV/)
  assert.match(maipo.medicion.titulo, /M1.*2 parámetros/)
  assert.equal(maipo.medicion.fecha, '2026-12-20')
  assert.match(hasta('cruces', '2026-09-01').medicion.titulo, /22 parámetros/)
  const { caso, medicion } = actualidadRegional({
    ...portada('loa'),
    samples: [],
  })
  assert(caso)
  assert.equal(medicion, undefined)
})

test('El HTML de Inicio no trae el catálogo y conserva la selección al cambiar de estación o río', async () => {
  const { render, origin, publication } = await vite.ssrLoadModule(
    '/src/entry-server.tsx',
  )
  const template =
    '<title data-seo>Alerta Sanitaria</title><div id="root"></div>'
  const edicion = publication(live)
  function initial(path, source) {
    const html = render(origin + path, live, template, source)
    const state = JSON.parse(
      html.match(/id="initial" type="application\/json">([^<]+)</)[1],
    )
    for (const item of Object.values(state.actualidad ?? {})) {
      assert(html.includes('href="' + item.href.replaceAll('&', '&amp;') + '"'))
      assert(html.includes('dateTime="' + item.fecha + '"'))
    }
    return state
  }
  const inicio = initial('/')
  const estacion = initial('/rio/SF-PMS?metal=cu', edicion)
  assert.deepEqual(estacion.actualidad, inicio.actualidad)
  const noticia = inicio.actualidad.caso
  const notas = initial(noticia.href, edicion).news.rows
  assert(
    notas.some(
      ([dia, , , titulo]) => dia === noticia.fecha && titulo === noticia.titulo,
    ),
  )
  assert.deepEqual(estacion.selection, { station: 'SF-PMS', metal: 'cu' })
  assert.equal(estacion.explorer, undefined)
  assert.equal(estacion.news, undefined)
  assert.equal(estacion.data.batches.at(-1).day, live.batches.at(-1).day)
  assert(
    estacion.data.batches.every((b) =>
      b.samples.every((s) => s.station === 'SF-PMS'),
    ),
  )
  const regional = initial('/rios/loa', edicion)
  assert.deepEqual(regional.actualidad, actualidadRegional(portada('loa')))
  assert.deepEqual(regional.rivers.news, [])
  const noticias = initial(regional.actualidad.caso.href, edicion)
  assert.equal(noticias.actualidad, undefined)
  assert.equal(noticias.rivers.news.length, portada('loa').news.length)
  assert.deepEqual(
    initial('/rios/loa/fuentes', edicion).rivers.news,
    noticias.rivers.news,
  )
})
