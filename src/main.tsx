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
import { newsPageAsset } from './newsPages'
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
  /^\/(?:rios(?:\/[a-z-]+)?|rio(?:\/[A-Z-]+)?|mediciones|zona|alimentos|potable|cronologia|noticias|aportes-ciudadanos|fuentes|contacto)?\/?$/
async function local(url: URL): Promise<Initial> {
  if (!import.meta.env.DEV) {
    if (route(url.pathname).page === 'rio')
      return { path: url.pathname, clock: Date.now() }
    const { readPage } = await import('./readPage')
    return readPage(url)
  }
  const { development } = await import('./development')
  return development(url)
}
function updateHead(initial: Initial) {
  const tags = document.createElement('template')
  tags.innerHTML = head(initial)
  document.head.querySelectorAll('[data-seo]').forEach((node) => node.remove())
  document.head.append(tags.content)
}
async function prepare(
  url: URL,
  counts?: Record<string, number>,
): Promise<Initial> {
  if (!embedded) return local(url)
  const path =
    import.meta.env.MODE === 'pages' && /^\/noticias\/?$/.test(url.pathname)
      ? newsPageAsset(url.searchParams, counts)
      : url
  const { readPage } = await import('./readPage')
  return readPage(path)
}

async function applyFilters(base: Initial, url: URL): Promise<Initial> {
  const search = url.searchParams.toString()
  if (
    base.explorer &&
    import.meta.env.MODE === 'pages' &&
    search !== base.search
  ) {
    const { loadSeries } = await import('./explorer/series')
    const explorer = await loadSeries(base.explorer, base.path, search)
    return {
      ...base,
      search,
      explorer,
      selection: riverSelection(base.path, search),
    }
  }
  if (base.rivers || base.explorer) return { ...base, search }
  return base
}

function showError() {
  root.replaceChildren()
  const note = document.createElement('p')
  note.setAttribute('role', 'alert')
  note.textContent =
    'No pudimos cargar esta edición. Revisa tu conexión e intenta de nuevo.'
  const retry = document.createElement('button')
  retry.textContent = 'Reintentar'
  retry.onclick = () => location.reload()
  const home = document.createElement('a')
  home.href = '/'
  home.textContent = 'Volver al inicio'
  const panel = document.createElement('main')
  panel.className = 'wrap editionError'
  panel.append(note, retry, home)
  root.append(panel)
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
  const server: Initial = embedded
    ? JSON.parse(embedded.textContent!)
    : await local(new URL(location.href))
  const first = await applyFilters(server, new URL(location.href))
  const FirstPage = await loadPage(first.path)
  const initialView = <App initial={first} Page={FirstPage} />
  const hydrate = embedded && server.search === first.search
  const app = hydrate ? hydrateRoot(root, initialView) : createRoot(root)
  if (!hydrate) {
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
    return Promise.all([
      prepare(url, first.newsPages).then((base) => applyFilters(base, url)),
      loadPage(url.pathname),
    ])
  }
  const cache = new Map<
    string,
    { at: number; result: ReturnType<typeof prepareView> }
  >()
  function preload(url: URL) {
    const page = route(url.pathname).page
    const filters =
      page === 'rio' ||
      page === 'rios' ||
      (import.meta.env.MODE === 'pages' &&
        ['mediciones', 'potable', 'alimentos'].includes(page))
    if (filters && active.path === url.pathname)
      return Promise.all([applyFilters(active, url), loadPage(url.pathname)])
    const key = url.pathname + url.search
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
      const pageBefore = active.path
      active = initial
      const page = route(initial.path).page
      const changedPage =
        page !== currentPage || (page === 'rios' && pageBefore !== initial.path)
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
    if (url && e.pointerType === 'mouse') void preload(url).catch(() => {})
  })
  window.addEventListener('popstate', () => {
    void navigate(new URL(location.href), true)
  })
  window.addEventListener('alerta:visit', (e) => {
    void navigate(new URL((e as CustomEvent<string>).detail, location.origin))
  })
}
void start().catch(showError)
