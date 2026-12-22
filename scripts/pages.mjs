// Render a complete Pages release, independent of the live Netlify build.
import { createHash } from 'node:crypto'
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
  render,
  selectNews,
} from '../.pages/server/entry-server.js'

const base = '.pages/public'
const data = process.env.ALERTA_DATA || join(base, 'data')
const work = resolve(process.env.ALERTA_WORK || '.pages/site')
const output = join(work, 'dist')
const read = (file) => readFileSync(file, 'utf8')
const snapshot = read(join(data, 'snapshot.json'))
const revision = JSON.parse(read(join(data, 'revision.json')))
const csv = read(join(data, 'mediciones.csv'))
const live = { ...JSON.parse(snapshot), checkedAt: revision.checkedAt }
if (
  createHash('sha256').update(snapshot).digest('hex') !== revision.version ||
  !Number.isFinite(Date.parse(live.checkedAt)) ||
  !live.batches.length ||
  csv.trim().split('\n').length !== 1 + 35 * live.batches.length
)
  throw Error(
    'La revisión, las mediciones y el CSV deben corresponder a la misma versión',
  )

const template = read(join(base, 'index.html'))
mkdirSync(work, { recursive: true })
const stage = mkdtempSync(join(work, 'release-'))
function write(name, value) {
  const target = join(stage, name)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, value)
}
function page(path, filename) {
  const html = render(origin + path, live, template)
  if (!html.includes('id="initial"') || !html.includes('rel="canonical"'))
    throw Error(path)
  write(filename, html)
}

try {
  for (const name of ['assets', 'data', 'geo', 'photos', 'social', 'gota.svg'])
    cpSync(join(base, name), join(stage, name), { recursive: true })
  write('data/snapshot.json', snapshot)
  write('data/mediciones.csv', csv)
  write('data/revision.json', JSON.stringify(revision, null, 2) + '\n')
  write('api/revisar', JSON.stringify({ snapshot, revision }))
  for (const path of paths) {
    if (!path.includes('?'))
      page(path, path === '/' ? 'index.html' : path.slice(1) + '.html')
  }
  const editions = {}
  for (const category of categories) {
    const key = category.toLowerCase()
    const { pages } = selectNews(new URLSearchParams({ tipo: key }))
    editions[key] = pages
    for (let n = 1; n <= pages; n++) {
      const route = newsPath(category, n)
      if (route !== '/noticias')
        page(route, 'ediciones/' + key + '-' + n + '.html')
    }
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
  for (const name of ['_headers', '_redirects', '_routes.json', '404.html'])
    write(name, read('cloudflare/' + name))
  const worker = read('cloudflare/worker.mjs')
  if (!worker.includes('/* NEWS_COUNTS */ {}'))
    throw Error('Falta el índice de noticias')
  write(
    '_worker.js',
    worker.replace('/* NEWS_COUNTS */ {}', JSON.stringify(editions)),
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
