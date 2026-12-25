import assert from 'node:assert/strict'
import test from 'node:test'
import { riverRecord } from '../src/rios/model.ts'
import cases from '../src/rios/casos.json' with { type: 'json' }
import samples from '../src/rios/muestras.json' with { type: 'json' }

const byId = new Map(cases.map((c) => [c.id, c]))

function date(value) {
  assert.match(value, /^\d{4}-\d{2}-\d{2}$/)
  assert.equal(new Date(value).toISOString().slice(0, 10), value)
}

function evidence(record) {
  for (const key of ['fuente', 'documento', 'ubicacion']) {
    assert.match(record[key], /\S/, key)
  }
  const url = new URL(record.url)
  assert.equal(url.protocol, 'https:')
  assert(!url.username && !url.password)
  date(record.fecha)
  date(record.consulta)
  assert(record.fecha <= record.consulta)
  if (record.publicacion !== null) {
    date(record.publicacion)
    assert(record.publicacion <= record.consulta)
  }
}

test('Cada caso conserva sus fuentes y la cronología de más reciente a más antigua', () => {
  assert.equal(byId.size, cases.length)
  for (const c of cases) {
    assert.match(c.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    for (const key of ['nombre', 'lugar', 'region', 'resumen', 'pendiente']) {
      assert.match(c[key], /\S/, c.id)
    }
    assert(c.hitos.length, c.id)
    const seen = new Set()
    for (const [i, h] of c.hitos.entries()) {
      evidence(h)
      assert.match(h.titulo, /\S/)
      assert.match(h.texto, /\S/)
      if (i) assert(c.hitos[i - 1].fecha >= h.fecha, c.id)
      const key = JSON.stringify([h.fecha, h.titulo, h.documento])
      assert(!seen.has(key), key)
      seen.add(key)
    }
  }
})

test('Los resultados tienen lugar, unidad, signo, procedencia e identidad propia', () => {
  const seen = new Set()
  for (const m of samples) {
    evidence(m)
    assert(byId.has(m.caso), m.caso)
    for (const key of ['lugar', 'parametro', 'unidad'])
      assert.match(m[key], /\S/)
    for (const key of ['fraccion', 'metodo', 'muestra']) {
      if (m[key] !== null) assert.match(m[key], /\S/)
    }
    if (m.hora !== null)
      assert.match(m.hora, /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/)
    assert(Number.isFinite(m.valor))
    assert(['=', '<', '>'].includes(m.signo))
    const key = JSON.stringify([
      m.caso,
      m.documento,
      m.lugar,
      m.fecha,
      m.hora,
      m.muestra,
      m.parametro,
      m.fraccion,
      m.metodo,
    ])
    assert(!seen.has(key), key)
    seen.add(key)
  }
})

test('El índice admite nuevas fichas y solo entrega los resultados del caso elegido', () => {
  const added = { ...cases[0], id: 'caso-de-prueba' }
  const all = { cases: [...cases, added], samples }
  const index = riverRecord(all, '/rios')
  assert.deepEqual(index.samples, [])
  assert.equal(index.directory.length, all.cases.length)
  for (const c of all.cases) {
    const expected = samples.filter((m) => m.caso === c.id)
    const home = riverRecord(all, '/rios/' + c.id)
    assert(home.samples.length <= 12)
    const record = riverRecord(all, '/rios/' + c.id + '/mediciones')
    assert.deepEqual(home.samples[0], record.samples[0])
    assert.equal(record.current.id, c.id)
    assert.deepEqual(record.samples, expected)
    const item = index.directory.find((d) => d.id === c.id)
    assert.equal(item.latest, c.hitos[0].fecha)
    assert.equal(item.events, c.hitos.length)
    assert.equal(item.samples, expected.length)
  }
  assert.deepEqual(riverRecord(all, '/rios/desconocido').samples, [])
})

// Estas referencias protegen el corte revisado y permiten agregar otras fechas.
test('Los hitos distinguen la fecha del hecho de la publicación y de la consulta', () => {
  function event(id, day, key, expected) {
    const matches = byId
      .get(id)
      .hitos.some(
        (h) =>
          h.fecha === day &&
          (typeof expected === 'string'
            ? h[key] === expected
            : expected.test(h[key])),
      )
    assert(matches, [id, day, key, expected].join(' · '))
  }
  event('choapa', '2024-06-24', 'publicacion', '2024-06-28')
  event('choapa', '2024-06-27', 'ubicacion', /9.*numeral 35/)
  event('choapa', '2024-07-24', 'ubicacion', /9.*numeral 38.*1212/)
  event('choapa', '2025-12-02', 'publicacion', '2025-12-02')
  event('choapa', '2026-08-12', 'documento', /MP-031-2024.*2299/)
  event('blanco', '2026-11-05', 'publicacion', '2026-11-06')
  event('blanco', '2026-11-06', 'documento', /4183/)
  event('blanco', '2026-11-26', 'documento', /3051/)
  event('estrecho', '2016-06-02', 'ubicacion', /37.*23\.7/)
  event('estrecho', '2016-12-01', 'documento', /52299/)
  event('estrecho', '2018-01-17', 'publicacion', '2018-01-18')
  event('estrecho', '2022-07-14', 'documento', /127\.275-2020/)
  event('estrecho', '2026-05-29', 'documento', /descarga.*DAR/i)
  event('la-ligua', '2024-06-13', 'publicacion', '2024-06-14')
  event('la-ligua', '2024-06-14', 'publicacion', '2024-06-14')
  event('la-ligua', '2025-07-24', 'publicacion', '2025-07-24')
  event('loa', '1997-04-22', 'url', /F433\.pdf/)
  event('loa', '2000-01-31', 'ubicacion', /8/)
  event('damas', '2019-02-08', 'ubicacion', /11.*tabla 4/)
  event('damas', '2019-02-26', 'ubicacion', /11.*tabla 5/)
  event('damas', '2022-12-02', 'fuente', /Watt/)
  event('damas', '2023-12-07', 'texto', /9,9 unidades/)
  event('damas', '2024-01-12', 'texto', /esperaba la aprobación/)
  event('damas', '2024-01-15', 'ubicacion', /38.*41/)
  event('cruces', '2013-07-27', 'ubicacion', /7 y 8/)
  event('cruces', '2015-04-07', 'ubicacion', /42.*4\.1\.1\.1/)
  event('cruces', '2015-07-27', 'ubicacion', /42.*4\.1\.1\.1/)
})

function reading(rows, day, parameter, site) {
  const matches = rows.filter(
    (m) =>
      m.fecha === day &&
      m.parametro === parameter &&
      (m.muestra ?? m.lugar).includes(site),
  )
  assert.equal(matches.length, 1, [day, parameter, site].join(' · '))
  const [m] = matches
  assert.equal(m.hora, null)
  assert.equal(m.publicacion, null)
  return m
}

test('Choapa conserva los dos puntos superficiales del 27 de junio y excluye los pozos', () => {
  const rows = samples.filter(
    (m) => m.caso === 'choapa' && m.documento.includes('MP-031-2024'),
  )
  for (const [direction, ph, temp, oxygen] of [
    ['arriba', 7.3, 10.7, 88.7],
    ['abajo', 8.1, 11.3, 96.7],
  ]) {
    for (const [parameter, value, unit] of [
      ['pH', ph, 'sin unidad'],
      ['Temperatura', temp, '°C'],
      ['Saturación de oxígeno', oxygen, '%'],
    ]) {
      const m = reading(rows, '2024-06-27', parameter, direction)
      assert.deepEqual([m.signo, m.valor, m.unidad], ['=', value, unit])
      assert.match(m.ubicacion, /6 y 7.*superficial.*UTM/)
      assert.match(m.metodo, /terreno/)
    }
  }
  assert(!rows.some((m) => /pozo/i.test(m.lugar)))
})

test('Damas conserva el signo mayor que y el punto del río a 400 m, separado del efluente 196', () => {
  const rows = samples.filter(
    (m) => m.caso === 'damas' && m.documento.includes('D-231-2021'),
  )
  assert(!rows.some((m) => /196-2019/.test(m.muestra)))
  for (const [day, id, coliforms, coli, ph] of [
    ['2019-02-08', '140-2019', 112.6, 64.4, 7.32],
    ['2019-02-08', '139-2019', 2419.6, 613.1, 7.25],
    ['2019-02-26', '197-2019', 101, 36.8, 6.82],
  ]) {
    for (const [parameter, value] of [
      ['Coliformes fecales', coliforms],
      ['Escherichia coli', coli],
      ['pH', ph],
    ]) {
      const m = reading(rows, day, parameter, id)
      assert.equal(m.valor, value)
      assert.equal(m.signo, value === 2419.6 ? '>' : '=')
      assert.equal(m.unidad, parameter === 'pH' ? 'sin unidad' : 'ger/100ml')
      assert.equal(m.metodo, null)
      assert.match(
        m.ubicacion,
        id === '197-2019' ? /11, tabla 5/ : /11, tabla 4.*476.*467/,
      )
      assert.match(m.lugar, id === '139-2019' ? /aguas abajo/ : /aguas arriba/)
      if (id === '197-2019') assert.match(m.lugar, /400 m/)
    }
  }
})

test('Cruces conserva las fechas por estación y los promedios disueltos en µg/L', () => {
  const rows = samples.filter(
    (m) => m.caso === 'cruces' && m.url.includes('/1249/'),
  )
  for (const [site, april, july, mn, cu] of [
    ['Ciruelos', '08', '27', [11.4, 2.6], [0.7, 0.7]],
    ['Rucaco', '08', '27', [25.3, 2.8], [0.7, 0.6]],
    ['Fuerte San Luis', '08', '27', [3.5, 2.8], [0.7, 0.5]],
    ['Santa Clara', '07', '28', [0.2, 1.3], [0.7, 0.5]],
    ['Punucapa', '09', '28', [1.8, 1.5], [0.7, 0.7]],
  ]) {
    for (const [i, day] of ['2015-04-' + april, '2015-07-' + july].entries()) {
      for (const [metal, value, page] of [
        ['Manganeso', mn[i], 86],
        ['Cobre', cu[i], 87],
      ]) {
        const m = reading(rows, day, metal + ' disuelto (promedio)', site)
        assert.deepEqual(
          [m.valor, m.unidad, m.signo, m.fraccion],
          [value, 'µg/L', '=', 'disuelta'],
        )
        assert.equal(new URL(m.url).hash, '#page=' + page)
        assert.match(m.metodo, /0,45 µm.*ICP-MS/)
        assert.match(m.ubicacion, /Desviación estándar.*µg\/L.*42 y 43/)
      }
    }
  }
})

test('Loa conserva las tomas del mismo día por laboratorio y dos umbrales en ppm', () => {
  const rows = samples.filter(
    (m) => m.caso === 'loa' && m.url.includes('F433.pdf'),
  )
  assert.match(
    byId.get('loa').pendiente,
    /Quillagua.*mg\/L.*partes por millón/i,
  )
  assert(
    !rows.some(
      (m) => /Quillagua/i.test(m.lugar) && /arsénico/i.test(m.parametro),
    ),
  )
  for (const [day, lab, dqo, n] of [
    ['1997-03-12', 'CESMEC', 1880, 0.2],
    ['1997-03-13', 'U. AFTA', 1035, 0.6],
    ['1997-03-13', 'CESMEC', 670, 0.2],
    ['1997-03-22', 'Agua Calidad', 1970, null],
  ]) {
    const m = reading(rows, day, 'Demanda química de oxígeno', lab)
    assert.deepEqual([m.valor, m.unidad, m.signo], [dqo, 'ppm', '='])
    assert.match(m.ubicacion, /p\. 7.*p\. 11/)
    if (n !== null) {
      const total = reading(rows, day, 'Nitrógeno total', lab)
      assert.deepEqual(
        [total.valor, total.unidad, total.signo],
        [n, 'ppm', n === 0.2 ? '<' : '='],
      )
    }
  }
})
