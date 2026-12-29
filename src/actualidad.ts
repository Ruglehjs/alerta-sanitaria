import { newsPath } from './navigation'
import { newsPageSize } from './newsPages'
import { sourceTitle } from './rios/cover'
import { reference } from './rios/measurements'
import {
  casePath,
  laboratory,
  readingText,
  slug,
  study,
  type Article,
  type RiverRecord,
} from './rios/model'

export type Novedad = {
  fecha: string
  titulo: string
  fuente: string
  href: string
  detalle?: string
}
export type Actualidad = { caso?: Novedad; medicion?: Novedad }

type Noticia = Pick<Article, 'fecha' | 'titulo' | 'fuente' | 'tipo' | 'url'>

// Mantener el orden editorial en los empates y el índice de la edición
// completa aunque se omita una noticia sobre el mismo informe de medición.
export function ultimaNoticia(
  id: string,
  noticias: Noticia[],
  informe?: string,
): Novedad | undefined {
  const documento = informe?.split('#')[0]
  let i = -1
  for (const [index, item] of noticias.entries()) {
    if (item.url.split('#')[0] === documento) continue
    if (i < 0 || item.fecha > noticias[i].fecha) i = index
  }
  if (i < 0) return
  const { fecha, titulo, fuente, tipo } = noticias[i]
  const page = newsPath('Todas', Math.floor(i / newsPageSize) + 1, id)
  return {
    fecha,
    titulo,
    fuente: fuente.startsWith(tipo) ? fuente : tipo + ' · ' + fuente,
    href: page + (page.includes('?') ? '&' : '?') + 'noticia=' + slug(titulo),
  }
}

export function actualidadRegional({
  current,
  news,
  samples,
  cover = [],
}: RiverRecord): Actualidad {
  if (!current) return {}
  // riverRecord ya seleccionó la última toma de este río. Las demás
  // series identifican los parámetros del mismo lugar, hora y laboratorio.
  const r = samples[0]
  const caso = ultimaNoticia(current.id, news, r?.url)
  if (!r) return { caso }
  const parametros = new Set(
    cover
      .map(({ sample }) => sample)
      .filter(
        (s) =>
          s.fecha === r.fecha &&
          s.hora === r.hora &&
          s.lugar === r.lugar &&
          study(s) === study(r) &&
          laboratory(s) === laboratory(r),
      )
      .map((s) => s.parametro),
  )
  const lectura = r.parametro + ' ' + readingText(r)
  const varios = parametros.size > 1
  return {
    caso,
    medicion: {
      fecha: r.fecha,
      titulo:
        r.lugar + ' · ' + (varios ? parametros.size + ' parámetros' : lectura),
      fuente: [
        laboratory(r) && 'Preliminar',
        r.caso === 'estrecho' && r.fuente === 'Barrick Chile'
          ? 'Sensor de Barrick'
          : sourceTitle(r),
        r.hora && r.hora + '\u00a0h',
      ]
        .filter(Boolean)
        .join(' · '),
      detalle: (varios ? lectura + '. ' : '') + reference(r).text,
      href: casePath(current.id, r),
    },
  }
}
