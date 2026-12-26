import { sma } from '../data'
import type { Insight } from './model'

export const alert: Insight = {
  id: 'alerta-pascua-lama',
  river: 'estrecho',
  place: 'Río Estrecho · Pascua Lama, Atacama',
  date: 'Enero de 2013',
  status: 'Fallo del Primer Tribunal Ambiental',
  title:
    'El plan de alerta que debía avisar a los usuarios del agua no se activó',
  summary:
    'El tribunal determinó que Compañía Minera Nevada debía activar el plan de emergencia. Al omitirlo, impidió el aviso previsto a los servicios públicos y a la Junta de Vigilancia del Huasco.',
  scope:
    'El recuento corresponde a controles de calidad del agua. Varios resultados de una misma estación podían activar el plan.',
  metric: '6 o más',
  caption: 'incumplimientos bastaban para activar el plan',
  chart: {
    kind: 'contrast',
    rows: [
      ['Período evaluado', '12 meses'],
      ['Nivel alcanzado', 'Emergencia'],
      ['Activación del plan', 'No se activó'],
    ],
  },
  method:
    'El fallo describe el criterio de emergencia. Entre febrero de 2012 y enero de 2013 se acumularon al menos seis incumplimientos para un mismo parámetro en alguna de cinco estaciones clave. Es distinto de contar seis derrames. La clausura del proyecto se resolvió en un procedimiento con múltiples cargos.',
  sources: [
    {
      title: 'Primer Tribunal Ambiental · Pascua Lama',
      url: sma + '20629076627#page=182',
      locator:
        '17 sept 2020 · Causas R-5 y R-6 de 2018, páginas 151, 180 y 182. Considerandos 322, 395 y 402.',
    },
    {
      title: 'SMA · Confirmación de las sanciones por la Corte Suprema',
      url: 'https://portal.sma.gob.cl/index.php/corte-suprema-confirma-las-sanciones-aplicadas-por-la-sma-al-proyecto-pascua-lama/',
      locator: '14 jul 2022 · Rol 127.275-2020. Alcance de la decisión.',
    },
  ],
}

export const meter: Insight = {
  id: 'ceros-rio-damas',
  river: 'damas',
  place: 'Río Damas · Planta de Watt’s, Osorno',
  date: 'Oct 2020 a mayo de 2021',
  status: 'Registro rectificado',
  title: 'La planilla decía cero. El medidor estaba fuera de servicio',
  summary:
    'Watt’s entregó a la SMA una planilla con ceros en el caudal de condensados. Cuando la autoridad pidió una aclaración, la empresa explicó que el equipo había fallado y entregó una estimación.',
  scope:
    'Esos ceros no demuestran que se haya detenido la descarga al río. El equipo medía solo uno de los flujos que se mezclaban antes de salir de la planta.',
  metric: '71 días',
  caption: 'entre la entrega de la planilla y la aclaración',
  chart: {
    kind: 'sequence',
    rows: [
      ['11 may 2021', 'Watt’s aclara la falla y rectifica.'],
      ['3 may 2021', 'La SMA pide una explicación.'],
      ['1 mar 2021', 'La empresa entrega la planilla con ceros.'],
      ['13 oct 2020', 'Comienza la falla del medidor.'],
    ],
  },
  method:
    'El medidor ultrasónico estuvo fuera de servicio hasta el 17 de febrero de 2021. Watt’s reconstruyó el caudal con otros registros de la planta. Contamos los días corridos entre el 1 de marzo y el 11 de mayo. La SMA aprobó un programa de cumplimiento para este cargo, el cuarto del expediente. La multa por el primer cargo corresponde a otro hecho.',
  sources: [
    {
      title: 'SMA · Formulación de cargos a Watt’s',
      url: sma + '20601048110#page=28',
      locator:
        'Res. Ex. 1, D-231-2021 · 27 oct 2021 · Páginas 27–29, considerandos 81–89.',
    },
    {
      title: 'SMA · Programa de cumplimiento',
      url: sma + '20612056149#page=12',
      locator: 'Res. Ex. 5 · 2 dic 2022 · Páginas 11–12, considerandos 46–48.',
    },
    {
      title: 'SMA · Expediente de Watt’s Osorno',
      url: 'https://snifa.sma.gob.cl/Sancionatorio/Ficha/2734',
      locator: 'D-231-2021 · Hechos 1 y 4, documentos del procedimiento.',
    },
  ],
}

const ssa = 'https://ssa.sma.gob.cl/Documento/Descargar/'
export const oxygen: Insight = {
  id: 'oxigeno-rio-cruces',
  river: 'cruces',
  place: 'Río Cruces · Monitoreo de Planta Valdivia',
  date: '7 jul 2026',
  status: 'Seis filas en revisión',
  title: 'Los porcentajes de oxígeno aparecieron como miligramos por litro',
  summary:
    'En tres estaciones, la planilla de julio puso como concentración de oxígeno las cifras que el acta de terreno anotó como porcentajes de saturación.',
  scope:
    'Por ejemplo, en E0 el acta dice 11,3 mg/L y 88,5 % de saturación. La planilla dice 88,5 mg/L. Dejamos estas filas fuera de la serie hasta aclarar la diferencia.',
  metric: '3 de 3',
  caption: 'estaciones con la misma discrepancia',
  chart: {
    kind: 'contrast',
    rows: [
      ['E0 · Acta y planilla', '11,3 y 88,5 mg/L'],
      ['E2 · Acta y planilla', '11,3 y 86,6 mg/L'],
      ['E3 · Acta y planilla', '11,2 y 88,6 mg/L'],
    ],
  },
  method:
    'En paralelo, las tres saturaciones de julio en la planilla repiten las de junio. Comparamos las cartas de terreno de EULA Chile con cada par de filas en DatosMonitoreo. Las columnas miden cosas distintas. La coincidencia no establece quién introdujo la diferencia ni por qué.',
  records: {
    columns: [
      'Estación',
      'Hora Chile, 7 jul',
      'Acta julio (mg/L)',
      'Acta julio (%)',
      'Planilla julio (mg/L)',
      'Planilla julio (%)',
      'Celdas julio',
      'Planilla junio (%)',
      'Celda junio',
    ],
    rows: [
      [
        'E0',
        '12:00',
        '11,3',
        '88,5',
        '88,5',
        '96,8',
        'F6 y F7',
        '96,8',
        'F252',
      ],
      [
        'E2',
        '14:00',
        '11,3',
        '86,6',
        '86,6',
        '101,3',
        'F61 y F62',
        '101,3',
        'F279',
      ],
      [
        'E3',
        '16:00',
        '11,2',
        '88,6',
        '88,6',
        '86,1',
        'F116 y F117',
        '86,1',
        'F306',
      ],
    ],
  },
  sources: [
    {
      title: 'EULA · Carta de terreno 461',
      url: ssa + '1418747#page=173',
      locator:
        'Ingreso del 30 oct 2026 · Informe 1813/2026, página 173 del PDF. Filas E-0, E-2 y E-3.',
    },
    {
      title: 'Seguimiento ambiental · Planilla de julio',
      url: ssa + '1418729',
      locator:
        'Ingreso del 30 oct 2026 · DatosMonitoreo, filas 6–7, 61–62 y 116–117.',
    },
    {
      title: 'EULA · Carta de terreno 380',
      url: ssa + '1391408#page=251',
      locator:
        'Ingreso del 31 jul 2026 · Informe 1508/2026, página 251 del PDF. Muestras del 2 jun.',
    },
    {
      title: 'Seguimiento ambiental · Planilla de junio',
      url: ssa + '1391400',
      locator:
        'Ingreso del 31 jul 2026 · DatosMonitoreo, filas 252, 279 y 306.',
    },
  ],
}

export const sluices: Insight = {
  id: 'compuertas-riecillos',
  river: 'aconcagua',
  place: 'Estero Riecillos · Los Andes',
  date: 'Enero a abril de 2023',
  status: 'Multas de la DGA',
  title:
    'Los propios registros de la minera confirmaron extracciones fuera de turno',
  summary:
    'La Dirección General de Aguas (DGA) concluyó que Anglo American Sur extrajo agua de dos bocatomas en fines de semana en que debía cerrar las compuertas por escasez hídrica.',
  scope:
    'La empresa alegó errores de medición y falta de notificación formal. La DGA desestimó esos argumentos. Su estimación de afectados no indica cuántos hogares quedaron sin agua.',
  metric: 'Más de 5.000',
  caption: 'usuarios afectados aguas abajo, según la DGA',
  chart: {
    kind: 'contrast',
    rows: [
      ['Bocatoma 2400', '1.226,05 UTM'],
      ['Bocatoma 2700', '1.226,05 UTM'],
      ['Multas cursadas', '2.452,10 UTM'],
    ],
  },
  method:
    'El estero es afluente del Aconcagua. La empresa contaba con derechos de agua sujetos a turnos. La DGA atribuyó la afectación a usuarios de la tercera sección del río y siguientes. Los montos están en unidades tributarias mensuales (UTM). No se sumaron otros procedimientos ni se verificó el pago.',
  sources: [
    {
      title: 'DGA Valparaíso · Extracciones en el estero Riecillos',
      url: 'https://dga.mop.gob.cl/dga-valparaiso-aplica-multa-de-168-millones-a-anglo-american-por-extracciones-no-autorizadas-de-agua-en-el-estero-riecillos/',
      locator:
        '18 ago 2025 · Párrafos 1 a 5. Bocatomas 2400 y 2700, descargos, afectados y montos.',
    },
  ],
}

export const releases: Insight = {
  id: 'avisos-rio-blanco',
  river: 'blanco',
  place: 'Río Blanco · División Andina, Los Andes',
  date: '5 nov 2026',
  status: 'Cronología de Codelco',
  title:
    'Pasó más de una hora entre la detención de la planta y el inicio de los avisos',
  summary:
    'Codelco informó a la Cámara que detuvo la planta concentradora a las 06:49 tras el derrame de relaves. A las 07:54 comenzó a notificar a autoridades y otras entidades. El primer comunicado en redes salió a las 09:45.',
  scope:
    'La empresa informó cuándo empezó a avisar. El documento no señala cuándo recibió el mensaje cada destinatario ni acredita por sí solo una infracción.',
  metric: '65 min',
  caption: 'desde la detención hasta el inicio de los avisos externos',
  chart: {
    kind: 'sequence',
    rows: [
      ['09:45', 'Primer comunicado en redes sociales.'],
      ['07:54', 'Inicio de avisos preventivos externos.'],
      ['06:49', 'Detención total de la concentradora.'],
    ],
  },
  method:
    'La diferencia se calcula desde la detención total que declaró la empresa. La detección de la contingencia fue anterior. El cálculo excluye ese período y distingue los avisos externos del comunicado general. La SMA pidió antecedentes el mismo día.',
  sources: [
    {
      title: 'Codelco · Respuesta al oficio 28697 de la Cámara',
      url: 'https://www.camara.cl/verdoc.aspx?prmID=183129&prmTIPO=OFICIO_FISCALIZACION_RESPUESTA#page=15',
      locator:
        '9 dic 2026 · Anexo DAAND-GG-253 del 26 nov, páginas 14–15. Respuesta comunicacional y operacional.',
    },
    {
      title: 'SMA · Requerimiento de información a División Andina',
      url: 'https://portal.sma.gob.cl/index.php/sma-requiere-informacion-a-la-division-andina-de-codelco-e-inicia-fiscalizacion-en-terreno-tras-incidente-con-relaves-en-faena-minera/',
      locator: '5 nov 2026 · Incidente con relaves y fiscalización en terreno.',
    },
  ],
}

export const monitoring: Insight = {
  id: 'reportes-tres-valles',
  river: 'choapa',
  place: 'Quebrada Cárcamo · Salamanca',
  date: 'Abr 2024 a jul 2025',
  status: 'Cargo de la SMA en curso al 26 dic 2026',
  title: 'La SMA detectó 14 meses con reportes de monitoreo insuficientes',
  summary:
    'Según la Superintendencia del Medio Ambiente (SMA), Minera Tres Valles no reportó el pH y el caudal de su descarga industrial con la frecuencia exigida en 14 meses.',
  scope:
    'La observación se refiere a los registros de la descarga en la cuenca del Choapa. No indica que faltaran todas las mediciones ni describe el agua del río.',
  metric: '14 meses',
  caption: 'incluidos en el cargo por frecuencia de reporte',
  chart: {
    kind: 'bars',
    rows: [
      ['Ene a jul de 2025', '7 meses', 7],
      ['Sept a nov de 2024', '3 meses', 3],
      ['Abr a jul de 2024', '4 meses', 4],
    ],
  },
  method:
    'Contamos una sola vez cada mes del cargo 7, aunque mencione dos parámetros. El programa de monitoreo es el N.º 2070/2011. Diciembre de 2024 aparece en el cargo 6 por falta de reporte y se excluye de este recuento. Los cargos aún se tramitaban a la fecha de consulta.',
  sources: [
    {
      title: 'SMA · Expediente de Minera Tres Valles',
      url: 'https://snifa.sma.gob.cl/Sancionatorio/Ficha/4383',
      locator:
        'D-320-2025 · Inicio el 28 nov 2025. Hechos 6 y 7, tablas 6 y 7 de la formulación.',
    },
    {
      title: 'SMA · Ocho cargos a los titulares de Tres Valles',
      url: 'https://portal.sma.gob.cl/index.php/sma-formula-ocho-cargos-contra-titulares-de-minera-tres-valles/',
      locator:
        '2 dic 2025 · Programa de monitoreo y descarga de residuos industriales líquidos.',
    },
  ],
}

export const monitoringDelay: Insight = {
  id: 'limpieza-cabildo',
  river: 'la-ligua',
  place: 'Río La Ligua · Cabildo',
  date: 'Derrame del 13 jun 2024',
  status: 'Multas de la DGA y cargos de la SMA',
  title: 'Tras el derrame, la SMA cuestionó la demora en limpiar y medir',
  summary:
    'La Dirección General de Aguas (DGA) multó a Minera Las Cenizas por alterar la calidad del agua en dos cauces. La SMA también formuló cargos por atrasos en la limpieza y por controles de agua fuera de plazo.',
  scope:
    'Las multas de la DGA corresponden a la afectación del agua. Los cargos de la SMA por la respuesta de la empresa seguían en trámite a la fecha de consulta.',
  metric: '2 cauces',
  caption: 'afectados según la DGA',
  chart: {
    kind: 'bars',
    rows: [
      ['Río La Ligua', '451 UTM', 451],
      ['Quebrada Chinchorro', '304 UTM', 304],
    ],
  },
  method:
    'Separamos los expedientes de dos organismos. Los montos son multas cursadas por la DGA en unidades tributarias mensuales (UTM). El cargo 4 de la SMA se refiere a las medidas ordenadas el 14 de junio. El 5 cuestiona por separado la transmisión tardía e incompleta de datos.',
  sources: [
    {
      title: 'DGA · Multas a Minera Las Cenizas',
      url: 'https://dga.mop.gob.cl/direccion-general-de-aguas-de-valparaiso-cursa-multa-a-minera-las-cenizas-por-contaminacion-de-rio-y-quebrada-en-cabildo/',
      locator: '18 jun 2025 · Párrafos 1 a 3, afectación y montos por cauce.',
    },
    {
      title: 'SMA · Expediente de la planta de Cabildo',
      url: 'https://snifa.sma.gob.cl/Sancionatorio/Ficha/4194',
      locator: 'D-176-2025 · Inicio el 15 jul 2025. Hechos 4 y 5.',
    },
    {
      title: 'SMA · Cinco cargos a Minera Las Cenizas',
      url: 'https://portal.sma.gob.cl/index.php/por-escurrimiento-de-aguas-contaminadas-durante-2024-sma-formula-cinco-cargos-contra-minera-las-cenizas/',
      locator: '24 jul 2025 · Párrafos sobre los cargos cuarto y quinto.',
    },
  ],
}
