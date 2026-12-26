import { RiArrowRightLine } from '@remixicon/react'
import { place, pretty, short, type Model } from '@/explorer/model'
import { verdict } from '@/explorer/verdict'
import {
  agencyColumn,
  agencyDay,
  earlierDay,
  agencyPair,
  agencyPath,
  monitoringPath,
} from './monitoreo'
import { PublicSources } from './FuentesMonitoreo'
import './cruces.css'
import { findingPath } from './informe'
import { InlineChoice } from '@/explorer/ReadingControls'
import { visit } from '@/navigation'

export function MonitoringSwitch({ model }: { model: Model }) {
  const { state, sites, display } = model
  if (!display.secondary) return null
  const sitesKey = (a: string, b: string) => [a, b].sort().join('/')
  const options: [string, string][] = sites.flatMap((a, i) =>
    sites
      .slice(i + 1)
      .map((b): [string, string] => [
        sitesKey(a, b),
        place(a) + ' y ' + place(b),
      ]),
  )
  const samePlace = agencyPair(display)
  options.push(['nsca', 'Los Almendros · CEA y DGA · 17 dic'])
  if (state.metal === 'mnd')
    options.push(['dga', 'Los Almendros · CEA y DGA · 10 dic'])
  return (
    <InlineChoice
      label="Cambiar los dos puntos"
      choices={options}
      value={
        samePlace
          ? display.secondary.study.id
          : sitesKey(state.site, display.secondary.site)
      }
      caption={samePlace ? 'CEA y DGA · Cambiar' : '2 de 3 puntos · Cambiar'}
      onPick={(value) => {
        if (value === 'nsca') return visit(agencyPath(state.metal))
        if (value === 'dga') return visit(agencyPath('mnd', earlierDay))
        const [a, b] = value.split('/')
        const keep = b === state.site
        visit(
          monitoringPath(
            keep ? b : a,
            state.metal,
            display.selected.day,
            keep ? a : b,
          ),
        )
      }}
    />
  )
}

export function MonitoringLinks({ model }: { model: Model }) {
  const { state, display, pairs } = model
  const { selected, secondary } = display
  const independent = agencyPair(display)
  const compareOn =
    state.metal === 'mnd' && selected.day === earlierDay
      ? earlierDay
      : agencyDay
  const otherSites = pairs.filter(
    (p) => p.study.id === 'sma' && p.site !== secondary?.site,
  )
  const showTime =
    selected.site === 'RM-LA' && selected.day === agencyDay && selected.note
  return (
    <section
      className="monitoringChecks"
      aria-label="Plan de monitoreo y mediciones"
    >
      {state.view !== 'tabla' && (
        <>
          {showTime && (!secondary || independent) && (
            <div className="agencyContext">
              <h2>Una muestra del CEA, dos horas registradas</h2>
              <p>
                {selected.note} Las horas difieren en 22 minutos. El gráfico usa
                las {selected.time}.
              </p>
            </div>
          )}
          {independent ? (
            <div className="agencyContext">
              <h2>Cómo leer la diferencia</h2>
              <p>
                Ambos informes ubican las tomas en Los Almendros. No podemos
                confirmar que se hicieran en la misma coordenada. Las muestras
                son distintas y la diferencia por sí sola no demuestra un error.
              </p>
              <p>
                {state.metal === 'mnd'
                  ? 'Ambos informes indican manganeso disuelto. El límite de riego para manganeso total no se aplica a esa fracción.'
                  : 'El CEA indica «' +
                    display.parameter +
                    '». La DGA identifica la columna como «' +
                    agencyColumn(state.metal) +
                    '» sin especificar «total». La referencia de riego es para el metal total.'}
              </p>
              {state.metal === 'mnd' && (
                <p>
                  {selected.day === earlierDay
                    ? 'El 10 de diciembre, la DGA hizo el seguimiento del derrame. En este cruce se compara solo el manganeso disuelto.'
                    : 'El 17 de diciembre, la DGA hizo el seguimiento de la calidad ambiental de la cuenca del Maipo.'}
                </p>
              )}
              <a
                className="agencyLink"
                href={agencyPath(state.metal === 'fe' ? 'mnd' : 'fe')}
              >
                {state.metal === 'fe'
                  ? 'Ver el manganeso disuelto'
                  : 'Contrastar el hierro del 17 dic'}{' '}
                <RiArrowRightLine aria-hidden />
              </a>
            </div>
          ) : (
            <a className="agencyLink" href={agencyPath(state.metal, compareOn)}>
              Comparar CEA y DGA en Los Almendros · {short(compareOn)}{' '}
              <RiArrowRightLine aria-hidden />
            </a>
          )}
          <h2 id="monitoring-day">
            {secondary && !independent
              ? 'El tercer punto'
              : 'Los otros dos puntos'}{' '}
            · {short(selected.day)}
          </h2>
          {otherSites.map((pair) => {
            const reading = pair.points.find((p) => p.day === selected.day)
            if (!reading)
              return (
                <p key={pair.site}>
                  Sin toma para esa fecha en {place(pair.site)}.
                </p>
              )
            const result = verdict(display, reading)
            return (
              <a
                className="monitoringPeer"
                key={pair.site}
                href={monitoringPath(
                  state.site,
                  state.metal,
                  selected.day,
                  pair.site,
                )}
                aria-label={
                  'Comparar con ' +
                  place(state.site) +
                  ' · ' +
                  place(pair.site) +
                  ', ' +
                  reading.time +
                  ' h, ' +
                  pretty(reading) +
                  ', ' +
                  result.title
                }
              >
                <span>
                  {place(pair.site).replace('SF-PMS', 'SF‑PMS')}
                  <small>{reading.time} h</small>
                </span>
                <span>
                  <b>{pretty(reading)}</b>
                  <small className="ex-pair-status" data-tone={result.tone}>
                    {result.title}
                  </small>
                </span>
                <span>
                  Comparar con {place(state.site).split(' · ')[0]}{' '}
                  <RiArrowRightLine aria-hidden />
                </span>
              </a>
            )
          })}
        </>
      )}
      <details className="ex-fold monitoringMethod">
        <summary>Qué decía el plan y qué se midió</summary>
        <PublicSources />
        <div className="ex-links">
          <a href={findingPath('monitoreo', 'fuentes')}>
            Ver las filas del plan y las fichas del ZIP
          </a>
        </div>
      </details>
    </section>
  )
}
