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
  RiArrowLeftLine,
  RiCalendarLine,
  RiLineChartLine,
  RiTableView,
  RiArrowDropDownLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiInformationLine,
  RiMapPin2Line,
  RiEqualizerLine,
  RiArrowRightLine,
} from '@remixicon/react'
import { BasinArt, type BasinArea } from '@/components/BasinArt'
import { visit, type PageComponent } from '@/navigation'
import { findingPath } from '@/aportes/informe'
import { MonitoringLinks, MonitoringSwitch } from '@/aportes/PlanMonitoreo'
import {
  agencyPair,
  agencyDates,
  earlierDay,
  agencyLabel,
  agencyColumn,
  measurementDifference,
  archiveLabel,
  monitoringPath,
  monitoringTitle,
  monitoringLabel,
} from '@/aportes/monitoreo'
import { ColinaStudy, ShareColina, useColina } from '@/aportes/RegistroColina'
import { colinaPath, readMoment } from '@/aportes/colina'
import { date, num, ficha, hour } from '@/data'
import { assemble, selectionFor } from '@/explorer/series'
import { Pages } from '@/Pages'
import { Share } from '@/explorer/Export'
import { InlineChoice, ReadingSummary, ViewModes } from '@/explorer/ReadingControls'
import { ViewJump } from '@/explorer/ViewJump'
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
import type { Display, Reading, Study, Series } from '@/explorer/types'
import { FoodStudy } from '@/components/FoodStudy'
import {
  GateDetails,
  CanalDetails,
  IrrigationFindings,
} from '@/explorer/WaterContext'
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
            {agencyPair(display)
              ? series.study.id === 'sma'
                ? r.parameter === 'mnd'
                  ? 'CEA · Anglo'
                  : 'CEA · ' + parameter(r.parameter)
                : 'DGA · ' + agencyColumn(r.parameter)
              : primary.site !== secondary.site
                ? series.label.replace(/(SF|YL)-/g, '$1‑')
                : series.study.short}
          </strong>
          <div>
            {readings.length === 1 ? (
              <>
                <span
                  className="ex-number"
                  data-tone={verdict(display, readings[0]).tone}
                >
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
                    <b data-tone={verdict(display, p).tone}>{pretty(p)}</b>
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
        {!(display.monitoring && agencyPair(display)) &&
          unique(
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
    <ReadingSummary
      title={title}
      detail={detail}
      tone={result.tone}
      unit={unit}
      network={network}
    >
      {r.value === null ? (
        <>
          <small>Menos de </small>
          {r.raw.slice(1).trim()}
        </>
      ) : (
        r.raw
      )}
    </ReadingSummary>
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
        : primary.site !== secondary.site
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
    ['Hora', (p) => p.time || (p.slot ? p.slot + ' · Sin hora' : '—')],
    [
      'Resultado',
      (p) => <strong data-tone={verdict(model.display, p).tone}>{p.raw}</strong>,
    ],
    [
      'Referencia',
      (p) => {
        const { title, tone } = verdict(model.display, p)
        return <span data-tone={tone}>{title}</span>
      },
    ],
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
  // Los dos controles de manganeso disuelto pertenecen a campañas
  // distintas de la DGA. Cambiar de fecha cambia también el estudio.
  const campaigns =
    display.monitoring && agencyPair(display) && state.metal === 'mnd'
      ? agencyDates.filter(({ day, peer }) =>
          model.pairs.some((p) => p.study.id === peer && p.days.has(day)),
        )
      : undefined
  const index = campaigns
    ? campaigns.findIndex((p) => p.day === selected.day)
    : entries.indexOf(selected)
  // El calendario incluye los días anteriores al primer bloque descargado.
  // Cargar esos resultados solo si la persona deja la semana de portada.
  const earlier =
    !secondary && state.period === '7'
      ? model.days.filter((d) => d < entries[0].day).reverse()
      : []
  const chooseDay = (day: string) => change({ ...keyAt(), period: 'todo', day })
  const stepCount = campaigns?.length ?? entries.length
  const canStep = stepCount > 1 || earlier.length > 0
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
  const step = (i: number) => {
    if (i < 0) return chooseDay(earlier[-i - 1])
    if (campaigns) return change({ ...keyAt(), ...campaigns[i] })
    pick(entries[i])
  }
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
              choices={keys.map((key) => [
                key,
                agencyPair(display) || study.id === 'nsca'
                  ? parameter(key).replace(/ total$/, '')
                  : parameter(key),
              ])}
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
            {study.id === 'siss' && <span> · Lectura puntual</span>}
          </div>
        </div>
        <div className="ex-step">
          {index >= 0 && canStep && (
            <button
              aria-label="Medición anterior"
              disabled={!index && !earlier.length}
              onClick={() => step(index - 1)}
            >
              <RiArrowLeftSLine />
            </button>
          )}
          {canStep ? (
            <label>
              <span key={readingKey}>
                {secondary ? date(selected.day) : stamp(selected)}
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
                onChange={(e) => step(Number(e.target.value))}
              >
                {campaigns
                  ? campaigns
                      .map(({ day }, i) => (
                        <option key={day} value={i}>
                          {date(day)}
                        </option>
                      ))
                      .reverse()
                  : entries
                      .map((p, i) => (
                        <option key={i} value={i}>
                          {date(p.day)}
                          {!secondary &&
                            (p.time || p.slot) &&
                            ' · ' + (p.time || p.slot)}
                          {labs
                            ? ' · ' + p.sample
                            : positions.has(p) &&
                              ' · Muestra ' + positions.get(p)}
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
              disabled={index === stepCount - 1}
              onClick={() => step(index + 1)}
            >
              <RiArrowRightSLine />
            </button>
          )}
        </div>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <span className="sr-only">
          {primary.label} · {display.parameter} · {date(selected.day)}{' '}
          {selected.time || selected.slot}
        </span>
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
  colina,
}: {
  model: Model
  studies: Study[]
  change: Change
  colina: boolean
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
  const archive = colina || display.monitoring
  if (!archive && choices.length < 2) return null
  const title = colina
    ? 'Colina · Archivo de 2019'
    : display.monitoring
      ? monitoringTitle
      : study.title
  return (
    <label className="ex-study">
      Estudio<span key={title}>{title}</span>
      <RiArrowDropDownLine aria-hidden />
      <select
        aria-label="Estudio y fuente"
        title={title}
        value={colina ? 'colina' : model.state.study}
        onChange={(e) => {
          if (e.target.value === 'colina') return visit(colinaPath())
          if (e.target.value === 'monitoreo') return visit(monitoringPath())
          if (colina) return visit(studyURL(e.target.value))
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
        }}
      >
        {choices.map(({ id, name }) => (
          <option value={id} key={id}>
            {name}
          </option>
        ))}
        {archive && (
          <optgroup label={archiveLabel}>
            <option value="monitoreo">
              Plan de monitoreo · 9 al 23 dic 2026
            </option>
            <option value="colina">Rebalse en Colina · 1 y 2 ene 2019</option>
          </optgroup>
        )}
      </select>
    </label>
  )
}

function Controls({ model, change }: { model: Model; change: Change }) {
  const { state, study, pairs, pair, days, daysLong } = model
  const { view, period, from, to } = state
  // Conservar el día al comparar cuando hay más de un programa en el punto.
  const sameDay = pairs.findIndex(
    (p) => p.site === state.site && p.days.has(model.display.selected.day),
  )
  const compare = (i: number) =>
    change({
      view: 'comparar',
      peer: pairs[i].study.id,
      peerSite: pairs[i].site,
    })

  return (
    <div className="ex-controls">
      <div className="ex-split ex-tools">
        <ViewModes label="Vista">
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
              onClick={() =>
                compare(pair ? pairs.indexOf(pair) : Math.max(0, sameDay))
              }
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
        </ViewModes>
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
            · {agencyLabel(model.display)}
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

const topics = {
  rio: {
    id: 'sma',
    text: 'Agua de ríos y esteros sin tratar.',
  },
  captacion: {
    id: 'peak',
    text: 'Agua que se capta antes de hacerla potable.',
  },
  riego: {
    id: 'anam',
    text: 'Agua de los canales que se usa para regar los cultivos.',
  },
  potable: {
    id: 'red',
    text: 'Agua tratada que llega a las llaves de las casas.',
  },
  alimentos: {
    id: 'alimentos',
    text: 'Cobre en las verduras de la cuenca del Mapocho.',
  },
} satisfies Record<BasinArea, { id: string; text: string }>
type Page = 'mediciones' | 'potable' | 'alimentos'

const topicName = (id: BasinArea) =>
  id === 'alimentos' ? 'Alimentos' : areas[id]

function topicURL(topic: BasinArea, section: Page, studies: Study[]) {
  if (section === 'alimentos') {
    if (topic === 'riego') return '/alimentos?tab=muestreos'
    if (topic === 'alimentos') return '/alimentos?tab=alimentos'
  }
  const id = topics[topic].id
  if (topic === 'captacion') {
    // El atajo abre la serie más reciente de San Enrique. Los máximos y
    // las lecturas puntuales siguen teniendo fechas y enlaces propios.
    const lastDay = (key: string) => {
      const study = studies.find((s) => s.id === key)
      return study ? studyDays(study).at(-1) ?? '' : ''
    }
    if (lastDay('siss') > lastDay(id)) return studyURL('siss')
  }
  return studyURL(id)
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
  path,
  search = '',
  explorer,
  clock,
  section = 'mediciones',
}: ComponentProps<PageComponent> & { section?: Page }) {
  const studies = useMemo(() => assemble(explorer!), [explorer])
  const query = new URLSearchParams(search)
  const tab = query.get('tab')
  const colina = section === 'mediciones' && query.get('estudio') === 'colina'
  const archive = useColina(colina)
  const moment = readMoment(query)
  const food =
    section === 'alimentos'
      ? !['muestreos', 'captaciones'].includes(tab ?? '')
      : section === 'mediciones' && query.get('estudio') === 'alimentos'
  const gates = section === 'alimentos' && tab === 'captaciones'
  const model = useMemo(
    () =>
      selectData(studies, selectionFor(path ?? '/' + section, search, studies)),
    [studies, path, search, section],
  )
  const { display, state, study } = model
  const { selected } = display
  const topic: BasinArea = food ? 'alimentos' : study.area
  const root = useRef<HTMLElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [notice, setNotice] = useState<{ href: string; text: string }>()
  const explicit = state.view !== 'grafico'
  const advanced = explicit || expanded || gates
  const change: Change = (next) => {
    const target = resolveQuery(studies, {
      ...state,
      page: undefined,
      ...next,
    })
    const targetDay = target.state.day ?? target.dates[target.visible[0]]
    const dest = routeFor(section, target.state)
    const message =
      selected.day === earlierDay &&
      display.monitoring &&
      agencyPair(display) &&
      next.metal &&
      next.metal !== 'mnd'
        ? 'El 10 de diciembre solo contrastamos el manganeso disuelto. Para este metal se muestra la toma del CEA.'
        : next.site && next.site !== state.site && targetDay !== selected.day
          ? 'Sin datos del ' +
            short(selected.day) +
            ' en este lugar. Se muestra el ' +
            short(targetDay) +
            '.'
          : ''
    setNotice(message ? { href: dest, text: message } : undefined)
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
  const internal = colina || display.monitoring
  const paired = agencyPair(display)
  const difference = measurementDifference(display)
  const explanation = paired
    ? selected.day === earlierDay
      ? 'Los Almendros · 10 dic 2026. Dos muestras del río, con 52 minutos de diferencia y métodos distintos.'
      : 'Los Almendros · 17 dic 2026. Dos muestras del río, con 17 minutos de diferencia y métodos distintos.'
    : display.monitoring
      ? 'El CEA tomó una muestra diaria por punto del 9 al 23 de diciembre de 2026.'
      : study.mode !== 'labs'
        ? study.id === 'anam' && selected.slot
          ? selected.time
            ? 'Muestra en bocatoma, hora de Chile.'
            : 'Ronda de la ' +
              selected.slot.toLowerCase() +
              '. ACHIPIA no precisó la hora.'
          : study.id === 'siss'
            ? 'Agua cruda. Para volver a captar, el manganeso debe mantenerse bajo 0,6 mg/L.'
            : topics[topic].text
        : study.area === 'captacion'
          ? 'Agua del pozo antes de tratarla. La muestra no evalúa el agua de la red.'
          : state.site === 'M3' && state.metal === 'cu'
            ? 'En M3 del río Maipo, el cobre total quedó sobre el límite de riego según la PUCV y bajo el límite según la UPLA.'
            : 'La PUCV y la UPLA midieron metales en el río Maipo, provincia de San Antonio.'
  return (
    <section className="explorer" id="mediciones" ref={root}>
      <div className="ex-heading">
        <div className="ex-split ex-intro">
          {internal ? (
            <>
              <h1 className="sr-only">
                {colina ? 'Rebalse en Colina' : 'Monitoreo del Mapocho'} · Los
                Bronces
              </h1>
              <a
                className="broncesBack"
                href={findingPath(
                  colina ? 'colina' : 'monitoreo',
                  colina
                    ? 'analisis'
                    : paired
                      ? 'manganeso'
                      : state.metal === 'cu'
                        ? 'cobre'
                        : 'analisis',
                )}
              >
                <RiArrowLeftLine aria-hidden /> Los Bronces
              </a>
            </>
          ) : (
            <h1>Mediciones</h1>
          )}
          {colina
            ? archive.data && <ShareColina at={moment} data={archive.data} />
            : !food && <Share display={display} url={url} />}
        </div>
        {!internal && (
          <nav className="ex-nav" aria-label="Tipo de medición">
            {(Object.keys(topics) as BasinArea[]).map((id) => (
              <a
                key={id}
                aria-label={topicName(id)}
                aria-current={topic === id ? 'page' : undefined}
                onClick={() => {
                  setExpanded(false)
                  setNotice(undefined)
                }}
                href={topicURL(id, section, studies)}
              >
                <BasinArt area={id} />
                <span>{topicName(id)}</span>
              </a>
            ))}
          </nav>
        )}
      </div>
      <div className="ex-explain">
        {colina ? (
          <p>Estación SAR 2 · 1 y 2 ene 2019</p>
        ) : (
          <p key={food ? topic : study.id}>
            {!internal && (
              <strong className="ex-activeTopic">{topicName(topic)} </strong>
            )}
            {explanation}
          </p>
        )}
        {!food && (
          <StudyChoice
            model={model}
            studies={studies}
            change={change}
            colina={colina}
          />
        )}
      </div>
      {colina ? (
        <ColinaStudy at={moment} state={archive} />
      ) : food ? (
        <>
          <FoodStudy />
          {section === 'alimentos' && (
            <details className="ex-fold ex-related">
              <summary>Agua de riego y canales · Minuta 15 de ACHIPIA</summary>
              <a className="ex-action" href="/alimentos?tab=muestreos">
                Ver gráfico de riego →
              </a>
              <div className="ex-provenance">
                <IrrigationFindings />
              </div>
              <GateDetails />
              <CanalDetails />
            </details>
          )}
        </>
      ) : (
        <>
          {display.monitoring && (
            <div className="ex-investigation">
              <span className="researchTag">
                {paired ? 'Punto del plan filtrado de Anglo' : monitoringLabel}
              </span>
              {!paired && (
                <span>
                  El plan indica los lugares. El CEA aporta los valores.
                </span>
              )}
              <MonitoringSwitch model={model} />
            </div>
          )}
          {difference && (
            <p className="agencyDifference">
              Diferencia entre tomas · <strong>{difference}</strong>
            </p>
          )}
          {state.view === 'tabla' ? (
            <Readings
              model={model}
              href={(page) => routeFor(section, { ...state, ...keyAt(), page })}
              onPick={(r) => change({ view: 'grafico', ...keyAt(r) })}
            />
          ) : (
            <Graph
              model={model}
              change={change}
              notice={
                notice?.href ===
                (path ?? '/' + section) + (query.size ? '?' + query : '')
                  ? notice.text
                  : ''
              }
            />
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
            key={display.monitoring ? 'monitoreo' : topic}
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
                  if (!panel.open || !bounds) return
                  const step = root.current
                    ?.querySelector('.ex-graph .ex-step')
                    ?.getBoundingClientRect()
                  const tools = panel
                    .querySelector('.ex-tools')
                    ?.getBoundingClientRect()
                  const header =
                    document
                      .querySelector('.siteHeader')
                      ?.getBoundingClientRect().bottom ?? 0
                  // La barra inferior y el área segura del teléfono ocupan
                  // parte de la ventana aunque innerHeight las incluya.
                  const bottom =
                    innerHeight -
                    (parseFloat(
                      getComputedStyle(document.documentElement)
                        .scrollPaddingBottom,
                    ) || 0)
                  let top = Math.max(0, bounds.bottom - bottom + 16)
                  if (step && tools) {
                    // Mantener a la vista las flechas de fecha cuando caben
                    // junto a los botones de vista, incluso con cabecera fija.
                    const room = step.top - header - 8
                    if (room >= tools.bottom - bottom + 8)
                      top = Math.min(top, room)
                    else if (room < top)
                      top = Math.max(top, step.bottom - header + 8)
                  }
                  if (!top) return
                  window.scrollBy({
                    top,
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
            <ViewJump model={model} />
            <Controls model={model} change={change} />
            <Insight key={link(state)} display={display} />
            {display.monitoring && <MonitoringLinks model={model} />}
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
          {!display.monitoring && (topic === 'rio' || study.id === 'peak') && (
            <nav className="ex-relatedLinks" aria-label="Otros lugares">
              {study.id === 'sma' && (
                <a href={studyURL('maipo')}>
                  Ver Maipo · PUCV y UPLA <RiArrowRightLine aria-hidden />
                </a>
              )}
              {study.id === 'peak' && (
                <a href={studyURL('cuncumen')}>
                  Ver pozo de Cuncumén <RiArrowRightLine aria-hidden />
                </a>
              )}
              {topic === 'rio' && (
                <a href="/rios">
                  Otros ríos de Chile <RiArrowRightLine aria-hidden />
                </a>
              )}
            </nav>
          )}
          {topic === 'riego' && (
            <details className="ex-fold">
              <summary>
                Minuta 15 de ACHIPIA · Resultados, datos pendientes y corrección
              </summary>
              <div className="ex-provenance">
                <IrrigationFindings />
              </div>
            </details>
          )}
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
