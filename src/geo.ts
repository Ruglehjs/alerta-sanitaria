import type { Station } from './data'
export type Coord = [number, number]
export type Area = Coord[][][]
export type Dam = {
  id: string
  name: string
  town: string
  status: string
  point: Coord
}
export type Zone = {
  code: number
  center: Coord
  providers: string[]
  polygons: Area
  indexed: boolean
}
export type Geo = { zones: Record<string, Zone>; dams: Dam[] }
export type Streets = Record<string, [number, number, number][]>
export const gauges: Record<Station, Coord> = {
  'RM-LA': [-70.39812, -33.37389],
  'SF-AYL': [-70.36411, -33.3409],
  'SF-PMS': [-70.34492, -33.2492],
  'SF-VTO': [-70.33665, -33.18258],
  'YL-ASF': [-70.36407, -33.34459],
}
export function distance([x, y]: Coord, [a, b]: Coord) {
  const rad = Math.PI / 180
  return (
    12742 *
    Math.asin(
      Math.sqrt(
        Math.sin(((y - b) * rad) / 2) ** 2 +
          Math.cos(y * rad) *
            Math.cos(b * rad) *
            Math.sin(((x - a) * rad) / 2) ** 2,
      ),
    )
  )
}
export function contains([x, y]: Coord, geom: Area) {
  function inRing(ring: Coord[]) {
    let hit = false
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [a, b] = ring[i],
        [c, d] = ring[j]
      if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) hit = !hit
    }
    return hit
  }
  return geom.some(([ring, ...holes]) => inRing(ring) && !holes.some(inRing))
}
export const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/^(avenida|avda|av|calle|pasaje|pje)\.?\s+/, '')
    .replace(/\s+/g, ' ')
export function lookup(query: string, streets: Streets): Coord | undefined {
  const match = query.trim().match(/^(.+?)\s+(?:#|n°)?\s*(\d{1,6})$/i)
  if (!match) return
  const name = normalize(match[1])
  const matches = Object.entries(streets).filter(([k]) => normalize(k) === name)
  const pts = matches.flatMap(([, v]) =>
    v
      .filter(([n]) => n === Number(match[2]))
      .map(([, x, y]) => [x / 1e5, y / 1e5] as Coord),
  )
  if (pts.length && pts.every((p) => distance(p, pts[0]) < 0.08)) return pts[0]
}
export async function layer<T>(name: string): Promise<T> {
  const res = await fetch('/geo/' + name + '.json')
  if (!res.ok) throw new Error('Capa no disponible')
  return res.json()
}

export type Marker = {
  id: 'home' | 'dam' | Station
  name: string
  point: Coord
}
type Group = { x: number; y: number; markers: Marker[] }

// Regroup in screen pixels after every resize or zoom. Recheck the centroid
// after each merge so even the final hit targets cannot overlap.
export function groupMarkers(markers: Marker[], project: (p: Coord) => Coord) {
  const groups: Group[] = []
  for (const marker of markers) {
    let [x, y] = project(marker.point)
    const members = [marker]
    while (true) {
      const i = groups.findIndex((g) => Math.hypot(g.x - x, g.y - y) < 48)
      if (i < 0) break
      const [other] = groups.splice(i, 1)
      const share =
        other.markers.length / (members.length + other.markers.length)
      x += (other.x - x) * share
      y += (other.y - y) * share
      members.push(...other.markers)
    }
    groups.push({ x, y, markers: members })
  }
  return groups
}

export type ZoneResult = { point: Coord; label: string; providers: string[] }

export type Place = {
  geo: Geo
  town: string
  select: (town: string) => void
  found?: ZoneResult
}
