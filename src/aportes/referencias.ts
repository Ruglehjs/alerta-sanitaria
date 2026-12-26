import catalog from './lecturas.json'
import type { Summary } from './resumen'

export const readings = catalog.referencias
export type Reading = (typeof readings)[number]
export const source = catalog.origen
export const closingDate = catalog.consulta
export const fileDate = catalog.fechaDocumento
export const topics = [...new Set(readings.map((item) => item.tema))].map(
  (name) => ({ name, items: readings.filter((item) => item.tema === name) }),
)

const panels = ['fuentes', 'indice', 'metodo'] as const
export type Panel = (typeof panels)[number]

export function readingPath(river: string, number?: number, panel?: Panel) {
  const q = new URLSearchParams({ aporte: 'bibliografia' })
  if (river === 'maipo') q.set('rio', river)
  if (number) q.set('referencia', String(number))
  if (panel) q.set('vista', panel)
  return '/aportes-ciudadanos?' + q
}

export function readBibliography(river: string, search: string) {
  const params = new URLSearchParams(search)
  const requested = params.get('referencia')
  const selected = readings.find((item) => String(item.numero) === requested)
  const start =
    river === 'maipo'
      ? topics.find((t) => t.name === 'Cuenca del Maipo')?.items[0]
      : readings[0]
  const item = selected ?? start ?? readings[0]
  const panel = panels.find((key) => key === params.get('vista'))
  const group = topics.find((topic) => topic.name === item.tema)!
  return { item, group, panel, invalid: requested !== null && !selected }
}

function normalize(text: string) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

export function searchReadings(query: string) {
  const terms = normalize(query).trim().split(/\s+/)
  return readings.filter((item) => {
    const key = normalize(
      [
        item.numero,
        item.tema,
        item.lugar,
        item.titulo,
        item.autor,
        item.documento,
        item.fecha,
        item.doi,
        item.resumen,
        item.otroDoi,
        item.anexo?.nombre,
        item.anexo?.detalle,
      ].join(' '),
    )
    return terms.every((term) => key.includes(term))
  })
}

export function readingSummary(item: Reading): Summary {
  return {
    origen: 'Bibliografía · Aporte ciudadano',
    lugar: item.lugar,
    fecha: item.fecha,
    titulo: item.titulo,
    resumen: item.resumen,
    rotulo: item.tema,
    filas: [
      {
        etiqueta: 'Referencia del aporte',
        valor: item.numero + ' de ' + readings.length,
      },
      { etiqueta: 'Página del aporte', valor: String(item.pagina) },
      { etiqueta: 'Material consultado', valor: item.acceso },
    ],
    alcance: item.alcance,
    referencia: item.autor + ' · ' + item.fecha,
  }
}

function cell(value: string | number | undefined) {
  const text = String(value ?? '')
  const safe = /^\s*[=+\-@]/.test(text) ? "'" + text : text
  return '"' + safe.replaceAll('"', '""') + '"'
}

export function bibliographyCsv() {
  const columns = [
    'Referencia',
    'Página del aporte',
    'Tema',
    'Lugar o contexto',
    'Lectura',
    'Autoría o institución',
    'Documento',
    'Fecha de la fuente',
    'Material consultado',
    'Ubicación en la fuente',
    'Síntesis de Alerta Sanitaria',
    'Alcance',
    'Observaciones',
    'Acceso al enlace',
    'DOI',
    'Otro DOI impreso',
    'Enlace del aporte',
    'Segundo enlace del aporte',
    'Consulta adicional',
    'Fuentes del sitio',
    'Nombre del anexo',
    'Enlace al anexo',
    'Alcance del anexo',
    'Aporte ciudadano',
    'Fecha del aporte',
    'Fecha de consulta en Chile',
  ]
  const rows = readings.map((r) => [
    r.numero,
    r.pagina,
    r.tema,
    r.lugar,
    r.titulo,
    r.autor,
    r.documento,
    r.fecha,
    r.acceso,
    r.ubicacion,
    r.resumen,
    r.alcance,
    r.nota,
    r.accesoDirecto,
    r.doi,
    r.otroDoi,
    r.enlaces[0],
    r.enlaces[1],
    r.consulta?.[1],
    r.enSitio && 'https://alertasanitaria.cl' + r.enSitio,
    r.anexo?.nombre,
    r.anexo?.url,
    r.anexo?.detalle,
    source,
    fileDate,
    closingDate,
  ])
  return (
    '\uFEFF' +
    [columns, ...rows].map((row) => row.map(cell).join(';')).join('\r\n') +
    '\r\n'
  )
}

export function downloadBibliography() {
  const file = new Blob([bibliographyCsv()], {
    type: 'text/csv;charset=utf-8',
  })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = 'bibliografia-mapocho-maipo-' + fileDate + '.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
