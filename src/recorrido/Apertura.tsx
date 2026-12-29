import { useLayoutEffect, useRef } from 'react'
import { RiBarChartLine } from '@remixicon/react'
import mark from '/gota.svg?raw'
import { Skip } from './Atajo'

// La portada y el visor comparten el mismo encuadre de espera. No se muestra
// la cámara fija de Blender antes de la cámara adaptada al teléfono.
export function Opening({ active = true }: { active?: boolean }) {
  const layer = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!active) return
    const stage = layer.current!.parentElement!
    // Evitar que el primer gesto pase varias paradas a ciegas. La barra,
    // los enlaces directos, el zoom y el acceso a las mediciones siguen libres.
    function hold(event: WheelEvent) {
      if (
        !event.ctrlKey &&
        !event.metaKey &&
        stage.getBoundingClientRect().top >= 0
      )
        event.preventDefault()
    }
    stage.addEventListener('wheel', hold, { passive: false })
    return () => {
      stage.removeEventListener('wheel', hold)
      if (stage.querySelector('.journeyJump:focus')) {
        requestAnimationFrame(() => {
          if (document.activeElement === document.body)
            document
              .querySelector<HTMLElement>('.journeyJump')
              ?.focus({ preventScroll: true })
        })
      }
    }
  }, [active])
  return (
    <div className="journeyOpening" role="status" ref={layer}>
      <div className="openingBrand">
        <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: mark }} />
        Preparando el recorrido
      </div>
    </div>
  )
}

export function JumpToData() {
  return (
    <Skip>
      <RiBarChartLine size={18} aria-hidden />
      Saltar a datos
    </Skip>
  )
}
