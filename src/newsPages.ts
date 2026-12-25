// También se usa en el navegador. La lista de artículos queda en reports.ts.
export const categories = [
  'Todas',
  'Oficial',
  'Prensa',
  'Empresa',
  'Universidad',
]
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

export function paginate(
  params: URLSearchParams,
  source: string[][],
  editionDate: string,
  filters = categories,
) {
  const filter =
    filters.find((f) => f.toLowerCase() === params.get('tipo')) ?? 'Todas'
  const rows =
    filter === 'Todas' ? source : source.filter(([, type]) => type === filter)
  const pages = Math.max(1, Math.ceil(rows.length / newsPageSize))
  const current = newsPageNumber(params, pages)
  const ranges: [string, string][] = []
  for (let start = 0; start < rows.length; start += newsPageSize) {
    const end = Math.min(start + newsPageSize, rows.length) - 1
    ranges.push([rows[end][0], rows[start][0]])
  }
  return {
    editionDate,
    filter,
    rows: rows.slice(newsPageSize * (current - 1), newsPageSize * current),
    ranges,
    pages,
    current,
    total: rows.length,
  }
}
