import { useMemo, useRef, useEffect, type ComponentProps } from 'react'
import {
  RiArrowLeftRightLine,
  RiCalendarLine,
  RiLineChartLine,
  RiTableView,
  RiArrowDropDownLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiInformationLine,
} from '@remixicon/react'
import { visit, type PageComponent } from '@/navigation'
import { date, exceedance, num } from '@/data'
import { catalog } from '@/explorer/catalog'
import { Share } from '@/explorer/Export'
import { Plot } from '@/explorer/Plot'
import {
  areas,
  keyAt,
  link,
  parameter,
  place,
  pretty,
  readSelection,
  refLabel,
  selectData,
  short,
  span,
  stamp,
  studyURL,
  unique,
  type Model,
  type Selection,
} from '@/explorer/model'
import { StudyDetails, Sources } from '@/explorer/Details'
import type { Display, Reading, Study, Area, Series } from '@/explorer/types'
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

function Values({ display }: { display: Display }) {
  const { primary, secondary, selected: r, unit, reference: ref } = display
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
          {readings.length === 1 ? (
            <>
              <span className="ex-number">
                {readings[0].raw} <small>{unit}</small>
              </span>
              <span className="ex-method">
                {readings[0].time ? readings[0].time + ' h' : 'Sin hora'} ·{' '}
                {methods[0]}
              </span>
            </>
          ) : (
            <>
              {readings.map((p, i) => (
                <div className="ex-subsample" key={i}>
                  <span>{p.time || 'Sin hora'}</span>
                  <b>{pretty(p)}</b>
                </div>
              ))}
              <span className="ex-method">{methods.join(' · ')}</span>
            </>
          )}
        </div>
      )
    }
    return (
      <div className="ex-pair">
        {col(primary)}
        {col(secondary)}
      </div>
    )
  }
  let verdict = 'Sin referencia aplicada'
  let detail = primary.study.short
  if (r.value === null) {
    verdict = 'Valor exacto desconocido'
    detail = 'Resultado informado con «<»'
  } else if (ref) {
    verdict =
      r.value > ref.value
        ? exceedance(r.value, ref.value) + '× el límite de ' + ref.use
        : r.value === ref.value
          ? 'En el límite de ' + ref.use
          : 'Bajo el límite de ' + ref.use
    detail = 'Referencia de ' + refLabel(ref)
  } else if (r.parameter === 'ph' && primary.study.id === 'anam') {
    verdict = 'pH · Sin unidad'
    detail = 'Rango de riego de 5,5 a 9,0'
  } else if (r.parameter.endsWith('x')) verdict = 'Fracción sin informar'
  else if (r.parameter.endsWith('d')) detail = 'Fracción disuelta'
  return (
    <div className="ex-reading">
      <span className="ex-number">
        {r.raw} <small>{unit}</small>
      </span>
      <div>
        <strong>{verdict}</strong>
        <span>{detail}</span>
      </div>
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
    message =
      study === secondary.study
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
}: {
  model: Model
  onPick: (r: Reading) => void
}) {
  const { primary, selected, parameter, unit } = model.display
  return (
    <div className="ex-table">
      <div className="ex-split">
        <strong>
          {parameter} {unit && '· ' + unit}
        </strong>
        <span>{primary.points.length} registros</span>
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
              <th>Fecha</th>
              <th>Hora</th>
              <th>Resultado</th>
              <th>Fuente</th>
            </tr>
          </thead>
          <tbody>
            {primary.points
              .slice()
              .reverse()
              .map((p, i) => (
                <tr key={i} data-active={p === selected}>
                  <td>
                    <button
                      className="ex-link"
                      onClick={() => onPick(p)}
                      aria-label={'Ver ' + stamp(p) + ' en gráfico'}
                    >
                      {short(p.day)}
                    </button>
                  </td>
                  <td>{p.time || '—'}</td>
                  <td>
                    <strong>{p.raw}</strong>
                  </td>
                  <td>
                    <a href={p.url} target="_blank" rel="noreferrer">
                      {p.sample || p.source} ↗
                    </a>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      <p className="ex-note">
        Elige una fecha para verla en el gráfico. Hora de Chile.
      </p>
    </div>
  )
}

type Change = (next: Partial<Selection>) => void
function Graph({ model, change }: { model: Model; change: Change }) {
  const { display, entries } = model
  const { primary, secondary, selected } = display
  const index = entries.indexOf(selected)
  const pick = (r: Reading) => change(keyAt(r))
  const times = entries.map(stamp)
  const multiple = unique(times).length !== entries.length
  return (
    <div className="ex-graph">
      <div className="ex-split ex-head">
        <div>
          <b>{primary.label}</b>
          {display.parameter}
          {selected.parameter.endsWith('x') && ' · Fracción sin informar'}
          {primary.study.mode === 'max' &&
            ' · ' + (selected.sample || 'Máximo diario')}
        </div>
        <div className="ex-step">
          {index >= 0 && entries.length > 1 && (
            <button
              aria-label="Medición anterior"
              disabled={!index}
              onClick={() => pick(entries[index - 1])}
            >
              <RiArrowLeftSLine />
            </button>
          )}
          {entries.length > 1 ? (
            <label>
              <span>
                {secondary ? short(selected.day) : stamp(selected)}{' '}
                <RiArrowDropDownLine aria-hidden />
              </span>
              <select
                aria-label="Fecha de muestra"
                value={index}
                onChange={(e) => pick(entries[Number(e.target.value)])}
              >
                {entries
                  .map((p, i) => (
                    <option key={i} value={i}>
                      {date(p.day)}
                      {!secondary && p.time && ' · ' + p.time}
                      {multiple && ' · ' + (p.sample || p.row)}
                    </option>
                  ))
                  .reverse()}
              </select>
            </label>
          ) : (
            <span>{secondary ? short(selected.day) : stamp(selected)}</span>
          )}
          {entries.length > 1 && (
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
      <div aria-live="polite">
        <Values display={display} />
      </div>
      <Plot display={display} entries={entries} onPick={pick} />
    </div>
  )
}

function Controls({
  model,
  change,
  studies,
}: {
  model: Model
  change: Change
  studies: Study[]
}) {
  const { state, study, sites, keys, pairs, pair, days, daysLong } = model
  const { view, period, from, to } = state
  const compare = (i: number) =>
    change({
      view: 'comparar',
      peer: pairs[i].study.id,
      peerSite: pairs[i].site,
    })
  const goStudy = (id: string, site = state.site) => {
    const dest = selectData(studies, {
      study: id,
      site,
      metal: state.metal,
      ...keyAt(model.display.selected),
    })
    const carry =
      dest.state.day === model.display.selected.day
        ? keyAt(dest.display.selected)
        : keyAt()
    visit(link({ ...dest.state, ...carry }))
  }
  return (
    <>
      <div className="ex-filters">
        <Picker
          label="Estudio y fuente"
          value={study.id}
          onPick={(id) => goStudy(id)}
          choices={studies
            .filter((s) => s.area === study.area)
            .map((s) => [s.id, s.title])}
        />
        <Picker
          label={
            study.area === 'potable'
              ? 'Comuna'
              : study.area === 'riego'
                ? 'Canal'
                : 'Punto de muestreo'
          }
          value={state.site}
          onPick={(site) => goStudy(study.id, site)}
          choices={sites.map((id) => [id, place(id)])}
        />
        <Picker
          label="Parámetro"
          value={state.metal}
          onPick={(metal) =>
            change({ metal, sample: undefined, row: undefined })
          }
          choices={keys.map((id) => [id, parameter(id)])}
        />
      </div>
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
                  from: model.display.primary.points[0].day,
                  to: model.display.primary.points.at(-1)!.day,
                })
              }
            >
              <RiCalendarLine />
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
                  ? short(c.points[0].day)
                  : c.days.size + ' fechas'),
            ])}
          />
          <p className="ex-note">
            {pair.days.size === 1
              ? 'Una fecha en común'
              : pair.days.size + ' fechas en común'}{' '}
            · {model.display.parameter}
            {model.display.unit && ' en ' + model.display.unit}. Cada toma
            conserva su hora.
          </p>
        </div>
      )}
    </>
  )
}
const defaults: Record<Area, string> = {
  rio: 'sma',
  captacion: 'peak',
  riego: 'anam',
  potable: 'red',
}
const titles: Record<Area, string> = {
  rio: 'Ríos y esteros',
  captacion: 'Agua de captación',
  riego: 'Agua de riego',
  potable: 'Red de agua potable',
}

export default function Measurements({
  data,
  search = '',
  station,
  metal,
}: ComponentProps<PageComponent>) {
  const studies = useMemo(
    () => catalog(data).filter((s) => s.points.length),
    [data],
  )
  const model = useMemo(
    () => selectData(studies, readSelection(search, station, metal)),
    [studies, search, station, metal],
  )
  const { display, state, study, days } = model
  const { selected } = display
  const root = useRef<HTMLElement>(null)
  const change: Change = (next) => {
    const dest = link(selectData(studies, { ...state, ...next }).state)
    if (dest !== location.pathname + location.search) visit(dest)
  }
  const previous = useRef(study.id)
  useEffect(() => {
    if (previous.current !== study.id) {
      previous.current = study.id
      if ((root.current?.getBoundingClientRect().top ?? 0) < 0)
        root.current?.scrollIntoView({ block: 'start' })
    }
  }, [study.id])
  const url = new URL(
    link({
      ...state,
      ...keyAt(selected),
      ...(!display.secondary &&
        ['7', '30'].includes(state.period) && {
          period: 'fechas' as const,
          from: display.primary.points[0].day,
          to: display.primary.points.at(-1)!.day,
        }),
    }),
    typeof window === 'undefined'
      ? 'https://alertasanitaria.cl'
      : window.location.origin,
  ).href
  return (
    <section className="explorer" ref={root} id="mediciones">
      <div className="ex-split ex-intro">
        <div>
          <h1>Mediciones</h1>
          <p>
            {titles[study.area]} · {span(days[0], days.at(-1)!)} de{' '}
            {days.at(-1)!.slice(0, 4)}
          </p>
        </div>
        <Share display={display} url={url} />
      </div>
      <nav className="ex-nav" aria-label="Tipo de estudio">
        {(Object.keys(areas) as Area[]).map((area) => (
          <a
            key={area}
            aria-current={study.area === area ? 'page' : undefined}
            href={study.area === area ? link(state) : studyURL(defaults[area])}
          >
            {areas[area]}
          </a>
        ))}
        <a href="/alimentos?tab=alimentos">Alimentos</a>
      </nav>
      <Controls model={model} change={change} studies={studies} />
      {state.view === 'tabla' ? (
        <Readings
          model={model}
          onPick={(r) => change({ view: 'grafico', ...keyAt(r) })}
        />
      ) : (
        <Graph model={model} change={change} />
      )}
      <Insight display={display} />
      <StudyDetails model={model} data={data} change={change} />
      <Sources model={model} studies={studies} change={change} />
    </section>
  )
}
