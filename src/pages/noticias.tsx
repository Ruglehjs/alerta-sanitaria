import { useLayoutEffect, useRef, useState } from 'react'
import {
  RiGovernmentFill as Landmark,
  RiBuilding4Fill as Building2,
  RiNewspaperFill as Newspaper,
} from '@remixicon/react'
import { Card, CardTitle, CardHeader, CardContent } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'
import { Source } from '@/components/Source'
import { ReportDetails } from '@/components/MapochoReport'
import report from '../../public/data/reporte-mapocho.json'
import { Pages } from '@/Pages'
import { visit, newsPath } from '@/navigation'
import { date } from '@/data'
import { categories, newsPageSize, newsRows, type NewsPage } from '@/reports'

const dates = new Intl.DateTimeFormat('es-CL', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

function PageOptions({ filter }: { filter: string }) {
  const rows = newsRows(filter)
  const pages = Math.ceil(rows.length / newsPageSize)
  return Array.from({ length: pages }, (_, i) => {
    const start = i * newsPageSize
    const end = Math.min(start + newsPageSize, rows.length) - 1
    const range = dates.formatRange(
      new Date(rows[end][0]),
      new Date(rows[start][0]),
    )
    return (
      <SelectItem key={i} value={String(i + 1)}>
        Página {i + 1} · {range.replaceAll('.', '').replaceAll(' de ', ' ')}
      </SelectItem>
    )
  })
}

function NewsIndex({ news }: { news: NewsPage }) {
  const { current, pages, filter, total, rows } = news
  const [open, setOpen] = useState(false)
  const previous = useRef(current)
  const summary = useRef<HTMLParagraphElement>(null)
  const start = (current - 1) * newsPageSize
  const page = 'Página ' + current + ' de ' + pages

  useLayoutEffect(() => {
    if (previous.current === current) return
    previous.current = current
    // Desde el pie, volver a la primera noticia sin perder de vista los filtros.
    const target = summary.current!
    if (target.getBoundingClientRect().top < 0) {
      target.focus({ preventScroll: true })
      target.scrollIntoView({ block: 'start', behavior: 'instant' })
    }
  }, [current])

  return (
    <div className="newsIndex">
      <p
        ref={summary}
        className="newsCount"
        tabIndex={-1}
        role="status"
        aria-atomic="true"
      >
        {pages > 1 && (
          <>
            <strong>
              {start + 1}–{start + rows.length}
            </strong>{' '}
            de{' '}
          </>
        )}
        {total}
        <span className={pages > 1 ? 'max-[380px]:sr-only' : undefined}>
          {total === 1 ? ' publicación' : ' publicaciones'}
        </span>
        {pages > 1 && <span className="sr-only"> · {page}</span>}
      </p>
      {pages > 1 && (
        <Select
          value={String(current)}
          onValueChange={(n) => visit(newsPath(filter, Number(n)))}
          onOpenChange={setOpen}
        >
          <SelectTrigger aria-label={page + ' · Ir a página por fecha'}>
            <SelectValue>{page}</SelectValue>
          </SelectTrigger>
          <SelectContent position="popper" align="end" className="newsOptions">
            {open && <PageOptions filter={filter} />}
          </SelectContent>
        </Select>
      )}
    </div>
  )
}

export default function News({ news }: { news?: NewsPage }) {
  if (!news) throw Error('Faltan las noticias de la edición')
  const { editionDate, filter, current, pages, rows } = news
  return (
    <>
      <section className="station sectionIntro">
        <div>
          <h2>Noticias</h2>
          <p>
            Edición del <time dateTime={editionDate}>{date(editionDate)}</time>
          </p>
          <p>
            Búsqueda asistida por IA y verificación en las fuentes enlazadas.
          </p>
        </div>
      </section>
      <Tabs
        value={filter}
        activationMode="manual"
        onValueChange={(t) => visit(newsPath(t))}
        className="newsTabs"
      >
        <TabsList aria-label="Tipo de fuente" variant="line">
          {categories.map((t) => (
            <TabsTrigger key={t} value={t}>
              {t}
            </TabsTrigger>
          ))}
        </TabsList>
        {categories.map((t) => (
          <TabsContent key={t} value={t}>
            <NewsIndex news={news} />
            <div className="articles feed" key={current}>
              {rows.map(([publishedOn, kind, source, title, body, href]) => {
                const Icon =
                  kind === 'Oficial'
                    ? Landmark
                    : kind === 'Empresa'
                      ? Building2
                      : Newspaper
                return (
                  <Card key={href}>
                    <CardHeader>
                      <div className="meta">
                        <Icon />
                        {kind} ·{' '}
                        <time dateTime={publishedOn}>{date(publishedOn)}</time>
                      </div>
                      <CardTitle>
                        <h3>{title}</h3>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {href === report.url ? (
                        <ReportDetails status={body} />
                      ) : (
                        <p>{body}</p>
                      )}
                      <Source href={href}>{source}</Source>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
            <Pages
              current={current}
              total={pages}
              href={(n) => newsPath(filter, n)}
              label="Páginas de noticias"
            />
          </TabsContent>
        ))}
      </Tabs>
    </>
  )
}
