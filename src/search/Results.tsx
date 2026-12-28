import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from 'react'
import {
  RiArrowLeftLine,
  RiArrowRightSLine,
  RiBookOpenLine,
  RiDropLine,
  RiFileTextLine,
  RiHistoryLine,
  RiMapPinLine,
  RiNewspaperLine,
  RiPagesLine,
  RiBarChartLine,
  RiLink,
} from '@remixicon/react'
import { Pages } from '../Pages'
import { labels, matches, type Index, type Group } from './model'
export { prepare } from './model'

const icons = {
  mediciones: RiDropLine,
  fuentes: RiFileTextLine,
  noticias: RiNewspaperLine,
  cronologia: RiHistoryLine,
  lugares: RiMapPinLine,
  secciones: RiPagesLine,
  aportes: RiBookOpenLine,
  datos: RiBarChartLine,
}
const count = (n: number) => n.toLocaleString('es-CL')
const pageSize = 15
const preview = 2

function CopyLink() {
  const [message, setMessage] = useState('Copiar enlace')
  async function copy() {
    try {
      await navigator.clipboard.writeText(location.href)
      setMessage('Enlace copiado')
    } catch {
      setMessage('Copia la URL del navegador')
    }
  }
  return (
    <button type="button" onClick={copy}>
      <RiLink size={16} aria-hidden />
      <span aria-live="polite">{message}</span>
    </button>
  )
}

export function Results({
  index,
  query,
  params,
  change,
  follow,
}: {
  index: Index
  query: string
  params: URLSearchParams
  change: (text: string, group?: Group, page?: number) => void
  follow: (event: MouseEvent<HTMLAnchorElement>) => void
}) {
  const groups = useMemo(() => matches(index, query), [index, query])
  const selected = groups.find((g) => g.id === params.get('grupo'))
  const full = selected ?? (groups.length === 1 ? groups[0] : undefined)
  const total =
    full?.items.length ?? groups.reduce((n, group) => n + group.items.length, 0)
  const pages = Math.ceil((full?.items.length ?? 0) / pageSize)
  const page = Math.max(
    1,
    Math.min(pages, Math.floor(Number(params.get('pagina'))) || 1),
  )
  const start = (page - 1) * pageSize
  const summary = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const container = summary.current?.closest<HTMLElement>('.searchScroll')
    if (!container || !history.state?.result) return
    const link = [
      ...container.querySelectorAll<HTMLAnchorElement>('.searchHit'),
    ].find((el) => el.getAttribute('href') === history.state.result)
    if (!link) return
    const frame = requestAnimationFrame(() => {
      container.scrollTop = history.state?.scroll ?? 0
      link.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(frame)
  }, [params])

  function show(group?: Group, number?: number) {
    change(query, group, number)
    summary.current?.focus({ preventScroll: true })
  }

  if (!total)
    return (
      <div className="searchNotice" role="status">
        <strong>Sin resultados</strong>
        <p>Prueba con menos palabras, el nombre de un río o una institución.</p>
      </div>
    )
  return (
    <>
      <div className="searchSummary" ref={summary} tabIndex={-1}>
        {selected && groups.length > 1 && (
          <button type="button" onClick={() => show()}>
            <RiArrowLeftLine size={18} aria-hidden /> Todos
          </button>
        )}
        <p role="status">
          {full && pages > 1 ? (
            <>
              {start + 1}–{count(Math.min(start + pageSize, full.items.length))}{' '}
              de {count(full.items.length)}
            </>
          ) : total === 1 ? (
            '1 resultado'
          ) : (
            count(total) + ' resultados'
          )}
        </p>
        <CopyLink key={params.toString()} />
      </div>
      {(full ? [full] : groups).map(({ id, items }) => {
        const Icon = icons[id]
        return (
          <section
            className="searchGroup"
            key={id + '-' + (selected ? page : 'resumen')}
            aria-labelledby={'group-' + id}
          >
            <div className="searchGroupTitle">
              <h3 id={'group-' + id}>
                <Icon size={19} aria-hidden /> {labels[id]}{' '}
                <span>{count(items.length)}</span>
              </h3>
              {!full && items.length > preview && (
                <button
                  type="button"
                  aria-label={'Ver más en ' + labels[id]}
                  onClick={() => show(id)}
                >
                  Ver más <RiArrowRightSLine size={17} aria-hidden />
                </button>
              )}
            </div>
            <ul>
              {items
                .slice(start, start + (full ? pageSize : preview))
                .map(({ title, meta, detail, href }) => {
                  const external = /^https?:|^\/(data|geo|series)\//.test(href)
                  return (
                    <li key={href}>
                      <a
                        className="searchHit"
                        href={href}
                        onClick={follow}
                        target={external ? '_blank' : undefined}
                        rel={external ? 'noreferrer' : undefined}
                      >
                        <span>
                          <strong>{title}</strong>
                          <span>{meta}</span>
                          {detail && (
                            <span className="searchDetail">
                              {detail.replace(
                                /(\d) (mg\/L|µS\/cm|°C|NTU|%)/g,
                                '$1\u00a0$2',
                              )}
                            </span>
                          )}
                          {external && (
                            <span className="sr-only">
                              Se abre en otra pestaña
                            </span>
                          )}
                        </span>
                        <RiArrowRightSLine size={19} aria-hidden />
                      </a>
                    </li>
                  )
                })}
            </ul>
            {full && (
              <Pages
                current={page}
                total={pages}
                label={'Páginas de ' + labels[id]}
                change={(n) => show(id, n)}
              />
            )}
          </section>
        )
      })}
    </>
  )
}
