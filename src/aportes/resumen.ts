import { num } from '../data'
import type { Comparisons } from './cotejo'
import type { Finding } from './Investigacion'
import {
  fieldCases,
  fieldViews,
  tributaries,
  type FieldView,
  type View,
} from './informe'
import {
  archiveLabel,
  copperReference,
  copperTitle,
  monitoringPlaces,
} from './monitoreo'

export type Summary = Pick<
  Finding,
  'lugar' | 'fecha' | 'titulo' | 'resumen' | 'rotulo' | 'alcance' | 'referencia'
> & {
  origen: string
  columnas?: [string, string]
  filas: {
    etiqueta: string
    valor: string
    hora?: string
    otro?: string
    otraHora?: string
  }[]
}

const publicLabel = 'Informes públicos · Los Bronces'

export const frequencySummary: Summary = {
  origen: archiveLabel,
  lugar: 'Cuenca del Mapocho',
  fecha: 'Revisión del 26 dic 2026',
  titulo: 'Dos documentos para situaciones distintas',
  resumen:
    'La planilla de compromisos trata una descarga excepcional. El procedimiento para una emergencia declarada menciona dos frecuencias.',
  rotulo: 'Calidad del agua',
  filas: [
    { etiqueta: 'Descarga excepcional · F70', valor: 'Diaria' },
    { etiqueta: 'Emergencia declarada · Pág. 25', valor: 'Diaria' },
    { etiqueta: 'Emergencia declarada · Pág. 26', valor: '«4 horas»' },
  ],
  alcance:
    'Falta confirmar si se declaró la emergencia y qué frecuencia se indicó después. Las copias no bastan para evaluar el cumplimiento.',
  referencia:
    'Planilla 544889 y procedimiento 191092, versión 3.1, págs. 25 a 27',
}

export function fieldSummary(
  view: FieldView,
  rows: NonNullable<Comparisons['field']>,
): Summary {
  const entry = rows[view]
  const ph = entry.parametro === 'pH'
  const value = (reading: string) =>
    reading.replace('.', ',') + (ph ? '' : ' mV')
  const matches = entry.terreno === entry.complementaria
  return {
    origen: 'Anexos públicos · CEA',
    lugar: fieldCases[view].place,
    fecha: entry.fecha.slice(-2) + ' dic 2026',
    titulo: ph
      ? 'Dos valores de pH para una misma toma'
      : 'La planilla y el acta difieren en el potencial redox',
    resumen: matches
      ? 'La planilla diaria indica ' +
        value(entry.diaria) +
        '. El acta de terreno y la planilla complementaria del 17 de diciembre coinciden en ' +
        value(entry.terreno) +
        '.'
      : 'Las dos planillas coinciden en ' +
        value(entry.diaria) +
        '. El acta de terreno registra ' +
        value(entry.terreno) +
        '.',
    rotulo:
      (ph ? 'pH de terreno' : 'Potencial redox') + ' · ' + entry.lectura + ' h',
    filas: [
      {
        etiqueta: 'Planilla diaria · F' + entry.fila,
        valor: value(entry.diaria),
      },
      { etiqueta: 'Acta · Pág. 4', valor: value(entry.terreno) },
      {
        etiqueta: 'Complementaria · F' + entry.filaComplementaria,
        valor: value(entry.complementaria),
      },
    ],
    alcance: ph
      ? 'El pH de laboratorio fue ' +
        value(entry.phLaboratorio) +
        '. Es otra medición. Los documentos no explican por qué difieren los valores de terreno.'
      : 'La diferencia queda pendiente de aclaración. Los documentos no establecen la causa ni permiten concluir que cambió la calidad del agua.',
    referencia:
      'Anexos públicos · CEA · ' +
      entry.muestra +
      ' · Acta ' +
      entry.acta +
      ', págs. 3 y 4',
  }
}

// La planilla interna ubica los puntos, pero no contiene valores de laboratorio.
export function summaryFor(
  item: Finding,
  view?: View,
  facts?: Comparisons,
): Summary {
  const { comparison, earlier, copper } = facts ?? {}
  if (item.id === 'monitoreo') {
    if (view === 'plan') return frequencySummary
    const field = fieldViews.find((step) => step === view)
    if (field && facts?.field) return fieldSummary(field, facts.field)
    if (view === 'analisis' && comparison)
      return {
        origen: publicLabel,
        lugar: 'Los Almendros · Río Mapocho',
        fecha: '17 dic 2026',
        titulo: 'Una muestra, dos horas distintas',
        resumen:
          'En los anexos del Centro de Ecología Aplicada (CEA), la misma muestra aparece con 22 minutos de diferencia.',
        rotulo: 'Hora de la toma en Chile',
        filas: [
          { etiqueta: 'Planilla de muestreo', valor: comparison.sheetTime },
          { etiqueta: 'Acta y certificado', valor: comparison.time },
        ],
        alcance:
          'El gráfico usa la hora que figura en el acta de terreno y el certificado. La diferencia de hora no demuestra un error en la concentración.',
        referencia: 'CEA · Muestra 71674-1/2026.0 · DatosMonitoreo, fila 182',
      }
    if (view === 'manganeso' && (comparison || earlier)) {
      const pairs = [
        { day: '17 dic', pair: comparison, report: '423/26' },
        { day: '10 dic', pair: earlier, report: '411-A/26' },
      ].flatMap(({ day, pair, report }) =>
        pair ? [{ day, pair, report }] : [],
      )
      return {
        origen: publicLabel,
        lugar: 'Los Almendros · Río Mapocho',
        fecha: 'Diciembre de 2026',
        titulo:
          (pairs.length === 2 ? 'En dos fechas' : 'El ' + pairs[0].day) +
          ', el CEA midió más del doble de manganeso disuelto que la DGA',
        resumen:
          'El Centro de Ecología Aplicada (CEA) y la Dirección General de Aguas (DGA) tomaron muestras distintas y usaron métodos diferentes.',
        rotulo: 'Manganeso disuelto en mg/L',
        columnas: ['CEA', 'DGA'],
        filas: pairs.map(({ day, pair }) => ({
          etiqueta: day,
          valor: pair.cea,
          hora: pair.time,
          otro: pair.dga,
          otraHora: pair.dgaTime,
        })),
        alcance:
          'Los resultados no demuestran un error de medición. La referencia de riego para manganeso total no se aplica a la fracción disuelta.',
        referencia:
          'Anexos del CEA · DGA ' + pairs.map((p) => p.report).join(' y '),
      }
    }
    if (view === 'san-francisco' || view === 'yerba-loca') {
      const rows = facts?.[view]
      if (rows)
        return {
          origen: publicLabel,
          lugar: tributaries[view].place,
          fecha: '10 y 15 dic 2026',
          titulo:
            'El CEA tomó las muestras antes y registró más manganeso disuelto',
          resumen:
            'En los dos días, las muestras del CEA y la DGA corresponden al mismo sector. Las horas y los métodos son distintos.',
          rotulo: 'Manganeso disuelto en mg/L',
          columnas: ['CEA', 'DGA'],
          filas: rows.map((r) => ({
            etiqueta: r.day.slice(-2) + ' dic',
            valor: r.cea,
            hora: r.time,
            otro: r.dga,
            otraHora: r.dgaTime,
          })),
          alcance:
            'No se confirmó la misma coordenada. El valor de la DGA del 10 también aparece bajo níquel en otro informe. Falta aclarar por qué.',
          referencia:
            'CEA · Anexos SMA del 10 y 15 de diciembre · DGA 418/26, 412-A/26 y 412/26',
        }
    }
    if (view === 'rotulos' && facts?.labels) {
      const first = facts.labels.filas[0]
      return {
        origen: 'Informes públicos · DGA',
        lugar: 'San Francisco antes de Yerba Loca',
        fecha: '10 dic 2026 · ' + first.hora,
        titulo: 'Dos informes de la DGA repiten cifras bajo metales distintos',
        resumen:
          'En tres lugares, seis cifras de manganeso del informe 412-A/26 aparecen bajo níquel en el 412/26. Este es uno de los casos.',
        rotulo: 'Fracción disuelta · Registro 1',
        filas: [
          {
            etiqueta: '412-A/26 · Manganeso',
            valor: first.mnDisuelto + ' mg/L',
          },
          {
            etiqueta: '412/26 · Níquel',
            valor: first.niDisueltoObservacion + ' mg/L',
          },
          { etiqueta: '412-A/26 · Níquel', valor: first.niDisuelto + ' mg/L' },
        ],
        alcance:
          'Coinciden el número, el lugar y la hora. No sabemos si se analizó la misma muestra. La causa sigue pendiente de aclaración.',
        referencia:
          'Laboratorio Ambiental DGA · 412-A/26, págs. 3 y 4 · 412/26, pág. 2',
      }
    }
    if (view === 'cobre' && copper)
      return {
        origen: publicLabel,
        lugar: 'Cuenca del Mapocho',
        fecha: 'Diciembre de 2026',
        titulo: copperTitle,
        resumen: copperReference,
        rotulo: 'Cobre total en mg/L',
        columnas: ['19 dic', '23 dic'],
        filas: copper.map(({ site, peak, last }) => ({
          etiqueta: monitoringPlaces[site],
          valor: num(peak.value),
          hora: peak.time,
          otro: num(last.value),
          otraHora: last.time,
        })),
        alcance:
          'Son muestras puntuales. La baja entre las tomas del 19 y el 23 no acredita la recuperación del río.',
        referencia: 'CEA · Anexos de Anglo American en la SMA',
      }
    if (view === 'unidad')
      return {
        origen: 'Los Bronces · Cotejo documental',
        lugar: 'Esteros San Francisco y Yerba Loca',
        fecha: item.fecha,
        titulo: 'La unidad de conductividad cambia entre documentos',
        resumen:
          'Al comparar la planilla filtrada con la resolución ambiental, encontramos dos unidades para el control trimestral.',
        rotulo: 'Unidad registrada',
        filas: [
          { etiqueta: 'Planilla interna', valor: 'pS/cm' },
          { etiqueta: 'Resolución ambiental', valor: 'µS/cm' },
        ],
        alcance:
          'La diferencia está en cómo se anotó la unidad. Por sí sola no indica un cambio en la calidad del agua.',
        referencia:
          'Planilla 544889 · F962 y resolución del SEA, págs. 154 y 155',
      }
  }
  if (view === 'cierres' && item.cierres)
    return { ...item, ...item.cierres, origen: archiveLabel }
  if (view === 'plazos' && item.plazos)
    return { ...item, ...item.plazos, origen: archiveLabel }
  return { ...item, origen: archiveLabel }
}
