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
