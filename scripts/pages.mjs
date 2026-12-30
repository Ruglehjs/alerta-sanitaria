// Render a complete Pages release, independent of the live Netlify build.
import { createHash } from 'node:crypto'
import { writeRiverDownloads } from './river-csv.mjs'
import { writeNetworkPages } from './network-pages.mjs'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import {
  categories,
  newsPath,
  origin,
  paths,
  publication,
  render,
  searchIndex,
  selectNews,
  timelineEntries,
  timelinePageSize,
} from '../.pages/server/entry-server.js'

const client = '.pages/public'
const publicData = join('public', 'data')
const data = process.env.ALERTA_DATA || publicData
const work = resolve(process.env.ALERTA_WORK || '.pages/site')
const output = join(work, 'dist')
const read = (file) => readFileSync(file, 'utf8')
const database = process.env.ALERTA_POSTGRES
  ? JSON.parse(read(process.env.ALERTA_POSTGRES))
  : undefined
const release = database?.release
function source(name, folder = data) {
  const actual = read(join(folder, name))
  if (!release) return actual
  const value = release.files['data/' + name]
  if (value !== actual)
    throw Error('Archivo desactualizado en PostgreSQL · ' + name)
  return value
}
const snapshot = source('snapshot.json')
const revision = JSON.parse(read(join(data, 'revision.json')))
const csv = source('mediciones.csv')
if (
  release &&
  (release.commit !== process.env.ALERTA_COMMIT ||
    revision.version !== release.version ||
    Date.parse(release.checkedAt) !== Date.parse(revision.checkedAt))
)
  throw Error('El servidor devolvió otra revisión')
const live = { ...JSON.parse(snapshot), checkedAt: revision.checkedAt }
// El resumen del tablero es independiente del catálogo de mediciones de la SMA.
if (release && process.env.ALERTA_DEIS)
  live.deis = JSON.parse(process.env.ALERTA_DEIS)
if (
  createHash('sha256').update(snapshot).digest('hex') !== revision.version ||
  !Number.isFinite(Date.parse(live.checkedAt)) ||
  !live.batches.length ||
  csv.trim().split('\n').length !== 1 + 35 * live.batches.length
)
  throw Error(
    'La revisión, las mediciones y el CSV deben corresponder a la misma versión',
  )

const edition = publication(live, database)
const template = read(join(client, 'index.html'))
mkdirSync(work, { recursive: true })
const stage = mkdtempSync(join(work, 'release-'))
function write(name, value) {
  const target = join(stage, name)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, value)
}
function page(path, filename) {
  const html = render(origin + path, live, template, edition)
  if (!html.includes('id="initial"') || !html.includes('rel="canonical"'))
    throw Error(path)
  write(filename, html)
}

try {
  cpSync(join(client, 'assets'), join(stage, 'assets'), { recursive: true })
  const files = ['territorio', 'data', 'geo', 'photos', 'social', 'gota.svg']
  for (const name of files) {
    cpSync(join('public', name), join(stage, name), { recursive: true })
  }
  if (release) {
    for (const name of Object.keys(release.files)) {
      if (
        /^data\/(?:archivo\/)?[\w-]+\.json$/.test(name) &&
        name !== 'data/snapshot.json'
      )
        write(name, source(name.slice(5), publicData))
    }
  }
  for (const [id, body] of edition.lookups)
    write('series/indice/' + id + '.json', body)
  for (const [id, body] of edition.files) write('series/' + id + '.json', body)
  writeRiverDownloads(edition.rivers, write)
  writeNetworkPages(
    JSON.parse(source('potable.json', publicData)),
    write,
  )
  write(
    'series/edicion.json',
    JSON.stringify({
      engine: release ? 'postgresql' : 'portable',
      edition: release?.edition ?? null,
      commit: release?.commit ?? null,
      version: revision.version,
      checkedAt: revision.checkedAt,
      pageSize: 25,
      pages: edition.files.size,
      readings: [...edition.files.values()].reduce(
        (n, body) => n + JSON.parse(body).length,
        0,
      ),
      rivers: edition.rivers.cases.length,
      riverReadings: edition.rivers.samples.length,
      riverNews: edition.rivers.news?.length ?? 0,
      riverEvents: edition.rivers.cases.reduce((n, c) => n + c.hitos.length, 0),
      probe: 'series/' + edition.files.keys().next().value + '.json',
    }),
  )
  // data/ conserva exactamente las fuentes que coteja PostgreSQL en Linux.
  write('series/busqueda.json', JSON.stringify(searchIndex(live, edition)))
  write('data/snapshot.json', snapshot)
  write('data/mediciones.csv', csv)
  write('data/revision.json', JSON.stringify(revision, null, 2) + '\n')
  write('api/revisar', JSON.stringify({ snapshot, revision }))
  for (const path of paths) {
    if (!path.includes('?'))
      page(path, path === '/' ? 'index.html' : path.slice(1) + '.html')
  }
  // La ruta de la antigua ficha resuelve el cauce exacto en el cliente.
  page('/rios/aconcagua', 'rios/blanco-aconcagua.html')
  const editions = {}
  for (const category of categories) {
    const key = category.toLowerCase()
    const { pages } = selectNews(
      new URLSearchParams({ tipo: key }),
      edition.reports,
    )
    editions[key] = pages
    for (let n = 1; n <= pages; n++) {
      const route = newsPath(category, n)
      if (route !== '/noticias')
        page(route, 'ediciones/' + key + '-' + n + '.html')
    }
  }
  // La URL pública es estable. Cada HTML contiene solo la ficha solicitada
  // y los títulos de una página, incluso antes de que se cargue React.
  const timelines = {}
  for (const river of [undefined, ...edition.rivers.cases]) {
    const path = (river ? '/rios/' + river.id : '') + '/cronologia'
    const prefix = '/hitos/' + (river?.id ?? 'mapocho') + '-'
    const entries = timelineEntries(edition.events, river)
    const pages = Math.ceil(entries.length / timelinePageSize)
    const ids = Object.create(null)
    for (const { id, alias, number } of entries) {
      for (const key of new Set([id, alias].filter(Boolean))) {
        if (Object.hasOwn(ids, key))
          throw Error('Hito repetido en ' + path + ': ' + key)
        ids[key] = number
      }
      page(path + '?hito=' + id, prefix.slice(1) + number + '.html')
    }
    for (let n = 1; n <= pages; n++)
      page(path + '?pagina=' + n, prefix.slice(1) + 'p' + n + '.html')
    timelines[path] = { prefix, pages, ids }
  }
  write(
    'robots.txt',
    'User-agent: *\nAllow: /\n\nSitemap: ' + origin + '/sitemap.xml\n',
  )
  write(
    'sitemap.xml',
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      paths
        .map(
          (path) =>
            '  <url><loc>' +
            origin +
            path.replaceAll('&', '&amp;') +
            '</loc></url>',
        )
        .join('\n') +
      '\n</urlset>\n',
  )
  for (const name of ['_headers', '_redirects', '404.html'])
    write(name, read('cloudflare/' + name))
  const routes = JSON.parse(read('cloudflare/_routes.json'))
  for (const path of Object.keys(timelines))
    routes.include.push(path, path + '/')
  write('_routes.json', JSON.stringify(routes))
  const worker = read('cloudflare/worker.mjs')
  if (!worker.includes('/* NEWS_COUNTS */ {}'))
    throw Error('Falta el índice de noticias')
  write(
    '_worker.js',
    worker
      .replace('/* NEWS_COUNTS */ {}', JSON.stringify(editions))
      .replace('/* TIMELINES */ {}', JSON.stringify(timelines)),
  )
  for (const file of readdirSync(stage, {
    recursive: true,
    withFileTypes: true,
  })) {
    if (
      file.isSymbolicLink() ||
      file.name.startsWith('.') ||
      (file.isFile() &&
        !/^(?:revisar|_headers|_redirects|[\w.-]+\.(?:svg|webp|jpg|json|csv|woff2|css|js|html|xml|txt))$/.test(
          file.name,
        ))
    )
      throw Error('Archivo inesperado en Pages: ' + file.name)
  }
  const config = read('cloudflare/wrangler.json')
  writeFileSync(join(work, 'wrangler.json'), config)
  if (existsSync(output)) {
    if (!existsSync(join(output, '_routes.json')))
      throw Error('Directorio de salida ajeno a Pages')
    rmSync(output, { recursive: true })
  }
  renameSync(stage, output)
  console.log('Pages', origin, live.checkedAt, revision.version)
} finally {
  rmSync(stage, { recursive: true, force: true })
}
