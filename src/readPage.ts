import type { Initial } from './navigation'

export async function readPage(url: URL | string) {
  const response = await fetch(url, { signal: AbortSignal.timeout(12000) })
  if (!response.ok) throw Error('Página no disponible')
  const html = await response.text()
  const payload = html.match(
    /<script id="initial" type="application\/json">([^<]+)<\/script>/,
  )?.[1]
  if (!payload) throw Error('Falta el estado del servidor')
  return JSON.parse(payload) as Initial
}
