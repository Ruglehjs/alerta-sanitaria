export interface Evidence {
  fecha: string
  fuente: string
  documento: string
  url: string
  ubicacion: string
  publicacion: string | null
  consulta: string
}

export interface RiverCase {
  id: string
  nombre: string
  lugar: string
  region: string
  resumen: string
  pendiente: string
  hitos: (Evidence & { titulo: string; texto: string })[]
}

export interface Result extends Evidence {
  caso: string
  lugar: string
  hora: string | null
  parametro: string
  fraccion: string | null
  valor: number
  signo: string
  unidad: string
  metodo: string | null
  muestra: string | null
}

export interface Station {
  caso: string
  rio: string
  codigo: string
  nombre: string
  comuna: string
  cuenca: string
  latitud: number
  longitud: number
  fila: number
  fecha: string
  url: string
  consulta: string
}

export type RiverRecord = {
  stations: Station[]
  directory: (Pick<RiverCase, 'id' | 'nombre' | 'lugar' | 'region'> & {
    latest: string
    events: number
    samples: number
  })[]
  current?: RiverCase
  samples: Result[]
}

export type Rivers = {
  cases: RiverCase[]
  samples: Result[]
  stations?: Station[]
}

export function riverRecord(
  { cases, samples, stations = [] }: Rivers,
  path: string,
): RiverRecord {
  const current = cases.find((c) => c.id === path.split('/')[2])
  return {
    directory: cases.map(({ id, nombre, lugar, region, hitos }) => ({
      id,
      nombre,
      lugar,
      region,
      latest: hitos[0].fecha,
      events: hitos.length,
      samples: samples.filter((m) => m.caso === id).length,
    })),
    current,
    stations: stations.filter((s) => s.caso === current?.id),
    samples: samples.filter((m) => m.caso === current?.id),
  }
}

const slug = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
export function sampleId(r: Result) {
  // Never use array offsets. A correction to the value or a new report
  // must not change the address of another measurement.
  return [r.fecha, r.hora, r.lugar, r.parametro, r.muestra]
    .filter(Boolean)
    .map((s) => slug(s!))
    .join('-')
}
export function casePath(id: string, sample?: Result) {
  return '/rios/' + id + (sample ? '?dato=' + sampleId(sample) : '')
}
export function quantity(r: Result) {
  return (
    (r.signo === '=' ? '' : r.signo) +
    r.valor.toLocaleString('es-CL', { maximumFractionDigits: 9 })
  )
}
export const unitLabel = (r: Result) =>
  r.unidad === 'sin unidad' ? '' : ' ' + r.unidad
export const readingText = (r: Result) => quantity(r) + unitLabel(r)
