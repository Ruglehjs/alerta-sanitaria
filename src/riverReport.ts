import {
  compare,
  date,
  manganeseLimit,
  num,
  series,
  stations,
  value,
  type Snapshot,
  type Station,
} from './data'

const dayMs = 86400000

// La portada y la imagen compartida usan la misma semana de calendario.
// Un día ausente o un resultado «<» interrumpen la línea sin sustituirse por cero.
export function riverReport(station: Station, data?: Snapshot) {
  const river =
    station === 'RM-LA'
      ? 'mapocho'
      : station === 'YL-ASF'
        ? 'yerba-loca'
        : 'san-francisco'
  const title = {
    mapocho: 'Río Mapocho',
    'yerba-loca': 'Estero Yerba Loca',
    'san-francisco': 'Estero San Francisco',
  }[river]
  const place = stations[station].split(' · ')[1]
  const identity = { station, river, title, place } as const
  const points = data ? series(data, station) : []
  const latest = points.at(-1)
  if (!latest) return { ...identity, result: null }

  const end = Date.parse(latest.day)
  const week = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(end - (6 - index) * dayMs).toISOString().slice(0, 10)
    const sample = points.find((p) => p.day === day)
    const reading = sample?.results.mn
    return {
      day,
      sample,
      amount: reading?.op === '=' ? reading.value : null,
      label: reading ? value(reading) : '—',
    }
  })
  const max = Math.max(...week.map(({ amount }) => amount ?? 0)) || 1
  const reading = latest.results.mn
  const factor = compare('mn', reading).factor
  return {
    ...identity,
    result: {
      day: latest.day,
      date: date(latest.day),
      factor,
      caption: factor
        ? 'el límite de manganeso para riego'
        : 'de manganeso total en el agua',
      measured: value(reading) + ' mg/L',
      limit: num(manganeseLimit, 2) + ' mg/L',
      week: week.map(({ amount, ...item }) => ({
        ...item,
        top: amount === null ? null : 100 * (1 - amount / max),
      })),
    },
  }
}

export type RiverReport = ReturnType<typeof riverReport>
export type RiverResult = NonNullable<RiverReport['result']>
