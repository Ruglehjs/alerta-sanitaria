import { latest } from '../store.mjs'
import {
  previousRiverLink,
  render,
  validStation,
} from '../../.server/entry-server.js'
import template from '../../.server/template.js'

export default async function page(request) {
  if (!['GET', 'HEAD'].includes(request.method))
    return new Response(null, { status: 405 })
  const url = new URL(request.url)
  const path = url.pathname
  const landing = previousRiverLink(url)
  if (
    landing &&
    validStation(new URL(landing, url).pathname) &&
    path !== '/rios/mapocho'
  )
    return Response.redirect(new URL(landing, url), 301)
  if (!validStation(path))
    return new Response('Lugar no encontrado', { status: 404 })
  const live =
    /^\/(rios\/?$|rio(?:\/|$)|mediciones|potable|alimentos|zona|datos-importantes|fuentes|aportes-ciudadanos\/los-bronces|$)/.test(
      path,
    )
      ? await latest()
      : null
  const html = render(
    request.url,
    live
      ? { ...JSON.parse(live.snapshot), checkedAt: live.revision.checkedAt }
      : null,
    template,
  )
  return new Response(request.method === 'HEAD' ? null : html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=0, must-revalidate',
      'Netlify-CDN-Cache-Control':
        'public, s-maxage=300, stale-while-revalidate=60',
      'Netlify-Vary':
        'query=pagina|tipo|estudio|punto|parametro|metal|estacion|vista|periodo|desde|hasta|con|otro|fecha|hora|muestra|fila|planilla|tab|dato|lectura|region|rio|hito|ficha|segundo|hallazgo|aporte|referencia',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Permissions-Policy': 'geolocation=(self), camera=(), microphone=()',
      'X-Alerta-Render': 'server',
    },
  })
}
export const config = {
  path: [
    '/',
    '/rios',
    '/rios/:caso',
    '/rios/:caso/:seccion',
    '/rio',
    '/rio/:station',
    '/mediciones',
    '/zona',
    '/datos-importantes',
    '/potable',
    '/alimentos',
    '/cronologia',
    '/noticias',
    '/aportes-ciudadanos',
    '/aportes-ciudadanos/los-bronces',
    '/aportes-ciudadanos/los-bronces/graficos',
    '/fuentes',
    '/contacto',
  ],
  preferStatic: false,
}
