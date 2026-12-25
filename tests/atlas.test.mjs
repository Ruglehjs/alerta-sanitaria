import assert from 'node:assert/strict'
import test from 'node:test'
import { gauges } from '../src/geo.ts'
import cases from '../src/rios/casos.json' with { type: 'json' }
import stations from '../src/rios/estaciones.json' with { type: 'json' }
import {
  around,
  clamp,
  constrain,
  course,
  fit,
  interpolate,
  labels,
  maxZoom,
  minZoom,
  overview,
  project,
  ruler,
  scale,
} from '../src/rios/atlas/camera.ts'

const ids = ['mapocho', ...cases.map((c) => c.id)]
const sizes = [
  { width: 292, height: 450 },
  { width: 354, height: 523 },
  { width: 374, height: 707 },
  { width: 597, height: 621 },
]

function paths(id) {
  return course(id)
    .d.slice(1)
    .split('M')
    .map((part) => part.split(' ').map((pair) => pair.split(',').map(Number)))
}

test('Cada ficha tiene un cauce orientado y las uniones conservan el mismo nodo', () => {
  for (const id of ids) {
    const parts = paths(id)
    const points = parts.flat()
    assert.equal(parts.length, id === 'maipo' ? 2 : 1)
    assert(points[0][0] > points.at(-1)[0], id)
    const xs = points.map(([x]) => x)
    const ys = points.map(([, y]) => y)
    assert.deepEqual(course(id).bounds, [
      Math.min(...xs),
      Math.min(...ys),
      Math.max(...xs),
      Math.max(...ys),
    ])
  }
  assert.deepEqual(paths('blanco')[0].at(-1), paths('aconcagua')[0][0])
  assert(
    paths('maipo')[1].some(([x, y]) => {
      const [a, b] = paths('mapocho')[0].at(-1)
      return a === x && b === y
    }),
  )
  assert.equal(course('desconocido'), undefined)
})

// Usa la proyección del mapa de regiones y mide la distancia al segmento más
// cercano de cada vía. Un vacío entre dos vías no es un segmento del río.
function distance(id, lon, lat) {
  const x = 75 + (lon + 71.066110806) * 12.939207505
  const y = 315 - (lat + 36.712546211) * 16.140824623
  let min = Infinity
  for (const path of paths(id)) {
    for (let i = 1; i < path.length; i++) {
      const [a, b] = path[i - 1]
      const dx = path[i][0] - a
      const dy = path[i][1] - b
      const u = clamp(((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy), 0, 1)
      min = Math.min(min, Math.hypot(x - a - u * dx, y - b - u * dy))
    }
  }
  return min
}

test('Los tramos pasan cerca de las estaciones de la DGA y de Los Almendros', () => {
  for (const s of stations.filter((s) => s.fecha === '2026-09-25')) {
    const d = distance(s.caso, s.longitud, s.latitud)
    assert(d < (s.caso === 'blanco' ? 0.15 : 0.05), s.nombre)
  }
  assert(distance('mapocho', ...gauges['RM-LA']) < 0.01)
})

test('Los rótulos iniciales se separan y cada región cabe al acercarse', () => {
  for (const size of sizes) {
    const tags = labels(ids, size, overview)
    assert.equal(tags.length, ids.length)
    for (const a of tags) {
      assert(a.y >= 80 && a.y <= size.height - 80)
      for (const b of tags)
        if (a !== b && a.left === b.left) assert(Math.abs(a.y - b.y) >= 44)
    }
    for (const group of [
      ...ids.map((id) => [id]),
      cases.filter((c) => c.region === 'Valparaíso').map((c) => c.id),
    ]) {
      const view = fit(size, group)
      assert.equal(labels(group, size, view).length, group.length)
      for (const id of group) {
        const [x, y, r, b] = course(id).bounds
        const a = project(size, view, { x, y })
        const z = project(size, view, { x: r, y: b })
        assert(a.x > 0 && a.y > 0 && z.x < size.width && z.y < size.height, id)
      }
    }
  }
})

test('El zoom se ancla al puntero y el destino sigue visible hasta el último cuadro', () => {
  for (const size of sizes) {
    const p = { x: 83, y: 238 }
    const cursor = project(size, overview, p)
    const enlarged = around(size, overview, 3, cursor)
    const fixed = project(size, enlarged, p)
    assert(Math.hypot(cursor.x - fixed.x, cursor.y - fixed.y) < 1e-6)
    for (const id of ids) {
      const to = fit(size, [id], true)
      for (const t of [0, 0.1, 0.4, 0.6, 0.9, 1]) {
        const view = interpolate(overview, to, t)
        const { x, y } = project(size, view, to)
        assert(x > 0 && x < size.width && y > 0 && y < size.height, id)
        assert(ruler(scale(size, view), view.y).width <= 95)
      }
      assert.deepEqual(interpolate(overview, to, 1), to)
    }
    assert.equal(constrain({ ...overview, zoom: 0 }).zoom, minZoom)
    assert.equal(constrain({ ...overview, zoom: 1e3 }).zoom, maxZoom)
    assert.deepEqual(fit(size, ['sin-cauce']), overview)
  }
})

test('Al cambiar de extremo o volver, la cámara recorre la misma ruta sin sobrepasar el destino', () => {
  const size = sizes[1]
  const north = fit(size, ['loa'])
  const south = fit(size, ['damas'])
  const middle = interpolate(north, south, 0.5)
  assert(middle.zoom < Math.min(north.zoom, south.zoom))
  for (const end of [south, overview]) {
    for (const t of [0.125, 0.25, 0.5, 0.75, 0.875]) {
      const camera = interpolate(north, end, t)
      assert(camera.y >= north.y && camera.y <= end.y)
      const reverse = interpolate(end, north, 1 - t)
      assert(Math.hypot(camera.x - reverse.x, camera.y - reverse.y) < 1e-6)
    }
  }
})
