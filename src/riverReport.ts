import {
  limits,
  metals,
  type Metal,
  limitLabel,
  series,
  riverForStation,
  stations,
  value,
  type Snapshot,
  type Station,
} from './data'

import { coverReading } from './hero'

const dayMs = 86400000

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

  const end = Date.parse(latest.day)
  const week = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(end - (6 - index) * dayMs).toISOString().slice(0, 10)
    const sample = points.find((p) => p.day === day)
    const reading = sample?.results[metal]
    return {
      day,
      sample,
      amount: reading?.op === '=' ? reading.value : null,
      label: reading ? value(reading) : '—',
    }
  })
  const max = Math.max(...week.map(({ amount }) => amount ?? 0)) || 1
  const reading = latest.results[metal]
  const limit = limits[metal]
  const status =
    limit === undefined || (reading.op === '<' && reading.value > limit)
      ? 'unknown'
      : reading.op === '<' || reading.value < limit
        ? 'below'
        : reading.value === limit
          ? 'within'
          : 'above'
  return {
    ...identity,
    result: {
      ...coverReading({
        day: latest.day,
        name,
        amount: value(reading),
        unit: 'mg/L',
        status,
        tone:
          status === 'unknown' ? 'unknown' : status === 'above' ? 'high' : 'ok',
        maximum: limit,
        value: reading.op === '=' ? reading.value : undefined,
        limit: limit === undefined ? null : limitLabel(limit),
      }),
      limits:
        limit !== undefined &&
        limit <= max &&
        week.some((r) => r.amount !== null)
          ? [100 * (1 - limit / max)]
          : [],
      week: week.map(({ amount, ...item }) => ({
        ...item,
        top: amount === null ? null : 100 * (1 - amount / max),
      })),
    },
  }
}

export type RiverReport = ReturnType<typeof riverReport>
export type RiverResult = NonNullable<RiverReport['result']>
