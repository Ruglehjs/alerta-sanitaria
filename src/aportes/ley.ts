export const lawTitle = '¿Qué dice la Ley 19.300 sobre el agua del río?'
export const lawSummary =
  'Puedes pedir a los organismos públicos los informes que tengan sobre la calidad del agua y las descargas.'

const index = '/aportes-ciudadanos'
const contribution = 'ley-19300'

export function isLaw(path: string, search?: string) {
  return (
    path.replace(/\/$/, '') === index &&
    new URLSearchParams(search).get('aporte') === contribution
  )
}

export function lawPath(river = 'mapocho', view?: string) {
  const query = new URLSearchParams({ aporte: contribution })
  if (river !== 'mapocho') query.set('rio', river)
  if (view) query.set('vista', view)
  return index + '?' + query
}
