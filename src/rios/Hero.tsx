import { RiFlaskFill, RiMapPin2Fill } from '@remixicon/react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { HeroLayout, RiverHeading } from '@/components/RiverHero'
import { CoverPlot } from '@/components/RiverWeek'
import { date } from '@/data'
import { markLabels } from '@/readingMarks'
import { visit } from '@/navigation'
import { regionalReport } from './cover'
import { valueLabel } from './measurements'
import {
  casePath,
  sectionPath,
  study,
  sampleId,
  laboratory,
  type RiverRecord,
  type RiverOption,
} from './model'

type Choice = { value: string; label: string }
function SelectReading({
  place = false,
  value,
  label,
  choices,
  change,
}: {
  place?: boolean
  value: string
  label: string
  choices: Choice[]
  change: (value: string) => void
}) {
  const icon = place ? <RiMapPin2Fill /> : <RiFlaskFill />
  const current = choices.find((c) => c.value === value)
  if (choices.length === 1)
    return (
      <span className="singleReading" title={current?.label}>
        {icon}
        {label}
      </span>
    )
  return (
    <Select value={value} onValueChange={change}>
      <SelectTrigger
        className={place ? 'choose' : ''}
        title={current?.label}
        aria-label={place ? 'Estación de monitoreo' : 'Parámetro del río'}
      >
        {icon}
        <SelectValue>
          <span>{label}</span>
        </SelectValue>
      </SelectTrigger>
      <SelectContent
        position="popper"
        collisionPadding={10}
        className="max-w-[calc(100vw-20px)]"
      >
        {choices.map((c) => (
          <SelectItem className="min-h-11" value={c.value} key={c.value}>
            {c.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function RegionalHero({
  rivers,
  data,
  search,
}: {
  rivers: RiverOption[]
  data: RiverRecord
  search?: string
}) {
  const { current, cover = [] } = data
  const target = new URLSearchParams(search).get('lectura')
  const selected =
    cover.find(({ sample }) => sampleId(sample) === target) ?? cover[0]
  if (!current || !selected)
    return (
      <div className="wrap sectionIntro" tabIndex={-1} id="resultado-rio">
        {current && <RiverHeading river={current.id} title={current.nombre} options={rivers} />}
        <p>{current?.pendiente}</p>
      </div>
    )
  const r = selected.sample
  const report = regionalReport(current, selected, cover)
  const result = report.result!
  const id = sampleId(r)
  const places = [...new Set(cover.map((s) => s.sample.lugar))]
  const options = cover.map((s) => s.sample).filter((s) => s.lugar === r.lugar)
  function go(key: string) {
    if (key !== id) visit(sectionPath(r.caso) + '?lectura=' + key)
  }
  function changePlace(place: string) {
    const rows = cover.map((s) => s.sample).filter((s) => s.lugar === place)
    const same = rows.find(
      (s) =>
        s.parametro === r.parametro &&
        s.fraccion === r.fraccion &&
        s.unidad === r.unidad &&
        laboratory(s) === laboratory(r),
    )
    go(sampleId(same ?? rows[0]))
  }
  const measurements = casePath(r.caso, r)
  const params = options.map((s) => ({
    value: sampleId(s),
    label: options.some((o) => o !== s && valueLabel(o) === valueLabel(s))
      ? valueLabel(s) + ' · ' + study(s)
      : valueLabel(s),
  }))
  return (
    <>
      {target && target !== id && (
        <p className="wrap" role="status">
          Esa lectura ya no está en portada. Se muestra la última disponible.
        </p>
      )}
      <HeroLayout
        options={rivers}
        report={report}
        detailsPath={measurements}
        sharePath={measurements}
        place={
          <SelectReading
            place
            value={r.lugar}
            label={report.place}
            choices={places.map((value) => ({ value, label: value }))}
            change={changePlace}
          />
        }
        parameter={
          <SelectReading
            value={id}
            choices={params}
            label={valueLabel(r)}
            change={go}
          />
        }
        week={
          <figure
            className="riverWeek regionalWeek"
            aria-label={
              result.independent
                ? 'Resultados por laboratorio en la misma fecha'
                : 'Últimas tomas, en orden de muestreo'
            }
          >
            <figcaption>
              <span>
                {result.independent ? 'Por laboratorio' : 'Últimas tomas'}
                {result.unit && <small> · {result.unit}</small>}
              </span>
              <a href={sectionPath(current.id, 'fuentes')} title={r.fuente}>
                {report.source}
              </a>
            </figcaption>
            {/* Al cambiar de laboratorio, las mismas tomas conservan el foco. */}
            <CoverPlot
              key={result.independent ? result.week[0].id : id}
              week={result.week}
              independent={result.independent}
              limits={result.limits}
              empty="Sin valores exactos en estas tomas"
              render={(i, children) => {
                const point = result.week[i]
                const status = point.atLimit
                  ? 'En el límite'
                  : markLabels(result.limits?.length === 2, false)[
                      point.mark?.tone ?? 'unknown'
                    ]
                return (
                  <button
                    type="button"
                    className="weekDay"
                    data-selected={point.selected}
                    data-tone={point.mark?.tone}
                    aria-pressed={result.independent ? point.selected : undefined}
                    title={[
                      r.parametro,
                      [point.label, result.unit].filter(Boolean).join(' '),
                      date(point.day),
                      point.tick !== date(point.day, false) && point.tick,
                      status,
                    ].filter(Boolean).join(' · ')}
                    onClick={() =>
                      result.independent
                        ? go(point.id!)
                        : visit(
                            sectionPath(r.caso, 'mediciones') +
                              '?dato=' +
                              point.id,
                          )
                    }
                  >
                    {children}
                    <span className="sr-only">
                      {' '}· {r.parametro}{result.unit && ' en ' + result.unit}
                      {' '}· {result.independent ? 'Mostrar laboratorio' : 'Ver medición'}
                    </span>
                  </button>
                )
              }}
            />
          </figure>
        }
      />
    </>
  )
}
