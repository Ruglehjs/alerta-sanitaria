// Cauces de las vistas sin WebGL. Todas las unidades de pantalla son del
// viewBox 1600 × 1000. Las cotas de Blender se leen en metros sobre EGM2008.
import assert from 'node:assert/strict'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { build } from 'esbuild'
import sharp from 'sharp'

const root = fileURLToPath(new URL('../../', import.meta.url))
const base = join(root, 'public/territorio')
const dest = join(base, 'vistas/agua')
const { values } = parseArgs({ options: { check: { type: 'boolean' }, dem: { type: 'string' } } })
const original = values.dem ? resolve(values.dem) : join(root, 'qa/recorrido/capas/dem.npy')
const read = async (name) => JSON.parse(await readFile(join(base, name + '.json'), 'utf8'))
const W = 1600, H = 1000
const roles = ['tunnel', 'covered', 'tributary', 'disputada', 'main', 'conduccion']
const audit = { rays: 0, hidden: 0, points: 0, maxError: 0 }

// Exponer sólo en memoria las funciones que usa la escena. Así se conserva la
// lista de ondas, el muestreo de los cauces y el orden de los marcadores.
const bundled = await build({
  stdin: {
    contents: `
      export { regionalFrame } from './src/recorrido/camara.ts'
      export { camera, Region } from './src/recorrido/geografia.ts'
      export { frame, stops, labels } from './src/recorrido/tramos.ts'
      export { network, centerline } from './src/recorrido/red.ts'
    `,
    resolveDir: root, loader: 'ts',
  },
  target: 'node22', platform: 'node', format: 'esm', bundle: true, write: false,
  alias: { '@': join(root, 'src') },
})
const code = Buffer.from(bundled.outputFiles[0].contents).toString('base64')
const { regionalFrame, camera, Region, frame, stops, labels, network, centerline } = await import('data:text/javascript;base64,' + code)

async function grid(sector, home) {
  const { width, height } = sector
  if (home) {
    // Archivo original que lee escena.py. Formato NPY v1, matriz float32 en C.
    const file = await readFile(original)
    assert.equal(file.toString('ascii', 1, 6), 'NUMPY')
    assert.equal(file[6], 1)
    const offset = 10 + file.readUInt16LE(8)
    const header = file.toString('ascii', 10, offset)
    assert.ok(header.includes("'descr': '<f4'") && header.includes("'fortran_order': False"))
    assert.ok(header.includes('(' + height + ', ' + width + ')'))
    assert.equal(file.length - offset, width * height * 4)
    return new Float32Array(file.buffer.slice(file.byteOffset + offset, file.byteOffset + file.length))
  }
  const image = sharp(join(base, sector.heightMap + '.webp')).ensureAlpha().raw()
  const { data, info } = await image.toBuffer({ resolveWithObject: true })
  assert.deepEqual([info.width, info.height, info.channels], [width, height, 4])
  return Float32Array.from({ length: width * height }, (_, i) => 256 * data[4*i] + data[4*i+1] - 512)
}

async function terrain(id) {
  const home = id === 'mapocho'
  const sector = await read(id)
  const { width, height } = sector
  const dem = await grid(sector, home)
  const region = new Region(sector.bounds, { width, height })
  const fx = (width - 1) / region.size[0], fy = (height - 1) / region.size[1]
  region.height = (x, y) => {
    const col = Math.min(width - 1, Math.max(0, x * fx))
    const row = Math.min(height - 1, Math.max(0, height - 1 - y * fy))
    const i = Math.min(width - 2, Math.floor(col)), j = Math.min(height - 2, Math.floor(row))
    const a = col - i, b = row - j, k = i + width * j
    return ((1-b) * ((1-a)*dem[k] + a*dem[k+1]) + b * ((1-a)*dem[k+width] + a*dem[k+width+1])) / 1000
  }
  const { lines } = await read(home ? 'cauces' : id + '-cauces')
  if (home) lines.push(...(await read('obras')).lines)
  const waterways = network(lines)
  const courses = roles.flatMap(role =>
    waterways.filter(line => line.role === role).map(line => ({
      role, points: centerline(region, line), wavesOnly: line.wavesOnly,
    })),
  )
  return { sector, region, courses, dem, fx, fy, width, height }
}

// Caminar por las celdas que cruza cada rayo. Sobre un parche bilineal la
// diferencia de cota entre el terreno y el rayo es un polinomio cuadrático.
// Basta mirar ambos extremos y el máximo interior, si lo hay.
function occlusion({ dem, width, height, fx, fy }, cam) {
  const eye = cam.center.map((v, k) => v - cam.d * cam.front[k])
  const ox = eye[0]*fx, oy = height - 1 - eye[1]*fy, oz = eye[2]*1000
  assert.ok(ox > 0 && oy > 0 && ox < width-1 && oy < height-1)
  return ([x,y,z], depth) => {
    const dx = x*fx-ox, dy = height-1-y*fy-oy, dz = 1000*z-oz
    const stepx = Math.sign(dx), stepy = Math.sign(dy)
    let i = Math.floor(ox), j = Math.floor(oy)
    const dtx = 1/Math.abs(dx), dty = 1/Math.abs(dy)
    let tx = dx === 0 ? Infinity : (i + (dx>0 ? 1:0) - ox) / dx
    let ty = dy === 0 ? Infinity : (j + (dy>0 ? 1:0) - oy) / dy
    // Sesgo del shader para un trazo apoyado en el terreno, en profundidad
    // de cámara. El final del rayo no debe ocultarse a sí mismo.
    const last = 1 / (1 + Math.max(.000046 / .008 * depth / cam.d, Math.min(.1, .014 / depth)))
    for (let t = 0; t < last;) {
      const end = Math.min(tx, ty, last)
      const k = j * width + i
      const h = dem[k], ex = dem[k+1] - h, ey = dem[k+width] - h
      const dxy = dem[k+width+1] - h - ex - ey
      const u = ox + t*dx - i, v = oy + t*dy - j
      const a = dxy * dx * dy
      const b = (ex + dxy*v)*dx + (ey + dxy*u)*dy - dz
      const c = h + u*ex + v*ey + u*v*dxy - oz - t*dz
      const span = end - t
      if (c > .0001 || c + span*(b + span*a) > .0001) return true
      if (a<0 && b>0 && b + 2*a*span<0 && c - b*b/(4*a) > .0001) return true
      if (tx <= end) { i += stepx; tx += dtx }
      if (ty <= end) { j += stepy; ty += dty }
      t = end
    }
    return false
  }
}

// Recorte de los seis planos del encuadre. El sombreado del motor alcanza
// opacidad cero a una profundidad de 2,23 veces la distancia de cámara.
function clipped(cam, a, b) {
  const planes = (p) => {
    const { x, y, depth } = cam.project(p)
    return [depth - .004, cam.d*2.23 - depth, x*depth, (W-x)*depth, y*depth, (H-y)*depth]
  }
  const p = planes(a), q = planes(b)
  let lo = 0, hi = 1
  for (let k = 0; k < p.length; k++) {
    if (p[k] < 0 && q[k] < 0) return
    if (p[k] < 0) lo = Math.max(lo, p[k] / (p[k]-q[k]))
    if (q[k] < 0) hi = Math.min(hi, p[k] / (p[k]-q[k]))
    if (lo >= hi) return
  }
  return [lo, hi]
}

const mix = (a, b, t) => a.map((v, k) => v + (b[k]-v)*t)
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])
const round = (n) => Math.round(10*n)/10

// Contrastar la visibilidad de una muestra de rayos con un segundo método.
// Avanzar cada medio metro y consultar la cota, sin reutilizar el cálculo
// de las intersecciones. Ignorar sólo el margen de tangencia del control.
function checkRay(cam, region, point, depth, hidden) {
  const [x,y,z] = cam.center.map((v,k) => v - cam.front[k]*cam.d)
  const dx = point[0] - x, dy = point[1] - y, dz = point[2] - z
  const last = 1 / (1 + Math.max(.000046 / .008 * depth / cam.d, Math.min(.1, .014 / depth)))
  const steps = Math.max(1, Math.ceil(Math.hypot(dx,dy) * 2000))
  let top = -Infinity
  for (let i = 0; i <= steps; i++) {
    const t = last * i/steps
    top = Math.max(top, region.height(x+t*dx, y+t*dy) - z - t*dz)
  }
  if (Math.abs(top) > .0005) assert.equal(hidden, top > 0, 'Oclusión incoherente')
}

function checkDeviation(points, output) {
  // Comparar la polilínea ya redondeada con cada punto visible del visor.
  for (const [x,y] of points) {
    let nearest = Infinity
    for (let i = 1; i < output.length; i++) {
      const [ax,ay] = output[i-1], [bx,by] = output[i]
      const dx = bx-ax, dy = by-ay
      const t = Math.min(1,Math.max(0,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy || 1)))
      nearest = Math.min(nearest, (x-ax-t*dx)**2 + (y-ay-t*dy)**2)
    }
    audit.maxError = Math.max(audit.maxError, Math.sqrt(nearest))
  }
  audit.points += points.length
  assert.ok(audit.maxError < .7, 'Desviación superior a la tolerancia gráfica')
}

// Douglas–Peucker en píxeles. La cuantización final a décimas añade hasta
// 0,071 px. El límite conjunto queda por debajo de 0,7 px.
function simplify(points) {
  const result = [points[0]]
  function visit(first, last) {
    const a = points[first], b = points[last]
    const dx = b[0]-a[0], dy = b[1]-a[1]
    let threshold = .50, index = 0
    for (let i = first+1; i < last; i++) {
      const [x,y] = points[i]
      const t = Math.min(1, Math.max(0, ((x-a[0])*dx + (y-a[1])*dy) / (dx*dx + dy*dy || 1)))
      const error = Math.hypot(x - a[0] - t*dx, y - a[1] - t*dy)
      if (error > threshold) { threshold = error; index = i }
    }
    if (index) { visit(first, index); visit(index, last) }
    else result.push(points[last])
  }
  visit(0, points.length-1)
  return result.map(([x,y]) => [round(x),round(y)])
}

function project(terrain, view, stop) {
  const cam = camera(terrain.region, view, W, H, [0,0])
  const hidden = occlusion(terrain, cam)
  const pins = (stop ? labels(stop) : []).map(({ point }) => {
    const {x, y, depth} = cam.project(terrain.region.point(point))
    assert.ok(depth > 0)
    return [round(x),round(y)]
  })
  const paths = []
  for (const {role, points, wavesOnly} of terrain.courses) {
    if (role === 'conduccion' && stop?.id !== 'neutralizacion') continue
    let run = []
    function flush() {
      if (run.length > 1) {
        const pts = simplify(run)
        if (values.check) checkDeviation(run, pts)
        if (pts.length > 2 || dist(pts[0],pts[1]) > 0) {
          for (const [x,y] of pts) assert.ok(x>=0 && x<=W && y>=0 && y<=H)
          paths.push({ role, ...(wavesOnly ? {wavesOnly:true} : {}), d:'M' + pts.map((p) => p.join(' ')).join('L') })
        }
      }
      run = []
    }
    for (let k = 1; k < points.length; k++) {
      const a = points[k-1], b = points[k]
      const clip = clipped(cam,a,b)
      if (!clip) { flush(); continue }
      const [lo,hi] = clip
      if (lo > 0) flush()
      const start = mix(a,b,lo), end = mix(a,b,hi)
      const p = cam.project(start), q = cam.project(end)
      const steps = Math.max(1,Math.ceil(Math.hypot(q.x-p.x,q.y-p.y)/.4))
      // Intervalos uniformes en pantalla e interpolación perspectiva en 3D.
      for (let i = run.length ? 1 : 0; i<=steps; i++) {
        const f = i/steps
        const t = f * p.depth / ((1-f)*q.depth + f*p.depth)
        const pos = mix(start,end,t)
        const coord = cam.project(pos)
        const blocked = hidden(pos,coord.depth)
        if (values.check && audit.rays % 97 === 0) checkRay(cam,terrain.region,pos,coord.depth,blocked)
        audit.rays++
        if (blocked) { audit.hidden++; flush() }
        else run.push([coord.x,coord.y])
      }
      if (hi < 1) flush()
    }
    flush()
  }
  assert.ok(paths.length > 0, 'Revisar vista sin cauces visibles')
  return { paths, pins }
}

const outputs = new Map()
const main = await terrain('mapocho')
for (const stop of stops) outputs.set(stop.id, project(main, frame(stop.id), stop))
for (const file of (await readdir(base)).filter((f) => f.endsWith('-cauces.json')).sort()) {
  const id = file.slice(0, -'-cauces.json'.length)
  const local = await terrain(id)
  outputs.set(id, project(local, regionalFrame(id, local.sector, 0)))
}
assert.equal(outputs.size, 21)
assert.ok(outputs.get('neutralizacion').paths.some((p) => p.role === 'conduccion'))
assert.ok(outputs.get('muro').paths.some((p) => p.role === 'disputada'))
if (!values.check) await mkdir(dest, { recursive:true })
for (const [id, output] of outputs) {
  const text = JSON.stringify(output) + '\n'
  const filename = join(dest,id + '.json')
  if (values.check) assert.equal(await readFile(filename,'utf8'),text, 'Regenerar ' + id)
  else await writeFile(filename,text)
  console.log(id, output.paths.length, text.length, output.pins)
}
if (values.check) console.log(audit)
