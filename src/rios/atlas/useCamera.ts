import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react'
import {
  around,
  constrain,
  course,
  fit,
  interpolate,
  overview,
  passage,
  scale,
  type Camera,
  type Point,
  type Size,
} from './camera'

const initialSize = { width: 360, height: 510 }
const motion = { focus: 400, zoom: 250, open: 525, travel: 720 }
export const reduced = () =>
  matchMedia('(prefers-reduced-motion: reduce)').matches
type ReturnTo = { id: string; list: boolean; top: number }

export function restoreMapFocus() {
  const back: ReturnTo | undefined = history.state?.atlas?.back
  if (!back || !course(back.id)) return
  const frame = requestAnimationFrame(() => {
    const link = document.querySelector<HTMLElement>(
      back.list ? `[data-entry="${back.id}"]` : `[data-label="${back.id}"]`,
    )
    const target = link ?? document.querySelector<HTMLElement>('.atlasViewport')
    target?.focus({ preventScroll: true })
    window.scrollTo({ top: back.top, behavior: 'instant' })
  })
  return () => cancelAnimationFrame(frame)
}

function relative(node: HTMLElement, event: Point) {
  const rect = node.getBoundingClientRect()
  return { x: event.x - rect.left, y: event.y - rect.top }
}

function gesture(points: Map<number, Point>) {
  const [a, b] = points.values()
  return b
    ? {
        x: (a.x + b.x) / 2,
        y: (a.y + b.y) / 2,
        distance: Math.hypot(a.x - b.x, a.y - b.y),
      }
    : { ...a, distance: 0 }
}

export function useCamera(region: string, ids: string[], onReset: () => void) {
  const viewport = useRef<HTMLDivElement>(null)
  const [size, resize] = useState<Size>(initialSize)
  const [view, display] = useState(() =>
    region ? fit(initialSize, ids) : overview,
  )
  const camera = useRef(view)
  const cancel = useRef<() => void>(undefined)
  const departing = useRef(false)
  const pointers = useRef(new Map<number, Point>())
  const dragged = useRef(false)
  const [dragging, setDragging] = useState(false)

  function move(next: Camera) {
    camera.current = next
    display(next)
  }

  function fly(to: Camera, duration = motion.focus) {
    cancel.current?.()
    const from = camera.current
    if (
      reduced() ||
      document.hidden ||
      (from.x === to.x && from.y === to.y && from.zoom === to.zoom)
    ) {
      move(to)
      return Promise.resolve()
    }
    return new Promise<void>((resolve) => {
      const start = performance.now()
      const time = passage(from, to) ? motion.travel : duration
      function tick(now: number) {
        const t = Math.max(0, Math.min(1, (now - start) / time))
        if (t < 1) {
          move(interpolate(from, to, t * t * (3 - 2 * t)))
          frame = requestAnimationFrame(tick)
        } else {
          finish()
        }
      }
      let frame = requestAnimationFrame(tick)
      function finish() {
        move(to)
        cancel.current?.()
      }
      document.addEventListener('visibilitychange', finish)
      cancel.current = () => {
        cancelAnimationFrame(frame)
        document.removeEventListener('visibilitychange', finish)
        cancel.current = undefined
        resolve()
      }
    })
  }

  const frameRegion = useEffectEvent((first: boolean) => {
    const { clientWidth: width, clientHeight: height } = viewport.current!
    cancel.current?.()
    departing.current = false
    const saved = history.state?.atlas
    const initial = region ? fit({ width, height }, ids) : overview
    if (
      saved?.region === region &&
      [saved.view?.x, saved.view?.y, saved.view?.zoom].every(Number.isFinite)
    )
      move(constrain(saved.view))
    else if (first) move(initial)
    else void fly(initial)
  })
  const initialized = useRef(false)
  useLayoutEffect(() => {
    frameRegion(!initialized.current)
    initialized.current = true
    return restoreMapFocus()
  }, [region])

  const wheel = useEffectEvent((event: WheelEvent) => {
    const node = viewport.current!
    if (
      departing.current ||
      (!event.ctrlKey &&
        !event.metaKey &&
        !node.contains(document.activeElement))
    )
      return
    event.preventDefault()
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : 1)
    const factor = Math.exp(-delta * (event.ctrlKey ? 0.012 : 0.003))
    cancel.current?.()
    move(around(size, camera.current, factor, relative(node, event)))
  })

  useLayoutEffect(() => {
    const node = viewport.current!
    const sync = () =>
      resize({ width: node.clientWidth, height: node.clientHeight })
    sync()
    const obs = new ResizeObserver(sync)
    obs.observe(node)
    node.addEventListener('wheel', wheel, { passive: false })
    return () => {
      cancel.current?.()
      obs.disconnect()
      node.removeEventListener('wheel', wheel)
    }
  }, [])

  // Se guarda solo en la entrada de este mapa. Atrás no recorre cada gesto.
  const remember = useCallback(
    (back?: ReturnTo) => {
      if (!departing.current && /^\/rios\/?$/.test(location.pathname))
        history.replaceState(
          { ...history.state, atlas: { region, view: camera.current, back } },
          '',
        )
    },
    [region],
  )
  useEffect(() => {
    const timer = setTimeout(remember, 180)
    return () => clearTimeout(timer)
  }, [view, remember])

  function zoom(factor: number) {
    void fly(
      around(size, view, factor, { x: size.width / 2, y: size.height / 2 }),
      motion.zoom,
    )
  }
  function reset() {
    onReset()
    void fly(region ? fit(size, ids) : overview)
  }
  function center(id: string) {
    if (departing.current) return
    viewport.current?.focus({ preventScroll: true })
    viewport.current?.scrollIntoView({
      block: 'nearest',
      behavior: reduced() ? 'instant' : 'smooth',
    })
    return fly(fit(size, [id]))
  }
  function depart(id: string, list: boolean, signal: AbortSignal) {
    cancel.current?.()
    const previous = camera.current
    remember({ id, list, top: window.scrollY })
    departing.current = true
    signal.addEventListener(
      'abort',
      () => {
        cancel.current?.()
        departing.current = false
        move(previous)
      },
      { once: true },
    )
    const rect = viewport.current!.getBoundingClientRect()
    if (
      reduced() ||
      !course(id) ||
      (list &&
        (rect.bottom - rect.height / 2 < 100 ||
          rect.top + rect.height / 2 > window.innerHeight))
    )
      return
    return fly(fit(size, [id], true), motion.open)
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (
      departing.current ||
      e.target !== e.currentTarget ||
      e.altKey ||
      e.metaKey ||
      e.ctrlKey
    )
      return
    const step = 64 / scale(size, view)
    const actions: Record<string, () => void> = {
      ArrowLeft: () =>
        fly(constrain({ ...view, x: view.x - step }), motion.zoom),
      ArrowRight: () =>
        fly(constrain({ ...view, x: view.x + step }), motion.zoom),
      ArrowUp: () => fly(constrain({ ...view, y: view.y - step }), motion.zoom),
      ArrowDown: () =>
        fly(constrain({ ...view, y: view.y + step }), motion.zoom),
      '+': () => zoom(2),
      '=': () => zoom(2),
      '-': () => zoom(0.5),
      Home: reset,
    }
    if (!Object.hasOwn(actions, e.key)) return
    e.preventDefault()
    actions[e.key]()
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (departing.current || e.button !== 0) return
    if (!pointers.current.size) dragged.current = false
    if ((e.target as Element).closest('button')) return
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointers.current.size > 1) dragged.current = true
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const points = pointers.current
    const start = points.get(e.pointerId)
    if (!start) return
    if (
      !dragged.current &&
      Math.hypot(e.clientX - start.x, e.clientY - start.y) < 6
    )
      return
    cancel.current?.()
    dragged.current = true
    setDragging(true)
    e.currentTarget.setPointerCapture(e.pointerId)
    const before = gesture(points)
    points.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const after = gesture(points)
    const ratio =
      before.distance && after.distance ? after.distance / before.distance : 1
    const next = around(
      size,
      camera.current,
      ratio,
      relative(e.currentTarget, before),
    )
    const k = scale(size, next)
    move(
      constrain({
        x: next.x + (before.x - after.x) / k,
        y: next.y + (before.y - after.y) / k,
        zoom: next.zoom,
      }),
    )
  }
  function end(e: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(e.pointerId)
    if (!pointers.current.size) setDragging(false)
  }

  function onClickCapture(e: MouseEvent<HTMLDivElement>) {
    if (!dragged.current || e.detail === 0) return
    e.stopPropagation()
    e.preventDefault()
    dragged.current = false
  }

  return {
    viewport,
    size,
    view,
    zoom,
    reset,
    center,
    depart,
    dragging,
    events: {
      onKeyDown,
      onPointerDown,
      onPointerMove,
      onPointerUp: end,
      onPointerCancel: end,
      onClickCapture,
      onLostPointerCapture: (e: PointerEvent<HTMLDivElement>) => {
        if (e.target === e.currentTarget) end(e)
      },
      onPointerLeave: (e: PointerEvent<HTMLDivElement>) => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) end(e)
      },
    },
  }
}
