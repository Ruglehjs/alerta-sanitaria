import { useMemo } from 'react'
import { Repository } from './Repository'
import { Header } from './components/Header'
import { RiverHero } from './components/RiverHero'
import { useSnapshot } from './useSnapshot'
import { route, links, type Initial, type PageComponent } from './navigation'
import { Clock3, CircleAlert, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { date, hour, health, ficha } from './data'
import { riverReport } from './riverReport'
import './index.css'

function Loading() {
  return (
    <div role="status" aria-label="Cargando información">
      <Skeleton className="h-10 mb-4 w-2/3" />
      <div className="dashboard">
        {[1, 2].map((i) => (
          <Card className="panel gap-5" key={i}>
            <Skeleton className="w-1/2 h-6" />
            <Skeleton className="w-1/3 h-10" />
            <Skeleton className="w-full h-56" />
          </Card>
        ))}
      </div>
    </div>
  )
}

export function App({
  initial,
  Page,
}: {
  initial: Initial
  Page: PageComponent
}) {
  const { page, station } = route(initial.path)
  const { data, error, mounted, clock } = useSnapshot(initial, page)
  const pending = data && clock - Date.parse(data.checkedAt) > 12 * 3600000
  const report = useMemo(
    () => (page === 'rio' ? riverReport(station, data) : undefined),
    [page, station, data],
  )
  const content = (
    <Page
      data={data ?? { batches: [], checkedAt: '' }}
      clock={clock}
      station={station}
      news={initial.news}
    />
  )
  return (
    <>
      <a
        className="skip"
        href="#contenido"
        onClick={(e) => {
          e.preventDefault()
          document.querySelector('main')?.focus()
        }}
      >
        Saltar al contenido
      </a>
      <Header page={page} report={report} />
      <main
        className={page === 'rio' ? 'riverPage' : 'sectionPage'}
        id="contenido"
        tabIndex={-1}
      >
        {report ? (
          <RiverHero report={report} loading={!data && !error} />
        ) : (
          <h1 className="sr-only">
            {links.find((l) => l[0] === page)?.[1]} · Río Mapocho
          </h1>
        )}
        <div className="wrap">
          {page !== 'rio' && pending && (
            <Alert className="mt-4" role="note">
              <Clock3 />
              <AlertTitle>Revisión pendiente</AlertTitle>
              <AlertDescription>
                <p>
                  Última consulta guardada de SNIFA el {date(data.checkedAt)} a
                  las {hour(data.checkedAt)} h. Puede haber nuevos informes en
                  el{' '}
                  <a
                    className="link"
                    href={ficha}
                    target="_blank"
                    rel="noreferrer"
                  >
                    expediente
                  </a>
                  .
                </p>
              </AlertDescription>
            </Alert>
          )}
          {page !== 'contacto' && (
            <Alert className="alert" role="note">
              <CircleAlert />
              <AlertTitle>
                Alerta sanitaria en la Región Metropolitana
              </AlertTitle>
              <AlertDescription>Minsal · 19 dic 2026</AlertDescription>
              <Button variant="link" asChild>
                <a href={health} target="_blank" rel="noreferrer">
                  Ver comunicado <ExternalLink />
                </a>
              </Button>
            </Alert>
          )}
          {page === 'rio' && data && (
            <div className="review" role="note">
              <Clock3 size={15} />
              <p>
                {pending && <strong>Revisión pendiente · </strong>}
                Última consulta a SNIFA el {date(data.checkedAt)} a las{' '}
                {hour(data.checkedAt)} h.{' '}
                {pending && 'Puede haber nuevos informes. '}
                <a href={ficha} target="_blank" rel="noreferrer">
                  Ver expediente <ExternalLink size={13} />
                </a>
              </p>
            </div>
          )}

          {page === 'zona' && !mounted ? (
            <Loading />
          ) : page !== 'rio' && page !== 'fuentes' ? (
            content
          ) : error ? (
            <Alert className="my-8">
              <AlertTitle>No pudimos cargar las mediciones.</AlertTitle>
              <AlertDescription>
                <Button onClick={() => location.reload()}>Reintentar</Button>
                <a className="link" href={ficha}>
                  Abrir SNIFA
                </a>
              </AlertDescription>
            </Alert>
          ) : !data ? (
            <Loading />
          ) : (
            <div className="enter" key={page}>
              {content}
            </div>
          )}
          {page === 'zona' && !mounted && (
            <section className="sectionIntro">
              <h2>¿Qué sanitaria abastece mi comuna?</h2>
              <p>
                El mapa muestra los territorios de las empresas de agua potable
                en las 52 comunas de la Región Metropolitana. Para identificar
                tu sanitaria, busca tu dirección y confirma el nombre en tu
                boleta. La cercanía a un tranque no indica de dónde viene el
                agua de tu llave. Consulta los{' '}
                <a className="link" href="/potable">
                  controles de la red de agua potable
                </a>
                .
              </p>
            </section>
          )}
        </div>
      </main>
      <footer className="wrap">
        <Separator />
        <div>
          <span>
            Alerta Sanitaria · Proyecto ciudadano independiente · Hora de
            Santiago, Chile
          </span>
          <div className="footerLinks">
            <a
              href="https://www.instagram.com/elrulodev/"
              target="_blank"
              rel="noreferrer"
            >
              Un proyecto de <b>@elrulodev</b>
            </a>
            <Repository compact />
          </div>
        </div>
      </footer>
    </>
  )
}
