import { useEffect, useRef, useState } from 'react'
import {
  RiCheckLine,
  RiShareFill,
  RiDownload2Line,
  RiFileCopyLine,
} from '@remixicon/react'
import { Button } from '@/components/ui/button'
import { DialogDescription } from '@/components/ui/dialog'

export function ImageActions({
  label,
  text,
  imageAlt = text,
  url,
  name,
  makeImage,
}: {
  label: string
  text: string
  imageAlt?: string
  url: string
  name: string
  makeImage: () => Promise<Blob>
}) {
  const [image, setImage] = useState<{ file: File; src: string } | null>()
  const [status, setStatus] = useState('')
  const field = useRef<HTMLInputElement>(null)
  // Radix monta las opciones al abrir. El enlace sigue disponible si falla el PNG.
  useEffect(() => {
    let active = true
    let src: string | undefined
    makeImage()
      .then((blob) => {
        if (!active) return
        const file = new File([blob], name + '.png', {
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
  }, [makeImage, name])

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
      <DialogDescription>{label}</DialogDescription>
      {image ? (
        <img className="sharePreview" src={image.src} alt={imageAlt} />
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
