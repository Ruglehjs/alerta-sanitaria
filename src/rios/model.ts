export interface Evidence {
  fecha: string
  fuente: string
  documento: string
  url: string
  ubicacion: string
  publicacion: string | null
  consulta: string
}

export interface RiverCase {
  id: string
  nombre: string
  lugar: string
  region: string
  resumen: string
  pendiente: string
  hitos: (Evidence & { titulo: string; tituloAnterior?: string; texto: string })[]
}

export interface Article extends Evidence {
  caso: string
  titulo: string
  texto: string
  tipo: string
}

export interface Result extends Evidence {
  estudio?: string
  alcance?: string
  original?: string
  fila?: number
  caso: string
  lugar: string
  hora: string | null
  parametro: string
  fraccion: string | null
  valor: number
  signo: string
  unidad: string
  metodo: string | null
  muestra: string | null
}

export interface Station {
  caso: string
  rio: string
  codigo: string
  nombre: string
  comuna: string
  cuenca: string
  latitud: number
  longitud: number
  fila: number
  fecha: string
  url: string
  consulta: string
}

export const caseSections = [
  'mediciones',
  'cronologia',
  'noticias',
  'fuentes',
] as const
export type CaseSection = 'rio' | (typeof caseSections)[number]
export type RiverOption = Pick<RiverCase, 'id' | 'nombre'>

export function riverOptions(cases: RiverCase[]): RiverOption[] {
  const byName = cases
    .map(({ id, nombre }) => ({ id, nombre }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
  return [{ id: 'mapocho', nombre: 'Río Mapocho' }, ...byName]
}

export function sectionPath(id: string, section: CaseSection = 'rio') {
  const base = id === 'mapocho' ? '' : '/rios/' + id
  return base + (section === 'rio' ? '' : '/' + section) || '/'
}

// Los enlaces enviados antes de la separación aún llevan el cauce en el
// identificador de la muestra. Sin muestra, el caso abría el Aconcagua.
export function previousRiverLink(url: URL) {
  const route = /^\/rios\/([a-z-]+)\/?$/.exec(url.pathname)
  if (!route) return
  const wasCombined = route[1] === 'blanco-aconcagua'
  const sample = url.searchParams.get('dato') ?? ''
  const id = wasCombined
    ? sample.includes('-rio-blanco-')
      ? 'blanco'
      : 'aconcagua'
    : route[1]
  const section =
    url.hash === '#cronologia'
      ? 'cronologia'
      : sample || url.hash === '#mediciones'
        ? 'mediciones'
        : 'rio'
  if (wasCombined || section !== 'rio')
    return (
      sectionPath(id, section) +
      (section === 'cronologia' ? '' : url.search) +
      (section === 'rio' ? url.hash : '')
    )
}

export function newestFirst(a: Result, b: Result) {
  return (
    b.fecha.localeCompare(a.fecha) || (b.hora ?? '').localeCompare(a.hora ?? '')
  )
}

export type CoverSeries = {
  sample: Result
  points: {
    id: string
    day: string
    hour: string | null
    label: string
    amount: number | null
    bound?: number
    qualifier?: '<' | '>'
  }[]
}

// Una opción por serie. La portada viaja con la última ficha y hasta siete
// tomas de la misma estación, campaña, fracción, unidad y laboratorio.
export function coverSeries(rows: Result[]) {
  const options = new Map<string, CoverSeries>()
  for (const r of rows) {
    const key = JSON.stringify([
      r.lugar,
      r.parametro,
      r.fraccion,
      r.unidad,
      study(r),
      laboratory(r),
    ])
    let option = options.get(key)
    if (!option) {
      option = { sample: r, points: [] }
      options.set(key, option)
    }
    const last = option.points.at(-1)
    if (
      option.points.length === 7 ||
      (last?.day === r.fecha && last.hour === r.hora)
    )
      continue
    option.points.push({
      id: sampleId(r),
      day: r.fecha,
      hour: r.hora,
      label: quantity(r),
      amount: r.signo === '=' ? r.valor : null,
      bound: r.signo === '=' ? undefined : r.valor,
      qualifier: r.signo === '<' || r.signo === '>' ? r.signo : undefined,
    })
  }
  return [...options.values()].map(({ sample, points }) => ({
    sample,
    points: points.reverse(),
  }))
}

export type RiverRecord = {
  cover?: CoverSeries[]

  section: CaseSection
  news: Article[]
  stations: Station[]
  directory: (Pick<RiverCase, 'id' | 'nombre' | 'lugar' | 'region'> & {
    latest: string
    reading?: string
    sample?: Result
    events: number
    samples: number
  })[]
  current?: RiverCase
  samples: Result[]
}

export type Rivers = {
  news?: Article[]
  cases: RiverCase[]
  samples: Result[]
  stations?: Station[]
}

export function riverRecord(
  { cases, samples, stations = [], news = [] }: Rivers,
  path: string,
): RiverRecord {
  const [, , id, name] = path.split('/')
  const section = caseSections.find((s) => s === name) ?? 'rio'
  const current = cases.find((c) => c.id === id)
  // Only the selected river travels to the browser. News and history never
  // require a download of laboratory results.
  const withReadings = section !== 'noticias' && section !== 'cronologia'
  const rows =
    current && withReadings
      ? samples.filter((r) => r.caso === current.id).sort(newestFirst)
      : []
  const first = rows[0]
  const cover = section === 'rio' && first ? coverSeries(rows) : undefined
  return {
    section,
    cover,
    directory: current
      ? []
      : cases.map(({ id, nombre, lugar, region, hitos }) => {
          const values = samples.filter((m) => m.caso === id).sort(newestFirst)
          const sample = values[0]
          return {
            id,
            nombre,
            lugar,
            region,
            latest: hitos[0].fecha,
            events: hitos.length,
            samples: values.length,
            sample,
            reading:
              sample &&
              [sample.fecha, sample.parametro, readingText(sample)].join(' · '),
          }
        }),
    current,
    news:
      section === 'cronologia'
        ? []
        : news
            .filter((n) => n.caso === id)
            .sort((a, b) => b.fecha.localeCompare(a.fecha)),
    stations: withReadings ? stations.filter((s) => s.caso === id) : [],
    samples:
      section === 'fuentes'
        ? Array.from(
            new Map(rows.map((row) => [row.url.split('#')[0], row])).values(),
          )
        : section === 'rio'
          ? rows.slice(0, 1)
          : rows,
  }
}

export const slug = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
export function sampleId(r: Result) {
  // Never use array offsets. A correction to the value or a new report
  // must not change the address of another measurement.
  // Los enlaces del Maipo se compartieron antes de conocer la fracción.
  const parameter =
    laboratory(r) && r.fecha === '2026-12-20'
      ? r.parametro.replace(/ total$/, '')
      : r.parametro
  return [r.fecha, r.hora, r.lugar, parameter, r.muestra]
    .filter(Boolean)
    .map((s) => slug(s!))
    .join('-')
}
export function casePath(id: string, sample?: Result) {
  return (
    sectionPath(id, sample ? 'mediciones' : 'rio') +
    (sample ? '?dato=' + sampleId(sample) : '')
  )
}
export function quantity(r: Result) {
  return (
    (r.signo === '=' ? '' : r.signo) +
    (r.original &&
    /^-?\d+(?:[.,]\d+)?$/.test(r.original) &&
    Number(r.original.replace(',', '.')) === r.valor
      ? r.original.replace('.', ',')
      : r.valor.toLocaleString('es-CL', { maximumFractionDigits: 9 }))
  )
}
export const unitLabel = (r: Result) =>
  r.unidad === 'sin unidad' ? '' : ' ' + r.unidad
export const readingText = (r: Result) => quantity(r) + unitLabel(r)

export function study(r: Result) {
  return r.estudio ?? r.fuente
}

export function comparable(a: Result, b: Result) {
  return (
    a.caso === b.caso &&
    study(a) === study(b) &&
    a.parametro === b.parametro &&
    a.fraccion === b.fraccion &&
    a.unidad === b.unidad
  )
}

export function atSite(rows: Result[], sample: Result) {
  return rows.filter(
    (row) => row.lugar === sample.lugar && comparable(row, sample),
  )
}

// Si dos laboratorios analizaron el mismo punto, no se dibuja una curva
// entre sus resultados ni se elige uno como un día posterior al otro.
export function laboratory(r: Result) {
  return r.caso === 'maipo' && r.estudio?.includes('PUCV')
    ? r.muestra?.split(' · ').at(-1)
    : undefined
}

export function timeSeries(rows: Result[], sample: Result) {
  return atSite(rows, sample).filter(
    (row) => laboratory(row) === laboratory(sample),
  )
}
