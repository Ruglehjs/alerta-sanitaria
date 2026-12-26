// Genera la cartografía a partir de la malla SRTM de elevaciones y las coordenadas del sitio.
// node assets/instagram/mapocho-24-dic-v2/mapa.mjs ruta/a/S34W071.hgt.gz
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync, deflateSync, crc32 } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const dir = dirname(fileURLToPath(import.meta.url))
const root = join(dir, '../../..')
const w = 1080,
  h = 1350
const lat = -33.18258,
  lon = -70.33665
const sx = 3090,
  sy = 3700,
  origin = [565, 397]
const project = ([x, y]) =>
  [origin[0] + (x - lon) * sx, origin[1] - (y - lat) * sy].map(
    (v) => Math.round(v * 10) / 10,
  )
const rios = JSON.parse(
  readFileSync(join(root, 'public/geo/rios.json'), 'utf8'),
)
const markers = Object.fromEntries(
  [
    ...readFileSync(join(root, 'src/geo.ts'), 'utf8').matchAll(
      /'([A-Z]+-[A-Z]+)': \[(-[.0-9]+), (-[.0-9]+)\]/g,
    ),
  ].map(([, id, x, y]) => [id, project([Number(x), Number(y)])]),
)

if (Object.keys(markers).length !== 5) throw new Error('Revisar estaciones')
const a = markers['SF-AYL'],
  b = markers['YL-ASF']
const cx = (a[0] + b[0]) / 2,
  cy = (a[1] + b[1]) / 2,
  zoom = 4.4,
  radius = 78
const dem = gunzipSync(readFileSync(process.argv[2]))
const size = Math.sqrt(dem.length / 2)
if (size !== 3601)
  throw new Error('Se esperaba la cuadrícula S34W071 de 1 segundo de arco')
const data = new Int16Array(size * size)
for (let i = 0; i < data.length; i++) data[i] = dem.readInt16BE(i * 2)
function at(x, y) {
  const xx = (lon + 71 + (x - origin[0]) / sx) * 3600
  const yy = (-33 - lat + (y - origin[1]) / sy) * 3600
  const i = Math.floor(xx),
    j = Math.floor(yy),
    tx = xx - i,
    ty = yy - j
  const k = i + size * j
  return (
    (1 - ty) * (data[k] * (1 - tx) + data[k + 1] * tx) +
    ty * (data[k + size] * (1 - tx) + data[k + size + 1] * tx)
  )
}
const clamp = (v) => Math.max(0, Math.min(1, v))
const pixels = Buffer.alloc(h * (1 + 3 * w))
function shade(x, y, r) {
  const dx = (at(x + r, y) - at(x - r, y)) / (60 * r)
  const dy = (at(x, y + r) - at(x, y - r)) / (60 * r)
  const m = Math.sqrt(1 + dx * dx + dy * dy)
  return Math.max(0.01, (0.39 + 0.735 * dx + 0.55 * dy) / m)
}
for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
    const inset = (x - cx) ** 2 + (y - cy) ** 2 < radius ** 2
    const u = inset ? cx + (x - cx) / zoom : x,
      v = inset ? cy + (y - cy) / zoom : y
    const z = at(u, v)
    const s =
      0.65 * shade(u, v, 1.1) + 0.23 * shade(u, v, 3.6) + 0.12 * shade(u, v, 9)
    const height = clamp((z - 1000) / 3500)
    const profile = clamp((s - 0.14) * 1.11)
    const valley = clamp(
      (z -
        (at(u + 10, v) + at(u - 10, v) + at(u, v + 10) + at(u, v - 10)) *
          0.25) /
        135 +
        0.45,
    )
    const relief = profile * (0.57 + 0.43 * height) * (0.65 + 0.5 * valley)
    let i = y * (3 * w + 1) + x * 3 + 1
    pixels[i++] = Math.round(12 + 14 * height + 98 * relief)
    pixels[i++] = Math.round(20 + 19 * height + 110 * relief)
    pixels[i] = Math.round(23 + 23 * height + 118 * relief)
  }
}
function u32(n) {
  const a = Buffer.alloc(4)
  a.writeUInt32BE(n)
  return a
}
function chunk(name, buf) {
  const data = Buffer.concat([Buffer.from(name), buf])
  return Buffer.concat([u32(buf.length), data, u32(crc32(data))])
}
const png = Buffer.concat([
  Buffer.from('89504e470d0a1a0a', 'hex'),
  chunk('IHDR', Buffer.concat([u32(w), u32(h), Buffer.from([8, 2, 0, 0, 0])])),
  chunk('IDAT', deflateSync(pixels, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
])
writeFileSync(join(dir, 'relieve.png'), png)
const paths = rios
  .map(({ points }) => 'M' + points.map((p) => project(p).join(',')).join(' '))
  .join('')
const hydrology = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
  <defs>
    <path id="cauce" fill="none" stroke="#55cbf6" stroke-linecap="round" stroke-linejoin="round" d="${paths}"/>
    <clipPath id="ampliar"><circle cx="${cx}" cy="${cy}" r="${radius}"/></clipPath>
    <clipPath id="exterior"><path clip-rule="evenodd" d="M0 0H1080V1350H0Z M${cx - radius} ${cy}a${radius},${radius} 0 1,0 ${2 * radius},0a${radius},${radius} 0 1,0 -${2 * radius},0Z"/></clipPath>
  </defs>
  <use href="#cauce" stroke-width="6" clip-path="url(#exterior)"/>
  <g clip-path="url(#ampliar)">
    <circle cx="${cx}" cy="${cy}" r="${radius}" fill="#0b1822" opacity=".46"/>
    <use href="#cauce" stroke-width="${6 / zoom}" transform="translate(${cx} ${cy}) scale(${zoom}) translate(-${cx} -${cy})"/>
  </g>
  <circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="#e4ede7" stroke-width="3.5"/>
</svg>`
writeFileSync(join(dir, 'cauces.svg'), hydrology)
