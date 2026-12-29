import { ultimaNoticia, type Actualidad, type Novedad } from './actualidad'
import {
  keyAt,
  link,
  order,
  pretty,
  refLabel,
  selectData,
} from './explorer/model'
import type { Reading, Study } from './explorer/types'
import { verdict } from './explorer/verdict'
import { newsRows } from './reports'

// Las rondas de riego pueden tener turno sin hora. Para varios parámetros
// de una misma toma se conserva la preferencia de Inicio por el manganeso.
function preferir(p: Reading, actual: Reading) {
  if (p.day !== actual.day) return p.day > actual.day
  if (p.slot && actual.slot && p.slot !== actual.slot)
    return order(p, actual) > 0
  if (p.time !== actual.time) return p.time > actual.time
  return (
    p.study === actual.study &&
    p.site === actual.site &&
    p.sample === actual.sample &&
    p.parameter === 'mn' &&
    actual.parameter !== 'mn'
  )
}

// La fecha del documento o de la consulta no adelanta la toma. El catálogo
// incluye estudios del Maipo y la DGA informa puntos de ambas cuencas.
function ultimaLectura(estudios: Study[]) {
  let ultima: Reading | undefined
  for (const estudio of estudios) {
    if (estudio.mode === 'max' || ['maipo', 'cuncumen'].includes(estudio.id))
      continue
    for (const p of estudio.points) {
      if (estudio.area === 'rio' && /\bMaipo\b/i.test(p.site)) continue
      if (!ultima || preferir(p, ultima)) ultima = p
    }
  }
  return ultima
}

function medicion(estudios: Study[], p: Reading): Novedad {
  const { display, state } = selectData(estudios, {
    study: p.study,
    site: p.site,
    metal: p.parameter,
    ...keyAt(p),
  })
  const { study, label } = display.primary
  const { title, detail, tone } = verdict(display)
  const ref = display.reference
  const comparacion =
    ref && tone !== 'neutral'
      ? title + ' de ' + refLabel(ref) + '.'
      : title + ' · ' + detail
  const captacion = study.area === 'captacion'
  const fuente = captacion ? p.source : study.short
  const preliminar = p.preliminary || ref?.preliminary || study.id === 'pre'
  return {
    fecha: p.day,
    titulo: label + ' · ' + display.parameter + ' ' + pretty(p),
    fuente: [
      preliminar && !fuente.includes('Preliminar') && 'Preliminar',
      fuente,
      p.time ? (captacion ? 'Lectura puntual, ' : '') + p.time + '\u00a0h' : p.slot,
    ]
      .filter(Boolean)
      .join(' · '),
    detalle: [
      captacion && 'Agua cruda antes del tratamiento.',
      study.area === 'potable' && 'Red de agua potable.',
      study.area === 'riego' && 'Agua de riego.',
      comparacion,
      captacion &&
        'El nivel debe mantenerse bajo esa referencia operativa. Una lectura aislada no confirma la reanudación de la captación.',
    ]
      .filter(Boolean)
      .join(' '),
    href: link(state),
  }
}

export function actualidadMapocho(
  estudios: Study[],
  notas = newsRows('Todas'),
): Actualidad {
  const lectura = ultimaLectura(estudios)
  const noticias = notas
    .filter((row) => !row[6] || row[6] === 'mapocho')
    .map(([fecha, tipo, fuente, titulo, , url]) => ({
      fecha,
      tipo,
      fuente,
      titulo,
      url,
    }))
  return {
    caso: ultimaNoticia('mapocho', noticias, lectura?.url),
    medicion: lectura && medicion(estudios, lectura),
  }
}
