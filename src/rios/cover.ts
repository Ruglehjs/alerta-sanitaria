import { date, limitLabel, num } from '../data'
import { coverReading, type CoverReport } from '../hero'
import { reference, valueLabel } from './measurements'
import {
  laboratory,
  comparable,
  quantity,
  sampleId,
  slug,
  unitLabel,
  type Result,
  type CoverSeries,
  type RiverCase,
} from './model'

export function sourceTitle(r: Result) {
  if (laboratory(r)) return laboratory(r)!
  if (r.fuente.includes('DGA')) return 'DGA'
  if (r.fuente.includes('SAG')) return 'SAG'
  if (r.fuente.includes('EULA')) return 'EULA · UdeC'
  if (r.fuente.includes('Biodiversa')) return 'Biodiversa'
  if (r.fuente.includes('Austral')) return 'UACh'
  if (r.fuente.includes('Barrick')) return 'Barrick'
  if (r.fuente.includes('Comisión Nacional')) return 'CONAMA'
  if (r.fuente.includes('Superintendencia') || r.fuente.includes('SMA'))
    return 'SMA'
  return r.fuente
}

// La etiqueta corta nunca sustituye el nombre original en la ficha o el menú.
export function shortPlace(r: Result, title: string) {
  const name = r.lugar
    .replace(title, '')
    .replace(/^[ ,·]+/, '')
    .replace(/^(en |a la altura de |a la |sector )/, '')
    .replace(/^(el |la |altura de la )/, '')
    .replace(/^después de la unión con el San Salvador, en /, '')
    .replace(
      /^después de la unión con la quebrada Barriales$/,
      'NE-3 · Barriales',
    )
    .replace(/^localidad de Río Blanco$/, 'Localidad Río Blanco')
    .replace(/^entrada del humedal$/, 'Entrada al humedal')
    .replace(/^salida del embalse Conchi$/, 'Salida embalse Conchi')
    .replace(/^M(\d+)$/, 'Punto M$1')
    .replace(/^Desembocadura del río .+$/, 'Desembocadura')
    .replace(/, punto testigo$/, ' · Testigo')
    .replace(
      /^zona de mezcla, aguas abajo de Planta Valdivia$/,
      'Mezcla · Planta Valdivia',
    )
    .replace(
      /^aguas arriba de la descarga de Planta Valdivia$/,
      'Antes de Planta Valdivia',
    )
    .replace(/^antes de la bocatoma de Celco$/, 'Antes de bocatoma Celco')
    .replace(
      /^(?:A|a)guas arriba de la unión del Choapa con la quebrada de Quilmenco$/,
      'Antes de Quilmenco',
    )
    .replace(
      /^(?:A|a)guas abajo de la unión del Choapa con la quebrada de Quilmenco$/,
      'Después de Quilmenco',
    )
    .replace(
      /^400 m aguas arriba de la descarga de Watt’s$/,
      '400 m antes de Watt’s',
    )
    .replace(/^aguas arriba de la descarga de Watt’s$/, 'Antes de Watt’s')
    .replace(/^aguas abajo de la descarga de Watt’s$/, 'Después de Watt’s')
    .replace(/^antes de la unión con el río /, 'Antes del ')
    .replace(/^después de la unión con el estero /, 'Después del ')
    .replace(/^después del estero Manzanito$/, 'Después del Manzanito')
  return name.slice(0, 1).toUpperCase() + name.slice(1)
}

export function regionalReading(r: Result) {
  const { levels, status, tone } = reference(r)
  const range = levels.length === 2
  const [max] = levels
  const coliforms = r.parametro === 'Coliformes fecales' && !!max
  const limit = range
    ? '5,5 a 9,0'
    : max === undefined
      ? null
      : coliforms
        ? num(max) + unitLabel(r)
        : limitLabel(max)
  return coverReading({
    day: r.fecha,
    name: r.parametro,
    amount: quantity(r),
    unit: unitLabel(r).trim(),
    tone,
    status,
    limit,
    range,
    maximum: range ? undefined : max,
    value: r.signo === '=' ? r.valor : undefined,
  })
}

export function regionalReport(
  current: RiverCase,
  selected: CoverSeries,
  options: CoverSeries[],
): CoverReport {
  const r = selected.sample
  const { levels } = reference(r)
  const coliforms = r.parametro === 'Coliformes fecales' && levels.length > 0
  const lab = laboratory(r)
  const peers = lab
    ? options.filter(
        ({ sample: s }) =>
          comparable(r, s) &&
          r.lugar === s.lugar &&
          r.fecha === s.fecha &&
          r.hora === s.hora &&
          laboratory(s),
      )
    : []
  const independent = peers.length > 1
  const entries = independent
    ? peers.map((p) => p.points.at(-1)!)
    : selected.points
  const differentYears = entries.some(
    (p) => p.day.slice(0, 4) !== r.fecha.slice(0, 4),
  )
  const sameDay = entries.every((p) => p.day === r.fecha)
  const scale =
    Math.max(...entries.map((p) => p.amount ?? p.bound ?? 0), ...levels, 0) || 1
  const y = (n: number) => 100 * (1 - n / scale)
  const week = entries.map(
    ({ day, hour, id, label, amount, bound, qualifier }, i) => ({
      mark: {
        tone: reference({
          ...r,
          valor: amount ?? bound!,
          signo: qualifier ?? '=',
        }).tone,
        qualifier,
      },
      atLimit: levels.length === 1 && amount === levels[0],
      day,
      id,
      label,
      selected: id === sampleId(r),
      tick: independent
        ? laboratory(peers[i].sample)
        : sameDay && hour
          ? hour + ' h'
          : date(day, false),
      secondLine: differentYears ? day.slice(0, 4) : undefined,
      top: amount == null ? null : y(amount),
      boundary: bound === undefined ? undefined : y(bound),
    }),
  )
  return {
    title: current.nombre,
    place: shortPlace(r, current.nombre),
    river: current.id,
    station: current.id,
    metal: slug(valueLabel(r)),
    source: sourceTitle(r),
    name: r.parametro,
    note: lab
      ? 'Preliminar · Según la PUCV'
      : coliforms
        ? 'Solo para frutas y verduras a ras de suelo que suelen comerse crudas.'
        : r.caso === 'estrecho'
          ? 'Sensor de Barrick · ' + r.hora + ' h'
          : undefined,
    result: {
      ...regionalReading(r),
      independent,
      week,
      limits: levels.map(y),
    },
  }
}
