// Comprueba las cotas y la cámara contra el visor antes de exportar cada WebP.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFile, mkdir, readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { build } from 'esbuild'
import sharp from 'sharp'

const root = fileURLToPath(new URL('../../', import.meta.url))
const home = join(root, 'public/territorio')
const dest = join(home, 'vistas')
const { values, positionals } = parseArgs({ options: { check: { type: 'boolean' } }, allowPositionals: true })
const folder = resolve(positionals[0] ?? 'qa/recorrido/vistas-regiones')
const checkOnly = values.check
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')
const read = async (file) => JSON.parse(await readFile(file, 'utf8'))

// Cargar sólo la proyección y el encuadre del visor sin levantar un servidor.
const bundle = await build({
  stdin: {
    contents: `
      export { regionalFrame } from './src/recorrido/camara.ts'
      export { Region, camera } from './src/recorrido/geografia.ts'
    `,
    resolveDir: root,
    loader: 'ts',
  },
  target: 'node22',
  platform: 'node',
  format: 'esm',
  bundle: true,
  write: false,
  alias: { '@': join(root, 'src') },
})
const code = Buffer.from(bundle.outputFiles[0].contents).toString('base64')
const { Region, camera, regionalFrame } = await import('data:text/javascript;base64,' + code)

async function verify(id) {
  const sector = await read(join(home, id + '.json'))
  const info = await read(join(folder, id + '.json'))
  const { width, height } = info
  assert.equal(info.id, id)
  assert.equal(info.date, sector.date)
  assert.equal(info.source, sector.source)
  assert.equal(info.photoSHA256, digest(await readFile(join(home, sector.tiles[0].id + '.webp'))))
  const dem = sharp(join(home, sector.heightMap + '.webp')).ensureAlpha().raw()
  const { data: pixels, info: grid } = await dem.toBuffer({ resolveWithObject: true })
  assert.deepEqual([grid.width, grid.height, grid.channels], [sector.width, sector.height, 4])
  const meters = Buffer.alloc(pixels.length)
  for (let i = 0; i < pixels.length; i += 4) {
    meters.writeInt32LE(256 * pixels[i] + pixels[i + 1] - 512, i)
  }
  assert.equal(digest(meters), info.demSHA256, 'Las cotas deben coincidir con las del visor')
  const region = new Region(sector.bounds, { width: grid.width, height: grid.height, pixels })
  const view = regionalFrame(id, sector, 0)
  const cam = camera(region, view, width, height, [0, 0])
  assert.equal(view.bearing, info.bearing)
  assert.equal(view.pitch, info.pitch)
  assert.ok(Math.abs(view.distance - info.distance) < 1e-6)
  assert.equal(width / height, 1.6)
  assert.ok(width >= 1440 && width <= 1600)
  assert.equal(info.checks.length, 5)
  let error = 0
  for (const { row, col, u, v } of info.checks) {
    const x = region.size[0] * col / (grid.width - 1)
    const y = region.size[1] * (1 - row / (grid.height - 1))
    const p = cam.project([x, y, region.height(x, y)])
    error = Math.max(error, Math.hypot(u * width - p.x, v * height - p.y))
  }
  assert.ok(error < .01, `Desajuste de ${error} píxeles en ${id}`)
  const webp = id + '.webp'
  const target = join(checkOnly ? dest : folder, webp)
  if (!checkOnly) {
    execFileSync('cwebp', ['-quiet', '-q', '82', '-sharp_yuv', '-m', '6', join(folder, id + '.png'), '-o', target])
  }
  const image = await readFile(target)
  const { data, info: out } = await sharp(image, { failOn: 'warning' }).raw().toBuffer({ resolveWithObject: true })
  assert.deepEqual([out.width, out.height, out.channels], [width, height, 3])
  assert.equal(data.length, width * height * 3)
  assert.ok(image.length < 400000 && image.toString('ascii', 8, 12) === 'WEBP')
  // Un encuadre de otra región también puede tener dimensiones válidas.
  const original = await sharp(join(folder, id + '.png')).raw().toBuffer()
  assert.equal(original.length, data.length)
  let squared = 0
  for (let i = 0; i < data.length; i++) squared += (original[i] - data[i]) ** 2
  const psnr = 10 * Math.log10(255 ** 2 * data.length / squared)
  assert.ok(psnr > 32, 'El WebP difiere del fotograma de Blender de ' + id)
  return {
    id, date: info.date, bytes: image.length, errorPx: Number(error.toFixed(6)),
    psnrDb: Number(psnr.toFixed(2)), sha256: digest(image),
  }
}

const rows = []
for (const id of ['aconcagua', 'blanco', 'choapa', 'cruces', 'damas', 'estrecho', 'la-ligua', 'loa', 'maipo']) {
  rows.push(await verify(id))
}
if (!checkOnly) {
  await mkdir(dest, { recursive: true })
  for (const { id } of rows) await copyFile(join(folder, id + '.webp'), join(dest, id + '.webp'))
}
console.log(JSON.stringify(rows, null, 2))
