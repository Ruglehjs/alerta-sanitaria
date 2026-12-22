import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const revision = JSON.parse(readFileSync('public/data/revision.json', 'utf8'))
if (
  createHash('sha256')
    .update(readFileSync('public/data/snapshot.json'))
    .digest('hex') !== revision.version
)
  throw new Error('Revisión y datos no coinciden')
writeFileSync(
  '.server/template.js',
  'export default ' + JSON.stringify(readFileSync('dist/index.html', 'utf8')),
)
import { gzipSync } from 'node:zlib'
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
