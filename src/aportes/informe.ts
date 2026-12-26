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

export type View =
  'analisis' | 'fuentes' | 'manganeso' | 'cobre' | 'unidad' | 'plan' | 'plazos'

export function findingPath(id: string, view?: View) {
  const query = new URLSearchParams({ ficha: id })
  if (view) query.set('vista', view)
  return investigationPath + '?' + query
}
