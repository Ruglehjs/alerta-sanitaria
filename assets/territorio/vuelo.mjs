// La ruta y las uniones de los cauces se comparten con la página. El relieve
// y las obras ya están empaquetados en el máster de Blender.
import { build } from 'esbuild'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join, resolve } from 'node:path'
import { createHash } from 'node:crypto'

const root = fileURLToPath(new URL('../../', import.meta.url))
const src = join(root, 'src/recorrido')
const dest = resolve(process.argv[2] ?? join(root, 'qa/recorrido/vuelo/vuelo.json'))
const { outputFiles } = await build({
  stdin: {
    contents: `export { travel } from './camara'
      export { camera, Region, clamp } from './geografia'
      export { network, junction, portals } from './red'
      export { stops, frame } from './tramos'`,
    loader: 'ts', resolveDir: src,
  },
  tsconfig: join(root, 'tsconfig.json'),
  bundle: true, platform: 'node', write: false, format: 'esm',
})
const code = Buffer.from(outputFiles[0].contents)
const { travel, camera, Region, clamp, stops, frame, network, junction, portals } =
  await import('data:text/javascript;base64,' + code.toString('base64'))
const read = async name => JSON.parse(await readFile(join(root, 'public/territorio', name + '.json'), 'utf8'))
const [{ bounds, width, height }, cauces, obras] = await Promise.all(['mapocho', 'cauces', 'obras'].map(read))
const region = new Region(bounds, null)
const original = obras.lines.find(line => line.role === 'conduccion').points
const lines = network([...cauces.lines, ...obras.lines])
const points = role => lines.find(line => line.role === role)?.points
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
if (!same(points('conduccion'), original)) throw Error('Cambió el trazado de la conducción')
if (!same(points('disputada')?.at(-1), junction) ||
    !lines.some(line => line.role === 'main' && line.points.some(p => same(p, junction)))) {
  throw Error('La Disputada y Dolores no comparten el nodo del anexo')
}
if (!same(points('tunnel'), portals)) throw Error('El paso cubierto debe unir solamente las dos ventanas')
const downstream = lines.find(line => line.role === 'main' && same(line.points[0], portals[1]))
const end = cauces.lines.findLast(line => line.role === 'main' && !line.westOfSanEnrique).points.at(-1)
if (!downstream?.points.some(p => same(p, end))) {
  throw Error('El cauce se corta entre la salida de Pérez Caldera y San Enrique')
}
const courses = lines.map(({ course, name, role, points }) => ({
  course, name, role, points: points.map(p => region.xy(p)),
}))
const plane = { point: coord => [...region.xy(coord), 0] }
const reference = [1440, 900]
const fps = 24
const block = 96
const route = stops.map(({ id, label }, i) => ({
  id, label,
  start: i * block + 1,
  focus: i * block + 1 + block / 2,
  end: (i + 1) * block,
}))
const frames = route.length * block
function sample(n) {
  // Cada intervalo de cuatro segundos se centra en su parada. La primera
  // mitad de la salida y la última mitad de la llegada son vistas fijas.
  const progress = clamp((n - 1) / block - .5, 0, route.length - 1)
  const view = travel(progress)
  const { center, right, up, front, factor, d } = camera(plane, view, ...reference, [0, 0])
  if (!center.every(Number.isFinite) || !(d > 0)) throw Error('Encuadre inválido en ' + n)
  // Al proyectar sobre el plano de cota cero, la componente Z solo recoge
  // la corrección óptica. El relieve real se suma al abrir el máster.
  return { n, progress, center: center.slice(0, 2), lift: center[2], right, up, front, distance: d, focal: factor[1] }
}
const flight = Array.from({ length: frames }, (_, i) => sample(i+1))
// En el tramo más encajonado, un fotograma abarca varias celdas del DEM.
// Tomar la altura de la cámara entre cuadros, también con la curva del sitio.
const altitudes = []
const from = route.find(s => s.id === 'paso-marchant').focus
const to = route.find(s => s.id === 'yerba-loca').focus
for (let n = from; n < to; n++) {
  for (const t of [.25, .5, .75]) {
    const { center, lift, distance, front } = sample(n+t)
    altitudes.push([n+t, ...center, lift - distance*front[2]])
  }
}
for (const stop of route) {
  const view = frame(stop.id)
  const key = flight[stop.focus - 1]
  if (key.lift || key.distance !== view.distance || key.center.some((x, i) => x !== region.xy(view.center)[i])) {
    throw Error('La parada se desvió del visor en ' + stop.id)
  }
}
const data = {
  fps, block, route, reference, bounds, width, height, size: region.size,
  signal: region.xy(frame('muro').center),
  source: 'src/recorrido/camara.ts · travel(progress)',
  bundleSHA256: createHash('sha256').update(code).digest('hex'),
  networkSHA256: createHash('sha256').update(JSON.stringify(courses)).digest('hex'),
  courses, flight, altitudes,
}
await mkdir(dirname(dest), { recursive: true })
await writeFile(dest, JSON.stringify(data) + '\n')
console.log(frames + ' fotogramas a ' + fps + ' fps en ' + dest)
