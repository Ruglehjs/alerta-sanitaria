import { writeRiverDownloads } from './river-csv.mjs'
import cases from '../src/rios/casos.json' with { type: 'json' }
import samples from '../src/rios/muestras.json' with { type: 'json' }
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { addHead, origin, paths } from '../.server/entry-server.js'

mkdirSync('dist/series/rios', { recursive: true })
writeRiverDownloads({ cases, samples }, (name, value) =>
  writeFileSync('dist/' + name, value),
)
const template = readFileSync('dist/index.html', 'utf8')
const revision = JSON.parse(readFileSync('public/data/revision.json', 'utf8'))
if (
  createHash('sha256')
    .update(readFileSync('public/data/snapshot.json'))
    .digest('hex') !== revision.version
)
  throw new Error('Revisión y datos no coinciden')
writeFileSync(
  '.server/template.js',
  'export default ' + JSON.stringify(template),
)
const payload = {
  snapshot: readFileSync('public/data/snapshot.json', 'utf8'),
  csv: readFileSync('public/data/mediciones.csv', 'utf8'),
  revision,
}
writeFileSync(
  '.server/seed.js',
  'export default ' +
    JSON.stringify(gzipSync(JSON.stringify(payload)).toString('base64')),
)

const home = addHead(template, { path: '/' })
if (!home.includes('property="og:image"'))
  throw Error('Falta el encabezado SEO')
writeFileSync('dist/index.html', home)
writeFileSync(
  'dist/robots.txt',
  `User-agent: *
Allow: /

Sitemap: ${origin}/sitemap.xml
`,
)
writeFileSync(
  'dist/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((path) => '  <url><loc>' + origin + path.replaceAll('&', '&amp;') + '</loc></url>').join('\n')}
</urlset>
`,
)
