import { RiArrowRightLine } from '@remixicon/react'
import { date } from '@/data'
import type { Actualidad, Novedad } from '@/actualidad'

function Update({ kind, item }: { kind: 'caso' | 'medicion'; item: Novedad }) {
  return (
    <article className="riverUpdate" data-kind={kind}>
      <a href={item.href}>
        <h2>{kind === 'caso' ? 'Lo último del caso' : 'Última medición'}</h2>
        <time dateTime={item.fecha}>{date(item.fecha)}</time>
        <h3>{item.titulo}</h3>
        {item.detalle && <p>{item.detalle}</p>}
        <span>{item.fuente}</span>
        <RiArrowRightLine aria-hidden />
      </a>
    </article>
  )
}

export function RiverUpdates({ items }: { items?: Actualidad }) {
  if (!items?.caso && !items?.medicion) return null
  return (
    <section className="riverUpdates" aria-label="Novedades de la cuenca">
      {items.caso && <Update kind="caso" item={items.caso} />}
      {items.medicion && <Update kind="medicion" item={items.medicion} />}
    </section>
  )
}
