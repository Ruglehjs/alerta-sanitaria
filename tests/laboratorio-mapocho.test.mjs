import assert from 'node:assert/strict'
import test from 'node:test'
import snapshot from '../public/data/snapshot.json' with { type: 'json' }
import lab from '../src/explorer/data/laboratorio-mapocho-2026.json' with { type: 'json' }
import { testVite } from './vite.mjs'

const vite = await testVite('pages')
const { initialExplorer, publication } =
  await vite.ssrLoadModule('/src/edition.ts')
const { assemble, selectionFor } = await vite.ssrLoadModule(
  '/src/explorer/series.ts',
)
const { keyAt, link, parameter, reference, selectData, unit } =
  await vite.ssrLoadModule('/src/explorer/model.ts')
const { verdict } = await vite.ssrLoadModule('/src/explorer/verdict.ts')
const edition = publication(snapshot)
const points = [...edition.files.values()].flatMap((body) => JSON.parse(body))
const extra = points.filter((p) => p.study === 'laboratorio')

function open(href) {
  const { pathname, search } = new URL(
    href,
    'https://alertasanitaria.cl/mediciones',
  )
  const explorer = initialExplorer(edition, pathname, search)
  return selectData(
    assemble(explorer),
    selectionFor(pathname, search, explorer.directory),
  )
}

test('Los doce informes agregan 288 resultados sin repetir el derrame ni la NSCA', () => {
  const sources = new Map(lab.reports.map((r) => [r.pdf, r]))
  const prior = points.filter(
    (p) =>
      ['dga', 'nsca'].includes(p.study) &&
      p.site === 'RM-LA' &&
      sources.has(p.url),
  )
  const identity = (p) =>
    [
      p.url,
      p.sample,
      p.site,
      p.day,
      p.time,
      p.parameter.replace(/x$/, ''),
    ].join('|')
  const keys = new Set(prior.map(identity))
  assert.equal(keys.size, 27)
  assert.equal(lab.reports.length, 12)
  assert.equal(new Set(extra.map((p) => p.url)).size, 12)
  assert.equal(new Set(extra.map((p) => p.site)).size, 5)
  assert.equal(new Set(extra.map((p) => p.url + p.sample)).size, 13)
  assert.equal(new Set(extra.map((p) => p.parameter)).size, 39)
  assert.equal(extra.length, 288)
  assert.equal(extra.filter((p) => p.raw.startsWith('<')).length, 71)
  const study = edition.directory.find((s) => s.id === 'laboratorio')
  for (const p of extra) {
    assert(!keys.has(identity(p)), identity(p))
    keys.add(identity(p))
    const spec = lab.parameters[p.parameter]
    const report = sources.get(p.url)
    assert.match(report.sha256, /^[a-f0-9]{64}$/)
    assert.equal(report.issued, p.published)
    assert.match(p.fullSite, /mapocho/i)
    assert.match(p.source, /^Informe DGA .+ · pág\. [1-4]$/)
    assert.equal(spec.method, p.method)
    assert.equal(
      spec.fraction === 'disuelta',
      /disuelto/i.test(parameter(p.parameter)),
    )
    assert.equal(unit(p.parameter), spec.unit.replace(/( ?a 25 °C| Sat)$/, ''))
    if (p.parameter.endsWith('x') || spec.fraction === 'disuelta')
      assert.equal(reference(study, p.parameter), undefined)
    if (p.raw.startsWith('<')) {
      assert.equal(p.value, null)
      assert.equal(p.raw, '<' + spec.ld)
      assert.equal(p.limit, p.ld)
    } else if (p.ld !== undefined) assert(p.value >= p.ld)
  }
})

test('El laboratorio abre la última toma y conserva la columna y el signo al compartir', () => {
  assert.equal(open('').study.id, 'sma')
  const latest = open('?estudio=laboratorio').display
  assert.equal(latest.selected.site, 'RM-LA')
  assert.equal(latest.selected.day, '2026-12-17')
  assert.equal(latest.selected.time, '11:05')
  assert.equal(latest.selected.raw, '12,20')
  assert.equal(latest.unit, '°C')

  const href = '?estudio=laboratorio&punto=MP-HU&parametro='
  const { display, state } = open(href + 'mnx')
  const p = display.selected
  assert.equal(p.source, 'Informe DGA 424/26 · pág. 3')
  assert.equal(p.sample, 'Muestra 16')
  assert.equal(p.time, '09:50')
  assert.equal(p.raw, '0,875')
  assert.equal(display.reference, undefined)
  assert.equal(verdict(display).tone, 'neutral')
  assert.match(verdict(display).detail, /parte disuelta/)
  assert.deepEqual(open(link({ ...state, ...keyAt(p) })).display.selected, p)
  const results = Object.fromEntries(p.siblings)
  assert.equal(p.siblings.length, 38)
  assert.equal(results.mnd, '0,675')
  assert.equal(results.fed, undefined)
  assert.equal(results.no3n, '0,723')
  assert.equal(results.po4p, '<0,008')
  const lead = open(href + 'pbd').display
  assert.equal(lead.parameter, 'Plomo disuelto')
  assert.equal(lead.selected.source, 'Informe DGA 424/26 · pág. 4')
  assert.equal(lead.selected.raw, '<0,006')
  assert.equal(lead.selected.limit, 0.006)
  assert.equal(lead.selected.value, null)
  assert.equal(lead.reference, undefined)
})

test('La comparación en el Mapocho respeta el estudio y el día común', () => {
  const compare =
    '?estudio=laboratorio&punto=MP-HU&parametro=ph&vista=comparar&con='
  assert.equal(open(compare + 'maipo').display.secondary, undefined)
  const { primary, secondary } = open(
    compare + 'laboratorio&otro=MP-ZA',
  ).display
  assert.equal(primary.site, 'MP-HU')
  assert.equal(secondary.site, 'MP-ZA')
  assert.deepEqual(
    primary.points.map((p) => p.day),
    ['2026-06-17'],
  )
  assert.deepEqual(
    secondary.points.map((p) => p.day),
    ['2026-06-17'],
  )
  assert.equal(primary.points[0].time, '12:30')
  assert.equal(secondary.points[0].time, '10:05')
})
