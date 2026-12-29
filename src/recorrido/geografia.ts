import type { Coord } from '@/geo'

export type Vec3 = [number, number, number]
export type Bounds = [number, number, number, number]
export type Tile = { id: string; bounds: Bounds; origin?: Coord }
export type Sector = {
  width: number
  height: number
  bounds: Bounds
  tiles: Tile[]
  heightMap: string
  focus?: Coord
  site?: string
  date?: string
  source?: string
}
export type View = {
  center: Coord
  lift?: number
  distance: number
  bearing: number
  pitch: number
}
export type Course = {
  id?: string
  course: string
  name: string
  role:
    | 'tributary'
    | 'main'
    | 'disputada'
    | 'conduccion'
    | 'covered'
    | 'uncertain'
    | 'tunnel'
  points: Coord[]
  westOfSanEnrique?: boolean
  wavesOnly?: boolean
}
export type Terrain = {
  width: number
  height: number
  pixels: Uint8Array
}
export const rad = Math.PI / 180
export const clamp = (n: number, a: number, b: number) =>
  Math.max(a, Math.min(b, n))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const along = (a: Coord, b: Coord, t: number): Coord => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
]

// Plano local en kilómetros, con el eje Y hacia el norte y Z hacia arriba.
// Usar diferencias respecto del origen para mantener precisión en la GPU.
export class Region {
  readonly size: Coord
  readonly scale: Coord
  constructor(
    readonly bounds: Bounds,
    public dem: Terrain,
  ) {
    const [w, s, e, n] = bounds
    const lat = ((n + s) / 2) * rad
    this.scale = [
      111.41284 * Math.cos(lat) - 0.0935 * Math.cos(3 * lat),
      111.13292 - 0.55982 * Math.cos(2 * lat),
    ]
    this.size = [(e - w) * this.scale[0], (n - s) * this.scale[1]]
  }

  xy([lon, lat]: Coord): Coord {
    return [
      (lon - this.bounds[0]) * this.scale[0],
      (lat - this.bounds[1]) * this.scale[1],
    ]
  }

  tile([w, s, e, n]: Bounds): Bounds {
    return [...this.xy([w, s]), ...this.xy([e, n])]
  }

  height(x: number, y: number) {
    const { width, height, pixels } = this.dem
    const col = clamp(x / this.size[0], 0, 1) * (width - 1)
    const row = clamp(1 - y / this.size[1], 0, 1) * (height - 1)
    const i = Math.min(width - 2, Math.floor(col)),
      j = Math.min(height - 2, Math.floor(row))
    const idx = (j * width + i) * 4
    const read = (p: number) => pixels[p] * 256 + pixels[p + 1]
    const a = mix(read(idx), read(idx + 4), col - i)
    const b = mix(read(idx + width * 4), read(idx + width * 4 + 4), col - i)
    return (mix(a, b, row - j) - 512) / 1000
  }

  point(pos: Coord): Vec3 {
    const [x, y] = this.xy(pos)
    return [x, y, this.height(x, y)]
  }
}

export function viewBetween(a: View, b: View, amount: number): View {
  const arc = 4 * amount * (1 - amount)
  return {
    center: along(a.center, b.center, amount),
    pitch: mix(a.pitch, b.pitch, amount),
    bearing: a.bearing + (((b.bearing - a.bearing + 540) % 360) - 180) * amount,
    distance: mix(a.distance, b.distance, amount) * (1 + 0.16 * arc),
  }
}

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export function camera(
  region: Region,
  view: View,
  width: number,
  height: number,
  offset: Coord,
) {
  const center = region.point(view.center)
  center[2] += view.lift ?? 0
  const azimuth = view.bearing * rad
  const angle = view.pitch * rad
  const x = Math.sin(azimuth),
    y = Math.cos(azimuth)
  const c = Math.cos(angle),
    s = Math.sin(angle)
  const right: Vec3 = [y, -x, 0]
  const up: Vec3 = [x * s, y * s, c]
  const front: Vec3 = [x * c, y * c, -s]
  const f = 1 / Math.tan(25.5 * rad)
  const factor: Coord = [(f * height) / width, f]
  const d = view.distance
  function project([px, py, pz]: Vec3) {
    const delta: Vec3 = [px - center[0], py - center[1], pz - center[2]]
    const depth = d + dot(delta, front)
    return {
      x:
        (0.5 + (offset[0] + (factor[0] * dot(delta, right)) / depth) / 2) *
        width,
      y:
        (0.5 - (offset[1] + (factor[1] * dot(delta, up)) / depth) / 2) * height,
      depth,
    }
  }
  return { center, right, up, front, factor, offset, d, project }
}
export type Camera = ReturnType<typeof camera>
