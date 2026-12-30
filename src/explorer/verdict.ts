import type { Mark, ReadingTone } from '@/readingMarks'
import { exceedance, num } from '@/data'
import { assess, referenceFor } from '@/irrigation'
import { unconfirmedFraction } from '@/aportes/monitoreo'
import { refLabel } from './model'
import type { Display, Reading, Reference } from './types'

interface Verdict {
  tone: 'above' | 'within' | 'neutral'
  title: string
  detail: string
  disputed?: boolean
}

// Redondear solo la comparación, sin presentar una diferencia como igualdad.
function percentage(value: number, maximum: number) {
  const percent = Math.round((value / maximum) * 10_000) / 100
  if (percent === 100 && value !== maximum)
    return value > maximum ? 'Más del 100' : 'Menos del 100'
  if (percent === 0 && value > 0) return 'Menos del 0,01'
  return num(percent)
}

function compareLimit(ref: Reference, { value, limit }: Reading): Verdict {
  const label = 'el límite de ' + ref.use
  const amount = refLabel(ref)
  const context = ref.preliminary
    ? 'Preliminar · '
    : ref.use === 'captación'
      ? 'Agua cruda · '
      : ''

  // «<» acota el valor real, pero no permite calcular un múltiplo.
  if (value === null) {
    if (limit === null || limit > ref.value)
      return {
        tone: 'neutral',
        title: 'Sin conclusión',
        detail: context + `«<» no indica si supera ${label} (${amount}).`,
      }
    return {
      tone: 'within',
      title: 'Bajo ' + label,
      detail: context + `Límite de ${amount} · Valor exacto desconocido`,
    }
  }

  const above = value > ref.value
  const factor = above ? exceedance(value, ref.value) : null
  const comparison =
    factor && factor !== '> 1'
      ? factor + ' veces el límite'
      : percentage(value, ref.value) + ' % del límite'
  return {
    tone: above ? 'above' : 'within',
    title: (above ? 'Sobre ' : value === ref.value ? 'En ' : 'Bajo ') + label,
    detail: context + comparison + ' (' + amount + ')',
  }
}

export function verdict(
  display: Display,
  reading: Reading = display.selected,
): Verdict {
  const { parameter, value, limit } = reading
  const { primary, secondary, reference, unit } = display
  if (
    parameter !== display.selected.parameter ||
    (reading.study !== primary.study.id &&
      reading.study !== secondary?.study.id)
  )
    return {
      tone: 'neutral',
      title: 'Sin referencia',
      detail: 'La toma no corresponde a esta serie.',
    }

  if (
    reading.study === 'laboratorio' &&
    reading.site === 'RM-LA' &&
    reading.day === '2026-12-17' &&
    reading.parameter === 'turb' &&
    reading.url.endsWith('423-26.pdf') &&
    reading.value === 8646
  )
    return {
      tone: 'neutral',
      disputed: true,
      title: 'La DGA y el Minsal difieren',
      detail:
        'Mostramos la turbiedad del informe 423/26. El 29, el Minsal indicaba 86,46 NTU para el 17 de diciembre, sin hora. No se ha confirmado que sea la misma muestra.',
    }

  if (unconfirmedFraction(reading))
    return {
      tone: 'neutral',
      title: 'Fracción sin confirmar',
      detail:
        'El informe 423/26 de la DGA no indica si este valor corresponde al metal total.',
    }

  const irrigation =
    primary.study.area === 'rio' || primary.study.area === 'riego'
  if (reference && unit === 'mg/L')
    return compareLimit(
      reading.preliminary ? { ...reference, preliminary: true } : reference,
      reading,
    )

  if (irrigation) {
    const guide = referenceFor({ code: parameter, unit })
    if (guide.kind === 'range') {
      if (value === null && (limit === null || limit > guide.min))
        return {
          tone: 'neutral',
          title: 'Sin conclusión',
          detail: guide.label + ' · Valor exacto desconocido',
        }
      const below = value === null || value < guide.min
      const above = value !== null && value > guide.max
      return {
        // El mismo tono señala ambos extremos fuera del rango.
        tone: below || above ? 'above' : 'within',
        title: below
          ? 'Bajo el rango de riego'
          : above
            ? 'Sobre el rango de riego'
            : 'Dentro del rango de riego',
        detail:
          guide.label + (value === null ? ' · Valor exacto desconocido' : ''),
      }
    }
    if (guide.kind === 'salinity')
      return {
        tone: 'neutral',
        title: 'Tramo orientativo de riego',
        detail:
          value === null
            ? 'Valor exacto desconocido'
            : `${assess(guide, reading.raw).label} ${unit} a 25 °C`,
      }
  }

  return {
    tone: 'neutral',
    title: 'Sin referencia',
    detail: parameter.endsWith('x')
      ? 'No se indica si se midió el total o solo la parte disuelta.'
      : irrigation && (parameter === 'mnd' || parameter === 'cud')
        ? 'El límite de riego se aplica al total.'
        : 'No se indica un límite para este parámetro.',
  }
}

const tones: Record<Verdict['tone'], ReadingTone> = {
  above: 'high',
  within: 'ok',
  neutral: 'unknown',
}

export function readingMark(
  display: Display,
  reading: Reading,
  regionalTone?: ReadingTone,
): Mark {
  return {
    tone: regionalTone ?? tones[verdict(display, reading).tone],
    qualifier:
      reading.value === null
        ? reading.raw.startsWith('>')
          ? '>'
          : '<'
        : undefined,
  }
}
