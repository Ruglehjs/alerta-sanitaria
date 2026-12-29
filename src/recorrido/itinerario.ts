import { useLayoutEffect, useRef, useState } from 'react'
import { clamp } from './geografia'
import { stops } from './tramos'
import { rest } from './camara'

const hash = '#recorrido/'
const branchHash = hash + 'yerba-loca/yl-asf'
export const fragment = (i: number, second = false) =>
  second && stops[i].id === 'yerba-loca' ? branchHash : hash + stops[i].id
const resultAnchor = '#resultado-rio'
const last = stops.length - 1
const reducedMotion = '(prefers-reduced-motion: reduce)'

function where() {
  const value =
    location.hash === branchHash ? hash + 'yerba-loca' : location.hash
  return stops.findIndex(({ id }) => value === hash + id)
}

function dimensions(track: HTMLElement, stage: HTMLElement) {
  const header =
    document.querySelector<HTMLElement>('header.siteHeader')?.offsetHeight ?? 0
  return {
    top: window.scrollY + track.getBoundingClientRect().top - header,
    step: Math.max(1, (track.offsetHeight - stage.offsetHeight) / last),
    height: stage.offsetHeight,
  }
}

export function useItinerary(long: boolean, station: string, search = '') {
  const track = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLElement>(null)
  const paint = useRef<() => void>(() => {})
  const progress = useRef(0)
  const [current, setCurrent] = useState(0)
  const [tributary, selectRiver] = useState(false)
  function chooseRiver(near: boolean) {
    selectRiver(near)
    history.replaceState(
      history.state,
      '',
      location.pathname + location.search + fragment(current, near),
    )
  }
  useLayoutEffect(() => {
    const path = track.current
    const scene = stage.current
    if (!path || !scene) return
    const reduced = matchMedia(reducedMotion)
    let geometry = dimensions(path, scene)
    let animation = 0
    let position = -1
    let previous = 0
    let onRoute = true
    let handoff = -1
    const target = document.getElementById('resultado-rio')

    // La cámara no termina el viaje por su cuenta. Mover cuatro píxeles
    // después de una pausa desplaza lo mismo que en mitad de un gesto.
    function draw(value: number) {
      if (long && Math.abs(value - Math.round(value)) <= rest)
        value = Math.round(value)
      if (value === progress.current) return
      progress.current = value
      paint.current()
    }
    function update(sync = false) {
      animation = 0
      if (scene!.hasAttribute('data-leaving')) return
      const { top, step, height } = geometry
      const offset = scrollY - top
      const n = long ? clamp(offset / step, 0, last) : 0
      const i = Math.round(n)
      onRoute = long && offset >= -2 && offset <= last * step + 2
      const exit = offset - (long ? last * step : 0)
      const fraction = reduced.matches ? 1 : clamp(exit / height, 0, 1)
      if (fraction !== handoff) {
        handoff = fraction
        target?.style.setProperty('--arrival', String(fraction))
        scene!.style.setProperty(
          '--exit',
          String(reduced.matches ? 0 : fraction),
        )
      }
      // El enlace compartido y el atajo no pasan por las paradas intermedias.
      // Conservar el encuadre y no pedir las mallas del último tramo a ciegas.
      if (exit >= height - 1) return
      const returning = location.hash === resultAnchor && onRoute && !sync
      if (i !== position || returning || sync) {
        if (
          position >= 0 &&
          !sync &&
          onRoute &&
          (!location.hash || location.hash.startsWith(hash) || returning)
        ) {
          history.replaceState(
            history.state,
            '',
            location.pathname + location.search + (i ? fragment(i) : ''),
          )
        }
        position = i
        setCurrent(i)
        selectRiver(location.hash === branchHash)
      }
      if (!long) {
        draw(reduced.matches ? 0 : clamp(offset / height, 0, 1))
        return
      }
      previous = n
      scene!.style.setProperty('--progress', String((n + 1) / stops.length))
      draw(reduced.matches ? i : n)
    }
    function schedule() {
      if (!animation) animation = requestAnimationFrame(() => update())
    }
    function resize() {
      const next = dimensions(path!, scene!)
      const changed =
        Math.abs(next.step - geometry.step) > 0.1 ||
        geometry.height !== next.height
      geometry = next
      if (changed && onRoute && long) {
        window.scrollTo({
          top: geometry.top + previous * geometry.step,
          behavior: 'instant',
        })
      } else if (changed && location.hash === resultAnchor) {
        document
          .getElementById('resultado-rio')
          ?.scrollIntoView({ behavior: 'instant' })
      }
      schedule()
    }
    function restore(event?: Event) {
      const i = where()
      if ((long && i >= 0) || !location.hash) {
        window.scrollTo({
          top: geometry.top + Math.max(0, i) * geometry.step,
          behavior: 'instant',
        })
        const fromData = document.activeElement?.closest('#resultado-rio')
        if (
          (event && fromData) ||
          (event && document.activeElement === document.body)
        ) {
          scene!
            .querySelector<HTMLElement>('select,.choosePlace')
            ?.focus({ preventScroll: true })
        }
      } else if (location.hash === resultAnchor) {
        document
          .getElementById('resultado-rio')
          ?.scrollIntoView({ behavior: 'instant' })
      }
      update(true)
    }
    // Al recargar sin ancla algunos navegadores recuperan los píxeles del
    // último gesto, incluso entre dos paradas. Abrir en el origen del viaje
    // sin alterar la lectura, los enlaces ni la posición guardada con Atrás.
    const entry = performance.getEntriesByType('navigation')[0] as
      PerformanceNavigationTiming | undefined
    const inside =
      scrollY > geometry.top && scrollY < geometry.top + last * geometry.step
    if (location.hash || (long && inside && entry?.type !== 'back_forward'))
      restore()
    else update(true)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', resize)
    window.addEventListener('hashchange', restore)
    reduced.addEventListener('change', schedule)
    return () => {
      target?.style.removeProperty('--arrival')
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', resize)
      window.removeEventListener('hashchange', restore)
      reduced.removeEventListener('change', schedule)
      cancelAnimationFrame(animation)
    }
  }, [long])

  // Un enlace a una lectura concreta debe abrir directamente esa medición.
  useLayoutEffect(() => {
    if (location.hash) return
    const params = new URLSearchParams(search)
    if (station !== 'RM-LA' || params.has('lectura') || params.has('metal')) {
      document
        .getElementById('resultado-rio')
        ?.scrollIntoView({ behavior: 'instant' })
    }
  }, [station, search])

  function jump(index: number) {
    if (!track.current || !stage.current) return
    const i = clamp(index, 0, last)
    const { top, step } = dimensions(track.current, stage.current)
    const move =
      Math.abs(i - current) === 1 && !matchMedia(reducedMotion).matches
    history.replaceState(
      history.state,
      '',
      location.pathname + location.search + (i ? fragment(i) : ''),
    )
    window.scrollTo({
      top: top + step * i,
      behavior: move ? 'smooth' : 'instant',
    })
  }
  return {
    track,
    stage,
    paint,
    progress,
    current,
    jump,
    tributary,
    chooseRiver,
  }
}
