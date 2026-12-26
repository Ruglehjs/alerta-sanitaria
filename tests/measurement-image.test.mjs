import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import snapshot from '../public/data/snapshot.json' with { type: 'json' }
import cases from '../src/rios/casos.json' with { type: 'json' }
import samples from '../src/rios/muestras.json' with { type: 'json' }
import { testVite } from './vite.mjs'

const vite = await testVite()
const { catalog } = await vite.ssrLoadModule('/src/explorer/catalog.ts')
const { selectData } = await vite.ssrLoadModule('/src/explorer/model.ts')
const { measurementImage } = await vite.ssrLoadModule('/src/explorer/image.ts')
const { measurementSummary } = await vite.ssrLoadModule(
  '/src/explorer/Export.tsx',
)
const { caseImage } = await vite.ssrLoadModule('/src/rios/image.ts')
const studies = catalog(snapshot)
const display = (study, metal, site) =>
  selectData(studies, { study, metal, site, period: 'todo' }).display

// Registrar lo que el generador envía al lienzo sin instalar un navegador
// ni fijar los colores concretos de los temas en las pruebas de datos.
const calls = []
const context = {
  measureText: (s) => ({ width: s.length * 18 }),
  fillText(text, x, y) {
    calls.push({ text, y, color: this.fillStyle })
  },
  createLinearGradient: () => ({ addColorStop() {} }),
}
for (const operation of [
  'beginPath',
  'closePath',
  'moveTo',
  'lineTo',
  'setLineDash',
  'arc',
  'stroke',
  'fill',
  'fillRect',
])
  context[operation] = () => {}
globalThis.getComputedStyle = () => ({ getPropertyValue: (name) => name })
globalThis.document = {
  fonts: { load: async () => [] },
  createElement() {
    calls.length = 0
    return {
      getContext: () => context,
      toBlob: (done, type) => done(new Blob([], { type })),
    }
  },
}
after(() => {
  delete globalThis.document
  delete globalThis.getComputedStyle
})

async function draw(d) {
  const labels = measurementSummary(d)
  await measurementImage(d, { ...labels, host: 'alertasanitaria.cl' })
  assert(calls.some(({ text }) => text === labels.norm))
  return labels
}
function check(text, tone) {
  assert(
    calls.some((c) => c.text === text && c.color === '--reading-' + tone),
    text + ' · ' + tone,
  )
}

test('La imagen del explorador distingue cifras exactas, cotas y fracciones', async () => {
  const d = display('sma', 'mn', 'RM-LA')
  d.reference = { ...d.reference, value: 0.001 }
  for (const [raw, value, limit, tone] of [
    ['0,0012', 0.0012, null, 'high'],
    ['0,001', 0.001, null, 'ok'],
    ['<0,001', null, 0.001, 'ok'],
    ['<0,002', null, 0.002, 'unknown'],
  ]) {
    const s = await draw({
      ...d,
      selected: { ...d.selected, raw, value, limit },
    })
    check(raw + ' mg/L', tone)
    assert.match(s.norm, /0,001 mg\/L/)
    assert(s.text.includes(s.norm))
    if (limit) {
      assert.match(s.text, /Valor exacto desconocido/)
      const title = tone === 'unknown' ? 'Sin conclusión' : 'Bajo el límite'
      assert(s.text.includes(title))
      const caption = calls.find((c) => c.y === 619).text
      assert(caption.includes(title))
      assert.doesNotMatch(caption, /×/)
    }
  }
  const dissolved = display('sma', 'mnd', 'RM-LA')
  await draw(dissolved)
  check(dissolved.selected.raw + ' mg/L', 'unknown')
})

test('La imagen de San Enrique identifica la toma y un exceso menor a medio punto porcentual', async () => {
  const intake = selectData(studies, {
    study: 'siss',
    day: '2026-12-26',
    time: '07:00',
    period: 'todo',
  }).display
  const labels = await draw(intake)
  check('0,601 mg/L', 'high')
  assert.match(labels.norm, /captación.*0,60 mg\/L/)
  assert.equal(
    calls.find((c) => c.y === 619).text,
    'Sobre el límite de captación',
  )
})

test('El pH se comparte con ambos extremos, sin mg/L ni múltiplos', async () => {
  const d = display('anam', 'ph', 'Mallarauco')
  for (const [value, tone] of [
    [5.05, 'high'],
    [5.5, 'ok'],
    [9, 'ok'],
    [9.1, 'high'],
  ]) {
    const raw = value.toLocaleString('es-CL')
    const s = await draw({
      ...d,
      selected: { ...d.selected, raw, value, limit: null },
    })
    check(raw, tone)
    assert.match(s.text, /Rango 5,5 a 9,0.*Riego/)
    assert.doesNotMatch(s.text, /Sin límite|mg\/L|×/)
    assert.match(calls.find((c) => c.y === 619).text, /rango de riego/)
  }
})

test('La figura y las columnas de comparación califican cada laboratorio por separado', async () => {
  const d = display('maipo', 'cux', 'M3')
  await draw(d)
  check('0,764', 'high')
  check('0,098', 'ok')
  const other = display('maipo', 'cux', 'M1')
  await draw({ ...d, secondary: other.primary })
  check('0,764 mg/L', 'high')
  check('0,098 mg/L', 'ok')
  const stamps = calls.filter((c) => c.text.endsWith('  ·  '))
  assert.equal(stamps.length, 4)
  assert(stamps.every((c) => c.color === '--ink'))
})

test('Cada ficha regional conserva indicador, unidad y signo al compartir', async () => {
  for (const [caso, fila, text, tone] of [
    ['estrecho', 232, '5,05', 'high'],
    ['la-ligua', 1484868, '438,7 mg/L', 'high'],
    ['damas', 1541100, '0,283 mg/L', 'ok'],
    ['damas', 1541103, '<0,001 mg/L', 'ok'],
    ['damas', 1541104, '<0,007 mg/L', 'unknown'],
    ['cruces', 323, '<1,8 NMP/100 mL', 'ok'],
  ]) {
    const r = samples.find(
      (s) =>
        s.caso === caso &&
        s.fila === fila &&
        (caso !== 'cruces' || s.fecha === '2026-09-01'),
    )
    assert(r)
    await caseImage(
      cases.find((c) => c.id === caso),
      r,
    )
    check(text, tone)
    if (caso === 'cruces')
      assert.match(calls.map((c) => c.text).join(' '), /ras de suelo.*crudas/)
  }
})
