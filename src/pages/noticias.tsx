import {
  RiGovernmentFill as Landmark,
  RiBuilding4Fill as Building2,
  RiNewspaperFill as Newspaper,
} from '@remixicon/react'
import { Card, CardTitle, CardHeader, CardContent } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Source } from '@/components/Source'
import { ReportDetails } from '@/components/MapochoReport'
import report from '../../public/data/reporte-mapocho.json'
import { Pages } from '@/Pages'
import { visit, newsPath } from '@/navigation'
import { date } from '@/data'
import type { NewsPage } from '@/reports'

export default function News({ news }: { news?: NewsPage }) {
  if (!news) throw Error('Faltan las noticias de la edición')
  const { editionDate, filter, current, pages, total, rows } = news
  const tabs = ['Todas', 'Oficial', 'Prensa', 'Empresa']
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
          {tabs.map((t) => (
            <TabsTrigger key={t} value={t}>
              {t}
            </TabsTrigger>
          ))}
        </TabsList>
        {tabs.map((t) => (
          <TabsContent key={t} value={t}>
            <p className="newsCount">
              {total} {total === 1 ? 'publicación' : 'publicaciones'} · Página{' '}
              {current} de {pages}
            </p>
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
