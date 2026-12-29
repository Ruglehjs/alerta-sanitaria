import test from 'node:test'
import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import Ajv from 'ajv'
import addFormats from 'ajv-formats'
const file = (name) => readFileSync('public/' + name, 'utf8')
const json = (name) => JSON.parse(file(name + '.json'))
const snap = json('data/snapshot')
test('Valid snapshot, revision and CSV from the same review', () => {
  const ajv = new Ajv({ strict: true })
  addFormats(ajv)
  const valid = ajv.compile(json('data/schema'))
  assert(valid(snap), JSON.stringify(valid.errors))
  assert(!valid({ ...snap, foo: 'X' }))
  assert.equal(
    json('data/revision').version,
    createHash('sha256').update(file('data/snapshot.json')).digest('hex'),
  )
  assert.equal(
    file('data/mediciones.csv').trim().split('\n').length,
    snap.batches.length * 35 + 1,
  )
})
test('Every station has one confirmed reading per parameter and day', () => {
  const ids = new Set()
  let previous = ''
  for (const b of snap.batches) {
    assert(previous < b.day && b.day <= b.published)
    previous = b.day
    assert.equal(new Set(b.samples.map((s) => s.station)).size, 5)
    for (const s of b.samples) {
      assert(!ids.has(s.sample))
      ids.add(s.sample)
      for (const r of Object.values(s.results)) {
        assert(r.ld <= r.lq)
        assert(r.op === '<' ? r.value === r.lq : r.value >= r.lq)
      }
    }
  }
})
test('The map covers all RM communes and the matching address indexes', () => {
  const { zones, dams } = json('geo/map')
  assert.equal(Object.keys(zones).length, 52)
  const areas = json('geo/water')
  for (const town of Object.values(zones)) {
    assert.equal(
      town.indexed,
      existsSync('public/geo/streets/' + town.code + '.json'),
    )
    assert(town.polygons.length > 0)
    assert(town.providers.every((c) => Object.hasOwn(areas, c)))
  }
  assert(
    dams.every(
      (d) => d.id && d.point.length === 2 && d.point.every(Number.isFinite),
    ),
  )
  assert.deepEqual(readdirSync('public/photos').sort(), [
    'aconcagua.jpg',
    'agua-potable.webp',
    'bachelet-2006.webp',
    'bachelet.jpg',
    'blanco.jpg',
    'boric.jpg',
    'canal-riego.webp',
    'captacion.webp',
    'choapa.jpg',
    'cruces.jpg',
    'damas.jpg',
    'estrecho.jpg',
    'frei.jpg',
    'kast.jpg',
    'la-ligua.jpg',
    'lagos.jpg',
    'lechugas.webp',
    'loa.jpg',
    'los-bronces.webp',
    'maipo.jpg',
    'mapocho-680.webp',
    'mapocho.jpg',
    'mapocho.webp',
    'pinera-2010.jpg',
    'pinera.jpg',
    'red-potable.webp',
    'riego.webp',
    'san-francisco.jpg',
    'yerba-loca.jpg',
    'yerba-loca.webp',
  ])
})
test('Separate GORE data has no invented time or fraction', () => {
  const regional = json('data/gore')
  assert.equal(new URL(regional.source).hostname, 'www.gobiernosantiago.cl')
  assert.equal(regional.time, null)
  assert.equal(regional.fraction, null)
  assert.deepEqual(
    regional.points.map((p) => p.value),
    [18.772, 14.446],
  )
})
test('Separate archive preserves qualifiers, unit and individual rows and excludes daily coverage', () => {
  const names = readdirSync('public/data/archivo')
  assert.equal(names.length, 35)
  const seen = new Set()
  for (const name of names) {
    const a = JSON.parse(file('data/archivo/' + name))
    assert.equal(a.station + '-' + a.metal + '.json', name)
    assert.equal(a.document, '2071200009393')
    assert.equal(a.method, null)
    assert.equal(a.unit, 'mg/L')
    for (const r of a.readings) {
      assert(!seen.has(r.row))
      seen.add(r.row)
      assert(
        r.at.slice(0, 10) < snap.batches[0].day && r.at.startsWith('2026-'),
      )
      assert(
        ['017-01', '023-01'].includes(r.lab) &&
          ['<', '='].includes(r.op) &&
          r.value > 0,
      )
    }
  }
  assert.equal(seen.size, 2899)
})
test('SISS potable data is anonymized and separate from the river', () => {
  const file = json('data/potable')
  assert.deepEqual(Object.keys(file).sort(), [
    'method',
    'published',
    'readings',
    'sheet',
    'source',
    'timeZone',
    'unit',
  ])
  assert.equal(file.readings.length, 800)
  assert.equal(new Set(file.readings.map((r) => r.row)).size, 800)
  for (const r of file.readings) {
    assert.deepEqual(Object.keys(r).sort(), [
      'date',
      'metal',
      'op',
      'row',
      'town',
      'value',
    ])
    assert(['Las Condes', 'Lo Barnechea', 'Vitacura'].includes(r.town))
    assert(['<', '='].includes(r.op))
    assert.match(r.date, /^2026-(11|12)-\d{2}T\d{2}:\d{2}$/)
    assert(r.date < '2026-12-27' && r.value > 0)
  }
})
test('SISS summary matches Hoja1, including corrections and the Dec 26 cutoff', () => {
  const file = json('data/potable')
  const { metales, ...metadata } = json('data/resumen-potable')
  assert.deepEqual(metadata, {
    fuente: file.source,
    hoja: 'Hoja1',
    publicacion: '2026-12-27',
    comunas: ['Las Condes', 'Lo Barnechea', 'Vitacura'],
    inicio: '2026-11-01',
    soloTerreno: null,
    resultados: 2821,
    muestras: 626,
    ultimoMuestreoMetales: '2026-12-26',
    unidad: 'mg/L',
  })
  assert.equal(file.published, metadata.publicacion)
  assert.equal(file.sheet, metadata.hoja)
  assert.equal(file.unit, metadata.unidad)
  assert.deepEqual(Object.keys(metales), ['mn', 'as', 'cu'])
  for (const [key, name, n, lt, max, ref] of [
    ['mn', 'Manganeso total', 295, 293, 0.078, 0.1],
    ['as', 'Arsénico total', 277, 7, 0.0083, 0.01],
    ['cu', 'Cobre total', 228, 2, 0.147, 2],
  ]) {
    assert.deepEqual(metales[key], {
      nombre: name,
      resultados: n,
      conSignoMenor: lt,
      maximoCuantificado: max,
      referencia: ref,
    })
    const rows = file.readings.filter((r) => r.metal === key)
    assert.equal(rows.length, n)
    assert.equal(rows.filter((r) => r.op === '<').length, lt)
    const days = rows.map((r) => r.date.slice(0, 10)).sort()
    assert.equal(days.at(0), metadata.inicio)
    assert.equal(days.at(-1), metadata.ultimoMuestreoMetales)
    assert.equal(
      Math.max(...rows.filter((r) => r.op === '=').map((r) => r.value)),
      max,
    )
  }
})

test('SISS incorpora las filas adicionales sin confundir la última toma de cloro con metales', () => {
  const { readings } = json('data/potable')
  assert.equal(readings[0].date, '2026-12-26T09:48')
  assert.deepEqual(
    readings.slice(0, 3).map((r) => [r.row, r.town, r.metal, r.op, r.value]),
    [
      [4, 'Lo Barnechea', 'mn', '<', 0.016],
      [7, 'Lo Barnechea', 'as', '=', 0.00028],
      [9, 'Lo Barnechea', 'cu', '=', 0.0088],
    ],
  )
  for (const [day, count] of [
    ['2026-12-20', 8],
    ['2026-12-21', 8],
    ['2026-12-22', 9],
    ['2026-12-23', 10],
    ['2026-12-24', 9],
    ['2026-12-25', 9],
    ['2026-12-26', 7],
  ]) {
    const subset = readings.filter((r) => r.date.startsWith(day))
    for (const metal of ['as', 'cu'])
      assert.equal(subset.filter((r) => r.metal === metal).length, 7)
    const mn = subset.filter((r) => r.metal === 'mn')
    assert.equal(mn.length, count)
    assert.equal(new Set(mn.map((r) => r.town)).size, 3)
    assert(mn.every((r) => r.op === '<' && r.value === 0.016))
  }
})

test('DGA field and lab data remain separate from the daily SNIFA series', () => {
  const { reports } = json('data/dga')
  assert.equal(new Set(reports.map((r) => r.report)).size, 7)
  assert.equal(reports.flatMap((r) => r.samples).length, 25)
  for (const report of reports) {
    assert(report.day <= report.issued && report.day <= '2026-12-10')
    assert.equal(new URL(report.pdf).hostname, 'sniaqa.mop.gob.cl')
    assert.match(report.sha256, /^[a-f0-9]{64}$/)
    for (const sample of report.samples) {
      assert.match(sample.time, /^\d\d:\d\d$/)
      assert.deepEqual(Object.keys(sample.values), [
        'Mn',
        'Mn-d',
        'Cu',
        'Cu-d',
        'Cd',
        'As',
        'Fe',
        'Mo',
        'ph',
      ])
      for (const [key, value] of Object.entries(sample.values)) {
        if (
          key === 'As' &&
          (report.report === '407/26' ||
            (report.report === '397/26' && sample.number !== 1))
        ) {
          assert.equal(value, null)
        } else {
          assert.match(value, /^<?\d+,\d+$/)
        }
      }
    }
  }
  const latest = reports[0]
  assert.equal(latest.report, '411-A/26')
  assert.equal(latest.day, '2026-12-10')
  const [point] = latest.samples
  assert.match(point.station, /Los Almendros/i)
  assert.equal(point.time, '11:35')
  assert.equal(point.values.Mn, '1,460')
  assert.equal(point.values['Mn-d'], '1,340')
  assert.equal(point.values.Cd, '<0,007')
  assert.equal(point.values.ph, '7,20')
})

test('AirTestLab municipal results match the order of the three sampling points', () => {
  const data = json('data/lo-barnechea')
  assert.equal(data.day, '2026-11-26')
  assert.equal(data.published, '2026-12-16')
  assert.deepEqual(
    data.points.map((p) => p.report),
    ['15539-2026', '15547-2026', '15537-2026'],
  )
  assert.equal(data.results.length, 9)
  assert(data.results.every((r) => r.values.length === data.points.length))
  const rows = Object.fromEntries(
    data.results.map((r) => [r.parameter, r.values]),
  )
  assert.deepEqual(rows.Manganeso, ['10,900', '7,254', '1,542'])
  assert.deepEqual(rows.pH, ['3,81', '6,92', '6,83'])
  assert.equal(rows.Níquel[2], '<0,200')
})

test('December municipal samples preserve only concentrations reported in mg/L', () => {
  const { followUp } = json('data/lo-barnechea')
  assert.equal(followUp.day, '2026-12-01')
  assert.equal(followUp.published, '2026-12-17')
  assert.equal(followUp.metalUnit, 'mg/L')
  assert.equal(followUp.fraction, null)
  assert.equal(followUp.method, null)
  assert.deepEqual(followUp.reports, ['15735/2026', '15740/2026', '15730/2026'])
  assert.deepEqual(
    followUp.points.map((p) => [p.location, p.manganese, p.copper]),
    [
      ['Camino La Disputada', '45,05', '55,5'],
      ['Corral Quemado', null, null],
      ['Camino El Bajo', '8,233', null],
    ],
  )
})

test('El índice de riego del bot incluye las mismas campañas que el explorador', () => {
  const { additional } = json('data/riego')
  const files = readdirSync('public/data').filter((f) =>
    /^riego-.*\.json$/.test(f),
  )
  assert.deepEqual(additional, files.sort())
  for (const name of additional) {
    const c = JSON.parse(file('data/' + name))
    assert.equal(
      name,
      'riego-' + c.day + '-' + c.campaign.toLowerCase() + '.json',
    )
    assert.equal(c.matrix, 'Agua de riego')
    assert.equal(
      c.source.dated,
      ['C39', 'C40', 'C41'].includes(c.campaign)
        ? '2026-12-27'
        : ['C20', 'C38'].includes(c.campaign)
          ? '2026-12-26'
          : '2026-12-23',
    )
    if (c.source.dated === '2026-12-26') {
      assert.equal(c.source.published, null)
      assert.match(c.source.checkedAt, /^2026-12-27T.*-03:00$/)
      assert.equal(
        c.source.sha256,
        'a9c09efa46040de6047edb98678bef9c9e4ae5de6760c90f371b3b5428d1a56e',
      )
    }
    if (c.source.dated === '2026-12-27') {
      assert.equal(c.source.published, null)
      assert.match(c.source.checkedAt, /^2026-12-28T.*-03:00$/)
      assert.equal(
        c.source.sha256,
        '081900d6a153983ef815524a6b2cdde66e8d0dc6bc00fd3bcb1b6240a2ba1fe6',
      )
      assert.equal(c.gatesCalendar, 'Abiertas')
      if (c.campaign === 'C39')
        assert.deepEqual(
          c.parameters[0].source,
          json('data/riego-2026-12-25-c38').source,
        )
    }
    assert.match(c.source.sha256, /^[a-f0-9]{64}$/)
    for (const canal of c.sites)
      for (const s of canal.samples)
        assert.equal(s.values.length, c.parameters.length)
  }
})

test('Cada resultado de riego conserva su identidad, sin duplicar réplicas ni convertir vacíos en cero', () => {
  const first = json('data/riego')
  const keys = new Set()
  let censored = 0
  for (const c of [
    first,
    ...first.additional.map((f) => JSON.parse(file('data/' + f))),
  ]) {
    for (const site of c.sites) {
      for (const s of site.samples) {
        for (const [i, p] of c.parameters.entries()) {
          const raw = s.values[i]
          if (raw === null) continue
          if (raw.startsWith('<')) censored++
          const key = JSON.stringify([
            c.campaign,
            c.matrix,
            c.laboratory,
            s.certificate,
            s.analyticalId,
            site.code,
            site.name,
            site.pointType,
            c.day,
            s.time || c.slot,
            p.code,
            p.name,
            p.unit,
            p.ld,
            p.lq,
            c.gatesCalendar,
            s.replicate,
          ])
          assert(!keys.has(key), key)
          keys.add(key)
        }
      }
    }
  }
  assert.equal(keys.size, 167)
  assert.equal(censored, 4)
})

test('Riego conserva las dos rondas ANAM y los calificadores de la minuta 12', () => {
  const { day, timeZone, source, sites, parameters } = json('data/riego')
  assert.equal(day, '2026-12-21')
  assert.equal(timeZone, 'America/Santiago')
  assert.equal(source.dated, '2026-12-22')
  assert.equal(
    source.sha256,
    '9114f4ebfffad3b718f1eb9bfb3059baf11438c8499d7c7502de36c3f34e993b',
  )
  assert.deepEqual(
    parameters.map((p) => p.code),
    ['Mn', 'Cu', 'Cd', 'Zn', 'Al', 'Fe', 'SO4', 'CE', 'pH'],
  )
  assert(parameters.slice(0, 6).every((p) => p.name.endsWith(' total')))
  assert.deepEqual(
    parameters.map((p) => p.unit),
    [...Array(7).fill('mg/L'), 'µS/cm', ''],
  )
  assert.deepEqual(
    sites.map(({ code, samples }) => [code, ...samples.map((s) => s.time)]),
    [
      ['BC7', '05:45', '17:20'],
      ['EBA', '07:40', '18:20'],
      ['LAG', '06:35', '20:15'],
      ['MAL', '05:20', '19:15'],
    ],
  )
  for (const { samples } of sites) {
    assert.deepEqual(
      samples.map((s) => s.page),
      [9, 10],
    )
    for (const sample of samples)
      assert.equal(sample.values.length, parameters.length)
  }
  assert.deepEqual(
    sites[3].samples.map((r) => r.values[2]),
    ['<0,00004', '0,0001'],
  )
  assert.deepEqual(
    sites[3].samples.map((r) => r.values[7]),
    ['1.359', '1.353'],
  )
  assert.deepEqual(
    sites[0].samples.map(({ values }) => [...values.slice(0, 3), values[8]]),
    [
      ['4,032', '0,930', '0,00428', '6,79'],
      ['2,495', '1,46', '0,00303', '7,45'],
    ],
  )
})
