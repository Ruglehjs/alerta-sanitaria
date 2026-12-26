import { useCallback } from 'react'
import { RiFilePaper2Line, RiShareFill } from '@remixicon/react'
import { Button } from '@/components/ui/button'
import { ImageActions } from '@/components/ImageActions'
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import type { Summary } from './resumen'

export function Comparison({
  item,
}: {
  item: Pick<Summary, 'rotulo' | 'filas' | 'referencia'>
}) {
  return (
    <figure className="documentComparison">
      <figcaption>
        <RiFilePaper2Line aria-hidden="true" />
        {item.rotulo}
      </figcaption>
      <dl>
        {item.filas.map(({ etiqueta, valor }) => (
          <div key={etiqueta}>
            <dt>{etiqueta}</dt>
            <dd>{valor}</dd>
          </div>
        ))}
      </dl>
      <span className="documentRef">{item.referencia}</span>
    </figure>
  )
}

export function ShareSummary({
  item,
  path,
  name,
}: {
  item: Summary
  path: string
  name: string
}) {
  const makeImage = useCallback(async () => {
    const { findingImage } = await import('./imagen')
    return findingImage(item, path)
  }, [item, path])
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button className="broncesShare" aria-label="Compartir esta ficha">
          <RiShareFill aria-hidden="true" /> Compartir
        </Button>
      </DialogTrigger>
      <DialogContent className="shareSheet">
        <DialogTitle>Compartir esta ficha</DialogTitle>
        <ImageActions
          label={item.titulo}
          name={name}
          text={[
            item.origen,
            item.lugar,
            item.fecha,
            item.titulo,
            item.resumen,
            item.rotulo,
            ...item.filas.map(({ etiqueta, valor, hora, otro, otraHora }) =>
              [
                etiqueta,
                item.columnas?.[0],
                valor,
                hora,
                item.columnas?.[1],
                otro,
                otraHora,
              ]
                .filter(Boolean)
                .join(' '),
            ),
            item.alcance,
            item.referencia,
          ].join(' · ')}
          url={
            typeof window === 'undefined'
              ? path
              : new URL(path, location.origin).href
          }
          makeImage={makeImage}
        />
      </DialogContent>
    </Dialog>
  )
}
