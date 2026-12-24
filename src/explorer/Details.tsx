import { useEffect, useRef, useState } from 'react'
import {
  RiDownload2Line,
  RiArrowRightLine,
  RiArrowRightSLine,
  RiCheckLine,
} from '@remixicon/react'
import {
  date,
  num,
  series,
  type Metal,
  type Station,
  type Snapshot,
} from '@/data'
import { riverPath } from '@/navigation'
import { Dga } from '@/components/Dga'
import { Regional } from '@/History'
import { SampleDetail } from '@/components/SampleDetail'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import report from '../../public/data/reporte-mapocho.json'
import government from './data/gob-2026-12-24.json'
import { downloadCsv } from './Export'
import {
  keyAt,
  parameter,
  place,
  pretty,
  short,
  sitesOf,
  span,
  stamp,
  studyURL,
  unique,
  type Model,
  type Selection,
} from './model'
import type { Reading, Study } from './types'

interface Props {
  model: Model
  change: (patch: Partial<Selection>) => void
}
function Original({ url, label }: { url: string; label: string }) {
  return (
    <a href={url} target="_blank" rel="noreferrer">
      {label} ↗
    </a>
  )
}

function SourceNote({ study, row: r }: { study: Study; row: Reading }) {
  return (
    <div className="ex-provenance">
      <b>
        {study.title} · {pretty(r)}
      </b>
      <p>
        {r.fullSite || r.site} · {date(r.day)}
        {r.time ? ' a las ' + r.time : ' · Sin hora publicada'}
        {r.sample && ' · ' + r.sample}
      </p>
      <p>
        {parameter(r.parameter)}
        {r.parameter.endsWith('x') ? ' · Fracción sin informar' : ''} · Método{' '}
        {r.method === 'Sin informar' ? 'sin informar' : r.method}
        {r.row && ' · Fila ' + r.row}
        {r.ld !== undefined && ' · LD ' + num(r.ld)}
        {r.lq !== undefined && ' · LQ ' + num(r.lq) + ' mg/L'}
      </p>
      <p>
        <Original url={r.url} label={r.source} /> · {r.dateLabel} el{' '}
        {date(r.published)}
      </p>
      {r.note && <p>{r.note}</p>}
      <p>{study.info}</p>
    </div>
  )
}

export function StudyDetails({
  model,
  data,
  change,
}: Props & { data: Snapshot }) {
  const { display, study, state } = model
  const { primary, selected, secondary, reference } = display
  const [open, setOpen] = useState(false)
  const point =
    study.id === 'sma'
      ? series(data, state.site as Station).find(
          (p) => p.sample === selected.sample,
        )
      : null
  const samples = study.points.filter(
    (p) =>
      p.site === selected.site &&
      p.day === selected.day &&
      p.time === selected.time &&
      p.sample === selected.sample &&
      p.url === selected.url,
  )
  const otherRow = secondary?.points.find((r) => r.day === selected.day)
  return (
    <>
      <details className="measureData ex-fold" key={state.study}>
        <summary>
          {secondary
            ? 'Fuentes de las tomas · ' + short(selected.day)
            : 'Ficha de la medición · ' + stamp(selected)}
        </summary>
        {secondary ? (
          [primary, secondary].map((s) =>
            s.points
              .filter((p) => p.day === selected.day)
              .map((r, i) => (
                <SourceNote
                  key={s.site + s.study.id + i}
                  study={s.study}
                  row={r}
                />
              )),
          )
        ) : (
          <SourceNote study={study} row={selected} />
        )}
        {!secondary && samples.length > 1 && (
          <table aria-label="Resultados de la muestra">
            <caption>Resultados de la muestra</caption>
            <thead>
              <tr>
                <th>Parámetro</th>
                <th>Resultado</th>
              </tr>
            </thead>
            <tbody>
              {samples.map((p) => (
                <tr key={p.parameter} data-selected={p === selected}>
                  <td>
                    <button
                      className="ex-link"
                      onClick={() =>
                        change({ metal: p.parameter, ...keyAt(p) })
                      }
                    >
                      {parameter(p.parameter)}
                    </button>
                  </td>
                  <td>{pretty(p)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {point && (
          <button className="ex-action" onClick={() => setOpen(true)}>
            Ver certificado y límites de laboratorio <RiArrowRightLine />
          </button>
        )}
      </details>
      {point && (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="max-h-[90dvh] overflow-y-auto">
            <SampleDetail p={point} metal={state.metal as Metal} />
          </DialogContent>
        </Dialog>
      )}
      <div className="ex-links ex-split">
        <div>
          <Original url={selected.url} label={selected.source} />
          {otherRow && otherRow.url !== selected.url ? (
            <Original url={otherRow.url} label={otherRow.source} />
          ) : (
            reference &&
            reference.url !== selected.url && (
              <Original url={reference.url} label={reference.source} />
            )
          )}
        </div>
        <button className="ex-action" onClick={() => downloadCsv(display)}>
          <RiDownload2Line /> Descargar CSV
        </button>
      </div>
    </>
  )
}

function LegacyTables() {
  const ref = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    function show() {
      const id = location.hash.slice(1)
      if ((id === 'dga' || id === 'lo-barnechea') && ref.current) {
        ref.current.open = true
        requestAnimationFrame(() =>
          document.getElementById(id)?.scrollIntoView(),
        )
      }
    }
    show()
    window.addEventListener('hashchange', show)
    return () => window.removeEventListener('hashchange', show)
  }, [])
  return (
    <details ref={ref} className="ex-fold ex-legacy">
      <summary>Tablas de las campañas anteriores</summary>
      <Dga />
      <Regional />
    </details>
  )
}

export function Sources({
  model,
  studies,
  change,
}: Props & { studies: Study[] }) {
  const { study, state, pairs, display } = model
  const { site, metal } = state
  const pair = pairs[0]
  const peer = pair?.points.at(-1)
  const own = peer && model.data.findLast((r) => r.day === peer.day)
  const list = studies.filter((s) => s.area === study.area)
  const label = display.primary.label
  const earliest = report.intake.earlier
  const otherId = study.id === 'anam' ? 'pre' : 'anam'
  const otherIrrigation = studies
    .find((s) => s.id === otherId)
    ?.points.find((p) => p.site === site)
  return (
    <>
      {pair && own && peer && !display.secondary && (
        <aside className="ex-call ex-split">
          <div>
            <div className="ex-tag">
              {pair.study === study ? 'Otros puntos' : 'Otra fuente'} ·{' '}
              {short(peer.day)}
            </div>
            <h2>
              {pair.study === study
                ? 'Comparar con ' + place(pair.site)
                : 'Dos estudios en ' + label}
            </h2>
            <p>
              {pair.study === study ? label : study.short} registró{' '}
              <b>{pretty(own)}</b>
              {own.time && ' a las ' + own.time}.{' '}
              {pair.study === study ? place(pair.site) : pair.study.short}{' '}
              registró <b>{pretty(peer)}</b>
              {peer.time && ' a las ' + peer.time}.
            </p>
          </div>
          <button
            className="ex-action"
            onClick={() => {
              change({
                view: 'comparar',
                peer: pair.study.id,
                peerSite: peer.site,
                ...keyAt(own),
              })
              document.getElementById('mediciones')?.scrollIntoView()
            }}
          >
            Comparar <RiArrowRightLine />
          </button>
        </aside>
      )}
      {study.area === 'captacion' && (
        <aside className="ex-call">
          <h2>Dos cifras por aclarar · 23 dic</h2>
          <p>
            La SISS informó {earliest.value} mg/L a las {earliest.time}. El
            máximo diario de Aguas Andinas figura como{' '}
            {government.peak.values['2026-12-23']} mg/L. Las fuentes no explican
            la diferencia.
          </p>
          <div className="ex-links">
            <Original url={government.peak.url} label="Máximos diarios" />
            <Original url={earliest.url} label="Comunicado oficial" />
          </div>
          <a
            className="ex-action"
            href={studyURL(study.id === 'peak' ? 'siss' : 'peak')}
          >
            Ver {study.id === 'peak' ? 'lecturas puntuales' : 'máximos diarios'}{' '}
            <RiArrowRightLine />
          </a>
        </aside>
      )}
      {study.area === 'riego' && (
        <>
          {otherIrrigation && study.id !== 'dagua' && (
            <a
              className="ex-action ex-jump"
              href={studyURL(otherId, site, metal)}
            >
              Ver{' '}
              {otherId === 'pre' ? 'el resultado preliminar' : 'las dos tomas'}{' '}
              del {short(otherIrrigation.day)} en {site} <RiArrowRightLine />
            </a>
          )}
          <aside className="ex-call">
            <h2>18 de 19 bocatomas cerradas</h2>
            <p>
              El Minsal autorizó reabrir Mallarauco. La DGA informó el estado el
              24 dic a las 12:00. Esa hora corresponde al reporte. Falta
              confirmar el inicio efectivo del riego.
            </p>
            <div className="ex-links">
              <Original url={report.url} label="Reporte Mapocho" />
              <a href="/alimentos?tab=alimentos">
                Ver el estudio de alimentos →
              </a>
            </div>
          </aside>
        </>
      )}
      {study.area === 'potable' && (
        <aside className="ex-call">
          <h2>Alcance de los análisis</h2>
          <p>
            La planilla de la SISS incluye {study.points.length} resultados de
            tres metales en Las Condes, Vitacura y Lo Barnechea. El balance de
            2.402 análisis incluye otros parámetros.
          </p>
          <a href="/potable" className="ex-action">
            Más sobre la red <RiArrowRightLine />
          </a>
        </aside>
      )}
      {study.id === 'dga' && site === 'RM-LA' && (
        <aside className="ex-call">
          <h2>DGA · Siete tomas en afluentes</h2>
          <p>
            El informe 418/26 incluye siete puntos del 15 de diciembre. Los
            Almendros no figura en esa campaña.
          </p>
          <a
            className="ex-action"
            href={studyURL('dga', 'Estero Plomito', metal)}
          >
            Explorar esta campaña <RiArrowRightLine />
          </a>
        </aside>
      )}
      {['riego', 'rio'].includes(study.area) && (
        <a className="ex-action ex-jump" href="/fuentes#once">
          11 de diciembre · ¿Por qué hay tres cifras de manganeso?
          <RiArrowRightLine />
        </a>
      )}
      {study.id === 'sma' && (
        <div className="ex-links">
          <a href={riverPath(site as Station, metal as Metal)}>
            Ver este punto y parámetro en portada ↗
          </a>
          <a href="/data/mediciones.csv" download>
            Descargar mediciones CSV del río y sus afluentes
          </a>
        </div>
      )}
      <details key={study.id} className="ex-fold ex-directory">
        <summary>
          <span>
            Estudios disponibles{' '}
            <small>
              {list.length === 1 ? '1 estudio' : list.length + ' estudios'}
            </small>
          </span>
        </summary>
        <p className="ex-note">
          Elige un estudio para ver sus fechas, puntos y parámetros.
        </p>
        {list.map((src) => {
          const days = unique(src.points.map((p) => p.day)).sort()
          const count = sitesOf(src).length
          return (
            <a
              key={src.id}
              className="ex-catalog"
              aria-current={src === study ? 'true' : undefined}
              href={studyURL(
                src.id,
                sitesOf(src).includes(site) ? site : undefined,
                metal,
              )}
            >
              <span>
                <b>{src.title}</b>
                <small>
                  {count}{' '}
                  {src.area === 'potable'
                    ? 'comunas'
                    : count === 1
                      ? 'punto'
                      : 'puntos'}{' '}
                  · {days.length === 1 ? '1 fecha' : days.length + ' fechas'}
                  {src.id === 'nsca'
                    ? ' · Informe 423/26'
                    : src.id === 'dga'
                      ? ' · Incluye 418/26'
                      : ''}
                </small>
              </span>
              <span>{span(days[0], days.at(-1)!)}</span>
              {src === study ? <RiCheckLine /> : <RiArrowRightSLine />}
            </a>
          )
        })}
      </details>
      {study.area === 'rio' && <LegacyTables />}
      <div className="ex-links">
        <a href="/cronologia">Cronología</a>
        <a href="/fuentes">Fuentes y datos pendientes →</a>
      </div>
    </>
  )
}
