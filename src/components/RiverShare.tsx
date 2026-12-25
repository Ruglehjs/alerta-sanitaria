import { useEffect, useState, useRef } from 'react'
import {
  RiCheckLine as Check,
  RiFileCopyFill as Copy,
  RiDownload2Fill as Download,
  RiShareFill as Share2,
} from '@remixicon/react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { origin } from '@/seo'
import type { CoverReport } from '@/hero'

type Props = { report: CoverReport; path: string }

export function RiverShare({ report, path }: Props) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          className="share"
          aria-label="Compartir medición"
          disabled={!report.result}
        >
          <Share2 /> Compartir <span>medición</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="shareSheet">
        <DialogTitle>Compartir medición</DialogTitle>
        <DialogDescription>
          {report.title + ' · ' + report.place} · {report.result?.date}
        </DialogDescription>
        <ShareOptions report={report} path={path} />
      </DialogContent>
    </Dialog>
  )
}

function ShareOptions({ report, path }: Props) {
  const [image, setImage] = useState<{ file: File; src: string } | null>()
  const [status, setStatus] = useState('')
  const field = useRef<HTMLInputElement>(null)
  const { result } = report
  const url = new URL(
    path,
    import.meta.env.DEV ? 'https://alertasanitaria.cl' : origin,
  ).href

  const description = result
    ? [
        report.title,
        report.place,
        result.date,
        report.name + ' en agua superficial',
        result.measured,
        result.caption,
        result.reference,
        report.source,
        report.note,
      ]
        .filter(Boolean)
        .join(' · ')
    : ''
  // Radix solo monta este componente cuando el lector abre el diálogo.
  useEffect(() => {
    let active = true
    let src: string | undefined
    import('@/riverImage')
      .then(({ riverImage }) => riverImage(report, url))
      .then((file) => {
        if (!active) return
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
  }, [report, url])

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setStatus('Enlace copiado')
    } catch {
      field.current?.select()
      setStatus('Selecciona y copia el enlace.')
    }
  }

  async function send() {
    if (!result) return
    const files = image ? [image.file] : []
    const content =
      files.length && navigator.canShare?.({ files })
        ? { files }
        : {
            text: description,
            url,
          }
    try {
      await navigator.share(content)
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return
      setStatus('No se pudo compartir. Puedes copiar el enlace.')
    }
  }

  return (
    <>
      {image ? (
        <img className="sharePreview" src={image.src} alt={description} />
      ) : image === null ? (
        <p className="text-sm" role="status">
          No se pudo preparar la imagen. Puedes compartir el enlace.
        </p>
      ) : (
        <div className="sharePreview" role="status">
          Preparando imagen…
        </div>
      )}
      <div className="shareButtons">
        {image === undefined ? (
          <Button disabled>
            <Download /> Guardar imagen
          </Button>
        ) : (
          image && (
            <Button asChild>
              <a href={image.src} download={image.file.name}>
                <Download /> Guardar imagen
              </a>
            </Button>
          )
        )}
        <Button variant="outline" onClick={copy}>
          {status === 'Enlace copiado' ? <Check /> : <Copy />} Copiar enlace
        </Button>
        {typeof navigator !== 'undefined' && !!navigator.share && (
          <Button onClick={send} disabled={image === undefined}>
            <Share2 /> Compartir en otra app
          </Button>
        )}
      </div>
      <input
        aria-label="Enlace de la estación"
        readOnly
        value={url}
        onFocus={(e) => e.target.select()}
        className="w-full rounded border p-2"
        ref={field}
      />
      <span role="status" className="text-sm text-center empty:hidden">
        {status}
      </span>
    </>
  )
}
