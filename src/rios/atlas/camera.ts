import courses from '../../../public/geo/cauces.json' with { type: 'json' }

export type Size = { width: number; height: number }
export type Point = { x: number; y: number }
export type Camera = Point & { zoom: number }
export const overview: Camera = { x: 76, y: 221, zoom: 1 }
export const minZoom = 0.6
export const maxZoom = 72
const span = 396
const west = new Set(['loa', 'choapa', 'la-ligua', 'aconcagua', 'cruces'])

// Buscar desde el extremo más próximo al margen asignado. Al acercarse,
// un tramo todavía visible sigue teniendo un enlace aunque su extremo salga.
const vertices = new Map(
  Object.entries(courses).map(([id, river]) => {
    const points = river.d
      .slice(1)
      .split(/[ M]/)
      .map((pair) => {
        const [x, y] = pair.split(',').map(Number)
        return { x, y }
      })
    return [id, west.has(id) ? points.reverse() : points]
  }),
)

export function course(id: string) {
  if (Object.hasOwn(courses, id)) return courses[id as keyof typeof courses]
}

export function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n))
}

export function scale(size: Size, view: Camera) {
  return Math.min(size.height / span, (size.height - 146) / 318) * view.zoom
}

// Distancia horizontal aproximada a la latitud central. La proyección está
// definida en scripts/regions.py y se comparte con scripts/atlas.py.
export function ruler(k: number, y: number) {
  const lat = -36.712546211 - (y - 315) / 16.140824623
  const kmPerPixel =
    (111.195 * Math.cos((lat * Math.PI) / 180)) / (12.939207505 * k)
  const km = [1000, 500, 200, 100, 50, 20, 10, 5, 2, 1].find(
    (n) => n <= 95 * kmPerPixel,
  )!
  return { km, width: km / kmPerPixel }
}

export function project(size: Size, view: Camera, point: Point) {
  const k = scale(size, view)
  return {
    x: (point.x - view.x) * k + size.width / 2,
    y: (point.y - view.y) * k + size.height / 2,
  }
}

// Permite recorrer Chile continental sin perderlo fuera del encuadre.
export function constrain(view: Camera): Camera {
  const zoom = clamp(view.zoom, minZoom, maxZoom)
  const margin = Math.min(310, 186 / zoom)
  return {
    x: clamp(view.x, 24, 121),
    y: clamp(view.y, 5 + margin, 625 - margin),
    zoom,
  }
}

// El punto bajo el cursor o entre los dos dedos queda fijo al cambiar de escala.
export function around(
  size: Size,
  view: Camera,
  factor: number,
  anchor: Point,
) {
  const zoom = clamp(view.zoom * factor, minZoom, maxZoom)
  const distance = (1 - view.zoom / zoom) / scale(size, view)
  return constrain({
    x: view.x + (anchor.x - size.width / 2) * distance,
    y: view.y + (anchor.y - size.height / 2) * distance,
    zoom,
  })
}

export function fit(size: Size, ids: string[], close = false): Camera {
  const boxes = ids.flatMap((id) => {
    const line = course(id)
    return line ? [line.bounds] : []
  })
  if (!boxes.length) return overview
  const l = Math.min(...boxes.map((b) => b[0]))
  const t = Math.min(...boxes.map((b) => b[1]))
  const r = Math.max(...boxes.map((b) => b[2]))
  const b = Math.max(...boxes.map((b) => b[3]))
  const k = Math.min(
    (size.width * (close ? 0.8 : 0.57)) / (r - l),
    (size.height * (close ? 0.68 : 0.5)) / (b - t),
  )
  return constrain({
    x: (l + r) / 2,
    y: (t + b) / 2,
    zoom: clamp(k / scale(size, overview), 1, close ? maxZoom : 40),
  })
}

// Al saltar entre zonas alejadas conviene ganar altura. Así, al pasar
// del Loa al Damas, por ejemplo, se ve el viaje a lo largo de Chile.
export function passage(from: Camera, to: Camera) {
  const distance = Math.hypot(to.x - from.x, to.y - from.y)
  const zoom = Math.max(1, (span * 0.62) / distance)
  return zoom < Math.min(from.zoom, to.zoom) ? zoom : undefined
}

export function interpolate(from: Camera, to: Camera, t: number): Camera {
  if (t <= 0) return from
  if (t >= 1) return to
  const middle = passage(from, to)
  if (middle) {
    const endpoint = t < 0.5 ? from.zoom : to.zoom
    const u = 2 * Math.min(t, 1 - t)
    return {
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t,
      zoom: endpoint * (middle / endpoint) ** (u * (2 - u)),
    }
  }
  // El acercamiento y su inverso siguen la misma trayectoria en pantalla.
  if (from.zoom > to.zoom) return interpolate(to, from, 1 - t)
  const zoom = from.zoom * (to.zoom / from.zoom) ** t
  const weight = ((1 - t) * from.zoom) / zoom
  return {
    x: to.x + (from.x - to.x) * weight,
    y: to.y + (from.y - to.y) * weight,
    zoom,
  }
}

export type Label = {
  id: string
  left: boolean
  pin: Point
  x: number
  y: number
}

// Los rótulos siguen el orden del cauce en cada margen. Cuando dos se tocan,
// se reparte el espacio a ambos lados sin desplazar los puntos del mapa.
function spread(tags: Label[], top: number, bottom: number) {
  tags.sort((a, b) => a.pin.y - b.pin.y)
  const gap = Math.min(53, (bottom - top) / Math.max(1, tags.length - 1))
  const groups: { start: number; count: number; y: number }[] = []
  tags.forEach((tag, i) => {
    const group = { start: i, count: 1, y: tag.y - i * gap }
    while (groups.length && groups.at(-1)!.y > group.y) {
      const before = groups.pop()!
      group.start = before.start
      group.y =
        (before.y * before.count + group.y * group.count) /
        (before.count + group.count)
      group.count += before.count
    }
    groups.push(group)
  })
  for (const group of groups) {
    const base = clamp(group.y, top, bottom - (tags.length - 1) * gap)
    for (let i = group.start; i < group.start + group.count; i++)
      tags[i].y = base + i * gap
  }
}

export function labels(ids: string[], size: Size, view: Camera) {
  const { width, height } = size
  const tags: Label[] = []
  const k = scale(size, view)
  for (const id of ids) {
    const point = vertices
      .get(id)
      ?.find(
        (p) =>
          Math.abs(p.x - view.x) * k < width / 2 - 6 &&
          Math.abs(p.y - view.y) * k < height / 2 - 6,
      )
    if (!point) continue
    const left = west.has(id)
    const pin = project(size, view, point)
    const offset = clamp(width * 0.16, 36, 115)
    const edge = width <= 375 ? 111 : width <= 485 ? 126 : 149
    const pos = left
      ? clamp(pin.x - offset, edge, width * 0.4)
      : clamp(pin.x + offset, width * 0.6, width - edge)
    const near = (left ? pin.x - pos : pos - pin.x) < 22
    const lift = pin.y > height - 125 || (pin.y >= 125 && pin.y < height / 2)
    const y = near ? pin.y + (lift ? -42 : 42) : pin.y
    tags.push({ id, pin, left, x: pos, y })
  }
  for (const left of [true, false])
    spread(
      tags.filter((t) => t.left === left),
      81,
      height - 81,
    )
  return tags
}
