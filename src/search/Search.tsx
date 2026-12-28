import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
} from 'react'
import { flushSync } from 'react-dom'
import { RiCloseLine, RiSearchLine } from '@remixicon/react'
import { Button } from '@/components/ui/button'
import { visit } from '../navigation'
import type { Group } from './model'

type Results = typeof import('./Results')
type Loaded = {
  Results: Results['Results']
  index: ReturnType<Results['prepare']>
}

function readSearch() {
  const params = new URLSearchParams(location.hash.slice(1))
  if (!params.has('buscar')) return null
  // Un enlace del chat puede traer el tema ya resumido en palabras clave.
  if (params.has('pregunta')) {
    const text = params.get('tema') || params.get('buscar') || ''
    const search = new URLSearchParams({ buscar: text.slice(0, 140) })
    history.replaceState(null, '', '#' + search)
    return search
  }
  return params
}

export function Search() {
  const trigger = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const [params, setParams] = useState<URLSearchParams | null>(null)
  const [open, setOpen] = useState(false)
  const [clearing, setClearing] = useState<URLSearchParams | null>(null)
  const [data, setData] = useState<Loaded>()
  const [failed, setFailed] = useState(false)
  const query = params?.get('buscar') ?? ''
  const results = clearing ?? params

  // El fragmento permite compartir y volver sin enviar la consulta al servidor.
  function sync() {
    const next = readSearch()
    if (next) {
      setParams(next)
      setClearing(null)
    }
    setOpen(!!next)
  }
  useEffect(() => {
    sync()
    window.addEventListener('popstate', sync)
    window.addEventListener('hashchange', sync)
    return () => {
      window.removeEventListener('popstate', sync)
      window.removeEventListener('hashchange', sync)
    }
  }, [])
  useLayoutEffect(() => {
    const panel = dialog.current!
    if (open) {
      const scroll = list.current!
      const head = scroll.previousElementSibling as HTMLElement
      const body = scroll.firstElementChild as HTMLElement
      scroll.scrollTop = 0
      panel.showModal()
      input.current?.focus({ preventScroll: true })
      // Mantener fijo el campo al pasar de sugerencias a una lista de otra altura.
      const size = new ResizeObserver(() => {
        const height =
          head.offsetHeight + body.offsetHeight + 2 * panel.clientTop
        panel.style.setProperty('--search-height', height + 'px')
      })
      size.observe(head)
      size.observe(body)
      return () => size.disconnect()
    } else if (panel.open) {
      panel.close()
      trigger.current?.focus({ preventScroll: true })
      // El diálogo nativo devuelve el foco de inmediato. Conservar su contenido
      // mientras se desvanece y cancelar la limpieza si se vuelve a abrir.
      const transitions = panel.getAnimations().map((a) => a.finished)
      void Promise.allSettled(transitions).then(() => {
        if (panel.open) return
        panel.style.removeProperty('--search-height')
        setParams(null)
        setClearing(null)
      })
    }
  }, [open])

  useLayoutEffect(() => {
    if (!clearing) return
    const outgoing = list.current?.querySelector('.searchMatches')
    const animations = outgoing?.getAnimations().map((a) => a.finished) ?? []
    // También se resuelve si se activa «Reducir movimiento» durante la salida.
    void Promise.allSettled(animations).then(() => {
      setClearing((current) => (current === clearing ? null : current))
    })
  }, [clearing])

  useEffect(() => {
    if (!open || data || failed) return
    const controller = new AbortController()
    const signal = AbortSignal.any([
      controller.signal,
      AbortSignal.timeout(15000),
    ])
    Promise.all([
      import('./Results'),
      fetch('/series/busqueda.json', { signal }).then((response) => {
        if (!response.ok) throw Error('No se pudo cargar el índice')
        return response.json()
      }),
    ])
      .then(([module, entries]) => {
        if (!signal.aborted)
          setData({ Results: module.Results, index: module.prepare(entries) })
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true)
      })
    return () => controller.abort()
  }, [open, data, failed])

  function start() {
    history.pushState({ siteSearch: true }, '', '#buscar=')
    sync()
  }
  function cancelPending() {
    if (list.current?.querySelector('[data-opening]'))
      visit(location.pathname + location.search)
  }
  function close() {
    cancelPending()
    if (history.state?.siteSearch) history.back()
    else {
      history.replaceState(null, '', location.pathname + location.search)
      setOpen(false)
    }
  }
  function change(text: string, group?: Group, page = 1) {
    cancelPending()
    const next = new URLSearchParams({ buscar: text })
    if (group) next.set('grupo', group)
    if (page > 1) next.set('pagina', String(page))
    history.replaceState(
      { siteSearch: history.state?.siteSearch },
      '',
      '#' + next,
    )
    const clear =
      !text.trim() &&
      query.trim() &&
      data &&
      !failed &&
      matchMedia('(prefers-reduced-motion: no-preference)').matches
    setClearing(clear ? params : null)
    setParams(next)
    if (list.current && !clear) list.current.scrollTop = 0
  }
  function fill(text: string) {
    change(text)
    input.current?.focus()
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
        // Mantener la lista hasta que la ficha esté lista para ocupar su lugar.
        flushSync(() => setOpen(false))
        render()
      }
    })
  }
  function focusFirst() {
    const first = list.current?.querySelector<HTMLElement>('.searchHit')
    const fallback = list.current?.querySelector('button')
    ;(first ?? fallback)?.focus()
  }

  return (
    <>
      <Button
        ref={trigger}
        variant="ghost"
        className="openSearch"
        aria-label="Buscar en todo el sitio"
        aria-haspopup="dialog"
        title="Buscar en todo el sitio"
        onClick={start}
      >
        <RiSearchLine aria-hidden />
        <span>Buscar</span>
      </Button>
      <dialog
        className="siteSearch"
        ref={dialog}
        inert={!open}
        aria-modal="true"
        aria-labelledby="searchTitle"
        onCancel={(e) => {
          e.preventDefault()
          close()
        }}
        onClick={(e) => {
          if (e.target === dialog.current) close()
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault()
            close()
          }
          if (
            e.key === 'ArrowUp' &&
            e.target === list.current?.querySelector('.searchHit')
          ) {
            e.preventDefault()
            input.current?.focus()
          }
        }}
      >
        <div className="searchHead">
          <div className="searchCaption">
            <h2 id="searchTitle">Buscar en todo el sitio</h2>
            <button type="button" aria-label="Cerrar buscador" onClick={close}>
              <RiCloseLine aria-hidden />
            </button>
          </div>
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault()
              focusFirst()
            }}
          >
            <RiSearchLine size={22} aria-hidden />
            <input
              ref={input}
              type="search"
              value={query}
              maxLength={140}
              enterKeyHint="search"
              aria-label="Buscar en todo el sitio"
              placeholder="Río, medición, fuente o noticia"
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => change(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') {
                  e.preventDefault()
                  focusFirst()
                }
              }}
            />
            {query && (
              <button type="button" onClick={() => fill('')}>
                Borrar
              </button>
            )}
          </form>
        </div>
        <div className="searchScroll" ref={list}>
          <div className="searchBody">
            {results &&
              (failed ? (
                <div className="searchNotice" role="alert">
                  <p>No se pudo cargar la búsqueda.</p>
                  <Button variant="outline" onClick={() => setFailed(false)}>
                    Reintentar
                  </Button>
                </div>
              ) : !query.trim() && !clearing ? (
                <div className="searchExamples">
                  <p>Prueba con</p>
                  {['Manganeso', 'Los Almendros', 'Agua potable', 'DGA'].map(
                    (text) => (
                      <button
                        type="button"
                        key={text}
                        onClick={() => fill(text)}
                      >
                        {text}
                      </button>
                    ),
                  )}
                </div>
              ) : !data ? (
                <p className="searchNotice" role="status">
                  Buscando en todo el sitio…
                </p>
              ) : (
                <div className="searchMatches" inert={!!clearing}>
                  <data.Results
                    index={data.index}
                    query={results.get('buscar') ?? ''}
                    params={results}
                    change={change}
                    follow={follow}
                  />
                </div>
              ))}
          </div>
        </div>
      </dialog>
    </>
  )
}
