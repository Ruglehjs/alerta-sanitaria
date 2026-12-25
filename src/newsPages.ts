// También se usa en el navegador. La lista de artículos queda en reports.ts.
export const categories = ['Todas', 'Oficial', 'Prensa', 'Empresa']
export const newsPageSize = 5

export function newsFilter(params: URLSearchParams) {
  const type = params.get('tipo')
  return categories.find((item) => item.toLowerCase() === type) ?? 'Todas'
}

export function newsPageNumber(params: URLSearchParams, pages: number) {
  return Math.min(
    pages,
    Math.max(1, Math.floor(Number(params.get('pagina')) || 1)),
  )
}

// Las mismas ediciones que sirve el Worker al abrir un enlace directo.
// El HTML incluye solo la página elegida y los rangos del selector de fechas.
export function newsPageAsset(
  params: URLSearchParams,
  counts?: Record<string, number>,
) {
  const category = newsFilter(params).toLowerCase()
  const page = newsPageNumber(
    params,
    counts?.[category] ?? Number.MAX_SAFE_INTEGER,
  )
  return category === 'todas' && page === 1
    ? '/noticias'
    : '/ediciones/' + category + '-' + page
}
