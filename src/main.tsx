import { createRoot, hydrateRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { App } from './App'
import {
  route,
  riverSelection,
  riverPath,
  type Initial,
  type PageComponent,
} from './navigation'
import River from './pages/rio'
import { head } from './seo'
import { countVisit } from './visits'
import './edition.css'
import './cover.css'
import './timeline.css'
import './grafito.css'
import './motion.css'

// The river dashboard ships with the entry point. Other views load alongside their data.
const pages = import.meta.glob<PageComponent>(
  ['./pages/*.tsx', '!./pages/rio.tsx'],
  { import: 'default' },
)
function loadPage(path: string) {
  const { page } = route(path)
  return page === 'rio' ? River : pages['./pages/' + page + '.tsx']()
}

const root = document.getElementById('root')!
const embedded = document.getElementById('initial')
const paths =
  /^\/(?:rio(?:\/[A-Z-]+)?|mediciones|zona|alimentos|potable|cronologia|noticias|aportes-ciudadanos|fuentes|contacto)?\/?$/
async function local(url: URL): Promise<Initial> {
  const news = url.pathname.startsWith('/noticias')
    ? (await import('./reports')).selectNews(url.searchParams)
    : undefined
  return { path: url.pathname, news, clock: Date.now() }
}
function updateHead(initial: Initial) {
  const tags = document.createElement('template')
  tags.innerHTML = head(initial)
  document.head.querySelectorAll('[data-seo]').forEach((node) => node.remove())
  document.head.append(tags.content)
}
async function prepare(url: URL): Promise<Initial> {
  // On Pages the in-app filters use the same news selection as the static export.
  if (
    !embedded ||
    (import.meta.env.MODE === 'pages' && url.pathname === '/noticias')
  )
    return local(url)
  const response = await fetch(url, { signal: AbortSignal.timeout(12000) })
  if (!response.ok) throw Error('Página no disponible')
  const html = await response.text()
  const payload = html.match(
    /<script id="initial" type="application\/json">([^<]+)<\/script>/,
  )?.[1]
  if (!payload) throw Error('Falta el estado del servidor')
  return JSON.parse(payload) as Initial
}
async function start() {
  if (
    route(location.pathname).page === 'rio' &&
    ['#mediciones', '#lo-barnechea', '#dga'].includes(location.hash)
  ) {
    const { station, metal } = riverSelection(
      location.pathname,
      location.search,
    )
    location.replace(
      riverPath(station, metal, 'mediciones') +
        (location.hash === '#mediciones' ? '' : location.hash),
    )
    return
  }
  if (
    /^#(rio|zona|alimentos|potable|noticias|fuentes)(\/[A-Z-]+)?$/.test(
      location.hash,
    )
  ) {
    location.replace('/' + location.hash.slice(1))
    return
  }
  const first: Initial = embedded
    ? JSON.parse(embedded.textContent!)
    : await local(new URL(location.href))
  const FirstPage = await loadPage(first.path)
  const initialView = <App initial={first} Page={FirstPage} />
  const app = embedded ? hydrateRoot(root, initialView) : createRoot(root)
  if (!embedded) {
    updateHead(first)
    app.render(initialView)
  }
  if (import.meta.env.MODE === 'pages') {
    void countVisit()
    document.addEventListener('visibilitychange', countVisit)
  }
  let active = first
  let serial = 0
  let current = location.pathname + location.search
  let currentPage = route(first.path).page
  function prepareView(url: URL) {
    return Promise.all([prepare(url), loadPage(url.pathname)])
  }
  const cache = new Map<
    string,
    { at: number; result: ReturnType<typeof prepareView> }
  >()
  function preload(url: URL) {
    const filters = ['rio', 'mediciones', 'potable', 'alimentos'].includes(
      route(url.pathname).page,
    )
    if (filters && active.path === url.pathname)
      return Promise.all([active, loadPage(url.pathname)])
    const key = filters ? url.pathname : url.pathname + url.search
    const found = cache.get(key)
    if (found && Date.now() - found.at < 30000) return found.result
    if (cache.size >= 8) cache.delete(cache.keys().next().value!)
    const result = prepareView(url)
    cache.set(key, { at: Date.now(), result })
    result.catch(() => cache.delete(key))
    return result
  }
  async function navigate(url: URL, pop = false) {
    const id = ++serial
    const key = url.pathname + url.search
    if (key === current) {
      document.body.removeAttribute('aria-busy')
      if (!pop && !url.hash) {
        if (location.hash) history.pushState(null, '', key)
        window.scrollTo({ top: 0, behavior: 'instant' })
      }
      return
    }
    document.body.setAttribute('aria-busy', 'true')
    try {
      const [initial, Page] = await preload(url)
      if (id !== serial) return
      if (!pop) history.pushState(null, '', key)
      current = key
      active = initial
      const page = route(initial.path).page
      const changedPage = page !== currentPage
      currentPage = page
      updateHead(initial)
      flushSync(() => app.render(<App initial={initial} Page={Page} />))
      if (import.meta.env.MODE === 'pages') void countVisit()
      if (!changedPage) return
      const main = document.querySelector('main')!
      main.focus({ preventScroll: true })
      window.scrollTo({ top: 0, behavior: 'instant' })
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const target =
          page === 'cronologia' ? main.querySelector('.sectionIntro') : main
        target?.animate(
          [
            { transform: 'translateY(6px)', opacity: 0.84 },
            { transform: 'translateY(0)', opacity: 1 },
          ],
          { duration: 230, easing: 'cubic-bezier(.2,.7,.25,1)' },
        )
      }
    } catch {
      if (id === serial) location.assign(url)
    } finally {
      if (id === serial) document.body.removeAttribute('aria-busy')
    }
  }
  function destination(target: EventTarget | null) {
    const a = target instanceof Element ? target.closest('a') : null
    if (
      !a ||
      a.target ||
      a.hasAttribute('download') ||
      a.hash ||
      a.origin !== location.origin ||
      !paths.test(a.pathname)
    )
      return
    return new URL(a.href)
  }
  document.addEventListener('click', (e) => {
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.ctrlKey ||
      e.metaKey ||
      e.shiftKey ||
      e.altKey
    )
      return
    const url = destination(e.target)
    if (url) {
      e.preventDefault()
      void navigate(url)
    }
  })
  document.addEventListener('pointerover', (e) => {
    const url = destination(e.target)
    if (url && e.pointerType === 'mouse') void preload(url)
  })
  window.addEventListener('popstate', () => {
    void navigate(new URL(location.href), true)
  })
  window.addEventListener('alerta:visit', (e) => {
    void navigate(new URL((e as CustomEvent<string>).detail, location.origin))
  })
}
void start()
