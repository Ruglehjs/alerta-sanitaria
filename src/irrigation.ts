import { irrigationMaxima, limitLabel, exceedance } from './data'
import first from '../public/data/riego.json'

// Si hay dos turnos, el sufijo de riego-AAAA-MM-DD incluye el código de campaña.
// Se conserva la URL de la primera publicación y el orden de columnas de cada informe.
type InitialSite = (typeof first)['sites'][number]
type Minute = (typeof first)['source'] & {
  published?: string | null
  checkedAt?: string
}
type Reading = Omit<InitialSite['samples'][number], 'values'> & {
  values: (string | null)[]
  source?: Minute
}
type Analyte = (typeof first)['parameters'][number] & {
  page?: number
  source?: Minute
}
type Report = Omit<
  typeof first,
  'sites' | 'parameters' | 'additional' | 'source'
> & {
  parameters: Analyte[]
  source: Minute
  sites: (Omit<InitialSite, 'samples' | 'code'> & {
    code: string | null
    pointType?: string
    samples: Reading[]
  })[]
  gatesCalendar?: string
  campaign?: string
  slot?: string
  note?: string
}
export type Campaign = Report & { url: string }
export type Canal = Report['sites'][number]
const reports = import.meta.glob<Report>('../public/data/riego-*.json', {
  eager: true,
  import: 'default',
})
export const campaigns: Campaign[] = [
  { ...first, url: '/data/riego.json' },
  ...Object.entries(reports).map(([path, report]) => ({
    ...report,
    url: '/data/' + path.split('/').at(-1),
  })),
].sort(
  (a: Campaign, b: Campaign) =>
    b.day.localeCompare(a.day) ||
    (b.campaign ?? '').localeCompare(a.campaign ?? '', 'es', { numeric: true }),
)

// Una campaña puede citar minutas distintas por turno. Enlazar la primera
// página con datos de cada original para el parámetro consultado.
export function campaignSources(c: Campaign, column?: number) {
  const sources = new Map<string, { source: Minute; href: string }>()
  for (const site of c.sites) {
    for (const sample of site.samples) {
      for (const [i, parameter] of c.parameters.entries()) {
        if ((column !== undefined && i !== column) || sample.values[i] == null)
          continue
        const source = parameter.source ?? sample.source ?? c.source
        if (sources.has(source.pdf)) continue
        const page =
          column === undefined ? sample.page : (parameter.page ?? sample.page)
        sources.set(source.pdf, { source, href: source.pdf + '#page=' + page })
      }
    }
  }
  return [...sources.values()]
}

export function magnitude(value?: string | null) {
  if (!value || !/^\d+(?:\.\d{3})*(?:,\d+)?$/.test(value)) return null
  const number = Number(value.replaceAll('.', '').replace(',', '.'))
  return Number.isFinite(number) ? number : null
}

export const irrigationSource =
  'https://repositoriodirplan.mop.gob.cl/biblioteca/server/api/core/bitstreams/bf8f20f3-e7e4-41e2-b7b4-da0640b97640/content#page=36'
type Parameter = Report['parameters'][number]
// El catálogo y la tabla del primer informe municipal comparten los códigos.
// El segundo informe no identifica la fracción y queda fuera de esta lista.
export const municipalCodes: Record<string, string> = {
  Manganeso: 'mn',
  Cobre: 'cu',
  Cadmio: 'cd',
  Hierro: 'fe',
  Cobalto: 'co',
  Aluminio: 'al',
  Zinc: 'zn',
  Níquel: 'ni',
  pH: 'ph',
}

type Reference =
  | { kind: 'max'; max: number; label: string }
  | { kind: 'range'; min: number; max: number; label: string }
  | { kind: 'salinity'; label: string }
  | { kind: 'none'; label: string }

// NCh 1333. Solo comparar magnitudes de la misma unidad y fracción.
export function referenceFor({
  code,
  unit,
}: Pick<Parameter, 'code' | 'unit'>): Reference {
  const key = code.toLowerCase()
  if (unit === 'mg/L' && Object.hasOwn(irrigationMaxima, key)) {
    const max = irrigationMaxima[key as keyof typeof irrigationMaxima]
    return { kind: 'max', max, label: 'Máx. ' + limitLabel(max) }
  }
  if (key === 'ph' && !unit)
    return { kind: 'range', min: 5.5, max: 9, label: 'Rango 5,5 a 9,0' }
  if (key === 'ce' && unit === 'µS/cm')
    return { kind: 'salinity', label: 'Tramos a 25 °C' }
  return { kind: 'none', label: 'Sin referencia' }
}

export const conductivityBands = [
  { max: 750, label: '≤ 750', note: 'En general, sin efectos perjudiciales.' },
  {
    max: 1500,
    label: '> 750 a 1.500',
    note: 'Posibles efectos en cultivos sensibles.',
  },
  {
    max: 3000,
    label: '> 1.500 a 3.000',
    note: 'Posibles efectos en muchos cultivos.',
  },
  {
    max: 7500,
    label: '> 3.000 a 7.500',
    note: 'Cultivos tolerantes con manejo cuidadoso.',
  },
]

export function assess(ref: Reference, raw?: string | null) {
  const n = magnitude(raw)
  if (n === null)
    return {
      level: 'neutral',
      label: raw?.trim().startsWith('<') ? 'Sin cuantificar' : 'Sin comparar',
    }
  if (ref.kind === 'none') return { level: 'neutral', label: ref.label }
  if (ref.kind === 'salinity') {
    const band = conductivityBands.find((b) => n <= b.max)
    return { level: 'neutral', label: band?.label ?? '> 7.500' }
  }
  if (ref.kind === 'range' && n < ref.min)
    return { level: 'high', label: 'Bajo el rango' }
  if (n > ref.max)
    return ref.kind === 'range'
      ? { level: 'high', label: 'Sobre el rango' }
      : { level: 'high', label: 'Sobre', factor: exceedance(n, ref.max) }
  return { level: 'within', label: 'Dentro' }
}
