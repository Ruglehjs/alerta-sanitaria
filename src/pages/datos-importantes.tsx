import { SectionArt } from '@/components/TopicArt'
import { useCallback, type MouseEvent } from 'react'
import {
  RiArrowDownSLine,
  RiArrowLeftLine,
  RiArrowRightLine,
  RiDownload2Line,
  RiFileList3Line,
  RiShareFill,
} from '@remixicon/react'
import { ImageActions } from '@/components/ImageActions'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { visit, type PageComponent } from '@/navigation'
import { countsExceedances, limitStatus, posterText } from '@/datos/lamina'
import {
  insightPath,
  selectInsight,
  type Insight,
} from '@/datos/model'

function Share({ item, path }: { item: Insight; path: string }) {
  const { text, imageAlt } = posterText(item)
  const makeImage = useCallback(async () => {
    const { insightImage } = await import('../datos/imagen')
    return insightImage(item, path)
  }, [item, path])
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button className="insightShare">
          <RiShareFill aria-hidden /> Compartir
        </Button>
      </DialogTrigger>
      <DialogContent className="shareSheet insightSheet">
        <DialogTitle>Compartir hallazgo</DialogTitle>
        <ImageActions
          label={item.title}
          text={text}
          imageAlt={imageAlt}
          url={
            typeof window === 'undefined'
              ? path
              : new URL(path, location.origin).href
          }
          name={'datos-importantes-' + item.id}
          makeImage={makeImage}
        />
      </DialogContent>
    </Dialog>
  )
}

function Chart({ item }: { item: Insight }) {
  const { chart } = item
  if (chart.kind === 'bars') {
    const max = Math.max(
      ...chart.rows.map((row) => row[2]),
      chart.limit?.value ?? 0,
    )
    return (
      <>
        <dl className="insightBars">
          {chart.rows.map(([label, value, amount]) => (
            <div
              key={label}
              data-tone={
                !chart.limit
                  ? undefined
                  : amount > chart.limit.value
                    ? 'high'
                    : amount < chart.limit.value
                      ? 'ok'
                      : 'equal'
              }
            >
              <dt>{label}</dt>
              <dd>
                {value}
                {chart.limit && countsExceedances(item) && (
                  <small>{limitStatus(amount, chart.limit.value)}</small>
                )}
              </dd>
              <dd className="insightTrack" aria-hidden>
                <span style={{ width: (100 * amount) / max + '%' }} />
                {chart.limit && (
                  <i style={{ left: (100 * chart.limit.value) / max + '%' }} />
                )}
              </dd>
            </div>
          ))}
        </dl>
        {chart.limit && <p className="insightLimit">{chart.limit.label}</p>}
      </>
    )
  }
  if (chart.kind === 'deadline') {
    return (
      <>
        <div className="insightClock" aria-hidden>
          <span style={{ width: (100 * chart.limit) / chart.elapsed + '%' }}>
            24 h de plazo
          </span>
          <span>Fuera de plazo</span>
        </div>
        <dl className="insightRows">
          {chart.rows.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </>
    )
  }
  return (
    <>
      {chart.kind === 'count' && (
        <div
          className="insightMarks"
          aria-hidden
          style={{
            gridTemplateColumns:
              'repeat(' + (chart.total === 75 ? 15 : chart.total) + ',1fr)',
          }}
        >
          {Array.from({ length: chart.total }, (_, i) => (
            <span key={i} data-marked={i < chart.marked} />
          ))}
        </div>
      )}
      <dl className="insightRows" data-kind={chart.kind}>
        {chart.rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </>
  )
}

function download(item: Insight) {
  const records = item.records
  if (!records) return
  const csv = [records.columns, ...records.rows]
    .map((row) =>
      row.map((field) => '"' + field.replaceAll('"', '""') + '"').join(';'),
    )
    .join('\r\n')
  const anchor = document.createElement('a')
  anchor.href = URL.createObjectURL(
    new Blob(['\uFEFF' + csv + '\r\n'], { type: 'text/csv;charset=utf-8' }),
  )
  anchor.download = item.id + '.csv'
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(anchor.href), 1000)
}

function Sources({
  item,
  open,
  table,
}: {
  item: Insight
  open: boolean
  table: boolean
}) {
  const records = item.records
  return (
    <details className="insightSources" open={open}>
      <summary
        onClick={(e) => {
          e.preventDefault()
          visit(insightPath(item.id, !open))
        }}
      >
        <RiFileList3Line size={19} aria-hidden /> Cómo lo verificamos y fuentes{' '}
        <RiArrowDownSLine size={20} aria-hidden />
      </summary>
      <div className="insightDocumentation">
        <div>
          <h3>Cómo lo verificamos</h3>
          <p>{item.method}</p>
          <p className="insightDate">
            Revisión del 26 dic 2026 · Horas de Chile continental
          </p>
          {records && (
            <Button variant="outline" onClick={() => download(item)}>
              <RiDownload2Line aria-hidden /> Descargar datos en CSV
            </Button>
          )}
        </div>
        <div>
          <h3>Documentos originales</h3>
          <ol>
            {item.sources.map((source) => (
              <li key={source.url}>
                <a
                  className="link"
                  href={source.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {source.title}
                </a>
                <p>{source.locator}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
      {records && (
        <details className="insightRecords" open={table}>
          <summary
            onClick={(e) => {
              e.preventDefault()
              visit(insightPath(item.id, true, !table))
            }}
          >
            Ver {records.rows.length} registros{' '}
            <RiArrowDownSLine size={20} aria-hidden />
          </summary>
          <div role="region" aria-label="Registros del hallazgo" tabIndex={0}>
            <table>
              <caption className="sr-only">{item.title}</caption>
              <thead>
                <tr>
                  {records.columns.map((column) => (
                    <th scope="col" key={column}>
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {records.rows.map((row, i) => (
                  <tr key={i}>
                    {row.map((cell, k) => (
                      <td key={k}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </details>
  )
}

function jump(event: MouseEvent<HTMLAnchorElement>) {
  if (
    event.button !== 0 ||
    event.ctrlKey ||
    event.altKey ||
    event.shiftKey ||
    event.metaKey
  )
    return
  event.preventDefault()
  const destination = event.currentTarget
  const focus = () => {
    const title = document.getElementById('hallazgo')
    title?.focus({ preventScroll: true })
    document.getElementById('recorrer')?.scrollIntoView({ block: 'start' })
  }
  if (destination.getAttribute('aria-current')) focus()
  else
    visit(destination.pathname + destination.search, () => async (render) => {
      render()
      focus()
    })
}

const ImportantData: PageComponent = ({ insights: items = [], search }) => {
  const { index, missing, sources, table } = selectInsight(items, search)
  const item = items[index]
  if (!item)
    return (
      <section className="sectionIntro">
        <h1>Datos importantes</h1>
        <p>
          Esta edición no tiene hallazgos disponibles. Puedes{' '}
          <a className="link" href="/fuentes">
            consultar las fuentes
          </a>
          .
        </p>
      </section>
    )
  const step = (offset: number) =>
    insightPath(items[(index + offset + items.length) % items.length].id)
  return (
    <section className="insights enter" aria-labelledby="insightHeading">
      <header className="insightIntro">
        <div className="illustratedIntro">
          <SectionArt name="mediciones" />
          <h1 id="insightHeading">Datos importantes</h1>
          <p>
            Avisos tardíos, errores y diferencias entre los informes y las
            mediciones de los ríos de Chile.
          </p>
        </div>
        <a href="#indice-hallazgos">
          Ver índice <RiArrowDownSLine size={19} aria-hidden />
        </a>
      </header>
      {missing && (
        <p role="status" className="insightMissing">
          El hallazgo solicitado no está disponible en esta edición. Te
          mostramos el primero de la lista.
        </p>
      )}
      <div id="recorrer" className="insightControls">
        <nav aria-label="Recorrer hallazgos">
          <Button variant="outline" size="icon" asChild>
            <a href={step(-1)} aria-label="Hallazgo anterior">
              <RiArrowLeftLine aria-hidden />
            </a>
          </Button>
          <span aria-live="polite" aria-atomic="true">
            {index + 1} de {items.length}
            <span className="sr-only"> · {item.title}</span>
          </span>
          <Button variant="outline" size="icon" asChild>
            <a href={step(1)} aria-label="Hallazgo siguiente">
              <RiArrowRightLine aria-hidden />
            </a>
          </Button>
        </nav>
        <Share
          key={item.id}
          item={item}
          path={insightPath(item.id, sources, !!item.records && table)}
        />
      </div>
      <article
        key={item.id}
        className="insightArticle"
        aria-labelledby="hallazgo"
        data-insight={item.id}
      >
        <div className="insightStory">
          <div className="insightLead">
            <p className="insightPlace">
              {item.place} <span>· {item.date}</span>
            </p>
            <h2 id="hallazgo" tabIndex={-1}>
              {item.title}
            </h2>
            <p className="insightSummary">{item.summary}</p>
          </div>
          <figure data-exceedances={countsExceedances(item)}>
            <figcaption>
              <strong>{item.metric}</strong>
              {item.caption}
            </figcaption>
            <Chart item={item} />
          </figure>
          <div className="insightScope">
            <strong>{item.status}</strong>
            <p>{item.scope}</p>
          </div>
        </div>
        <div className="insightFoot">
          <Sources item={item} open={sources} table={table} />
          {item.more && (
            <a className="link" href={item.more.href}>
              {item.more.label} <RiArrowRightLine size={18} aria-hidden />
            </a>
          )}
        </div>
      </article>
      <section className="insightIndex" aria-labelledby="indice-hallazgos">
        <h2 tabIndex={-1} id="indice-hallazgos">
          Todos los hallazgos <span>{items.length}</span>
        </h2>
        <ol>
          {items.map((entry, i) => (
            <li key={entry.id}>
              <a
                href={insightPath(entry.id)}
                onClick={jump}
                aria-current={entry.id === item.id ? 'true' : undefined}
              >
                <span className="insightNumber" aria-hidden>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span>
                  <small>
                    {entry.place} · {entry.date}
                  </small>
                  <strong>{entry.title}</strong>
                </span>
                <RiArrowRightLine size={20} aria-hidden />
              </a>
            </li>
          ))}
        </ol>
      </section>
    </section>
  )
}
export default ImportantData
