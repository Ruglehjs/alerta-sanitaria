import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type RefObject,
} from 'react'
import {
  RiAddLine,
  RiSubtractLine,
  RiRestartLine,
  RiCompass3Line,
} from '@remixicon/react'
import type { Coord } from '@/geo'
import { clamp, type Sector } from './geografia'
import { createWorld, whenVisible, type Frame, type World } from './motor'
import { labels, type Stop } from './tramos'
import { Poster } from './Poster'
import { regionalFrame, travel } from './camara'

type Status = 'loading' | 'ready' | 'static'
type Props = {
  river: string
  stop: Stop
  free: boolean
  water: boolean
  incident: boolean
  second: boolean
  otherHigh: boolean
  progress: RefObject<number>
  paint: RefObject<() => void>
  onSector: (sector: Sector) => void
  onReady: (status: Status) => void
  onPin: (nearby: boolean, event: React.MouseEvent<HTMLButtonElement>) => void
}

const start = { rotation: 0, pitch: 0, zoom: 1 }
export function Landscape({
  river,
  stop,
  free,
  water,
  incident,
  second,
  otherHigh,
  progress,
  paint,
  onSector,
  onReady,
  onPin,
}: Props) {
  const home = river === 'mapocho'
  const canvas = useRef<HTMLCanvasElement>(null)
  const caption = useRef<HTMLDivElement>(null)
  const world = useRef<World | null>(null)
  const redraw = useRef<() => void>(() => {})
  const project = useRef<(f: Frame) => void>(() => {})
  const manual = useRef({ ...start })
  const drag = useRef<{
    x: number
    y: number
    pointer: number
    angle: number
    tilt: number
  } | null>(null)
  const [status, setStatus] = useState<Status>('loading')
  const [turn, setTurn] = useState(false)
  const [imageError, failImage] = useState('')
  const markers = home ? labels(stop) : []
  const ready = status === 'ready'

  const reset = useCallback(() => {
    manual.current = { ...start }
    setTurn(false)
    redraw.current()
  }, [])
  useLayoutEffect(() => {
    reset()
  }, [stop.id, reset, free])

  useLayoutEffect(() => {
    const el = canvas.current!
    const stage = el.closest('section')!
    const stories = stage.querySelector<HTMLElement>('.tourStory')
    const toolbar = stage.querySelector<HTMLElement>('.tourTop')
    const floor = stage.querySelector<HTMLElement>('.tourFloor')
    const tools = stage.querySelector<HTMLElement>('.worldTools')
    const freeHelp = stage.querySelector<HTMLElement>('.tourFree')
    let viewArea = {
      left: 0,
      top: 0,
      bottom: 0,
      width: 0,
      stacked: false,
      short: false,
    }
    function measure() {
      const { width, height, top, left } = el.getBoundingClientRect()
      const stacked =
        (width < 760 && innerHeight >= width / 1.2) ||
        (width <= 960 && innerHeight >= width)
      const short = width >= 480 && width <= 760 && innerHeight <= 450
      const start = (toolbar?.getBoundingClientRect().bottom ?? top) - top + 8
      const lower = (stacked ? (stories ?? freeHelp) : floor) ?? floor
      const bottom =
        (lower?.getBoundingClientRect().top ?? top + height) - top - 10
      const edge =
        !stacked && stories
          ? stories.getBoundingClientRect().right - left + 6
          : 8
      viewArea = { left: edge, width, top: start, bottom, stacked, short }
    }
    function draw() {
      const map = world.current
      const el = canvas.current
      if (!map || !el) return
      const width = el.clientWidth
      const height = el.clientHeight
      const { stacked, short, top, bottom } = viewArea
      const position = progress.current
      const view = home
        ? travel(position)
        : regionalFrame(river, map.sector, position)
      const move = manual.current
      view.bearing += move.rotation
      view.pitch = clamp(view.pitch + move.pitch, free && home ? 38 : 29, 86)
      const aspect = width / Math.max(1, height)
      // Al intercambiar los textos puede cambiar el espacio disponible.
      // A mitad del vuelo el encuadre es independiente del bloque de texto.
      const d = Math.abs(position - Math.round(position))
      const hold = clamp((0.46 - d) / 0.39, 0, 1)
      const weight = home && !free ? hold * hold * (3 - 2 * hold) : 1
      const clearance = (bottom - top) * weight + (1 - weight) * height * 0.42
      const compact = Math.max(
        0.69 / aspect,
        (height * 0.42) / Math.max(clearance, 90),
      )
      const distance = stacked || short ? clamp(compact, 1, 1.75) : 1
      view.distance *= distance / move.zoom
      // Reservar el centro del mapa para la obra aun si el texto o la
      // barra de navegación dejan poco alto en un teléfono pequeño.
      const tailings =
        home && stacked && !free && stop.id === 'perez-caldera' && height < 560
      if (tailings) view.distance *= 1 + 0.1 * weight
      const junctionMargin = height < 500 ? -6 : height < 630 ? -12 : -20
      const margin = tailings
        ? 0
        : stop.id === 'bronces'
          ? 16
          : stop.id === 'neutralizacion'
            ? junctionMargin
            : 10
      const focus =
        Math.min(height * 0.4, (top + bottom) / 2 + margin) * weight +
        height * 0.3 * (1 - weight)
      const offset: Coord = short
        ? [0.52, -0.02]
        : free
          ? [0, 0]
          : stacked
            ? [0, 1 - (2 * focus) / height]
            : [0.31, 0.02]
      // Ambas estaciones deben conservar una zona de toque independiente
      // incluso en la unión de los esteros y en pantallas de muy poco alto.
      if (home && !free && stop.id === 'yerba-loca') {
        const fit = weight
        const tiny = stacked ? clamp((500 - height) / 45, 0, 1) : 0
        const factor = Math.min(1, height / 684) * (1 - 0.12 * tiny)
        view.distance *= 1 + fit * (factor - 1)
        offset[1] += fit * (short ? 0.19 : stacked ? 0.065 + 0.05 * tiny : 0)
      }
      map.draw(view, offset, water, incident ? stop.id : '')
    }
    project.current = ({ camera, region, detail, streams }) => {
      const node = caption.current
      const surface = canvas.current
      if (!node || !surface) return
      const { width: w, top: ceiling, bottom, left: edge } = viewArea
      surface.dataset.detail = String(detail)
      surface.dataset.streams = String(streams)
      const bearing =
        (Math.atan2(-camera.right[1], camera.right[0]) * 180) / Math.PI
      node.style.setProperty('--bearing', -bearing + 'deg')
      const boxes: number[][] = []
      if (tools?.childElementCount) {
        const rect = tools.getBoundingClientRect()
        const parent = surface.getBoundingClientRect()
        boxes.push([
          rect.left - parent.left,
          rect.top - parent.top,
          rect.width,
          rect.height,
        ])
      }
      // Reservar primero el espacio de la selección si el usuario gira la vista.
      const order = markers.map((marker, index) => ({ marker, index }))
      if (second) order.reverse()
      order.forEach(({ marker, index }) => {
        const target = node.children[index] as HTMLElement
        const { x, y, depth } = camera.project(region.point(marker.point))
        const half = target.offsetWidth / 2
        const top = y - half,
          left = x - half
        const clipped =
          depth < 0.15 ||
          top < ceiling ||
          y + half > bottom ||
          left < edge ||
          x + half > w - 8 ||
          boxes.some(
            ([a, b, width, height]) =>
              left < a + width &&
              x + half > a &&
              top < b + height &&
              y + half > b,
          )
        target.dataset.below = String(y < ceiling + 54)
        target.style.visibility = clipped ? 'hidden' : 'visible'
        target.style.transform =
          'translate3d(' + Math.round(x) + 'px,' + Math.round(y) + 'px,0)'
        target.style.setProperty(
          '--label-shift',
          clamp(x, Math.min(w / 2, 120), Math.max(w / 2, w - 120)) - x + 'px',
        )
        if (!clipped)
          boxes.push([left, top, target.offsetWidth, target.offsetHeight])
      })
    }
    redraw.current = draw
    paint.current = draw
    const observer = new ResizeObserver(() => {
      measure()
      draw()
    })
    for (const node of [el, stories, toolbar, floor])
      if (node) observer.observe(node)
    measure()
    draw()
    return () => {
      observer.disconnect()
      paint.current = () => {}
      redraw.current = () => {}
    }
  })

  useEffect(() => {
    const el = canvas.current!
    const controller = new AbortController()
    let timeout: number | undefined
    let reveal = 0
    let loaded = false
    let measured = false
    function state(value: Status) {
      setStatus(value)
      onReady(value)
    }
    function fallback() {
      if (controller.signal.aborted) return
      clearTimeout(timeout)
      controller.abort()
      world.current?.dispose()
      world.current = null
      cancelAnimationFrame(reveal)
      setStatus('static')
      if (loaded) onReady('static')
    }
    function lost(event: Event) {
      event.preventDefault()
      fallback()
    }
    state('loading')
    el.addEventListener('webglcontextlost', lost)
    const visible = whenVisible(el, (active) => {
      if (!active || controller.signal.aborted) return
      visible.disconnect()
      timeout = window.setTimeout(fallback, 20000)
      createWorld(
        el,
        river,
        (info) => {
          if (info.missing) return fallback()
          project.current(info)
          if (!measured || loaded || reveal || !info.detail || !info.streams)
            return
          // Dejar que el navegador componga el primer fotograma con su
          // encuadre definitivo antes de descubrir la escena.
          reveal = requestAnimationFrame(() => {
            reveal = 0
            if (el.dataset.detail !== 'true' || el.dataset.streams !== 'true')
              return
            loaded = true
            clearTimeout(timeout)
            state('ready')
          })
        },
        controller.signal,
        home ? travel(progress.current).center : undefined,
      )
        .then(async (engine) => {
          if (controller.signal.aborted) return engine.dispose()
          world.current = engine
          onSector(engine.sector)
          await document.fonts.ready
          if (controller.signal.aborted) return
          measured = true
          redraw.current()
        })
        .catch(fallback)
    })
    return () => {
      visible.disconnect()
      cancelAnimationFrame(reveal)
      clearTimeout(timeout)
      controller.abort()
      el.removeEventListener('webglcontextlost', lost)
      world.current?.dispose()
      world.current = null
    }
  }, [river, home, progress, onReady, onSector])

  function change(rotation = 0, pitch = 0, zoom = 1) {
    const old = manual.current
    manual.current = {
      rotation: old.rotation + rotation,
      pitch: clamp(old.pitch + pitch, -16, 48),
      zoom: clamp(old.zoom * zoom, 0.65, 2.1),
    }
    setTurn(true)
    redraw.current()
  }
  useEffect(() => {
    if (!free || !ready) return
    const active = canvas.current?.closest('section')
    function key(event: KeyboardEvent) {
      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.defaultPrevented ||
        event.target instanceof HTMLSelectElement ||
        event.target instanceof HTMLInputElement
      )
        return
      switch (event.key) {
        case 'ArrowRight':
          change(10)
          break
        case 'ArrowLeft':
          change(-10)
          break
        case 'ArrowDown':
          change(0, 5)
          break
        case 'ArrowUp':
          change(0, -5)
          break
        case '+':
        case '=':
          change(0, 0, 1.28)
          break
        case '-':
          change(0, 0, 1 / 1.28)
          break
        case '0':
          reset()
          break
        default:
          return
      }
      event.preventDefault()
    }
    active?.addEventListener('keydown', key)
    return () => active?.removeEventListener('keydown', key)
  }, [free, ready, reset])
  function begin(event: PointerEvent<HTMLCanvasElement>) {
    if (!ready || event.button !== 0 || !event.isPrimary) return
    const { rotation, pitch } = manual.current
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      pointer: event.pointerId,
      angle: rotation,
      tilt: pitch,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  function move(event: PointerEvent<HTMLCanvasElement>) {
    const initial = drag.current
    if (!initial || initial.pointer !== event.pointerId) return
    const dx = event.clientX - initial.x,
      dy = event.clientY - initial.y
    if (Math.abs(dx) < 3 && Math.abs(dy) < 3) return
    const desired = initial.angle - (dx * 160) / event.currentTarget.clientWidth
    const tilt = initial.tilt + (free ? dy * 0.18 : 0)
    change(desired - manual.current.rotation, tilt - manual.current.pitch)
  }
  const image = home ? stop.id : river
  const missing = imageError === image
  return (
    <div className="landscape" data-state={status}>
      {status === 'static' && (
        <Poster
          name={image}
          key={image}
          failed={missing}
          onError={() => failImage(image)}
          onReady={onReady}
          second={second}
          otherHigh={otherHigh}
        />
      )}
      <canvas
        ref={canvas}
        aria-hidden="true"
        onPointerDown={begin}
        onPointerMove={move}
        onLostPointerCapture={() => {
          drag.current = null
        }}
      />
      <div className="terrainTags" ref={caption}>
        {markers.map(({ label }, i) => (
          <button
            key={i}
            className="terrainPin"
            type="button"
            data-high={i !== Number(second) && otherHigh}
            aria-pressed={
              stop.id === 'yerba-loca' ? i === Number(second) : undefined
            }
            aria-label={label}
            onClick={(event) => onPin(i === 1, event)}
          >
            <span>{label}</span>
          </button>
        ))}
        {ready && (
          <div className="worldTools">
            {free && (
              <>
                <button
                  type="button"
                  title="Acercar"
                  aria-label="Acercar"
                  onClick={() => change(0, 0, 1.28)}
                >
                  <RiAddLine />
                </button>
                <button
                  type="button"
                  title="Alejar"
                  aria-label="Alejar"
                  onClick={() => change(0, 0, 1 / 1.28)}
                >
                  <RiSubtractLine />
                </button>
              </>
            )}
            {(turn || free) && (
              <button
                type="button"
                title="Restablecer vista"
                aria-label="Restablecer vista"
                onClick={reset}
              >
                <RiRestartLine />
              </button>
            )}
            {free && (
              <button
                type="button"
                title="Orientar al norte"
                aria-label="Orientar al norte"
                onClick={() => {
                  const angle = parseFloat(
                    caption.current!.style.getPropertyValue('--bearing'),
                  )
                  change(angle)
                }}
              >
                <RiCompass3Line className="north" />
              </button>
            )}
          </div>
        )}
      </div>
      {status === 'static' && (
        <span className="sr-only" role="status">
          {missing
            ? 'No se pudo cargar el mapa.'
            : 'Vista fija con el trazado de los cauces.'}
        </span>
      )}
    </div>
  )
}
