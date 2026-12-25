import {
  useEffect,
  useImperativeHandle,
  useState,
  type MouseEvent,
  type Ref,
  type RefObject,
} from 'react'
import {
  RiAddLine,
  RiRestartLine,
  RiPauseFill,
  RiPlayFill,
  RiSubtractLine,
} from '@remixicon/react'
import { visit, type ViewChange } from '@/navigation'
import { sectionPath, type RiverOption } from '../model'
import regions from '../regiones.json'
import terrain from '../relieve.json'
import {
  course,
  labels,
  maxZoom,
  minZoom,
  project,
  ruler,
  scale,
  type Label,
  type Point,
} from './camera'
import { reduced, restoreMapFocus, useCamera } from './useCamera'

export type MapControls = {
  locate: (id: string) => void
  enter: (
    id: string,
    title: HTMLElement | null,
    signal: AbortSignal,
  ) => ViewChange | undefined
}

type Props = {
  ref: Ref<MapControls>
  items: (RiverOption & { region: string })[]
  active: string
  region: string
  covered: string[]
  select: (region: string) => void
  highlight: (id: string) => void
  enter: (event: MouseEvent, id: string) => void
  reset: () => void
}

function useFlow(node: RefObject<HTMLElement | null>) {
  const [visible, setVisible] = useState(false)
  const [paused, pause] = useState(false)
  useEffect(() => {
    let onScreen = false
    const update = () => setVisible(onScreen && !document.hidden)
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
      update()
    })
    observer.observe(node.current!)
    document.addEventListener('visibilitychange', update)
    return () => {
      document.removeEventListener('visibilitychange', update)
      observer.disconnect()
    }
  }, [node])
  return { flowing: visible && !paused, paused, pause }
}

function Relief({ x, y, k }: Point & { k: number }) {
  const detailed =
    k > 3.2 &&
    Object.entries(terrain).find(
      ([name, area]) =>
        name !== 'chile' &&
        x >= area.x &&
        x <= area.x + area.width &&
        y >= area.y &&
        y <= area.y + area.height,
    )
  return (
    <g className="atlasRelief">
      <image
        {...terrain.chile}
        href="/geo/relieve-chile.webp"
        preserveAspectRatio="none"
      />
      {detailed && (
        <image
          key={detailed[0]}
          {...detailed[1]}
          href={'/geo/relieve-' + detailed[0] + '.webp'}
          preserveAspectRatio="none"
        />
      )}
    </g>
  )
}

function Stream({ id, k }: { id: string; k: number }) {
  const line = course(id)
  if (!line) return null
  const [x, y, angle] = line.arrow
  const [l, t, r, b] = line.bounds
  const href = '#course-' + id
  return (
    <>
      <use href={href} className="atlasGlow" />
      <use href={href} className="atlasBed" />
      <use href={href} className="atlasWater" />
      <use href={href} className="atlasTrail" />
      <use href={href} className="atlasFlow" />
      {Math.hypot(r - l, b - t) * k > 36 && (
        <g
          className="atlasArrow"
          transform={`translate(${x} ${y}) rotate(${angle}) scale(${1 / k})`}
        >
          <path d="M-3 -4L2 0L-3 4" stroke="var(--panel)" strokeWidth={4.5} />
          <path d="M-3 -4L2 0L-3 4" stroke="currentColor" strokeWidth={2.5} />
        </g>
      )}
    </>
  )
}

// En el mapa general algunos afluentes miden apenas dos píxeles. La lupa
// usa el mismo trazado y sentido, sin mover el enlace bajo el puntero.
function Detail({
  id,
  tags,
  width,
  k,
}: {
  id: string
  tags: Label[]
  width: number
  k: number
}) {
  const [north, central] = tags.filter((t) => t.left)
  if (!north || !central) return null
  const diameter = Math.min(168, width * 0.39, central.y - north.y - 56)
  if (diameter < 85) return null
  const position = { left: width * 0.22, top: (north.y + central.y) / 2 }
  const river = course(id)
  if (!river)
    return (
      <span aria-hidden className="atlasPacific" style={position}>
        Océano Pacífico
      </span>
    )
  const [l, t, r, b] = river.bounds
  const x = (l + r) / 2,
    y = (t + b) / 2
  const detail = (0.77 * diameter) / Math.hypot(r - l, b - t)
  return (
    <div
      className="atlasDetail"
      key={id}
      aria-hidden
      style={{ ...position, width: diameter }}
    >
      <svg viewBox={`0 0 ${diameter} ${diameter}`} className="atlasStreams">
        <g
          transform={`translate(${diameter / 2} ${diameter / 2}) scale(${detail}) translate(${-x} ${-y})`}
        >
          <Relief x={x} y={y} k={detail} />
          <g data-active="true">
            <Stream id={id} k={detail} />
          </g>
        </g>
      </svg>
      <span>×{Math.round(detail / k)}</span>
    </div>
  )
}

export function RiverMap({
  ref,
  items,
  active,
  region,
  covered,
  select,
  highlight,
  enter,
  reset,
}: Props) {
  const ids = items.map((item) => item.id)
  const {
    viewport,
    size,
    view,
    zoom,
    center,
    depart,
    reset: restore,
    dragging,
    events,
  } = useCamera(region, ids, reset)
  const { flowing, paused, pause } = useFlow(viewport)
  const [opening, open] = useState('')
  const target = items.find((item) => item.id === opening)
  const current = target ?? items.find((item) => item.id === active)
  const tags = labels(ids, size, view)
  const origin = project(size, view, { x: 0, y: 0 })
  const k = scale(size, view)
  const bar = ruler(k, view.y)
  const zone = current && course(current.id)

  function cancel() {
    visit(location.pathname + location.search)
    restoreMapFocus()
  }
  useEffect(() => {
    if (!opening) return
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') cancel()
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [opening])

  useImperativeHandle(ref, () => ({
    locate: (id) => {
      void center(id)
    },
    enter(id, title, signal) {
      const fly = depart(id, !!title, signal)
      if (fly) {
        open(id)
        signal.addEventListener('abort', () => open(''), { once: true })
      } else if (!title || !document.startViewTransition || reduced()) return
      const photo = new Image()
      if (id === 'mapocho') {
        photo.sizes = '(max-width: 849px) 100vw, 57vw'
        photo.srcset =
          '/photos/mapocho-680.webp 680w, /photos/mapocho.webp 1159w'
      } else photo.src = '/photos/' + id + '.jpg'
      return async (render) => {
        await fly
        if (signal.aborted) return
        if (!document.startViewTransition || reduced() || document.hidden) {
          render()
          return
        }
        const html = document.documentElement
        // Desde una fila con el mapa fuera de pantalla, el nombre viaja
        // directamente al encabezado sin rebobinar el desplazamiento.
        if (!fly && title) title.dataset.atlasOrigin = ''
        html.dataset.atlasTransition = id
        const clear = () => {
          if (title) delete title.dataset.atlasOrigin
          if (html.dataset.atlasTransition === id)
            delete html.dataset.atlasTransition
        }
        const change = document.startViewTransition(render)
        void change.finished.then(clear, clear)
        await change.updateCallbackDone
      }
    },
  }))

  function link(id: string) {
    return {
      href: sectionPath(id),
      onClick: (e: MouseEvent) => enter(e, id),
      onPointerEnter: () => {
        if (!dragging) highlight(id)
      },
      onPointerLeave: () => highlight(''),
    }
  }

  // El área amplia facilita el toque. Por encima de los trazos pintados,
  // el eje de cada cauce tiene prioridad cuando dos ríos se juntan.
  function hitLines(width: number) {
    return ids.map((id) => (
      <a {...link(id)} tabIndex={-1} key={id}>
        <use href={'#course-' + id} className="atlasHit" strokeWidth={width} />
      </a>
    ))
  }

  return (
    <figure className="country" data-opening={!!target}>
      <div
        className="atlasViewport"
        ref={viewport}
        role="region"
        tabIndex={0}
        aria-label="Mapa interactivo de ríos de Chile"
        aria-describedby="atlasHelp atlasKeys"
        data-dragging={dragging}
        data-flowing={flowing}
        data-zoomed={view.zoom > 1.01}
        style={{ touchAction: view.zoom > 1.01 ? 'none' : 'pan-y' }}
        {...events}
      >
        <svg
          className="atlasMap"
          width="100%"
          height="100%"
          viewBox={`0 0 ${size.width} ${size.height}`}
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="atlas-light">
              <stop stopColor="var(--highlight)" stopOpacity=".6" />
              <stop offset="1" stopColor="var(--highlight)" stopOpacity="0" />
            </radialGradient>
            {ids.map((id) => (
              <path
                key={id}
                id={'course-' + id}
                d={course(id)?.d}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </defs>
          <g transform={`translate(${origin.x} ${origin.y}) scale(${k})`}>
            <Relief x={view.x} y={view.y} k={k} />
            {Object.entries(regions).map(([name, d]) => (
              <path
                key={name}
                d={d}
                className="atlasRegion"
                vectorEffect="non-scaling-stroke"
                data-covered={covered.includes(name)}
                data-current={name === (current?.region ?? region)}
                onClick={
                  covered.includes(name)
                    ? () => select(name === region ? '' : name)
                    : undefined
                }
              >
                <title>{name}</title>
              </path>
            ))}
            {zone && (
              <ellipse
                key={current?.id}
                className="atlasLight"
                pointerEvents="none"
                fill="url(#atlas-light)"
                cx={(zone.bounds[0] + zone.bounds[2]) / 2}
                cy={(zone.bounds[1] + zone.bounds[3]) / 2}
                rx={(zone.bounds[2] - zone.bounds[0]) * 0.65 + 34 / k}
                ry={(zone.bounds[3] - zone.bounds[1]) * 0.65 + 28 / k}
              />
            )}
            <g className="atlasStreams">
              {hitLines(15)}
              {ids.map((id) => (
                <a
                  {...link(id)}
                  tabIndex={-1}
                  key={id}
                  data-stream={id}
                  data-active={id === current?.id}
                >
                  <Stream id={id} k={k} />
                </a>
              ))}
              {hitLines(1)}
            </g>
          </g>
          <g className="atlasLines">
            {tags.map(({ id, pin, x, y, left }) => (
              <a
                {...link(id)}
                key={id}
                tabIndex={-1}
                data-active={id === current?.id}
              >
                <path
                  d={
                    `M${pin.x} ${pin.y} ` +
                    ((left ? pin.x - x : x - pin.x) < 22
                      ? `L${x + (left ? -28 : 28)} ${y}`
                      : `L${x + (left ? 9 : -9)} ${y} H${x}`)
                  }
                />
                <circle cx={pin.x} cy={pin.y} r="4" />
              </a>
            ))}
          </g>
        </svg>
        {!target && !region && view.zoom <= 1.01 && !dragging && (
          <Detail id={active} tags={tags} width={size.width} k={k} />
        )}
        <div className="atlasLabels">
          {tags.map(({ id, x, y, left }) => (
            <a
              {...link(id)}
              className="atlasTag"
              key={id}
              data-label={id}
              style={{
                left: (x / size.width) * 100 + '%',
                top: (y / size.height) * 100 + '%',
              }}
              data-left={left}
              data-active={current?.id === id}
              draggable="false"
              onFocus={() => highlight(id)}
              onBlur={() => highlight('')}
            >
              <span>{items.find((item) => item.id === id)!.nombre}</span>
            </a>
          ))}
        </div>
        <div className="atlasNorth" aria-hidden="true">
          N
          <svg viewBox="0 0 24 30" width="22" height="28">
            <path d="M12 1L2 28L12 22L22 28Z" fill="currentColor" />
            <path d="M12 5L19.5 24.7L12 20Z" fill="var(--panel)" />
          </svg>
        </div>
        <div className="atlasRuler" aria-hidden="true">
          <span style={{ width: bar.width }} />
          {bar.km} km
        </div>
        <div className="atlasTools">
          <button
            aria-label="Acercar mapa"
            title="Acercar"
            disabled={view.zoom >= maxZoom}
            onClick={() => zoom(2)}
          >
            <RiAddLine aria-hidden />
          </button>
          <button
            aria-label="Alejar mapa"
            title="Alejar"
            disabled={view.zoom <= minZoom}
            onClick={() => zoom(0.5)}
          >
            <RiSubtractLine aria-hidden />
          </button>
          <button
            aria-label="Restablecer mapa"
            title="Restablecer mapa"
            onClick={restore}
          >
            <RiRestartLine aria-hidden />
          </button>
        </div>
        <button className="atlasPause" onClick={() => pause(!paused)}>
          {paused ? <RiPlayFill aria-hidden /> : <RiPauseFill aria-hidden />}
          {paused ? 'Reanudar flujo' : 'Pausar flujo'}
        </button>
        {target && (
          <div className="atlasArrival" role="status">
            <strong>{target.nombre}</strong>
            <button onClick={cancel}>Cancelar</button>
          </div>
        )}
      </div>
      <figcaption>
        <span id="atlasHelp">
          El mapa muestra hacia dónde corre el agua. No indica el caudal ni la
          calidad del agua.
        </span>
        <span className="sr-only" id="atlasKeys">
          Usa las flechas para moverte, más y menos para cambiar el zoom e
          Inicio para volver a la vista inicial.
        </span>
        <span className="atlasCredit">
          <a href="https://www.openstreetmap.org/copyright">
            © colaboradores de OpenStreetMap
          </a>{' '}
          · <a href="/fuentes">Fuentes del mapa</a>
        </span>
      </figcaption>
    </figure>
  )
}
