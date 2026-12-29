// Se ejecuta después de compilar, sin red, con la misma plantilla que usa Netlify.
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { origin, paths, render } from '../.server/entry-server.js'
import template from '../.server/template.js'
import page from '../netlify/functions/pagina.mjs'
import riverSamples from '../src/rios/muestras.json' with { type: 'json' }
import snapshot from '../public/data/snapshot.json' with { type: 'json' }
import revision from '../public/data/revision.json' with { type: 'json' }

function html(path) {
  return render(
    origin + path,
    { ...snapshot, checkedAt: revision.checkedAt },
    template,
  )
}

function checkCard(url, height) {
  assert.equal(new URL(url).origin, origin)
  const jpeg = readFileSync('dist' + new URL(url).pathname)
  assert(jpeg.length < 300000, url)
  assert.equal(jpeg.readUInt16BE(), 0xffd8)
  const frame = jpeg.indexOf(Buffer.from([0xff, 0xc0]))
  assert(frame > 0, url)
  assert.equal(jpeg.readUInt16BE(frame + 5), height, url)
  assert.equal(jpeg.readUInt16BE(frame + 7), 1200, url)
}

test('Cada URL del sitemap entrega metadatos y tarjetas sin JavaScript', () => {
  const sitemap = readFileSync('dist/sitemap.xml', 'utf8')
  const robots = readFileSync('dist/robots.txt', 'utf8')
  assert(robots.includes('Sitemap: ' + origin + '/sitemap.xml'))
  const titles = new Set()
  const images = new Set()
  for (const path of paths) {
    const url = origin + path
    assert(sitemap.includes('<loc>' + url + '</loc>'))
    const text = html(path)
    assert.doesNotMatch(text, /↗|ri-arrow-right-up-line/, path)
    const head = text.split('</head>')[0]
    assert.equal(text.match(/<h1\b/g)?.length, 1, path)
    assert.equal(head.match(/rel="canonical"/g)?.length, 1)
    assert(head.includes('rel="canonical" href="' + url + '"'))
    assert(head.includes('property="og:url" content="' + url + '"'))
    assert(!head.includes('noindex'))
    const title = head.match(/<title[^>]*>([^<]+)</)[1]
    assert(!titles.has(title), title)
    titles.add(title)
    const image = head.match(/property="og:image" content="([^"]+)"/)[1]
    const twitter = head.match(/name="twitter:image" content="([^"]+)"/)[1]
    if (!path.includes('?')) {
      assert(!images.has(image), image)
      images.add(image)
    }
    checkCard(image, 630)
    checkCard(twitter, 600)
    const graph = JSON.parse(
      head.match(/type="application\/ld\+json"[^>]*>([^<]+)/)[1],
    )
    const web = graph['@graph'][1]
    assert.equal(web.url, url)
    assert.equal(web.primaryImageOfPage.url, image)
    if (path === '/' || path.startsWith('/rio/') || path === '/potable') {
      assert.equal(web.mainEntity['@type'], 'Dataset')
      assert(
        text.includes(
          'href="' +
            new URL(web.mainEntity.distribution.contentUrl).pathname +
            '"',
        ),
      )
    }
  }
})

test('El enlace filtrado conserva la estación, el parámetro y la referencia correcta', () => {
  const copper = html('/rio/SF-PMS?metal=cu')
  assert.match(copper, /Cobre total/)
  assert.match(copper, /href="\/mediciones\?estacion=SF-PMS&amp;metal=cu"/)
  assert.match(
    copper,
    /class="heroCaption">Cobre (sobre|bajo|en) el límite de riego/,
  )
  assert.match(copper, /class="heroNumber" data-tone="(high|ok)"/)
  const dissolved = html('/?metal=mnd').match(/class="hero"[^]*?<\/figure>/)[0]
  assert.match(dissolved, /Manganeso disuelto sin referencia verificada/)
  assert.match(dissolved, /class="heroNumber" data-tone="unknown"/)
  assert(!dissolved.includes('×'))
  assert(!dissolved.includes('Límite de riego'))
  const measurements = html('/mediciones?estacion=SF-PMS&metal=cu')
  assert.match(measurements, /href="\/rio\/SF-PMS\?metal=cu"/)
  assert.match(measurements, /data-selected="true"[^]*?Cobre total/)
  assert(!measurements.includes('class="hero"'))
  assert(html('/?metal=desconocido').includes('Manganeso total'))
})

test('Los alias y parámetros no duplican la portada ni la paginación', async () => {
  for (const path of ['/rio', '/rio/RM-LA/', '/?utm_source=test'])
    assert(html(path).includes('rel="canonical" href="' + origin + '/"'))
  const news = html('/noticias?pagina=2&tipo=oficial&utm_source=test')
  assert(news.includes('noindex,follow'))
  assert(news.includes('/noticias?tipo=oficial&amp;pagina=2'))
  assert(!news.includes('utm_source'))
  const missing = await page(new Request(origin + '/rio/NO-EXISTE'))
  assert.equal(missing.status, 404)
})

test('El menú incluye todos sus destinos antes de cargar JavaScript', () => {
  const nav = html('/').match(
    /<nav aria-label="Secciones"[^>]*>(.*?)<\/nav>/s,
  )[1]
  assert.equal(nav.match(/<details\b/g)?.length, 1)
  const destinations = [...nav.matchAll(/<a href="([^"]+)"/g)].map(
    ([, path]) => path,
  )
  assert.deepEqual(destinations, [
    '/',
    '/mediciones',
    '/cronologia',
    '/noticias',
    '/zona',
    '/datos-importantes',
    '/fuentes',
    '/aportes-ciudadanos',
    '/contacto',
  ])
})

test('La portada conserva los días sin muestra y no compara cifras sin cuantificar', () => {
  const source = snapshot.batches.find((batch) =>
    batch.samples.some((s) => s.station === 'RM-LA'),
  )
  const batches = Array.from({ length: 7 }, (_, i) => {
    const sample = structuredClone(
      source.samples.find((s) => s.station === 'RM-LA'),
    )
    sample.results.mn = { ...sample.results.mn, op: '=', value: 0.51 }
    return { ...source, day: `2026-12-${14 + i}`, samples: [sample] }
  })
  const data = { ...snapshot, batches, checkedAt: revision.checkedAt }
  const cover = () =>
    render(origin + '/', data, template).match(/class="hero"[^]*?<\/figure>/)[0]
  const sample = data.batches.at(-1).samples[0]
  sample.results.mn = { ...sample.results.mn, op: '<', value: 0.01 }
  // Omitir la muestra de hace dos días corta otros dos segmentos.
  data.batches.splice(-3, 1)
  const partial = cover()
  assert.match(partial, /&lt; 0,01<small> mg\/L<\/small>/)
  assert(!partial.includes('×'))
  assert(partial.includes('Sin muestra'))
  assert.equal(partial.match(/class="weekDay"/g).length, 7)
  assert.equal(partial.match(/url\(#weekFill\)/g).length, 3)
  sample.results.mn = { ...sample.results.mn, op: '=', value: 0.2 }
  assert(!cover().includes('×'))
  sample.results.mn.value = 0.51
  assert.match(cover(), /2,55<span aria-hidden="true">×/)
})

test('El HTML precarga las dos tipografías locales sin intercambios tardíos', () => {
  const links = [
    ...template.matchAll(/<link rel="stylesheet"[^>]+href="([^"]+)"/g),
  ]
  const styles = links
    .map(([, href]) => readFileSync('dist' + href, 'utf8'))
    .join('')
  const faces = styles.match(/@font-face\{[^}]+\}/g)
  const preloads = template.match(/<link\s+rel="preload"[^>]+as="font"[^>]+>/g)
  for (const family of ['IBM Plex Sans', 'Barlow Condensed']) {
    const face = faces.find((rule) => rule.includes(family))
    assert.match(face, /font-display:optional/)
    const url = face.match(/url\(["']?(\/assets\/[^"')]+\.woff2)/)[1]
    const link = preloads.find((tag) => tag.includes(`href="${url}"`))
    assert.match(link, /crossorigin/)
    assert(template.indexOf(link) < links[0].index)
    assert.equal(readFileSync('dist' + url, 'ascii').slice(0, 4), 'wOF2')
  }
})

test('La portada incluye tres accesos ilustrados y mantiene los retratos de Cronología', () => {
  const home = html('/')
  assert.doesNotMatch(home, /href="\/links"/)
  const shortcuts = home.match(/<div class="shortcuts">(.*?)<\/section>/s)[1]
  assert.deepEqual(
    [...shortcuts.matchAll(/<a href="([^"]+)"/g)].map(([, href]) => href),
    ['/mediciones', '/cronologia', '/aportes-ciudadanos'],
  )
  assert.equal(shortcuts.match(/class="topicArt /g)?.length, 3)
  for (const id of ['lagos', 'pinera', 'boric', 'kast'])
    assert(shortcuts.includes('href="/photos/' + id + '.jpg"'))
  assert(shortcuts.includes('href="/photos/bachelet-2006.webp"'))
  assert(home.includes('src="/photos/mapocho.jpg"'))
  assert(home.includes('srcSet="/photos/mapocho-680.webp"'))
  assert.doesNotMatch(home, /href="\/photos\/mapocho\.jpg"|#foto-lugar|Ampliar fotografía/)
  assert(home.includes('src="/territorio/vistas/bronces.webp"'))
  assert(home.includes('href="#resultado-rio"'))
  assert(!home.includes('/territorio/vistas/muro.webp'))
  assert.doesNotMatch(home, /Fuente de la fotografía/)
})

test('El respaldo separa regiones y sirve la página de mediciones solicitada', async () => {
  const atlas = await page(new Request(origin + '/rios?region=Atacama'))
  assert.equal(atlas.status, 200)
  const vary = atlas.headers.get('Netlify-Vary').split('=')[1].split('|')
  for (const name of [
    'region',
    'dato',
    'pagina',
    'estudio',
    'punto',
    'parametro',
    'vista',
    'periodo',
    'muestra',
    'fila',
    'planilla',
    'hallazgo',
  ])
    assert(vary.includes(name), name)
  const entries = (await atlas.text())
    .split('class="atlasDirectory"')[1]
    .split('</ul>')[0]
  assert(entries.includes('/rios/estrecho'))
  assert(!entries.includes('/rios/loa'))
  const missing = await page(new Request(origin + '/rios/inexistente'))
  assert.equal(missing.status, 404)
  const table = html(
    '/mediciones?estudio=arc023-01&punto=RM-LA&parametro=mn&vista=tabla&periodo=todo&pagina=3',
  )
  const state = JSON.parse(
    table.match(/id="initial" type="application\/json">([^<]+)</)[1],
  )
  const blocks = Object.values(state.explorer.blocks)
  assert.equal(blocks.length, 1)
  assert.equal(blocks[0].length, 14)
  assert.equal(blocks[0][0].position, 50)
  assert.equal(blocks[0].at(-1).position, 63)
  assert(table.includes('aria-label="Página 3"'))
  assert.equal(
    readFileSync('dist/series/rios/loa.csv', 'utf8').trim().split('\n').length,
    riverSamples.filter((row) => row.caso === 'loa').length + 1,
  )
})

test('El respaldo entrega la misma toma para las cinco ediciones de la SISS', () => {
  const path =
    '/mediciones?estudio=red&punto=Lo+Barnechea&parametro=as&fecha=2026-12-21&hora=08:23&muestra='
  for (const sample of [
    'Fila+47',
    'Hoja1+%C2%B7+Fila+92',
    'Hoja1+%C2%B7+Fila+116&planilla=2026-12-25',
    'Hoja1+%C2%B7+Fila+149&planilla=2026-12-26',
    'Hoja1+%C2%B7+Fila+382&planilla=2026-12-27',
  ]) {
    const body = html(path + sample).split('<script id="initial"')[0]
    assert(body.includes('Hoja1 · Fila 382'))
    assert(body.includes('0,0057'))
  }
})

test('Un enlace a los documentos de un hallazgo conserva el caso en el servidor', () => {
  const url = '/datos-importantes?hallazgo=derrame-rio-cruces'
  const text = html(url + '&vista=fuentes')
  assert(text.includes('rel="canonical" href="' + origin + url + '"'))
  assert.match(text, /<title data-seo>Celco registró un derrame/)
  assert.match(text, /<details class="insightSources" open/)
  assert.match(text, /No se probó que la descarga causara la muerte de peces/)
})

test('El respaldo distingue el índice, la guía y cada lectura en su caché', async () => {
  const contributions = origin + '/aportes-ciudadanos'
  async function openContribution(search) {
    const response = await page(new Request(contributions + search))
    assert.equal(response.status, 200)
    const vary = response.headers.get('Netlify-Vary').split('=')[1].split('|')
    for (const parameter of ['aporte', 'rio', 'referencia', 'vista'])
      assert(vary.includes(parameter), parameter)
    // React separa los nodos de texto adyacentes al preparar la hidratación.
    return (await response.text())
      .split('<script id="initial"')[0]
      .replaceAll('<!-- -->', '')
  }
  const index = await openContribution('')
  assert.match(index, /Ver bibliografía/)
  assert.match(index, /Leer la guía/)
  assert.doesNotMatch(index, /class="bibSources"/)
  const guide = await openContribution('?aporte=ley-19300&rio=maipo')
  assert.match(guide, /id="ley-titulo"/)
  assert.doesNotMatch(guide, /class="bibSources"/)
  const sources = await openContribution(
    '?aporte=bibliografia&referencia=32&vista=fuentes',
  )
  assert.match(sources, /class="bibSources"/)
  assert.match(sources, /pág\. 3, n\.º 32/)
  const other = await openContribution(
    '?aporte=bibliografia&referencia=35&vista=fuentes',
  )
  assert.match(other, /class="bibSources"/)
  assert.match(other, /pág\. 3, n\.º 35/)
})
