import { irrigationMaxima, limitLabel } from '../data'
import type { EvidenceChart, Insight, Row } from './model'
import type { SymbolName } from './simbolos'

type Pair = [Row, Row]
type Bars = Extract<EvidenceChart, { kind: 'bars' }>
export type Figure =
  | Bars
  | Extract<EvidenceChart, { kind: 'deadline' }>
  | {
      kind: 'labs'
      point: string
      rows: Bars['rows']
      limit: NonNullable<Bars['limit']>
    }
  | { kind: 'oxygen'; station: string; rows: [Row, Row, Row] }
  | { kind: 'steps' | 'clocks'; rows: Row[] }
  | { kind: 'pair'; rows: Pair; join: '≠' | '+' | '→' }
  | { kind: 'changes'; up: number; total: number; rows: Pair }
  | { kind: 'samples'; total: number; rows: Row[] }
  | { kind: 'months'; rows: [string, string, number][] }

export type Poster = {
  title: [string, string]
  tag: string
  locationLine?: string
  motif?: SymbolName
  metric?: string
  caption?: string
  figure: Figure
  note: string
  source: string
}

const copperLimit = limitLabel(irrigationMaxima.cu)

// El recuento de alzas entre dos fechas y el cociente entre laboratorios
// no indican cuántas muestras superaron un límite.
export function countsExceedances({ id }: Insight) {
  return (
    id === 'dos-metales' || id === 'arsenico-loa' || id === 'sulfato-canales'
  )
}

// El formato para redes puede priorizar las mediciones en lugar del cociente
// o del porcentaje de la página. Se usan los resultados de la misma ficha.
export function posterFor(item: Insight): Poster | undefined {
  const { chart } = item
  const { rows } = chart
  // Con una edición parcial se conserva el enlace y no se dibuja una
  // comparación incompleta.
  if (rows.length < 2) return
  switch (item.id) {
    case 'aviso-los-bronces':
      if (chart.kind !== 'deadline' || rows.length !== 3) break
      return {
        title: [
          'La SMA acusó a Anglo American',
          'de avisar tarde una descarga',
        ],
        tag: 'Cargo en trámite',
        motif: 'timer',
        caption: 'de atraso al informar la descarga del 27, según la SMA',
        figure: chart,
        note: 'La empresa dice que actualizó su primer aviso y que cumplió el plazo.',
        source: 'SMA y Anglo American · Al 26 dic 2026',
      }
    case 'derrame-rio-cruces':
      if (chart.kind !== 'sequence' || rows.length !== 4) break
      return {
        title: ['La Corte Suprema confirmó que', 'Celco ocultó un derrame'],
        tag: 'Fallo judicial',
        motif: 'book',
        caption: 'registro de la planta que revisó la policía',
        figure: {
          kind: 'steps',
          rows: [
            [rows[3][0], 'Registro en la planta'],
            [rows[1][0], 'Celco lo omite en la inspección'],
            [rows[0][0], 'Se revela tras el peritaje'],
          ],
        },
        note: 'En otro juicio no se probó que la descarga causara la muerte de peces.',
        source: 'Corte Suprema y Tercer Tribunal Ambiental',
      }
    case 'horas-las-mercedes':
      if (chart.kind !== 'bars' || rows.length !== 3) break
      return {
        title: ['El cobre disuelto bajó 44,6 %', 'en casi un día'],
        tag: 'Tomas de agua',
        motif: 'flask',
        caption: 'entre la primera y la última toma',
        figure: chart,
        note: 'ACHIPIA informó una baja en 12 horas. En las últimas 12, el cobre subió 24,1 %.',
        source: 'Cálculo con minutas 13 y 14 de ACHIPIA',
      }
    case 'molibdeno-17-puntos':
      if (chart.kind !== 'count' || chart.marked !== 16 || chart.total !== 17)
        break
      return {
        title: ['El molibdeno total subió', 'en casi todos los puntos'],
        tag: 'Agua del río',
        motif: 'tubes',
        caption: 'puntos del río registraron alzas',
        figure: {
          kind: 'changes',
          up: chart.marked,
          total: chart.total,
          rows: [
            ['Subió en', chart.rows[0][1]],
            ['Bajó en', 'Paso Marchant'],
          ],
        },
        note: 'Solo un punto por día superó el límite de riego de 0,010 mg/L.',
        source: 'CEA · 34 certificados de laboratorio',
      }
    case 'monitoreo-interrumpido':
      if (chart.kind !== 'bars') break
      return {
        title: ['La SMA dejó de recibir datos', 'en línea de dos estaciones'],
        tag: 'Cargo en trámite',
        motif: 'antenna',
        caption: 'desde el último envío de Paso Marchant',
        figure: chart,
        note: 'Anglo American dice que guardó los datos. El corte no prueba que se dejara de medir.',
        source: 'SMA y Anglo American · Al 26 dic 2026',
      }
    case 'cobre-maipo': {
      if (chart.kind !== 'bars' || !chart.limit || rows.length !== 2) break
      const { limit } = chart
      return {
        title: ['Cobre total en M3', 'Dos resultados distintos'],
        tag: 'Datos preliminares',
        figure: {
          kind: 'labs',
          point: 'M3',
          rows: chart.rows.map(([lab, value, amount]) => [
            lab.split(' · ')[0].replace(/^(LSA|CEAM)-/, ''),
            value,
            amount,
          ]),
          limit: {
            ...limit,
            label: 'Límite para riego · ' + limitLabel(limit.value),
          },
        },
        note: 'Según la PUCV, podrían influir los métodos o las muestras. Falta confirmarlo.',
        source: 'PUCV · Págs. 2 y 3, figura 2 · NCh 1333',
      }
    }
    case 'alerta-pascua-lama':
      if (chart.kind !== 'contrast' || rows.length !== 3) break
      return {
        title: ['Pascua Lama no activó', 'el plan de alerta por el agua'],
        tag: 'Fallo judicial',
        motif: 'alarm',
        caption: 'incumplimientos de un mismo parámetro en 12 meses',
        figure: {
          kind: 'pair',
          rows: [
            ['Nivel alcanzado', rows[1][1]],
            ['Plan de alerta', rows[2][1]],
          ],
          join: '→',
        },
        note: 'Según el tribunal, la minera debía activar el plan para avisar a los usuarios.',
        source: 'Primer Tribunal Ambiental · 2020',
      }
    case 'ceros-rio-damas':
      // El cuarto hito es el inicio de la falla, anterior a la entrega.
      if (chart.kind !== 'sequence' || rows.length < 3) break
      return {
        title: ['La planilla decía cero.', 'El medidor había fallado'],
        tag: 'Rectificación',
        locationLine: 'Río Damas · Watt’s, Osorno · oct 2020 a may 2021',
        motif: 'meter',
        caption: 'entre la entrega de la planilla y la aclaración',
        figure: {
          kind: 'steps',
          rows: [
            [rows[2][0], 'Planilla con ceros'],
            [rows[1][0], 'La SMA pide aclarar'],
            [rows[0][0], 'Watt’s rectifica'],
          ],
        },
        note: 'Esos ceros no prueban que se haya detenido la descarga al río.',
        source: 'SMA · Expediente de Watt’s en Osorno',
      }
    case 'cobre-cinco-puntos':
      if (chart.kind !== 'changes' || chart.up !== 3 || rows.length !== 5) break
      return {
        title: ['El informe contó cuatro alzas', 'de cobre total. Hubo tres'],
        tag: 'Agua del río',
        motif: 'tubes',
        caption: 'puntos con alza según las tablas de Anglo American',
        figure: {
          kind: 'changes',
          up: chart.up,
          total: rows.length,
          rows: [
            ['Subió en', 'San Francisco'],
            ['Bajó en', 'Yerba Loca y Los Almendros'],
          ],
        },
        note:
          'El 13 de diciembre, las cinco tomas superaron el límite de riego de ' +
          copperLimit +
          '.',
        source: 'Anglo American · Reportes diarios 11 y 12',
      }
    case 'arsenico-loa':
      if (chart.kind !== 'count' || chart.marked !== chart.total) break
      return {
        title: ['Hasta la muestra con menos', 'arsénico superó el límite'],
        tag: 'Agua del río',
        motif: 'flask',
        caption: 'muestras de arsénico total sobre el límite de riego',
        figure: {
          kind: 'samples',
          total: chart.total,
          rows: [
            ['Mínimo', rows[0][1]],
            ['Límite de riego', limitLabel(irrigationMaxima.as)],
          ],
        },
        note: 'La DGA midió el río en siete estaciones. Estos datos no describen el agua de la llave.',
        source: 'DGA · Registro de calidad de agua, 2025',
      }
    case 'oxigeno-rio-cruces': {
      const sample = item.records?.rows[0]
      if (!sample || sample.length < 5 || rows.length !== 3) break
      return {
        title: ['Oxígeno en el río Cruces', 'Las unidades no coinciden'],
        tag: 'Revisión de datos',
        motif: 'file',
        caption: 'estaciones con la misma diferencia',
        figure: {
          kind: 'oxygen',
          station: sample[0],
          rows: [
            ['Acta de terreno · ' + sample[0], sample[2] + ' mg/L'],
            ['Saturación', sample[3] + ' %'],
            [
              'Planilla de ' + sample[0] + ' · En revisión',
              sample[4] + ' mg/L',
            ],
          ],
        },
        note: 'La planilla repite el porcentaje en la columna de mg/L. Excluimos las seis filas de la serie.',
        source: 'EULA · Acta 461 y planilla de julio',
      }
    }
    case 'duracion-rebalse':
      if (chart.kind !== 'bars' || rows.length !== 3) break
      return {
        title: ['Anglo American corrigió', 'la duración del rebalse'],
        tag: 'Cronología',
        motif: 'timer',
        caption: 'más de lo que decía el primer aviso',
        figure: chart,
        note: 'La duración corregida no indica cuánto líquido llegó al estero San Francisco.',
        source: 'SMA · Informe de fiscalización, página 42',
      }
    case 'sulfato-canales': {
      if (chart.kind !== 'bars' || !chart.limit || rows.length !== 4) break
      const { limit } = chart
      return {
        title: ['ACHIPIA corrigió el recuento', 'de canales con sulfato alto'],
        tag: 'Rectificación',
        caption: 'canales superaron el límite de riego',
        figure: {
          ...chart,
          rows: chart.rows.map(([name, value, amount]) => [
            name.split(' · ')[0] + ' · ' + position(amount, limit.value),
            value,
            amount,
          ]),
        },
        note: 'La minuta inicial contó un canal. Estas tomas no evalúan las hortalizas.',
        source: 'ACHIPIA · Rectificación en la minuta 14',
      }
    }
    case 'dos-metales':
      if (
        chart.kind !== 'count' ||
        chart.marked !== chart.total ||
        rows.length !== 3
      )
        break
      return {
        title: ['El cobre y el manganeso', 'superaron el límite de riego'],
        tag: 'Agua superficial',
        motif: 'tubes',
        caption: 'tomas en 5 puntos durante 15 días',
        figure: { kind: 'samples', total: chart.total, rows: chart.rows },
        note:
          'El límite es ' +
          copperLimit +
          ' tanto para el cobre total como para el manganeso total.',
        source: 'SMA · Análisis de agua superficial de CEA',
      }
    case 'limpieza-cabildo':
      if (chart.kind !== 'bars') break
      return {
        title: ['La DGA multó a Minera', 'Las Cenizas por el derrame'],
        tag: 'Multas de la DGA',
        motif: 'gavel',
        caption: 'afectados según la DGA',
        figure: chart,
        note: 'Los cargos de la SMA por demoras en limpiar y medir seguían en trámite.',
        source: 'Multas de la DGA y cargos de la SMA',
      }
    case 'reportes-tres-valles':
      if (chart.kind !== 'bars' || rows.length !== 3) break
      return {
        title: [
          'La SMA cuestionó la frecuencia',
          'de los reportes de Tres Valles',
        ],
        tag: 'Cargo en trámite',
        motif: 'calendar',
        caption: 'con menos reportes de los exigidos, según la SMA',
        figure: { kind: 'months', rows: chart.rows },
        note: 'El cargo se refiere a la descarga industrial de la minera. No describe el agua del río.',
        source: 'SMA · D-320-2025 · Al 26 dic 2026',
      }
    case 'avisos-rio-blanco':
      if (chart.kind !== 'sequence' || rows.length !== 3) break
      return {
        title: ['Tras el derrame, ¿cuándo', 'empezó a avisar Codelco?'],
        tag: 'Cronología',
        caption: 'después de detener la planta',
        figure: {
          kind: 'clocks',
          rows: [
            [rows[2][0], 'Detención'],
            [rows[1][0], 'Primeros avisos'],
            [rows[0][0], 'Redes sociales'],
          ],
        },
        note: 'La cronología de la empresa, por sí sola, no demuestra una infracción.',
        source: 'Codelco · Respuesta a la Cámara',
      }
    case 'compuertas-riecillos':
      if (chart.kind !== 'contrast') break
      return {
        title: [
          'La DGA multó a Anglo American',
          'por extraer agua fuera de turno',
        ],
        tag: 'Uso del agua',
        motif: 'gate',
        caption: 'usuarios afectados aguas abajo, según la DGA',
        figure: {
          kind: 'pair',
          rows: [chart.rows[0], chart.rows[1]],
          join: '+',
        },
        note: 'La estimación no indica cuántos hogares quedaron sin agua.',
        source: 'DGA Valparaíso · Multas del 18 ago 2025',
      }
    case 'maximo-cadmio': {
      const peak = item.records?.rows.find(
        (row) =>
          row[1] === 'EBA' && row[2] === '2026-12-22' && row[3] === '05:45',
      )
      if (chart.kind !== 'bars' || !chart.limit || !peak?.[4]) break
      return {
        title: ['El cadmio total quedó', 'bajo el límite de riego'],
        tag: 'Canales de riego',
        motif: 'flask',
        metric: peak[4] + ' mg/L',
        caption: 'en ' + peak[0] + ', 22 dic a las ' + peak[3],
        figure: {
          ...chart,
          rows: [
            chart.rows[0],
            ['Máximo de las 19 tomas', chart.rows[1][1], chart.rows[1][2]],
          ],
        },
        note: 'El 29 % coincide con el máximo de las últimas 7 tomas.',
        source: 'Cálculo con minutas 12 a 14 de ACHIPIA',
      }
    }
    case 'laboratorio-equivocado':
      if (chart.kind !== 'contrast' || rows.length !== 3) break
      return {
        title: ['La planilla nombró al', 'laboratorio equivocado'],
        tag: 'Rectificación',
        motif: 'file',
        caption: 'con el nombre incorrecto, según ACHIPIA',
        figure: {
          kind: 'pair',
          rows: [
            ['Planilla', rows[0][1]],
            ['21 certificados', rows[1][1]],
          ],
          join: '≠',
        },
        note: 'ACHIPIA cotejó 166 resultados con los certificados. Coincidieron 164 valores.',
        source: 'ACHIPIA · Minuta 14, páginas 18 y 19',
      }
  }
}

function position(amount: number, limit: number) {
  return amount > limit ? 'sobre' : amount < limit ? 'bajo' : 'en el límite'
}

export function limitStatus(amount: number, limit: number) {
  const side = position(amount, limit)
  return side === 'en el límite'
    ? 'En el límite'
    : (side === 'sobre' ? 'Sobre' : 'Bajo') + ' el límite'
}

// El texto de envío se usa cuando la otra aplicación solo admite enlaces.
// La descripción accesible sí incluye cada dato representado en el gráfico.
export function posterText(item: Insight) {
  const poster = posterFor(item)
  const where = item.place + ' · ' + item.date
  if (!poster)
    return { text: [where, item.title, item.status, item.scope].join('\n') }
  const { title, caption, figure, note, source, tag, metric } = poster
  const lead = [
    where,
    title.join(figure.kind === 'labs' || figure.kind === 'oxygen' ? '. ' : ' '),
  ]
  if (caption) lead.push((metric ?? item.metric) + ' ' + caption)
  const context = [note, tag, source]
  const data =
    figure.kind === 'labs'
      ? figure.rows.map(([name, value, amount]) =>
          [name, value, limitStatus(amount, figure.limit.value)].join(' · '),
        )
      : figure.rows.map(([name, value]) => name + ' · ' + value)
  if ((figure.kind === 'bars' || figure.kind === 'labs') && figure.limit)
    data.push(figure.limit.label)
  if (figure.kind === 'deadline')
    data.push(figure.limit / 60 + ' horas de plazo')
  return {
    text: [
      ...lead,
      ...(figure.kind === 'labs' || metric ? data : []),
      ...context,
    ].join('\n'),
    imageAlt: [...lead, ...data, ...context].join('\n'),
  }
}
