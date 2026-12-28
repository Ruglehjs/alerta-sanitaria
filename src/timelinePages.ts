import { date } from './data'
import type { Event } from './events'
import { presidentAt } from './portraits'
import { slug, type RiverCase } from './rios/model'
import type { Initial } from './navigation'

export const timelinePageSize = 10

// Numeramos desde el hecho más antiguo. Una publicación nueva al final
// conserva los números y las páginas de los hechos anteriores.
function riverTimeline(current: RiverCase): Event[] {
  return current.hitos.toReversed().map((item) => ({
    president: presidentAt(item.fecha),
    date: date(item.fecha),
    title: item.titulo,
    previousTitle: item.tituloAnterior,
    text: item.texto,
    scope: [
      item.ubicacion.replace(/([^.!?])$/, '$1.'),
      item.publicacion
        ? 'Publicado el ' + date(item.publicacion) + '.'
        : 'Sin fecha exacta de publicación.',
      'Consultado el ' + date(item.consulta) + '.',
    ].join(' '),
    place: current.lugar,
    refs: [[item.fuente + ' · ' + item.documento, item.url]],
  }))
}

export function timelineEntries(events: Event[], river?: RiverCase) {
  return (river ? riverTimeline(river) : events).map((event, i) => ({
    event,
    number: i + 1,
    id: slug(event.title),
    alias: event.previousTitle && slug(event.previousTitle),
  }))
}

export function timelinePage(
  entries: ReturnType<typeof timelineEntries>,
  params: URLSearchParams,
) {
  const total = entries.length
  const pages = Math.ceil(total / timelinePageSize)
  const requested = Math.floor(Number(params.get('pagina'))) || pages
  const page = Math.max(1, Math.min(pages, requested))
  const id = params.get('hito')
  const selected =
    (id && entries.find((entry) => entry.id === id || entry.alias === id)) ||
    entries[Math.min(page * timelinePageSize, total) - 1]
  const current = Math.ceil(selected.number / timelinePageSize)
  const start = (current - 1) * timelinePageSize
  const terms = new Map<number, string>()
  for (const { event, id } of entries) {
    if (event.president >= 0) terms.set(event.president, id)
  }
  const spill = entries.find(({ event }) => event.anchor === 'spill')
  return {
    total,
    current,
    pages,
    number: selected.number,
    item: selected.event,
    previous: entries[selected.number - 2]?.id,
    next: entries[selected.number]?.id,
    terms: [...terms].map(([president, id]) => ({ president, id })),
    spill: spill?.id,
    charges: entries.find(({ event }) => event.anchor === 'charges')?.id,
    sanFrancisco:
      spill &&
      entries.find(
        ({ event, number }) => number > spill.number && event.place === 2,
      )?.id,
    almendros: entries.find(({ event }) => event.place === 3)?.id,
    rows: entries
      .slice(start, start + timelinePageSize)
      .reverse()
      .map(({ event, number, id }) => ({
        id,
        number,
        date: event.date,
        title: event.title,
      })),
  }
}

export type TimelinePage = ReturnType<typeof timelinePage>

export function prepareTimeline(
  props: Initial,
  events: Event[],
  params: URLSearchParams,
) {
  const region = props.rivers
  if (region && region.section !== 'cronologia') return
  const entries = timelineEntries(events, region?.current)
  props.timeline = timelinePage(entries, params)
  // El catálogo regional completo queda en el servidor.
  if (region?.current) region.current = { ...region.current, hitos: [] }
}
