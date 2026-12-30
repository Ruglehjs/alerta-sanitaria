import test from 'node:test'
import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { checkFoodBalance } from './food-balance.mjs'
import {
  categories,
  newsPath,
  origin,
  paths,
  selectNews,
  render,
  timelineEntries,
  timelinePageSize,
  publication,
} from '../.pages/server/entry-server.js'

const dist = resolve(process.env.ALERTA_WORK || '.pages/site', 'dist')
const file = (name) => readFileSync(join(dist, name), 'utf8')
const words = (html) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ')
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

test('Pages incluye los estáticos originales sin duplicarlos en la salida de Vite', () => {
  const client = '.pages/public'
  assert(existsSync(join(client, 'index.html')))
  assert(existsSync(join(client, 'assets')))
  assert(!existsSync(join(client, 'data')))
  assert(!existsSync(join(client, 'gota.svg')))
  const same = (name) =>
    assert.deepEqual(
      readFileSync(join(dist, name)),
      readFileSync(join('public', name)),
      name,
    )
  same('gota.svg')
  for (const folder of ['territorio', 'geo', 'photos', 'social']) {
    assert(!existsSync(join(client, folder)), folder)
    const files = readdirSync(join('public', folder), {
      recursive: true,
      withFileTypes: true,
    })
    for (const entry of files) {
      if (entry.isFile()) same(relative('public', join(entry.parentPath, entry.name)))
    }
  }
})

test('Los JSON publicados en data coinciden con el inventario de fuentes de Linux', () => {
  const inventory = (folder) =>
    readdirSync(folder, { recursive: true })
      .filter((name) => name.endsWith('.json'))
      .sort()
  assert.deepEqual(inventory(join(dist, 'data')), inventory('public/data'))
})

test('Los 21 encuadres 3D y sus corrientes se sirven localmente bajo demanda', () => {
  function webp(path, max) {
    const image = readFileSync(join(dist,path+'.webp'))
    assert.equal(image.toString('ascii',8,12),'WEBP',path)
    assert(image.length < max,path)
  }
  const cameras = JSON.parse(readFileSync('src/recorrido/encuadres.json'))
  assert.equal(Object.keys(cameras).length,12)
  const rivers = ['mapocho','aconcagua','blanco','choapa','cruces','damas','estrecho','la-ligua','loa','maipo']
  for(const river of rivers) {
    const model = parse('territorio/'+river+'.json')
    webp('territorio/'+model.heightMap,250000)
    for(const tile of model.tiles) {
      webp('territorio/'+tile.id,520000)
      if (tile.origin) webp('territorio/'+tile.id+'-altitud',250000)
    }
    const paths = parse('territorio/'+(river==='mapocho'?'':river+'-')+'cauces.json')
    assert(paths.lines.some(line=>line.role==='main'),river)
    for (const name of river==='mapocho'?Object.keys(cameras):[river]) {
      webp('territorio/vistas/'+name,450000)
      const view = parse('territorio/vistas/agua/' + name + '.json')
      assert(view.paths.length > 0 && view.paths.every(path => path.d.startsWith('M')), name)
      assert.equal(view.paths.some(path => path.role === 'conduccion'), name === 'neutralizacion', name)
      assert.equal(view.pins.length > 0, river === 'mapocho', name)
      if (name === 'yerba-loca') assert.equal(view.pins.length, 2)
    }
  }
  webp('territorio/sombras', 60000)
  const shadows = parse('territorio/sombras.json')
  assert.equal(shadows.northUp, true)
  assert.equal(shadows.bounds.length, 4)
  const mine = parse('territorio/mina.json')
  assert.equal(mine.groups.length,19)
  assert(mine.groups.some(g=>g.id==='perez-caldera'))
  assert.deepEqual(parse('territorio/obras.json').lines.map(l=>[l.role,l.points.length]),[['disputada',119],['conduccion',187]])
  const html = file('index.html')
  assert(html.includes('/territorio/vistas/bronces.webp'))
  assert.doesNotMatch(html,/territorio\/(?:vistas\/muro|mina\.json|panorama|francisco-altitud)/)
  assert(file('fuentes.html').includes('fuente-recorrido-en-3d'))
})

test('Cada estación del recorrido mantiene la última muestra y su propia fecha', () => {
  const snapshot = parse('data/snapshot.json')
  const byStation = new Map()
  for (const {samples, ...batch} of snapshot.batches)
    for (const sample of samples) byStation.set(sample.station, {...batch, ...sample})
  assert.equal(byStation.size,5)
  for (const key of byStation.keys()) {
    const html = file(key === 'RM-LA' ? 'index.html' : 'rio/' + key + '.html')
    const {journeyData, data} = state(html)
    assert.equal(journeyData.checkedAt,data.checkedAt)
    const actual = journeyData.batches.flatMap(({samples,...batch})=>
      samples.map(sample=>({...batch,...sample})),
    )
    assert.equal(actual.length,byStation.size)
    assert.deepEqual(new Map(actual.map(a=>[a.station,a])),byStation)
    assert(data.batches.every(b=>b.samples.every(s=>s.station===key)))
  }
})

test('El índice del buscador se genera con la edición y no viaja en la portada', () => {
  const entries = parse('series/busqueda.json')
  assert(
    file('_redirects').includes(
      '/data/busqueda.json /series/busqueda.json 302',
    ),
  )
  const receipt = parse('series/edicion.json')
  const counts = Object.groupBy(entries, (entry) => entry.group)
  assert.equal(
    counts.mediciones.filter((entry) => entry.href.startsWith('/mediciones'))
      .length,
    receipt.readings,
  )
  assert(
    counts.mediciones.some((entry) =>
      entry.href.startsWith('/rios/loa/mediciones?dato='),
    ),
  )
  assert(
    counts.fuentes.some((entry) => entry.href.includes('snifa.sma.gob.cl')),
  )
  assert(!file('index.html').includes('busqueda.json'))
  assert.match(file('index.html'), /openSearch.*Buscar en todo el sitio/)
  assert.doesNotMatch(file('index.html'), /chatTrigger|askWater|data-chat/)
})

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

test('El aporte histórico conserva autor, fuentes y atribución sin JavaScript', () => {
  const html = file('aportes-ciudadanos.html')
  assert.equal(state(html).path, '/aportes-ciudadanos')
  const article = html.match(
    /<article\b[^>]*aria-labelledby="conflicto".*?<\/article>/s,
  )[0]
  assert(article.includes('Javier Zúñiga Tapia'))
  assert(article.includes('Nota del autor'))
  assert(
    article.includes(
      'href="https://revistas.academia.cl/index.php/esp/article/view/1116/1234"',
    ),
  )
  assert(article.includes('01comunicado_aac_230812.pdf'))
  assert(!article.includes('@'))
  assert(file('sitemap.xml').includes(origin + '/aportes-ciudadanos'))
})

test('Los hallazgos del ZIP solo aparecen en Aportes y se abren a pedido', () => {
  const path = '/aportes-ciudadanos/los-bronces'
  const page = file(path.slice(1) + '.html')
  assert.equal(state(page).path, path)
  assert(file('sitemap.xml').includes(origin + path))
  assert(file('aportes-ciudadanos.html').includes('href="' + path + '"'))
  assert.match(page, /Planilla 544889/)
  assert.match(page, /Quilapilún/)
  assert(!page.includes('href="/documentos/'))
  assert(!existsSync(join(dist, 'documentos')))
  const home = file('index.html')
  for (const html of [
    home,
    file('rio/SF-PMS.html'),
    file('mediciones.html'),
    file('cronologia.html'),
    file('fuentes.html'),
  ]) {
    assert.equal(state(html).findings, undefined)
    assert.doesNotMatch(
      html,
      /Archivos filtrados de Anglo|Plan filtrado de Anglo|544889|aportes-ciudadanos\/los-bronces|estudio=(monitoreo|colina)|weekPlan/i,
    )
  }
  const index = file('aportes-ciudadanos.html')
  assert.doesNotMatch(
    index,
    /broncesEvidence|broncesPair|documentComparison|544889/,
  )
  assert.equal(state(index).findings, undefined)
  assert.match(page, /<details class="broncesFold">/)
  assert.match(page, /<details class="broncesPart broncesSources">/)
  assert.match(page, /<details class="researchReadings">/)
  const charts = path + '/graficos'
  assert(
    page.includes(
      charts + '?estudio=monitoreo&amp;punto=SF-PMS&amp;parametro=cu',
    ),
  )
  const series = file(charts.slice(1) + '.html')
  assert.equal(state(series).path, charts)
  assert.match(series, /class="ex-plot/)
  assert.match(series, /<details class="ex-advanced">/)
  const { copper, comparison, earlier } = state(page).findings
  assert.deepEqual(earlier, {
    cea: '3,17',
    time: '10:43',
    sheetTime: '10:43',
    dga: '1,340',
    dgaTime: '11:35',
  })
  assert(page.includes('con=dga&amp;otro=RM-LA&amp;fecha=2026-12-10'))
  assert.deepEqual(comparison, {
    cea: '2,05',
    time: '10:48',
    sheetTime: '10:26',
    dga: '0,898',
    dgaTime: '11:05',
  })
  assert.equal(home.match(/class="weekPlot"/g)?.length, 1)
  assert(page.includes('con=nsca&amp;otro=RM-LA'))
  assert(page.includes('Una muestra, dos horas distintas'))
  assert.equal(copper.length, 3)
  const { batches } = parse('data/snapshot.json')
  for (const { site, peak, last } of copper) {
    assert.deepEqual([peak.day, last.day], ['2026-12-19', '2026-12-23'])
    assert(last.value < 0.02 * peak.value && last.value > 0.2)
    for (const { day, value, time } of [peak, last]) {
      const original = batches
        .find((b) => b.day === day)
        .samples.find((s) => s.station === site)
      assert.equal(value, original.results.cu.value)
      assert(
        page.includes('punto=' + site + '&amp;parametro=cu&amp;fecha=' + day),
      )
      assert(page.replaceAll('<!-- -->', '').includes(time + ' h'))
    }
  }
  assert.doesNotMatch(
    page + home,
    /swisstransfer|files\.zip|categorias\.zip|FCKMINERA\.zip/i,
  )
})

const edition = publication(parse('data/snapshot.json'))
const cases = [undefined, ...edition.rivers.cases]
const chronology = (river) => (river ? '/rios/' + river.id : '') + '/cronologia'

test('Fuentes fecha el resumen automático sin cambiar la hora de la SMA ni la muestra', () => {
  const snapshot = parse('data/snapshot.json')
  const checkedAt = parse('data/revision.json').checkedAt
  const deis = {
    checkedAt: '2026-12-30T02:21:01Z', historical: 255002, results: 2555, samples: 139,
    below: 741, dga: 1614, lastDga: '2026-12-22', seremi: 941, lastSeremi: '2026-12-27',
  }
  const template = readFileSync('.pages/public/index.html', 'utf8')
  const html = render(origin + '/fuentes', { ...snapshot, checkedAt, deis }, template, edition)
  const actual = state(html).data
  assert.deepEqual(actual.deis, deis)
  assert.equal(actual.checkedAt, checkedAt)
  assert.match(words(html), /Última consulta automática.*29 dic 2026 a las 23:21.*DGA.*22 dic 2026.*Seremis de Salud.*27 dic 2026/)
})

test('El histórico del Minsal se consulta aparte y conserva el origen de los resultados', () => {
  const route = 'consulta-historica-del-minsal-y-la-dga'
  assert(file('mediciones.html').includes('href="/fuentes?seccion=' + route + '"'))
  const sources = file('fuentes.html')
  const block = sources.split('id="fuente-' + route + '"')[1].split('id="fuente-')[0]
  const text = words(block)
  assert.match(text, /255\.002 resultados.*2\.555.*139 muestras.*26 de noviembre.*27 de diciembre/)
  assert.match(text, /1\.614 resultados.*22 de diciembre.*Metropolitana y de Valparaíso.*941.*741 resultados.*&lt;/)
  assert.match(text, /62 resultados.*Cabimbao y Puente Lo Gallardo.*hora, el laboratorio y el certificado.*alcalinidad/)
  const url = 'https://repositoriodeis.minsal.cl/Publicaciones/vigilancia_calidad_de_aguas.html'
  for (const href of [
    url,
    url + '#graficas',
    url + '#descargas',
    'https://snia.mop.gob.cl/calidad-de-las-aguas/',
    'https://dga.mop.gob.cl/datos-publicos-de-monitoreos-de-calidad-de-aguas-de-la-dga-permiten-comparar-niveles-actuales-e-historicos-de-rio-mapocho/',
    'https://www.minsal.cl/minsal-habilita-plataforma-de-datos-intersectoriales-estandarizados-con-la-calidad-del-agua-del-rio-mapocho/',
  ]) assert(block.includes('href="' + href + '"'), href)
  assert(block.includes('433-26.pdf#page=1'))
  assert(block.includes('423-26.pdf#page=1'))
  assert.match(text, /8\.646,0 NTU.*11:05.*86,46 NTU sin hora.*DGA-M14991.*rectificación/)
  assert(sources.includes('Copia-de-res-ex-2469.pdf#page=2'))
  assert.doesNotMatch(file('data/mediciones.csv'), /repositoriodeis|DGA-M1500[78]|VAL-M0(19|20)/)
})

test('La orden de monitorear no agrega muestras ni fija una frecuencia de publicación', () => {
  const html = file('fuentes.html')
  const text = words(html)
  assert.match(text, /14 estaciones fluviales.*Puente Naltahua.*Cabimbao.*desembocadura.*dos estaciones urbanas/)
  assert.match(text, /aportes activos.*señal de alerta.*siete días.*semanales.*pozos.*1 km.*suelos asociados a bocatomas/)
  assert.match(text, /cada lunes.*reporte diario.*no fijan una fecha de publicación/)
  for (const page of [11, 13, 16, 17, 21, 22, 23]) {
    assert(html.includes('2070600009450#page=' + page))
  }
  assert(html.includes('2070100009453'))
  assert.match(text, /Resolución 3563.*MP-016.*riesgo persistía.*MP-018.*evaluar el cumplimiento.*cinco días hábiles/)
  for (const page of [3, 4, 5]) {
    assert(html.includes('2070900009454#page=' + page))
  }
  assert(html.includes('gr-29dic.png'))
  assert.match(text, /0,582 mg.L de manganeso en agua cruda.*0,390 mg.L.*0,391 mg.L/)
})

test('Cada hito abre su ficha y solo su página del índice, también sin JavaScript', async () => {
  for (const river of cases) {
    const path = chronology(river)
    const entries = timelineEntries(edition.events, river)
    const total = entries.length
    const pages = Math.ceil(total / timelinePageSize)
    async function get(query) {
      const request = new Request(origin + path + query)
      const html = await (
        await worker.fetch(request, { ASSETS: assets })
      ).text()
      const initial = state(html)
      assert.equal(initial.path, path)
      if (river) assert.deepEqual(initial.rivers.current.hitos, [])
      const t = initial.timeline
      assert.equal(t.total, total)
      assert(t.rows.length > 0 && t.rows.length <= timelinePageSize)
      assert.equal(t.pages, pages)
      assert.equal(t.current, Math.ceil(t.number / timelinePageSize))
      assert.equal(t.previous, entries[t.number - 2]?.id)
      assert.equal(t.next, entries[t.number]?.id)
      assert.equal(
        t.rows.find((r) => r.number === t.number)?.title,
        t.item.title,
      )
      assert(html.includes('aria-label="Páginas de hitos"'))
      assert(html.includes('href="' + path + '?pagina=' + t.current + '"'))
      return t
    }
    assert.equal((await get('')).number, total)
    assert.equal((await get('/?pagina=9999')).number, total)
    assert.equal((await get('?pagina=-1')).current, 1)
    assert.equal((await get('?hito=desconocido')).number, total)
    const numbers = []
    for (let n = pages; n > 0; n--) {
      const t = await get('?pagina=' + n)
      assert.equal(t.current, n)
      numbers.push(...t.rows.map((row) => row.number))
    }
    assert.deepEqual(numbers, entries.map((e) => e.number).reverse())
    for (const { id, alias, number, event } of entries) {
      const t = await get('?hito=' + id)
      assert.equal(t.number, number)
      assert.equal(t.item.title, event.title)
      assert(
        file(
          'hitos/' + (river?.id ?? 'mapocho') + '-' + number + '.html',
        ).includes('href="' + path + '?hito=' + id + '"'),
      )
      if (alias) assert.equal((await get('?hito=' + alias)).number, number)
    }
  }
})

test('La función solo recibe los servicios, las noticias y las cronologías', () => {
  assert.deepEqual(parse('_routes.json'), {
    version: 1,
    include: [
      '/api/aportes',
      '/api/visitas',
      '/noticias',
      '/noticias/',
      ...cases.flatMap((river) => [chronology(river), chronology(river) + '/']),
    ],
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
  const robots = file('robots.txt')
  assert(robots.includes('Sitemap: ' + origin + '/sitemap.xml'))
  assert.doesNotMatch(robots, /^Disallow:\s*\/\s*$/im)
  const urls = [...file('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)]
  assert.deepEqual(
    urls.map(([, url]) => url.replaceAll('&amp;', '&')).sort(),
    paths.map((path) => origin + path).sort(),
  )
  const titles = new Set()
  for (const path of paths) {
    const url = origin + path
    const html = await (
      await worker.fetch(new Request(url), { ASSETS: assets })
    ).text()
    const head = html.split('</head>')[0]
    assert.doesNotMatch(head, /noindex/i, path)
    assert.equal(head.match(/rel="canonical"/g)?.length, 1, path)
    assert(html.includes('rel="canonical" href="' + url + '"'), path)
    const title = head.match(/<title[^>]*>([^<]+)<\/title>/)[1]
    assert(!titles.has(title), title)
    titles.add(title)
    const [site, page] = JSON.parse(
      head.match(/type="application\/ld\+json"[^>]*>([^<]+)/)[1],
    )['@graph']
    assert.equal(page.url, url)
    if (path === '/') {
      assert.match(title, /^Alerta Sanitaria .*río Mapocho/)
      assert(site.alternateName.includes(new URL(origin).hostname))
      assert(html.includes('Cómo verificamos las mediciones'))
      assert(!html.includes('class="measureData ex-fold"'))
      assert(html.includes('href="/mediciones"'))
    }
    if (path === '/mediciones') {
      assert(html.includes('class="measureData ex-fold"'))
      assert(html.includes('Resultados de la muestra'))
      assert(html.includes('aria-label="Estudio y fuente"'))
      assert(html.includes('class="ex-graph"'))
      assert(html.includes('href="/fuentes#once"'))
      assert(!html.includes('class="hero"'))
      assert.deepEqual(state(html).data.batches, [])
      assert.equal(Object.keys(state(html).explorer.blocks).length, 1)
    }
    if (path === '/' || path.startsWith('/rio/') || path === '/potable') {
      const dataset = page.mainEntity
      assert.equal(dataset['@type'], 'Dataset')
      assert.equal(dataset.creator.name, 'Alerta Sanitaria')
      assert.equal(dataset.creator['@id'], site.publisher['@id'])
      assert.equal(
        new URL(dataset.isBasedOn).hostname,
        path === '/potable' ? 'www.siss.gob.cl' : 'snifa.sma.gob.cl',
      )
    }
    assert.match(head, /<html\b[^>]*data-paleta="rojo"/, path)
    assert.match(head, /<html\b[^>]*class="dark"/, path)
    assert(head.includes('rel="icon" href="/social/v4/gota.svg"'))
    assert(html.includes('src="/social/v4/gota.svg"'))
    const img = new URL(html.match(/property="og:image" content="([^"]+)"/)[1])
    const twitter = new URL(
      head.match(/name="twitter:image" content="([^"]+)"/)[1],
    )
    assert.equal(img.origin, origin)
    assert.match(img.pathname, /^\/social\/v4\/[^/]+-630\.jpg$/)
    assert.equal(twitter.href, img.href.replace('-630.jpg', '-600.jpg'))
    assert(existsSync(join(dist, img.pathname)))
    assert(existsSync(join(dist, twitter.pathname)))
    const initial = state(html)
    if (initial.data) assert.equal(initial.data.checkedAt, revision.checkedAt)
    if (path === '/' || path.startsWith('/rio/')) {
      const key = path === '/' ? 'RM-LA' : path.split('/').at(-1)
      assert.equal(img.pathname, '/social/v4/' + key.toLowerCase() + '-630.jpg')
      assert(
        initial.data.batches.every(
          (b) => b.samples.length === 1 && b.samples[0].station === key,
        ),
      )
    }
  }
})

test('La portada usa el último muestreo y Fuentes conserva todos los anexos', () => {
  const { batches } = parse('data/snapshot.json')
  const home = file('index.html')
  const latest = batches.at(-1)
  assert.equal(home.match(/<time dateTime="([^"]+)"/)[1], latest.day)
  assert.deepEqual(
    state(home).data.batches.at(-1).samples,
    latest.samples.filter((s) => s.station === 'RM-LA'),
  )
  const sources = file('fuentes.html')
  for (const id of ['2071300009426', '2071300009427']) {
    assert(sources.includes('https://snifa.sma.gob.cl/General/Descargar/' + id))
    assert(!batches.some((b) => b.document === id))
  }
  assert(sources.includes('la misma carta en dos entradas'))
  for (const { document, letter } of batches) {
    assert(
      sources.includes(
        `href="https://snifa.sma.gob.cl/General/Descargar/${document}"`,
      ),
    )
    if (letter) {
      assert(
        sources.includes(
          `href="https://snifa.sma.gob.cl/General/Descargar/${letter}"`,
        ),
      )
    }
  }
})

test('Los índices diferidos y las páginas publicadas conservan cada medición de la edición una sola vez', () => {
  const revision = parse('data/revision.json')
  const receipt = parse('series/edicion.json')
  assert.equal(receipt.version, revision.version)
  assert.equal(receipt.checkedAt, revision.checkedAt)
  assert.equal(receipt.pageSize, 25)
  if (receipt.engine === 'postgresql') {
    assert.match(receipt.commit, /^[a-f0-9]{40}$/)
    assert.match(receipt.edition, /^[a-f0-9]{64}$/)
    if (process.env.ALERTA_COMMIT)
      assert.equal(receipt.commit, process.env.ALERTA_COMMIT)
  } else {
    assert(!process.env.ALERTA_POSTGRES)
    assert.equal(receipt.engine, 'portable')
    assert.equal(receipt.commit, null)
    assert.equal(receipt.edition, null)
  }
  const { batches } = parse('data/snapshot.json')
  const certificates = new Map(
    batches.flatMap(({ samples, ...batch }) =>
      samples.map((sample) => [
        batch.day + sample.station,
        { ...sample, ...batch },
      ]),
    ),
  )
  // Cada estudio aparece diferido en al menos una de las tres entradas.
  const entries = ['mediciones', 'potable', 'alimentos'].map(
    (name) => state(file(name + '.html')).explorer,
  )
  const directory = entries[0].directory
  const studies = new Set(directory.map((s) => s.id))
  assert.equal(studies.size, directory.length)
  assert.equal(directory.find((s) => s.id === 'sma').index.series.length, 35)
  for (const entry of entries)
    assert.deepEqual(new Set(entry.directory.map((s) => s.id)), studies)

  const indices = new Set()
  const pages = new Set()
  function checked(folder, id, seen) {
    assert.match(id, /^[a-f0-9]{64}$/)
    const name = id + '.json'
    assert(!seen.has(name), 'Archivo repetido ' + name)
    seen.add(name)
    const bytes = readFileSync(join(dist, 'series', folder, name))
    assert.equal(createHash('sha256').update(bytes).digest('hex'), id, name)
    const data = JSON.parse(bytes.toString('utf8'))
    assert(Array.isArray(data), name)
    return data
  }
  let readings = 0
  for (const { id, index } of directory) {
    const versions = entries.map(
      (e) => e.directory.find((s) => s.id === id).index,
    )
    const lookup = versions.find((v) => v.lookup)?.lookup
    const lists = checked('indice', lookup, indices)
    assert.equal(lists.length, index.series.length, id)
    for (const [i, v] of versions.entries()) {
      const active = Object.values(entries[i].blocks).some(
        (rows) => rows[0].study === id,
      )
      assert.equal(v.lookup, active ? undefined : lookup, id)
      assert.deepEqual(v.days, index.days, id)
      assert.deepEqual(v.calendars, index.calendars, id)
      assert.deepEqual(
        v.series,
        index.series.map((s, n) => ({ ...s, pages: active ? lists[n] : [] })),
        id,
      )
    }
    const distinct = new Set()
    for (const [i, { site, parameter, calendar }] of index.series.entries()) {
      const key = JSON.stringify([id, site, parameter])
      assert(!distinct.has(key), key)
      distinct.add(key)
      const dates = index.calendars[calendar]
      assert(dates.length > 0, key)
      assert.equal(
        lists[i].length,
        Math.ceil(dates.length / receipt.pageSize),
        key,
      )
      if (id === 'sma') assert.equal(dates.length, batches.length)
      const samples = new Set()
      for (const hash of lists[i]) {
        const rows = checked('', hash, pages)
        assert.equal(
          rows.length,
          Math.min(receipt.pageSize, dates.length - samples.size),
          key,
        )
        for (const entry of entries)
          if (entry.blocks[hash])
            assert.deepEqual(entry.blocks[hash], rows, key)
        for (const row of rows) {
          assert.equal(row.study, id, key)
          assert.equal(row.site, site, key)
          assert.equal(row.parameter, parameter, key)
          assert.equal(row.position, samples.size, key)
          assert.equal(row.day, index.days[dates[row.position]], key)
          if (id === 'sma') {
            assert(row.certificate, key)
            assert.deepEqual(row.certificate, certificates.get(row.day + site))
            assert.equal(row.siblings.length, 7)
          }
          const identity =
            id === 'sma'
              ? row.day
              : JSON.stringify([
                  row.day,
                  row.time,
                  row.sample,
                  row.row,
                  row.url,
                ])
          assert(!samples.has(identity), key + ' ' + identity)
          samples.add(identity)
        }
      }
      assert.equal(samples.size, dates.length, key)
      readings += samples.size
    }
  }
  for (const entry of entries)
    for (const hash of Object.keys(entry.blocks))
      assert(pages.has(hash + '.json'))
  assert.equal(readings, receipt.readings)
  assert.equal(pages.size, receipt.pages)
  assert([...pages].some((name) => 'series/' + name === receipt.probe))
  assert.deepEqual(new Set(readdirSync(join(dist, 'series/indice'))), indices)
  const published = readdirSync(join(dist, 'series')).filter((n) =>
    n.endsWith('.json'),
  )
  assert.deepEqual(
    new Set(published),
    new Set([...pages, 'edicion.json', 'busqueda.json']),
  )
})

test('La portada comparte la fotografía del Mapocho con el dominio en ambos formatos', () => {
  const head = file('index.html').split('</head>')[0]
  const og = head.match(/property="og:image" content="([^"]+)"/)[1]
  const twitter = head.match(/name="twitter:image" content="([^"]+)"/)[1]
  const alt = head.match(/property="og:image:alt" content="([^"]+)"/)[1]
  assert.match(
    alt,
    /Río Mapocho · Los Almendros · RM-LA · CEA · SMA · MP-016-2026 · alertasanitaria\.cl\. Fotografía/,
  )
  assert(head.includes(`name="twitter:image:alt" content="${alt}"`))
  assert.equal(og, origin + '/social/v4/rm-la-630.jpg')
  assert.equal(twitter, origin + '/social/v4/rm-la-600.jpg')
  for (const url of [og, twitter]) {
    const jpeg = readFileSync(join(dist, new URL(url).pathname))
    assert(jpeg.includes('Foto adaptada'))
    assert(jpeg.includes('Deensel · CC BY 2.0'))
  }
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

test('El archivo de noticias conserva el filtro y permite recorrerlo sin JavaScript', async () => {
  for (const category of categories) {
    const params = new URLSearchParams({ tipo: category.toLowerCase() })
    const { pages, total } = selectNews(params)
    const rows = []
    for (let n = 1; n <= pages; n++) {
      const req = new Request(origin + newsPath(category, n))
      const html = await (await worker.fetch(req, { ASSETS: assets })).text()
      const news = state(html).news
      assert.equal(news.current, n)
      assert.equal(news.filter, category)
      rows.push(...news.rows)
      const pager = html.match(
        /<nav [^>]*aria-label="Páginas de noticias".*?<\/nav>/s,
      )?.[0]
      assert.equal(Boolean(pager), pages > 1)
      if (!pager) continue
      for (const [rel, page] of [
        ['prev', n - 1],
        ['next', n + 1],
      ]) {
        const link = pager.match(
          new RegExp('<a [^>]*rel="' + rel + '"[^>]*>'),
        )?.[0]
        const href = link?.match(/href="([^"]+)"/)[1].replaceAll('&amp;', '&')
        assert.equal(
          href,
          page >= 1 && page <= pages ? newsPath(category, page) : undefined,
        )
      }
      for (const page of [1, n, pages])
        assert(pager.includes('aria-label="Página ' + page + '"'))
    }
    assert.equal(rows.length, total)
    assert(rows.every(([day], i) => i === 0 || day <= rows[i - 1][0]))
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

test('Las 167 lecturas de riego y sus turnos están disponibles sin JavaScript', () => {
  const reports = [
    'riego-2026-12-26-c41',
    'riego-2026-12-26-c40',
    'riego-2026-12-25-c39',
    'riego-2026-12-25-c38',
    'riego-2026-12-23-c26',
    'riego-2026-12-22-c25',
    'riego-2026-12-22-c24',
    'riego',
    'riego-2026-12-20-c20',
  ].map((name) => parse('data/' + name + '.json'))
  const sites = reports.flatMap((r) => r.sites)
  const html = file('alimentos.html')
  const section = html.match(/<section class="irrigation".*?<\/section>/s)[0]
  const original = section.match(/<noscript>(.*?)<\/noscript>/s)[1]
  const tables = [...original.matchAll(/<details\b.*?<\/details>/gs)]
  assert.equal(sites.length, 20)
  assert.equal(
    sites
      .flatMap((c) => c.samples.flatMap((s) => s.values))
      .filter((v) => v != null).length,
    167,
  )
  assert.equal(tables.length, sites.length)
  for (const [i, { code, samples }] of sites.entries()) {
    const table = tables[i][0]
    if (code) assert(table.includes(code))
    else assert(table.includes('Bocatoma Las Mercedes'))
    if (!samples[0].time)
      assert.match(table, i === 1 ? /Mañana · Sin hora/ : /Tarde · Sin hora/)
    assert.deepEqual(
      [...table.matchAll(/<time [^>]*>([^<]+)<\/time>/g)].map((m) => m[1]),
      samples.map((s) => s.time).filter(Boolean),
    )
    assert.deepEqual(
      [...table.matchAll(/<td>([^<]+)<\/td>/g)].map((m) =>
        m[1].replace('&lt;', '<'),
      ),
      samples[0].values.flatMap((_, j) =>
        samples.map((s) => s.values[j] ?? 'Sin dato'),
      ),
    )
  }
  for (const { source, sites } of reports)
    for (const { samples } of sites)
      for (const sample of samples)
        assert(
          original.includes(
            (sample.source ?? source).pdf + '#page=' + sample.page,
          ),
        )
  assert(!file('index.html').includes('BC7'))
  assert(!file('potable.html').includes('BC7'))
})

test('La edición estática omite la página de iniciativas y sus imágenes', () => {
  assert(!existsSync(join(dist, 'links.html')))
  assert(!existsSync(join(dist, 'iniciativas')))
  assert(!file('sitemap.xml').includes(origin + '/links'))
})

test('San Enrique mantiene su fuente y sus horas fuera de las series de laboratorio', () => {
  const report = parse('data/reporte-mapocho.json')
  const { intake, url } = report
  assert.equal(report.day, '2026-12-23')
  assert.equal(report.timeZone, 'America/Santiago')
  assert.equal(url, 'https://www.gob.cl/reportemapocho/')
  assert.equal(intake.source, 'SISS')
  assert.deepEqual(
    [intake.fraction, intake.method, intake.sampleId],
    [null, null, null],
  )
  const home = file('index.html')
  const intakeCard = home.match(
    /<section class="intakeReport".*?<\/section>/s,
  )[0]
  assert(intakeCard.includes('href="' + url + '"'))
  const details = words(intakeCard)
  assert.match(
    details,
    /Bocatoma San Enrique.*Agua cruda.*29 dic 2026.*0,582 mg\/L.*Aguas Andinas.*07:00/,
  )
  assert.match(details, /28 a las 07:00.*0,390 mg.L.*0,391 mg.L.*una sola vez/)
  assert.match(intakeCard, /gr-29dic\.png/)
  assert.match(intakeCard, /gr-28dic\.jpeg/)
  assert.match(
    details,
    /Máximo parcial del 24 dic.*0,938 mg\/L.*Máximo hasta las 12:00.*Bajo el límite de 0,6 mg\/L/,
  )
  assert.match(
    details,
    /26 dic.*07:00.*0,601 mg\/L.*25 dic.*0,601 mg\/L.*19:00.*07:00.*0,693 mg\/L.*24 dic.*Aguas Andinas.*0,83 mg\/L.*07:00.*SISS.*0,795 mg\/L.*12:00.*23 dic.*09:00.*0,90 mg\/L/,
  )
  assert.match(
    intakeCard,
    /<details><summary>Lecturas anteriores y fuentes<\/summary>.*2026-12-25T19:00/s,
  )
  assert.match(
    details,
    /19 de 19 bocatomas abiertas.*DGA confirmó la reapertura el 26 dic/,
  )
  assert.match(intakeCard, /reabren-las-19-bocatomas/)
  assert.match(intakeCard, /extienden-paralizacion/)
  assert.match(intakeCard, /gr-27dic\.JPG/)
  assert.match(intakeCard, /Contingencia-Mapocho\/e5\.png/)
  assert.match(intakeCard, /Grafico_25dic\.png/)
  assert.match(intakeCard, /Grafico_manganeso_web\.png/)
  assert(!home.includes('class="bullet"'))
  assert(home.indexOf('class="hero"') >= 0)
  assert(home.indexOf('class="hero"') < home.indexOf('class="intakeReport"'))
  for (const name of ['snapshot', 'dga', 'riego', 'potable']) {
    assert(!file('data/' + name + '.json').includes(url))
  }
  assert(!file('data/mediciones.csv').includes('San Enrique'))
  // El informe cambiará de página a medida que se publiquen noticias.
  const { pages } = selectNews(new URLSearchParams({ tipo: 'oficial' }))
  const news = Array.from({ length: pages }, (_, i) =>
    file('ediciones/oficial-' + (i + 1) + '.html'),
  ).join('')
  assert.equal(news.split('href="' + url + '"').length, 2)
  assert(news.includes('href="' + intake.earlier.url + '"'))
  assert.match(
    words(news),
    /09:00.*0,90 mg\/L.*0,95 mg\/L.*07:00.*06:00.*pendiente.*10:00.*19 de 19.*14 campañas.*2\.402 análisis/,
  )
  const food = file('alimentos.html')
  assert(food.includes('href="' + url + '"'))
  checkFoodBalance(food)
  assert.match(
    words(food),
    /las 19 bocatomas de riego seguían abiertas.*26 dic 2026.*25 de diciembre a las 21:50/,
  )
  assert.match(words(food), /El 27 ya no se mostraba/)
  for (const section of [food, file('fuentes.html')]) {
    assert.match(words(section), /0,312 mg.L.*05:40.*0,230 mg.L.*tarde/)
    assert.match(
      words(section),
      /14 muestras.*C39.*788 filas de análisis.*1.539.*C35 a C41/,
    )
    assert.match(
      words(section),
      /0,21 mg.L el 26 de diciembre a las 17:00.*0,0002 mg.L.*0,254 mg.L/,
    )
    assert.match(
      words(section),
      /29,6 % en Mallarauco.*29,5 % en Lo Aguirre.*52,1 % en Las Mercedes.*57,4 %/,
    )
    assert.match(section, /B015-actualizada-27-12.pdf#page=9/)
    assert.match(words(section), /800 (?:plantas|lechugas).*consumo.*contramuestra/)
    assert.match(
      words(section),
      /Mallarauco pasó de 2,2 % a 44,9 %.*66,8 % a 44,8 %/,
    )
    assert.match(section, /B015_.*?pdf#page=20/)
  }
  const sources = file('fuentes.html')
  assert.match(
    words(sources),
    /Minuta 14\/2026 del 22 de diciembre a las 06:15.*minuta 14 de ACHIPIA lleva fecha del 23.*minuta 15 de ACHIPIA está fechada el 26/,
  )
  assert.match(
    sources,
    /prmID=38112&amp;prmTipo=DOCUMENTO_COMISIONDOCUMENTO#page=3/,
  )
  assert.match(sources, /B014_[^"]+pdf#page=1"/)
  assert.match(words(sources), /dos enlaces de Las Condes.*muestras distintas/)
  assert.match(words(sources), /41 informes.*18 muestras.*586 resultados.*184 llevan/)
  const latestDga = parse('data/dga-2026-12-29.json')
  assert.equal(latestDga.reports.length, 6)
  for (const r of latestDga.reports) assert(sources.includes(r.pdf))
  assert(sources.includes('/data/dga-2026-12-29.json'))
  assert.match(words(sources), /35 informes.*429.26.*430.26.*241 resultados.*57 llevan el signo/)
  assert.match(words(food), /36 productores.*18 hectáreas/)
  assert.match(
    words(food),
    /24 dic 2026 a las 12:00.*18 de 19 bocatomas seguían cerradas.*El 25 de diciembre.*Mallarauco reabrió el 24/,
  )
  assert.match(
    words(file('fuentes.html')),
    /anunció la alerta el 19 de diciembre.*Decreto 100.*se publicó el 22.*plazo de 45 días.*prorrogarla/,
  )
  assert.equal(report.drinkingWater.time, null)
})

test('Datos importantes tiene contenido y documentos en el HTML, sin sumar registros a Inicio', () => {
  const path = '/datos-importantes'
  const html = file('datos-importantes.html')
  const home = file('index.html')
  assert(home.includes('href="' + path + '"'))
  assert(!state(home).insights)
  assert.equal(state(html).path, path)
  assert.equal(state(html).insights.length, 20)
  assert(html.includes('/social/v4/datos-importantes-630.jpg'))
  assert(html.includes('/social/v4/datos-importantes-600.jpg'))
  assert(
    html.includes(
      'Un cronómetro, un informe bajo la lupa y dos tubos de ensayo.',
    ),
  )
  assert(html.includes('20 h 46 min'))
  assert(html.includes('class="insightSources"'))
  assert(html.includes('1104458097#page=21'))
  assert(file('sitemap.xml').includes(origin + path))
})
