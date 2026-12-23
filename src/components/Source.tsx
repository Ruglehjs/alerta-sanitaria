import { RiArrowRightUpLine as ArrowUpRight } from '@remixicon/react'
import { Button } from '@/components/ui/button'

export function Source({
  href,
  children,
}: {
  href: string
  children: React.ReactNode
}) {
  return (
    <Button asChild variant="link" className="sourceLink">
      <a href={href} target="_blank" rel="noreferrer">
        {children}
        <ArrowUpRight />
      </a>
    </Button>
  )
}
