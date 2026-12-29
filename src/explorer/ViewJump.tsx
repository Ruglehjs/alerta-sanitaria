import { useEffect, useRef, useState } from 'react'
import { RiArrowUpLine } from '@remixicon/react'
import type { Model } from './model'

const labels = {
  grafico: 'Ver gráfico',
  comparar: 'Ver comparación',
  tabla: 'Ver tabla',
}

// Cambiar la vista mantiene la posición de los controles. Solo un salto
// explícito lleva el foco al contenido que quedó sobre la cabecera fija.
export function ViewJump({ model }: { model: Model }) {
  const { view } = model.state
  const button = useRef<HTMLButtonElement>(null)
  const [above, setAbove] = useState(false)

  useEffect(() => {
    const panel = button.current?.closest('.explorer')
    const heading = panel?.querySelector(
      view === 'tabla' ? '.ex-table > .ex-split' : '.ex-graph > .ex-head',
    )
    if (!heading) return
    const height =
      document.querySelector('header.siteHeader')?.clientHeight ?? 0
    const observer = new IntersectionObserver(
      ([entry]) => setAbove(entry.boundingClientRect.bottom <= height),
      { rootMargin: `-${height}px 0px 0px` },
    )
    observer.observe(heading)
    return () => observer.disconnect()
  }, [view])

  function jump() {
    const panel = button.current
      ?.closest('.explorer')
      ?.querySelector(view === 'tabla' ? '.ex-table' : '.ex-graph')
    if (!panel) return
    const target = panel.querySelector<HTMLElement>(
      '.ex-scroll, .ex-head select, [tabindex="0"]',
    )
    target?.focus({ preventScroll: true })
    panel.scrollIntoView({ block: 'start', behavior: 'instant' })
  }

  return (
    <button
      ref={button}
      type="button"
      className="ex-link ex-viewJump"
      hidden={!above}
      onClick={jump}
    >
      {labels[view]} <RiArrowUpLine aria-hidden />
    </button>
  )
}
