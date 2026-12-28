import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { testVite } from './vite.mjs'
import {
  comparable,
  laboratory,
  previousRiverLink,
  riverRecord,
  sampleId,
  sectionPath,
  slug,
  readingText,
  newestFirst,
} from '../src/rios/model.ts'
import cases from '../src/rios/casos.json' with { type: 'json' }
import samples from '../src/rios/muestras.json' with { type: 'json' }
import news from '../src/rios/noticias.json' with { type: 'json' }
import places from '../src/rios/paisajes.json' with { type: 'json' }
import snapshot from '../public/data/snapshot.json' with { type: 'json' }

const vite = await testVite('pages')
const { regionalReport, shortPlace } =
  await vite.ssrLoadModule('/src/rios/cover.ts')
const { reference } = await vite.ssrLoadModule('/src/rios/measurements.ts')
const { riverReport } = await vite.ssrLoadModule('/src/riverReport.ts')
const { governments, presidentAt } =
  await vite.ssrLoadModule('/src/portraits.tsx')
const { events } = await vite.ssrLoadModule('/src/events.ts')
const all = { cases, samples, news }
const get = (id, section) => riverRecord(all, sectionPath(id, section))

test('Cada inicio entrega la última toma, su parámetro, foto y hasta siete observaciones compatibles', () => {
  const photos = new Set()
  const ids = new Set(samples.map((row) => row.caso + '/' + sampleId(row)))
  assert.equal(ids.size, samples.length)
  for (const c of cases) {
    const { id } = c
    const { cover, samples: first } = get(id)
    const readings = samples.filter((r) => r.caso === id).sort(newestFirst)
    assert.equal(first[0], readings[0])
    assert.equal(cover[0].sample, readings[0])
    const photo = places[id]
    assert.equal(photo.file, id + '.jpg')
    assert.match(photo.url, /^https:\/\//)
    assert.match(photo.license, /^https:\/\/creativecommons.org\//)
    assert(photo.credit && photo.by && photo.name)
    photos.add(
      createHash('sha256')
        .update(readFileSync('public/photos/' + photo.file))
        .digest('hex'),
    )
    const byId = new Map(readings.map((r) => [sampleId(r), r]))
    for (const option of cover) {
      const { sample: r, points } = option
      const { result } = regionalReport(c, option, cover)
      assert(shortPlace(r, c.nombre))
      assert.equal(result.day, r.fecha)
      assert.equal(result.measured, readingText(r))
      assert.equal(result.tone, reference(r).tone)
      assert.equal(points.at(-1).id, sampleId(r))
      assert(points.length > 0 && points.length <= 7)
      assert.equal(result.week.filter((p) => p.selected).length, 1)
      for (const [i, p] of points.entries()) {
        const other = byId.get(p.id)
        assert.equal(other.lugar, r.lugar)
        assert(comparable(r, other))
        assert.equal(laboratory(r), laboratory(other))
        assert.equal(p.amount, other.signo === '=' ? other.valor : null)
        if (i > 0) assert(newestFirst(byId.get(points[i - 1].id), other) > 0)
      }
    }
  }
  assert.equal(photos.size, cases.length)
})

test('Últimos informes del corte revisado. La comparación pertenece al indicador y al uso, nunca al río entero', () => {
  const opening = [
    ['loa', '2025-11-20', 'Arsénico total', '0,186 mg/L', 'high', '1,86'],
    ['damas', '2025-11-11', 'Hierro total', '0,283 mg/L', 'ok'],
    ['cruces', '2026-09-01', 'pH', '6,75', 'ok'],
    ['estrecho', '2026-07-23', 'pH', '5,05', 'high'],
    ['blanco', '2025-11-25', 'Cobre total', '0,061 mg/L', 'ok'],
    ['la-ligua', '2024-11-05', 'Sulfato', '438,7 mg/L', 'high', '1,75'],
    ['aconcagua', '2025-11-26', 'Cobre total', '<0,007 mg/L', 'ok'],
    ['choapa', '2025-11-06', 'Cobre total', '<0,007 mg/L', 'ok'],
    ['maipo', '2026-12-20', 'Manganeso total', '0,509 mg/L', 'high', '2,55'],
  ]
  for (const [id, day, param, amount, color, multiple] of opening) {
    const { current, cover } = riverRecord(
      { ...all, samples: samples.filter((s) => s.fecha <= day) },
      sectionPath(id),
    )
    const report = regionalReport(current, cover[0], cover)
    const { result } = report
    assert.deepEqual(
      [result.day, report.name, result.measured, result.tone, result.factor],
      [day, param, amount, color, multiple],
      id,
    )
    assert.match(result.caption, /riego/)
    if (id === 'maipo') {
      assert(result.independent)
      assert.deepEqual(
        result.week.map((p) => [p.tick, p.label]),
        [
          ['LSA-PUCV', '0,509'],
          ['CEAM-UPLA', '0,970'],
        ],
      )
      assert.match(report.note, /Preliminar/)
    }
    if (id === 'estrecho') assert.match(result.caption, /bajo el rango/)
    if (id === 'la-ligua') {
      const copper = cover.find((o) => o.sample.parametro === 'Cobre total')
      assert.equal(copper.sample.fecha, day)
      assert.equal(reference(copper.sample).tone, 'ok')
    }
  }
  const atCut = {
    ...snapshot,
    batches: snapshot.batches.filter((b) => b.day <= '2026-12-23'),
  }
  const { result } = riverReport('RM-LA', atCut, 'mn')
  assert.equal(result.day, '2026-12-23')
  assert.equal(result.factor, '11,7')
  assert.equal(result.tone, 'high')
  assert.equal(result.week.length, 7)
  assert.equal(riverReport('RM-LA', atCut, 'mnd').result.tone, 'unknown')
})

test('Los enlaces anteriores del Maipo conservan la muestra al completar la fracción', () => {
  const { cover } = get('maipo')
  const links = cover.map(({ sample }) => sampleId(sample))
  const rows = samples.filter(
    (r) => r.caso === 'maipo' && r.fecha === '2026-12-20',
  )
  assert.equal(rows.length, 12)
  for (const r of rows) {
    const before = {
      ...r,
      parametro: r.parametro.replace(' total', ''),
      fraccion: null,
    }
    assert.equal(sampleId(r), sampleId(before))
    assert(links.includes(sampleId(before)))
    assert.equal(reference(before).tone, 'unknown')
    assert.deepEqual(reference(r).levels, [0.2])
  }
  assert(links.includes('2026-12-20-rio-maipo-m3-cobre-po3-m3-lsa-pucv'))
})

test('Sostiene los signos y reconoce cuándo no se puede decidir de qué lado queda un resultado', () => {
  const r = samples.find(
    (r) => r.caso === 'loa' && r.parametro === 'Arsénico total',
  )
  const check = (patch, tone, status) => {
    const output = reference({ ...r, ...patch })
    assert.equal(output.tone, tone)
    if (status) assert.equal(output.status, status)
  }
  check({ valor: 0.1 }, 'ok', 'within')
  check({ valor: 0.1, signo: '<' }, 'ok', 'below')
  check({ valor: 0.1, signo: '>' }, 'high', 'above')
  check({ valor: 0.12, signo: '<' }, 'unknown')
  check({ valor: 0.05, signo: '>' }, 'unknown')
  check({ fraccion: 'disuelta' }, 'unknown')
  check({ unidad: 'ppm' }, 'unknown')
  check({ parametro: 'Sulfato', fraccion: null, valor: 251 }, 'high')
  const ph = { parametro: 'pH', fraccion: null, unidad: 'sin unidad' }
  check({ ...ph, valor: 5.5 }, 'ok', 'within')
  check({ ...ph, valor: 9 }, 'ok', 'within')
  check({ ...ph, valor: 5.5, signo: '<' }, 'high', 'below')
  check({ ...ph, valor: 9, signo: '>' }, 'high', 'above')
  check({ ...ph, valor: 7, signo: '<' }, 'unknown')
  const coliform = {
    parametro: 'Coliformes fecales',
    fraccion: null,
    valor: 950,
    unidad: 'NMP/100 mL',
  }
  assert.match(reference({ ...r, ...coliform }).text, /ras de suelo.*crudas/)
  check({ ...coliform, unidad: 'ger/100ml' }, 'unknown')
})

test('Noticias y cronologías regionales conservan su río, el mandato correcto y una fuente consultable', () => {
  const newsKeys = new Set()
  for (const c of cases) {
    const stories = get(c.id, 'noticias')
    const timeline = get(c.id, 'cronologia')
    for (const v of [stories, timeline]) {
      assert.equal(v.samples.length, 0)
      assert.equal(v.cover, undefined)
      assert.equal(v.current.id, c.id)
    }
    assert.equal(timeline.news.length, 0)
    assert(stories.news.length > 0)
    assert.equal(
      new Set(c.hitos.map((h) => slug(h.titulo))).size,
      c.hitos.length,
    )
    for (const h of c.hitos) {
      const gov = governments[presidentAt(h.fecha)]
      assert(gov?.src && gov.name, h.fecha)
      assert(readFileSync('public' + gov.src).length > 1000)
    }
    for (const [i, n] of stories.news.entries()) {
      assert.equal(n.caso, c.id)
      if (i) assert(stories.news[i - 1].fecha >= n.fecha)
      for (const field of [
        'titulo',
        'documento',
        'texto',
        'ubicacion',
        'fuente',
        'tipo',
      ])
        assert(n[field]?.trim(), field)
      assert.equal(new URL(n.url).protocol, 'https:')
      assert(n.consulta >= n.fecha)
      const identity = [c.id, n.fecha, n.titulo, n.documento].join('|')
      assert(!newsKeys.has(identity))
      newsKeys.add(identity)
    }
  }
  assert.equal(new Set(events.map((h) => slug(h.title))).size, events.length)
  assert.equal(governments[presidentAt('2010-03-10')].surname, 'Bachelet')
  assert.equal(governments[presidentAt('2010-03-11')].surname, 'Piñera')
  assert.notEqual(presidentAt('2007-03-11'), presidentAt('2015-03-11'))
  assert.equal(presidentAt('2025-02-29'), -1)
})

test('La ficha conjunta sigue abriendo las muestras de cada cauce sin reenviar una portada con filtros', () => {
  for (const sample of samples.filter((s) =>
    ['blanco', 'aconcagua'].includes(s.caso),
  )) {
    const query = '?dato=' + sampleId(sample)
    const url = new URL('https://example.org/rios/blanco-aconcagua' + query)
    assert.equal(
      previousRiverLink(url),
      sectionPath(sample.caso, 'mediciones') + query,
    )
  }
  assert.equal(
    previousRiverLink(new URL('https://example.org/rios/loa?lectura=algo')),
    undefined,
  )
  assert.equal(
    previousRiverLink(new URL('https://example.org/rios/loa#cronologia')),
    '/rios/loa/cronologia',
  )
})

test('Los símbolos de cada portada regional usan la referencia y la cota de la toma original', () => {
  const byId = new Map(samples.map((r) => [r.caso + '/' + sampleId(r), r]))
  for (const c of cases) {
    const { cover } = get(c.id)
    for (const option of cover) {
      const { result } = regionalReport(c, option, cover)
      for (const point of result.week) {
        const row = byId.get(c.id + '/' + point.id)
        assert.equal(point.mark.tone, reference(row).tone)
        assert.equal(
          point.mark.qualifier,
          row.signo === '=' ? undefined : row.signo,
        )
      }
    }
  }
})
