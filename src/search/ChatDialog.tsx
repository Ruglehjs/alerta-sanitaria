import './chat.css'
import {
  useEffect,
  useEffectEvent,
  type Dispatch,
  type SetStateAction,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
} from 'react'
import { flushSync } from 'react-dom'
import { RiArrowLeftLine, RiEditBoxLine, RiHistoryLine } from '@remixicon/react'
import { Button } from '@/components/ui/button'
import { logoUrl } from '../logo'
import { shareDomain } from '../share/identity'
import { links, visit } from '../navigation'
import { AskMark } from './Question'
import { ChatForm } from './ChatForm'
import { useLastChat } from './conversation'
import type { ChatPage, ChatView } from './Chat'
import type { Exchange } from './Answer'

type Replies = typeof import('./Answer')
let cached: Loaded | undefined
type Loaded = {
  Answer: Replies['Answer']
  index: ReturnType<Replies['prepare']>
}

function openingExample(section: ChatPage['section'], river: string) {
  if (river)
    return ['Últimas noticias', '¿Qué noticias hay sobre el ' + river + '?']
  if (section === 'contacto' || section === 'aportes-ciudadanos')
    return ['Enviar una fuente', '¿Cómo puedo enviar una fuente?']
  if (section === 'mediciones')
    return ['Certificados', '¿Dónde puedo ver los certificados?']
  if (section === 'alimentos')
    return ['Alimentos', '¿Qué se sabe de los alimentos?']
  return ['Mi comuna', '¿Qué sanitaria entrega agua en mi comuna?']
}

export default function ChatDialog({
  page,
  view,
  setView,
  restoreFocus,
}: {
  page: ChatPage
  view: ChatView
  setView: Dispatch<SetStateAction<ChatView | undefined>>
  restoreFocus: () => void
}) {
  const { open, params, submitted } = view
  const last = useLastChat()
  const returnFocus = useEffectEvent(restoreFocus)
  const dialog = useRef<HTMLDialogElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const [data, setData] = useState<Loaded | undefined>(cached)
  const [failed, setFailed] = useState(false)
  const query = params.get('buscar')?.slice(0, 140) ?? ''
  // Los enlaces del antiguo buscador abren un borrador. Solo el lector
  // puede enviarlo como pregunta. Las respuestas compartidas se restauran.
  const legacy = !params.has('pregunta')
  const start = legacy || !query.trim()
  const field = useRef<HTMLTextAreaElement>(null)
  const departure = useRef<DOMRect | null>(null)
  const cover = document.querySelector<HTMLElement>('[data-context]')?.dataset
  const analysis = cover?.analysis
  const section = links.find(([key]) => key === page.section)?.[1]
  const river =
    ['noticias', 'cronologia', 'fuentes'].includes(page.section) ||
    (page.section === 'mediciones' &&
      !new URLSearchParams(location.search).has('estudio'))
      ? page.river
      : ''
  const originLabel =
    cover?.context?.split(' · ').slice(0, 2).join(' · ') ??
    [river, section].filter(Boolean).join(' · ')
  const [exampleLabel, example] = openingExample(
    page.section,
    cover ? page.river : river,
  )

  function resume() {
    if (!last) return
    history.replaceState(
      { ...last.state, siteChat: history.state?.siteChat },
      '',
      last.hash,
    )
    setView({ open: true, params: new URLSearchParams(last.hash.slice(1)) })
  }

  function newChat() {
    departure.current =
      list.current
        ?.querySelector('.askComposer form')
        ?.getBoundingClientRect() ?? null
    const params = new URLSearchParams({ buscar: '', pregunta: '1' })
    history.replaceState(
      { siteChat: history.state?.siteChat },
      '',
      '#' + params,
    )
    setFailed(false)
    setView({ params, open: true })
  }

  function ask(text: string, turns?: Exchange[]) {
    if (!text.trim()) return
    if (start) departure.current = field.current!.form!.getBoundingClientRect()
    const next = new URLSearchParams({ buscar: text.trim(), pregunta: '1' })
    history.replaceState(
      {
        siteChat: history.state?.siteChat,
        chatContext: history.state?.chatContext ?? cover?.context ?? river,
        chatSource:
          history.state?.chatSource ??
          document.querySelector<HTMLElement>('[data-chat-source]')?.dataset
            .chatSource ??
          location.pathname + location.search,
        turns,
        turn: (history.state?.turn ?? 0) + 1,
      },
      '',
      '#' + next,
    )
    setView({ params: next, submitted: true, open: true })
  }
  useLayoutEffect(() => {
    const panel = dialog.current!
    if (open) {
      list.current!.scrollTop = 0
      panel.showModal()
      const target = start
        ? field.current
        : panel.querySelector<HTMLElement>('#chatTitle')
      target?.focus({ preventScroll: true })
    } else if (panel.open) {
      panel.close()
      returnFocus()
      // El diálogo nativo devuelve el foco de inmediato. Conservar su contenido
      // mientras se desvanece y cancelar la limpieza si se vuelve a abrir.
      const transitions = panel.getAnimations().map((a) => a.finished)
      void Promise.allSettled(transitions).then(() => {
        if (panel.open) return
        setView((current) => (current?.open ? current : undefined))
      })
    }
  }, [open, start, setView])

  // En teléfonos, el teclado puede achicar solo el área visible del navegador.
  useLayoutEffect(() => {
    const viewport = window.visualViewport
    if (!open || !viewport) return
    const panel = dialog.current!
    function fit() {
      if (!viewport || viewport.scale !== 1) return
      panel.style.setProperty('--chat-height', viewport.height + 'px')
      panel.style.setProperty('--chat-top', viewport.offsetTop + 'px')
    }
    fit()
    viewport.addEventListener('resize', fit)
    viewport.addEventListener('scroll', fit)
    return () => {
      viewport.removeEventListener('resize', fit)
      viewport.removeEventListener('scroll', fit)
    }
  }, [open])

  // Al entrar, el campo se desplaza desde la portada. Al enviar, se ancla
  // al pie. Medimos una vez por cambio, nunca mientras se escribe.
  useLayoutEffect(() => {
    const panel = dialog.current!
    if (!open) return
    const form = panel.querySelector<HTMLElement>('.askComposer form')
    const origin = departure.current ?? view.origin
    departure.current = null
    if (
      !form ||
      !origin ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return
    const dest = form.getBoundingClientRect()
    const dx = origin.left + origin.width / 2 - dest.left - dest.width / 2
    const dy = origin.top - dest.top
    form.style.setProperty('--from', 'translate(' + dx + 'px,' + dy + 'px)')
    form.classList.add('askMoving')
  }, [open, start, view.origin])

  useEffect(() => {
    if (!open || start || data || failed) return
    const controller = new AbortController()
    const signal = AbortSignal.any([
      controller.signal,
      AbortSignal.timeout(15000),
    ])
    Promise.all([
      import('./Answer'),
      fetch('/series/busqueda.json', { signal }).then((response) => {
        if (!response.ok) throw Error('No se pudo cargar el índice')
        return response.json()
      }),
    ])
      .then(([module, entries]) => {
        if (!signal.aborted) {
          cached = { Answer: module.Answer, index: module.prepare(entries) }
          setData(cached)
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true)
      })
    return () => controller.abort()
  }, [open, start, data, failed])

  function cancelPending() {
    if (list.current?.querySelector('[data-opening]'))
      visit(location.pathname + location.search)
  }
  function close() {
    cancelPending()
    if (history.state?.siteChat) history.back()
    else {
      history.replaceState(null, '', location.pathname + location.search)
      setView({ ...view, open: false })
    }
  }
  function follow(event: MouseEvent<HTMLAnchorElement>) {
    if (
      event.currentTarget.target ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      event.shiftKey
    )
      return
    history.replaceState(
      {
        ...history.state,
        result: event.currentTarget.getAttribute('href'),
        scroll: list.current?.scrollTop,
        draft: list.current?.querySelector('textarea')?.value,
        linkIndex: [...list.current!.querySelectorAll('a')].indexOf(
          event.currentTarget,
        ),
      },
      '',
    )
    event.preventDefault()
    const link = event.currentTarget
    visit(link.href, (signal) => {
      link.dataset.opening = ''
      signal.addEventListener('abort', () => delete link.dataset.opening, {
        once: true,
      })
      return async (render) => {
        // Mantener la conversación hasta que la ficha esté lista para ocupar su lugar.
        flushSync(() => setView({ ...view, open: false }))
        render()
      }
    })
  }
  return (
    <dialog
      ref={dialog}
      data-chat=""
      data-start={start || undefined}
      inert={!open}
      aria-modal="true"
      aria-labelledby="chatTitle"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <div className="chatHead">
        <div className="chatCaption">
          <button type="button" onClick={close} aria-label="Volver al sitio">
            <RiArrowLeftLine size={20} aria-hidden />
            <span>
              Volver<span> al sitio</span>
            </span>
          </button>
          <h2 id="chatTitle" tabIndex={-1}>
            <span className="chatName">
              Alerta Sanitaria <b>IA</b>
            </span>
            <span className="chatBrand">
              <img src={logoUrl()} width="26" height="26" alt="" />
              {shareDomain}
              <span className="sr-only"> · Chat IA</span>
            </span>
          </h2>
          {start ? (
            last && (
              <button type="button" aria-label="Retomar chat" onClick={resume}>
                <RiHistoryLine size={20} aria-hidden />
                <span>Retomar chat</span>
              </button>
            )
          ) : (
            <button type="button" aria-label="Nuevo chat" onClick={newChat}>
              <RiEditBoxLine size={20} aria-hidden />
              <span>Nuevo chat</span>
            </button>
          )}
        </div>
      </div>
      <div className="chatScroll" ref={list}>
        <div className="chatBody">
          {start ? (
            <div className="askIntro askComposer">
              <p className="askOrigin">
                <AskMark />
                {originLabel}
              </p>
              <h3>¿Qué quieres saber de este caso?</h3>
              <ChatForm
                key={query}
                first
                prefill={legacy ? query : undefined}
                field={field}
                send={ask}
              />
              <div
                className="askExamples"
                role="group"
                aria-label="Preguntas para empezar"
              >
                <button
                  type="button"
                  onClick={() =>
                    ask(
                      cover?.sample ??
                        (river
                          ? '¿Cuál fue la última medición en ' + river + '?'
                          : '¿Cuáles son las últimas novedades?'),
                    )
                  }
                >
                  {analysis
                    ? 'Última toma'
                    : cover || river
                      ? '¿Cuánto se midió?'
                      : 'Últimas novedades'}
                </button>
                <button type="button" onClick={() => ask(analysis ?? example)}>
                  {analysis ? 'Analizar gráfico' : exampleLabel}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    ask(
                      cover?.topic ??
                        (river
                          ? '¿Qué pasó en ' + river + '?'
                          : '¿Qué se midió en el agua potable?'),
                    )
                  }
                >
                  {cover?.topicLabel ?? (river ? '¿Qué pasó?' : 'Agua potable')}
                </button>
              </div>
            </div>
          ) : failed ? (
            <div className="chatNotice" role="alert">
              <p className="askBubble">{query}</p>
              <p>No se pudieron cargar las fuentes.</p>
              <Button variant="outline" onClick={() => setFailed(false)}>
                Reintentar
              </Button>
            </div>
          ) : !data ? (
            <>
              <div className="askCurrent" role="status">
                <p className="askBubble">{query}</p>
                <div className="askReply askByline">
                  <AskMark />
                  Preparando las fuentes…
                </div>
              </div>
              <div className="askComposer askContinue" inert>
                <ChatForm field={field} busy send={ask} />
                <p>La IA puede equivocarse. Revisa las fuentes.</p>
              </div>
            </>
          ) : (
            <data.Answer
              ask={ask}
              submitted={open && !!submitted}
              index={data.index}
              question={query}
              params={params}
              follow={follow}
            />
          )}
        </div>
      </div>
    </dialog>
  )
}
