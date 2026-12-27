import assert from 'node:assert/strict'
import test from 'node:test'
import { testVite } from './vite.mjs'
import snapshot from '../public/data/snapshot.json' with { type: 'json' }

const vite = await testVite('pages')
const { publication } = await vite.ssrLoadModule('/src/edition.ts')
const { searchIndex } = await vite.ssrLoadModule('/src/search/build.tsx')
const { prepare, matches, labels } = await vite.ssrLoadModule(
  '/src/search/model.ts',
)
const { casePath, laboratory } = await vite.ssrLoadModule('/src/rios/model.ts')
const { selectData, readSelection } = await vite.ssrLoadModule(
  '/src/explorer/model.ts',
)
const { catalog } = await vite.ssrLoadModule('/src/explorer/catalog.ts')
const { riverSelection } = await vite.ssrLoadModule('/src/navigation.ts')

const edition = publication(snapshot)
const entries = searchIndex(snapshot, edition)
const index = prepare(entries)
const find = (q, group) =>
  matches(index, q).find((g) => g.id === group)?.items ?? []

test('La búsqueda cubre las secciones, documentos, hitos, noticias y todos los ríos', () => {
  const groups = Object.groupBy(entries, (e) => e.group)
  assert.deepEqual(Object.keys(groups).sort(), Object.keys(labels).sort())
  for (const [group, list] of Object.entries(groups)) {
    assert.equal(new Set(list.map((e) => e.href)).size, list.length, group)
    for (const e of list) {
      assert(e.title && e.meta)
      assert.match(e.href, /^(?:\/(?!\/)|https?:\/\/)/)
    }
  }
  const { cases, news } = edition.rivers
  assert.equal(
    groups.cronologia.length,
    edition.events.length + cases.reduce((n, r) => n + r.hitos.length, 0),
  )
  assert.equal(
    groups.noticias.length,
    edition.reports.filter((r) => !r[6] || r[6] === 'mapocho').length +
      news.length,
  )
  assert(groups.noticias.some((n) => n.href.includes('pagina=2&noticia=')))
  assert(
    groups.fuentes.some(
      (e) => e.href === '/fuentes?seccion=mediciones-y-certificados',
    ),
  )
  assert(
    find('DGA 423/26', 'fuentes').some((r) => r.href.includes('423-26.pdf')),
  )
  assert(
    find('Ley 19.300', 'aportes').some((r) =>
      r.href.includes('aporte=ley-19300'),
    ),
  )
  assert(
    find('Maipu', 'lugares').some((r) => r.href.includes('comuna=Maip%C3%BA')),
  )
  for (const r of cases)
    assert(find(r.nombre, 'lugares').some((e) => e.href === '/rios/' + r.id))
})

test('Cada medición lleva a su toma, incluidas las antiguas y los dos laboratorios del Maipo', () => {
  const studies = catalog(snapshot)
  const regional = new Set(
    edition.rivers.samples
      .filter((r) => !laboratory(r))
      .map((r) => casePath(r.caso, r)),
  )
  const all = entries.filter((e) => e.group === 'mediciones')
  assert.equal(
    all.length,
    studies.reduce((n, s) => n + s.points.length, 0) + regional.size,
  )
  for (const { href, detail } of all) {
    if (regional.delete(href)) continue
    const { pathname, search } = new URL(href, 'http://localhost')
    const { station, metal } = riverSelection(pathname, search)
    const selection = readSelection(search, station, metal)
    const { selected } = selectData(studies, selection).display
    assert.equal(selected.day, selection.day, href)
    assert.equal(selected.site, selection.site, href)
    assert.equal(selected.parameter, selection.metal, href)
    assert.equal(selected.sample, selection.sample, href)
    assert.equal(selected.time || undefined, selection.time, href)
    assert(detail.startsWith(selected.raw), href)
  }
  assert.equal(regional.size, 0)
  const maipo = find('M3 cobre Maipo', 'mediciones')
  assert.equal(maipo.length, 2)
  assert(
    maipo.some(
      (r) => r.meta.includes('UPLA') && r.detail.includes('0,098 mg/L · Bajo'),
    ),
  )
  assert(
    maipo.some(
      (r) => r.meta.includes('PUCV') && r.detail.includes('0,764 mg/L · Sobre'),
    ),
  )
})

test('Se ordenan las coincidencias sin perder tildes, signos, fechas, grupos ni resultados', () => {
  assert.equal(matches(index, 'manganeso')[0].id, 'mediciones')
  assert.equal(matches(index, 'DGA')[0].id, 'fuentes')
  assert.equal(
    matches(index, 'agua potable')[0].items[0].href,
    '/mediciones?estudio=red',
  )
  assert.deepEqual(
    matches(index, '  arsENICO loa '),
    matches(index, 'Arsénico   Loa'),
  )
  assert.equal(
    find('arsenico loa', 'mediciones').length,
    edition.rivers.samples.filter(
      (r) => r.caso === 'loa' && r.parametro.startsWith('Arsénico'),
    ).length,
  )
  assert(
    find('23 de diciembre cobre los almendros', 'mediciones').some((e) =>
      e.href.includes('fecha=2026-12-23'),
    ),
  )
  assert(
    find('Lo Barnechea SISS 0.016', 'mediciones').some(
      (e) =>
        e.detail.includes('<0,016 mg/L') && e.detail.includes('agua potable'),
    ),
  )
  assert.deepEqual(matches(index, '   '), [])
  assert.deepEqual(matches(index, 'xyzsincoincidencia'), [])
})
