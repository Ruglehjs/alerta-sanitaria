import { SectionArt } from '@/components/TopicArt'
import { Repository } from '@/Repository'
import { useState } from 'react'
import { scopedPath } from '@/navigation'
import type { RiverOption } from '@/rios/model'
import {
  RiArrowRightLine as ArrowRight,
  RiSendPlaneFill as Send,
  RiShieldCheckFill as ShieldCheck,
} from '@remixicon/react'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'

const pages = import.meta.env.MODE === 'pages'
const endpoint = pages ? '/api/aportes' : '/aportes.html'

export default function Contact({ river }: { river?: RiverOption }) {
  const id = river?.id ?? 'mapocho'
  const context = river && id !== 'mapocho' ? '[' + river.nombre + '] ' : ''
  const [state, set] = useState<
    'idle' | 'sending' | 'sent' | 'error' | 'invalid'
  >('idle')
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget,
      fields = new FormData(form)
    if (state === 'sending' || fields.get('bot-field')) return
    const message = String(fields.get('mensaje')).trim()
    if (message.length < 10) {
      set('invalid')
      return
    }
    if (context) fields.set('mensaje', context + message)
    set('sending')
    try {
      const result = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(fields as unknown as Record<string, string>),
        signal: AbortSignal.timeout(15000),
      })
      if (
        !result.ok ||
        (pages
          ? result.status !== 201 || !(await result.json()).received
          : !result.redirected &&
            (await result.text()).includes('name="bot-field"'))
      )
        throw Error()
      set('sent')
      form.reset()
    } catch {
      set('error')
    }
  }
  return (
    <section className="contact sectionIntro">
      <div>
        <div className="illustratedIntro">
          <SectionArt name="contacto" />
          <div className="eyebrow">Contacto</div>
          <h2>Comparte una fuente</h2>
        </div>
        <p>
          ¿Encontraste una medición, una resolución o una noticia sobre el{' '}
          {river?.nombre ?? 'Río Mapocho'}? Comparte el documento original y
          cuéntanos qué aporta o qué dato debemos corregir.
        </p>

        <a className="link" href={scopedPath(id, 'aportes-ciudadanos')}>
          Ver aportes ciudadanos <ArrowRight />
        </a>

      </div>
      <form name="aportes" method="POST" action={endpoint} onSubmit={submit}>
        <input type="hidden" name="form-name" value="aportes" />
        <input type="hidden" name="bot-field" />
        <Label htmlFor="email">Tu correo</Label>
        <Input
          type="email"
          name="email"
          id="email"
          autoComplete="email"
          required
          maxLength={254}
        />
        <Label htmlFor="fuente">Enlace al documento o noticia (opcional)</Label>
        <Input
          type="url"
          id="fuente"
          name="fuente"
          pattern="https?://.+"
          placeholder="https://"
          maxLength={1500}
        />
        <Label htmlFor="mensaje">
          Información o corrección{context && ' · ' + river?.nombre}
        </Label>
        <Textarea
          id="mensaje"
          aria-describedby="contact-privacy"
          name="mensaje"
          required
          maxLength={3500 - context.length}
          minLength={10}
          className="min-h-32"
        />
        <p className="note" id="contact-privacy">
          <ShieldCheck className="inline size-4" /> Revisamos los aportes antes
          de publicarlos. Evita incluir domicilios, datos médicos o información
          privada.{' '}
          {pages
            ? 'Guardamos tu aporte y tu correo en Cloudflare KV. Netlify los envía al equipo para que podamos responderte.'
            : 'Netlify recibirá el aporte y tu correo para que podamos responderte.'}{' '}
          Este canal no atiende emergencias.
        </p>
        <Button type="submit" disabled={state === 'sending'}>
          <Send />
          {state === 'sending' ? 'Enviando…' : 'Enviar aporte'}
        </Button>
        {state === 'sent' && (
          <Alert role="status">
            <AlertTitle>Recibimos tu aporte</AlertTitle>
            <AlertDescription>
              Gracias por compartir información para revisar.
            </AlertDescription>
          </Alert>
        )}
        {state === 'invalid' && (
          <p role="alert">Escribe al menos 10 caracteres de información.</p>
        )}
        {state === 'error' && (
          <Alert>
            <AlertTitle>No pudimos confirmar el envío.</AlertTitle>
            <AlertDescription>
              Tu texto sigue en el formulario. Intenta de nuevo en unos minutos.
            </AlertDescription>
          </Alert>
        )}
      </form>
      <aside className="codeContributions">
        <p>También puedes proponer cambios al código o a las fuentes mediante un pull request.</p>
        <Repository />
      </aside>
    </section>
  )
}
