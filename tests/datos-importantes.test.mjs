import { strict as assert } from 'node:assert'
import test from 'node:test'
import snapshot from '../public/data/snapshot.json' with { type: 'json' }
import samples from '../src/rios/muestras.json' with { type: 'json' }
import cases from '../src/rios/casos.json' with { type: 'json' }
import { testVite } from './vite.mjs'

const vite = await testVite()
const { buildInsights } = await vite.ssrLoadModule('/src/datos/hallazgos.ts')
const { selectInsight, insightPath } = await vite.ssrLoadModule(
  '/src/datos/model.ts',
)
const { riverContext, route, scopedPath } =
  await vite.ssrLoadModule('/src/navigation.ts')
const insights = buildInsights(snapshot, samples)
const get = (id) => insights.find((item) => item.id === id)
const path = '/datos-importantes'

test('La selección revisada identifica cada río, la fuente y el alcance de cada afirmación', () => {
  assert.equal(insights.length, 20)
  assert.equal(new Set(insights.map((item) => item.id)).size, insights.length)
  assert.deepEqual(
    new Set(insights.map((item) => item.river)),
    new Set(['mapocho', ...cases.map((c) => c.id)]),
  )
  for (const item of insights) {
    assert.match(item.id, /^[a-z0-9-]+$/)
    assert(
      item.place &&
        item.date &&
        item.status &&
        item.scope &&
        item.method &&
        item.summary,
    )
    assert(item.sources.length && item.chart.rows.length)
    for (const source of item.sources) {
      assert.equal(new URL(source.url).protocol, 'https:')
      assert(source.locator && source.title)
    }
    if (item.records)
      for (const row of item.records.rows) {
        assert.equal(row.length, item.records.columns.length)
        assert(row.every((s) => typeof s === 'string' && s.length > 0))
      }
    if (item.chart.kind === 'bars')
      assert(item.chart.rows.every((r) => r[2] > 0))
  }
})

test('El enlace, el índice y el selector común llevan a la misma cuenca', () => {
  assert.equal(route(path).page, 'datos-importantes')
  for (const [index, item] of insights.entries()) {
    const url = insightPath(item.id, true)
    const search = url.split('?')[1]
    assert.deepEqual(selectInsight(insights, search), {
      index,
      missing: false,
      sources: true,
      table: false,
    })
    assert.equal(riverContext({ path, insights, search }).id, item.river)
    const scoped = scopedPath(item.river, 'datos-importantes')
    assert.equal(
      riverContext({ path, insights, search: scoped.split('?')[1] }).id,
      item.river,
    )
  }
  assert(
    selectInsight(insights, 'hallazgo=molibdeno-17-puntos&vista=tabla').table,
  )
  assert(selectInsight(insights, 'hallazgo=retirado&vista=fuentes').missing)
  assert(!selectInsight(insights, 'hallazgo=retirado&vista=fuentes').sources)
})

test('Las horas distinguen el inicio de la descarga, el plazo, el aviso y las rectificaciones', () => {
  const notice = get('aviso-los-bronces')
  assert.equal(notice.chart.elapsed, 44 * 60 + 46)
  assert.equal(notice.chart.limit, 24 * 60)
  assert.equal(notice.metric, '20 h 46 min')
  assert.match(notice.scope, /25 de noviembre.*del 27/)
  assert.match(get('derrame-rio-cruces').scope, /No se probó/)
  assert.match(get('duracion-rebalse').metric, /70 min/)
  const canal = get('horas-las-mercedes')
  assert.equal(canal.metric, '23 h 50 min')
  assert.deepEqual(
    canal.chart.rows.map((row) => row[2]),
    [0.1255, 0.056, 0.0695],
  )
  assert.match(canal.summary, /44,6 %.*subió 24,1 %/)
  assert.equal(canal.chart.limit, undefined)
  assert.equal(get('sulfato-canales').chart.limit.value, 250)
  assert.equal(get('sulfato-canales').metric, '2 de 4')
  assert.deepEqual(
    get('cobre-maipo').chart.rows.map((r) => r[2]),
    [0.764, 0.098],
  )
})

test('La tabla del Maipo reproduce los 12 resultados del río sin contar el pozo', () => {
  const item = get('cobre-maipo')
  const { rows } = item.records
  assert.equal(rows.length, 6)
  assert.deepEqual(
    rows.map((r) => r.slice(0, 4)),
    [
      ['PO1/M1', 'LSA-PUCV', '0,205', '0,509'],
      ['PO1/M1', 'CEAM-UPLA', '0,541', '0,970'],
      ['PO3/M3', 'LSA-PUCV', '0,764', '0,741'],
      ['PO3/M3', 'CEAM-UPLA', '0,098', '1,080'],
      ['PO4/M4', 'LSA-PUCV', '0,378', '0,662'],
      ['PO4/M4', 'CEAM-UPLA', '0,282', '0,628'],
    ],
  )
  const over = (i) =>
    rows.filter((r) => Number(r[i].replace(',', '.')) > item.chart.limit.value)
  assert.equal(item.chart.limit.value, 0.2)
  assert.equal(over(2).length, 5)
  assert.equal(over(3).length, 6)
  const river = samples.filter(
    (r) => r.caso === 'maipo' && r.fecha === '2026-12-20',
  )
  assert.equal(river.length, 12)
  for (const [point, lab, cu, mn, date, method, source] of rows) {
    for (const [parametro, value] of [
      ['Cobre total', cu],
      ['Manganeso total', mn],
    ]) {
      const sample = river.find(
        (r) => r.muestra === point + ' · ' + lab && r.parametro === parametro,
      )
      assert.equal(sample.original, value)
      assert.equal(sample.fraccion, 'total')
      assert.equal(sample.metodo, method)
      assert.equal(sample.fecha, date)
      assert.equal(sample.hora, null)
      assert(source.endsWith(sample.url))
    }
  }
})

test('Cada par del Mapocho conserva hora, anexo, signo, celda y certificado', () => {
  const rows = get('molibdeno-17-puntos').records.rows
  assert.equal(rows.length, 34)
  assert.equal(new Set(rows.map((r) => r[4])).size, 34)
  assert.equal(new Set(rows.map((r) => r[0])).size, 17)
  assert.equal(rows.filter((r) => r[3] === '<0,00002').length, 16)
  const high = rows.filter((r) => Number(r[3].replace(',', '.')) > 0.01)
  assert.deepEqual(
    high.map((r) => r[0]),
    ['SF-PMS', 'RM-PSE'],
  )
  assert.deepEqual(high[1], [
    'RM-PSE',
    '2026-12-21',
    '10:56',
    '0,021',
    '73052-1/2026.0',
    'F219',
    '2071200009411',
    '2026-12-21',
    '8',
    'Acreditado',
  ])
  const cu = get('cobre-cinco-puntos')
  assert.equal(cu.metric, '3 de 5')
  assert.deepEqual(
    cu.chart.rows.map((r) => r[1]),
    [
      '8,12 → 12,1 mg/L',
      '9,19 → 11,25 mg/L',
      '7,85 → 8,03 mg/L',
      '3,37 → 3,32 mg/L',
      '4,05 → 3,98 mg/L',
    ],
  )
  assert.equal(get('dos-metales').records.rows.length, 75)
  assert.equal(get('arsenico-loa').records.rows.length, 19)
})

test('Las nuevas jornadas no mueven el corte y un dato faltante o bajo cuantificación no se inventa', () => {
  const changed = structuredClone(snapshot)
  changed.batches.push({ ...changed.batches.at(-1), day: '2026-12-24' })
  assert.deepEqual(buildInsights(changed, samples), insights)
  changed.batches.find((b) => b.day === '2026-12-13').samples[0].results.cu.op =
    '<'
  changed.batches.find((b) => b.day === '2026-12-21').samples.pop()
  const remaining = buildInsights(
    changed,
    samples.filter((r) => r.fila !== 1513827),
  )
  for (const id of [
    'cobre-cinco-puntos',
    'molibdeno-17-puntos',
    'dos-metales',
    'arsenico-loa',
  ])
    assert(!remaining.some((item) => item.id === id))
  assert(remaining.some((item) => item.id === 'aviso-los-bronces'))
  assert(
    buildInsights(undefined, []).some(
      (item) => item.id === 'derrame-rio-cruces',
    ),
  )
})

test('El máximo de cadmio usa las cinco rondas y conserva las dos cotas', () => {
  const item = get('maximo-cadmio')
  assert.equal(item.metric, '42,9 %')
  const { rows } = item.records
  assert.equal(rows.length, 19)
  assert.equal(rows.filter((row) => row[4] === '<0,00004').length, 2)
  const max = (list) =>
    Math.max(
      ...list
        .filter((row) => !row[4].startsWith('<'))
        .map((row) => Number(row[4].replace(',', '.'))),
    )
  assert.equal(max(rows), 0.00429)
  assert.equal(max(rows.slice(-7)), 0.00288)
  assert.deepEqual(rows.find((r) => r[4] === '0,00429').slice(0, 5), [
    'Esperanza Bajo',
    'EBA',
    '2026-12-22',
    '05:45',
    '0,00429',
  ])
  assert.equal(item.chart.limit.value, 100)
  const times = get('dos-metales').records.rows.filter((r) => r[2] !== r[3])
  assert.deepEqual(
    times.map((row) => row.slice(0, 4)),
    [
      ['RM-LA', '2026-12-17', '10:48', '10:26'],
      ['SF-VTO', '2026-12-19', '08:08', '08:25'],
    ],
  )
})
