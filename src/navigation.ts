import type { ComponentType } from 'react'
import {
  metals,
  stations,
  type Metal,
  type Snapshot,
  type Station,
} from './data'
import type { Explorer } from './explorer/series'
import {
  caseSections,
  sectionPath,
  type CaseSection,
  type RiverRecord,
  type RiverOption,
} from './rios/model'
import type { TimelinePage } from './timelinePages'
import type { NewsPage } from './reports'
import { isArchiveChart, isInvestigation } from './aportes/informe'
import { isLaw, lawPath } from './aportes/ley'
import { selectInsight, type Insight } from './datos/model'
import type { Comparisons } from './aportes/cotejo'
import type { Actualidad } from './actualidad'

export const links = [
  ['rio', 'Inicio'],
  ['rios', 'Ríos de Chile'],
  ['mediciones', 'Mediciones'],
  ['zona', 'Mi comuna'],
  ['datos-importantes', 'Datos importantes'],
  ['potable', 'Agua potable'],
  ['alimentos', 'Riego y alimentos'],
  ['cronologia', 'Cronología'],
  ['noticias', 'Noticias'],
  ['aportes-ciudadanos', 'Aportes ciudadanos'],
  ['fuentes', 'Fuentes'],
  ['contacto', 'Contacto'],
] as const

export type Section = (typeof links)[number][0]
export type PageComponent = ComponentType<{
  actualidad?: Actualidad
  path?: string
  river?: RiverOption
  options?: RiverOption[]
  data: Snapshot
  insights?: Insight[]
  findings?: Comparisons
  clock: number
  station: Station
  metal: Metal
  search?: string
  news?: NewsPage
  newsPages?: Record<string, number>
  explorer?: Explorer
  rivers?: RiverRecord
  timeline?: TimelinePage
}>

export function route(path: string) {
  const [key, station] = path.slice(1).split('/')
  return {
    // Los gráficos de Aportes reutilizan el explorador de Mediciones.
    page: isArchiveChart(path)
      ? ('mediciones' as const)
      : (links.find(([id]) => id === key)?.[0] ?? ('rio' as const)),
    station: (Object.hasOwn(stations, station) ? station : 'RM-LA') as Station,
  }
}
export type Initial = {
  actualidad?: Actualidad
  options?: RiverOption[]
  path: string
  selection?: ReturnType<typeof riverSelection>
  search?: string
  news?: NewsPage
  newsPages?: Record<string, number>
  explorer?: Explorer
  rivers?: RiverRecord
  timeline?: TimelinePage
  clock: number
  data?: Snapshot
  journeyData?: Snapshot
  insights?: Insight[]
  findings?: Comparisons
}

export type ViewChange = (render: () => void) => Promise<void>
export type Visit = {
  href: string
  start?: (signal: AbortSignal) => ViewChange | undefined
}

export function visit(href: string, start?: Visit['start']) {
  window.dispatchEvent(
    new CustomEvent<Visit>('alerta:visit', { detail: { href, start } }),
  )
}

export function stationPath(station: string) {
  return station === 'RM-LA' ? '/' : '/rio/' + station
}

export function riverSelection(path: string, search: string) {
  const { page, station } = route(path)
  const params = new URLSearchParams(search)
  const point = params.get('estacion')
  const metal = params.get('metal')
  return {
    station:
      page === 'mediciones' && point && Object.hasOwn(stations, point)
        ? (point as Station)
        : station,
    metal:
      (page === 'rio' || page === 'mediciones') &&
      metal &&
      Object.hasOwn(metals, metal)
        ? (metal as Metal)
        : ('mn' as const),
  }
}

export function riverPath(
  station: Station,
  metal: Metal,
  page: 'rio' | 'mediciones' = 'rio',
) {
  const query = new URLSearchParams()
  if (page === 'mediciones' && station !== 'RM-LA')
    query.set('estacion', station)
  if (metal !== 'mn') query.set('metal', metal)
  return (
    (page === 'rio' ? stationPath(station) : '/mediciones') +
    (query.size ? '?' + query : '')
  )
}

export function newsPath(category: string, page = 1, id = 'mapocho') {
  const query = new URLSearchParams()
  if (category !== 'Todas') query.set('tipo', category.toLowerCase())
  if (page > 1) query.set('pagina', String(page))
  return sectionPath(id, 'noticias') + (query.size ? '?' + query : '')
}

export function riverContext(initial: Initial) {
  const { page } = route(initial.path)
  const params = new URLSearchParams(initial.search)
  const study = page === 'mediciones' && params.get('estudio')
  const shared =
    !isInvestigation(initial.path) &&
    ['zona', 'aportes-ciudadanos', 'contacto', 'rios'].includes(page)
  const choice =
    study === 'maipo' || study === 'cuncumen'
      ? 'maipo'
      : shared
        ? params.get('rio')
        : null
  const insights = initial.insights
  const current =
    page === 'datos-importantes' && insights
      ? insights[selectInsight(insights, initial.search).index]
      : undefined
  const id =
    current?.river ??
    initial.rivers?.current?.id ??
    initial.options?.find((o) => o.id === choice)?.id ??
    'mapocho'
  const section = isArchiveChart(initial.path)
    ? 'aportes-ciudadanos'
    : initial.rivers?.current
      ? initial.rivers.section
      : page === 'potable' || page === 'alimentos'
        ? 'mediciones'
        : page
  return { id, section }
}

export function scopedPath(id: string, section: Section) {
  if (section === 'rio' || caseSections.some((s) => s === section))
    return sectionPath(id, section as CaseSection)
  return '/' + section + (id === 'mapocho' ? '' : '?rio=' + id)
}

export function switchRiver(
  id: string,
  section: Section,
  current?: Pick<Location, 'pathname' | 'search'>,
) {
  if (current && isLaw(current.pathname, current.search))
    return lawPath(
      id,
      new URLSearchParams(current.search).get('vista') ?? undefined,
    )
  return scopedPath(id, section === 'rios' ? 'rio' : section)
}
