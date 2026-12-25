import { irrigationMaxima, limitLabel } from '../data'
import maipo from '../explorer/data/maipo-2026-12-20.json'
import { laboratory, sampleId, type Result } from './model'

export { study, comparable, atSite, laboratory, timeSeries } from './model'

export const irrigationStandard =
  'https://radiojgm.uchile.cl/wp-content/uploads/2021/12/NCh1333-1978_Mod-1987.pdf'

// NCh 1333, tabla 1. Para los metales y el arsénico se exige la fracción total.
const totals = new Map([
  ['Arsénico total', irrigationMaxima.as],
  ['Cobre total', irrigationMaxima.cu],
  ['Manganeso total', irrigationMaxima.mn],
  ['Hierro total', irrigationMaxima.fe],
  ['Cadmio total', irrigationMaxima.cd],
  ['Zinc total', irrigationMaxima.zn],
  ['Plomo total', 5],
  ['Mercurio total', 0.001],
  ['Cromo total', 0.1],
])
const ions = new Map([
  ['Cloruro', 200],
  ['Fluoruro', 1],
  ['Sulfato', irrigationMaxima.so4],
])

export function valueLabel(r: Result) {
  const lab = laboratory(r)
  return r.parametro + (lab ? ' · ' + lab : '')
}

export function choose(rows: Result[], id: string | null) {
  return (id && rows.find((s) => sampleId(s) === id)) || rows[0]
}

export type Reference = {
  levels: number[]
  text: string
  status: 'above' | 'within' | 'below' | 'unknown'
  tone: 'high' | 'ok' | 'unknown'
}

function range(r: Result): Reference {
  const min = 5.5
  const max = 9
  let status: Reference['status']
  if (r.signo === '<') status = r.valor <= min ? 'below' : 'unknown'
  else if (r.signo === '>') status = r.valor >= max ? 'above' : 'unknown'
  else if (r.valor < min) status = 'below'
  else if (r.valor > max) status = 'above'
  else status = 'within'
  const label = {
    above: 'Sobre el rango',
    below: 'Bajo el rango',
    within: 'Dentro del rango',
    unknown: 'Sin conclusión para el rango',
  }[status]
  return {
    status,
    tone:
      status === 'unknown' ? 'unknown' : status === 'within' ? 'ok' : 'high',
    levels: [min, max],
    text: label + ' de pH para riego (5,5 a 9,0).',
  }
}

function maximum(r: Result, max: number, description: string): Reference {
  let status: Reference['status']
  if (r.signo === '<') status = r.valor <= max ? 'below' : 'unknown'
  else if (r.signo === '>') status = r.valor >= max ? 'above' : 'unknown'
  else if (r.valor > max) status = 'above'
  else if (r.valor < max) status = 'below'
  else status = 'within'
  const lead = {
    above: 'Sobre',
    below: 'Bajo',
    within: 'En',
    unknown: 'No se puede determinar si se supera',
  }[status]
  return {
    status,
    tone: status === 'unknown' ? 'unknown' : status === 'above' ? 'high' : 'ok',
    levels: [max],
    text: lead + ' el límite ' + description + '.',
  }
}

export function reference(r: Result): Reference {
  const unknown: Reference = {
    status: 'unknown',
    tone: 'unknown',
    levels: [],
    text: 'No hay un límite de uso verificado para este resultado.',
  }
  if (!Number.isFinite(r.valor) || !['=', '<', '>'].includes(r.signo))
    return unknown
  if (r.parametro === 'pH' && r.unidad === 'sin unidad' && r.fraccion === null)
    return range(r)
  if (r.valor < 0 || (r.valor === 0 && r.signo === '<')) return unknown
  // El punto 6.2 solo describe el riego de estos cultivos.
  if (
    r.parametro === 'Coliformes fecales' &&
    r.unidad === 'NMP/100 mL' &&
    r.fraccion === null
  )
    return maximum(
      r,
      1000,
      'de 1.000 NMP/100 mL para regar frutas y verduras que crecen a ras de suelo y suelen comerse crudas',
    )
  if (r.unidad !== 'mg/L') return unknown

  // La figura 2 hace esta comparación sin identificar la fracción. Se
  // reproduce solo para la campaña y los laboratorios de la propia figura.
  if (
    r.fraccion === null &&
    r.fecha === maipo.day &&
    r.url === maipo.figure &&
    laboratory(r) &&
    ['Cobre', 'Manganeso'].includes(r.parametro)
  )
    return maximum(
      r,
      Number(maipo.irrigation.replace(',', '.')),
      'para riego de ' +
        maipo.irrigation +
        '\u00a0mg/L según la comparación preliminar de la PUCV',
    )

  const max =
    r.fraccion === 'total'
      ? totals.get(r.parametro)
      : r.fraccion === null
        ? ions.get(r.parametro)
        : undefined
  if (max === undefined) return unknown
  return maximum(
    r,
    max,
    'para riego de ' + limitLabel(max).replace(' ', '\u00a0'),
  )
}
