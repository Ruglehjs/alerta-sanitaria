import {
  BookOpen,
  GlassWater,
  History,
  MapPinned,
  Newspaper,
  Sprout,
  Waves,
} from 'lucide-react'
import type { ComponentType } from 'react'
import { stations, type Snapshot, type Station } from './data'
import type { NewsPage } from './reports'

export const groups = [
  {
    title: 'Agua y territorio',
    short: 'Agua',
    items: [
      ['rio', 'Río y afluentes', 'Metales por estación', Waves],
      ['zona', 'Mi zona', 'Mapa de comunas y sanitarias', MapPinned],
      ['potable', 'Agua potable', 'Controles de la red', GlassWater],
      ['alimentos', 'Alimentos', 'Agua de riego y captaciones', Sprout],
    ],
  },
  {
    title: 'Caso Los Bronces',
    short: 'Los Bronces',
    items: [
      [
        'cronologia',
        'Cronología',
        'Permisos, descargas y autoridades',
        History,
      ],
      ['noticias', 'Noticias', 'Comunicados y prensa', Newspaper],
      [
        'aportes-ciudadanos',
        'Aportes ciudadanos',
        'Lecturas de la comunidad',
        BookOpen,
      ],
    ],
  },
] as const
export const directLinks = [
  ['fuentes', 'Fuentes'],
  ['contacto', 'Contacto'],
] as const
export const links = [...groups[0].items, ...groups[1].items, ...directLinks]

export type Section = (typeof links)[number][0]
export type PageComponent = ComponentType<{
  data: Snapshot
  clock: number
  station: Station
  news?: NewsPage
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
  news?: NewsPage
  clock: number
  data?: Snapshot
}

export function visit(href: string) {
  window.dispatchEvent(new CustomEvent('alerta:visit', { detail: href }))
}

export function stationPath(station: string) {
  return station === 'RM-LA' ? '/' : '/rio/' + station
}

export function newsPath(category: string, page = 1) {
  const query = new URLSearchParams()
  if (category !== 'Todas') query.set('tipo', category.toLowerCase())
  if (page > 1) query.set('pagina', String(page))
  return '/noticias' + (query.size ? '?' + query : '')
}
