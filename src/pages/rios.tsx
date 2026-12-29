import { SectionArt } from '@/components/TopicArt'
import {
  RiArrowRightLine,
  RiArrowDropDownLine,
  RiArrowLeftRightLine,
  RiLineChartLine,
  RiTableView,
  RiMapPin2Line,
  RiEqualizerLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiShareFill,
  RiDownload2Line,
} from '@remixicon/react'
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { ImageActions } from '@/components/ImageActions'
import { date, num } from '@/data'
import { Atlas } from '@/rios/atlas/Atlas'
import { scopedPath, visit, type PageComponent } from '@/navigation'
import { PortraitCredits } from '@/components/PortraitCredits'
import { Topics } from '@/components/Topics'
import { RegionalHero } from '@/rios/Hero'
import { PhotoCredits } from '@/rios/PhotoCredits'
import { RiverUpdates } from '@/components/RiverUpdates'
import type { Actualidad } from '@/actualidad'
import Timeline from './cronologia'
import News from './noticias'
import {
  irrigationStandard,
  atSite,
  choose,
  comparable,
  laboratory,
  reference,
  study,
  valueLabel,
} from '@/rios/measurements'
import { Chart } from '@/rios/Chart'
import { regionalReading, shortPlace, sourceTitle } from '@/rios/cover'
import { InlineChoice, ReadingSummary, ViewModes } from '@/explorer/ReadingControls'
import {
  casePath,
  sectionPath,
  sampleId,
  unitLabel,
  readingText,
  type Result,
  type RiverCase,
  type RiverOption,
  type RiverRecord,
  type Evidence,
} from '@/rios/model'
import '@/explorer/explorer.css'
import '@/explorer/export.css'
import '@/rios/rios.css'

function Source({ item, title }: { item: Evidence; title?: string }) {
  return (
    <details className="caseEvidence">
      <summary>{title ?? 'Fuente y documento'}</summary>
      <div>
        <p>{item.fuente}</p>
        <a href={item.url} target="_blank" rel="noreferrer">
          {item.documento}
        </a>
        <p>{item.ubicacion}</p>
        <p>
          {item.publicacion
            ? 'Publicado el ' + date(item.publicacion)
            : 'Sin fecha exacta de publicación'}{' '}
          · Consultado el {date(item.consulta)}
        </p>
      </div>
    </details>
  )
}

const distinct = (values: string[]) => Array.from(new Set(values))
function ShareCase({
  current,
  sample,
}: {
  current: RiverCase
  sample?: Result
}) {
  const path = casePath(current.id, sample)
  const url = new URL(
    path,
    typeof window === 'undefined'
      ? 'https://alertasanitaria.cl'
      : location.origin,
  ).href
  const label = sample
    ? [current.nombre, valueLabel(sample), date(sample.fecha)].join(' · ')
    : current.nombre + ' · ' + current.region
  const text = sample
    ? [
        label,
        study(sample),
        readingText(sample),
        sample.lugar,
        sample.muestra,
        reference(sample).text,
        'Esta muestra no acredita que el agua sea segura.',
      ]
        .filter(Boolean)
        .join(' · ')
    : label + '. ' + current.resumen
  return (
    <Dialog>
      <DialogTrigger className="explorerShare">
        <RiShareFill aria-hidden /> Compartir
      </DialogTrigger>
      <DialogContent className="shareSheet explorerShareSheet">
        <DialogTitle>Compartir {sample ? 'medición' : 'caso'}</DialogTitle>
        <ImageActions
          key={url}
          label={label}
          text={text}
          url={url}
          name={'alerta-' + current.id + '-' + (sample?.fecha ?? 'hitos')}
          makeImage={() =>
            import('@/rios/image').then(({ caseImage }) =>
              caseImage(current, sample),
            )
          }
        />
      </DialogContent>
    </Dialog>
  )
}

function Stations({ stations }: Pick<RiverRecord, 'stations'>) {
  if (!stations.length) return null
  const source = stations[0]
  return (
    <details className="caseEvidence caseStations">
      <summary>Estaciones de referencia de la DGA ({stations.length})</summary>
      <div>
        <p>
          Estas estaciones de la Dirección General de Aguas están en el río. El
          listado no indica si se usaron para investigar este caso ni si
          operaban ese día.
        </p>
        <ul>
          {stations.map((s) => (
            <li key={s.codigo}>
              <b>{s.nombre}</b> · {s.codigo}
              <span>
                {s.latitud}°, {s.longitud}° · Fila {s.fila}
              </span>
            </li>
          ))}
        </ul>
        <a href={source.url}>
          Listado nacional de la DGA del {date(source.fecha)} (Excel)
        </a>
        <p>Hoja Nacional · Consultada el {date(source.consulta)}</p>
      </div>
    </details>
  )
}

function comparisonTitle({ status, levels }: ReturnType<typeof reference>) {
  const direction =
    status === 'above'
      ? 'Sobre el'
      : status === 'below'
        ? 'Bajo el'
        : levels.length === 2
          ? 'Dentro del'
          : 'En el'
  if (status === 'unknown')
    return levels.length ? 'Sin conclusión' : 'Sin referencia'
  return (
    direction + (levels.length === 2 ? ' rango de riego' : ' límite de riego')
  )
}

function ResultSummary({ sample }: { sample: Result }) {
  const result = regionalReading(sample)
  const comparison = reference(sample)
  const { levels } = comparison
  const tone =
    result.tone === 'ok'
      ? 'within'
      : result.tone === 'high'
        ? 'above'
        : 'neutral'
  const title = comparisonTitle(comparison)
  const detail = !result.limit
    ? 'No hay un límite verificado para este resultado.'
    : levels.length === 2
      ? 'Rango de pH de ' + result.limit
      : sample.signo !== '='
        ? 'Límite de ' + result.limit + ' · Valor exacto desconocido'
        : (result.factor && result.factor !== '> 1'
            ? result.factor + ' veces el límite'
            : num(Number(((sample.valor / levels[0]) * 100).toFixed(2))) +
              ' % del límite') +
          ' (' +
          result.limit +
          ')'
  return (
    <div className="caseResult" aria-live="polite" aria-atomic="true">
      <span className="sr-only">
        {sample.lugar} · {sample.parametro} · {date(sample.fecha)} {sample.hora}{' '}
        · {sourceTitle(sample)}
      </span>
      <ReadingSummary
        key={sampleId(sample)}
        title={title}
        tone={tone}
        unit={result.unit}
        detail={
          (laboratory(sample) ? 'Preliminar · Según la PUCV · ' : '') + detail
        }
      >
        {result.amount}
      </ReadingSummary>
      {sample.parametro === 'Coliformes fecales' && levels.length > 0 && (
        <p className="ex-note">
          Solo para regar frutas y verduras que crecen a ras de suelo y suelen
          comerse crudas.
        </p>
      )}
    </div>
  )
}

function CaseMethods({ sample, count }: { sample: Result; count: number }) {
  return (
    <>
      <Source key={sampleId(sample)} item={sample} />
      <details className="caseEvidence">
        <summary>Método y descarga</summary>
        <div>
          {sample.muestra && <p>{sample.muestra}</p>}
          <p>
            {sample.metodo ?? 'Método sin informar'} ·{' '}
            {sample.hora ? 'Hora de Chile' : 'Hora de muestreo sin informar'}
          </p>
          {sample.fraccion && <p>Fracción {sample.fraccion}</p>}
          {sample.original && (
            <p>
              Valor en el documento · {sample.signo === '=' ? '' : sample.signo}
              {sample.original}
              {unitLabel(sample)}
            </p>
          )}
          {reference(sample).levels.length > 0 && (
            <a
              href={
                irrigationStandard +
                (sample.parametro === 'pH'
                  ? '#page=7'
                  : sample.parametro === 'Coliformes fecales'
                    ? '#page=9'
                    : '#page=8')
              }
              target="_blank"
              rel="noreferrer"
            >
              Referencia para riego · NCh 1333, sección 6
            </a>
          )}
          <a href={'/series/rios/' + sample.caso + '.csv'} download>
            <RiDownload2Line aria-hidden /> Descargar los {count} resultados del
            caso en CSV
          </a>
        </div>
      </details>
    </>
  )
}

function chooseDate(row: Result) {
  return [
    date(row.fecha),
    row.hora && row.hora + ' h',
    laboratory(row) ?? row.muestra,
  ]
    .filter(Boolean)
    .join(' · ')
}

function TableReading({ row }: { row: Result }) {
  const comparison = reference(row)
  return (
    <td data-tone={comparison.tone}>
      {readingText(row)}
      <small>{comparisonTitle(comparison)}</small>
    </td>
  )
}

function ResultsTable({
  rows,
  sample,
  go,
}: {
  rows: Result[]
  sample: Result
  go: (r: Result) => void
}) {
  return (
    <table className="riverTable">
      <caption>
        {sample.parametro} · {study(sample)}
      </caption>
      <thead>
        <tr>
          <th>Fecha y lugar</th>
          <th>Resultado</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr
            key={sampleId(row)}
            aria-current={sample === row ? 'true' : undefined}
          >
            <td>
              <button type="button" onClick={() => go(row)}>
                {chooseDate(row)}
                <br />
                {row.lugar}
              </button>
            </td>
            <TableReading row={row} />
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Measurements({
  sample,
  data,
  search,
}: {
  sample: Result
  data: RiverRecord
  search?: string
}) {
  const { samples: rows, current } = data
  const studies = distinct(rows.map(study))
  const campaign = rows.filter((r) => study(r) === study(sample))
  const point = campaign.filter((r) => r.lugar === sample.lugar)
  const series = atSite(point, sample)
  const locations = distinct(campaign.map((r) => r.lugar))
  const parameters = distinct(point.map((r) => r.parametro))
  const params = new URLSearchParams(search)
  const mode = params.get('vista')
  const advanced = mode === 'tabla' || mode === 'comparar' || mode === 'grafico'
  const view = advanced ? mode : 'grafico'
  const lab = laboratory(sample)
  const limited =
    advanced &&
    params.get('periodo') === '7' &&
    series.length > 7 &&
    series.indexOf(sample) < 7
  const visible = limited ? series.slice(0, 7) : series
  // Las flechas y el teclado recorren el gráfico de izquierda a derecha.
  // Los análisis del mismo punto y día se identifican por laboratorio.
  const steps = lab ? visible : visible.toReversed()
  const index = steps.indexOf(sample)
  const matches = series.filter(
    (r) => r.fecha === sample.fecha && r.hora === sample.hora,
  )
  const stamp = (
    <>
      <time dateTime={sample.fecha}>{date(sample.fecha)}</time>
      {lab ? <> · {lab}</> : sample.hora ? ' · ' + sample.hora : ''}
      {!lab && matches.length > 1 && (
        <small className="ex-occurrence">
          {matches.indexOf(sample) + 1} de {matches.length}
        </small>
      )}
    </>
  )
  const go = (row: Result, next = advanced ? view : '', limit = limited) => {
    const path = casePath(row.caso, row)
    const keepPeriod = limit && next && series.slice(0, 7).includes(row)
    visit(
      path + (next ? '&vista=' + next : '') + (keepPeriod ? '&periodo=7' : ''),
    )
  }
  function pick(list: Result[]) {
    const matching = list.filter(
      (r) =>
        r.parametro === sample.parametro &&
        r.fraccion === sample.fraccion &&
        r.unidad === sample.unidad,
    )
    const target = matching.length ? matching : list
    go(
      target.find(
        (r) =>
          r.fecha === sample.fecha &&
          r.hora === sample.hora &&
          laboratory(r) === laboratory(sample),
      ) ??
        target.find(
          (r) =>
            r.fecha === sample.fecha && laboratory(r) === laboratory(sample),
        ) ??
        target[0],
    )
  }
  // La comparación muestra la fecha de cada observación y nunca combina
  // matrices, unidades o fracciones. Para dos laboratorios se conserva la pareja.
  const peers = Array.from(
    new Map(
      campaign
        .filter((r) => comparable(sample, r))
        .toReversed()
        .map((r) => [r.lugar + (laboratory(r) ?? ''), r]),
    ).values(),
  ).toReversed()
  const others = peers.filter(
    (r) => r.lugar !== sample.lugar || laboratory(r) !== laboratory(sample),
  )
  const opening = params.has('dato') && params.get('dato') !== sampleId(sample)
  return (
    <section className="caseMeasurements">
      {opening && (
        <p role="status">
          Esa medición no está disponible. Se muestra la toma más reciente de
          este río.
        </p>
      )}
      <div className="ex-explain">
        <p>
          Agua del {current!.nombre} en el cauce. Una toma aislada no acredita
          que el agua sea segura.
        </p>
        {studies.length > 1 && (
          <label className="ex-study">
            Estudio<span>{study(sample)}</span>
            <RiArrowDropDownLine aria-hidden />
            <select
              aria-label="Estudio"
              title={study(sample)}
              value={study(sample)}
              onChange={(e) =>
                go(rows.find((r) => study(r) === e.target.value)!)
              }
            >
              {studies.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
        )}
      </div>
      <div className="ex-graph">
        <div className="ex-split ex-head">
          <div className="ex-where">
            <div className="ex-site">
              <RiMapPin2Line aria-hidden />
              <InlineChoice
                label="Punto de muestreo"
                value={sample.lugar}
                caption={shortPlace(sample, current!.nombre) || sample.lugar}
                choices={locations.map((v) => [v, v])}
                onPick={(name) =>
                  pick(campaign.filter((r) => r.lugar === name))
                }
              />
            </div>
            <div className="ex-element">
              <InlineChoice
                label="Parámetro"
                value={sample.parametro}
                choices={parameters.map((v) => [v, v])}
                onPick={(name) =>
                  pick(point.filter((r) => r.parametro === name))
                }
              />
            </div>
          </div>
          <div className="ex-step caseSteps">
            {series.length > 1 ? (
              <>
                <button
                  aria-label="Resultado anterior"
                  aria-disabled={!index}
                  onClick={() => index > 0 && go(steps[index - 1])}
                >
                  <RiArrowLeftSLine aria-hidden />
                </button>
                <label>
                  <span key={sampleId(sample)}>
                    {stamp}
                    <RiArrowDropDownLine aria-hidden />
                  </span>
                  <select
                    aria-label={lab ? 'Laboratorio' : 'Fecha y muestra'}
                    value={sampleId(sample)}
                    onChange={(e) =>
                      go(series.find((s) => sampleId(s) === e.target.value)!)
                    }
                  >
                    {series.map((row) => (
                      <option key={sampleId(row)} value={sampleId(row)}>
                        {laboratory(row) ?? chooseDate(row)}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  aria-label="Resultado siguiente"
                  aria-disabled={index === steps.length - 1}
                  onClick={() =>
                    index < steps.length - 1 && go(steps[index + 1])
                  }
                >
                  <RiArrowRightSLine aria-hidden />
                </button>
              </>
            ) : (
              <span>{stamp}</span>
            )}
          </div>
        </div>
        <ResultSummary sample={sample} />
        <Chart rows={steps} selected={sample} go={go} />
        {matches.length > 1 && !lab && sample.muestra && (
          <p className="ex-note">{sample.muestra}</p>
        )}
        {series.length === 1 && (
          <p className="ex-note">
            Solo hay una toma para este parámetro en este punto.
          </p>
        )}
      </div>
      <details
        className="ex-advanced dataViews"
        open={advanced}
        onToggle={(e) => {
          if (e.currentTarget.open !== advanced)
            go(sample, e.currentTarget.open ? 'grafico' : '')
        }}
      >
        <summary>
          <RiEqualizerLine aria-hidden />
          Opciones avanzadas
          <RiArrowDropDownLine aria-hidden />
        </summary>
        <div className="ex-controls">
          <div className="ex-split ex-tools">
            <ViewModes label="Vista de las mediciones">
              {(
                [
                  ['grafico', 'Gráfico', RiLineChartLine],
                  ['comparar', 'Comparar', RiArrowLeftRightLine],
                  ['tabla', 'Tabla', RiTableView],
                ] as const
              ).map(([v, label, Icon]) => (
                <button
                  key={v}
                  aria-pressed={view === v}
                  onClick={() => go(sample, v)}
                >
                  <Icon aria-hidden />
                  {label}
                </button>
              ))}
            </ViewModes>
            {series.length > 7 && view !== 'comparar' && (
              <div className="ex-modes" role="group" aria-label="Período">
                <button
                  aria-pressed={limited}
                  onClick={() =>
                    go(
                      series.indexOf(sample) < 7 ? sample : series[0],
                      view,
                      true,
                    )
                  }
                >
                  Últimas 7 tomas
                </button>
                <button
                  aria-pressed={!limited}
                  onClick={() => go(sample, view, false)}
                >
                  Todas
                </button>
              </div>
            )}
          </div>
        </div>
        <div className="readingView" key={view}>
          {view === 'tabla' ? (
            <ResultsTable rows={visible} sample={sample} go={go} />
          ) : view === 'comparar' ? (
            others.length ? (
              <>
                <p>
                  Tu muestra y la última de cada punto o laboratorio del mismo
                  estudio. Las fechas pueden ser distintas.
                </p>
                <ResultsTable
                  rows={[sample, ...others]}
                  sample={sample}
                  go={go}
                />
              </>
            ) : (
              <p>No hay otro punto o laboratorio comparable en este estudio.</p>
            )
          ) : (
            <>
              <p>
                {sample.lugar} · {study(sample)}
              </p>
              <p>
                {lab
                  ? 'Cada barra muestra el resultado de un laboratorio para este punto y fecha.'
                  : visible.length === 1
                    ? 'La fuente informa una sola toma.'
                    : visible.length +
                      ' resultados del ' +
                      date(steps[0].fecha) +
                      ' al ' +
                      date(visible[0].fecha) +
                      '. Las fechas siguen el calendario de muestreo.'}
              </p>
              {sample.alcance && <p>{sample.alcance}</p>}
            </>
          )}
        </div>
      </details>
      <div className="caseAdvanced">
        {sample.caso === 'maipo' && (
          <a className="link caseContact" href="/mediciones?estudio=cuncumen">
            Ver el pozo de Cuncumén antes del tratamiento{' '}
            <RiArrowRightLine aria-hidden />
          </a>
        )}
        <CaseMethods sample={sample} count={rows.length} />
        <Stations stations={data.stations} />
        {current?.pendiente && (
          <details className="caseEvidence">
            <summary>Qué falta por verificar</summary>
            <div>{current.pendiente}</div>
          </details>
        )}
      </div>
    </section>
  )
}

function RiverSources({ data }: { data: RiverRecord }) {
  const current = data.current!
  const groups = [
    ['Mediciones', data.samples],
    ['Cronología', current.hitos],
    ['Noticias', data.news],
  ] as const
  return (
    <section className="regionalSources">
      <div className="sectionIntro regionalIntro illustratedIntro">
        <SectionArt name="fuentes" />
        <span className="eyebrow">Fuentes</span>
        <h1>{current.nombre}</h1>
        <p>
          Abre cada documento para revisar su procedencia. Cada medición indica
          la página o fila que respalda su valor.
        </p>
      </div>
      {groups.map(([name, items]) => {
        const unique = [...new Map(items.map((e) => [e.url, e])).values()]
        return (
          unique.length > 0 && (
            <section key={name}>
              <h2>{name}</h2>
              {unique.map((item) => (
                <Source
                  item={item}
                  key={item.url}
                  title={
                    'titulo' in item
                      ? date(item.fecha) + ' · ' + item.titulo
                      : item.fuente +
                        ' · ' +
                        item.documento +
                        (item.url.includes('/archivo_json_')
                          ? ' · ' + item.parametro
                          : '')
                  }
                />
              ))}
            </section>
          )
        )
      })}
      <details className="caseEvidence">
        <summary>Cómo se compara cada medición</summary>
        <div>
          <p>
            La cifra en rojo indica que ese resultado supera un máximo o queda
            fuera del rango. La ficha indica si el valor está bajo el máximo,
            en el límite o dentro del rango. También señala cuando falta una
            referencia comparable.
          </p>
          <p>
            La comparación es para riego. No describe la calidad de toda el
            agua. Los puntos vacíos del gráfico representan umbrales del
            laboratorio. El valor exacto se desconoce.
          </p>
          <a href={irrigationStandard + '#page=7'}>
            NCh 1333, sección 6 y tabla 1 · Universidad de Chile
          </a>
          <a href="https://ecommerce.inn.cl/nch13331978-mod.198741267">
            Vigencia de la norma · Instituto Nacional de Normalización
          </a>
        </div>
      </details>
      <Stations stations={data.stations} />
      <p className="caseNote">
        Las muestras representan un punto y una fecha. El último dato disponible
        puede ser histórico.
      </p>
      <details className="caseEvidence" id="fotografia">
        <summary>Fotografía de portada</summary>
        <div>
          <PhotoCredits river={current.id} />
          <a href="/fuentes?seccion=recorrido-en-3d">Imágenes satelitales y relieve en 3D</a>
        </div>
      </details>
      <details className="caseEvidence">
        <summary>Créditos de los retratos presidenciales</summary>
        <div>
          <PortraitCredits />
        </div>
      </details>
    </section>
  )
}

function Overview({ data, search, options, actualidad }: { data: RiverRecord; search?: string; options: RiverOption[]; actualidad?: Actualidad }) {
  const current = data.current!
  return (
    <>
      <RegionalHero data={data} search={search} rivers={options} />
      <div className="wrap riverCase">
        <RiverUpdates items={actualidad} />
        <Topics river={current} />
        <p className="introSummary">{current.resumen}</p>
        <p className="caseNote">
          Cada resultado describe un parámetro en un punto y una fecha. Una sola
          muestra no acredita que el agua sea segura.{' '}
          <a className="link" href={sectionPath(current.id, 'fuentes')}>
            Ver fuentes y metodología
          </a>
          .
        </p>
        <a
          className="link caseContact"
          href={scopedPath(current.id, 'contacto')}
        >
          Aportar una fuente o proponer una corrección
        </a>
      </div>
    </>
  )
}

const Rivers: PageComponent = ({ rivers, actualidad, timeline, search, data: snapshot, options = [] }) => {
  const data = rivers!
  const { current, samples, section } = data
  if (!current)
    return <Atlas data={data} snapshot={snapshot} search={search ?? ''} />
  if (section === 'cronologia')
    return <Timeline current={current} timeline={timeline} />
  if (section === 'noticias') return <News rivers={data} search={search} />
  if (section === 'fuentes') return <RiverSources data={data} />
  if (section === 'rio') return <Overview data={data} search={search} options={options} actualidad={actualidad} />
  const params = new URLSearchParams(search)
  const sample = choose(samples, params.get('dato'))
  return (
    <section className="explorer riverMeasurements" id="mediciones">
      <div className="ex-split ex-intro">
        <div className="illustratedIntro regionalReadingTitle">
          <SectionArt name="mediciones" />
          <h1>Mediciones</h1>
        </div>
        <ShareCase current={current} sample={sample} />
      </div>
      {sample ? (
        <Measurements data={data} sample={sample} search={search} />
      ) : (
        <p role="status">{current.pendiente}</p>
      )}
      <a className="link caseContact" href={scopedPath(current.id, 'contacto')}>
        Aportar una fuente o proponer una corrección
      </a>
    </section>
  )
}
export default Rivers
