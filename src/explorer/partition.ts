import type { Snapshot } from '../data'
import { pageSize, storageOrder, studyDays } from './model'
import type { Reading, Study, StudyIndex } from './types'

export type SqlPage = {
  study: string
  site: string
  parameter: string
  page: number
  positions: number[]
}

const identity = (p: Reading) =>
  JSON.stringify([p.site, p.day, p.time, p.sample, p.url])
const key = (s: string, site: string, parameter: string, page: number) =>
  JSON.stringify([s, site, parameter, page])

// Only runs in the generator or local development. A point's ordinal in the
// import is stable even when time, sample and row happen to coincide.
export function partition(
  studies: Study[],
  snapshot: Snapshot,
  write: (rows: Reading[]) => string,
  pages?: SqlPage[],
) {
  const sql = new Map(
    pages?.map((p) => [key(p.study, p.site, p.parameter, p.page), p.positions]),
  )
  if (pages && sql.size !== pages.length) throw Error('Página duplicada')
  const certificates = new Map(
    snapshot.batches.flatMap(({ samples, ...batch }) =>
      samples.map(
        (s) =>
          [
            JSON.stringify([batch.day, s.station, s.sample]),
            { ...batch, ...s },
          ] as const,
      ),
    ),
  )
  const directory = studies
    .filter((study) => study.points.length)
    .map((study) => {
      const index: StudyIndex = {
        days: studyDays(study),
        calendars: [],
        series: [],
      }
      const dates = new Map(index.days.map((d, i) => [d, i]))
      const calendars = new Map<string, number>()
      const groups = new Map<string, number[]>()
      const siblings = new Map<string, Reading[]>()
      study.points.forEach((p, i) => {
        const group = JSON.stringify([p.site, p.parameter])
        if (!groups.has(group)) groups.set(group, [])
        groups.get(group)!.push(i + 1)
        const sample = identity(p)
        if (!siblings.has(sample)) siblings.set(sample, [])
        siblings.get(sample)!.push(p)
      })
      for (const group of groups.values()) {
        group.sort(
          (a, b) =>
            storageOrder(study.points[b - 1], study.points[a - 1]) || b - a,
        )
        const { site, parameter } = study.points[group[0] - 1]
        const days = group.map((n) => dates.get(study.points[n - 1].day)!)
        const schedule = days.join(',')
        if (!calendars.has(schedule)) {
          calendars.set(schedule, index.calendars.length)
          index.calendars.push(days)
        }
        const files = []
        for (let start = 0; start < group.length; start += pageSize) {
          const k = key(study.id, site, parameter, files.length + 1)
          const expected = group.slice(start, start + pageSize)
          const positions = pages ? sql.get(k) : expected
          if (
            !positions ||
            positions.length !== expected.length ||
            positions.some((n, i) => n !== expected[i])
          )
            throw Error('PostgreSQL y el catálogo discrepan en ' + k)
          sql.delete(k)
          const rows = positions.map((n, i) => {
            const point = study.points[n - 1]
            const row: Reading = { ...point, position: start + i }
            const sample = siblings.get(identity(point))!
            if (sample.length > 1)
              row.siblings = sample.map((s) =>
                s.row === undefined
                  ? [s.parameter, s.raw]
                  : [s.parameter, s.raw, s.row],
              )
            if (study.id === 'sma') {
              row.certificate = certificates.get(
                JSON.stringify([point.day, point.site, point.sample]),
              )
              if (!row.certificate)
                throw Error('Falta el certificado de la muestra')
            }
            return row
          })
          files.push(write(rows))
        }
        // A date can straddle a physical page. Resolve a shared sample URL
        // without downloading adjacent pages or guessing between tied results.
        const splitDays = new Set(
          days.filter(
            (d, i) => i > 0 && i % pageSize === 0 && d === days[i - 1],
          ),
        )
        const splits: [number, string, string, number][] = []
        days.forEach((d, i) => {
          if (!splitDays.has(d)) return
          const p = study.points[group[i] - 1]
          splits.push([i, p.time, p.sample ?? '', p.row ?? 0])
        })
        index.series.push({
          site,
          parameter,
          calendar: calendars.get(schedule)!,
          pages: files,
          splits: splits.length ? splits : undefined,
        })
      }
      return { ...study, index, points: [] as Reading[] }
    })
  if (sql.size || !directory.length) throw Error('Páginas de otra edición')
  return directory
}
