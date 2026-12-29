import { strict as assert } from 'node:assert'
import test from 'node:test'
import { testVite } from './vite.mjs'
import snapshot from '../public/data/snapshot.json' with { type: 'json' }

const vite = await testVite()
const { catalog } = await vite.ssrLoadModule('/src/explorer/catalog.ts')
const { selectData } = await vite.ssrLoadModule('/src/explorer/model.ts')
const { verdict } = await vite.ssrLoadModule('/src/explorer/verdict.ts')
const studies = catalog(snapshot)
const display = (study, metal, site, day) =>
  selectData(studies, { study, metal, site, day, period: 'todo' }).display

test('La diferencia con DEIS solo afecta la turbiedad de Los Almendros del 17', () => {
  const turb = (day) => display('laboratorio', 'turb', 'RM-LA', day)
  const status = verdict(turb('2026-12-17'))
  assert.equal(status.tone, 'neutral')
  assert.equal(status.disputed, true)
  assert.match(status.detail, /423\/26.*86,46 NTU.*sin hora/)
  assert(!verdict(turb('2026-12-10')).disputed)
  assert(!verdict(display('laboratorio', 'ce', 'RM-LA', '2026-12-17')).disputed)
})

test('El gráfico usa la selección y cada fila usa su propia toma', () => {
  const river = display('sma', 'mn', 'RM-LA', '2026-12-11')
  assert.deepEqual(verdict(river), {
    tone: 'above',
    title: 'Sobre el límite de riego',
    detail: '25,35 veces el límite (0,20 mg/L)',
  })
  const atLimit = { ...river.selected, value: 0.2, raw: '0,20' }
  assert.equal(verdict(river, atLimit).title, 'En el límite de riego')
  assert.equal(verdict(river, atLimit).tone, 'within')
  const justAbove = { ...atLimit, value: 0.2001, raw: '0,2001' }
  assert.equal(verdict(river, justAbove).tone, 'above')
  assert.match(verdict(river, justAbove).detail, /100,05 %/)
  const canal = display('anam', 'mn', 'Mallarauco')
  assert.match(verdict(canal, canal.primary.points[0]).detail, /57 %/)
  assert.equal(verdict(canal).title, 'Bajo el límite de riego')
})

test('El porcentaje redondeado conserva la diferencia con el límite y con cero', () => {
  const intake = display('siss', 'mnx', 'Bocatoma San Enrique', '2026-12-26')
  assert.equal(intake.selected.raw, '0,601')
  assert.equal(
    verdict(intake).detail,
    'Agua cruda · 100,17 % del límite (0,60 mg/L)',
  )
  const detail = (value) =>
    verdict(intake, { ...intake.selected, value }).detail
  assert.match(detail(0.600001), /Más del 100 %/)
  assert.match(detail(0.599999), /Menos del 100 %/)
  assert.match(detail(0.6), /· 100 %/)
  assert.match(detail(0.000001), /Menos del 0,01 %/)
  assert.match(detail(0), /· 0 %/)
})

test('«<» permite concluir solo si el umbral no supera el límite', () => {
  const network = display('red', 'mn')
  const censored = (limit) =>
    verdict(network, {
      ...network.selected,
      raw: '<' + limit.toLocaleString('es-CL'),
      value: null,
      limit,
    })
  for (const result of [censored(0.016), censored(0.1)]) {
    assert.equal(result.tone, 'within')
    assert.equal(result.title, 'Bajo el límite de agua potable')
    assert.match(result.detail, /0,10 mg\/L.*exacto desconocido/)
    assert.doesNotMatch(result.detail, /veces|×|%/)
  }
  const unclear = censored(0.11)
  assert.equal(unclear.tone, 'neutral')
  assert.match(unclear.detail, /«<».*agua potable.*0,10 mg\/L/)
})

test('La captación se compara como agua cruda y solo la red usa agua potable', () => {
  for (const study of ['siss', 'peak']) {
    const result = verdict(display(study, 'mnx'))
    assert.equal(
      result.title,
      study === 'siss'
        ? 'Bajo el límite de captación'
        : 'Sobre el límite de captación',
    )
    assert.match(result.detail, /Agua cruda.*0,60 mg\/L/)
  }
  const network = display('red', 'mn')
  assert.equal(verdict(network, display('sma', 'mn').selected).tone, 'neutral')
})

test('Se distingue la fracción disuelta, la omitida y la referencia preliminar', () => {
  for (const key of ['mnd', 'cud']) {
    const result = verdict(display('dga', key, 'RM-LA'))
    assert.equal(result.tone, 'neutral')
    assert.match(result.detail, /total/)
  }
  assert.match(verdict(display('gore', 'mnx')).detail, /No se indica/)
  assert.equal(verdict(display('muni', 'ni')).tone, 'neutral')
  const pre = verdict(display('pre', 'mnx', 'Mallarauco'))
  assert.equal(pre.title, 'Bajo el límite de riego')
  assert.match(pre.detail, /Preliminar.*35 %.*0,20 mg\/L/)
  assert.match(
    verdict(display('pre', 'alx', 'Mallarauco')).detail,
    /Preliminar.*5 mg\/L.*exacto desconocido/,
  )
})

test('El rango de pH incluye ambos extremos y no se expresa en múltiplos', () => {
  const ph = display('anam', 'ph')
  assert.equal(ph.selected.parameter, 'ph')
  const read = (value) =>
    verdict(ph, { ...ph.selected, raw: value.toLocaleString('es-CL'), value })
  for (const value of [5.5, 9]) {
    assert.equal(read(value).tone, 'within')
    assert.equal(read(value).detail, 'Rango 5,5 a 9,0')
  }
  assert.equal(read(5.4).title, 'Bajo el rango de riego')
  assert.equal(read(9.1).title, 'Sobre el rango de riego')
  const below = { ...ph.selected, raw: '<5,5', value: null, limit: 5.5 }
  assert.equal(verdict(ph, below).title, 'Bajo el rango de riego')
  assert.equal(verdict(ph, { ...below, raw: '<9', limit: 9 }).tone, 'neutral')
})

test('La conductividad solo muestra el tramo orientativo a 25 °C', () => {
  const result = verdict(display('anam', 'ce', 'Mallarauco'))
  assert.equal(result.tone, 'neutral')
  assert.match(result.title, /orientativo/)
  assert.equal(result.detail, '> 1.500 a 3.000 µS/cm a 25 °C')
})
