import { useEffect, useRef, type ReactNode } from 'react'
import { RiArrowDownSLine } from '@remixicon/react'
import { visit } from '@/navigation'
import { findingPath, type View } from './informe'

export type Selection = { id: string; view?: View }

// Una vista explícita abre también el nivel superior del análisis.
// La URL permite volver desde cada gráfico al apartado que lo explica.
export function Section({
  selection,
  name,
  label,
  children,
  className = '',
}: {
  selection: Selection
  name: View
  label: string
  children: ReactNode
  className?: string
}) {
  const { id, view } = selection
  const root = name === 'analisis'
  const open = root ? !!view : view === name
  const anchor = useRef<HTMLElement>(null)
  useEffect(() => {
    if (view !== name) return
    const frame = requestAnimationFrame(() => {
      const title = anchor.current
      if (!title || !title.closest('details')?.open) return
      // Si ya se eligió otro control, no quitarle el foco al volver con Atrás.
      const active = document.activeElement
      if (active && active !== title && !active.matches('body, main')) return
      title.focus({ preventScroll: true })
      title.scrollIntoView({ block: 'start', behavior: 'instant' })
    })
    return () => cancelAnimationFrame(frame)
  }, [id, view, name])
  return (
    <details
      className={root ? 'broncesFold' : ('broncesPart ' + className).trim()}
      open={open}
    >
      <summary
        ref={anchor}
        onClick={(event) => {
          event.preventDefault()
          visit(findingPath(id, open ? (root ? undefined : 'analisis') : name))
        }}
      >
        {label} <RiArrowDownSLine aria-hidden />
      </summary>
      {children}
    </details>
  )
}
