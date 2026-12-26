import { sma } from '../data'
import { charges } from '../sources'
import type { Insight, Source } from './model'

const report = (page: number, locator: string): Source => ({
  title: 'SMA · Informe de fiscalización DFZ-2026-3207-XIII-RCA',
  url: sma + '1104458097#page=' + page,
  locator: 'Diciembre de 2026 · ' + locator,
})
const charge = (page: number, locator: string): Source => ({
  title: 'SMA · Resolución que formula los cargos',
  url: sma + '2060100101657#page=' + page,
  locator: 'Res. Ex. 1, D-310-2026 · 17 dic 2026 · ' + locator,
})
const proceeding = {
  title: 'SMA · Estado del procedimiento D-310-2026',
  url: 'https://snifa.sma.gob.cl/Sancionatorio/Ficha/4797',
  locator: 'Ficha de Los Bronces · Hechos y documentos del expediente.',
}
const reply = {
  title: 'Anglo American · Respuesta a la formulación de cargos',
  url: 'https://chile.angloamerican.com/es-es/medios/noticias/pr-2026/2026-12-17',
  locator:
    '17 dic 2026 · Párrafos 5 a 7 sobre tiempos de aviso y transmisión en línea.',
}

const start = '2026-11-27T22:00:00-03:00'
const filed = '2026-11-29T18:46:00-03:00'
const elapsed = (Date.parse(filed) - Date.parse(start)) / 60_000
const limit = 24 * 60
const duration = (minutes: number) =>
  Math.floor(minutes / 60) + ' h ' + (minutes % 60) + ' min'

export const notice: Insight = {
  id: 'aviso-los-bronces',
  river: 'mapocho',
  place: 'Los Bronces · Estero San Francisco',
  date: '27 al 29 nov 2026',
  status: 'Cargo de la SMA en curso al 26 dic 2026',
  title: 'La SMA acusó a Anglo American de avisar tarde una segunda descarga',
  summary:
    'Según la Superintendencia del Medio Ambiente (SMA), Anglo American Sur tenía 24 horas para avisar. El reporte llegó ' +
    duration(elapsed) +
    ' después de iniciada la descarga.',
  scope:
    'Anglo American sostiene que cumplió los plazos. Dice que avisó de la emergencia del 25 de noviembre y luego actualizó el reporte. La SMA considera la descarga del 27 como otro incidente.',
  metric: duration(elapsed - limit),
  caption: 'de atraso en el aviso a la SMA',
  chart: {
    kind: 'deadline',
    elapsed,
    limit,
    rows: [
      ['Inicio de la descarga', '27 nov · 22:00'],
      ['Vencía el plazo', '28 nov · 22:00'],
      ['Ingresó el reporte', '29 nov · 18:46'],
    ],
  },
  method:
    'Calculamos el tiempo entre el inicio de la descarga y el ingreso del aviso N.º 1105842. Descontamos las 24 horas que aplicó la SMA. La autoridad calificó el aviso de tardío e incompleto. Según su investigación, recién el 3 de diciembre la empresa informó la rotura del clarificador, un equipo de la planta de neutralización. Anglo American señala que complementó sus reportes a medida que obtuvo antecedentes.',
  sources: [
    report(
      21,
      'Páginas 21, 79–80 y 84 del PDF · Reporte N.º 1105842 y complemento del 1 dic.',
    ),
    charge(
      42,
      'Páginas 39–40 y 42–43, considerandos 132–136 y 141–146 · Cargo 2.',
    ),
    {
      title: 'SMA · Comunicado sobre Los Bronces',
      url: charges,
      locator: '17 dic 2026 · Segundo cargo y clasificación preliminar.',
    },
    reply,
    proceeding,
  ],
}

export const offline: Insight = {
  id: 'monitoreo-interrumpido',
  river: 'mapocho',
  place: 'Paso Marchant · Estero San Francisco',
  date: '10 dic 2026',
  status: 'Cargo de la SMA en curso al 26 dic 2026',
  title: 'Dos estaciones dejaron de transmitir antes de las descargas',
  summary:
    'La SMA informó que durante los incidentes de noviembre no recibía datos en línea de ninguno de estos dos puntos. El último envío de Paso Marchant fue en febrero.',
  scope:
    'Anglo American afirma que guardó y entregó los registros. La falta de transmisión en línea no permite saber si se dejó de medir.',
  metric: '294 días',
  caption: 'desde el último envío de Paso Marchant',
  chart: {
    kind: 'bars',
    rows: [
      ['Paso Marchant · 19 feb', '294 días', 294],
      ['Bajo Muro Pérez Caldera · 13 jul', '150 días', 150],
    ],
  },
  method:
    'La tabla 11 indica la última transmisión y los días sin conexión al 10 de diciembre. En 2026, hasta ese corte, la SMA recibió el 7,16 % de los datos previstos en SF-AUL y el 0,24 % en SF-BPC. El plan contemplaba datos de pH y conductividad en ambos puntos y de caudal en SF-AUL. La SMA corrigió en la nota 28 del expediente los nombres que había invertido en el acta del 26 de noviembre. Este registro es distinto de los análisis de metales en laboratorio.',
  sources: [
    report(
      127,
      'Páginas 121–123 y 127 del PDF · Tabla 11, filas SF-AUL y SF-BPC.',
    ),
    charge(47, 'Páginas 47–49, nota 28 · Cargo 3.'),
    reply,
    proceeding,
  ],
}

export const overflow: Insight = {
  id: 'duracion-rebalse',
  river: 'mapocho',
  place: 'Los Bronces · Muro Cut Off 2800',
  date: '25 nov 2026',
  status: 'Estimación corregida',
  title: 'El rebalse duró más de lo que decía el primer aviso',
  summary:
    'Anglo American Sur informó dos horas de rebalse de solución ácida. La cronología que entregó después a la SMA registra que empezó a las 03:40 y terminó a las 06:50.',
  scope:
    'A las 06:30 se cortó el aporte desde una piscina. El rebalse continuó 20 minutos más. La duración por sí sola no indica cuánto llegó al estero San Francisco.',
  metric: '70 min',
  caption: 'más que en el reporte inicial',
  chart: {
    kind: 'bars',
    rows: [
      ['Primer reporte · 25 nov', '2 h', 120],
      ['Inspección · 26 nov', '2 h 50 min', 170],
      ['Respuesta · 4 dic', '3 h 10 min', 190],
    ],
  },
  method:
    'Comparamos el aviso N.º 1105645 con el acta de inspección y la cronología que entregó la empresa en respuesta al acta. Entre las 03:40 y las 06:50 pasaron 190 minutos. El primer cálculo era de 120. Este episodio antecede a la descarga de solución neutralizada del 27 de noviembre.',
  sources: [
    report(
      42,
      'Páginas 21, 31, 40 y 42 del PDF · Tabla 1, filas de las 03:40, 06:30 y 06:50.',
    ),
    charge(13, 'Páginas 13–14, considerandos 36–38.'),
  ],
}

export const concealment: Insight = {
  id: 'derrame-rio-cruces',
  river: 'cruces',
  place: 'Río Cruces · Planta Valdivia',
  date: 'Enero a abril de 2014',
  status: 'Hecho acreditado en tribunales',
  title: 'Celco registró un derrame y lo ocultó a los fiscalizadores',
  summary:
    'La Corte Suprema dio por probado que Celulosa Arauco y Constitución (Celco) ocultó un derrame de licor verde, un líquido del proceso industrial. Estaba anotado en el libro de la planta.',
  scope:
    'En un juicio distinto, el Tribunal Ambiental rechazó en 2024 la demanda del Fisco. No se probó que la descarga causara la muerte de peces en el río.',
  metric: 'Libro N.º 23',
  caption: 'el registro que revisó la policía',
  chart: {
    kind: 'sequence',
    rows: [
      ['Abril', 'El derrame reaparece en declaraciones tras el peritaje.'],
      ['22 ene', 'Celco omite el derrame en la inspección de la SMA.'],
      ['18 ene', 'Aparecen peces muertos en el río.'],
      ['17 ene', 'La planta anota el derrame en su libro.'],
    ],
  },
  method:
    'El licor verde ingresó al sistema de tratamiento de la planta. Celco sostuvo que no correspondía reportarlo. El Tercer Tribunal Ambiental analizó el registro, la inspección y las declaraciones. En 2022 la Corte Suprema confirmó que se acreditó el ocultamiento. La demanda por daño ambiental se resolvió en otra causa, con una pregunta distinta.',
  sources: [
    {
      title: 'Corte Suprema · Rol 24.812-2020',
      url: 'https://3ta.cl/wp-content/uploads/2022/12/R-64-2018-Sentencia-casacion-C.Suprema.pdf#page=48',
      locator:
        '13 dic 2022 · Considerando 33, páginas 47–48 y decisión en la página 50.',
    },
    {
      title: 'Tercer Tribunal Ambiental · R-64-2018',
      url: 'https://3ta.cl/wp-content/uploads/2020/02/Sentencia-Definitiva-R-64-10-02-2020.pdf#page=64',
      locator:
        '10 feb 2020 · Considerandos 82–83, páginas 64–65. Libro de novedades e inspección.',
    },
    {
      title: 'Tercer Tribunal Ambiental · D-41-2018',
      url: 'https://3ta.cl/wp-content/uploads/2024/07/D_41_2018_sentencia.pdf#page=84',
      locator:
        '3 jul 2024 · Considerandos 105–106 y decisión I, página 84. Relación causal.',
    },
  ],
}
