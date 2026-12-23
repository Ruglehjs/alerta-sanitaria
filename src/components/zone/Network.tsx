import {
  RiBuilding4Fill,
  RiDropFill,
  RiArrowRightSLine as ChevronRight,
  RiArrowRightUpLine as ExternalLink,
} from '@remixicon/react'
import { ZoneMap, providerColor } from '@/ZoneMap'
import { sit, waterReport, waterSheet } from '@/sources'
import { usePotableRows } from '@/usePotableRows'
import report from '../../../public/data/resumen-potable.json'
import { date, num } from '@/data'
import type { Area, Coord, Place } from '@/geo'

function TapReading({ town }: { town: string }) {
  const rows = usePotableRows()
  if (!rows) return <p role="status">Cargando análisis de la red…</p>
  const manganese = rows.filter(
    (row) => row.town === town && row.metal === 'mn',
  )
  const day = manganese
    .map((row) => row.date.slice(0, 10))
    .sort()
    .at(-1)
  if (!day)
    return (
      <p>
        No se pudo consultar el detalle de {town}. Revisa la planilla de la
        SISS.
      </p>
    )
  const latest = manganese.filter((row) => row.date.startsWith(day))
  const readings = [
    ...new Set(
      latest.map(
        (row) => (row.op === '<' ? 'menos de ' : '') + num(row.value) + ' mg/L',
      ),
    ),
  ]
  return (
    <p>
      <b>Manganeso total · {new Intl.ListFormat('es-CL').format(readings)}</b>
      <br />
      {latest.length === 1
        ? '1 resultado'
        : latest.length + ' resultados'} en {town} el {date(day)}. La medición
      es de la red comunal.
    </p>
  )
}

export function Network({
  geo,
  town,
  select,
  found,
  areas,
  locate,
}: Place & {
  areas?: Record<string, Area> | null
  locate: (point: Coord) => void
}) {
  const providers = found?.providers ?? geo.zones[town].providers
  const covered = report.comunas.includes(town)
  return (
    <div className="zoneResults">
      <div className="answer" aria-live="polite">
        <section>
          <h3>
            <RiBuilding4Fill />
            {found
              ? 'Sanitaria según la SISS'
              : (providers.length === 1 ? 'Sanitaria en ' : 'Sanitarias en ') +
                town}
          </h3>
          {providers.length ? (
            <ul className="providers">
              {providers.map((name) => (
                <li key={name}>
                  {areas && (
                    <i
                      style={{
                        background: providerColor(
                          geo.zones[town].providers,
                          name,
                        ),
                      }}
                    />
                  )}
                  {name}
                </li>
              ))}
            </ul>
          ) : (
            <p>
              La SISS no identifica una sanitaria{' '}
              {found ? 'en este punto' : 'en esta comuna'} en la capa
              consultada.
            </p>
          )}
          <p>
            {found || providers.length <= 1 || !geo.zones[town].indexed
              ? 'Confirma la empresa en tu boleta de agua.'
              : 'Ingresa tu dirección para precisar cuál te abastece.'}
          </p>
          <a className="link" href={sit} target="_blank" rel="noreferrer">
            Territorios de la SISS · 2026 <ExternalLink />
          </a>
        </section>
        <section>
          <h3>
            <RiDropFill />
            Agua de la llave
          </h3>
          {covered ? (
            <TapReading town={town} />
          ) : (
            <p>
              El informe de la SISS no incluye resultados de {town}. Solo cubre{' '}
              {new Intl.ListFormat('es-CL').format(report.comunas)}.
            </p>
          )}
          <div className="zoneLinks">
            <a
              className="link"
              href={covered ? waterSheet : waterReport}
              target="_blank"
              rel="noreferrer"
            >
              SISS {covered && '· XLSX '}· {date(report.publicacion)}{' '}
              <ExternalLink />
            </a>
            <a className="link" href="/potable">
              {covered ? 'Ver análisis de la red' : 'Ver las 3 comunas'}{' '}
              <ChevronRight />
            </a>
          </div>
        </section>
      </div>
      <ZoneMap
        key={town + (found?.point.join() ?? '')}
        geo={geo}
        town={town}
        select={select}
        point={found?.point}
        water={{ areas: areas ?? undefined, providers, locate }}
      />
    </div>
  )
}
