import { strict as assert } from 'node:assert'
import test from 'node:test'
import { testVite } from './vite.mjs'
import snapshot from '../public/data/snapshot.json' with { type: 'json' }

// Vite resuelve los módulos TS y las planillas del catálogo sin abrir un puerto.
const vite = await testVite()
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

test('La planilla del 26 conserva los enlaces a las 669 filas de la edición del 22', async () => {
  const before = (
    await import('../src/explorer/data/red-filas-2026-12-22.json', {
      with: { type: 'json' },
    })
  ).default
  assert.equal(Object.keys(before).length, 669)
  assert.equal(new Set(Object.values(before)).size, 669)
  const old = open(
    '?estudio=red&punto=Lo+Barnechea&parametro=as&fecha=2026-12-21&hora=08:23&muestra=Fila+47',
  )
  const chosen = old.display.selected
  assert.equal(chosen.sample, 'Hoja1 · Fila 382')
  assert.equal(chosen.time, '08:23')
  assert.equal(chosen.raw, '0,0057')
  for (const [prev, row] of [
    [735, 1412],
    [1478, 1416],
  ]) {
    const duplicate = open(
      '?estudio=red&punto=Las+Condes&fecha=2026-12-08&hora=10:30&muestra=Fila+' +
        prev,
    )
    assert.equal(duplicate.display.selected.sample, 'Hoja1 · Fila ' + row)
    const shared = link({
      ...duplicate.state,
      ...keyAt(duplicate.display.selected),
    })
    assert.deepEqual(open(shared).display.selected, duplicate.display.selected)
  }
})

test('Los enlaces de las cuatro planillas anteriores conservan el resultado y la fila al compartir', async () => {
  const load = async (day) =>
    (
      await import('../src/explorer/data/red-filas-2026-12-' + day + '.json', {
        with: { type: 'json' },
      })
    ).default
  const [rows22, rows24, rows25, rows26] = await Promise.all(
    [22, 24, 25, 26].map(load),
  )
  const red = studies.find((s) => s.id === 'red')
  const current = new Map(red.points.map((p) => [p.sample, p]))
  assert.equal(current.size, 800)
  for (const [day, rows, count, next] of [
    [22, rows22, 669, (n) => rows26[rows25[rows24[n]]]],
    [24, rows24, 728, (n) => rows26[rows25[n]]],
    [25, rows25, 754, (n) => rows26[n]],
    [26, rows26, 775, (n) => n],
  ]) {
    assert.equal(Object.keys(rows).length, count)
    assert.equal(new Set(Object.values(rows)).size, count)
    for (const [old, mapped] of Object.entries(rows)) {
      const row = next(mapped)
      const p = current.get('Hoja1 · Fila ' + row)
      assert(p)
      const query = new URLSearchParams({
        estudio: 'red',
        punto: p.site,
        parametro: p.parameter,
        fecha: p.day,
        hora: p.time,
        muestra: (day === 22 ? 'Fila ' : 'Hoja1 · Fila ') + old,
        periodo: 'todo',
      })
      if (day >= 25) query.set('planilla', '2026-12-' + day)
      const result = open('?' + query)
      assert.equal(result.display.selected, p)
      const shared = link({ ...result.state, ...keyAt(p) })
      assert.match(shared, /planilla=2026-12-27/)
      assert.equal(open(shared).display.selected, p)
      query.set('fila', old)
      assert.equal(readSelection('?' + query).row, row)
      if (day !== 22) {
        query.delete('muestra')
        assert.equal(open('?' + query).display.selected, p)
      }
    }
  }
})

test('ANAM conserva las dos rondas del 22, las fracciones y los reparos de ACHIPIA', () => {
  const points = studies.find((s) => s.id === 'anam').points
    .filter((p) => p.day >= '2026-12-21' && p.day <= '2026-12-23')
  assert.equal(points.filter((p) => p.raw.startsWith('<')).length, 4)
  const at = (day, site, parameter) =>
    points.filter(
      (p) =>
        p.day === '2026-12-' + day &&
        p.site === site &&
        p.parameter === parameter,
    )
  assert.equal(points.length, 152)
  assert.equal(
    new Set(points.map((p) => [p.day, p.site, p.time, p.parameter].join('|')))
      .size,
    152,
  )
  assert.deepEqual(
    at(22, 'Mallarauco', 'so4')
      .map((p) => [p.time, p.raw])
      .sort(),
    [
      ['06:40', '323,95'],
      ['18:30', '340,6'],
    ],
  )
  assert.equal(
    at(22, 'Esperanza Bajo', 'so4').find((p) => p.time === '05:45').raw,
    '334,6',
  )
  assert.equal(at(22, 'Mallarauco', 'ce').length, 0)
  assert.equal(
    points.filter((p) => p.day.endsWith('-22') && p.parameter === 'ce').length,
    3,
  )
  assert(
    !points.some((p) => p.day.endsWith('-23') && p.site === 'Esperanza Bajo'),
  )
  assert.equal(at(23, 'Mallarauco', 'cd')[0].raw, '<0,00004')
  assert.equal(at(22, 'Mallarauco', 'al')[0].raw, '<0,062')
  assert.equal(at(23, 'Las Mercedes', 'mn')[0].raw, '0,564')
  assert.equal(at(23, 'Las Mercedes', 'mnd')[0].raw, '0,380')
  assert.match(at(23, 'Las Mercedes', 'mnd')[0].url, /#page=10$/)
  assert.match(
    at(22, 'Las Mercedes', 'cud').find((p) => p.time === '05:25').url,
    /#page=12$/,
  )
  assert.equal(at(22, 'Las Mercedes', 'fe').length, 1)
  for (const code of ['fed', 'ald'])
    assert.equal(at(23, 'Las Mercedes', code).length, 0)
  const dissolved = open(
    '?estudio=anam&punto=Las+Mercedes&parametro=mnd',
  ).display
  assert.equal(dissolved.selected.raw, '0,380')
  assert.equal(dissolved.reference, undefined)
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
  const latestIntake = open('?estudio=siss').display.selected
  assert.equal(latestIntake.raw, '0,470')
  assert.match(latestIntake.note, /14:13 h de Chile/)
  assert.equal(latestIntake.day, '2026-12-27')
  assert.equal(latestIntake.time, '07:00')
  assert.equal(latestIntake.source, 'SISS vía Gob.cl')
  assert.match(latestIntake.url, /extienden-paralizacion/)
  assert.equal(latestIntake.parameter, 'mnx')
  assert.equal(latestIntake.published, '2026-12-27')
  assert.match(latestIntake.note, /mantenerse bajo 0,6 mg.L/)
  assert.equal(
    open('?estudio=siss&fecha=2026-12-25&hora=07:00').display.selected.raw,
    '0,693',
  )
  const maxima = open('?estudio=peak').display
  assert.equal(maxima.selected.day, '2026-12-24')
  assert.match(maxima.primary.study.info, /Falta confirmar si la cifra del 22/)
  assert(!maxima.primary.points.some((point) => point.day === '2026-12-22'))
  const early = open('?estudio=siss&fecha=2026-12-24&hora=07:00').display
    .selected
  assert.equal(early.raw, '0,83')
  assert.equal(early.source, 'Aguas Andinas vía Gob.cl')
  assert.equal(early.published, '2026-12-25')
  assert.equal(open('?estudio=red').display.reference.use, 'agua potable')
})

test('San Enrique conserva las dos horas del 25 sin inventar lecturas ni fusionar cifras iguales', () => {
  const evening = open('?estudio=siss&fecha=2026-12-25&hora=19:00')
  const { selected, primary, reference } = evening.display
  assert.deepEqual(
    primary.points
      .filter((p) => ['2026-12-25', '2026-12-26'].includes(p.day))
      .map((p) => [p.day, p.time, p.raw]),
    [
      ['2026-12-25', '07:00', '0,693'],
      ['2026-12-25', '19:00', '0,601'],
      ['2026-12-26', '07:00', '0,601'],
    ],
  )
  assert.equal(selected.time, '19:00')
  assert.equal(selected.published, '2026-12-25')
  assert.equal(selected.site, 'Bocatoma San Enrique')
  assert.equal(selected.source, 'SISS vía Gob.cl')
  assert.equal(selected.url, 'https://www.gob.cl/reportemapocho/')
  assert.equal(selected.parameter, 'mnx')
  assert.equal(selected.method, 'Sin informar')
  assert.equal(selected.sample, undefined)
  assert.equal(reference.use, 'captación')
  assert.equal(reference.value, 0.6)
  assert.match(selected.note, /hora del dato.*17:00 y 18:00.*sin dar cifras/)
  assert.equal(open(link(evening.state)).display.selected.time, '19:00')
  assert.equal(open('?estudio=siss').display.selected.day, '2026-12-27')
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
      // Los enlaces originales con mnx y cux siguen llegando al mismo dato.
      assert.equal(r.parameter, metal.slice(0, -1))
      assert.equal(display.parameter, metal === 'cux' ? 'Cobre total' : 'Manganeso total')
      assert.equal(
        r.method,
        lab === 'LSA-PUCV' ? 'EPA 3015A/7000B' : 'EPA 3051a/200.7 · ICP-OES',
      )
      assert.match(r.url, /rio-maipo\.pdf#page=3$/)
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

test('ANAM separa BC7 de la bocatoma y conserva los turnos, los vacíos y la medición directa', () => {
  const study = studies.find((s) => s.id === 'anam')
  assert.equal(study.points.length, 159)
  assert.equal(
    open('?estudio=anam&fecha=2026-12-23').display.selected.day,
    '2026-12-23',
  )
  assert.equal(
    open('?estudio=anam&parametro=ph').display.selected.parameter,
    'ph',
  )
  const historical = study.points.filter((p) => p.day === '2026-12-20')
  assert.deepEqual(
    historical.map((p) => [p.site, p.time, p.parameter, p.raw]),
    [
      ['Las Mercedes', '06:15', 'mn', '7,797'],
      ['Las Mercedes', '06:15', 'cd', '0,01025'],
      ['Las Mercedes', '17:40', 'cd', '0,00825'],
    ],
  )
  assert.match(historical[2].url, /B012-1.pdf#page=2$/)
  assert.equal(historical[2].published, '2026-12-22')
  assert.equal(
    open('?estudio=anam&punto=Las+Mercedes&parametro=mn').display.selected.raw,
    '0,564',
  )
  const fresh = study.points.filter((p) => p.day > '2026-12-23')
  assert.ok(
    fresh.every(
      (p) =>
        p.site === 'Bocatoma Las Mercedes' &&
        p.published === '2026-12-26' &&
        p.dateLabel === 'Documento fechado',
    ),
  )
  assert.deepEqual(
    fresh.map((p) => [
      p.sample,
      p.time,
      p.parameter,
      p.raw,
      p.url.split('#')[1],
    ]),
    [
      ['C39 · Tarde', '', 'mn', '0,230', 'page=9'],
      ['C38 · Mañana', '05:40', 'mn', '0,312', 'page=8'],
      ['C38 · Mañana', '05:40', 'cux', '0,290', 'page=8'],
      ['C38 · Mañana', '05:40', 'cd', '0,00103', 'page=8'],
    ],
  )
  const url = '?estudio=anam&punto=Bocatoma+Las+Mercedes'
  const latest = open(url)
  assert.equal(latest.display.selected, fresh[0])
  const shared = link({ ...latest.state, ...keyAt(fresh[0]) })
  assert(!shared.includes('hora='))
  assert.equal(open(shared).display.selected, fresh[0])
  assert.equal(
    open(url + '&fecha=2026-12-25&hora=05:40').display.selected,
    fresh[1],
  )
  assert.equal(open(url + '&parametro=cux').display.reference, undefined)
  assert.equal(open(url + '&parametro=cd').display.reference.value, 0.01)
  assert.equal(latest.display.reference.value, 0.2)
  assert.equal(latest.pairs.length, 0)
})
