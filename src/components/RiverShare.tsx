import { lazy, Suspense } from 'react'
import { RiShareFill as Share2 } from '@remixicon/react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import type { CoverReport } from '@/hero'

const ShareOptions = lazy(() => import('./RiverShareOptions'))

type Props = { report: CoverReport; path: string }

export function RiverShare({ report, path }: Props) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          className="share"
          aria-label="Compartir medición"
          disabled={!report.result}
        >
          <Share2 /> <span className="shareLabel">Compartir</span>{' '}
          <span>medición</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="shareSheet">
        <DialogTitle>Compartir medición</DialogTitle>
        <DialogDescription>
          {report.title + ' · ' + report.place} · {report.result?.date}
        </DialogDescription>
        <Suspense fallback={<p role="status">Preparando opciones…</p>}>
          <ShareOptions report={report} path={path} />
        </Suspense>
      </DialogContent>
    </Dialog>
  )
}
