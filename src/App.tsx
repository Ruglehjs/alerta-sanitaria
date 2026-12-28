import { useMemo } from 'react'
import { Repository } from './Repository'
import { Header } from './components/Header'
import { Chat } from './search/Chat'
import { RiverHero } from './components/RiverHero'
import { useSnapshot } from './useSnapshot'
import {
  route,
  riverSelection,
  riverContext,
  scopedPath,
  links,
  type Initial,
  type PageComponent,
} from './navigation'
import { RiMegaphoneFill, RiTimeFill as Clock3 } from '@remixicon/react'
import { Button } from '@/components/ui/button'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { date, hour, ficha } from './data'
import { alertDecree } from './sources'
import { riverReport } from './riverReport'
import { sampleId } from './rios/model'
import { isInvestigation } from './aportes/informe'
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
  const { page } = route(initial.path)
  const { id, section } = riverContext(initial)
  const regionalCover =
    initial.rivers?.current && initial.rivers.section === 'rio'
  const chosen = new URLSearchParams(initial.search).get('lectura')
  const reading =
    chosen &&
    initial.rivers?.cover?.some(({ sample }) => sampleId(sample) === chosen)
      ? chosen
      : undefined
  const options = initial.options ?? [{ id: 'mapocho', nombre: 'Río Mapocho' }]
  const river = options.find((o) => o.id === id)!
  const { data, error, mounted, clock } = useSnapshot(initial, page)
  const { station, metal } = mounted
    ? riverSelection(initial.path, location.search)
    : (initial.selection ?? riverSelection(initial.path, ''))
  const pending = data && clock - Date.parse(data.checkedAt) > 12 * 3600000
  const report = useMemo(
    () => (page === 'rio' ? riverReport(station, data, metal) : undefined),
    [page, station, data, metal],
  )
  const content = (
    <Page
      key={
        page === 'rios' || isInvestigation(initial.path) ? initial.path : page
      }
      path={initial.path}
      river={river}
      data={data ?? { batches: [], checkedAt: '' }}
      findings={initial.findings}
      insights={initial.insights}
      clock={clock}
      station={station}
      metal={metal}
      news={initial.news}
      search={initial.search}
      explorer={initial.explorer}
      rivers={initial.rivers}
      timeline={initial.timeline}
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
      <Header
        page={section}
        station={station}
        metal={metal}
        river={id}
        options={options}
        reading={reading}
      />
      <main
        className={
          page === 'rio' || regionalCover ? 'riverPage' : 'sectionPage'
        }
        id="contenido"
        data-ready={mounted}
        tabIndex={-1}
      >
        {page === 'rios' ||
        page === 'datos-importantes' ||
        isInvestigation(initial.path) ? null : report ? (
          <RiverHero report={report} loading={!data && !error} />
        ) : !['mediciones', 'alimentos', 'potable'].includes(page) ||
          (page === 'mediciones' && !data) ? (
          <h1 className="sr-only">
            {links.find((l) => l[0] === page)?.[1]} · {river.nombre}
          </h1>
        ) : null}
        {id === 'mapocho' &&
          page !== 'contacto' &&
          page !== 'rios' &&
          page !== 'datos-importantes' && (
            <aside className="bullet">
              <a
                className="wrap"
                href={alertDecree}
                target="_blank"
                rel="noreferrer"
              >
                <RiMegaphoneFill size={20} />
                <span>
                  <b>Alerta sanitaria en la Región Metropolitana</b>
                  <small>Decreto 100 · 22 dic 2026</small>
                </span>
                <strong>Ver decreto</strong>
              </a>
            </aside>
          )}
        <div className={regionalCover ? 'regionalLanding' : 'wrap'}>
          {page === 'zona' && river.id !== 'mapocho' && (
            <aside className="notice" aria-label="Cobertura de Mi comuna">
              <p>
                Este mapa cubre la red de agua potable de la Región
                Metropolitana. Para consultar el agua del {river.nombre},{' '}
                <a className="link" href={scopedPath(river.id, 'mediciones')}>
                  revisa las mediciones del río
                </a>
                .
              </p>
            </aside>
          )}
          {page === 'zona' && !mounted ? (
            <Loading />
          ) : !['rio', 'mediciones', 'fuentes'].includes(page) ? (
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
          {data && (page === 'rio' || (page === 'fuentes' && pending)) && (
            <div className="review" role="note">
              <Clock3 size={15} />
              <p>
                {pending && <strong>Revisión pendiente · </strong>}
                Última consulta a SNIFA el {date(data.checkedAt)} a las{' '}
                {hour(data.checkedAt)} h.{' '}
                {pending && 'Puede haber nuevos informes. '}
                <a href={ficha} target="_blank" rel="noreferrer">
                  Ver expediente
                </a>
                {page === 'rio' && (
                  <>
                    {' '}
                    · <a href="/fuentes">
                      Cómo verificamos las mediciones
                    </a> ·{' '}
                    <a href="/data/mediciones.csv" download>
                      Descargar CSV
                    </a>
                  </>
                )}
              </p>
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
            <a href={scopedPath(id, 'fuentes')}>Fuentes y metodología</a>
            <a href={scopedPath(id, 'contacto')}>Contacto</a>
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
      <Chat section={section} river={river.nombre} />
    </>
  )
}
