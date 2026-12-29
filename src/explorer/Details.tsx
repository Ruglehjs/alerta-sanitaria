import { useEffect, useRef, useState } from 'react'
import {
  RiDownload2Line,
  RiArrowRightLine,
  RiArrowRightSLine,
  RiCheckLine,
} from '@remixicon/react'
import { date, num, type Metal, type Station } from '@/data'
import { governmentUpdate25, governmentUpdate26, healthUpdate } from '@/sources'
import { riverPath } from '@/navigation'
import { agencyColumn, unconfirmedFraction } from '@/aportes/monitoreo'
import { magnitude } from '@/irrigation'
import { Dga } from '@/components/Dga'
import { Regional } from '@/History'
import { SampleDetail } from '@/components/SampleDetail'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import report from '../../public/data/reporte-mapocho.json'
import maipo from './data/maipo-2026-12-20.json'
import government from './data/gob-2026-12-24.json'
import readings from './data/gob-2026-12-25.json'
import report28 from './data/gob-2026-12-28.json' with { type: 'json' }
import report29 from './data/gob-2026-12-29.json' with { type: 'json' }
import report27 from './data/gob-2026-12-27.json' with { type: 'json' }
import report26 from './data/gob-2026-12-26.json' with { type: 'json' }
import { assemble, loadSeries, type Explorer } from './series'
import { downloadCsv } from './Export'
import {
  keyAt,
  parameter,
  pretty,
  reference as studyReference,
  unit,
  short,
  sitesOf,
  span,
  stamp,
  studyURL,
  studyDays,
  resolveQuery,
  link,
  selectData,
  type Model,
  type Selection,
} from './model'
import { verdict } from './verdict'
import type { Display, Reading, Study } from './types'

interface Props {
  model: Model
  change: (patch: Partial<Selection>) => void
}
function Original({ url, label }: { url: string; label: string }) {
  return (
    <a href={url} target="_blank" rel="noreferrer">
      {label}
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
        {unconfirmedFraction(r)
          ? agencyColumn(r.parameter) + ' · Fracción sin confirmar'
          : parameter(r.parameter)}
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

// La ficha compacta guarda cada parámetro con su valor original. Para
// comparar una segunda fila hay que usar su propia fracción, unidad y límite.
function SampleValue({ display, row }: { display: Display; row: Reading }) {
  const result = verdict({
    ...display,
    selected: row,
    unit: unit(row.parameter),
    reference: studyReference(display.primary.study, row.parameter),
  })
  return (
    <td data-tone={result.tone}>
      {pretty(row)}
      {result.tone === 'above' && (
        <small className="block">{result.title}</small>
      )}
    </td>
  )
}

export function StudyDetails({
  model,
  explorer,
  change,
}: Props & { explorer: Explorer }) {
  const { display, study, state } = model
  const { primary, selected, secondary, reference } = display
  const [open, setOpen] = useState(false)
  const [download, setDownload] = useState<'idle' | 'loading' | 'error'>('idle')
  const point = selected.certificate
  const samples = selected.siblings?.map(([parameter, raw, row]) => {
    if (parameter === selected.parameter) return selected
    return {
      ...selected,
      parameter,
      raw,
      row,
      value: magnitude(raw),
      limit: raw.startsWith('<') ? magnitude(raw.slice(1).trim()) : null,
    }
  }) ?? [selected]
  async function exportPeriod() {
    if (state.view !== 'tabla' || model.pages < 2) return downloadCsv(display)
    setDownload('loading')
    try {
      const full = { ...state, view: 'grafico' as const, page: undefined }
      const search = link(full).split('?')[1] ?? ''
      const all = await loadSeries(explorer, '/mediciones', search)
      const result = selectData(assemble(all), full)
      if (result.display.primary.points.length !== model.total)
        throw Error('El período está incompleto')
      downloadCsv(result.display)
      setDownload('idle')
    } catch {
      setDownload('error')
    }
  }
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
                  <SampleValue row={p} display={display} />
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
      <details className="ex-fold ex-downloads">
        <summary>Fuentes y descargas</summary>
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
          <button
            className="ex-action"
            disabled={download === 'loading'}
            onClick={exportPeriod}
          >
            <RiDownload2Line />{' '}
            {download === 'loading' ? 'Preparando CSV…' : 'Descargar CSV'}
            {state.view === 'tabla' && model.pages > 1
              ? ' del período completo'
              : ''}
          </button>
          {download === 'error' && (
            <p role="alert">
              No pudimos reunir el período completo. Vuelve a intentarlo.
            </p>
          )}
        </div>
        {study.id === 'sma' && (
          <div className="ex-links">
            <a href="/data/mediciones.csv" download>
              Descargar serie completa del río y sus afluentes (CSV)
            </a>
          </div>
        )}
      </details>
    </>
  )
}

function LegacyTables() {
  const ref = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    function show() {
      const id = location.hash.slice(1)
      if ((id === 'dga' || id === 'lo-barnechea') && ref.current) {
        const parent = ref.current.closest<HTMLDetailsElement>('.ex-advanced')
        if (parent) parent.open = true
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
}: {
  model: Model
  studies: Study[]
}) {
  const { study, state } = model
  const { site, metal } = state
  const list = studies.filter((s) => s.area === study.area)
  const earliest = report.intake.earlier
  const otherId = study.id === 'anam' ? 'pre' : 'anam'
  const otherIrrigation =
    study.area === 'riego' &&
    studies.some((s) => s.id === otherId && sitesOf(s).includes(site))
      ? resolveQuery(studies, { study: otherId, site, metal }).dates[0]
      : undefined
  return (
    <>
      <details className="ex-fold ex-context" key={'context-' + study.id}>
        <summary>Más sobre estos resultados</summary>
        {study.mode === 'labs' && (
          <>
            <p>
              El {maipo.publisher} informó ocho muestras de agua del{' '}
              {date(maipo.day)}. M1, M3 y M4 son puntos del río. M2 corresponde
              al pozo de Cuncumén antes del tratamiento. El informe del{' '}
              {date(maipo.published)} identifica el manganeso y el cobre como
              totales. Falta la hora de la toma.
            </p>
            <p>
              {study.area === 'captacion'
                ? 'La PUCV aclaró que estos resultados por sí solos no permiten concluir que el agua subterránea esté contaminada.'
                : 'Para el cobre de M3, la PUCV planteó dos posibles explicaciones de la diferencia entre laboratorios. Pueden influir el método o las diferencias entre las muestras. Falta confirmarlo.'}{' '}
              Consulta del {date(maipo.consulted)}.
            </p>
            <div className="ex-links">
              <Original
                url={maipo.report}
                label="Informe preliminar · 5 páginas"
              />
              <Original
                url={maipo.clarification}
                label="Aclaración de la PUCV · 25 dic"
              />
              <Original url={maipo.dga} label="Respuesta de la DGA · 25 dic" />
              <Original url={maipo.map} label="Mapa de puntos" />
              <Original url={maipo.figure} label="Figura 2 · pág. 3" />
              <Original url={maipo.conclusion} label="Conclusión técnica" />
              <Original url={maipo.post} label="Publicación original" />
              <Original url={maipo.sampling} label="Cobertura de la campaña" />
            </div>
          </>
        )}
        {['siss', 'peak'].includes(study.id) && (
          <aside className="ex-call">
            <h2>Dos cifras para la misma hora · 28 dic</h2>
            <p>{report29.previousBulletin.note}</p>
            <h2>Dos cifras por aclarar · 23 dic</h2>
            <p>
              La SISS informó {earliest.value} mg/L a las {earliest.time}. Aguas
              Andinas publicó un máximo diario de{' '}
              {government.peak.values['2026-12-23']} mg/L en el gráfico del 24.
              El gráfico del 25 muestra la lectura de las 07:00 para los días
              23, 24 y 25. Las fuentes no explican la diferencia del 23.
            </p>
            <p>
              Para el 22, el gráfico del 26 muestra 1,6 mg/L. El gráfico de
              máximos del 24 no rotulaba ese dato. Queda pendiente confirmar qué
              tipo de medición es.
            </p>
            <div className="ex-links">
              <Original url={report29.url} label="Gob.cl · Estado del día" />
              <Original url={report29.figure} label="Gráfico del 29" />
              <Original
                url={report29.previousBulletin.url}
                label="Balance del 28"
              />
              <Original
                url={report27.bulletin}
                label="Lectura del 27 a las 07:00"
              />
              <Original url={report28.figure} label="Gráfico del 28 · 07:00" />
              <Original url={report27.figure} label="Gráfico del 27" />
              <Original url={report26.figure} label="Gráfico del 26" />
              <Original
                url={governmentUpdate26}
                label="Lectura del 26 a las 07:00"
              />
              <Original url={government.peak.url} label="Máximos hasta el 24" />
              <Original url={readings.figure} label="Gráfico del 25" />
              <Original url={earliest.url} label="Comunicado oficial" />
            </div>
            <a
              className="ex-action"
              href={studyURL(study.id === 'peak' ? 'siss' : 'peak')}
            >
              Ver{' '}
              {study.id === 'peak' ? 'lecturas puntuales' : 'máximos diarios'}{' '}
              <RiArrowRightLine />
            </a>
          </aside>
        )}
        {study.area === 'riego' && (
          <>
            {site === 'Esperanza Bajo' &&
              (study.id === 'pre' || study.id === 'anam') && (
                <p>
                  La toma del 22 de diciembre a las 17:40 aparece en ambas
                  fuentes. Gob.cl difundió cifras preliminares. La minuta 14 de
                  ACHIPIA identifica la fracción y da más decimales.
                </p>
              )}
            {otherIrrigation && study.id !== 'dagua' && (
              <a
                className="ex-action ex-jump"
                href={studyURL(otherId, site, metal)}
              >
                Ver{' '}
                {otherId === 'pre'
                  ? 'el resultado preliminar'
                  : 'la medición de ACHIPIA'}{' '}
                del {short(otherIrrigation)} en {site} <RiArrowRightLine />
              </a>
            )}
            <aside className="ex-call">
              <h2>Reabrieron las 19 bocatomas de riego</h2>
              <p>
                Según el Gobierno, la DGA confirmó la reapertura el 26 de
                diciembre. Salud autorizó la apertura de Mallarauco el 24. La
                apertura de las demás comenzó el 25 a las 21:50. El balance no
                precisa cuándo empezó el riego en cada predio.
              </p>
              <div className="ex-links">
                <Original url={governmentUpdate26} label="Gobierno · 26 dic" />
                <Original url={report.url} label="Reporte Mapocho" />
                <Original url={healthUpdate} label="Autorización del Minsal" />
                <Original url={governmentUpdate25} label="Balance del 25 dic" />
                <a href="/alimentos?tab=alimentos">
                  Ver el estudio de alimentos →
                </a>
              </div>
            </aside>
          </>
        )}
        {study.id === 'dga' &&
          site === 'RM-LA' &&
          ['mn', 'mnd', 'cu', 'cud', 'cd', 'as', 'fe', 'mo', 'ph'].includes(
            metal,
          ) && (
            <aside className="ex-call">
              <h2>DGA · Siete tomas en afluentes</h2>
              <p>
                El informe 418/26 incluye siete puntos del 15 de diciembre. Los
                Almendros no figura en esa campaña.
              </p>
              <a
                className="ex-action"
                href={
                  studyURL('dga', 'Estero Plomito', metal) + '&fecha=2026-12-15'
                }
              >
                Explorar esta campaña <RiArrowRightLine />
              </a>
            </aside>
          )}
        {study.mode !== 'labs' && ['riego', 'rio'].includes(study.area) && (
          <a className="ex-action ex-jump" href="/fuentes#once">
            11 de diciembre · ¿Por qué hay tres cifras de manganeso?
            <RiArrowRightLine />
          </a>
        )}
        {study.id === 'sma' && (
          <div className="ex-links">
            <a href={riverPath(site as Station, metal as Metal)}>
              Ver este punto y parámetro en portada
            </a>
          </div>
        )}
        <div className="ex-links">
          <a href="/cronologia">Cronología</a>
          {study.area !== 'captacion' && (
            <a href="/fuentes?seccion=consulta-historica-del-minsal-y-la-dga">
              Consulta histórica del Minsal y la DGA
            </a>
          )}
          <a href="/fuentes">Fuentes y datos pendientes →</a>
        </div>
      </details>
      {list.length > 1 && (
        <details key={study.id} className="ex-fold ex-directory">
          <summary>
            <span>
              Fechas y puntos por estudio{' '}
              <small>{list.length + ' estudios'}</small>
            </span>
          </summary>
          <p className="ex-note">
            Elige un estudio para ver sus fechas, puntos y parámetros.
          </p>
          {list.map((src) => {
            const days = studyDays(src)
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
                        ? ' · Incluye los preliminares del 18 al 22'
                        : ''}
                  </small>
                </span>
                <span>{span(days[0], days.at(-1)!)}</span>
                {src === study ? <RiCheckLine /> : <RiArrowRightSLine />}
              </a>
            )
          })}
        </details>
      )}
      {study.area === 'rio' && <LegacyTables />}
    </>
  )
}
