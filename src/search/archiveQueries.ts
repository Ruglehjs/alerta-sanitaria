// Formas de preguntar revisadas junto con la ficha. Son claves de búsqueda,
// no son citas. Se compilan en el índice, nunca en las respuestas del modelo.
const years = [2016, 2017, 2018, 2019, 2020]

export const archiveQueries: Record<string, string[]> = {
  'registro-agua': [
    'Registro de agua',
    '¿Se puede afirmar que las 124 filas corresponden a contaminación del agua?',
    '¿Las 124 menciones de agua prueban contaminación?',
    '¿Los 124 registros son casos de contaminación del agua?',
    'Cuántos registros mencionan agua',
    'Cuántas veces se menciona el agua en la planilla',
    'Cuántas menciones de agua tiene el registro',
    'Cuántas filas mencionan agua entre enero de 2016 y el 13 de mayo de 2020',
    'Cuántos registros mencionan agua entre 2016 y 2020',
    'Cuántas filas dicen agua en ambas columnas',
    'Cómo contaron los registros de agua',
    'Qué diferencia hay entre medio afectado y tipo de contaminante',
  ],
  'registro-anual': [
    'Registro de incidentes',
    'Cuántos registros hay',
    'Cuántas filas tiene la planilla de incidentes',
    'Cuántos registros hay por año',
    'Cuál es el total acumulado de cabeceras entre 2016 y el 13 de mayo de 2020',
    ...years.flatMap((year) => [
      'Cuántos registros hay en ' + year,
      'Cuántos registros de incidentes hubo en ' + year,
    ]),
  ],
  'registro-agua-anual': [
    'Cuántas menciones de agua hubo por año entre 2016 y mayo de 2020',
    'Cuántas veces aparece agua cada año',
    'Cuántas veces se menciona el agua por año',
    'En qué año se menciona más el agua',
    ...years.flatMap((year) => [
      'Cuántos registros mencionan agua en ' + year,
      'Cuántas menciones de agua hubo en ' + year,
    ]),
  ],
  'registro-por-columna': [
    'Cuántas filas del registro mencionan agua en medio afectado por cada año entre 2016 y 2020',
    'En qué año hubo más filas con la palabra agua en tipo de contaminante',
    'Cómo se compara la cantidad de filas con agua en medio afectado frente a tipo de contaminante cada año',
    'Cuántos registros mencionan agua en medio afectado por año',
    'Cuántos registros mencionan agua en tipo de contaminante por año',
  ],
  'registro-vacios': [
    'Cuántos registros tienen el medio afectado vacío',
    'Qué significa N/A en medio afectado',
    'Faltan datos de medio afectado',
  ],
  'registro-lugares': [
    'Qué lugares se nombran más veces en las descripciones',
    'Lugares que se mencionan en los registros',
    'Cuáles fueron los lugares mencionados en los registros',
    ...[
      'Colina',
      'Quilapilún',
      'Las Tórtolas',
      'Pérez Caldera',
      'San Francisco',
    ].flatMap((place) => [
      'Cuántos registros mencionan ' + place,
      'Cuántas veces aparece ' + place + ' en las descripciones',
    ]),
  ],
  'drenaje-acido': [
    'Drenaje ácido',
    'Drenaje ácido en depósito de estériles',
    'Qué relación hay entre el drenaje ácido, el depósito de estériles y Pérez Caldera',
    'Qué es lo que dicen del drenaje ácido en Pérez Caldera',
    'Prevención de drenaje ácido en depósitos de estériles',
  ],
  'drenes-las-tortolas': [
    'Cómo se controla la infiltración hacia aguas subterráneas en Las Tórtolas',
    'Qué controles hay para las infiltraciones en Las Tórtolas',
    'Infiltraciones en Las Tórtolas',
    'Infiltración bajo el tranque Las Tórtolas',
    'Drenes en el tranque Las Tórtolas',
    'Aguas subterráneas en Las Tórtolas',
  ],
  'monitoreo-san-francisco': [
    'Qué parámetros se miden en el estero San Francisco y en las aguas subterráneas',
    'Qué parámetros se mencionan para el estero San Francisco',
    'Monitoreo de aguas superficiales y subterráneas en el estero San Francisco',
  ],
  'riego-sulfatos': [
    'Sulfatos en el agua de riego',
    'Qué se dice de los pozos de agua potable rural y el riego',
    'Sulfatos y riego',
  ],
  'pozos-monitoreo': [
    'Qué dice el informe del monitoreo de pozos',
    'El monitoreo de pozos de aguas subterráneas está unido a la vigilancia del río Mapocho',
    'Monitoreo de pozos de aguas subterráneas',
    'Pozos del Mapocho',
    'Monitoreo de pozos en el Mapocho',
  ],
  'escenarios-relaves': [
    'Ocurrió un derrame de relaves en Colina o San Francisco',
    'Riesgos de derrames de relaves',
    'Escenarios de derrame de relaves en el río San Francisco',
  ],
}
