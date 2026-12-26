import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import snapshot from '../public/data/snapshot.json' with { type: 'json' }
import data from '../src/explorer/data/colina-2019.json' with { type: 'json' }
import { testVite } from './vite.mjs'

const vite = await testVite()
const { ColinaStudy } = await vite.ssrLoadModule(
  '/src/aportes/RegistroColina.tsx',
)
const render = (flow, second) =>
  renderToStaticMarkup(
    createElement(ColinaStudy, {
      at: { flow, second, sources: false },
      state: { data },
    }),
  )

test('Colina conserva cada segundo en el gráfico de Mediciones con un marcador por curva', () => {
  const volume = render(false, 1349)
  const flow = render(true, 1800)
  for (const [html, count] of [
    [volume, 1],
    [flow, 2],
  ]) {
    assert.match(html, /class="ex-plot archiveDraw"/)
    assert.match(html, /23:30.*23:45.*00:00.*00:15/)
    assert.equal(html.match(/class="ex-trace"/g).length, count)
    assert.equal(html.match(/class="ex-marker"/g).length, count)
    assert.equal(html.match(/class="ex-point"/g).length, count)
    const paths = Array.from(
      html.matchAll(/<path d="(M[\d.,L]+)"[^>]*fill="none"/g),
    )
    assert.equal(paths.length, count)
    for (const [, path] of paths) assert.equal(path.split('L').length, 2701)
  }
  assert.match(volume, /1 ene 2019 · 23:52:29.*429,055 m³/)
  assert.match(volume, /stroke-dasharray="6 5"/)
  assert.match(volume, /class="ex-legend".*428,7 m³/)
  assert.match(flow, /2 ene 2019 · 00:00:00.*Entrada .* L\/s.*Salida .* L\/s/)
  assert.doesNotMatch(flow, /stroke-dasharray="6 5"/)
})

test('El halo de dos tomas del mismo día deja espacio a las cifras del eje vertical', async () => {
  const { agencyPath } = await vite.ssrLoadModule('/src/aportes/monitoreo.ts')
  const { catalog } = await vite.ssrLoadModule('/src/explorer/catalog.ts')
  const { readSelection, selectData } = await vite.ssrLoadModule(
    '/src/explorer/model.ts',
  )
  const { Plot } = await vite.ssrLoadModule('/src/explorer/Plot.tsx')
  const search = new URL(agencyPath('mnd'), 'https://example.org').search
  const { display, entries } = selectData(
    catalog(snapshot),
    readSelection(search, 'RM-LA', 'mn'),
  )
  const html = renderToStaticMarkup(
    createElement(Plot, { display, entries, seriesKey: 'mnd' }),
  )
  const label = html.match(/<text x="([\d.]+)"[^>]*text-anchor="end"/)
  const markers = Array.from(
    html.matchAll(/transform="translate\(([\d.]+) /g),
    (m) => Number(m[1]),
  )
  assert.equal(markers.length, 2)
  assert(Math.min(...markers) - Number(label[1]) >= 15)
})
