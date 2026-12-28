import { date, exceedance } from './data'
import type { Mark, ReadingTone } from './readingMarks'
import photos from './riverPhotos.json'
import landscapes from './rios/paisajes.json'

export const coverPhotos = { ...photos, ...landscapes }
export type CoverPoint = {
  day: string
  label: string
  top: number | null
  mark?: Mark
  atLimit?: boolean
  boundary?: number
  tick?: string
  secondLine?: string
  id?: string
  selected?: boolean
}
export type CoverReport = {
  river: string
  title: string
  station: string
  place: string
  metal: string
  name: string
  source?: string
  note?: string
  result:
    | (ReturnType<typeof coverReading> & {
        week: CoverPoint[]
        independent?: boolean
        limits?: number[]
      })
    | null
}

// Los colores y la frase describen el parámetro elegido, nunca todo el río.
// Un «<» conserva su signo. Solo los valores exactos dan lugar a un múltiplo.
export function coverReading({
  day,
  name,
  amount,
  unit,
  tone,
  status,
  limit,
  maximum,
  value,
  range = false,
  use = 'riego',
}: {
  day: string
  name: string
  amount: string
  unit: string
  tone: ReadingTone
  status: 'above' | 'below' | 'within' | 'unknown'
  limit: string | null
  maximum?: number
  value?: number
  range?: boolean
  use?: string
}) {
  const factor =
    status === 'above' && maximum && value !== undefined
      ? exceedance(value, maximum)
      : undefined
  const target = range ? 'rango' : 'límite'
  const direction =
    status === 'above'
      ? 'sobre el'
      : status === 'below'
        ? 'bajo el'
        : range
          ? 'dentro del'
          : 'en el'
  const parameter = name.replace(/ total$/, '')
  const caption =
    status === 'unknown'
      ? parameter +
        (limit ? ' sin comparación concluyente' : ' sin referencia verificada')
      : parameter + ' ' + direction + ' ' + target + ' de ' + use
  const kind = (range ? 'Rango' : 'Límite') + ' de ' + use
  return {
    day,
    date: date(day),
    amount,
    unit,
    measured: [amount, unit].filter(Boolean).join(' '),
    tone,
    factor,
    caption,
    limit,
    kind,
    reference: limit
      ? kind + ' · ' + limit
      : 'Sin referencia verificada para esta medición',
  }
}
