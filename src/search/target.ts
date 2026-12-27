import { useEffect } from 'react'

// Las búsquedas pueden abrir un elemento que queda debajo de la introducción.
export function useTarget(id?: string) {
  useEffect(() => {
    if (!id) return
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(id)
      target?.focus({ preventScroll: true })
      target?.scrollIntoView({ block: 'start', behavior: 'instant' })
    })
    return () => cancelAnimationFrame(frame)
  }, [id])
}
