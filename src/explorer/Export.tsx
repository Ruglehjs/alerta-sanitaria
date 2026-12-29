import { ImageActions } from '@/components/ImageActions'
import {
  agencyColumn,
  agencyLabel,
  agencyPair,
  agencySource,
  unconfirmedFraction,
} from '@/aportes/monitoreo'
import { RiShareFill } from '@remixicon/react'
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { date, num } from '@/data'
import { referenceFor } from '@/irrigation'
import { order, parameter as parameterName, pretty, refLabel } from './model'
import type { Display, Reading, Study } from './types'
import { verdict } from './verdict'
import './export.css'

const areas = {
  rio: 'Ríos y esteros',
  captacion: 'Captación de agua cruda',
  riego: 'Agua de riego',
  potable: 'Red de agua potable',
}

function fraction(selected: Reading) {
  if (unconfirmedFraction(selected)) return 'Sin especificar'
  if (selected.parameter.endsWith('x')) return 'Sin informar'
  const parameter = parameterName(selected.parameter)
  if (/disuelt[oa]/i.test(parameter)) return 'Disuelta'
  if (/\btotal\b/i.test(parameter)) return 'Total'
  return ''
}

function series({ primary, secondary }: Display) {
  return secondary ? [primary, secondary] : [primary]
}

function observation(study: Study, point: Reading) {
  if (study.mode === 'labs' || point.preliminary) return 'Puntual · Preliminar'
  if (study.mode === 'max') return point.sample || 'Máximo diario'
  return 'Puntual'
}

function filename({ selected, secondary, monitoring }: Display) {
  const { study, parameter, day } = selected
  return `alerta-${monitoring ? 'monitoreo' : study}-${parameter}-${day}${secondary ? '-comparacion' : ''}`
}

export function downloadCsv(display: Display): void {
  const { unit } = display
  const rows = series(display)
    .flatMap(({ points, label, study }) =>
      points.map((point) => ({ point, label, study })),
    )
    .sort((a, b) => order(a.point, b.point))
  const cells = [
    [
      'Estudio',
      'Matriz',
      'Punto',
      display.primary.study.id === 'siss' ? 'Fecha del dato' : 'Fecha de toma',
      'Hora Chile',
      'Parámetro',
      'Fracción',
      'Valor original',
      'Unidad',
      'Observación',
      'Documento',
      'Muestra o registro',
      'Método',
      'Fecha de la fuente',
      'Tipo de fecha',
      'URL',
      'Fila',
      'Nota',
      'LD',
      'LQ',
      'Uso de referencia',
      'Límite',
      'Fuente del límite',
      'URL del límite',
      'Punto en la fuente',
    ],
    ...rows.map(({ point: p, label, study }) => {
      const reference = unconfirmedFraction(p) ? undefined : display.reference
      return [
        study.title,
        areas[study.area],
        label,
        p.day,
        p.time,
        unconfirmedFraction(p) || (agencyPair(display) && study.id !== 'sma')
          ? agencyColumn(p.parameter)
          : parameterName(p.parameter),
        fraction(p),
        p.raw,
        unit,
        observation(study, p),
        p.source,
        p.sample,
        p.method,
        p.published,
        p.dateLabel,
        p.url,
        p.row,
        display.monitoring
          ? [agencySource(display), p.note].filter(Boolean).join(' ')
          : p.note,
        p.ld == null ? '' : num(p.ld),
        p.lq == null ? '' : num(p.lq),
        reference?.use,
        reference && num(reference.value, reference.value < 1 ? 2 : 0),
        reference?.source,
        reference?.url,
        p.fullSite,
      ]
    }),
  ]
  const quote = (value: string | number | undefined) =>
    '"' + String(value ?? '').replaceAll('"', '""') + '"'
  const csv = cells.map((row) => row.map(quote).join(';')).join('\r\n')
  const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = filename(display) + '.csv'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}

type Props = { display: Display; url: string }

export function Share({ display, url }: Props) {
  return (
    <Dialog>
      <DialogTrigger className="explorerShare">
        <RiShareFill aria-hidden="true" /> Compartir
      </DialogTrigger>
      <DialogContent className="shareSheet explorerShareSheet">
        <DialogTitle>Compartir medición</DialogTitle>
        <ShareOptions key={url} display={display} url={url} />
      </DialogContent>
    </Dialog>
  )
}

function shareReference({ primary, selected, unit, reference }: Display) {
  if (reference && unit === 'mg/L')
    return `Límite de ${reference.use} · ${refLabel(reference)} · ${reference.source}`
  if (primary.study.area === 'rio' || primary.study.area === 'riego') {
    const guide = referenceFor({ code: selected.parameter, unit })
    if (guide.kind === 'range') return guide.label + ' · Riego · NCh 1333'
  }
}

export function measurementSummary(display: Display) {
  const { primary, secondary, selected, reference } = display
  const area = areas[primary.study.area]
  const place =
    secondary && secondary.site !== primary.site
      ? primary.label + ' y ' + secondary.label
      : primary.label
  const parameter =
    unconfirmedFraction(selected) && !secondary
      ? display.parameter + ' · Fracción sin confirmar'
      : fraction(selected) === 'Sin informar'
        ? display.parameter + ' · Fracción sin informar'
        : agencyLabel(display)
  const guide = shareReference(display)
  const norm =
    guide && agencyPair(display)
      ? guide + ' · Solo CEA'
      : agencyPair(display) && selected.parameter === 'mnd'
        ? 'El límite de riego corresponde al total'
        : (guide ?? 'Sin límite aplicado')
  const result = (p: Reading) => {
    const status = verdict(display, p)
    return [
      p.time ? p.time + ' h' : p.slot && p.slot + ' sin hora publicada',
      agencyPair(display) &&
        (p.study !== 'sma'
          ? agencyColumn(p.parameter)
          : parameterName(p.parameter)),
      pretty(p),
      (guide || status.disputed) && status.title,
      p.limit !== null && 'Valor exacto desconocido',
      p.sample,
      p.source,
    ]
      .filter(Boolean)
      .join(' · ')
  }
  const description = series(display)
    .map(({ study, label, points }) => {
      const readings = secondary
        ? points.filter((p) => p.day === selected.day)
        : [selected]
      return [label, study.title, ...readings.map(result)].join(' · ')
    })
    .join('. ')
  const first = primary.points[0].day
  const last = primary.points.at(-1)!.day
  const range =
    first === last ? '' : ` Período del ${date(first)} al ${date(last)}.`
  const text = `${selected.preliminary || reference?.preliminary ? 'Preliminar · ' : ''}${area} · ${parameter} · ${date(selected.day)}. ${description}. ${norm}.${range}`
  return { place, area, parameter, norm, text }
}

function ShareOptions({ display, url }: Props) {
  const { place, area, parameter, norm, text } = measurementSummary(display)
  return (
    <ImageActions
      label={[place, parameter, date(display.selected.day)].join(' · ')}
      text={display.monitoring ? agencySource(display) + ' ' + text : text}
      url={url}
      name={filename(display)}
      makeImage={() =>
        import('./image').then(({ measurementImage }) =>
          measurementImage(display, { area, parameter, norm }),
        )
      }
    />
  )
}
