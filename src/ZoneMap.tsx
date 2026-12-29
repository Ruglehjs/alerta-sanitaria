import { memo, useEffect, useEffectEvent, useRef, useState } from 'react'
import {
  RiFocus3Line as LocateFixed,
  RiSubtractFill as Minus,
  RiAddLine as Plus,
  RiTriangleFill as Triangle,
} from '@remixicon/react'
import { Popover as Popup } from 'radix-ui'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  groupMarkers,
  layer,
  type Area,
  type Coord,
  type Geo,
  type Marker,
} from './geo'
import type { Station } from './data'

export const osm = 'https://www.openstreetmap.org/copyright'
export const comunas =
  'https://geoide.minvu.cl/server2/rest/services/INFORMACION_EXTERNA/DPA/MapServer/5'
// La leyenda y los polígonos comparten el índice incluso al elegir un punto.
export function providerColor(order: string[], name: string) {
  const i = Math.max(0, order.indexOf(name)) % 10
  return `var(--provider-${i + 1}, var(--primary))`
}
type Rivers = { name: string; points: Coord[] }[]
type Props = {
  geo: Geo
  town: string
  select: (name: string) => void
  point?: Coord
  water?: {
    areas?: Record<string, Area>
    providers: string[]
    locate: (point: Coord) => void
  }
  river?: { markers: Marker[]; gauge: Station; pick: (s: Station) => void }
}

// Keep detailed boundaries in local coordinates so panning only changes the transform.
const local = ([lon, lat]: Coord): Coord => [
  (lon + 70) * 8350,
  -(lat + 33) * 10000,
]
const line = (ring: Coord[]) =>
  'M' +
  ring
    .map((p) =>
      local(p)
        .map((n) => n.toFixed(2))
        .join(','),
    )
    .join(' ')
const path = (area: Area) =>
  area.flatMap((poly) => poly.map((ring) => line(ring) + 'Z')).join('')
const Boundaries = memo(function Boundaries({
  geo,
  town,
  select,
}: Pick<Props, 'geo' | 'town' | 'select'>) {
  return Object.entries(geo.zones).map(([name, z]) => (
    <path
      key={name}
      d={path(z.polygons)}
      className={name === town ? 'currentTown' : 'otherTown'}
      onClick={() => {
        if (name !== town) select(name)
      }}
    >
      <title>{name}</title>
    </path>
  ))
})
const Coverage = memo(function Coverage({
  areas,
  providers,
  order,
}: Pick<NonNullable<Props['water']>, 'areas' | 'providers'> & {
  order: string[]
}) {
  return (
    areas && (
      <g clipPath="url(#zoneClip)" pointerEvents="none">
        {providers.map((name) => (
          <path
            key={name}
            fill={providerColor(order, name)}
            d={path(areas[name])}
          />
        ))}
      </g>
    )
  )
})
function bounds(points: Coord[]) {
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1])
  const l = Math.min(...xs),
    r = Math.max(...xs),
    t = Math.min(...ys),
    b = Math.max(...ys)
  return {
    center: [(l + r) / 2, (t + b) / 2] as Coord,
    width: r - l,
    height: b - t,
  }
}
export function ZoneMap({ geo, town, select, point, water, river }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [[w, h], resize] = useState([0, 0])
  const [rivers, setRivers] = useState<Rivers>()
  const [view, move] = useState<{ center: Coord; zoom: number }>()
  useEffect(() => {
    const obs = new ResizeObserver(([entry]) =>
      resize([entry.contentRect.width, entry.contentRect.height]),
    )
    obs.observe(ref.current!)
    return () => obs.disconnect()
  }, [])
  const showRivers = Boolean(river)
  useEffect(() => {
    if (showRivers)
      layer<Rivers>('rios')
        .then(setRivers)
        .catch(() => setRivers([]))
  }, [showRivers])
  const zone = geo.zones[town]
  const fit = bounds(
    (river ? river.markers.map((m) => m.point) : zone.polygons.flat(2)).map(
      local,
    ),
  )
  const base = Math.max(
    0,
    Math.min(
      (w - 80) / Math.max(1, fit.width),
      (h - 80) / Math.max(1, fit.height),
    ),
  )
  const zoom = view?.zoom ?? 1
  const scale = base * zoom
  const center = view?.center ?? fit.center
  const left = w / 2 - center[0] * scale,
    top = h / 2 - center[1] * scale
  function project(p: Coord): Coord {
    const [x, y] = local(p)
    return [left + x * scale, top + y * scale]
  }
  const visible = (p: Coord) => {
    const [x, y] = project(p)
    return x >= 20 && x <= w - 20 && y >= 20 && y <= h - 20
  }
  function focusPoint(marker: Marker, group: Marker[]) {
    if (marker.id !== 'home' && marker.id !== 'dam') river?.pick(marker.id)
    const [x, y] = project(marker.point)
    // Choose a zoom that separates the selected point from its neighbours.
    let next = zoom * 2
    while (
      next < 128 &&
      group.some((other) => {
        if (other === marker) return false
        const [a, b] = project(other.point)
        return (Math.hypot(a - x, b - y) * next) / zoom < 60
      })
    )
      next *= 2
    move({ center: local(marker.point), zoom: Math.min(128, next) })
  }
  const groups = groupMarkers(
    river?.markers.filter((m) => visible(m.point)) ?? [],
    project,
  )
  const occupied = groups.map((g) => ({ x: g.x, y: g.y, width: 46 }))
  if (water && point) {
    const [x, y] = project(point)
    occupied.push({ x, y, width: 42 })
  }
  const gauge = river?.gauge
  const selected = river?.markers.find((m) => m.id === gauge)?.point
  // Only a station change should recenter the map. Panning must stay free.
  const revealStation = useEffectEvent(() => {
    if (selected && !visible(selected)) move(undefined)
  })
  useEffect(() => {
    revealStation()
  }, [gauge])
  const names = Object.keys(geo.zones).filter((n) => n !== town)
  const drag = useRef<{ x: number; y: number; center: Coord; moved: boolean }>(
    null,
  )
  return (
    <figure className="zoneFigure">
      {water?.areas && !point && (
        <p className="serviceKey">Cada color identifica una empresa de agua.</p>
      )}
      <div
        className="zoneMap"
        ref={ref}
        style={{ touchAction: zoom > 1 ? 'none' : 'pan-y' }}
        onPointerDown={(e) => {
          if (
            !scale ||
            e.button !== 0 ||
            (e.target as Element).closest('button')
          )
            return
          drag.current = { x: e.clientX, y: e.clientY, center, moved: false }
        }}
        onPointerMove={(e) => {
          const start = drag.current
          if (!start || !e.buttons) return
          const dx = e.clientX - start.x,
            dy = e.clientY - start.y
          if (!start.moved && Math.hypot(dx, dy) < 6) return
          start.moved = true
          e.currentTarget.setPointerCapture(e.pointerId)
          move({
            center: [
              start.center[0] - dx / scale,
              start.center[1] - dy / scale,
            ],
            zoom,
          })
        }}
        onPointerCancel={() => (drag.current = null)}
        onPointerUp={() => (drag.current = null)}
      >
        {scale > 0 && (
          <svg
            width="100%"
            height="100%"
            onClick={(event) => {
              if (
                !water ||
                !scale ||
                !(event.target as Element).classList.contains('currentTown')
              )
                return
              const rect = event.currentTarget.getBoundingClientRect()
              water.locate([
                (event.clientX - rect.left - left) / scale / 8350 - 70,
                -(event.clientY - rect.top - top) / scale / 10000 - 33,
              ])
            }}
            role="img"
            aria-label={
              (water
                ? 'Territorios de servicio en '
                : 'Estaciones y tranque más cercano a ') + town
            }
          >
            <g
              transform={`translate(${left} ${top}) scale(${scale})`}
              fillRule="evenodd"
            >
              <defs>
                <clipPath id="zoneClip">
                  <path clipRule="evenodd" d={path(zone.polygons)} />
                </clipPath>
              </defs>
              <Boundaries geo={geo} town={town} select={select} />
              {water && (
                <Coverage
                  areas={water.areas}
                  providers={water.providers}
                  order={zone.providers}
                />
              )}
              <path d={path(zone.polygons)} className="townOutline" />
              {rivers?.map((r, i) => (
                <path key={i} d={line(r.points)} className="waterway" />
              ))}
            </g>
            {names.map((name) => {
              const [x, y] = project(geo.zones[name].center)
              const width = name.length * 7 + 18
              if (
                x < width / 2 ||
                x > w - width / 2 ||
                y < 16 ||
                y > h - 16 ||
                occupied.some(
                  (o) =>
                    Math.abs(o.x - x) < (o.width + width) / 2 &&
                    Math.abs(o.y - y) < 34,
                )
              )
                return null
              occupied.push({ x, y, width })
              return (
                <text key={name} x={x} y={y}>
                  {name}
                </text>
              )
            })}
          </svg>
        )}
        {water && point && visible(point) && (
          <span
            className="pointMark"
            style={{ left: project(point)[0], top: project(point)[1] }}
          />
        )}
        {groups.map(({ x, y, markers }) => {
          const [first] = markers
          const multi = markers.length > 1
          const active = markers.some((m) => m.id === river?.gauge)
          const label = markers.map((m) => m.name).join(', ')
          const marker = (
            <button
              type="button"
              className={
                'mapMarker ' +
                (multi
                  ? 'cluster'
                  : first.id === 'home'
                    ? 'home'
                    : first.id === 'dam'
                      ? 'dam'
                      : 'stationDot') +
                (active ? ' active' : '')
              }
              style={{ left: x, top: y }}
              title={label}
              aria-label={
                multi
                  ? `Ver ${markers.length} puntos agrupados: ${label}`
                  : label
              }
              onClick={() => {
                if (!multi && first.id !== 'home' && first.id !== 'dam')
                  river?.pick(first.id)
              }}
            >
              {multi ? (
                markers.length
              ) : first.id === 'dam' ? (
                <Triangle />
              ) : first.id === 'home' ? (
                <LocateFixed />
              ) : null}
            </button>
          )
          return (
            <Popover key={markers.map((m) => m.id).join('-')}>
              <PopoverTrigger asChild>{marker}</PopoverTrigger>
              <PopoverContent
                className="zonePopup"
                aria-label="Puntos del mapa"
              >
                {markers.map((m) => (
                  <Popup.Close asChild key={m.id}>
                    <button onClick={() => focusPoint(m, markers)}>
                      {m.name}
                      <Plus size={15} />
                    </button>
                  </Popup.Close>
                ))}
              </PopoverContent>
            </Popover>
          )
        })}
      </div>
      <figcaption>
        <div className="mapLegend">
          {river ? (
            <>
              <span>
                <LocateFixed />
                {town}
              </span>
              <span>
                <i className="stationKey" aria-hidden="true" /> Estación
              </span>
              <span>
                <Triangle /> Tranque
              </span>
            </>
          ) : point ? (
            <span>
              <i className="pointMark" />
              {water?.providers.join(' · ') || 'Sin sanitaria identificada'}
            </span>
          ) : (
            <span>
              <i className="outlineKey" />
              Elige un punto en {town}
            </span>
          )}
        </div>
        <div className="mapTools">
          <Button
            variant="outline"
            size="icon"
            aria-label="Alejar"
            disabled={zoom <= 0.5}
            onClick={() => move({ center, zoom: zoom / 2 })}
          >
            <Minus />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Acercar"
            disabled={zoom >= 128}
            onClick={() =>
              move({
                center: !view && point && water ? local(point) : center,
                zoom: zoom * 2,
              })
            }
          >
            <Plus />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Restablecer mapa"
            disabled={!view}
            onClick={() => move(undefined)}
          >
            <LocateFixed />
          </Button>
        </div>
      </figcaption>
      {groups.some((g) => g.markers.length > 1) && (
        <p className="clusterHint">
          Selecciona un número para ver los puntos agrupados.
        </p>
      )}
      {rivers && !rivers.length && (
        <p role="status">No se cargó el trazado de los ríos.</p>
      )}
      <div className="mapCredits">
        <a href={comunas}>Límites · MINVU</a>
        {river && (
          <>
            {' '}
            · <a href={osm}>Ríos © OpenStreetMap</a>
          </>
        )}
      </div>
    </figure>
  )
}
