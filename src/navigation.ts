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
