import type { Comparisons } from './cotejo'
import type { Finding } from './Investigacion'

export const archiveSummary =
  'Revisamos el plan del Mapocho y dos incidentes de 2019. En los anexos públicos encontramos dos valores de pH para una misma toma. También puedes preguntar por el registro de 2016 a 2020, el drenaje ácido y los controles en Las Tórtolas.'
export const archiveReview =
  'Alerta Sanitaria revisó las copias del ZIP entre el 25 y el 27 de diciembre de 2026. Su origen y sus versiones carecen de certificación independiente. Omitimos los datos personales.'

export const investigationPath = '/aportes-ciudadanos/los-bronces'

export const chartPath = investigationPath + '/graficos'

export function isArchiveChart(path: string) {
  return path.replace(/\/$/, '') === chartPath
}
export function isInvestigation(path: string) {
  return path.replace(/\/$/, '') === investigationPath || isArchiveChart(path)
}

// Conservar los enlaces compartidos durante la revisión local.
export function archiveRedirect(url: URL) {
  if (
    /^\/mediciones\/?$/.test(url.pathname) &&
    ['monitoreo', 'colina'].includes(url.searchParams.get('estudio') ?? '')
  )
    return chartPath + url.search + url.hash
}

export const tributaries = {
  'san-francisco': {
    name: 'San Francisco',
    place: 'San Francisco antes de Yerba Loca',
    cea: 'SF-AYL',
    dga: 'DGA-SF',
  },
  'yerba-loca': {
    name: 'Yerba Loca',
    place: 'Yerba Loca antes de San Francisco',
    cea: 'YL-ASF',
    dga: 'DGA-YL',
  },
}
export type Tributary = keyof typeof tributaries
export const fieldCases = {
  terreno: {
    site: 'RM-LA',
    place: 'Los Almendros · Río Mapocho',
    label: 'Los Almendros · pH',
  },
  'redox-yl': {
    site: 'YL-ASF',
    place: tributaries['yerba-loca'].place,
    label: 'Yerba Loca · Redox',
  },
  'redox-sf': {
    site: 'SF-AYL',
    place: tributaries['san-francisco'].place,
    label: 'San Francisco · Redox',
  },
}
export type FieldView = keyof typeof fieldCases
export const fieldViews = Object.keys(fieldCases) as FieldView[]
export type View =
  | 'analisis'
  | 'fuentes'
  | 'manganeso'
  | Tributary
  | FieldView
  | 'rotulos'
  | 'cobre'
  | 'unidad'
  | 'plan'
  | 'plazos'
  | 'cierres'

export function findingPath(id: string, view?: View) {
  const query = new URLSearchParams({ ficha: id })
  if (view) query.set('vista', view)
  return investigationPath + '?' + query
}

// El buscador y la página deben ofrecer las mismas vistas de la edición revisada.
export function findingViews(item: Finding, facts?: Comparisons) {
  const available: View[] = ['analisis', 'fuentes']
  if (item.id === 'monitoreo') {
    available.push('plan', 'unidad')
    if (facts?.field) available.push(...fieldViews)
    if (facts?.earlier || facts?.comparison) available.push('manganeso')
    if (facts?.['san-francisco']) available.push('san-francisco')
    if (facts?.['yerba-loca']) available.push('yerba-loca')
    if (facts?.labels) available.push('rotulos')
    if (facts?.copper) available.push('cobre')
  }
  if (item.plazos) available.push('plazos')
  if (item.cierres) available.push('cierres')
  return available
}
