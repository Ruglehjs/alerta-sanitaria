import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type { Section } from '../navigation'
import { useLastChat } from './conversation'

type Dialog = (typeof import('./ChatDialog'))['default']

export type ChatView = {
  params: URLSearchParams
  origin?: DOMRect
  submitted?: boolean
  open: boolean
}

export type ChatPage = { section: Section; river: string }

export function Chat(page: ChatPage) {
  const opener = useRef<HTMLElement | null>(null)
  const [view, setView] = useState<ChatView>()
  const [ChatDialog, setDialog] = useState<Dialog>()
  // Preparar la ventana tras pintar el sitio permite enfocar el campo en el
  // mismo gesto que la abre, incluso con teclado táctil. El índice sigue aparte.
  useEffect(() => {
    if (ChatDialog) return
    const load = () => {
      void import('./ChatDialog').then(({ default: Dialog }) =>
        setDialog(() => Dialog),
      )
    }
    if (view) load()
    else {
      const frame = requestAnimationFrame(load)
      return () => cancelAnimationFrame(frame)
    }
  }, [view, ChatDialog])

  const last = useLastChat()
  const getLastChat = useEffectEvent(() => last)
  useEffect(() => {
    function sync() {
      const params = new URLSearchParams(location.hash.slice(1))
      // popstate y hashchange pueden avisar del mismo cambio.
      setView((current) => {
        if (!params.has('buscar'))
          return current?.open ? { ...current, open: false } : current
        if (current?.open && current.params.toString() === params.toString())
          return current
        return { params, open: true }
      })
    }
    function launch(event: Event) {
      const fromCover = (event as CustomEvent).detail === 'new'
      const last = fromCover ? undefined : getLastChat()
      opener.current = event.target as HTMLElement
      const params = last
        ? new URLSearchParams(last.hash.slice(1))
        : new URLSearchParams({ buscar: '', pregunta: '1' })
      const origin = fromCover
        ? opener.current.getBoundingClientRect()
        : undefined
      history.pushState({ ...last?.state, siteChat: true }, '', '#' + params)
      setView({ params, origin, open: true })
    }
    sync()
    window.addEventListener('alerta:ask', launch)
    window.addEventListener('popstate', sync)
    window.addEventListener('hashchange', sync)
    return () => {
      window.removeEventListener('alerta:ask', launch)
      window.removeEventListener('popstate', sync)
      window.removeEventListener('hashchange', sync)
    }
  }, [])

  if (!view) return null
  if (!ChatDialog)
    return (
      <span role="status" className="sr-only">
        Abriendo el chat…
      </span>
    )
  return (
    <ChatDialog
      page={page}
      view={view}
      setView={setView}
      restoreFocus={() => {
        // La portada puede haberse montado de nuevo al volver de una ficha.
        const origin = opener.current
        const target = origin?.isConnected
          ? origin
          : origin?.id
            ? document.getElementById(origin.id)
            : null
        ;(
          target ??
          document.getElementById('chatTrigger') ??
          document.getElementById('contenido')
        )?.focus({ preventScroll: true })
      }}
    />
  )
}
