import { SectionArt } from '@/components/TopicArt'
import { useLayoutEffect, useRef, useState } from 'react'
import {
  RiGovernmentFill as Landmark,
  RiGraduationCapFill as University,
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
import { insightPath } from '@/datos/model'
import maipo from '@/explorer/data/maipo-2026-12-20.json'
import report from '../../public/data/reporte-mapocho.json'
import { Pages } from '@/Pages'
import { visit, newsPath } from '@/navigation'
import { date } from '@/data'
import { categories, newsPageSize, paginate } from '@/newsPages'
import { slug, type RiverRecord } from '@/rios/model'
import { useTarget } from '@/search/target'
import type { NewsPage } from '@/reports'

const dates = new Intl.DateTimeFormat('es-CL', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

function PageOptions({ ranges }: Pick<NewsPage, 'ranges'>) {
  return ranges.map(([from, to], i) => {
    const range = dates.formatRange(new Date(from), new Date(to))
    return (
      <SelectItem key={i} value={String(i + 1)}>
        Página {i + 1} · {range.replaceAll('.', '').replaceAll(' de ', ' ')}
      </SelectItem>
    )
  })
}

function NewsIndex({ news, river }: { news: NewsPage; river?: string }) {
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
          onValueChange={(n) => visit(newsPath(filter, Number(n), river))}
          onOpenChange={setOpen}
        >
          <SelectTrigger aria-label={page + ' · Ir a página por fecha'}>
            <SelectValue>{page}</SelectValue>
          </SelectTrigger>
          <SelectContent position="popper" align="end" className="newsOptions">
            {open && <PageOptions ranges={news.ranges} />}
          </SelectContent>
        </Select>
      )}
    </div>
  )
}

export default function News({
  news: edition,
  rivers,
  search,
}: {
  news?: NewsPage
  rivers?: RiverRecord
  search?: string
}) {
  const selected = new URLSearchParams(search).get('noticia')
  useTarget(selected ? 'noticia-' + selected : undefined)
  const river = rivers?.current
  const articles = rivers?.news ?? []
  const filters = river
    ? ['Todas', ...new Set(articles.map((a) => a.tipo))]
    : categories
  const review = articles
    .map((a) => a.consulta)
    .sort()
    .at(-1)
  const news = river
    ? paginate(
        new URLSearchParams(search),
        articles.map((a) => [
          a.fecha,
          a.tipo,
          a.fuente,
          a.titulo,
          a.texto,
          a.url,
        ]),
        review ?? '',
        filters,
      )
    : edition
  if (!news) throw Error('Faltan las noticias de la edición')
  const { editionDate, filter, current, pages, rows } = news
  return (
    <>
      <section
        className={
          river ? 'station sectionIntro regionalIntro' : 'station sectionIntro'
        }
      >
        <div className="illustratedIntro">
          <SectionArt name="noticias" />
          {river ? (
            <>
              <div className="eyebrow">Noticias</div>
              <h1>{river.nombre}</h1>
            </>
          ) : (
            <h2>Noticias</h2>
          )}
          {editionDate && (
            <p>
              Edición del{' '}
              <time dateTime={editionDate}>{date(editionDate)}</time>
            </p>
          )}
          <p>
            {river
              ? 'Las notas se ordenan por fecha de publicación. Cada una enlaza a su fuente.'
              : 'Búsqueda asistida por IA y verificación en las fuentes enlazadas.'}
          </p>
        </div>
      </section>
      <Tabs
        value={filter}
        activationMode="manual"
        onValueChange={(t) => visit(newsPath(t, 1, river?.id))}
        className="newsTabs"
      >
        <TabsList aria-label="Tipo de fuente" variant="line">
          {filters.map((t) => (
            <TabsTrigger key={t} value={t}>
              {t}
            </TabsTrigger>
          ))}
        </TabsList>
        {filters.map((t) => (
          <TabsContent key={t} value={t}>
            <NewsIndex news={news} river={river?.id} />
            {!rows.length && (
              <p>Aún no hay noticias verificadas para esta selección.</p>
            )}
            <div className="articles feed" key={current}>
              {rows.map(([publishedOn, kind, source, title, body, href]) => {
                const Icon =
                  kind === 'Oficial'
                    ? Landmark
                    : kind === 'Empresa'
                      ? Building2
                      : kind === 'Universidad'
                        ? University
                        : Newspaper
                return (
                  <Card key={href} id={'noticia-' + slug(title)} tabIndex={-1}>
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
                      {(href === maipo.dga ||
                        href === maipo.report + '#page=3') && (
                        <div>
                          <a className="link" href={insightPath('cobre-maipo')}>
                            Comparar el cobre en M3
                          </a>
                        </div>
                      )}
                      {href === maipo.clarification && (
                        <div>
                          <a
                            className="link"
                            href="/mediciones?estudio=cuncumen"
                          >
                            Ver el pozo antes del tratamiento
                          </a>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )
              })}
            </div>
            <Pages
              current={current}
              total={pages}
              href={(n) => newsPath(filter, n, river?.id)}
              label="Páginas de noticias"
            />
          </TabsContent>
        ))}
      </Tabs>
    </>
  )
}
