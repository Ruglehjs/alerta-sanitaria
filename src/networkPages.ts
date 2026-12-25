import report from '../public/data/resumen-potable.json' with { type: 'json' }

export type Metal = keyof typeof report.metales
export type Row = {
  town: string
  date: string
  metal: Metal
  op: '<' | '='
  value: number
  row: number
}
export const allTowns = 'Las tres comunas'
export const towns = [allTowns, ...report.comunas]
export const keys = Object.keys(report.metales) as Metal[]
export const total = keys.reduce((n, k) => n + report.metales[k].resultados, 0)
export const pageSize = 8
export const indexPath = 'series/red/indice-' + report.publicacion + '.json'
export const latestPath = 'series/red/ultimo-' + report.publicacion + '.json'

type Source = {
  source: string
  published: string
  unit: string
  sheet: string
  timeZone: string
}
export type Document = Source & { readings: Row[] }
type Stats = {
  resultados: number
  conSignoMenor: number
  maximoCuantificado: number | null
}
export type NetworkIndex = Source & {
  version: string
  stats: Record<string, Record<Metal, Stats>>
}
export type NetworkPage = {
  version: string
  town: string
  metal: Metal
  page: number
  rows: Row[]
}

function requireData(ok: boolean) {
  if (!ok) throw Error('Datos de agua potable inconsistentes')
}

function checkSource(doc: Source) {
  requireData(
    doc.source === report.fuente &&
      doc.published === report.publicacion &&
      doc.unit === report.unidad &&
      doc.sheet === report.hoja &&
      doc.timeZone === 'America/Santiago',
  )
}

function checkRows(rows: Row[]) {
  const ids = new Set<number>()
  for (const [i, r] of rows.entries()) {
    const day = r.date.slice(0, 10)
    const prev = rows[i - 1]
    requireData(
      Object.keys(r).sort().join() === 'date,metal,op,row,town,value' &&
        report.comunas.includes(r.town) &&
        keys.includes(r.metal) &&
        (r.op === '<' || r.op === '=') &&
        Number.isFinite(r.value) &&
        r.value > 0 &&
        Number.isSafeInteger(r.row) &&
        r.row > 0 &&
        !ids.has(r.row) &&
        /^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d$/.test(r.date) &&
        day >= report.inicio &&
        day <= report.ultimoMuestreoMetales &&
        (!prev ||
          prev.date > r.date ||
          (prev.date === r.date && prev.row < r.row)),
    )
    ids.add(r.row)
  }
}

export function seriesRows(rows: Row[], town: string, metal: Metal) {
  return rows.filter(
    (r) => r.metal === metal && (town === allTowns || town === r.town),
  )
}

function summarize(rows: Row[]) {
  let conSignoMenor = 0
  let maximoCuantificado: number | null = null
  for (const row of rows) {
    if (row.op === '<') conSignoMenor++
    else if (maximoCuantificado === null || row.value > maximoCuantificado)
      maximoCuantificado = row.value
  }
  return { resultados: rows.length, conSignoMenor, maximoCuantificado }
}

export function checkIndex(index: NetworkIndex) {
  requireData(/^[a-f0-9]{64}$/.test(index.version))
  return checkStats(index)
}

function checkStats(index: NetworkIndex) {
  checkSource(index)
  for (const metal of keys) {
    const expected = report.metales[metal]
    for (const town of towns) {
      const {
        resultados: count,
        conSignoMenor: lt,
        maximoCuantificado: max,
      } = index.stats[town][metal]
      requireData(
        Number.isSafeInteger(count) &&
          count >= 0 &&
          Number.isSafeInteger(lt) &&
          lt >= 0 &&
          lt <= count &&
          (lt === count
            ? max === null
            : max !== null && Number.isFinite(max) && max > 0) &&
          (town !== allTowns ||
            (count === expected.resultados &&
              lt === expected.conSignoMenor &&
              max === expected.maximoCuantificado)),
      )
    }
  }
  return index
}

export function buildIndex(doc: Document, version = '') {
  checkSource(doc)
  requireData(doc.readings.length === total)
  checkRows(doc.readings)
  const { source, published, unit, sheet, timeZone } = doc
  const stats: NetworkIndex['stats'] = {}
  for (const town of towns) {
    stats[town] = Object.fromEntries(
      keys.map((metal) => [
        metal,
        summarize(seriesRows(doc.readings, town, metal)),
      ]),
    ) as Record<Metal, Stats>
  }
  return checkStats({
    source,
    published,
    unit,
    sheet,
    timeZone,
    version,
    stats,
  })
}

// Mi comuna solo necesita el último día con resultados de manganeso de cada comuna.
export function latestReadings(doc: Document) {
  checkSource(doc)
  checkRows(doc.readings)
  const days = new Map<string, string>()
  const readings = doc.readings.filter((r) => {
    if (r.metal !== 'mn') return false
    const day = r.date.slice(0, 10)
    if (!days.has(r.town)) days.set(r.town, day)
    return days.get(r.town) === day
  })
  requireData(report.comunas.every((town) => days.has(town)))
  return readings
}

export function pagePath(
  version: string,
  town: string,
  metal: Metal,
  page: number,
) {
  return `series/red/${version}/${towns.indexOf(town)}-${metal}-${page}.json`
}

export function checkPage(
  result: NetworkPage,
  index: NetworkIndex,
  town: string,
  metal: Metal,
  page: number,
) {
  const count = index.stats[town][metal].resultados
  requireData(
    result.version === index.version &&
      result.town === town &&
      result.metal === metal &&
      result.page === page &&
      Number.isSafeInteger(page) &&
      page >= 1 &&
      page <= Math.ceil(count / pageSize) &&
      result.rows.length ===
        Math.min(pageSize, count - (page - 1) * pageSize) &&
      seriesRows(result.rows, town, metal).length === result.rows.length,
  )
  checkRows(result.rows)
  return result
}
