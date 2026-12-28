import { investigationPath } from './informe'
import rows from './antecedentes.json'

type Source = { codigo: string; tipo: string; ubicacion: string }
export type ArchiveRecord = {
  id: string
  titulo: string
  lugar: string
  fecha: string | null
  texto: string
  alcance: string
  fuentes: Source[]
  revision: string
}

export function antecedentPath(id: string) {
  return investigationPath + '?' + new URLSearchParams({ antecedente: id })
}

const sourceTypes = ['PDF', 'Presentación', 'Planilla', 'Planilla adjunta']
const privateReference =
  /@|:\/\/|www\.|(?:^|\s)\/[\w.-]+\/|\\|\.(?:pdf|pptx?|xlsx?|xlsm|docx?|zip|eml|msg|csv)\b/i

function publicText(value: unknown): value is string {
  return (
    typeof value === 'string' && !!value.trim() && !privateReference.test(value)
  )
}

function validDate(value: unknown) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(value))
    return false
  const time = Date.parse(value)
  return (
    Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value
  )
}

function validSource(source: Source) {
  return (
    source &&
    Object.keys(source).length === 3 &&
    sourceTypes.includes(source.tipo) &&
    typeof source.codigo === 'string' &&
    /^\d+$/.test(source.codigo) &&
    publicText(source.ubicacion)
  )
}

// Este JSON es parte del sitio. Rechazar campos internos en vez de ocultarlos
// solo en la vista, donde aún se podrían descargar junto con la página.
export function reviewedRecords(records: ArchiveRecord[]) {
  if (!Array.isArray(records))
    throw new Error('Se esperaba una lista de antecedentes')
  const ids = new Set<string>()
  for (const [i, record] of records.entries()) {
    if (
      !record ||
      Object.keys(record).length !== 8 ||
      typeof record.id !== 'string' ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(record.id) ||
      ids.has(record.id) ||
      ![record.titulo, record.lugar, record.texto, record.alcance].every(
        publicText,
      ) ||
      (record.fecha !== null && !validDate(record.fecha)) ||
      !validDate(record.revision) ||
      !Array.isArray(record.fuentes) ||
      record.fuentes.length < 1 ||
      record.fuentes.length > 3 ||
      !record.fuentes.every(validSource)
    )
      throw new Error(`Antecedente público inválido en la fila ${i + 1}`)
    ids.add(record.id)
  }
  return records
}

export const antecedentes = reviewedRecords(rows)
