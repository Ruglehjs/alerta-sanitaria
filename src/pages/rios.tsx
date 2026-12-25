import { useState } from 'react'
import {
  RiArrowDownSLine,
  RiArrowLeftLine,
  RiArrowRightLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiShareFill,
  RiDownload2Line,
  RiMapPin2Line,
} from '@remixicon/react'
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { ImageActions } from '@/components/ImageActions'
import { date } from '@/data'
import { visit, type PageComponent } from '@/navigation'
import {
  casePath,
  quantity,
  sampleId,
  unitLabel,
  readingText,
  type Result,
  type RiverCase,
  type RiverRecord,
  type Evidence,
} from '@/rios/model'
import regions from '@/rios/regiones.json'
import '@/explorer/export.css'
import '@/rios/rios.css'

type Item = {
  id: string
  nombre: string
  region: string
  href: string
  label: string
}

function directory(data: RiverRecord): Item[] {
  const north = Object.keys(regions)
  return [
    {
      id: 'mapocho',
      nombre: 'Río Mapocho',
      region: 'Metropolitana',
      href: '/',
      label: 'Monitoreo y cronología',
    },
    {
      id: 'maipo',
      nombre: 'Río Maipo',
      region: 'Valparaíso',
      href: '/mediciones?estudio=maipo',
      label: 'Estudio preliminar de la PUCV y la UPLA',
    },
    ...data.directory.map((item) => ({
      ...item,
      href: casePath(item.id),
      label: [
        item.samples ? item.samples + ' resultados' : '',
        item.events + (item.events === 1 ? ' hito' : ' hitos'),
      ]
        .filter(Boolean)
        .join(' · '),
    })),
  ].sort(
    (a, b) =>
      north.indexOf(a.region) - north.indexOf(b.region) ||
      a.nombre.localeCompare(b.nombre, 'es'),
  )
}

function chooseRiver(items: Item[], id: string) {
  const item = items.find((c) => c.id === id)
  visit(item?.href ?? '/rios')
}

function Atlas({ items, search }: { items: Item[]; search: string }) {
  const filter = new URLSearchParams(search).get('region')
  const covered = new Set(items.map((c) => c.region))
  const region = filter && covered.has(filter) ? filter : ''
  const [highlight, setHighlight] = useState('')
  const visible = items.filter((c) => !region || c.region === region)
  const selected = highlight || region
  function select(next: string) {
    setHighlight('')
    visit('/rios' + (next ? '?' + new URLSearchParams({ region: next }) : ''))
  }
  return (
    <section className="atlas">
      <div className="atlasIntro">
        <div>
          <h1>Ríos de Chile</h1>
          <p>
            Elige un río para consultar sus mediciones o reconstruir qué pasó.
            Cada caso tiene sus propias fechas y fuentes.
          </p>
        </div>
        <label className="caseSelect">
          Región
          <select value={region} onChange={(e) => select(e.target.value)}>
            <option value="">Todas las regiones</option>
            {[...covered].map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="atlasBody">
        <figure className="country">
          <svg
            viewBox="0 0 150 630"
            role="img"
            aria-label="Chile continental. Las regiones destacadas tienen fichas en el sitio."
          >
            {Object.entries(regions).map(([name, d]) => (
              <path
                key={name}
                d={d}
                className={
                  name === selected
                    ? 'current'
                    : covered.has(name)
                      ? 'covered'
                      : ''
                }
                onMouseEnter={() => {
                  if (covered.has(name)) setHighlight(name)
                }}
                onMouseLeave={() => setHighlight('')}
                onClick={
                  covered.has(name)
                    ? () => select(region === name ? '' : name)
                    : undefined
                }
              >
                <title>{name}</title>
              </path>
            ))}
          </svg>
          <figcaption>
            <span /> Regiones con fichas
          </figcaption>
        </figure>
        <div className="atlasDirectory">
          <div className="atlasCaption" aria-live="polite">
            <span>{region || 'De norte a sur'}</span>
            {region && <button onClick={() => select('')}>Ver todas</button>}
          </div>
          <ul key={region}>
            {visible.map((item) => (
              <li key={item.id}>
                <a
                  href={item.href}
                  onPointerEnter={() => setHighlight(item.region)}
                  onPointerLeave={() => setHighlight('')}
                  onFocus={() => setHighlight(item.region)}
                  onBlur={() => setHighlight('')}
                >
                  <span className="atlasLocation">{item.region}</span>
                  <strong>{item.nombre}</strong>
                  <small>{item.label}</small>
                  <RiArrowRightLine aria-hidden />
                </a>
              </li>
            ))}
          </ul>
          <p className="caseNote">
            El mapa indica dónde hay casos documentados. El color no representa
            la calidad del agua.
          </p>
        </div>
      </div>
    </section>
  )
}

function Source({ item }: { item: Evidence }) {
  return (
    <details className="caseEvidence">
      <summary>Fuente y documento</summary>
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
function Choice({
  label,
  value,
  values,
  change,
}: {
  label: string
  value: string
  values: string[]
  change: (v: string) => void
}) {
  return (
    <label className="caseSelect">
      {label}
      {values.length === 1 ? (
        <strong>{value}</strong>
      ) : (
        <select value={value} onChange={(e) => change(e.target.value)}>
          {values.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      )}
    </label>
  )
}

function Measurements({ sample, rows }: { sample: Result; rows: Result[] }) {
  const sameSite = rows.filter((p) => p.lugar === sample.lugar)
  const sameSeries = sameSite.filter((p) => p.parametro === sample.parametro)
  const index = rows.indexOf(sample)
  const go = (row: Result) => visit(casePath(row.caso, row))
  function pick(choices: Result[]) {
    go(
      choices.find(
        (r) =>
          r.fecha === sample.fecha &&
          r.parametro === sample.parametro &&
          r.muestra === sample.muestra,
      ) ??
        choices.find(
          (r) => r.fecha === sample.fecha && r.parametro === sample.parametro,
        ) ??
        choices.find((r) => r.parametro === sample.parametro) ??
        choices.find((r) => r.fecha === sample.fecha) ??
        choices[0],
    )
  }
  return (
    <section className="caseMeasurements" aria-labelledby="mediciones">
      <div className="caseTop">
        <h2 id="mediciones">Mediciones históricas</h2>
        <div className="caseSteps">
          <button
            aria-label="Resultado anterior"
            disabled={index === 0}
            onClick={() => go(rows[index - 1])}
          >
            <RiArrowLeftSLine />
          </button>
          <span>
            {index + 1} de {rows.length}
          </span>
          <button
            aria-label="Resultado siguiente"
            disabled={index === rows.length - 1}
            onClick={() => go(rows[index + 1])}
          >
            <RiArrowRightSLine />
          </button>
        </div>
      </div>
      <div className="caseChoices">
        <Choice
          label="Punto de muestreo"
          value={sample.lugar}
          values={distinct(rows.map((s) => s.lugar))}
          change={(site) => pick(rows.filter((s) => s.lugar === site))}
        />
        <Choice
          label="Parámetro"
          value={sample.parametro}
          values={distinct(sameSite.map((s) => s.parametro))}
          change={(key) => pick(sameSite.filter((s) => s.parametro === key))}
        />
        {sameSeries.length > 1 && (
          <label className="caseSelect">
            Muestreo
            <select
              value={sampleId(sample)}
              onChange={(e) =>
                go(sameSeries.find((s) => sampleId(s) === e.target.value)!)
              }
            >
              {sameSeries.map((s) => (
                <option key={sampleId(s)} value={sampleId(s)}>
                  {date(s.fecha)}
                  {s.hora ? ' · ' + s.hora : ''}
                  {s.muestra ? ' · ' + s.muestra : ''}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <div className="caseResult" aria-live="polite" aria-atomic="true">
        <div key={sampleId(sample)}>
          <p>
            <time dateTime={sample.fecha}>{date(sample.fecha)}</time>
            {sample.hora && ' · ' + sample.hora + ' h'} · {sample.lugar}
          </p>
          <strong className="caseValue">
            {quantity(sample)}
            <small>{unitLabel(sample)}</small>
          </strong>
          <b>{sample.parametro}</b>
          {sample.signo !== '=' && (
            <p>
              El informe indica {sample.signo === '<' ? 'menos de ' : 'más de '}
              {readingText(sample).slice(1)}. El valor exacto se desconoce.
            </p>
          )}
          {sample.muestra && <p>{sample.muestra}</p>}
        </div>
      </div>
      <p className="caseNote">
        Sin un límite de uso verificado para esta medición. El resultado
        histórico no permite saber si el agua es segura hoy.
      </p>
      <Source key={sampleId(sample)} item={sample} />
      <details className="caseEvidence">
        <summary>Método y descarga</summary>
        <div>
          <p>
            {sample.metodo ?? 'Método sin informar'} ·{' '}
            {sample.hora ? 'Hora de Chile' : 'Hora de muestreo sin informar'}
          </p>
          <a href={'/series/rios/' + sample.caso + '.csv'} download>
            <RiDownload2Line aria-hidden /> Descargar los {rows.length}{' '}
            resultados del caso en CSV
          </a>
        </div>
      </details>
    </section>
  )
}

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
    ? [current.nombre, sample.parametro, date(sample.fecha)].join(' · ')
    : current.nombre + ' · ' + current.region
  const text = sample
    ? [
        label,
        readingText(sample),
        sample.lugar,
        sample.muestra,
        'Resultado histórico sin referencia de uso aplicada.',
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

const Rivers: PageComponent = ({ rivers, search }) => {
  const data = rivers!
  const items = directory(data)
  const { current, samples, stations } = data
  if (!current) return <Atlas items={items} search={search ?? ''} />
  const id = new URLSearchParams(search).get('dato')
  const sample = samples.find((s) => sampleId(s) === id) ?? samples[0]
  return (
    <section className="riverCase" key={current.id}>
      <div className="caseBar">
        <a href="/rios">
          <RiArrowLeftLine aria-hidden /> Ríos de Chile
        </a>
        <label>
          Cambiar río <RiArrowDownSLine aria-hidden />
          <select
            aria-label="Cambiar río"
            value={current.id}
            onChange={(e) => chooseRiver(items, e.target.value)}
          >
            {items.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nombre}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="caseTitle">
        <div>
          <span>{current.region}</span>
          <h1>{current.nombre}</h1>
        </div>
        <ShareCase current={current} sample={sample} />
      </div>
      <div className="caseLead">
        <p>
          <RiMapPin2Line aria-hidden /> {current.lugar}
        </p>
        <p>{current.resumen}</p>
      </div>
      {id && (!sample || id !== sampleId(sample)) && (
        <p role="status">
          Ese resultado no está disponible.{' '}
          {sample && 'Se muestra el primero de la ficha.'}
        </p>
      )}
      <div className="caseColumns">
        <div>
          {sample ? (
            <Measurements rows={samples} sample={sample} />
          ) : (
            <section className="caseMeasurements">
              <h2 id="mediciones">Mediciones pendientes</h2>
              <p>{current.pendiente}</p>
            </section>
          )}
          {sample && (
            <p className="casePending">
              <b>Qué falta por verificar</b>
              {current.pendiente}
            </p>
          )}
          <Stations stations={stations} />
        </div>
        <section aria-labelledby="cronologia" className="caseTimeline">
          <h2 id="cronologia">Cronología</h2>
          <ol>
            {current.hitos.map((item) => (
              <li key={item.fecha + item.titulo}>
                <time dateTime={item.fecha}>{date(item.fecha)}</time>
                <h3>{item.titulo}</h3>
                <p>{item.texto}</p>
                <Source item={item} />
              </li>
            ))}
          </ol>
        </section>
      </div>
      <a className="link" href="/contacto">
        Aportar una fuente o proponer una corrección
      </a>
    </section>
  )
}
export default Rivers
