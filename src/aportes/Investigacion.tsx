import { useMemo } from 'react'
import {
  RiArrowLeftLine,
  RiArrowRightLine,
  RiFileList3Line,
} from '@remixicon/react'
import { Button } from '@/components/ui/button'
import { date } from '@/data'
import { Comparison, ShareSummary } from './Ficha'
import { Antecedente } from './Antecedente'
import { antecedentes, antecedentPath } from './antecedentes'
import { Disclosure, Section, type Selection } from './Desglose'
import {
  archiveReview,
  archiveSummary,
  findingViews,
  findingPath,
  investigationPath,
  type View,
} from './informe'
import { frequencySummary, summaryFor } from './resumen'
import { archiveLabel, monitoringPath } from './monitoreo'
import type { Comparisons } from './cotejo'
import { MonitoringReport } from './Cruces'
import { PublicSources } from './FuentesMonitoreo'
import findings from '../explorer/data/los-bronces.json'
import { colinaPath, crossing } from './colina'

export type Finding = (typeof findings)[number]

function ArchiveDate() {
  const updated = antecedentes.reduce(
    (latest, { revision }) => (revision > latest ? revision : latest),
    '2026-12-26',
  )
  return <time dateTime={updated}>{date(updated)}</time>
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
        <p>{archiveSummary}</p>
        <p className="contributor">
          <strong>Alerta Sanitaria</strong> · <ArchiveDate />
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
  return (
    <ShareSummary
      item={item}
      path={path}
      name={['los-bronces', finding.id, view].filter(Boolean).join('-')}
    />
  )
}

function Frequency({ coverage }: { coverage: Comparisons['coverage'] }) {
  return (
    <>
      <div className="broncesContext">
        <div>
          <h3>{frequencySummary.titulo}</h3>
          <p>
            <strong>
              Falta confirmar si se declaró la emergencia y qué frecuencia
              correspondía.
            </strong>
          </p>
          <p>
            La planilla 544889 pide controles diarios ante una descarga
            excepcional de drenajes. El procedimiento 191092 para emergencias
            menciona dos frecuencias en anexos distintos.
          </p>
        </div>
        <Comparison item={frequencySummary} />
      </div>
      {coverage && (
        <>
          <h4>Qué se puede contar en los anexos públicos</h4>
          <p>
            Del 9 al 23 de diciembre de 2026 encontramos{' '}
            <strong>{coverage.samples} tomas</strong> en los {coverage.sites}{' '}
            puntos del plan. Hay una por día en cada lugar. Los anexos no
            permiten saber si hubo más visitas ni si se activó el procedimiento.
          </p>
          <a className="broncesGraph" href={monitoringPath()}>
            Ver las tomas en el gráfico <RiArrowRightLine aria-hidden />
          </a>
        </>
      )}
      <details className="researchReadings">
        <summary>Qué dice el procedimiento y qué falta aclarar</summary>
        <p>
          La planilla pide controles durante la descarga y uno o dos días más.
          Solo el caudal vertido se registra en forma continua. El anexo de
          mitigación del procedimiento pide controles diarios durante la
          descarga y hasta observar una tendencia a la baja.
        </p>
        <p>
          En la página 26 se lee «Frecuencia diaria mínima de toma de muestra es
          de 4 horas». La persona a cargo de Medio Ambiente en la operación
          define las frecuencias posteriores. El texto permite detener las
          mediciones dos días después de detectar que los parámetros se
          normalizaron.
        </p>
        <p>
          Una baja no implica que los valores se hayan normalizado. Falta
          confirmar qué versión se aplicó y qué instrucciones se dieron.
        </p>
        {coverage && (
          <p>
            El anexo menciona pH, conductividad, sulfatos, hierro y cobre. Los
            sulfatos faltan en las planillas diarias de estos tres puntos. La
            complementaria del 17 contiene {coverage.sulfates} resultados del 9
            al 12. Coinciden los lugares y las horas, pero llevan otros
            identificadores de muestra. Por eso no sumamos visitas.
          </p>
        )}
      </details>
    </>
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
          {item.id === 'colina'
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
    <Section
      name="analisis"
      label={
        plan && facts?.field
          ? 'Mediciones, diferencias y fuentes'
          : 'Análisis y fuentes'
      }
      selection={selection}
    >
      <div className="broncesEvidence">
        {plan ? (
          <>
            <MonitoringReport facts={facts} selection={selection} />
            <Section
              name="plan"
              label="Controles diarios y una mención de cuatro horas"
              className="broncesCheck"
              selection={selection}
            >
              <Frequency coverage={facts?.coverage} />
            </Section>
          </>
        ) : (
          context
        )}
        {(['plazos', 'cierres'] as const).map((name) => {
          const detail = item[name]
          if (!detail) return null
          const label =
            name === 'cierres'
              ? 'Qué medidas figuran como cerradas'
              : item.id === 'colina'
                ? 'Tres plazos distintos entre las 14 medidas'
                : 'Plazos de las otras medidas'
          return (
            <Section key={name} name={name} label={label} selection={selection}>
              <div className="broncesContext">
                <div>
                  <p>{detail.resumen}</p>
                  <p>{detail.alcance}</p>
                </div>
                <Comparison item={detail} />
              </div>
            </Section>
          )
        })}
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
          <p>{archiveReview}</p>
          <ul>
            {item.fuentes.map(({ nombre, lugar }) => (
              <li key={nombre}>
                <strong>{nombre}</strong>
                <p>{lugar}</p>
              </li>
            ))}
          </ul>
          {plan && <PublicSources fieldReviewed={!!facts?.field} />}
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
  const ids = params.getAll('antecedente')
  if (ids.length) {
    const record =
      ids.length === 1 ? antecedentes.find((a) => a.id === ids[0]) : undefined
    return <Antecedente item={record} />
  }
  const id = params.get('ficha')
  const selected = findings.find((f) => f.id === id)
  const item = selected ?? findings[0]
  const available = findingViews(item, facts)
  const view = available.find((mode) => mode === params.get('vista'))
  const showRecords = params.get('vista') === 'antecedentes'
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
          Alerta Sanitaria · Actualizado el <ArchiveDate />
        </p>
      </header>
      <nav className="broncesTopics" aria-label="Temas de Los Bronces">
        {findings.map((entry) => (
          <a
            key={entry.id}
            aria-current={entry === item ? 'page' : undefined}
            href={findingPath(entry.id)}
            onClick={(event) => {
              if (entry === item && !view && !showRecords)
                event.preventDefault()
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
        {antecedentes.length > 0 && (
          <Disclosure
            className="broncesArchive"
            label="Otros antecedentes del archivo"
            open={showRecords}
            href={
              findingPath(item.id) + (showRecords ? '' : '&vista=antecedentes')
            }
          >
            <ul className="broncesSourcesList">
              {antecedentes.map(({ id, titulo }) => (
                <li key={id}>
                  <a href={antecedentPath(id)}>{titulo}</a>
                </li>
              ))}
            </ul>
          </Disclosure>
        )}
      </section>
    </article>
  )
}
