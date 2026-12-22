import { useEffect, useState } from 'react'
import { Check, Copy, Download, Share2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { stationPath } from '@/navigation'
import { origin } from '@/seo'
import { stations } from '@/data'
import type { RiverReport } from '@/riverReport'

export function RiverShare({ report }: { report: RiverReport }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          className="share"
          aria-label="Compartir medición"
          disabled={!report.result}
        >
          <Share2 /> <span>Compartir</span>
        </button>
      </DialogTrigger>
      <DialogContent className="shareSheet">
        <DialogTitle>Compartir medición</DialogTitle>
        <DialogDescription>
          {stations[report.station]} · {report.result?.date}
        </DialogDescription>
        <ShareOptions report={report} />
      </DialogContent>
    </Dialog>
  )
}

function ShareOptions({ report }: { report: RiverReport }) {
  const [image, setImage] = useState<{ file: File; src: string } | null>()
  const [status, setStatus] = useState('')
  const [manual, setManual] = useState(false)
  const { station, result } = report
  const url = new URL(
    stationPath(station),
    import.meta.env.DEV ? 'https://alertasanitaria.cl' : origin,
  ).href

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
      setManual(false)
      setStatus('Enlace copiado')
    } catch {
      setManual(true)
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
            text: `${stations[station]} · ${result.date}. Manganeso total en agua superficial: ${result.measured}. Límite para riego: ${result.limit}.`,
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
        <img
          className="sharePreview"
          src={image.src}
          alt={`${report.title}, ${result?.date}. Manganeso total: ${result?.measured}. Límite para riego: ${result?.limit}.`}
        />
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
          <Button
            variant="outline"
            onClick={send}
            disabled={image === undefined}
          >
            <Share2 /> Compartir en otra app
          </Button>
        )}
      </div>
      {manual && (
        <input
          aria-label="Enlace de la estación"
          readOnly
          value={url}
          onFocus={(e) => e.target.select()}
          className="w-full rounded border p-2"
        />
      )}
      <span role="status" className="text-sm text-center empty:hidden">
        {status}
      </span>
    </>
  )
}
