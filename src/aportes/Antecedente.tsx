import { useRef, useState } from 'react'
import { RiArrowLeftLine, RiFileCopyLine, RiShareFill } from '@remixicon/react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { date } from '@/data'
import { antecedentPath, type ArchiveRecord } from './antecedentes'
import { investigationPath } from './informe'
import { archiveLabel } from './monitoreo'

function ShareLink({ item }: { item: ArchiveRecord }) {
  const field = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState('')
  const path = antecedentPath(item.id)
  const url =
    typeof window === 'undefined' ? path : new URL(path, location.origin).href

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setStatus('Enlace copiado')
    } catch {
      field.current?.focus()
      field.current?.select()
      setStatus('Copia el enlace seleccionado.')
    }
  }

  async function share() {
    try {
      await navigator.share({ title: item.titulo, url })
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return
      setStatus('No se pudo compartir. Puedes copiar el enlace.')
    }
  }

  return (
    <Dialog onOpenChange={() => setStatus('')}>
      <DialogTrigger asChild>
        <Button className="broncesShare" aria-label="Compartir esta ficha">
          <RiShareFill aria-hidden="true" /> Compartir
        </Button>
      </DialogTrigger>
      <DialogContent className="shareSheet">
        <DialogTitle>Compartir esta ficha</DialogTitle>
        <DialogDescription>{item.titulo}</DialogDescription>
        <div className="shareButtons">
          <Button onClick={copy}>
            <RiFileCopyLine aria-hidden="true" /> Copiar enlace
          </Button>
          {typeof navigator !== 'undefined' && !!navigator.share && (
            <Button variant="outline" onClick={share}>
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
      </DialogContent>
    </Dialog>
  )
}

export function Antecedente({ item }: { item?: ArchiveRecord }) {
  return (
    <article className="broncesStudy" aria-labelledby="study-title">
      <div className="broncesTop">
        <a className="broncesBack" href={investigationPath}>
          <RiArrowLeftLine aria-hidden="true" /> Ver investigación
        </a>
        {item && <ShareLink key={item.id} item={item} />}
      </div>
      <header className="broncesHead">
        <div className="eyebrow">Aporte ciudadano · {archiveLabel}</div>
        <h1 id="study-title">Los Bronces</h1>
      </header>
      {item ? (
        <section
          className="broncesReading"
          key={item.id}
          aria-labelledby="finding-title"
        >
          <div className="broncesLead">
            <p className="broncesLocation">
              {item.lugar} ·{' '}
              {item.fecha ? (
                <>
                  Documento del{' '}
                  <time dateTime={item.fecha}>{date(item.fecha)}</time>
                </>
              ) : (
                'Documento sin fecha confirmada'
              )}
            </p>
            <h2 id="finding-title">{item.titulo}</h2>
            <p>{item.texto}</p>
            <p>{item.alcance}</p>
          </div>
          <section
            className="broncesEvidence broncesPart"
            aria-labelledby="record-sources"
          >
            <div className="broncesSources">
              <h3 id="record-sources">Fuentes de esta ficha</h3>
              <p>
                Alerta Sanitaria revisó esta ficha el{' '}
                <time dateTime={item.revision}>{date(item.revision)}</time>. El
                origen y la versión de las copias no cuentan con certificación
                independiente.
              </p>
              <ul>
                {item.fuentes.map(({ codigo, tipo, ubicacion }) => (
                  <li key={[tipo, codigo, ubicacion].join(' · ')}>
                    <strong>
                      {tipo} {codigo}
                    </strong>
                    <p>{ubicacion}</p>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </section>
      ) : (
        <p role="status">
          Esta ficha no está disponible. Puedes consultar la investigación de
          Los Bronces.
        </p>
      )}
    </article>
  )
}
