import { useMemo, useRef, useState } from 'react'
import {
  RiArrowLeftLine,
  RiArrowRightLine,
  RiFileCopyLine,
  RiScales3Line,
} from '@remixicon/react'
import { Button } from '@/components/ui/button'
import { Source } from '@/components/Source'
import { scopedPath } from '@/navigation'
import type { RiverOption } from '@/rios/model'
import { Disclosure } from './Desglose'
import { Comparison, ShareSummary } from './Ficha'
import { lawSource, lawVersion, overview, topics } from './guiaLey'
import { lawPath } from './ley'
import './ley.css'

const date = '26 dic 2026'

function Byline() {
  return (
    <p className="contributor">
      Guía de <strong>Alerta Sanitaria</strong> ·{' '}
      <time dateTime="2026-12-26">{date}</time>
    </p>
  )
}

export function LawPreview({ river }: { river: RiverOption }) {
  return (
    <article className="contribution broncesIntro" aria-labelledby="ley-titulo">
      <div>
        <div className="eyebrow">
          <RiScales3Line size={17} aria-hidden /> Medio ambiente · Chile
        </div>
        <h3 id="ley-titulo">{overview.titulo}</h3>
        <p>{overview.resumen} Revisa cómo hacerlo y dónde denunciar.</p>
        <Byline />
        <Source href={lawSource}>Ley 19.300 en LeyChile</Source>
      </div>
      <Button
        asChild
        className="min-h-11 justify-self-start bg-(--highlight) text-(--on-highlight) font-semibold"
      >
        <a href={lawPath(river.id)}>
          Leer la guía <RiArrowRightLine aria-hidden />
        </a>
      </Button>
    </article>
  )
}

function RequestExample({ river }: { river: RiverOption }) {
  const example = useRef<HTMLParagraphElement>(null)
  const [status, setStatus] = useState('')
  async function copy() {
    const paragraph = example.current
    if (!paragraph) return
    try {
      await navigator.clipboard.writeText(paragraph.innerText)
      setStatus('Ejemplo copiado. Completa el sector y las fechas.')
    } catch {
      window.getSelection()?.selectAllChildren(paragraph)
      setStatus('Copia el texto seleccionado y completa los datos.')
    }
  }
  return (
    <div className="authorNote">
      <h3>Ejemplo de solicitud</h3>
      <p ref={example}>
        Solicito copia de los análisis de agua del {river.nombre} en [sector]
        entre [fecha de inicio] y [fecha de término], con las planillas y los
        certificados de laboratorio disponibles.
      </p>
      <Button variant="outline" className="mt-2 min-h-11" onClick={copy}>
        <RiFileCopyLine aria-hidden /> Copiar ejemplo
      </Button>
      <span className="documentRef empty:hidden" role="status">
        {status}
      </span>
    </div>
  )
}

export function LawGuide({
  river,
  search,
}: {
  river: RiverOption
  search?: string
}) {
  const view = new URLSearchParams(search).get('vista')
  const selected = topics.find((topic) => topic.id === view)
  const summary = useMemo(
    () => ({
      ...(selected ?? overview),
      origen: 'Guía ciudadana · Ley 19.300',
      lugar: selected?.lugar ?? 'Chile · ' + river.nombre,
      fecha: 'Consulta del ' + date,
    }),
    [river.nombre, selected],
  )
  return (
    <article className="broncesStudy lawGuide" aria-labelledby="ley-titulo">
      <div className="broncesTop">
        <a
          className="broncesBack"
          href={scopedPath(river.id, 'aportes-ciudadanos')}
        >
          <RiArrowLeftLine aria-hidden /> Aportes ciudadanos
        </a>
        <ShareSummary
          key={summary.titulo}
          item={summary}
          path={lawPath(river.id, selected?.id)}
          name={['ley-19300', river.id, selected?.id].filter(Boolean).join('-')}
        />
      </div>
      <div className="broncesReading">
        <div className="broncesLead broncesContext">
          <div>
            <p className="broncesLocation">Aporte ciudadano · Chile</p>
            <h2 id="ley-titulo">{overview.titulo}</h2>
            <p>{overview.resumen}</p>
            <p>{overview.alcance}</p>
            <Byline />
          </div>
          <Comparison item={overview} />
        </div>
        {topics.map((topic) => (
          <Disclosure
            key={topic.id}
            label={topic.titulo}
            open={selected === topic}
            href={lawPath(river.id, selected === topic ? undefined : topic.id)}
          >
            <div className="broncesEvidence pb-4">
              <p>{topic.resumen}</p>
              {topic.id === 'informes' && (
                <RequestExample key={river.id} river={river} />
              )}
              {topic.detalles?.map((text) => (
                <p key={text}>{text}</p>
              ))}
              <p>{topic.alcance}</p>
              <span className="documentRef">{topic.referencia}</span>
              <div className="broncesSourcesList">
                {topic.enlaces.map(([label, href]) => (
                  <a key={href} href={href} target="_blank" rel="noreferrer">
                    {label}
                  </a>
                ))}
              </div>
            </div>
          </Disclosure>
        ))}
        <div className="publication mt-6">
          <cite>Ley 19.300 sobre Bases Generales del Medio Ambiente</cite>
          <p>
            Ministerio Secretaría General de la Presidencia · Publicada el{' '}
            <time dateTime="1994-03-09">9 de marzo de 1994</time>.
            <br />
            Fuente sugerida por la comunidad. Consultamos la Biblioteca del
            Congreso Nacional el <time dateTime="2026-12-26">{date}</time>.
          </p>
          <div className="flex flex-wrap gap-x-5">
            <Source href={lawSource}>LeyChile · Texto actualizado</Source>
            <Source href={lawVersion}>
              Versión del 1 de noviembre de 2026
            </Source>
          </div>
        </div>
      </div>
    </article>
  )
}
