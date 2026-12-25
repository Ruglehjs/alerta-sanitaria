import assert from 'node:assert/strict'
import test from 'node:test'
import stations from '../src/rios/estaciones.json' with { type: 'json' }
import cases from '../src/rios/casos.json' with { type: 'json' }

const inventory = stations.filter((s) => s.fecha === '2026-09-25')

test('El inventario de septiembre distingue el cauce de la cuenca', () => {
  assert.equal(inventory.length, 40)
  assert.equal(new Set(inventory.map((s) => s.codigo)).size, 40)
  const ids = new Set(cases.map((c) => c.id))
  for (const s of inventory) {
    assert(ids.has(s.caso))
    assert.match(s.codigo, /^\d{8}$/)
    assert.match(s.url, /\/Informe-Nacional-25\.09\.2026\.xlsx$/)
    assert(s.latitud < -17 && s.latitud > -56)
    assert(s.longitud < -66 && s.longitud > -75)
    const name = s.caso === 'la-ligua' ? 'LIGUA' : s.caso.toUpperCase()
    assert(s.nombre.startsWith('RIO ' + name + ' '), s.nombre)
  }
  assert(!inventory.some((s) => s.caso === 'estrecho'))
  assert(!inventory.some((s) => [505, 517].includes(s.fila)))
})

test('El Maipo incluye solo estaciones de calidad del río en la hoja Nacional', () => {
  const maipo = inventory.filter((s) => s.caso === 'maipo')
  assert(maipo.every((s) => s.cuenca === 'RIO MAIPO' && s.rio === 'Río Maipo'))
  assert.deepEqual(
    maipo.map((s) => [s.fila, s.codigo]),
    [
      [1206, '05701002'],
      [1231, '05704008'],
      [1235, '05704012'],
      [1236, '05704014'],
      [1254, '05710001'],
      [1256, '05710009'],
      [1257, '05710011'],
      [1258, '05710012'],
      [1312, '05717005'],
      [1453, '05740010'],
      [1520, '05748001'],
    ],
  )
})
