import { num } from '../data'
import type { Comparisons } from './cotejo'
import type { Finding } from './Investigacion'
import type { View } from './informe'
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

// La planilla interna ubica los puntos, pero no contiene valores de laboratorio.
export function summaryFor(
  item: Finding,
  view?: View,
  facts?: Comparisons,
): Summary {
  const { comparison, earlier, copper } = facts ?? {}
  if (item.id === 'monitoreo') {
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
  if (view === 'plazos' && item.plazos)
    return { ...item, ...item.plazos, origen: archiveLabel }
  return { ...item, origen: archiveLabel }
}
