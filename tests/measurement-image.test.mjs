import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import colina from '../src/explorer/data/colina-2019.json' with { type: 'json' }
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
const { riverImage } = await vite.ssrLoadModule('/src/riverImage.ts')
const { riverReport } = await vite.ssrLoadModule('/src/riverReport.ts')
const { findingImage } = await vite.ssrLoadModule('/src/aportes/imagen.ts')
const { frequencySummary } = await vite.ssrLoadModule('/src/aportes/resumen.ts')
const { colinaImage } = await vite.ssrLoadModule('/src/aportes/colinaImage.ts')
const studies = catalog(snapshot)
const display = (study, metal, site) =>
  selectData(studies, { study, metal, site, period: 'todo' }).display

// Registrar lo que el generador envía al lienzo sin instalar un navegador
// ni fijar los colores concretos de los temas en las pruebas de datos.
const calls = []
const pictures = []
const context = {
  drawImage(img, ...bounds) {
    pictures.push([img.src, ...bounds])
  },
  measureText: (s) => ({ width: s.length * 18 }),
  fillText(text, x, y) {
    calls.push({ text, x, y, color: this.fillStyle })
  },
  createLinearGradient: () => ({ addColorStop() {} }),
}
for (const operation of [
  'save',
  'restore',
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
globalThis.Image = class {
  naturalWidth = 960
  naturalHeight = 600
  async decode() {}
}
globalThis.document = {
  documentElement: { classList: { contains: () => false } },
  fonts: { load: async () => [] },
  createElement() {
    calls.length = pictures.length = 0
    return {
      getContext: () => context,
      toBlob: (done, type) => done(new Blob([], { type })),
    }
  },
}
after(() => {
  delete globalThis.Image
  delete globalThis.document
  delete globalThis.getComputedStyle
})

function checkFrame(source) {
  assert(
    pictures.some(
      ([src, x, y, w, h]) =>
        src.startsWith('data:image/svg+xml,') &&
        decodeURIComponent(src).includes('fill:--logo-fill;color:--logo-ink') &&
        x === 58 &&
        y === 44 &&
        w === 70 &&
        h === 70,
    ),
  )
  const { text, x, y } = calls[0]
  assert.deepEqual([text, x, y], ['alertasanitaria.cl', 142, 79])
  const tag = calls.filter((c) => c.x === 1018 && c.y < 114)
  assert(tag.length === 1 || tag.length === 2)
  assert.equal((tag[0].y + tag.at(-1).y) / 2, 79)
  assert(tag.every((c) => c.color === '--highlight'))
  const labels = calls.map((c) => c.text).join(' ')
  assert.equal(labels.match(/alertasanitaria\.cl/gi)?.length, 1)
  assert.doesNotMatch(
    labels,
    /Alerta Sanitaria|Foto adaptada|CC BY|https?:|vista=/i,
  )
  const footer = calls.filter((c) => c.y > 1235)
  assert(footer.length >= 1 && footer.length <= 2)
  assert(footer.every((c) => c.x === 62 && c.y < 1310))
  assert(
    footer
      .map((c) => c.text)
      .join(' ')
      .includes(source),
    source,
  )
}

test('Inicio y aportes reservan el pie para la fuente de la información', async () => {
  const report = riverReport('RM-LA', snapshot)
  await riverImage(report, 'https://alertasanitaria.cl/')
  checkFrame('CEA · SMA · MP-016-2026 · Riego NCh 1333')
  assert(calls.some((c) => c.text.includes(report.result.measured)))
  await findingImage(frequencySummary, '/aportes-ciudadanos')
  checkFrame(frequencySummary.referencia)
  await colinaImage(colina, { second: 125, flow: false })
  checkFrame('Presentación 50, lámina 10')
  await caseImage(cases[0])
  checkFrame(cases[0].hitos[0].fuente)
})

async function draw(d) {
  const labels = measurementSummary(d)
  await measurementImage(d, labels)
  checkFrame(d.selected.source)
  assert(calls.some(({ text }) => text === labels.norm))
  return labels
}
function check(text, tone) {
  assert(
    calls.some((c) => c.text === text && c.color === '--reading-' + tone),
    text + ' · ' + tone,
  )
}

test('La turbiedad del informe 423 conserva la discrepancia al compartir', async () => {
  const d = display('laboratorio', 'turb', 'RM-LA')
  assert.equal(d.selected.day, '2026-12-17')
  assert.equal(d.selected.raw, '8646,0')
  const labels = await draw(d)
  assert.match(labels.text, /La DGA y el Minsal difieren/)
  assert(calls.some((c) => c.text === 'La DGA y el Minsal difieren'))
})

test('La ronda sin hora mantiene el turno en el PNG y el enlace de riego', async () => {
  const d = selectData(studies, {
    study: 'anam',
    metal: 'mn',
    site: 'Bocatoma Las Mercedes',
    day: '2026-12-25',
    sample: 'C39 · Tarde',
    period: 'todo',
  }).display
  const labels = await draw(d)
  check('0,230 mg/L', 'high')
  assert.match(labels.text, /Tarde sin hora publicada.*0,230 mg.L.*C39/)
  assert.match(labels.norm, /riego.*0,20 mg.L/)
  assert.match(calls.find((c) => c.y === 209).text, /TARDE · SIN HORA/)
  const ticks = calls.filter((c) => c.y === 1029)
  assert.deepEqual(
    ticks.map((c) => c.text),
    ['25 · 05:40', '25 · Tarde', '26 · Mañana', '26 · 17:00'],
  )
  assert(ticks.slice(1).every((tick, i) => tick.x > ticks[i].x))
  const copper = await draw(display('anam', 'cux', 'Bocatoma Las Mercedes'))
  assert.match(copper.parameter, /Fracción sin informar/)
  assert.equal(copper.norm, 'Sin límite aplicado')
  await draw(display('siss', 'mnx'))
  check('0,582 mg/L', 'ok')
  const preliminary = await draw(display('dga', 'mn', 'RM-LA'))
  check('1,370 mg/L', 'high')
  assert.match(
    preliminary.text,
    /Preliminar.*14:28 h.*1,370.*Muestra 4.*439\/26/,
  )
})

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

test('La imagen y el texto de San Enrique distinguen dos lecturas de igual valor', async () => {
  for (const [day, time] of [
    ['2026-12-25', '19:00'],
    ['2026-12-26', '07:00'],
  ]) {
    const d = selectData(studies, {
      study: 'siss',
      day,
      time,
      period: 'todo',
    }).display
    const labels = await draw(d)
    check('0,601 mg/L', 'high')
    assert(labels.text.includes(day.slice(-2) + ' dic 2026'))
    assert(labels.text.includes(time + ' h'))
    assert(
      calls.some(
        (c) =>
          c.text.includes(day.slice(-2) + ' DIC 2026') && c.text.includes(time),
      ),
    )
    assert(calls.some((c) => c.text === 'Lecturas puntuales · Hora de Chile'))
  }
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
    checkFrame('Fila ' + fila)
    if (caso === 'cruces')
      assert.match(calls.map((c) => c.text).join(' '), /ras de suelo.*crudas/)
  }
})

test('Cada día conserva su estado en la portada, el gráfico y la imagen compartida', async () => {
  const { coverShape, markShape } = await vite.ssrLoadModule(
    '/src/readingMarks.ts',
  )
  const { readingMark } = await vite.ssrLoadModule('/src/explorer/verdict.ts')
  const cut = {
    ...snapshot,
    batches: snapshot.batches.filter((b) => b.day <= '2026-12-23'),
  }
  const report = riverReport('RM-LA', cut, 'cd')
  const { week } = report.result
  assert(week.every((p) => coverShape(p.mark) === 'circle'))
  assert.deepEqual(
    week.map((p) => markShape(p.mark)),
    ['circle', 'circle', 'diamond', 'diamond', 'circle', 'circle', 'circle'],
  )
  const d = display('sma', 'cd', 'RM-LA')
  for (const p of week) {
    const sample = d.primary.points.find((row) => row.day === p.day)
    assert.deepEqual(readingMark(d, sample), p.mark)
  }
  await riverImage(report, 'https://alertasanitaria.cl/?metal=cd')
  for (const p of week) check(p.label, p.mark.tone)
  const hasLegend = (label) => calls.some((c) => c.text === label)
  assert(!hasLegend('Sobre el límite') && !hasLegend('Bajo el límite'))
  await draw(d)
  assert(hasLegend('Sobre el límite') && hasLegend('Bajo el límite'))
  const dissolved = riverReport('RM-LA', cut, 'mnd').result
  assert(dissolved.week.every((p) => markShape(p.mark) === 'open'))
  assert.deepEqual(dissolved.limits, [])
  const bound = riverReport('RM-LA', cut, 'mo').result.week.find(
    (p) => p.day === '2026-12-20',
  )
  assert.equal(bound.top, null)
  assert.equal(coverShape(bound.mark), 'open')
  assert.equal(markShape(bound.mark), 'down')
  assert.equal(bound.mark.tone, 'ok')
  assert(Number.isFinite(bound.boundary))
})
