import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { testVite } from './vite.mjs'

const vite = await testVite()
const { default: Contributions } = await vite.ssrLoadModule(
  '/src/pages/aportes-ciudadanos.tsx',
)
const { head } = await vite.ssrLoadModule('/src/seo.ts')
const { switchRiver } = await vite.ssrLoadModule('/src/navigation.ts')
const path = '/aportes-ciudadanos'
const law = 'aporte=ley-19300'
const maipo = { id: 'maipo', nombre: 'Río Maipo' }
const render = (search = '', river, route = path) =>
  renderToStaticMarkup(
    createElement(Contributions, { path: route, river, search }),
  )

test('El índice enlaza la ley original y la guía sin desplazar los aportes del Mapocho', () => {
  const index = render()
  assert.equal(index.match(/href="[^"]*aporte=ley-19300"/g).length, 1)
  assert.match(index, /https:\/\/www.bcn.cl\/leychile\/navegar\?idNorma=30667"/)
  assert.match(index, /Javier Zúñiga Tapia/)
  assert.match(index, /href="\/aportes-ciudadanos\/los-bronces"/)
  assert.doesNotMatch(index, /Ejemplo de solicitud/)
  const regional = render('rio=maipo', maipo)
  assert.match(
    regional,
    /href="\/aportes-ciudadanos\?aporte=ley-19300&amp;rio=maipo"/,
  )
  assert.match(regional, /href="\/contacto\?rio=maipo"/)
  assert.doesNotMatch(regional, /Javier Zúñiga|Archivos filtrados/)
  assert.doesNotMatch(
    render(law, undefined, path + '/los-bronces'),
    /ley-titulo/,
  )
})

test('La guía atribuye el aporte y distingue la norma ambiental, el riego y la revisión solicitada', () => {
  const html = render(law)
  assert.match(html, /Aporte ciudadano · Chile/)
  assert.match(html, /Guía de <strong>Alerta Sanitaria/)
  assert.match(html, /1994-03-09/)
  assert.match(html, /idNorma=30667&amp;idVersion=2026-11-01/)
  assert.match(html, /2026-12-26/)
  assert.match(html, /cobre y el manganeso no están entre los 12 parámetros/i)
  assert.match(html, /NCh 1333 sí incluye ambos metales/)
  assert.match(html, /no evalúa el agua potable ni los alimentos/)
  assert.match(html, /25 quinquies/)
  assert.match(html, /SMA los publique no acredita cumplimiento/)
  assert.match(html, /snifa.sma.gob.cl\/Fiscalizacion/)
  assert.match(html, /no acredita que se haya modificado/)
  assert.match(
    html,
    /vertimiento del 25 de noviembre no se ajustó a esa excepción/,
  )
  assert.match(html, /no es una sanción definitiva/)
  assert.match(html, /31 bis/)
  assert.match(html, /64 y 65/)
  assert.match(html, /no presenta una denuncia ante la autoridad/)
  assert.doesNotMatch(html, /<details[^>]* open|<table|<canvas/)
  assert.doesNotMatch(render(law + '&vista=desconocida'), /<details[^>]* open/)
  assert.match(
    head({ path, search: law }),
    /<title [^>]*>¿Qué dice la Ley 19.300/,
  )
})

test('El enlace abre únicamente la pregunta elegida y conserva el río al navegar', () => {
  for (const [view, label] of [
    ['informes', 'análisis de agua'],
    ['cuenca', 'cobre y el manganeso'],
    ['controles', 'controles de una minera'],
    ['permiso', 'Los Bronces'],
    ['denuncia', 'posible infracción'],
    ['reparacion', 'daño ambiental'],
  ]) {
    const url = switchRiver('maipo', 'aportes-ciudadanos', {
      pathname: path,
      search: '?' + law + '&vista=' + view,
    })
    assert.equal(url, path + '?' + law + '&rio=maipo&vista=' + view)
    const html = render(new URL(url, 'https://example.org').search, maipo)
    const open = [...html.matchAll(/<details[^>]* open=""><summary>([^<]+)/g)]
    assert.equal(open.length, 1)
    assert(open[0][1].includes(label))
    assert.match(html, /del Río Maipo en/)
    assert.match(html, /href="\/aportes-ciudadanos\?rio=maipo"/)
  }
  assert.equal(
    switchRiver('maipo', 'aportes-ciudadanos', {
      pathname: path + '/los-bronces',
      search: '?vista=fuentes',
    }),
    path + '?rio=maipo',
  )
})
