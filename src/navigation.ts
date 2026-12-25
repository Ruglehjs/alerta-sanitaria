import type { ComponentType } from 'react'
import {
  metals,
  stations,
  type Metal,
  type Snapshot,
  type Station,
} from './data'
import type { Explorer } from './explorer/series'
import type { RiverRecord } from './rios/model'
import type { Event } from './events'
import type { NewsPage } from './reports'

export const links = [
  ['rio', 'Inicio'],
  ['rios', 'Ríos de Chile'],
  ['mediciones', 'Mediciones'],
  ['zona', 'Mi comuna'],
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
  data: Snapshot
  clock: number
  station: Station
  metal: Metal
  search?: string
  news?: NewsPage
  newsPages?: Record<string, number>
  explorer?: Explorer
  rivers?: RiverRecord
  timeline?: Event[]
}>

export function route(path: string) {
  const [key, station] = path.slice(1).split('/')
  return {
    page: links.find(([id]) => id === key)?.[0] ?? ('rio' as const),
    station: (Object.hasOwn(stations, station) ? station : 'RM-LA') as Station,
  }
}
export type Initial = {
  path: string
  selection?: ReturnType<typeof riverSelection>
  search?: string
  news?: NewsPage
  newsPages?: Record<string, number>
  explorer?: Explorer
  rivers?: RiverRecord
  timeline?: Event[]
  clock: number
  data?: Snapshot
}

export function visit(href: string) {
  window.dispatchEvent(new CustomEvent('alerta:visit', { detail: href }))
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

export function newsPath(category: string, page = 1) {
  const query = new URLSearchParams()
  if (category !== 'Todas') query.set('tipo', category.toLowerCase())
  if (page > 1) query.set('pagina', String(page))
  return '/noticias' + (query.size ? '?' + query : '')
}
