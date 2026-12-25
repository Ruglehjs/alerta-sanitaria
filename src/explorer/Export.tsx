import { useEffect, useRef, useState } from 'react'
import {
  RiCheckLine,
  RiDownload2Line,
  RiFileCopyLine,
  RiShareFill,
} from '@remixicon/react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { date, num } from '@/data'
import { order, pretty, refLabel } from './model'
import type { Display, Reading, Study } from './types'
import './export.css'

const areas = {
  rio: 'Ríos y esteros',
  captacion: 'Captación de agua cruda',
  riego: 'Agua de riego',
  potable: 'Red de agua potable',
}

function fraction({ selected, parameter }: Display) {
  if (selected.parameter.endsWith('x')) return 'Sin informar'
  if (/disuelt[oa]/i.test(parameter)) return 'Disuelta'
  if (/\btotal\b/i.test(parameter)) return 'Total'
  return ''
}

function series({ primary, secondary }: Display) {
  return secondary ? [primary, secondary] : [primary]
}

function observation(study: Study, point: Reading) {
  if (study.mode === 'labs') return 'Puntual · Preliminar'
  if (study.mode === 'max') return point.sample || 'Máximo diario'
  return 'Puntual'
}

function filename({ selected, secondary }: Display) {
  const { study, parameter, day } = selected
  return `alerta-${study}-${parameter}-${day}${secondary ? '-comparacion' : ''}`
}

export function downloadCsv(display: Display): void {
  const { parameter, unit, reference } = display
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
      'Fecha de toma',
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
    ...rows.map(({ point: p, label, study }) => [
      study.title,
      areas[study.area],
      label,
      p.day,
      p.time,
      parameter,
      fraction(display),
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
      p.note,
      p.ld == null ? '' : num(p.ld),
      p.lq == null ? '' : num(p.lq),
      reference?.use,
      reference && num(reference.value, reference.value < 1 ? 2 : 0),
      reference?.source,
      reference?.url,
      p.fullSite,
    ]),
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

function ShareOptions({ display, url }: Props) {
  const [image, setImage] = useState<{ file: File; src: string } | null>()
  const [status, setStatus] = useState('')
  const field = useRef<HTMLInputElement>(null)
  const { primary, secondary, selected, reference } = display
  const area = areas[primary.study.area]
  const place =
    secondary && secondary.site !== primary.site
      ? primary.label + ' y ' + secondary.label
      : primary.label
  const parameter =
    fraction(display) === 'Sin informar'
      ? display.parameter + ' · Fracción sin informar'
      : display.parameter
  const norm = reference
    ? `Límite de ${reference.use} · ${refLabel(reference)} · ${reference.source}`
    : 'Sin límite aplicado'
  const result = (p: Reading) =>
    [p.time && p.time + ' h', pretty(p), p.sample, p.source]
      .filter(Boolean)
      .join(' · ')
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
  const text = `${reference?.preliminary ? 'Preliminar · ' : ''}${area} · ${parameter} · ${date(selected.day)}. ${description}. ${norm}.${range}`

  // Radix monta las opciones al abrir. El enlace sigue disponible si falla el PNG.
  useEffect(() => {
    let active = true
    let src: string | undefined
    import('./image')
      .then(({ measurementImage }) =>
        measurementImage(display, {
          area,
          parameter,
          norm,
          host: import.meta.env.DEV
            ? 'alertasanitaria.cl'
            : new URL(url).hostname,
        }),
      )
      .then((blob) => {
        if (!active) return
        const file = new File([blob], filename(display) + '.png', {
          type: 'image/png',
        })
        src = URL.createObjectURL(file)
        setImage({ file, src })
      })
      .catch(() => {
        if (active) setImage(null)
      })
    return () => {
      active = false
      if (src) URL.revokeObjectURL(src)
    }
  }, [display, area, parameter, norm, url])

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setStatus('Enlace copiado')
    } catch {
      field.current?.select()
      setStatus('Copia el enlace seleccionado.')
    }
  }

  async function send() {
    try {
      const files = image && [image.file]
      await navigator.share(
        files && navigator.canShare?.({ files }) ? { files } : { text, url },
      )
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return
      setStatus('No se pudo compartir. Puedes copiar el enlace.')
    }
  }

  return (
    <>
      <DialogDescription>
        {place} · {parameter} · {date(selected.day)}
      </DialogDescription>
      {image ? (
        <img className="sharePreview" src={image.src} alt={text} />
      ) : image === null ? (
        <p role="status">
          No se pudo preparar la imagen. Puedes compartir el enlace.
        </p>
      ) : (
        <div className="sharePreview" role="status">
          Preparando imagen…
        </div>
      )}
      <div className="shareButtons">
        {image ? (
          <Button asChild>
            <a href={image.src} download={image.file.name}>
              <RiDownload2Line aria-hidden="true" /> Guardar imagen
            </a>
          </Button>
        ) : (
          image === undefined && (
            <Button disabled>
              <RiDownload2Line aria-hidden="true" /> Guardar imagen
            </Button>
          )
        )}
        <Button variant="outline" onClick={copy}>
          {status === 'Enlace copiado' ? (
            <RiCheckLine aria-hidden="true" />
          ) : (
            <RiFileCopyLine aria-hidden="true" />
          )}
          Copiar enlace
        </Button>
        {typeof navigator !== 'undefined' && !!navigator.share && (
          <Button onClick={send} disabled={image === undefined}>
            <RiShareFill aria-hidden="true" /> Compartir en otra app
          </Button>
        )}
      </div>
      <input
        aria-label="Enlace de la selección"
        ref={field}
        readOnly
        value={url}
        onFocus={(event) => event.target.select()}
        className="min-w-0 w-full rounded border p-2"
      />
      <span role="status" className="text-center text-sm empty:hidden">
        {status}
      </span>
    </>
  )
}
