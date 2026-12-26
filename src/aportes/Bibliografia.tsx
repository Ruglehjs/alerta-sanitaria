import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  RiArrowDownSLine,
  RiArrowLeftLine,
  RiArrowRightLine,
  RiBookOpenLine,
  RiDownloadLine,
  RiShareFill,
} from '@remixicon/react'
import { date } from '@/data'
import { ImageActions } from '@/components/ImageActions'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { scopedPath, visit } from '@/navigation'
import {
  closingDate,
  downloadBibliography,
  fileDate,
  readBibliography,
  readingPath,
  readings,
  readingSummary,
  searchReadings,
  source,
  topics,
  type Panel,
  type Reading,
} from './referencias'
import './bibliografia.css'

const accessCounts = {
  summaries: readings.filter((r) => r.acceso === 'Resumen').length,
  records: readings.filter((r) => r.acceso === 'Ficha bibliográfica').length,
}
const totalLinks = readings.reduce((total, r) => total + r.enlaces.length, 0)

export function BibliographyPreview({ river }: { river: string }) {
  return (
    <article
      className="contribution broncesIntro"
      aria-labelledby="bibliografia-titulo"
    >
      <div>
        <div className="eyebrow">
          <RiBookOpenLine size={17} aria-hidden /> Bibliografía comentada ·{' '}
          {readings.length} referencias
        </div>
        <h3 id="bibliografia-titulo">
          ¿Qué se ha estudiado en el Mapocho y el Maipo?
        </h3>
        <p>
          Revisa qué se investigó en el agua, los sedimentos y los cultivos.
          Separamos los antecedentes locales de los casos de otros países.
        </p>
        <p className="contributor">
          <strong>Aporte ciudadano sin firma</strong> ·{' '}
          <time dateTime={fileDate}>{date(fileDate)}</time>
        </p>
      </div>
      <Button asChild className="bibRead">
        <a href={readingPath(river)}>
          Ver bibliografía <RiArrowRightLine aria-hidden />
        </a>
      </Button>
    </article>
  )
}

function ShareReading({ item, path }: { item: Reading; path: string }) {
  const makeImage = useCallback(async () => {
    const { findingImage } = await import('./imagen')
    return findingImage(readingSummary(item), path)
  }, [item, path])
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button className="broncesShare" aria-label="Compartir esta lectura">
          <RiShareFill aria-hidden /> Compartir
        </Button>
      </DialogTrigger>
      <DialogContent className="shareSheet">
        <DialogTitle>Compartir esta lectura</DialogTitle>
        <ImageActions
          label={item.titulo}
          name={'bibliografia-mapocho-maipo-' + item.numero}
          text={[
            'Aporte ciudadano',
            item.tema,
            'Referencia ' + item.numero,
            'Página ' + item.pagina,
            item.lugar,
            item.fecha,
            item.titulo,
            item.resumen,
            item.acceso,
            item.alcance,
            item.autor,
          ].join(' · ')}
          url={
            typeof window === 'undefined'
              ? path
              : new URL(path, location.origin).href
          }
          makeImage={makeImage}
        />
      </DialogContent>
    </Dialog>
  )
}

function PanelLink({
  title,
  open,
  href,
  children,
}: {
  title: string
  open: boolean
  href: string
  children: ReactNode
}) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!open) return
    const frame = requestAnimationFrame(() => {
      const summary = ref.current
      if (!summary || !summary.closest('details')?.open) return
      const active = document.activeElement
      if (active?.matches('body, main') || active === summary) {
        summary.focus({ preventScroll: true })
        summary.scrollIntoView({ block: 'nearest', behavior: 'instant' })
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [open])
  return (
    <details className="broncesPart" open={open}>
      <summary
        ref={ref}
        onClick={(event) => {
          event.preventDefault()
          visit(href)
        }}
      >
        {title}
        <RiArrowDownSLine aria-hidden />
      </summary>
      {open && children}
    </details>
  )
}

function ReadingSources({ item, river }: { item: Reading; river: string }) {
  return (
    <div className="bibSources">
      <div>
        <cite>{item.documento}</cite>
        <p>
          {item.autor} · {item.fecha}
        </p>
        <p>{item.ubicacion}</p>
        {item.nota && <p>{item.nota}</p>}
        {item.anexo && <p>{item.anexo.detalle}</p>}
        {item.accesoDirecto && <p>{item.accesoDirecto}</p>}
      </div>
      <div>
        {item.enlaces.map((url, index) => (
          <a key={url} href={url} target="_blank" rel="noreferrer">
            {item.enlaces.length === 1
              ? 'Abrir fuente original'
              : index === 0
                ? 'Ficha de la universidad'
                : 'Versión en PDF'}
          </a>
        ))}
        {item.consulta && (
          <a href={item.consulta[1]} target="_blank" rel="noreferrer">
            {item.consulta[0]}
          </a>
        )}
        {item.anexo && (
          <a href={item.anexo.url} target="_blank" rel="noreferrer">
            {item.anexo.nombre}
          </a>
        )}
        {[item.doi, item.otroDoi].map(
          (doi) =>
            doi && (
              <a
                key={doi}
                href={'https://doi.org/' + doi}
                target="_blank"
                rel="noreferrer"
              >
                DOI {doi}
              </a>
            ),
        )}
        {item.relacionada && (
          <a href={readingPath(river, item.relacionada)}>
            Ver lectura {item.relacionada} del mismo período
          </a>
        )}
        {item.enSitio && (
          <a href={item.enSitio}>
            {item.enSitio === '/alimentos'
              ? 'Ver Riego y alimentos'
              : 'Ver Fuentes del sitio'}
          </a>
        )}
        <a href={source} target="_blank" rel="noreferrer">
          Aporte original · pág. {item.pagina}, n.º {item.numero}
        </a>
      </div>
    </div>
  )
}

function ReadingIndex({ current, river }: { current: Reading; river: string }) {
  const [term, setTerm] = useState('')
  const results = searchReadings(term)
  return (
    <div className="bibIndex">
      <label>
        Buscar por tema, lugar o autor
        <input
          type="search"
          autoComplete="off"
          value={term}
          onChange={(event) => setTerm(event.target.value)}
        />
      </label>
      <p role="status">
        {results.length === 0
          ? 'Sin coincidencias. Prueba con otro nombre.'
          : results.length === 1
            ? '1 lectura'
            : results.length + ' lecturas'}
      </p>
      <ol>
        {results.map((r) => (
          <li key={r.numero}>
            <a
              href={readingPath(river, r.numero)}
              aria-current={r === current ? 'page' : undefined}
            >
              <span>{String(r.numero).padStart(2, '0')}</span>
              <span>
                {r.titulo}
                <small>
                  {r.lugar} · {r.fecha} · {r.acceso}
                </small>
              </span>
            </a>
          </li>
        ))}
      </ol>
    </div>
  )
}

function Method() {
  return (
    <div className="bibMethod">
      <p>
        El{' '}
        <a href={source} target="_blank" rel="noreferrer">
          PDF del 23 de diciembre de 2026
        </a>{' '}
        no identifica a quien reunió las referencias. Alerta Sanitaria revisó
        los enlaces el <time dateTime={closingDate}>{date(closingDate)}</time> y
        escribió estas síntesis.
      </p>
      <p>
        De {totalLinks} enlaces resultaron {readings.length} referencias. En la
        n.º 32, la ficha y el PDF coinciden en el título y los cuatro autores.
        Conservamos los dos enlaces.
      </p>
      <p>
        Consultamos{' '}
        {readings.length - accessCounts.summaries - accessCounts.records}{' '}
        documentos, notas y páginas institucionales. En {accessCounts.summaries}{' '}
        casos accedimos al resumen y en {accessCounts.records} solo a la ficha
        bibliográfica. En estos últimos casos describimos el tema sin atribuir
        resultados al estudio.
      </p>
      <p>
        La tesis y el artículo de las lecturas 3 y 6 describen sedimentos del
        Mapocho en 2001 y 2002. No sabemos si comparten muestras. Por eso, el
        recuento corresponde a publicaciones y no a campañas independientes.
      </p>
      <Button variant="outline" onClick={downloadBibliography}>
        <RiDownloadLine aria-hidden /> Descargar {readings.length} referencias
        en CSV
      </Button>
    </div>
  )
}

export function Bibliography({
  river,
  search,
}: {
  river: string
  search: string
}) {
  const { item, group, panel, invalid } = readBibliography(river, search)
  const path = readingPath(river, item.numero, panel)
  const controls = useRef<HTMLDivElement>(null)
  const first = useRef(true)
  useEffect(() => {
    const starting = first.current
    first.current = false
    if (panel) return
    const active = document.activeElement
    if (!active?.matches('body, main')) return
    if (starting) {
      document.querySelector('main')?.focus({ preventScroll: true })
      window.scrollTo({ top: 0, behavior: 'instant' })
    } else {
      controls.current?.querySelector('select')?.focus({ preventScroll: true })
      controls.current?.scrollIntoView({ block: 'start', behavior: 'instant' })
    }
  }, [item, panel])
  const fold = (key: Panel) => ({
    open: panel === key,
    href: readingPath(river, item.numero, panel === key ? undefined : key),
  })
  const index = readings.indexOf(item)
  return (
    <article className="broncesStudy bibStudy" aria-labelledby="bib-heading">
      <div className="broncesTop">
        <a
          className="broncesBack"
          href={scopedPath(river, 'aportes-ciudadanos')}
        >
          <RiArrowLeftLine aria-hidden /> Aportes ciudadanos
        </a>
        <ShareReading item={item} path={path} />
      </div>
      <header className="broncesHead">
        <div className="eyebrow">
          Aporte ciudadano sin firma ·{' '}
          <time dateTime={fileDate}>{date(fileDate)}</time>
        </div>
        <h2 id="bib-heading">Bibliografía del Mapocho y el Maipo</h2>
        <p>
          Estas {readings.length} lecturas ayudan a entender qué se ha
          estudiado. No indican si hoy es seguro usar el agua.
        </p>
      </header>
      <div className="bibControls" ref={controls}>
        <label>
          Tema
          <select
            value={group.name}
            onChange={(event) => {
              const chosen = topics.find(
                (topic) => topic.name === event.target.value,
              )!
              visit(readingPath(river, chosen.items[0].numero))
            }}
          >
            {topics.map(({ name, items }) => (
              <option key={name} value={name}>
                {name} ({items.length})
              </option>
            ))}
          </select>
        </label>
        <label>
          Lectura
          <select
            value={item.numero}
            onChange={(event) =>
              visit(readingPath(river, Number(event.target.value)))
            }
          >
            {group.items.map((r) => (
              <option key={r.numero} value={r.numero}>
                {r.numero}. {r.titulo}
              </option>
            ))}
          </select>
        </label>
        <nav aria-label="Recorrer la bibliografía">
          <Button
            variant="outline"
            aria-label="Lectura anterior"
            disabled={index === 0}
            onClick={() =>
              visit(readingPath(river, readings[index - 1].numero))
            }
          >
            <RiArrowLeftLine aria-hidden />
          </Button>
          <span>
            {item.numero} de {readings.length}
          </span>
          <Button
            variant="outline"
            aria-label="Lectura siguiente"
            disabled={index === readings.length - 1}
            onClick={() =>
              visit(readingPath(river, readings[index + 1].numero))
            }
          >
            <RiArrowRightLine aria-hidden />
          </Button>
        </nav>
      </div>
      {invalid && (
        <p role="status">
          No encontramos esa lectura. Mostramos la n.º {item.numero}.
        </p>
      )}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        Lectura {item.numero} de {readings.length}. {item.lugar}. {item.fecha}.{' '}
        {item.titulo}.
      </div>
      <section
        className="broncesReading bibReading"
        key={item.numero}
        aria-labelledby="bib-title"
      >
        <div>
          <p className="bibPlace">
            {item.lugar} · {item.fecha}
          </p>
          <h3 id="bib-title">{item.titulo}</h3>
          <p>{item.resumen}</p>
          <p className="bibCredit">
            {item.autor} · {item.acceso}
          </p>
        </div>
        <div className="bibLimit">
          <h4>Alcance de esta lectura</h4>
          <p>{item.alcance}</p>
        </div>
      </section>
      <PanelLink title="Fuente y autoría" {...fold('fuentes')}>
        <ReadingSources item={item} river={river} />
      </PanelLink>
      <PanelLink
        title={'Buscar en las ' + readings.length + ' referencias'}
        {...fold('indice')}
      >
        <ReadingIndex current={item} river={river} />
      </PanelLink>
      <PanelLink title="Revisión y descarga (CSV)" {...fold('metodo')}>
        <Method />
      </PanelLink>
    </article>
  )
}
