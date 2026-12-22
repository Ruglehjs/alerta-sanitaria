import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'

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
    <Pagination className="pager" aria-label={label}>
      <PaginationContent>
        {current > 1 && (
          <PaginationItem>
            <PaginationPrevious {...link(current - 1)} />
          </PaginationItem>
        )}
        {Array.from({ length: Math.min(total, 3) }, (_, i) => start + i).map(
          (n) => (
            <PaginationItem key={n}>
              <PaginationLink
                {...link(n)}
                isActive={n === current}
                aria-label={'Página ' + n}
              >
                {n}
              </PaginationLink>
            </PaginationItem>
          ),
        )}
        {current < total && (
          <PaginationItem>
            <PaginationNext {...link(current + 1)} />
          </PaginationItem>
        )}
      </PaginationContent>
    </Pagination>
  )
}
