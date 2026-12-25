import {
  useMemo,
  useRef,
  useEffect,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react'
import {
  RiArrowLeftRightLine,
  RiCalendarLine,
  RiLineChartLine,
  RiTableView,
  RiArrowDropDownLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiInformationLine,
  RiCheckLine,
  RiAlertLine,
  RiMapPin2Line,
  RiEqualizerLine,
  RiFloodLine,
  RiPlantLine,
  RiDropLine,
  RiRestaurantLine,
  RiMistLine,
} from '@remixicon/react'
import { visit, type PageComponent } from '@/navigation'
import { date, num, ficha, hour } from '@/data'
import { assemble, selectionFor } from '@/explorer/series'
import { Pages } from '@/Pages'
import { Share } from '@/explorer/Export'
import { Plot } from '@/explorer/Plot'
import {
  areas,
  keyAt,
  labName,
  link,
  parameter,
  place,
  pretty,
  resolveQuery,
  studyDays,
  selectData,
  span,
  short,
  stamp,
  studyURL,
  unique,
  type Model,
  type Selection,
} from '@/explorer/model'
import { StudyDetails, Sources } from '@/explorer/Details'
import type { Display, Reading, Study, Area, Series } from '@/explorer/types'
import { FoodStudy } from '@/components/FoodStudy'
import { GateDetails, CanalDetails } from '@/explorer/WaterContext'
import { NetworkDetails } from '@/explorer/NetworkDetails'
import { verdict } from '@/explorer/verdict'
import '@/explorer/explorer.css'

function Picker({
  label,
  value,
  choices,
  onPick,
}: {
  label: string
  value: string
  choices: [string, string][]
  onPick: (id: string) => void
}) {
  return (
    <label className="ex-picker">
      {label}
      <span>
        <select
          aria-label={label}
          value={value}
          title={choices.find(([k]) => k === value)?.[1]}
          disabled={choices.length < 2}
          onChange={(e) => onPick(e.target.value)}
        >
          {choices.map(([key, name]) => (
            <option key={key} value={key}>
              {name}
            </option>
          ))}
        </select>
        {choices.length > 1 && <RiArrowDropDownLine aria-hidden />}
      </span>
    </label>
  )
}

function PairStatus({
  display,
  reading,
}: {
  display: Display
  reading: Reading
}) {
  const { title, tone } = verdict(display, reading)
  return (
    <span className="ex-pair-status" data-tone={tone}>
      {title}
    </span>
  )
}

function Values({ display }: { display: Display }) {
  const { primary, secondary, selected: r, unit } = display
  if (secondary) {
    const col = (series: Series) => {
      const readings = series.points.filter((p) => p.day === r.day)
      const methods = unique(
        readings.map((p) =>
          p.method === 'Sin informar' ? 'Método sin informar' : p.method,
        ),
      )
      return (
        <div>
          <strong>
            <i />
            {primary.study === secondary.study
              ? series.label
              : series.study.short}
          </strong>
          <div>
            {readings.length === 1 ? (
              <>
                <span className="ex-number">
                  {readings[0].raw} <small>{unit}</small>
                </span>
                <PairStatus display={display} reading={readings[0]} />
                <span className="ex-method">
                  {readings[0].time ? readings[0].time + ' h' : 'Sin hora'} ·{' '}
                  {methods[0]}
                </span>
              </>
            ) : (
              <>
                {readings.map((p, i) => (
                  <div className="ex-subsample" key={i}>
                    <span>
                      {series.study.mode === 'labs'
                        ? labName(p)
                        : p.time || 'Sin hora'}
                    </span>
                    <b>{pretty(p)}</b>
                    <PairStatus display={display} reading={p} />
                  </div>
                ))}
                <span className="ex-method">{methods.join(' · ')}</span>
              </>
            )}
          </div>
        </div>
      )
    }
    return (
      <div className="ex-pair">
        {col(primary)}
        {col(secondary)}
        {unique(
          [primary, secondary].flatMap((series) =>
            series.study.id === 'sma'
              ? series.points
                  .filter((p) => p.day === r.day && p.note)
                  .map((p) => series.label + ' · ' + p.note)
              : [],
          ),
        ).map((note) => (
          <p className="ex-caution" key={note}>
            {note}
          </p>
        ))}
      </div>
    )
  }

  const result = verdict(display)
  const network = primary.study.area === 'potable'
  const Icon =
    result.tone === 'above'
      ? RiAlertLine
      : result.tone === 'within' && !network
        ? RiCheckLine
        : RiInformationLine
  const title =
    network && result.tone !== 'neutral'
      ? display.parameter.replace(' total', '') +
        ' ' +
        result.title.replace(' de agua potable', '').toLowerCase()
      : result.title
  const detail =
    network && result.tone !== 'neutral'
      ? 'Solo para esta muestra de la red.'
      : result.detail
  return (
    <div className="ex-reading" data-tone={result.tone}>
      <div className="ex-verdict">
        <strong>
          <Icon aria-hidden />
          {title}
        </strong>
        <span>{detail}</span>
      </div>
      <span className="ex-number">
        {r.value === null ? (
          <>
            <small>Menos de </small>
            {r.raw.slice(1).trim()}
          </>
        ) : (
          r.raw
        )}{' '}
        <small>{unit}</small>
      </span>
    </div>
  )
}

function Insight({ display }: { display: Display }) {
  const { primary, secondary, selected: r } = display
  const { points, study } = primary
  const prev = points[points.indexOf(r) - 1]
  let message = study.info,
    note = r.note
  if (secondary) {
    note = undefined
    message =
      study.mode === 'labs'
        ? 'Cada símbolo identifica un punto del río. El eje inferior muestra qué laboratorio analizó el agua.'
        : study === secondary.study
          ? 'Cada símbolo identifica un lugar. Las horas pueden variar entre puntos del mismo día.'
          : 'Son tomas independientes en ' +
            primary.label +
            '. Los horarios y métodos de análisis son distintos.'
  } else if (study.area === 'potable') {
    message =
      points.filter((p) => p.value === null).length +
      ' de ' +
      points.length +
      ' resultados visibles tienen el signo «<».'
    note =
      'Puede haber varias tomas por día y comuna. Cada fila corresponde a un resultado del laboratorio.'
  } else if (r.value === null) {
    message =
      'El valor real es inferior a ' +
      pretty(r).slice(1) +
      '. No se puede calcular una variación exacta.'
  } else if (study.id === 'peak') {
    message =
      'El gráfico original del 22 de diciembre no tiene cifra rotulada. El máximo del 24 abarca hasta las 12:00.'
  } else if (
    (study.id === 'sma' || study.id === 'anam') &&
    prev &&
    prev.value !== null &&
    prev.value > 0 &&
    r.parameter !== 'ph' &&
    Date.parse(r.day) - Date.parse(prev.day) <= 86400000
  ) {
    const pct = (r.value / prev.value - 1) * 100
    const when =
      r.day === prev.day ? 'las ' + prev.time : 'al ' + short(prev.day)
    const change =
      pct === 0
        ? 'Sin variación'
        : Math.abs(pct) < 0.05
          ? 'Cambio inferior al 0,1 %'
          : (pct > 0 ? 'Subió ' : 'Bajó ') +
            num(+Math.abs(pct).toFixed(1), 1) +
            ' %'
    message =
      change +
      ' respecto ' +
      (r.day === prev.day ? 'de ' : '') +
      when +
      ' (' +
      pretty(prev) +
      ').'
    if (study.id === 'sma' && !note) {
      const high = points.reduce((a, b) =>
        (a.value ?? -1) > (b.value ?? -1) ? a : b,
      )
      note =
        'Máximo cuantificado del período · ' +
        pretty(high) +
        ' el ' +
        short(high.day) +
        '.'
    }
  }
  return (
    <div className="ex-insight">
      <RiInformationLine aria-hidden />
      <div>
        {message}
        {note && <p>{note}</p>}
      </div>
    </div>
  )
}
function Readings({
  model,
  onPick,
  href,
}: {
  model: Model
  href: (page: number) => string
  onPick: (r: Reading) => void
}) {
  const { primary, selected, parameter, unit } = model.display
  const points = primary.points.slice().reverse()
  const byField = points.length <= 2
  const dateLink = (p: Reading) => (
    <button
      className="ex-link"
      onClick={() => onPick(p)}
      aria-label={
        'Ver ' +
        stamp(p) +
        (primary.study.mode === 'labs' ? ' · ' + p.sample : '') +
        ' en gráfico'
      }
    >
      {short(p.day)}
    </button>
  )
  const fields: [string, (p: Reading) => ReactNode][] = [
    ['Hora', (p) => p.time || '—'],
    ['Resultado', (p) => <strong>{p.raw}</strong>],
    ['Referencia', (p) => verdict(model.display, p).title],
    [
      'Fuente',
      (p) => (
        <a href={p.url} target="_blank" rel="noreferrer">
          {p.sample || p.source}
        </a>
      ),
    ],
  ]
  if (byField) fields.unshift(['Lugar', () => primary.label])
  if (primary.study.mode === 'labs')
    fields.unshift(['Laboratorio', (p) => <strong>{labName(p)}</strong>])
  return (
    <div className="ex-table">
      <div className="ex-split">
        <strong>
          {parameter} {unit && '· ' + unit}
        </strong>
        <span>
          {model.total === 1
            ? '1 registro'
            : (model.pages > 1 ? points.length + ' de ' : '') +
              model.total +
              ' registros'}
        </span>
      </div>
      <div
        className="ex-scroll"
        tabIndex={0}
        role="region"
        aria-label="Tabla de resultados"
      >
        <table>
          <thead>
            <tr>
              <th scope="col">Fecha</th>
              {byField
                ? points.map((p, i) => (
                    <th scope="col" key={i}>
                      {dateLink(p)}
                    </th>
                  ))
                : fields.map(([name]) => (
                    <th scope="col" key={name}>
                      {name}
                    </th>
                  ))}
            </tr>
          </thead>
          <tbody key={link(model.state)}>
            {byField
              ? fields.map(([name, value]) => (
                  <tr key={name}>
                    <th scope="row">{name}</th>
                    {points.map((p, i) => (
                      <td key={i}>{value(p)}</td>
                    ))}
                  </tr>
                ))
              : points.map((p, i) => (
                  <tr key={i} data-active={p === selected}>
                    <td>{dateLink(p)}</td>
                    {fields.map(([name, value]) => (
                      <td key={name}>{value(p)}</td>
                    ))}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
      <Pages
        current={model.page}
        total={model.pages}
        href={href}
        label="Páginas de mediciones"
      />
      <p className="ex-note">
        Elige una fecha para verla en el gráfico. Hora de Chile.
      </p>
    </div>
  )
}

type Change = (next: Partial<Selection>) => void

function InlineChoice({
  label,
  choices,
  value,
  onPick,
}: {
  label: string
  choices: [string, string][]
  value: string
  onPick: (value: string) => void
}) {
  const current = choices.find(([key]) => key === value)?.[1]
  if (choices.length < 2) return <span key={value}>{current}</span>
  return (
    <label className="ex-choice">
      <span key={value}>{current}</span>
      <RiArrowDropDownLine aria-hidden />
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onPick(e.target.value)}
      >
        {choices.map(([key, name]) => (
          <option key={key} value={key}>
            {name}
          </option>
        ))}
      </select>
    </label>
  )
}

function Graph({
  model,
  change,
  notice,
}: {
  model: Model
  change: Change
  notice: string
}) {
  const { display, state, study, sites, keys } = model
  const { primary, secondary, selected } = display
  const labs = study.mode === 'labs'
  const entries =
    !secondary && state.period === '7' ? model.data : model.entries
  const index = entries.indexOf(selected)
  // El calendario incluye los días anteriores al primer bloque descargado.
  // Cargar esos resultados solo si la persona deja la semana de portada.
  const earlier =
    !secondary && state.period === '7'
      ? model.days.filter((d) => d < entries[0].day).reverse()
      : []
  const chooseDay = (day: string) => change({ ...keyAt(), period: 'todo', day })
  const canStep = entries.length > 1 || earlier.length > 0
  // La serie cambia con los filtros. Recorrerla solo renueva la lectura
  // y el marcador, sin desmontar el control que tiene el foco.
  const seriesKey = link({ ...state, ...keyAt() })
  const readingKey = link(state)
  const pick = (r: Reading) =>
    change({
      ...keyAt(r),
      ...(!secondary &&
        state.period === '7' &&
        !model.entries.includes(r) && { period: 'todo' as const }),
    })
  // Dentro de una misma hora puede haber varias muestras. El identificador
  // de laboratorio se conserva en la ficha y en el enlace compartido.
  const positions = new Map<Reading, string>()
  const byTime = new Map<string, Reading[]>()
  if (!secondary) {
    for (const row of entries) {
      const key = row.day + ' ' + row.time
      const group = byTime.get(key) ?? []
      group.push(row)
      byTime.set(key, group)
    }
    for (const group of byTime.values()) {
      if (group.length > 1)
        group.forEach((row, i) =>
          positions.set(row, i + 1 + ' de ' + group.length),
        )
    }
  }
  const siteLabel =
    study.area === 'potable'
      ? 'Comuna'
      : study.area === 'riego'
        ? 'Canal'
        : 'Punto de muestreo'
  return (
    <div className="ex-graph">
      <div className="ex-split ex-head">
        <div className="ex-where">
          <div className="ex-site">
            <RiMapPin2Line aria-hidden />
            <InlineChoice
              label={siteLabel}
              value={state.site}
              choices={sites.map((site) => [site, place(site)])}
              onPick={(site) =>
                change({
                  site,
                  view: 'grafico',
                  ...keyAt(),
                  sample: labs ? selected.sample : undefined,
                  day: selected.day,
                  time: selected.time,
                  peer: undefined,
                  peerSite: undefined,
                })
              }
            />
          </div>
          <div className="ex-element">
            <InlineChoice
              label="Parámetro"
              value={state.metal}
              choices={keys.map((key) => [key, parameter(key)])}
              onPick={(metal) =>
                change({
                  metal,
                  sample: labs ? selected.sample : undefined,
                  row: undefined,
                })
              }
            />
            {primary.study.mode === 'max' && (
              <span> · {selected.sample || 'Máximo diario'}</span>
            )}
            {study.id === 'siss' && <span> · Toma puntual</span>}
          </div>
        </div>
        <div className="ex-step">
          {index >= 0 && canStep && (
            <button
              aria-label="Medición anterior"
              disabled={!index && !earlier.length}
              onClick={() =>
                index ? pick(entries[index - 1]) : chooseDay(earlier[0])
              }
            >
              <RiArrowLeftSLine />
            </button>
          )}
          {canStep ? (
            <label>
              <span key={readingKey}>
                {secondary ? short(selected.day) : stamp(selected)}
                {labs
                  ? ' · ' + labName(selected)
                  : positions.has(selected) && (
                      <small className="ex-occurrence">
                        <span className="sr-only">Muestra </span>
                        {positions.get(selected)}
                      </small>
                    )}
                <RiArrowDropDownLine aria-hidden />
              </span>
              <select
                aria-label={labs ? 'Laboratorio' : 'Fecha de muestra'}
                value={index}
                onChange={(e) => {
                  const i = Number(e.target.value)
                  if (i < 0) chooseDay(earlier[-i - 1])
                  else pick(entries[i])
                }}
              >
                {entries
                  .map((p, i) => (
                    <option key={i} value={i}>
                      {date(p.day)}
                      {!secondary && p.time && ' · ' + p.time}
                      {labs
                        ? ' · ' + p.sample
                        : positions.has(p) && ' · Muestra ' + positions.get(p)}
                    </option>
                  ))
                  .reverse()}
                {earlier.map((d, i) => (
                  <option key={d} value={-i - 1}>
                    {date(d)}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <span key={readingKey}>
              {secondary ? short(selected.day) : stamp(selected)}
            </span>
          )}
          {canStep && (
            <button
              aria-label="Medición siguiente"
              disabled={index === entries.length - 1}
              onClick={() => pick(entries[index + 1])}
            >
              <RiArrowRightSLine />
            </button>
          )}
        </div>
      </div>
      <div aria-live="polite" aria-atomic="true">
        {notice && <p className="ex-notice">{notice}</p>}
        <Values key={readingKey} display={display} />
      </div>
      <Plot
        display={display}
        seriesKey={seriesKey}
        entries={model.entries}
        onPick={pick}
        onCloseCompare={() => change({ view: 'grafico' })}
      />
    </div>
  )
}

function StudyChoice({
  model,
  studies,
  change,
}: {
  model: Model
  studies: Study[]
  change: Change
}) {
  const { study, display } = model
  const choices = useMemo(
    () =>
      studies
        .filter((s) => s.area === study.area)
        .map((s) => {
          const days = studyDays(s)
          return {
            id: s.id,
            name: s.title + ' · ' + span(days[0], days.at(-1)!),
          }
        }),
    [studies, study.area],
  )
  if (choices.length < 2) return null
  return (
    <label className="ex-study">
      Estudio<span key={study.id}> · {study.title}</span>
      <RiArrowDropDownLine aria-hidden />
      <select
        aria-label="Estudio y fuente"
        title={study.title}
        value={study.id}
        onChange={(e) =>
          change({
            study: e.target.value,
            view: 'grafico',
            period: undefined,
            from: undefined,
            to: undefined,
            ...keyAt(),
            day: display.selected.day,
            time: display.selected.time,
          })
        }
      >
        {choices.map(({ id, name }) => (
          <option value={id} key={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  )
}

function Controls({ model, change }: { model: Model; change: Change }) {
  const { state, study, pairs, pair, days, daysLong } = model
  const { view, period, from, to } = state
  const compare = (i: number) =>
    change({
      view: 'comparar',
      peer: pairs[i].study.id,
      peerSite: pairs[i].site,
    })

  return (
    <div className="ex-controls">
      <div className="ex-split ex-tools">
        <div className="ex-modes" role="group" aria-label="Vista">
          <button
            aria-pressed={view === 'grafico'}
            onClick={() => change({ view: 'grafico' })}
          >
            <RiLineChartLine />
            Gráfico
          </button>
          {!!pairs.length && (
            <button
              aria-pressed={view === 'comparar'}
              onClick={() => compare(pair ? pairs.indexOf(pair) : 0)}
            >
              <RiArrowLeftRightLine />
              Comparar
            </button>
          )}
          <button
            aria-pressed={view === 'tabla'}
            onClick={() => change({ view: 'tabla' })}
          >
            <RiTableView />
            Tabla
          </button>
        </div>
        {!pair && days.length > 1 && (
          <div className="ex-range" role="group" aria-label="Período">
            <span>Período</span>
            {(['7', '30', 'todo'] as const)
              .filter((n) => n === 'todo' || daysLong > Number(n))
              .map((n) => (
                <button
                  key={n}
                  aria-pressed={period === n}
                  onClick={() => change({ period: n, ...keyAt() })}
                >
                  {n === 'todo' ? 'Todo' : n + ' días'}
                </button>
              ))}
            <button
              aria-label="Elegir fechas"
              title="Elegir fechas"
              aria-pressed={period === 'fechas'}
              onClick={() =>
                change({
                  period: 'fechas',
                  from: model.range[0],
                  to: model.range[1],
                })
              }
            >
              <RiCalendarLine aria-hidden />
            </button>
          </div>
        )}
      </div>
      {!pair && period === 'fechas' && (
        <div className="ex-dates">
          <Picker
            label="Desde"
            value={from}
            choices={days.map((d) => [d, date(d)])}
            onPick={(d) => change({ from: d, to: d > to ? days.at(-1) : to })}
          />
          <Picker
            label="Hasta"
            value={to}
            choices={days.filter((d) => d >= from).map((d) => [d, date(d)])}
            onPick={(d) => change({ to: d })}
          />
        </div>
      )}
      {pair && (
        <div className="ex-compare">
          <Picker
            label="Comparar con"
            value={String(pairs.indexOf(pair))}
            onPick={(v) => compare(Number(v))}
            choices={pairs.map((c, i) => [
              String(i),
              (c.study === study ? '' : c.study.short + ' · ') +
                place(c.site) +
                ' · ' +
                (c.days.size === 1
                  ? short(Array.from(c.days)[0])
                  : c.days.size + ' fechas'),
            ])}
          />
          <p className="ex-note">
            {pair.days.size === 1
              ? 'Una fecha en común'
              : pair.days.size + ' fechas en común'}{' '}
            · {model.display.parameter}
            {model.display.unit && ' en ' + model.display.unit}.{' '}
            {study.mode === 'labs'
              ? 'Resultados preliminares sin hora informada.'
              : 'Cada toma conserva su hora.'}
          </p>
        </div>
      )}
    </div>
  )
}

type Topic = Area | 'alimentos'
const topics = {
  rio: {
    id: 'sma',
    icon: RiMistLine,
    text: 'Agua de ríos y esteros antes de cualquier tratamiento.',
  },
  captacion: {
    id: 'peak',
    icon: RiFloodLine,
    text: 'Agua que se capta antes de hacerla potable.',
  },
  riego: {
    id: 'anam',
    icon: RiPlantLine,
    text: 'Agua de los canales que se usa para regar los cultivos.',
  },
  potable: {
    id: 'red',
    icon: RiDropLine,
    text: 'Agua tratada que llega a las llaves de las casas.',
  },
  alimentos: {
    id: 'alimentos',
    icon: RiRestaurantLine,
    text: 'Análisis de metales en las verduras que comemos.',
  },
} satisfies Record<Topic, { id: string; icon: typeof RiDropLine; text: string }>
type Page = 'mediciones' | 'potable' | 'alimentos'

function topicURL(topic: Topic, section: Page) {
  if (section === 'alimentos') {
    if (topic === 'riego') return '/alimentos?tab=muestreos'
    if (topic === 'alimentos') return '/alimentos?tab=alimentos'
  }
  return studyURL(topics[topic].id)
}

function routeFor(section: Page, state: Selection) {
  const href = link(state)
  if (section === 'mediciones') return href
  const q = new URLSearchParams(href.split('?')[1])
  if (section === 'potable') q.delete('estudio')
  if (section === 'alimentos') q.set('tab', 'muestreos')
  return '/' + section + (q.size ? '?' + q : '')
}

export default function Measurements({
  data,
  search = '',
  explorer,
  clock,
  section = 'mediciones',
}: ComponentProps<PageComponent> & { section?: Page }) {
  const studies = useMemo(() => assemble(explorer!), [explorer])
  const query = new URLSearchParams(search)
  const tab = query.get('tab')
  const food =
    section === 'alimentos'
      ? !['muestreos', 'captaciones'].includes(tab ?? '')
      : section === 'mediciones' && query.get('estudio') === 'alimentos'
  const gates = section === 'alimentos' && tab === 'captaciones'
  const model = useMemo(
    () => selectData(studies, selectionFor('/' + section, search, studies)),
    [studies, search, section],
  )
  const { display, state, study } = model
  const { selected } = display
  const topic: Topic = food ? 'alimentos' : study.area
  const root = useRef<HTMLElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [notice, setNotice] = useState('')
  const explicit = state.view !== 'grafico'
  const advanced = explicit || expanded || gates
  const change: Change = (next) => {
    const target = resolveQuery(studies, { ...state, page: undefined, ...next })
    const targetDay = target.state.day ?? target.dates[target.visible[0]]
    const dest = routeFor(section, target.state)
    setNotice(
      next.site && next.site !== state.site && targetDay !== selected.day
        ? 'Sin datos del ' +
            short(selected.day) +
            ' en este lugar. Se muestra el ' +
            short(targetDay) +
            '.'
        : '',
    )
    if (dest !== location.pathname + location.search) visit(dest)
  }
  useEffect(() => {
    if (gates)
      root.current
        ?.querySelector('.ex-gates')
        ?.scrollIntoView({ block: 'start' })
  }, [gates])
  const url = new URL(
    link({
      ...state,
      ...keyAt(selected),
      ...(!display.secondary &&
        ['7', '30'].includes(state.period) && {
          period: 'fechas' as const,
          from: model.range[0],
          to: model.range[1],
        }),
    }),
    typeof window === 'undefined'
      ? 'https://alertasanitaria.cl'
      : window.location.origin,
  ).href
  const explanation =
    study.mode !== 'labs'
      ? topics[topic].text
      : study.area === 'captacion'
        ? 'Agua del pozo antes de tratarla. La muestra no evalúa el agua de la red.'
        : state.site === 'M3' && state.metal === 'cux'
          ? 'En M3, el cobre superó el límite de riego según la PUCV. La UPLA midió menos que el límite.'
          : 'La PUCV y la UPLA midieron metales en el río Maipo, provincia de San Antonio.'
  return (
    <section className="explorer" id="mediciones" ref={root}>
      <div className="ex-split ex-intro">
        <h1>Mediciones</h1>
        {!food && <Share display={display} url={url} />}
      </div>
      <nav className="ex-nav" aria-label="Tipo de medición">
        {(Object.keys(topics) as Topic[]).map((id) => {
          const Icon = topics[id].icon
          return (
            <a
              key={id}
              aria-current={topic === id ? 'page' : undefined}
              onClick={() => {
                setExpanded(false)
                setNotice('')
              }}
              href={topicURL(id, section)}
            >
              <Icon aria-hidden />
              {id === 'alimentos' ? 'Alimentos' : areas[id]}
            </a>
          )
        })}
      </nav>
      <div className="ex-explain">
        <p key={study.id}>
          {explanation}{' '}
          {!food && study.id === 'sma' && (
            <a className="ex-link" href={studyURL('maipo')}>
              Ver Maipo · PUCV y UPLA
            </a>
          )}
          {!food && study.id === 'peak' && (
            <a className="ex-link" href={studyURL('cuncumen')}>
              Ver pozo de Cuncumén
            </a>
          )}
          {topic === 'rio' && (
            <>
              {' '}
              ·{' '}
              <a className="ex-link" href="/rios">
                Otros ríos de Chile
              </a>
            </>
          )}
        </p>
        {!food && (
          <StudyChoice model={model} studies={studies} change={change} />
        )}
      </div>
      {food ? (
        <>
          <FoodStudy />
          {section === 'alimentos' && (
            <details className="ex-fold ex-related">
              <summary>Agua de riego y canales</summary>
              <a className="ex-action" href="/alimentos?tab=muestreos">
                Ver gráfico de riego →
              </a>
              <GateDetails />
              <CanalDetails />
            </details>
          )}
        </>
      ) : (
        <>
          {state.view === 'tabla' ? (
            <Readings
              model={model}
              href={(page) => routeFor(section, { ...state, ...keyAt(), page })}
              onPick={(r) => change({ view: 'grafico', ...keyAt(r) })}
            />
          ) : (
            <Graph model={model} change={change} notice={notice} />
          )}
          {study.mode === 'labs' && (
            <div className="ex-split ex-labs">
              <span>Muestreo del {date(selected.day)}</span>
              <a
                className="ex-link"
                href={studyURL(
                  study.area === 'rio' ? 'cuncumen' : 'maipo',
                  undefined,
                  state.metal,
                )}
              >
                {study.area === 'rio'
                  ? 'Ver pozo de Cuncumén'
                  : 'Ver río Maipo'}
              </a>
            </div>
          )}
          <details
            className="ex-advanced"
            key={topic}
            open={advanced}
            onToggle={(e) => {
              const open = e.currentTarget.open
              setExpanded(open)
              if (open && !advanced && !location.hash) {
                const panel = e.currentTarget
                // El contenido sigue recortado al iniciarse la apertura.
                // Solo al abrir, deja a la vista los controles que queden abajo.
                requestAnimationFrame(() => {
                  const bounds = panel
                    .querySelector('.ex-insight')
                    ?.getBoundingClientRect()
                  if (!panel.open || !bounds || bounds.bottom <= innerHeight)
                    return
                  window.scrollBy({
                    top: bounds.bottom - innerHeight + 16,
                    behavior: matchMedia('(prefers-reduced-motion: reduce)')
                      .matches
                      ? 'instant'
                      : 'smooth',
                  })
                })
              }
              if (!open && (explicit || gates)) change({ view: 'grafico' })
            }}
          >
            <summary>
              <RiEqualizerLine aria-hidden />
              Opciones avanzadas
              <RiArrowDropDownLine aria-hidden />
            </summary>
            <Controls model={model} change={change} />
            <Insight key={link(state)} display={display} />
            <StudyDetails model={model} explorer={explorer!} change={change} />
            {topic === 'potable' && (
              <details className="ex-network ex-fold">
                <summary>Resumen y datos de las tres comunas</summary>
                <NetworkDetails />
              </details>
            )}
            {topic === 'riego' && (
              <>
                <GateDetails opened={gates} />
                <CanalDetails />
              </>
            )}
            <Sources model={model} studies={studies} />
            {study.id === 'sma' && (
              <p className="ex-note">
                Última consulta a{' '}
                <a
                  href={ficha}
                  className="ex-link"
                  target="_blank"
                  rel="noreferrer"
                >
                  SNIFA
                </a>{' '}
                el {date(data.checkedAt)} a las {hour(data.checkedAt)} h.
              </p>
            )}
          </details>
          {study.id === 'sma' &&
            clock - Date.parse(data.checkedAt) > 12 * 3600000 && (
              <p className="ex-note">
                Revisión pendiente. Puede haber informes más recientes en{' '}
                <a className="ex-link" href={ficha}>
                  SNIFA
                </a>
                .
              </p>
            )}
        </>
      )}
    </section>
  )
}
