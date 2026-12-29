import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { isDeepStrictEqual } from 'node:util'
import { junction, network, portals } from '../src/recorrido/red.ts'

function lines(name) {
  const file = new URL(
    '../public/territorio/' + name + '.json',
    import.meta.url,
  )
  return JSON.parse(readFileSync(file, 'utf8')).lines
}

const water = lines('cauces')
const works = lines('obras')
const paths = network(structuredClone([...water, ...works]))
const main = paths.filter((line) => line.role === 'main')
const [upper, lower] = main

function contains({ points }, section) {
  return points.some(
    ([x, y], i) =>
      x === section[0][0] &&
      y === section[0][1] &&
      isDeepStrictEqual(points.slice(i, i + section.length), section),
  )
}

// Quitar únicamente el nodo compartido. Un hueco, aunque sea corto, es un error.
function chain(parts) {
  const points = [...parts[0].points]
  for (const line of parts.slice(1)) {
    assert.deepEqual(points.at(-1), line.points[0], line.id)
    points.push(...line.points.slice(1))
  }
  return points
}

test('Los nueve pasos cortos del Mapocho conservan sus vértices y sentido', () => {
  const crossings = water.filter((line) => line.role === 'covered')
  assert.deepEqual(
    crossings.map((line) => line.way),
    [
      1476125956, 1476125958, 1476125960, 1476125962, 1476125964, 1475158182,
      1475158184, 1475158186, 313857378,
    ],
  )
  for (const crossing of crossings) {
    const i = water.indexOf(crossing)
    const before = water[i - 1]
    const after = water[i + 1]
    const section = [before.points.at(-2), ...crossing.points, after.points[1]]
    const matches = paths.filter((line) => contains(line, section))
    assert.equal(matches.length, 1, crossing.id)
    assert.equal(matches[0].role, before.role, crossing.id)
    assert.equal(matches[0].wavesOnly, false, crossing.id)
    // Sin el paso cartografiado, los dos extremos deben quedar separados.
    const gap = network([before, after])
    assert.equal(gap.length, 2, crossing.id)
    assert.deepEqual(gap[0].points.at(-1), crossing.points[0], crossing.id)
    assert.deepEqual(gap[1].points[0], crossing.points.at(-1), crossing.id)
  }
})

test('Pérez Caldera deja un cauce por lado y solo una guía entre las ventanas', () => {
  // Planilla 3.3, PuntosMonitoreo, filas 14 y 17.
  assert.deepEqual(portals, [
    [-70.34100033830578, -33.19804043465889],
    [-70.34626766725074, -33.227231808562294],
  ])
  assert.equal(main.length, 2)
  assert(main.every((line) => !line.wavesOnly))
  assert.deepEqual(upper.points[0], water[0].points[0])
  assert.deepEqual(upper.points.at(-1), portals[0])
  assert.deepEqual(lower.points[0], portals[1])
  const guides = paths.filter((line) => line.role === 'tunnel')
  assert.equal(guides.length, 1)
  assert.deepEqual(guides[0].points, portals)
  assert.equal(guides[0].wavesOnly, true)
  const unknown = water.find((line) => line.role === 'uncertain')
  assert.equal(unknown.points.length, 80)
  const shown = new Set(paths.flatMap((line) => line.points.map(String)))
  assert(unknown.points.every((point) => !shown.has(String(point))))
})

test('Cada afluente desemboca en un nodo con salida y el Mapocho sigue al oeste de San Enrique', () => {
  const branches = paths.filter((line) => line.role === 'tributary')
  assert.deepEqual(branches.map((line) => line.course).sort(), [
    'molina',
    'plomo',
    'san-francisco',
    'yerba-loca',
  ])
  const creek = paths.find((line) => line.role === 'disputada')
  for (const branch of [...branches, creek]) {
    const mouth = branch.points.at(-1)
    const outlets = main.flatMap(({ points }) =>
      points.filter(
        (p, i) => i > 0 && i < points.length - 1 && isDeepStrictEqual(p, mouth),
      ),
    )
    assert.equal(outlets.length, 1, branch.course)
  }
  const west = water.find((line) => line.westOfSanEnrique)
  assert.equal(west.id, 'mapocho-313436483-233')
  assert(contains(lower, west.points))
  assert(lower.points.at(-1)[0] < west.points[0][0])
})

function side(a, b, p) {
  return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
}

// La prueba también cuenta contactos en los extremos y solapes colineales.
function intersects(a, b, c, d) {
  for (const i of [0, 1]) {
    if (
      Math.max(a[i], b[i]) < Math.min(c[i], d[i]) ||
      Math.max(c[i], d[i]) < Math.min(a[i], b[i])
    )
      return false
  }
  return (
    side(a, b, c) * side(a, b, d) <= 0 && side(c, d, a) * side(c, d, b) <= 0
  )
}

test('La Disputada llega a Dolores en J y la conducción termina antes de tocar los cauces', () => {
  // Anexos 2 y 3, tablas 1. E 375364, N 6328347, WGS 84, huso 19 sur.
  assert.deepEqual(junction, [-70.33682591596218, -33.17652907671141])
  const dolores = water.find((line) => line.id === 'dolores-1476125963-0')
  assert(contains(upper, [dolores.points[1], junction, dolores.points[2]]))
  const creek = paths.find((line) => line.role === 'disputada')
  assert.deepEqual(creek.points.at(-1), junction)
  const pipe = paths.find((line) => line.role === 'conduccion')
  assert.equal(pipe.points.length, 187)
  assert.deepEqual(
    pipe.points,
    works.find((line) => line.role === 'conduccion').points,
  )
  const [lon, lat] = pipe.points.at(-1)
  const rad = Math.PI / 180
  const meters =
    6371000 *
    rad *
    Math.hypot((lon - junction[0]) * Math.cos(lat * rad), lat - junction[1])
  assert(meters > 3 && meters < 4)
  for (const line of paths) {
    if (line === pipe || line.role === 'tunnel') continue
    for (let i = 1; i < pipe.points.length; i++) {
      const crossing = line.points.findIndex(
        (p, j, points) =>
          j > 0 &&
          intersects(pipe.points[i - 1], pipe.points[i], points[j - 1], p),
      )
      assert.equal(crossing, -1, `Conducción ${i} y ${line.course}`)
    }
  }
})

test('Los otros nueve ríos conservan su red completa, incluidos cuatro pasos de Blanco y Loa', () => {
  const crossings = []
  for (const id of [
    'aconcagua',
    'blanco',
    'choapa',
    'cruces',
    'damas',
    'estrecho',
    'la-ligua',
    'loa',
    'maipo',
  ]) {
    const source = lines(id + '-cauces')
    const result = network(structuredClone(source))
    assert.deepEqual(chain(result), chain(source), id)
    for (const line of source.filter((part) => part.role === 'covered')) {
      crossings.push(line.id)
      assert(
        result.some((part) => contains(part, line.points)),
        line.id,
      )
    }
  }
  assert.deepEqual(crossings, [
    'blanco-1264089504-0',
    'blanco-1264089506-0',
    'loa-473371846-0',
    'loa-23012010-0',
  ])
})
