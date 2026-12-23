import {
  compare,
  date,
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
  const { factor, text } = compare(metal, reading)
  const limit = limits[metal]
  const reference = limit === undefined ? null : limitLabel(limit)
  return {
    ...identity,
    result: {
      day: latest.day,
      date: date(latest.day),
      factor,
      amount: value(reading),
      caption: factor
        ? 'el límite de ' + name.split(' ')[0].toLowerCase() + ' para riego'
        : text,
      measured: value(reading) + ' mg/L',
      limit: reference,
      reference: reference
        ? 'Límite de riego · ' + reference
        : 'Sin referencia de riego para esta fracción',
      week: week.map(({ amount, ...item }) => ({
        ...item,
        top: amount === null ? null : 100 * (1 - amount / max),
      })),
    },
  }
}

export type RiverReport = ReturnType<typeof riverReport>
export type RiverResult = NonNullable<RiverReport['result']>
