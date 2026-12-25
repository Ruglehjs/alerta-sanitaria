import { strict as assert } from 'node:assert'
import test, { after } from 'node:test'
import { createServer } from 'vite'
import snapshot from '../public/data/snapshot.json' with { type: 'json' }

// Vite resuelve los módulos TS y las planillas del catálogo sin abrir un puerto.
const vite = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
after(() => vite.close())
const { catalog } = await vite.ssrLoadModule('/src/explorer/catalog.ts')
const { riverSelection } = await vite.ssrLoadModule('/src/navigation.ts')
const { selectData, keyAt, link, readSelection, parameter } =
  await vite.ssrLoadModule('/src/explorer/model.ts')
const studies = catalog(snapshot)
function open(url) {
  const { pathname, search } = new URL(url, 'http://localhost/mediciones')
  const { station, metal } = riverSelection(pathname, search)
  return selectData(studies, readSelection(search, station, metal))
}

test('Cada resultado se recupera por su enlace, incluso si la hora se repite', () => {
  for (const study of studies) {
    const series = new Map()
    for (const point of study.points) {
      assert.notEqual(point.parameter, parameter(point.parameter))
      assert(point.day && point.published && point.url && point.raw)
      assert.equal(point.value === null, point.raw.startsWith('<'))
      assert.equal(point.limit !== null, point.value === null)
      const key = JSON.stringify([point.site, point.parameter])
      if (!series.has(key)) {
        const model = selectData(studies, {
          study: study.id,
          site: point.site,
          metal: point.parameter,
          period: 'todo',
        })
        series.set(key, model.state)
        for (const pair of model.pairs) {
          assert.equal(study.area, pair.study.area)
          assert(
            pair.points.every(
              (p) =>
                p.parameter === point.parameter && model.days.includes(p.day),
            ),
          )
          if (pair.study !== study) {
            assert.equal(pair.site, point.site)
            assert.equal(point.site, 'RM-LA')
          }
        }
      }
      const direct = link({ ...series.get(key), ...keyAt(point) })
      assert.equal(open(direct).display.selected, point, direct)
    }
  }
})

test('El 11 de diciembre se distinguen el cauce, la captación y los datos pendientes', () => {
  const river = open('?fecha=2026-12-11').display
  assert.equal(river.selected.raw, '5,07')
  assert.equal(river.selected.time, '11:04')
  assert.equal(river.reference.use, 'riego')
  const intake = open('?estudio=peak&fecha=2026-12-11')
  assert.equal(intake.display.selected.raw, '8,1')
  assert.equal(intake.display.selected.time, '')
  assert.equal(intake.display.reference.value, 0.6)
  assert.equal(intake.display.reference.use, 'captación')
  assert(!intake.days.includes('2026-12-22'))
  assert(
    !studies
      .filter((s) => s.area === 'riego')
      .some((s) =>
        s.points.some(
          (p) =>
            p.site === 'Mallarauco' &&
            p.day === '2026-12-11' &&
            p.raw === '1,06',
        ),
      ),
  )
  assert.equal(open('?vista=comparar&con=peak').display.secondary, undefined)
  assert.equal(
    open('?estudio=siss&fecha=2026-12-24').display.selected.raw,
    '0,795',
  )
  assert.equal(open('?estudio=red').display.reference.use, 'agua potable')
})

test('Los Almendros conserva las tomas y los métodos de ambos estudios', () => {
  for (const [peer, day, first, second] of [
    ['dga', '2026-12-10', '3,47', '1,460'],
    ['nsca', '2026-12-17', '2,44', '1,180'],
  ]) {
    const { display } = open(
      '?vista=comparar&otro=RM-LA&con=' + peer + '&fecha=' + day,
    )
    assert.equal(display.selected.day, day)
    assert.equal(display.selected.raw, first)
    const other = display.secondary.points.find((p) => p.day === day)
    assert.equal(other.raw, second)
    assert.notEqual(display.selected.time, other.time)
    assert.notEqual(display.selected.method, other.method)
  }
  assert.equal(open('?metal=mnd').display.reference, undefined)
  const interval = open('?periodo=fechas&desde=2026-12-17&hasta=2026-12-20')
  assert.equal(interval.display.primary.points.length, 4)
  assert.equal(interval.display.selected.day, '2026-12-20')
})

test('Maipo y Cuncumén separan puntos, laboratorios y resultados preliminares', async () => {
  const { verdict } = await vite.ssrLoadModule('/src/explorer/verdict.ts')
  const river = open('?estudio=maipo')
  const well = open('?estudio=cuncumen')
  assert.deepEqual(river.sites, ['M1', 'M3', 'M4'])
  assert.deepEqual(well.sites, ['M2'])
  assert.equal(well.study.area, 'captacion')
  assert.equal(well.pairs.length, 0)
  assert.equal(river.study.points.length + well.study.points.length, 16)
  // Figura 2, p. 3. Cada fila sigue el orden de M1 a M4, incluido el pozo.
  for (const [lab, metal, values] of [
    ['LSA-PUCV', 'mnx', ['0,509', '1,004', '0,741', '0,662']],
    ['CEAM-UPLA', 'mnx', ['0,970', '0,403', '1,080', '0,628']],
    ['LSA-PUCV', 'cux', ['0,205', '<0,050', '0,764', '0,378']],
    ['CEAM-UPLA', 'cux', ['0,541', '0,038', '0,098', '0,282']],
  ]) {
    for (const [i, raw] of values.entries()) {
      const id = i === 1 ? 'cuncumen' : 'maipo'
      const { display } = open(
        `?estudio=${id}&punto=M${i + 1}&parametro=${metal}&fecha=2026-12-20&muestra=${lab}`,
      )
      const r = display.selected
      assert.equal(r.raw, raw)
      assert.equal(r.sample, lab)
      assert.equal(r.day, '2026-12-20')
      assert.equal(r.time, '')
      assert.equal(r.published, '2026-12-24')
      assert.equal(display.reference.use, 'riego')
      assert.equal(display.reference.value, 0.2)
      assert.match(verdict(display).detail, /Preliminar/)
      assert.equal(
        verdict(display).tone,
        metal === 'cux' && (i === 1 || (i === 2 && lab === 'CEAM-UPLA'))
          ? 'within'
          : 'above',
      )
      if (raw.startsWith('<')) {
        assert.equal(r.value, null)
        assert.equal(r.limit, 0.05)
        assert.doesNotMatch(verdict(display).detail, /veces/)
      }
    }
  }
  assert.equal(open('?estudio=siss').display.reference.value, 0.6)
  assert.equal(
    open('?estudio=maipo&vista=comparar&con=cuncumen').display.secondary,
    undefined,
  )
})
