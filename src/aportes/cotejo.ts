import {
  date,
  hour,
  irrigationMaxima,
  num,
  stations as knownStations,
  type Snapshot,
} from '../data'
import labels from './rotulos.json'
import edition from './edicion.json'
import terrain from './terreno.json'
import { fieldCases, fieldViews } from './informe'
import schema from '../../public/data/schema.json'
import earlierReports from '../../public/data/dga.json'
import waterReports from '../explorer/data/dga-2026-12-22.json'
import {
  agencyDay,
  earlierDay,
  copperDay,
  lastPlanDay,
  monitoringDates,
  monitoringSites,
} from './monitoreo'

// Los datos llegan de la edición completa. Si cambia una fuente, solo
// se suspenden las conclusiones que dependían de ella.
function isSurfaceWater(data: Snapshot) {
  const { properties } = schema
  return (
    'case' in data &&
    data.case === properties.case.const &&
    'matrix' in data &&
    data.matrix === properties.matrix.const &&
    'unit' in data &&
    data.unit === properties.unit.const &&
    'lab' in data &&
    data.lab === properties.lab.const &&
    'method' in data &&
    data.method === properties.method.const
  )
}

function reviewedBatch(batch: Snapshot['batches'][number]) {
  const source = edition.sma.find((s) => s.day === batch.day)
  return (
    !!source &&
    source.document === batch.document &&
    source.published === batch.published &&
    'sha256' in batch &&
    source.sha256 === batch.sha256
  )
}

function matchesTime(instant: string, day: string, expected?: string) {
  return (
    Number.isFinite(Date.parse(instant)) &&
    date(instant) === date(day) &&
    (expected === undefined || hour(instant) === expected)
  )
}

// Validamos el período antes de mostrar la conclusión. Las lecturas se
// consultan en el gráfico del estudio, sin duplicar la serie del río.
function reviewedPeriod(data: Snapshot) {
  if (!isSurfaceWater(data)) return
  const period = data.batches
    .filter((batch) => monitoringDates(batch.day))
    .sort((a, b) => a.day.localeCompare(b.day))
  if (
    period.length !== 15 ||
    new Set(period.map((b) => b.day)).size !== 15 ||
    !period.every(reviewedBatch)
  )
    return
  const identifiers = new Set<string>()
  const stations = []
  for (const site of monitoringSites) {
    const collected = []
    for (const batch of period) {
      const sample = unique(batch.samples.filter((s) => s.station === site))
      if (
        !sample?.sample ||
        identifiers.has(sample.sample) ||
        !matchesTime(sample.sampledAt, batch.day) ||
        !matchesTime(sample.sheetAt, batch.day)
      )
        return
      identifiers.add(sample.sample)
      collected.push({ day: batch.day, sample })
    }
    stations.push({ site, collected })
  }
  return { stations, count: identifiers.size, days: period.length, period }
}

// El anexo identifica la toma por el lugar, el día, la hora y la muestra.
// El pH de laboratorio se cotejó por separado con el certificado.
function checkedField(review: ReturnType<typeof reviewedPeriod>) {
  if (
    !review ||
    review.period[0].day !== terrain.desde ||
    review.period.at(-1)?.day !== terrain.hasta ||
    terrain.diferencias.length !== fieldViews.length ||
    terrain.horas.length !== 2
  )
    return
  const identifiers = new Set<string>()
  for (const batch of review.period) {
    if (
      batch.samples.length !== Object.keys(knownStations).length ||
      new Set(batch.samples.map((s) => s.station)).size !== batch.samples.length
    )
      return
    for (const sample of batch.samples) {
      if (
        !Object.hasOwn(knownStations, sample.station) ||
        !sample.sample ||
        identifiers.has(sample.sample)
      )
        return
      identifiers.add(sample.sample)
    }
  }
  if (
    identifiers.size !== terrain.tomas ||
    terrain.lecturas !== terrain.tomas * 6
  )
    return
  for (const row of [...terrain.diferencias, ...terrain.horas]) {
    const batch = review.period.find((b) => b.day === row.fecha)
    const sample = batch?.samples.find((s) => s.station === row.punto)
    if (
      sample?.sample !== row.muestra ||
      !matchesTime(sample.sheetAt, row.fecha, row.horaPlanilla) ||
      !matchesTime(sample.sampledAt, row.fecha, row.inicio) ||
      row.inicio > row.lectura ||
      row.lectura > row.fin ||
      (row.inicio === row.horaPlanilla
        ? sample.fieldReport !== null
        : !sample.fieldReport?.startsWith('Informe_' + row.acta + '_'))
    )
      return
  }
  const bySite = (site: string) =>
    unique(terrain.diferencias.filter((r) => r.punto === site))
  const ph = bySite(fieldCases.terreno.site)
  const yl = bySite(fieldCases['redox-yl'].site)
  const sf = bySite(fieldCases['redox-sf'].site)
  if (
    ph?.parametro !== 'pH' ||
    yl?.parametro !== 'redox' ||
    sf?.parametro !== 'redox' ||
    ph.terreno !== ph.complementaria ||
    yl.diaria !== yl.complementaria ||
    sf.terreno !== sf.complementaria ||
    terrain.diferencias.some(
      (row) =>
        row.diaria === row.terreno ||
        ![row.terreno, row.diaria, row.phLaboratorio].every((value) =>
          /^\d+\.\d+$/.test(value),
        ),
    )
  )
    return
  return { terreno: ph, 'redox-yl': yl, 'redox-sf': sf }
}

export function copperReadings(data: Snapshot) {
  return copperFor(reviewedPeriod(data))
}

function copperFor(period: ReturnType<typeof reviewedPeriod>) {
  if (!period) return
  const rows = []
  for (const { site, collected } of period.stations) {
    const readings: { day: string; value: number; time: string }[] = []
    for (const { day, sample } of collected) {
      const result = sample.results.cu
      if (
        result?.op !== '=' ||
        !Number.isFinite(result.value) ||
        result.value <= irrigationMaxima.cu
      )
        return
      readings.push({ day, value: result.value, time: hour(sample.sampledAt) })
    }
    const peak = readings.find((p) => p.day === copperDay)
    const previous = readings.find((p) => p.day === '2026-12-18')
    const last = readings.at(-1)!
    if (
      !peak ||
      !previous ||
      last.day !== lastPlanDay ||
      readings.some(
        (r, i) =>
          r.value > peak.value ||
          (r.day > copperDay && r.value >= readings[i - 1].value),
      ) ||
      last.value <= previous.value ||
      last.value >= peak.value * 0.02
    )
      return
    rows.push({ site, peak, last })
  }
  return rows.sort((a, b) => b.peak.value - a.peak.value)
}

// Solo se admiten las filas cotejadas con las planillas y los informes.
// El lugar describe un sector. No se ha demostrado que las coordenadas sean idénticas.
type Check = {
  day: string
  site: string
  sample: string
  row: number
  time: string
  sheetTime?: string
  fieldReport?: string
  value: number
  report: string
  number: number
  station: string
  dgaTime: string
  dga: string
}

const day10 = { day: earlierDay, report: '412-A/26' }
const day15 = { day: '2026-12-15', report: '418/26' }
const upstream = {
  'san-francisco': [
    {
      ...day15,
      site: 'SF-AYL',
      sample: '70808-1/2026.0',
      row: 42,
      time: '10:58',
      value: 5.79,
      number: 5,
      station: 'P5 Rio San Francisco antes de Yerba Loca',
      dgaTime: '14:04',
      dga: '5,450',
    },
    {
      ...day10,
      site: 'SF-AYL',
      sample: '69317-1/2026.0',
      row: 42,
      time: '10:21',
      value: 8.09,
      number: 1,
      station: 'Río San Francisco antes de Estero Yerba Loca',
      dgaTime: '10:30',
      dga: '5,430',
    },
  ],
  'yerba-loca': [
    {
      ...day15,
      site: 'YL-ASF',
      sample: '70807-1/2026.0',
      row: 56,
      time: '11:05',
      value: 0.655,
      number: 6,
      station: 'P6 Estero Yerba loca antes de Junta San Francisco',
      dgaTime: '14:26',
      dga: '0,508',
    },
    {
      ...day10,
      site: 'YL-ASF',
      sample: '69316-1/2026.0',
      row: 56,
      time: '10:26',
      value: 0.721,
      number: 2,
      station: 'Estero Yerba Loca antes de junta Río San Francisco',
      dgaTime: '10:50',
      dga: '0,493',
    },
  ],
}

function unique<T>(items: T[]) {
  if (items.length === 1) return items[0]
}

// Un informe por identificador y un registro por número de muestra.
// Si llega una versión diferente, se suspende el cruce hasta revisarla.
const reviewed = new Map(Object.entries(edition.dga))

function laboratory(id: string) {
  const report = unique(
    [...earlierReports.reports, ...waterReports].filter((r) => r.report === id),
  )
  if (!report || !reviewed.has(id) || reviewed.get(id) !== report.sha256) return
  return report
}

function samplePair(data: Snapshot, expected: Check) {
  const batch = unique(data.batches.filter((b) => b.day === expected.day))
  if (!batch || !isSurfaceWater(data) || !reviewedBatch(batch)) return
  const cea = unique(batch.samples.filter((s) => s.station === expected.site))
  const report = laboratory(expected.report)
  if (!cea || report?.day !== expected.day) return
  const dga = unique(report.samples.filter((s) => s.number === expected.number))
  if (
    dga?.station !== expected.station ||
    dga.time !== expected.dgaTime ||
    dga.values['Mn-d'] !== expected.dga ||
    cea.sample !== expected.sample ||
    cea.results.mnd?.op !== '=' ||
    cea.results.mnd.row !== expected.row ||
    cea.results.mnd.value !== expected.value ||
    !matchesTime(cea.sampledAt, expected.day, expected.time) ||
    !matchesTime(
      cea.sheetAt,
      expected.day,
      expected.sheetTime ?? expected.time,
    ) ||
    cea.fieldReport !== (expected.fieldReport ?? null)
  )
    return
  return {
    cea: num(cea.results.mnd.value),
    time: hour(cea.sampledAt),
    sheetTime: hour(cea.sheetAt),
    dga: dga.values['Mn-d'],
    dgaTime: dga.time,
  }
}

function tributary(data: Snapshot, checks: Check[]) {
  const rows = []
  for (const check of checks) {
    const pair = samplePair(data, check)
    if (!pair) return
    rows.push({ ...pair, day: check.day, report: check.report })
  }
  return rows
}

function checkedLabels() {
  const report = laboratory(labels.seguimiento.informe)
  if (
    labels.fecha !== earlierDay ||
    labels.unidad !== 'mg/L' ||
    labels.metodo !== 'SM 3120 B' ||
    labels.seguimiento.informe !== '412-A/26' ||
    labels.observacion.informe !== '412/26' ||
    labels.observacion.sha256 !== reviewed.get(labels.observacion.informe) ||
    report?.day !== labels.fecha ||
    report.sha256 !== labels.seguimiento.sha256 ||
    report.pdf !== labels.seguimiento.url ||
    report.samples.length !== 3 ||
    labels.filas.length !== 3 ||
    new Set(labels.filas.map((r) => r.numero)).size !== 3
  )
    return
  // La portada de la ficha cita el registro 1, aunque cambie el orden de las filas.
  const filas = [...labels.filas].sort((a, b) => a.numero - b.numero)
  for (const [index, row] of filas.entries()) {
    const sample = unique(report.samples.filter((r) => r.number === row.numero))
    if (
      row.numero !== index + 1 ||
      row.lugar !== ['San Francisco', 'Yerba Loca', 'Molina'][index] ||
      sample?.station !== row.punto ||
      sample.time !== row.hora ||
      sample.values.Mn !== row.mn ||
      sample.values['Mn-d'] !== row.mnDisuelto ||
      row.mn !== row.niObservacion ||
      row.mnDisuelto !== row.niDisueltoObservacion ||
      row.ni === row.niObservacion ||
      row.niDisuelto === row.niDisueltoObservacion
    )
      return
  }
  return { ...labels, filas }
}

export function compareReports(data: Snapshot) {
  const labels = checkedLabels()
  const period = reviewedPeriod(data)
  return {
    coverage:
      period && period.count === terrain.plan && terrain.sulfatosPlan === 12
        ? {
            samples: period.count,
            days: period.days,
            sites: period.stations.length,
            sulfates: terrain.sulfatosPlan,
          }
        : undefined,
    field: checkedField(period),
    copper: copperFor(period),
    comparison: samplePair(data, {
      day: agencyDay,
      fieldReport: 'Informe_E-IAT1580_2026.pdf',
      site: 'RM-LA',
      sample: '71674-1/2026.0',
      row: 182,
      time: '10:48',
      sheetTime: '10:26',
      value: 2.05,
      report: '423/26',
      number: 1,
      station: 'MP1 - NSCA C - RIO MAPOCHO EN LOS ALMENDROS',
      dgaTime: '11:05',
      dga: '0,898',
    }),
    earlier: samplePair(data, {
      day: earlierDay,
      site: 'RM-LA',
      sample: '69315-1/2026.0',
      row: 70,
      time: '10:43',
      value: 3.17,
      report: '411-A/26',
      number: 1,
      station: 'RIO MAPOCHO EN LOS ALMENDROS',
      dgaTime: '11:35',
      dga: '1,340',
    }),
    labels,
    'san-francisco': labels && tributary(data, upstream['san-francisco']),
    'yerba-loca': labels && tributary(data, upstream['yerba-loca']),
  }
}
export type Comparisons = ReturnType<typeof compareReports>
