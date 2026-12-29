import type { Coord } from '@/geo'
import { clamp, viewBetween, type View } from './geografia'
import { frame, stops, type Place } from './tramos'
import type { Sector } from './geografia'

// Puntos de encuadre sobre tres tramos largos del cauce de OpenStreetMap.
// Solo orientan la cámara. Los trazados visibles se leen de cauces.json.
const turns: Partial<Record<Place, Coord[]>> = {
  'paso-marchant': [
    [-70.34761, -33.2595],
    [-70.35096, -33.26671],
    [-70.35251, -33.27503],
    [-70.35349, -33.28615],
    [-70.35576, -33.29545],
    [-70.35886, -33.30488],
    [-70.35909, -33.31452],
    [-70.36132, -33.32806],
  ],
  'yerba-loca': [
    [-70.3662, -33.35068],
    [-70.37025, -33.3565],
    [-70.37471, -33.3578],
    [-70.37852, -33.36073],
    [-70.38289, -33.36341],
    [-70.38703, -33.36535],
    [-70.39275, -33.36703],
    [-70.39732, -33.37103],
  ],
  mapocho: [
    [-70.40206, -33.3736],
    [-70.40511, -33.37396],
    [-70.4083, -33.37286],
    [-70.42173, -33.36965],
    [-70.43313, -33.3712],
    [-70.44508, -33.37125],
    [-70.45799, -33.37013],
    [-70.46654, -33.36534],
  ],
}

// La zona de lectura ocupa un 14 % de la distancia entre dos lugares.
export const rest = 0.07

// Spline de Hermite. Se mide la distancia entre giros en el plano local
// para que la velocidad no dependa de cuántos vértices tenga el cauce.
function curve(points: Coord[]) {
  const length = [0]
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i]
    const [a, b] = points[i - 1]
    length.push(length[i - 1] + Math.hypot(93 * (x - a), 111 * (y - b)))
  }
  const last = points.length - 1
  function tangent(i: number, axis: number) {
    const a = Math.max(i - 1, 0),
      b = Math.min(i + 1, last)
    return (points[b][axis] - points[a][axis]) / (length[b] - length[a])
  }
  return (amount: number): Coord => {
    const cursor = amount * length[last]
    let a = 0
    while (a < last - 1 && length[a + 1] < cursor) a++
    const b = a + 1,
      step = length[b] - length[a]
    const t = (cursor - length[a]) / step
    const s = t * t * (3 - 2 * t)
    const at = (axis: number) =>
      (1 - s) * points[a][axis] +
      s * points[b][axis] +
      step * t * (1 - t) * ((1 - t) * tangent(a, axis) - t * tangent(b, axis))
    return [at(0), at(1)]
  }
}

const paths = stops.map(({ id }, i) => {
  const path = turns[id]
  return (
    path && curve([frame(id).center, ...path, frame(stops[i + 1].id).center])
  )
})

export function travel(progress: number) {
  const left = Math.floor(progress)
  const start = frame(stops[left].id)
  const t = clamp((progress - left - rest) / (1 - 2 * rest), 0, 1)
  if (!stops[left + 1] || !t) return start
  const end = frame(stops[left + 1].id)
  if (t === 1) return end
  // Aceleración breve al salir y desaceleración en el último quinto.
  const amount =
    (t < 0.2 ? 2.5 * t * t : t > 0.8 ? 0.8 - 2.5 * (1 - t) ** 2 : t - 0.1) / 0.8
  const view = viewBetween(start, end, amount)
  const path = paths[left]
  if (path) view.center = path(amount)
  // Una ladera tapa la visual entre Paso Marchant y Yerba Loca. Subir
  // cámara y objetivo hasta 18 m en paralelo, sin inclinar la vista.
  if (stops[left].id === 'paso-marchant') {
    const t = (amount - 0.3) / 0.15
    view.lift = 0.018 * Math.max(0, 1 - t * t) ** 3
  }
  return view
}

export function regionalFrame(id: string, sector: Sector, t: number): View {
  const [west, south, east, north] = sector.bounds
  const center = sector.focus ?? [(west + east) / 2, (south + north) / 2]
  const span = Math.min(92 * (east - west), 110 * (north - south))
  const angles: Record<string, number> = {
    aconcagua: 58,
    blanco: 147,
    choapa: 58,
    cruces: 20,
    damas: 98,
    estrecho: 35,
    'la-ligua': 55,
    loa: 12,
    maipo: 60,
  }
  return {
    center,
    distance: span * (0.31 - 0.095 * t),
    pitch: 42 + 15 * t,
    bearing: (angles[id] ?? 0) + 18 * t,
  }
}
