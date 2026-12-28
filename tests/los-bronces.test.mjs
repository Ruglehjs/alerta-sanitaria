import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import snapshot from '../public/data/snapshot.json' with { type: 'json' }
import archive from '../src/explorer/data/colina-2019.json' with { type: 'json' }
import findings from '../src/explorer/data/los-bronces.json' with { type: 'json' }
import { testVite } from './vite.mjs'

const vite = await testVite()
const { catalog } = await vite.ssrLoadModule('/src/explorer/catalog.ts')
const { readSelection, selectData } = await vite.ssrLoadModule(
  '/src/explorer/model.ts',
)
const { findingPath, isInvestigation } = await vite.ssrLoadModule(
  '/src/aportes/informe.ts',
)
const {
  clockAt,
  describe,
  crossing,
  duration,
  isComplete,
  readMoment,
  colinaPath,
} = await vite.ssrLoadModule('/src/aportes/colina.ts')
const studies = catalog(snapshot)
const digest = (file) =>
  createHash('sha256').update(readFileSync(file)).digest('hex')

test('Cada ficha de Los Bronces cita documentos concretos del ZIP, sin distribuir los originales', () => {
  const refs = {
    monitoreo: ['544889', '191092'],
    quilapilun: ['46', '7137', '2019', '16112'],
    colina: ['46', '50', '2019', '16112'],
  }
  assert.deepEqual(
    findings.map((f) => f.id),
    Object.keys(refs),
  )
  for (const item of findings) {
    const { pathname, searchParams } = new URL(
      findingPath(item.id, 'fuentes'),
      'https://example.org/',
    )
    assert(isInvestigation(pathname))
    assert.equal(searchParams.get('ficha'), item.id)
    assert.equal(searchParams.get('vista'), 'fuentes')
    assert(item.alcance && item.pendiente && item.metodo && item.referencia)
    assert.equal(item.fuentes.length, item.id === 'monitoreo' ? 3 : 4)
    assert.deepEqual(
      [...new Set(item.fuentes.map((f) => f.nombre.match(/\d+/)[0]))],
      refs[item.id],
    )
    for (const ref of item.fuentes) {
      assert.match(ref.lugar, /Hoja|Lámina|Páginas/)
      assert(!('url' in ref))
    }
  }
  assert.doesNotMatch(
    JSON.stringify(findings),
    /@|https?:|swisstransfer|\.zip\b|\.pdf\b|\/srv\//i,
  )
  assert.equal(
    (Date.parse('2019-09-13') - Date.parse('2019-04-30')) / 86400000,
    136,
  )
})

test('Colina conserva los 2.701 segundos, las unidades y el primer cruce del pretil', () => {
  assert.equal(
    digest('src/explorer/data/colina-2019.json'),
    '53bf22ef9eea59a5736e09ed6d6d51766a9d4a6e364836dcaee30a2ee0390d56',
  )
  assert(isComplete(archive))
  assert(!isComplete({ ...archive, acumulado: archive.acumulado.slice(1) }))
  assert(!isComplete(null))
  assert.equal(duration, 2700)
  assert.equal(
    archive.acumulado.findIndex((n) => n > 428700),
    crossing,
  )
  assert.equal(archive.acumulado[crossing], 429055)
  assert.equal(archive.acumulado.at(-1) - 428700, 408507)
  assert.deepEqual(clockAt(archive, crossing), {
    day: '2019-01-01',
    time: '23:52:29',
  })
  assert.deepEqual(clockAt(archive, duration), {
    day: '2019-01-02',
    time: '00:15:00',
  })
  const growing = archive.acumulado.flatMap((v, i, a) =>
    i && v > a[i - 1] ? [i] : [],
  )
  assert.deepEqual(
    [growing[0], growing.at(-1), growing.length],
    [820, 2225, 1406],
  )
  for (const i of growing) {
    const delta = (archive.entrada[i] - archive.salida[i]) / 1000
    assert(
      Math.abs(archive.acumulado[i] - archive.acumulado[i - 1] - delta) <=
        1.001,
    )
  }
  for (const second of [0, crossing, 1799, 1800, duration]) {
    for (const flow of [true, false]) {
      const m = { second, flow, sources: true }
      const path = new URL(colinaPath(m), 'https://example.org/')
      assert.deepEqual(readMoment(path.searchParams), m)
      assert.equal(describe(archive, m).unit, flow ? 'L/s' : 'm³')
    }
  }
  for (const value of ['', '-1', '2701', '2.5', 'xxx'])
    assert.equal(
      readMoment(new URLSearchParams({ segundo: value })).second,
      duration,
    )
})

test('El análisis de Aportes deriva las seis lecturas del histórico y descarta un corte incompleto o rectificado', async () => {
  const { copperReadings } = await vite.ssrLoadModule('/src/aportes/cotejo.ts')
  const { copperDay } = await vite.ssrLoadModule('/src/aportes/monitoreo.ts')
  const copy = structuredClone(snapshot)
  const readings = copperReadings(copy)
  assert.deepEqual(
    readings.map(({ site, peak, last }) => [
      site,
      peak.value,
      peak.time,
      last.value,
      last.time,
    ]),
    [
      ['SF-PMS', 489, '10:13', 6.57, '10:04'],
      ['SF-AYL', 408, '10:13', 5.59, '11:02'],
      ['RM-LA', 180, '10:44', 3.18, '11:35'],
    ],
  )
  for (const { peak, last } of readings) {
    assert((peak.value - last.value) / peak.value > 0.98)
    assert(last.value > 0.2)
  }
  const edited = structuredClone(snapshot)
  const at = (day, station) =>
    edited.batches
      .find((batch) => batch.day === '2026-12-' + day)
      .samples.find((sample) => sample.station === station).results.cu
  assert.deepEqual(
    readings.map(({ site }) => at('18', site).value),
    [4.4, 3.21, 2.44],
  )
  const first = at('09', 'SF-PMS')
  const original = first.value
  first.value = 0.2
  assert.equal(copperReadings(edited), undefined)
  first.value = original
  const previous = at('18', 'RM-LA')
  previous.value = 3.18
  assert.equal(copperReadings(edited), undefined)
  previous.value = 2.44
  const latest = edited.batches
    .find((b) => b.day === '2026-12-23')
    .samples.find((r) => r.station === 'RM-LA')
  for (const value of [0.2, 3.6, 12]) {
    latest.results.cu.value = value
    assert.equal(copperReadings(edited), undefined)
  }
  const day = copy.batches.find((batch) => batch.day === copperDay)
  const row = day.samples.find((s) => s.station === 'RM-LA')
  row.results.cu.value = 190
  assert.equal(copperReadings(copy).at(-1).peak.value, 190)
  row.results.cu.value = 1
  assert.equal(copperReadings(copy), undefined)
  row.results.cu.value = 180
  row.results.cu.op = '<'
  assert.equal(copperReadings(copy), undefined)
  row.results.cu.op = '='
  day.samples.push(row)
  assert.equal(copperReadings(copy), undefined)
  assert.equal(copperReadings({ batches: [] }), undefined)
  assert.equal(
    copperReadings({
      batches: snapshot.batches.filter((b) => b.day !== '2026-12-09'),
    }),
    undefined,
  )
})

test('El análisis verifica la matriz, la unidad y las versiones de los anexos al cambiar la edición', async () => {
  const { compareReports } = await vite.ssrLoadModule('/src/aportes/cotejo.ts')
  for (const field of ['case', 'matrix', 'unit', 'lab', 'method']) {
    const result = compareReports({ ...snapshot, [field]: 'sin confirmar' })
    for (const key of [
      'copper',
      'field',
      'coverage',
      'earlier',
      'comparison',
      'san-francisco',
      'yerba-loca',
    ])
      assert.equal(result[key], undefined)
    assert(result.labels)
  }
  for (const field of ['sha256', 'document', 'published']) {
    const updated = structuredClone(snapshot)
    updated.batches.find((b) => b.day === '2026-12-15')[field] = 'otra edición'
    const result = compareReports(updated)
    assert.equal(result.copper, undefined)
    assert.equal(result.field, undefined)
    assert.equal(result.coverage, undefined)
    assert.equal(result['san-francisco'], undefined)
    assert.equal(result['yerba-loca'], undefined)
    assert(result.comparison && result.earlier && result.labels)
  }
  const times = structuredClone(snapshot)
  const samples = times.batches.find((b) => b.day === '2026-12-17').samples
  const sample = samples.find((s) => s.station === 'RM-LA')
  sample.fieldReport = 'otra acta'
  assert.equal(compareReports(times).comparison, undefined)
  sample.sampledAt = sample.sampledAt.replace('12-17', '12-18')
  assert.equal(compareReports(times).copper, undefined)
  const ids = structuredClone(snapshot)
  const at = (b) => b.samples.find((s) => s.station === 'RM-LA')
  at(ids.batches[1]).sample = at(ids.batches[0]).sample
  assert.equal(compareReports(ids).copper, undefined)
})

test('El plan filtrado aporta lugares, sin sumar mediciones al catálogo de la SMA', async () => {
  const { monitoringPath, monitoringSites } = await vite.ssrLoadModule(
    '/src/aportes/monitoreo.ts',
  )
  const { link, keyAt } = await vite.ssrLoadModule('/src/explorer/model.ts')
  const open = (path, catalog = studies) =>
    selectData(
      catalog,
      readSelection(new URL(path, 'https://example.org').search, 'RM-LA', 'mn'),
    )
  assert(!studies.some((s) => s.id === 'monitoreo'))
  const daily = studies.find((s) => s.id === 'sma')
  const data = daily.points.filter(
    (p) =>
      monitoringSites.includes(p.site) &&
      p.day >= '2026-12-09' &&
      p.day <= '2026-12-23',
  )
  assert.equal(data.length, 315)
  assert.equal(new Set(data.map((p) => p.sample)).size, 45)
  assert.equal(data.filter((p) => p.limit !== null).length, 14)
  for (const station of monitoringSites) {
    for (const key of ['cu', 'mn', 'mnd', 'cd', 'as', 'fe', 'mo']) {
      const model = open(monitoringPath(station, key, '2026-12-19'))
      assert(model.display.monitoring)
      assert.equal(model.display.primary.points.length, 15)
      const points = model.pairs.filter((pair) => pair.study.id === 'sma')
      assert.equal(points.length, 2)
      assert.equal(
        model.pairs.length,
        station === 'RM-LA' ? (key === 'mnd' ? 4 : 3) : 2,
      )
      assert(
        points.every(
          (pair) =>
            pair.points.length === 15 &&
            pair.study === daily &&
            monitoringSites.includes(pair.site),
        ),
      )
      assert(model.display.primary.points.every((p) => data.includes(p)))
      if (key === 'cu') {
        assert.equal(
          model.display.selected.value,
          { 'RM-LA': 180, 'SF-AYL': 408, 'SF-PMS': 489 }[station],
        )
        assert.equal(
          Math.max(...model.data.map((p) => p.value)),
          model.display.selected.value,
        )
      }
      for (const peer of points) {
        const pair = open(monitoringPath(station, key, '2026-12-19', peer.site))
        assert.equal(pair.state.view, 'comparar')
        const shared = link({ ...pair.state, ...keyAt(pair.display.selected) })
        assert.deepEqual(open(shared).display, pair.display)
      }
    }
  }
  const calendar = studies.map((s) =>
    s === daily
      ? {
          ...s,
          points: [
            ...s.points,
            ...data
              .filter((p) => p.day === '2026-12-23')
              .map((p) => ({ ...p, day: '2026-12-24' })),
          ],
        }
      : s,
  )
  const later = open(
    monitoringPath('RM-LA', 'cu', undefined, 'SF-AYL'),
    calendar,
  )
  assert.equal(later.display.selected.day, '2026-12-23')
  assert.equal(later.display.primary.points.length, 15)
  assert.equal(later.display.secondary.points.length, 15)
  assert.equal(
    open('/mediciones?metal=cu', calendar).display.selected.day,
    '2026-12-24',
  )
})

test('En cinco puntos se cotejan 450 lecturas con sus actas y se separa el pH de laboratorio', async () => {
  const { compareReports } = await vite.ssrLoadModule('/src/aportes/cotejo.ts')
  const { summaryFor } = await vite.ssrLoadModule('/src/aportes/resumen.ts')
  const facts = compareReports(snapshot)
  assert.equal(
    digest('src/aportes/edicion.json'),
    '735dae475f58ac3177c967e2df48e04e53f0ef5720c780c14d964a6b5c76cba4',
  )
  assert.equal(
    digest('src/aportes/terreno.json'),
    'ea2e87d17310d928f19d525515621c4fca5175b79575d85eb854175bc76170a8',
  )
  assert.deepEqual(facts.coverage, {
    samples: 45,
    days: 15,
    sites: 3,
    sulfates: 12,
  })
  const report = (name) => summaryFor(findings[0], name, facts)
  for (const [name, id, time, row, other, expected] of [
    ['terreno', '70138', '10:52', 60, 31855, ['10,153', '6,153', '6,153']],
    [
      'redox-yl',
      '70139',
      '10:33',
      47,
      31870,
      ['306,4 mV', '304,6 mV', '306,4 mV'],
    ],
    [
      'redox-sf',
      '70808',
      '11:01',
      33,
      32066,
      ['293,3 mV', '293,5 mV', '293,5 mV'],
    ],
  ]) {
    const result = report(name)
    assert.match(result.origen, /Anexos públicos/)
    assert(result.referencia.includes(id + '-1/2026.0'))
    assert(result.rotulo.includes(time))
    assert(result.filas[0].etiqueta.endsWith('F' + row))
    assert(result.filas[2].etiqueta.endsWith('F' + other))
    assert.deepEqual(
      result.filas.map((r) => r.valor),
      expected,
    )
    assert.doesNotMatch(result.resumen, /rectific|error|corrigi/i)
  }
  assert.match(report('terreno').alcance, /laboratorio fue 6,437/)
  assert.match(report('redox-yl').resumen, /coinciden en 306,4 mV/)
  assert.match(report('redox-sf').resumen, /coinciden en 293,5 mV/)
  assert.match(report('plan').referencia, /544889.*191092/)
  assert.match(report('plan').alcance, /Falta confirmar/)
  for (const field of [
    'sample',
    'sampledAt',
    'sheetAt',
    'fieldReport',
    'station',
  ]) {
    const changed = structuredClone(snapshot)
    changed.batches
      .find((b) => b.day === '2026-12-13')
      .samples.find((s) => s.station === 'YL-ASF')[field] = 'otro'
    const result = compareReports(changed)
    assert.equal(result.field, undefined)
    assert(result.coverage && result.copper)
  }
  const extra = structuredClone(snapshot)
  const day = extra.batches.find((b) => b.day === '2026-12-17')
  day.samples.push(day.samples[0])
  assert.equal(compareReports(extra).field, undefined)
})

test('El plan señala el lugar y el comparador conserva los dos informes del 17 con sus horas y fracciones', async () => {
  const { compareReports } = await vite.ssrLoadModule('/src/aportes/cotejo.ts')
  const { agencyPath, agencyPair, measurementDifference } =
    await vite.ssrLoadModule('/src/aportes/monitoreo.ts')
  const { link, keyAt } = await vite.ssrLoadModule('/src/explorer/model.ts')
  const { verdict } = await vite.ssrLoadModule('/src/explorer/verdict.ts')
  const open = (path) =>
    selectData(
      studies,
      readSelection(new URL(path, 'https://example.org').search, 'RM-LA', 'mn'),
    )
  for (const [metal, cea, dga] of [
    ['mnd', '2,05', '0,898'],
    ['fe', '4,48', '5,120'],
    ['cu', '2,91', '1,380'],
  ]) {
    const model = open(agencyPath(metal))
    const { display, state } = model
    assert(agencyPair(display))
    assert.equal(state.study, 'monitoreo')
    assert.deepEqual(
      [display.primary, display.secondary].map((s) => [
        s.site,
        s.study.id,
        s.points.length,
        s.points[0].time,
        s.points[0].raw,
      ]),
      [
        ['RM-LA', 'sma', 1, '10:48', cea],
        ['RM-LA', 'nsca', 1, '11:05', dga],
      ],
    )
    assert.equal(display.selected.day, '2026-12-17')
    assert.match(display.selected.note, /10:26/)
    const independent = display.secondary.points[0]
    assert.equal(verdict(display, independent).tone, 'neutral')
    const single = open('/mediciones?estudio=nsca&parametro=' + metal).display
    assert.equal(single.reference, undefined)
    assert.doesNotMatch(single.parameter, /total/i)
    assert.equal(
      verdict(single).title,
      metal === 'mnd' ? 'Sin referencia' : 'Fracción sin confirmar',
    )
    const reverse = open(
      '/mediciones?estudio=nsca&parametro=' +
        metal +
        '&vista=comparar&con=sma&otro=RM-LA',
    ).display
    assert(agencyPair(reverse))
    assert.equal(verdict(reverse).tone, 'neutral')
    assert.equal(
      verdict(reverse, reverse.secondary.points[0]).tone,
      verdict(display).tone,
    )
    assert.equal(display.reference?.value, { cu: 0.2, fe: 5 }[metal])
    assert.equal(
      measurementDifference(display),
      metal === 'mnd' ? '1,152 mg/L' : undefined,
    )
    assert.deepEqual(
      open(link({ ...state, ...keyAt(display.selected) })).display,
      display,
    )
  }
  const prior = open(agencyPath('mnd', '2026-12-10'))
  assert(agencyPair(prior.display))
  assert.equal(prior.state.peer, 'dga')
  assert.deepEqual(prior.display.secondary.points.map(p => p.day), ['2026-12-10'])
  assert.equal(prior.display.selected.time, '10:43')
  assert.equal(prior.display.secondary.points[0].time, '11:35')
  assert.equal(prior.display.secondary.points[0].source, 'Informe DGA 411-A/26')
  assert.equal(measurementDifference(prior.display), '1,83 mg/L')
  assert.deepEqual(
    open(link({ ...prior.state, ...keyAt(prior.display.selected) })).display,
    prior.display,
  )
  const copy = structuredClone(snapshot)
  assert.equal(compareReports(copy).comparison.cea, '2,05')
  assert.equal(compareReports(copy).earlier.cea, '3,17')
  copy.batches
    .find((b) => b.day === '2026-12-10')
    .samples.find((s) => s.station === 'RM-LA').results.mnd.value = 0.7
  assert.equal(compareReports(copy).earlier, undefined)
  assert(compareReports(copy).comparison)
  const sample = copy.batches
    .find((b) => b.day === '2026-12-17')
    .samples.find((p) => p.station === 'RM-LA')
  sample.results.mnd.op = '<'
  assert.equal(compareReports(copy).comparison, undefined)
  sample.results.mnd.op = '='
  sample.sheetAt = sample.sampledAt
  assert.equal(compareReports(copy).comparison, undefined)
})

test('El detalle identifica cada medida y calcula la diferencia entre las fechas cotejadas', () => {
  const gap = (start, end) =>
    (Date.parse('2019-' + end) - Date.parse('2019-' + start)) / 86400000 +
    ' días'
  const periods = {
    colina: [
      ['03-15', '09-30'],
      ['06-30', '09-30'],
      ['06-30', '09-30'],
    ],
    quilapilun: [
      ['06-30', '09-30'],
      ['03-30', '04-30'],
    ],
  }
  for (const [id, pairs] of Object.entries(periods)) {
    const { plazos } = findings.find((f) => f.id === id)
    assert.deepEqual(
      plazos.filas.map((f) => f.valor),
      pairs.map(([first, last]) => gap(first, last)),
    )
    assert.match(plazos.alcance, /no prueba/)
  }
})

test('Las tres copias de los planes de 2019 se comparan por medida, sin deducir fechas de cierre', async () => {
  const { summaryFor } = await vite.ssrLoadModule('/src/aportes/resumen.ts')
  const checks = [
    ['colina', 14, [[], [19, 20], []], /S19 y S20.*T8/],
    ['quilapilun', 5, [[73], [73, 76], []], /S73 y S76.*T73/],
  ]
  for (const [id, total, pending, refs] of checks) {
    const item = findings.find((f) => f.id === id)
    const card = summaryFor(item, 'cierres')
    assert.match(card.origen, /Archivos filtrados/)
    assert.match(card.referencia, refs)
    assert.match(card.alcance, /posteriores.*versión final/)
    assert.deepEqual(
      card.filas.map((row) => row.valor),
      pending.map((rows) => total - rows.length + ' de ' + total),
    )
    assert.deepEqual(
      card.filas.map((row) => row.etiqueta.match(/\d+/)[0]),
      ['46', '2019', '16112'],
    )
    assert.notEqual(summaryFor(item).titulo, card.titulo)
    assert.equal(
      item.fuentes.filter((ref) => ref.lugar.includes('U2')).length,
      3,
    )
  }
})

test('Las tarjetas del análisis mantienen el origen, las horas y las campañas respaldadas', async () => {
  const { summaryFor } = await vite.ssrLoadModule('/src/aportes/resumen.ts')
  const { compareReports } = await vite.ssrLoadModule('/src/aportes/cotejo.ts')
  const reports = compareReports(snapshot)
  const report = (mode, data = reports) => summaryFor(findings[0], mode, data)
  const both = report('manganeso')
  assert.deepEqual(both.columnas, ['CEA', 'DGA'])
  assert.match(both.titulo, /En dos fechas/)
  assert.match(both.origen, /Informes públicos/)
  assert.deepEqual(both.filas[0], {
    etiqueta: '17 dic',
    valor: '2,05',
    hora: '10:48',
    otro: '0,898',
    otraHora: '11:05',
  })
  const only = report('manganeso', { earlier: reports.earlier })
  assert.equal(only.filas.length, 1)
  assert.match(only.titulo, /10 dic/)
  assert.doesNotMatch(only.referencia, /423/)
  assert.match(report('analisis').resumen, /22 minutos/)
  assert.deepEqual(
    report('cobre').filas.map((f) => [f.valor, f.otro]),
    [
      ['489', '6,57'],
      ['408', '5,59'],
      ['180', '3,18'],
    ],
  )
  assert.deepEqual(
    report('unidad').filas.map((f) => f.valor),
    ['pS/cm', 'µS/cm'],
  )
  assert.match(report(undefined).origen, /Archivos filtrados/)
})

test('Los cruces rechazan duplicados y cambios de lugar, fecha o versión sin depender del orden', async () => {
  const { compareReports } = await vite.ssrLoadModule('/src/aportes/cotejo.ts')
  const early = (await vite.ssrLoadModule('/public/data/dga.json')).default
    .reports
  const late = (
    await vite.ssrLoadModule('/src/explorer/data/dga-2026-12-22.json')
  ).default
  for (const [list, name, key] of [
    [early, '411-A/26', 'earlier'],
    [late, '423/26', 'comparison'],
    [early, '412-A/26', 'san-francisco'],
    [late, '418/26', 'yerba-loca'],
  ]) {
    const previous = [...list]
    const original = list.find((r) => r.report === name)
    const number = name === '418/26' ? 6 : 1
    const otherReports = list.filter((r) => r !== original)
    const sample = original.samples.find((s) => s.number === number)
    const conflict = {
      ...sample,
      values: { ...sample.values, 'Mn-d': '99,500' },
    }
    const version = { ...original, samples: [conflict] }
    const anotherSite = { ...sample, station: 'CANAL EN LOS ALMENDROS' }
    assert(compareReports(snapshot)[key])
    try {
      for (const cases of [
        [],
        [original, version],
        [version, original],
        [{ ...original, samples: [...original.samples, conflict] }],
        [{ ...original, samples: [conflict, ...original.samples] }],
        [
          {
            ...original,
            samples: original.samples.map((p) =>
              p === sample ? anotherSite : p,
            ),
          },
        ],
        [{ ...original, day: '2026-12-12' }],
        [{ ...original, sha256: '0'.repeat(64) }],
      ]) {
        list.splice(0, list.length, ...otherReports, ...cases)
        const result = compareReports(snapshot)
        assert.equal(result[key], undefined, name)
        if (name === '412-A/26') assert.equal(result.labels, undefined)
      }
    } finally {
      list.splice(0, list.length, ...previous)
    }
    assert(compareReports(snapshot)[key])
  }
  const later = structuredClone(snapshot)
  const batch = later.batches.find((b) => b.day === '2026-12-15')
  const sample = batch.samples.find((s) => s.station === 'YL-ASF')
  sample.sampledAt = sample.sampledAt.replace('12-15', '12-16')
  assert.equal(compareReports(later)['yerba-loca'], undefined)
  assert(compareReports(later)['san-francisco'])
  sample.sampledAt = sample.sheetAt
  sample.results.mnd.op = '<'
  assert.equal(compareReports(later)['yerba-loca'], undefined)
})

test('Los dos cauces se distinguen antes de la confluencia y enlazan las ocho lecturas existentes', async () => {
  const { compareReports } = await vite.ssrLoadModule('/src/aportes/cotejo.ts')
  const { summaryFor } = await vite.ssrLoadModule('/src/aportes/resumen.ts')
  const { tributaries } = await vite.ssrLoadModule('/src/aportes/informe.ts')
  const { studyURL } = await vite.ssrLoadModule('/src/explorer/model.ts')
  const facts = compareReports(snapshot)
  const expected = {
    'san-francisco': [
      ['15', '5,79', '10:58', '5,450', '14:04'],
      ['10', '8,09', '10:21', '5,430', '10:30'],
    ],
    'yerba-loca': [
      ['15', '0,655', '11:05', '0,508', '14:26'],
      ['10', '0,721', '10:26', '0,493', '10:50'],
    ],
  }
  for (const [key, values] of Object.entries(expected)) {
    const site = tributaries[key]
    const card = summaryFor(findings[0], key, facts)
    assert.equal(card.lugar, site.place)
    assert.match(card.alcance, /níquel/)
    assert.match(card.origen, /Informes públicos/)
    assert.deepEqual(
      facts[key].map((row) => [
        row.day.slice(-2),
        row.cea,
        row.time,
        row.dga,
        row.dgaTime,
      ]),
      values,
    )
    for (const row of facts[key]) {
      for (const [id, point, raw, time] of [
        ['sma', site.cea, row.cea, row.time],
        ['dga', site.dga, row.dga, row.dgaTime],
      ]) {
        const path = studyURL(id, point, 'mnd') + '&fecha=' + row.day
        const input = new URL(path, 'https://example.org/')
        const { display } = selectData(
          studies,
          readSelection(
            input.search,
            input.searchParams.get('estacion') ?? 'RM-LA',
            input.searchParams.get('metal') ?? 'mn',
          ),
        )
        const p = display.selected
        assert.deepEqual(
          [p.study, p.site, p.parameter, p.day, p.time, p.raw],
          [id, point, 'mnd', row.day, time, raw],
        )
        assert(!display.monitoring)
      }
    }
  }
})

test('La ficha de rótulos toma el registro 1 por número y se suspende ante versiones desconocidas', async () => {
  const { compareReports } = await vite.ssrLoadModule('/src/aportes/cotejo.ts')
  const source = (await vite.ssrLoadModule('/src/aportes/rotulos.json')).default
  const { filas, observacion, unidad } = source
  try {
    source.filas = [...filas].reverse()
    assert.equal(
      compareReports(snapshot).labels.filas[0].lugar,
      'San Francisco',
    )
    source.filas = [filas[0], filas[0], filas[2]]
    assert.equal(compareReports(snapshot).labels, undefined)
    source.filas = filas
    source.unidad = 'µg/L'
    assert.equal(compareReports(snapshot).labels, undefined)
    source.unidad = unidad
    source.observacion = { ...observacion, sha256: '1'.repeat(64) }
    assert.equal(compareReports(snapshot).labels, undefined)
  } finally {
    Object.assign(source, { filas, observacion, unidad })
  }
})

test('La nota de la DGA preserva las seis coincidencias, el signo y una fuente distinta del ZIP', async () => {
  const { compareReports } = await vite.ssrLoadModule('/src/aportes/cotejo.ts')
  const { summaryFor } = await vite.ssrLoadModule('/src/aportes/resumen.ts')
  const facts = compareReports(snapshot)
  const data = facts.labels
  assert.equal(data.seguimiento.informe, '412-A/26')
  assert.equal(data.observacion.informe, '412/26')
  assert.equal(data.unidad, 'mg/L')
  assert.deepEqual(
    data.filas.map((r) => [
      r.numero,
      r.hora,
      r.mn,
      r.mnDisuelto,
      r.ni,
      r.niDisuelto,
    ]),
    [
      [1, '10:30', '5,550', '5,430', '0,067', '0,058'],
      [2, '10:50', '0,541', '0,493', '0,016', '0,014'],
      [3, '09:55', '0,113', '0,011', '<0,007', '<0,007'],
    ],
  )
  for (const row of data.filas) {
    assert.deepEqual(
      [row.mn, row.mnDisuelto],
      [row.niObservacion, row.niDisueltoObservacion],
    )
  }
  const card = summaryFor(findings[0], 'rotulos', facts)
  assert.match(card.origen, /Informes públicos · DGA/)
  assert.doesNotMatch(JSON.stringify(card), /filtrad|ZIP|total/i)
  assert.deepEqual(
    card.filas.map((r) => r.valor),
    ['5,430 mg/L', '5,430 mg/L', '0,058 mg/L'],
  )
  assert.match(card.alcance, /misma muestra/)
  assert.match(card.referencia, /412-A\/26.*412\/26/)
})
