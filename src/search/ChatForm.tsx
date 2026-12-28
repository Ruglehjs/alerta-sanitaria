import { RiArrowUpLine } from '@remixicon/react'
import type { RefObject } from 'react'

// El primer borrador queda solo en la pestaña, fuera del historial y la URL.
let draft = ''

export function ChatForm({
  field,
  first = false,
  prefill,
  busy = false,
  send,
}: {
  field: RefObject<HTMLTextAreaElement | null>
  first?: boolean
  prefill?: string
  busy?: boolean
  send: (question: string) => void
}) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        const text = field.current!.value.trim()
        if (busy || !text) return
        if (first) draft = ''
        send(text)
      }}
    >
      <textarea
        ref={field}
        rows={1}
        name="texto"
        aria-label={
          first ? 'Tu pregunta sobre este caso' : 'Continuar la conversación'
        }
        autoComplete="off"
        maxLength={140}
        enterKeyHint="send"
        placeholder={
          first ? 'Pregunta a la IA sobre este caso…' : 'Sigue preguntando…'
        }
        defaultValue={first ? (prefill ?? draft) : ''}
        onInput={
          first
            ? (event) => {
                draft = event.currentTarget.value
              }
            : undefined
        }
        onKeyDown={(event) => {
          if (
            event.key === 'Enter' &&
            !event.shiftKey &&
            !event.nativeEvent.isComposing
          ) {
            event.preventDefault()
            event.currentTarget.form?.requestSubmit()
          }
        }}
      />
      <button
        type="submit"
        className="askArrow"
        disabled={busy}
        aria-label={first ? 'Enviar pregunta' : 'Enviar otra pregunta'}
      >
        <RiArrowUpLine size={22} aria-hidden />
      </button>
    </form>
  )
}
