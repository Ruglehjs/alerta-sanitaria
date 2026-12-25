import { useLayoutEffect, useRef } from 'react'
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'

// A lo sumo siete posiciones, incluso cuando el archivo tiene cientos de páginas.
function pageLinks(current: number, total: number) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  if (current <= 4) return [1, 2, 3, 4, 5, null, total]
  if (current >= total - 3)
    return [1, null, total - 4, total - 3, total - 2, total - 1, total]
  return [1, null, current - 1, current, current + 1, null, total]
}

export function Pages({
  current,
  total,
  href,
  change,
  label,
}: {
  current: number
  total: number
  href?: (n: number) => string
  change?: (n: number) => void
  label: string
}) {
  const nav = useRef<HTMLElement>(null)
  const activated = useRef<Element | null>(null)
  useLayoutEffect(() => {
    // Al llegar a un extremo se retira «Anterior» o «Siguiente».
    // Si la persona ya movió el foco, respetamos su nueva posición.
    const link = activated.current
    activated.current = null
    if (link && !link.isConnected && document.activeElement === document.body)
      nav.current
        ?.querySelector<HTMLAnchorElement>('a[aria-current="page"]')
        ?.focus()
  }, [current, total])
  if (total < 2) return null
  const start = Math.max(1, Math.min(total - 2, current - 1))
  function link(n: number) {
    return {
      href: href?.(n) ?? '#historial',
      onClick: change
        ? (event: React.MouseEvent) => {
            event.preventDefault()
            change(n)
          }
        : undefined,
    }
  }
  return (
    <Pagination
      ref={nav}
      className="pager"
      aria-label={label}
      onClickCapture={(event) => {
        const active = document.activeElement
        activated.current = event.currentTarget.contains(active) ? active : null
      }}
    >
      <PaginationContent>
        {current > 1 && (
          <PaginationItem>
            <PaginationPrevious {...link(current - 1)} rel={href && 'prev'} />
          </PaginationItem>
        )}
        {pageLinks(current, total).map((n, i) => (
          <PaginationItem
            key={n ?? 'gap-' + i}
            className={
              n && n >= start && n < start + 3 ? undefined : 'pagerExtra'
            }
          >
            {n === null ? (
              <PaginationEllipsis />
            ) : (
              <PaginationLink
                {...link(n)}
                isActive={n === current}
                aria-label={'Página ' + n}
              >
                {n}
              </PaginationLink>
            )}
          </PaginationItem>
        ))}
        {current < total && (
          <PaginationItem>
            <PaginationNext {...link(current + 1)} rel={href && 'next'} />
          </PaginationItem>
        )}
      </PaginationContent>
    </Pagination>
  )
}
