import {
  limits,
  metals,
  type Metal,
  limitLabel,
  series,
  riverForStation,
  stations,
  value,
  type Reading,
  type Snapshot,
  type Station,
} from './data'

import { coverReading } from './hero'

const dayMs = 86400000

function comparison(reading: Reading, limit?: number) {
  if (limit === undefined || (reading.op === '<' && reading.value > limit))
    return { status: 'unknown', tone: 'unknown' } as const
  if (reading.op === '<' || reading.value < limit)
    return { status: 'below', tone: 'ok' } as const
  if (reading.value === limit) return { status: 'within', tone: 'ok' } as const
  return { status: 'above', tone: 'high' } as const
}

// La portada y la imagen compartida usan la misma semana de calendario.
// Un día ausente o un resultado «<» interrumpen la línea sin sustituirse por cero.
export function riverReport(
  station: Station,
  data?: Snapshot,
  metal: Metal = 'mn',
) {
  const river = riverForStation(station)
  const title = {
    mapocho: 'Río Mapocho',
    'yerba-loca': 'Estero Yerba Loca',
    'san-francisco': 'Estero San Francisco',
  }[river]
  const place = stations[station].split(' · ')[1]
  const name = metals[metal][1]
  const identity = { station, river, title, place, metal, name } as const
  const points = data ? series(data, station) : []
  const latest = points.at(-1)
  if (!latest) return { ...identity, result: null }

  const limit = limits[metal]
  const end = Date.parse(latest.day)
  const week = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(end - (6 - index) * dayMs).toISOString().slice(0, 10)
    const sample = points.find((p) => p.day === day)
    const reading = sample?.results[metal]
    return {
      day,
      sample,
      mark: reading
        ? {
            tone: comparison(reading, limit).tone,
            qualifier: reading.op === '<' ? reading.op : undefined,
          }
        : undefined,
      atLimit: reading?.op === '=' && reading.value === limit,
      bound: reading?.op === '<' ? reading.value : undefined,
      amount: reading?.op === '=' ? reading.value : null,
      label: reading ? value(reading) : '—',
    }
  })
  const max =
    Math.max(
      limit ?? 0,
      ...week.map(({ amount, bound }) => amount ?? bound ?? 0),
    ) || 1
  const y = (n: number) => 100 * (1 - n / max)
  const reading = latest.results[metal]
  return {
    ...identity,
    result: {
      ...coverReading({
        day: latest.day,
        name,
        amount: value(reading),
        unit: 'mg/L',
        ...comparison(reading, limit),
        maximum: limit,
        value: reading.op === '=' ? reading.value : undefined,
        limit: limit === undefined ? null : limitLabel(limit),
      }),
      limits: limit === undefined ? [] : [y(limit)],
      week: week.map(({ amount, bound, ...item }) => ({
        ...item,
        top: amount === null ? null : y(amount),
        boundary: bound === undefined ? undefined : y(bound),
      })),
    },
  }
}

export type RiverReport = ReturnType<typeof riverReport>
export type RiverResult = NonNullable<RiverReport['result']>
