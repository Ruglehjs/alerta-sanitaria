import assert from 'node:assert/strict'
import test from 'node:test'
import snapshot from '../public/data/snapshot.json' with { type: 'json' }
import samples from '../src/rios/muestras.json' with { type: 'json' }
import { testVite } from './vite.mjs'

const vite = await testVite()
const { buildInsights } = await vite.ssrLoadModule('/src/datos/hallazgos.ts')
const { posterFor, posterText } = await vite.ssrLoadModule(
  '/src/datos/lamina.ts',
)
const items = buildInsights(snapshot, samples)
const get = (id) => items.find((item) => item.id === id)

test('Cada hallazgo tiene una lámina breve, una figura y su equivalente en texto', () => {
  for (const item of items) {
    const poster = posterFor(item)
    assert(poster?.tag && poster.source && poster.note, item.id)
    assert(poster.figure.rows.length >= 2, item.id)
    const { text, imageAlt } = posterText(item)
    for (const field of [
      item.place,
      item.date,
      ...(poster.caption ? [poster.metric ?? item.metric] : []),
      poster.note,
      poster.source,
    ]) {
      assert(text.includes(field), item.id + ' · ' + field)
      assert(imageAlt.includes(field))
    }
    for (const [label, value] of poster.figure.rows) {
      assert(imageAlt.includes(label) && imageAlt.includes(value), item.id)
    }
    assert(text.length < 360, item.id + ' · ' + text.length)
    assert(!text.includes(item.summary))
    assert(!imageAlt.includes('undefined'))
  }
})

test('Las magnitudes y referencias de riego se conservan sin calcularlas desde una etiqueta', () => {
  for (const item of items) {
    const { figure } = posterFor(item)
    if (item.chart.kind === 'deadline') assert.deepEqual(figure, item.chart)
    if (item.chart.kind !== 'bars') continue
    assert.deepEqual(
      figure.rows.map(([, value, amount]) => [value, amount]),
      item.chart.rows.map(([, value, amount]) => [value, amount]),
    )
    assert.equal(figure.limit?.value, item.chart.limit?.value)
    if (figure.limit)
      assert(posterText(item).imageAlt.includes(figure.limit.label))
  }
  assert.match(
    posterText(get('cobre-maipo')).imageAlt,
    /PUCV · 0,764 mg\/L · Sobre el límite[\s\S]*UPLA · 0,098 mg\/L · Bajo el límite/,
  )
  assert.match(
    posterText(get('sulfato-canales')).imageAlt,
    /Las Mercedes · bajo[\s\S]*Esperanza Bajo · sobre[\s\S]*Mallarauco · sobre[\s\S]*Lo Aguirre · bajo/,
  )
  assert.doesNotMatch(
    posterText(get('horas-las-mercedes')).imageAlt,
    /límite de riego/i,
  )
})

test('Las marcas cuentan cambios, tomas o meses. No convierten una discrepancia en una serie', () => {
  for (const [id, up, total] of [
    ['molibdeno-17-puntos', 16, 17],
    ['cobre-cinco-puntos', 3, 5],
  ]) {
    const { figure } = posterFor(get(id))
    assert.equal(figure.kind, 'changes')
    assert.deepEqual([figure.up, figure.total], [up, total])
  }
  for (const id of ['dos-metales', 'arsenico-loa']) {
    const item = get(id)
    assert.equal(posterFor(item).figure.total, item.records.rows.length)
    assert.equal(
      posterFor({ ...item, chart: { ...item.chart, marked: 1 } }),
      undefined,
    )
  }
  const months = posterFor(get('reportes-tres-valles')).figure
  assert.equal(months.kind, 'months')
  assert.equal(
    months.rows.reduce((sum, row) => sum + row[2], 0),
    14,
  )
  const oxygen = get('oxigeno-rio-cruces')
  assert.equal(posterFor(oxygen).figure.kind, 'oxygen')
  assert.match(
    posterText(oxygen).imageAlt,
    /Acta de terreno · E0 · 11,3 mg\/L[\s\S]*Saturación · 88,5 %[\s\S]*Planilla de E0 · En revisión · 88,5 mg\/L/,
  )
  assert.match(posterText(get('aviso-los-bronces')).text, /Cargo en trámite/)
  assert.match(posterText(get('derrame-rio-cruces')).text, /no se probó/)
})

test('Las dos mediciones de M3 y los períodos del cadmio se entienden fuera del sitio', () => {
  const maipo = posterText(get('cobre-maipo'))
  assert.doesNotMatch(maipo.text, /7,8 veces/)
  assert.match(maipo.text, /0,764 mg\/L · Sobre el límite/)
  assert.match(maipo.text, /0,098 mg\/L · Bajo el límite/)
  assert.match(maipo.text, /Límite para riego · 0,20 mg\/L/)
  assert.match(maipo.text, /preliminares/)
  const cadmium = posterText(get('maximo-cadmio'))
  assert.match(cadmium.text, /0,00429 mg\/L[\s\S]*Esperanza Bajo/)
  assert.match(cadmium.text, /Resumen de ACHIPIA · 29 %/)
  assert.match(cadmium.text, /Máximo de las 19 tomas · 42,9 %/)
  assert.match(cadmium.text, /últimas 7 tomas/)
  assert.match(cadmium.text, /0,010 mg\/L para riego/)
})

test('Si falta la figura, el texto del enlace sigue disponible y no mezcla fichas', () => {
  for (const item of items) {
    const partial = { ...item, chart: { ...item.chart, rows: [] } }
    assert.equal(posterFor(partial), undefined)
    assert(posterText(partial).text.includes(item.title))
  }
  const next = { ...get('oxigeno-rio-cruces'), records: undefined }
  assert.equal(posterFor(next), undefined)
  assert(posterText(next).text.includes(next.title))
  assert(posterText(next).text.includes(next.scope))
})
