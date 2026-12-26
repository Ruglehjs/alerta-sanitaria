// La lámina aporta segundos civiles. Se usan coordenadas UTC para sumar segundos
// sin convertir la hora del gráfico a la zona horaria del lector.
import { chartPath } from './informe'
import type record from '../explorer/data/colina-2019.json'

export type Record2019 = typeof record
export interface Moment {
  second: number
  flow: boolean
  sources: boolean
}
export const duration = 2700
export const crossing = 1349
// Un archivo incompleto no permite calcular el exceso al cruzar la medianoche.
export function isComplete(data: unknown): data is Record2019 {
  if (!data || typeof data !== 'object') return false
  const row = data as Partial<Record2019>
  return (
    row.inicio === '2019-01-01T23:30:00' &&
    row.pasoSegundos === 1 &&
    row.capacidad === 428.7 &&
    [row.acumulado, row.entrada, row.salida].every(
      (values) =>
        Array.isArray(values) &&
        values.length === duration + 1 &&
        values.every(Number.isSafeInteger),
    )
  )
}

export function readMoment(q: URLSearchParams): Moment {
  const n = q.get('segundo')
  return {
    second:
      n && /^\d{1,4}$/.test(n) && Number(n) <= duration ? Number(n) : duration,
    flow: q.get('parametro') === 'caudal',
    sources: q.get('vista') === 'fuentes',
  }
}

export function colinaPath(at?: Moment) {
  const q = new URLSearchParams({ estudio: 'colina' })
  if (at?.flow) q.set('parametro', 'caudal')
  if (at && at.second !== duration) q.set('segundo', String(at.second))
  if (at?.sources) q.set('vista', 'fuentes')
  return chartPath + '?' + q
}

export function clockAt(record: Record2019, second: number) {
  const ms =
    Date.parse(record.inicio + 'Z') + second * record.pasoSegundos * 1000
  const iso = new Date(ms).toISOString()
  return { time: iso.slice(11, 19), day: iso.slice(0, 10) }
}

const decimal = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 3 })
export const format = (n: number) => decimal.format(n / 1000)
export function describe(record: Record2019, at: Moment) {
  const { day, time } = clockAt(record, at.second)
  const when = (day.endsWith('01') ? '1' : '2') + ' ene 2019 · ' + time
  const volume = record.acumulado[at.second]
  const excess = Math.max(0, volume - Math.round(record.capacidad * 1000))
  const readings = at.flow
    ? [
        { name: 'Entrada', value: record.entrada[at.second] },
        { name: 'Salida', value: record.salida[at.second] },
      ]
    : [{ name: 'Volumen antes de descontar la contención', value: volume }]
  const unit = at.flow ? 'L/s' : 'm³'
  const result = readings
    .map((r) => r.name + ' ' + format(r.value) + ' ' + unit)
    .join(' · ')
  const detail =
    excess > 0
      ? 'Exceso calculado de ' + format(excess) + ' m³'
      : 'El volumen aún no supera la capacidad de contención'
  return { when, readings, unit, result, detail }
}

export function exportColina(record: Record2019) {
  const header =
    'Fecha del archivo;Hora del archivo;Entrada (L/s);Salida (L/s);Acumulado (m³);Capacidad del pretil (m³);Fuente'
  const rows = record.acumulado.map((n, i) => {
    const { day, time } = clockAt(record, i)
    return [
      day,
      time,
      format(record.entrada[i]),
      format(record.salida[i]),
      format(n),
      decimal.format(record.capacidad),
      'Archivos filtrados de Anglo American · presentación 50 · lámina 10 · gráfico 1',
    ].join(';')
  })
  const file = new Blob(['\uFEFF', [header, ...rows].join('\r\n')], {
    type: 'text/csv;charset=utf-8',
  })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(file)
  a.download = 'colina-2019-volumen-y-caudales.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
