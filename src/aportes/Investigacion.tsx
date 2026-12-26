import { useCallback, useMemo } from 'react'
import {
  RiArrowLeftLine,
  RiArrowRightLine,
  RiFilePaper2Line,
  RiFileList3Line,
  RiShareFill,
} from '@remixicon/react'
import { Button } from '@/components/ui/button'
import { ImageActions } from '@/components/ImageActions'
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Section, type Selection } from './Desglose'
import { findingPath, investigationPath, type View } from './informe'
import { summaryFor } from './resumen'
import { archiveLabel } from './monitoreo'
import type { Comparisons } from './cotejo'
import { MonitoringReport } from './Cruces'
import { PublicSources } from './FuentesMonitoreo'
import findings from '../explorer/data/los-bronces.json'
import { colinaPath, crossing } from './colina'

export type Finding = (typeof findings)[number]

function Comparison({
  item,
}: {
  item: Pick<Finding, 'rotulo' | 'filas' | 'referencia'>
}) {
  return (
    <figure className="documentComparison">
      <figcaption>
        <RiFilePaper2Line aria-hidden="true" />
        {item.rotulo}
      </figcaption>
      <dl>
        {item.filas.map(({ etiqueta, valor }) => (
          <div key={etiqueta}>
            <dt>{etiqueta}</dt>
            <dd>{valor}</dd>
          </div>
        ))}
      </dl>
      <span className="documentRef">{item.referencia}</span>
    </figure>
  )
}

export function InvestigationPreview() {
  return (
    <article
      className="contribution broncesIntro"
      aria-labelledby="bronces-heading"
    >
      <div>
        <div className="eyebrow">
          <RiFileList3Line size={17} aria-hidden="true" /> {archiveLabel}
        </div>
        <h3 id="bronces-heading">¿Qué dicen los archivos de Los Bronces?</h3>
        <p>
          Revisamos el plan de monitoreo del Mapocho y las diferencias entre los
          registros de dos incidentes de 2019.
        </p>
        <p className="contributor">
          <strong>Alerta Sanitaria</strong> ·{' '}
          <time dateTime="2026-12-25">25 dic 2026</time>
        </p>
      </div>
      <Button asChild className="broncesRead">
        <a href={investigationPath}>
          Ver hallazgos <RiArrowRightLine aria-hidden="true" />
        </a>
      </Button>
    </article>
  )
}

function ShareFinding({
  finding,
  view,
  facts,
}: {
  finding: Finding
  view?: View
  facts?: Comparisons
}) {
  const path = findingPath(finding.id, view)
  const item = useMemo(
    () => summaryFor(finding, view, facts),
    [finding, view, facts],
  )
  const makeImage = useCallback(async () => {
    const { findingImage } = await import('./imagen')
    return findingImage(item, path)
  }, [item, path])
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button className="broncesShare" aria-label="Compartir esta ficha">
          <RiShareFill aria-hidden="true" /> Compartir
        </Button>
      </DialogTrigger>
      <DialogContent className="shareSheet">
        <DialogTitle>Compartir esta ficha</DialogTitle>
        <ImageActions
          label={item.titulo}
          name={['los-bronces', finding.id, view].filter(Boolean).join('-')}
          text={[
            item.origen,
            item.lugar,
            item.fecha,
            item.titulo,
            item.resumen,
            item.rotulo,
            ...item.filas.map(({ etiqueta, valor, hora, otro, otraHora }) =>
              [
                etiqueta,
                item.columnas?.[0],
                valor,
                hora,
                item.columnas?.[1],
                otro,
                otraHora,
              ]
                .filter(Boolean)
                .join(' '),
            ),
            item.alcance,
            item.referencia,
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

function Evidence({
  item,
  selection,
  facts,
}: {
  item: Finding
  selection: Selection
  facts?: Comparisons
}) {
  const plan = item.id === 'monitoreo'
  const context = (
    <div className="broncesContext">
      <div>
        <h3>
          {plan
            ? 'Frecuencia de los controles'
            : item.id === 'colina'
              ? 'Cómo se estimó el rebalse'
              : 'Qué plazos cambiaron'}
        </h3>
        <p>{item.metodo}</p>
        {item.id === 'colina' && (
          <a
            className="broncesGraph"
            href={colinaPath({ second: crossing, flow: false, sources: false })}
          >
            Ver cuándo se superó la capacidad <RiArrowRightLine aria-hidden />
          </a>
        )}
      </div>
      <Comparison item={item} />
    </div>
  )
  return (
    <Section name="analisis" label="Análisis y fuentes" selection={selection}>
      <div className="broncesEvidence">
        {plan ? (
          <>
            <MonitoringReport facts={facts} selection={selection} />
            <Section
              name="plan"
              label="Qué exigía el plan de monitoreo"
              selection={selection}
            >
              {context}
            </Section>
          </>
        ) : (
          context
        )}
        {item.plazos && (
          <Section
            name="plazos"
            label={
              item.id === 'colina'
                ? 'Tres plazos distintos entre las 14 medidas'
                : 'Plazos de las otras medidas'
            }
            selection={selection}
          >
            <div className="broncesContext">
              <div>
                <p>{item.plazos.resumen}</p>
                <p>{item.plazos.alcance}</p>
              </div>
              <Comparison item={item.plazos} />
            </div>
          </Section>
        )}
        <div className="broncesQuestion">
          <h3>Qué falta aclarar</h3>
          <p>{item.pendiente}</p>
        </div>
        <Section
          name="fuentes"
          label="Fuentes y método"
          selection={selection}
          className="broncesSources"
        >
          <p>
            Alerta Sanitaria comparó las copias del ZIP el 25 de diciembre de
            2026. No contamos con una certificación independiente de su origen
            ni de sus versiones. Omitimos los datos personales.
          </p>
          <ul>
            {item.fuentes.map(({ nombre, lugar }) => (
              <li key={nombre}>
                <strong>{nombre}</strong>
                <p>{lugar}</p>
              </li>
            ))}
          </ul>
          {plan && <PublicSources />}
        </Section>
      </div>
    </Section>
  )
}

export function Investigation({
  search = '',
  facts,
}: {
  search?: string
  facts?: Comparisons
}) {
  const params = new URLSearchParams(search)
  const id = params.get('ficha')
  const selected = findings.find((f) => f.id === id)
  const item = selected ?? findings[0]
  const available: View[] = ['analisis', 'fuentes']
  if (item.id === 'monitoreo') {
    available.push('plan', 'unidad')
    if (facts?.earlier || facts?.comparison) available.push('manganeso')
    if (facts?.copper) available.push('cobre')
  }
  if (item.plazos) available.push('plazos')
  const view = available.find((mode) => mode === params.get('vista'))
  return (
    <article
      className="broncesStudy"
      aria-labelledby="study-title"
      data-base={search ? undefined : ''}
    >
      <div className="broncesTop">
        <a className="broncesBack" href="/aportes-ciudadanos">
          <RiArrowLeftLine aria-hidden="true" /> Aportes ciudadanos
        </a>
        <ShareFinding key={item.id} finding={item} view={view} facts={facts} />
      </div>
      <header className="broncesHead">
        <div className="eyebrow">{archiveLabel}</div>
        <h1 id="study-title">Los Bronces</h1>
        <p>
          Revisión de Alerta Sanitaria ·{' '}
          <time dateTime="2026-12-25">25 dic 2026</time>
        </p>
      </header>
      <nav className="broncesTopics" aria-label="Temas de Los Bronces">
        {findings.map((entry) => (
          <a
            key={entry.id}
            aria-current={entry === item ? 'page' : undefined}
            href={findingPath(entry.id)}
            onClick={(event) => {
              if (entry === item && !view) event.preventDefault()
            }}
          >
            {entry.corto}
          </a>
        ))}
      </nav>
      {id && !selected && (
        <p role="status">
          No encontramos ese tema. Mostramos el plan de monitoreo del Mapocho.
        </p>
      )}
      <span aria-live="polite" aria-atomic="true" className="sr-only">
        {item.titulo}. {item.resumen}
      </span>
      <section
        className="broncesReading"
        key={item.id}
        aria-labelledby="finding-title"
      >
        <div className="broncesLead">
          <p className="broncesLocation">
            {item.lugar} · {item.fecha}
          </p>
          <h2 id="finding-title">{item.titulo}</h2>
          <p>{item.resumen}</p>
          <p>{item.alcance}</p>
        </div>
        <Evidence item={item} selection={{ id: item.id, view }} facts={facts} />
      </section>
    </article>
  )
}
