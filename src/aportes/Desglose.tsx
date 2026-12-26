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
  return (
    <Disclosure
      label={label}
      open={open}
      selected={view === name}
      href={findingPath(id, open ? (root ? undefined : 'analisis') : name)}
      className={root ? 'broncesFold' : ('broncesPart ' + className).trim()}
    >
      {children}
    </Disclosure>
  )
}

export function Disclosure({
  label,
  open,
  selected = open,
  href,
  className = 'broncesFold',
  children,
}: {
  label: string
  open: boolean
  selected?: boolean
  href: string
  className?: string
  children: ReactNode
}) {
  const anchor = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!selected) return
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
  }, [href, selected])
  return (
    <details className={className} open={open}>
      <summary
        ref={anchor}
        onClick={(event) => {
          event.preventDefault()
          visit(href)
        }}
      >
        {label} <RiArrowDownSLine aria-hidden />
      </summary>
      {children}
    </details>
  )
}
