import assert from 'node:assert/strict'
import test from 'node:test'
import { testVite } from './vite.mjs'

const vite = await testVite('pages')
const { explainReading, explainComparison } = await vite.ssrLoadModule(
  '/src/search/analysis.ts',
)

// Los lugares, los valores y las referencias de estas pruebas son ficticios.
const irrigation = { use: 'riego', max: 0.25 }
function sample(value, day = 12, fields = {}) {
  const site = fields.site ?? 'Canal Azul'
  const parameter = fields.parameter ?? 'Cobre total'
  return {
    group: 'mediciones',
    href: '/mediciones?dia=' + day + '&lugar=' + site,
    title: parameter + ' · ' + site,
    meta: 'Informe del laboratorio',
    day: '2025-07-' + day,
    measure: {
      series: ['estudio', site, 'cu', ''].join('|'),
      site,
      parameter,
      unit: 'mg/L',
      kind: 'sample',
      area: 'riego',
      value,
      reference: irrigation,
      ...fields,
    },
  }
}

const ph = (value, day = 12) =>
  sample(value, day, {
    series: 'estudio|Canal Azul|ph|',
    parameter: 'pH',
    unit: '',
    reference: { use: 'riego', min: 5, max: 8 },
  })

test('La explicación da el lugar, la fecha, el valor y su distancia a la referencia de uso', () => {
  const text = explainReading(sample(0.3))
  assert.match(text, /Cobre total en Canal Azul.*12 jul 2025/)
  assert.match(
    text,
    /0,3 mg\/L.*0,05 mg\/L sobre el límite de riego \(0,25 mg\/L\)/,
  )
  assert.match(text, /no evalúa el consumo humano/)
  assert.match(explainReading(sample(0.245)), /0,005 mg\/L bajo el límite/)
  assert.match(explainReading(sample(0.25)), /justo en el límite/)
  assert.match(
    explainReading(sample(0.1, 11, { reference: undefined })),
    /no incluye un límite comparable/,
  )
  assert.match(
    explainReading(sample(0.1, 11, { reference: { ...irrigation, min: 1 } })),
    /no incluye un límite comparable/,
  )
  assert.match(
    explainReading(
      sample(0.1, 11, {
        area: 'potable',
        reference: { use: 'agua potable', max: 0.4 },
      }),
    ),
    /agua potable.*ese punto de la red/,
  )
  const intake = explainReading(
    sample(0.5, 11, {
      area: 'captacion',
      reference: { use: 'captación', max: 0.15 },
      kind: 'daily',
    }),
  )
  assert.match(
    intake,
    /máximo diario.*límite de captación.*antes del tratamiento/,
  )
  assert.match(
    explainReading(sample(0.1, 11, { kind: 'preliminary' })),
    /preliminar/,
  )
})

test('Una toma anterior permite medir el cambio y el cruce del límite sin inferir una tendencia', () => {
  const up = explainComparison([sample(0.3), sample(0.2, 11)], 'change')
  assert.match(up, /11 jul 2025.*12 jul 2025/)
  assert.match(up, /subió 0,1 mg\/L \(50 %\).*de 0,2 a 0,3 mg\/L/)
  assert.match(up, /límite de riego \(0,25 mg\/L\)/)
  assert.match(up, /debajo|bajo el límite/)
  assert.match(up, /encima|superó/)
  assert.match(up, /no establecen una tendencia/)
  assert.doesNotMatch(up, /000000000|NaN|Infinity/)
  assert.match(
    explainComparison([sample(0.2), sample(0.3, 11)], 'change'),
    /bajó 0,1 mg\/L \(33,33 %\)/,
  )
  assert.match(
    explainComparison([sample(0.2), sample(0.2, 11)], 'change'),
    /se mantuvo/,
  )
  assert.doesNotMatch(
    explainComparison([sample(0.2), sample(0, 11)], 'change'),
    /%|Infinity/,
  )
  assert.match(
    explainComparison([sample(0), sample(0.1, 11)], 'change'),
    /100 %/,
  )
  assert.match(
    explainComparison([sample(0.1)], 'change'),
    /No hay una toma anterior/,
  )
  assert.match(
    explainComparison([sample(1.00001), sample(1, 11)], 'change'),
    /menos de 0,01 %/,
  )
})

test('El mismo día exige horas para ordenar tomas y distingue horas distintas entre lugares', () => {
  const later = sample(0.2, 12, { time: '12:45' })
  const first = sample(0.1, 12, { time: '08:00' })
  const pair = (previous) => explainComparison([later, previous], 'change')
  assert.match(pair(first), /08:00 a 12:45.*subió 0,1 mg\/L/)
  for (const time of [undefined, '12:45', '12:45:00', '20:01', 'sin hora']) {
    const note = pair(sample(0.1, 12, { time }))
    assert.match(note, /sin horas distintas/)
    assert.doesNotMatch(note, /subió|bajó|%/)
  }
  const other = sample(0.1, 12, { site: 'Canal Verde', time: '09:15' })
  assert.match(explainComparison([later, other], 'sites'), /horas distintas/)
})

test('La magnitud de un valor usa el límite del mismo uso y respeta los rangos', () => {
  assert.match(explainReading(sample(0.5), true), /2 veces el límite de riego/)
  assert.doesNotMatch(explainReading(ph(9), true), /veces/)
  assert.doesNotMatch(explainReading(sample(null), true), /veces/)
  assert.doesNotMatch(
    explainReading(
      sample(0.5, 12, { reference: { use: 'riego', max: 0 } }),
      true,
    ),
    /veces|Infinity/,
  )
})

test('El pH usa un rango inclusivo y diferencias en unidades de pH. Otras escalas conservan su sentido', () => {
  assert.match(
    explainReading(ph(4.9)),
    /0,1 unidades de pH bajo el rango de riego \(5 a 8\)/,
  )
  assert.match(explainReading(ph(5)), /justo en el mínimo/)
  assert.match(
    explainReading(ph(7.5)),
    /dentro del rango.*0,5 unidades de pH del máximo/,
  )
  assert.match(explainReading(ph(8)), /justo en el máximo/)
  assert.match(explainReading(ph(9)), /1 unidad de pH sobre el rango/)
  const text = explainComparison([ph(6.7), ph(8.4, 11)], 'change')
  assert.match(text, /bajó 1,7 unidades de pH/)
  assert.match(text, /encima|sobre el rango/)
  assert.match(text, /dentro/)
  assert.doesNotMatch(text, /%|mg\/L/)
  const parameter = (parameter, unit) =>
    explainComparison(
      [12, 11].map((day) =>
        sample(day, day, { parameter, unit, reference: undefined }),
      ),
      'change',
    )
  assert.doesNotMatch(parameter('Temperatura', '°C'), /%/)
  assert.match(
    parameter('Saturación de oxígeno', '%'),
    /subió 1 punto porcentual,/,
  )
})

test('Los extremos del período no ocultan variaciones intermedias ni se suman valores incompletos', () => {
  const rows = [sample(0.2, 14), sample(0.8, 13), sample(0.15), sample(0.2, 11)]
  const previous = structuredClone(rows)
  const note = explainComparison(rows, 'period')
  assert.match(note, /coincidieron en 0,2 mg\/L/)
  assert.doesNotMatch(note, /se mantuvo|tendencia creciente/)
  assert.match(note, /1 de 4 mediciones/)
  assert.match(
    note,
    /subidas y bajadas.*máximo fue de 0,8 mg\/L el 13 jul 2025/,
  )
  assert.deepEqual(rows, previous)
  const partial = explainComparison(
    [rows[0], sample(null), rows.at(-1)],
    'period',
  )
  assert.match(partial, /1 de 3 mediciones/)
  assert.doesNotMatch(partial, /subió|bajó|%|se mantuvo|se superó/)
  assert.match(
    explainComparison([ph(4), ph(6, 11), ph(9, 10)], 'period'),
    /2 de 3 mediciones/,
  )
})

test('Una baja entre la primera y la última medición puede incluir un máximo intermedio', () => {
  const report = (...values) =>
    explainComparison(
      values.map((value, i) =>
        sample(value, 14 - i, { reference: { use: 'riego', max: 120 } }),
      ),
      'period',
    )
  const spike = report(55, 90, 180, 100)
  assert.match(
    spike,
    /Entre la primera y la última medición.*bajó 45 mg\/L \(45 %\)/,
  )
  assert.match(
    spike,
    /Hubo subidas y bajadas.*máximo fue de 180 mg\/L el 12 jul 2025/,
  )
  assert.match(spike, /1 de 4 mediciones/)
  assert.doesNotMatch(spike, /siempre|tendencia|causa|sostenida/)
  const dip = report(55, 10, 100)
  assert.match(dip, /subidas y bajadas.*mínimo fue de 10 mg\/L el 13 jul 2025/)
  assert.doesNotMatch(report(25, 55, 100), /subidas y bajadas/)
  assert.match(
    report(25, 55, 100),
    /Ninguna de las 3 mediciones superó el límite/,
  )
  assert.match(
    report(55, 180, 180, 100),
    /máximo fue de 180 mg\/L el 13 jul 2025/,
  )
})

test('Los signos y la fracción sin confirmar impiden hacer cálculos', () => {
  for (const value of [null, 0.012]) {
    const bound = { ...sample(value), detail: '<0,012 mg/L · Bajo el límite' }
    const one = explainReading(bound)
    assert.match(one, /<0,012 mg\/L.*Falta un valor exacto/)
    assert.doesNotMatch(one, /0,238|%/)
    const note = explainComparison([bound, sample(0.2, 11)], 'change')
    assert.match(note, /Falta un valor exacto/)
    assert.doesNotMatch(note, /subió|bajó|%/)
  }
  const uncertain = sample(0.3, 12, { uncertain: true })
  for (const note of [
    explainReading(uncertain),
    explainComparison([uncertain, sample(0.1, 11)], 'period'),
  ]) {
    assert.match(note, /fracción/)
    assert.doesNotMatch(note, /0,05|%|sobre el límite/)
  }
})

test('Dos lugares se contrastan el mismo día, con estudio, laboratorio, fracción y unidad compatibles', () => {
  const first = sample(0.25)
  const other = (fields) => sample(0.35, 12, { site: 'Canal Verde', ...fields })
  const both = (b) => explainComparison([first, b], 'sites')
  const answer = both(other())
  assert.match(answer, /Canal Verde.*0,1 mg\/L mayor que en Canal Azul/)
  assert.match(answer, /límite de riego/)
  assert.doesNotMatch(answer, /%|subió|bajó/)
  assert.match(
    both(sample(0.35, 11, { site: 'Canal Verde' })),
    /fechas son distintas/,
  )
  for (const fields of [
    { series: 'otro|Canal Verde|cu|' },
    { series: 'estudio|Canal Verde|cud|' },
    { series: 'estudio|Canal Verde|cu|Otro laboratorio' },
    { kind: 'daily' },
    { kind: 'preliminary' },
    { parameter: 'Cobre disuelto' },
    { parameter: 'Plomo total' },
    { unit: 'µg/L' },
    { area: 'captacion' },
  ]) {
    const note = both(other(fields))
    assert.match(note, /Elige/)
    assert.doesNotMatch(note, /mg\/L|mayor que/)
  }
  assert.match(
    explainComparison([first, other()], 'change'),
    /misma serie|una sola serie/,
  )
})

test('Las series regionales distinguen también la fracción y el laboratorio del informe', () => {
  function regional(site, lab, fraction = 'total') {
    return {
      ...sample(0.1, 12, {
        site,
        series: [
          'rio',
          site,
          'Cobre total',
          fraction,
          'mg/L',
          'Informe regional',
        ].join('|'),
      }),
      title: ['Cobre total', lab, site].join(' · '),
    }
  }
  const same = (lab, fraction) =>
    explainComparison(
      [regional('Los Pinos', 'Lab 1'), regional('El Valle', lab, fraction)],
      'sites',
    )
  assert.match(same('Lab 1'), /0,1 mg\/L en Los Pinos y El Valle/)
  assert.match(same('Lab 2'), /mismo estudio/)
  assert.match(same('Lab 1', 'disuelta'), /misma fracción/)
  const pair = [regional('El Valle', 'Lab 1'), regional('El Valle', 'Lab 2')]
  assert.match(explainComparison(pair, 'change'), /una sola serie/)
})
