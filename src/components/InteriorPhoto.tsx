import { riverForStation, type Station } from '@/data'
import type { Initial, Section } from '@/navigation'
import { isInvestigation } from '@/aportes/informe'
import { coverPhotos } from '@/hero'
import { Backdrop } from './RiverScene'

function background(
  page: Section,
  river: string,
  station: Station,
  { search, explorer, path }: Initial,
) {
  const q = new URLSearchParams(search)
  const id = q.get('estudio') || 'sma'
  if (page === 'potable' || page === 'zona') return 'red-potable.webp'
  if (page === 'alimentos')
    return ['muestreos', 'captaciones'].includes(q.get('tab') ?? '')
      ? 'canal-riego.webp'
      : 'lechugas.webp'
  if (page === 'mediciones') {
    if (id === 'alimentos') return 'lechugas.webp'
    // Las dos series universitarias son de la cuenca del Maipo.
    if (id === 'maipo' || id === 'cuncumen') return 'maipo.jpg'
    const area = explorer?.directory.find((item) => item.id === id)?.area
    if (area === 'potable') return 'red-potable.webp'
    if (area === 'riego') return 'canal-riego.webp'
    if (area === 'captacion') return 'captacion.webp'
    if (id === 'sma') return riverForStation(station) + '.jpg'
    const point = q.get('punto') ?? ''
    if (/Yerba Loca/i.test(point)) return 'yerba-loca.jpg'
    if (/San Francisco/i.test(point)) return 'san-francisco.jpg'
    if (/Maipo/i.test(point)) return 'maipo.jpg'
  }
  if (
    river === 'mapocho' &&
    (page === 'cronologia' || page === 'noticias' || isInvestigation(path))
  )
    return 'los-bronces.webp'
  return Object.hasOwn(coverPhotos, river) ? river + '.jpg' : 'mapocho.jpg'
}

// La fotografía del lugar permanece detrás del título. La ficha del informe
// y los créditos distinguen una imagen de referencia de un punto de muestreo.
export function InteriorPhoto({
  page,
  river,
  station,
  initial,
}: {
  page: Section
  river: string
  station: Station
  initial: Initial
}) {
  const image = background(page, river, station, initial)
  return <Backdrop key={image} file={image} />
}
