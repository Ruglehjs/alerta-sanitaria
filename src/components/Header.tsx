import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Download, Check, ChevronDown, Sun, Moon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { groups, directLinks } from '@/navigation'
import type { RiverReport } from '@/riverReport'
import { RiverShare } from './RiverShare'

function Sections({ page }: { page: string }) {
  const nav = useRef<HTMLElement>(null)
  useEffect(() => {
    function dismiss(event: Event) {
      const open =
        nav.current?.querySelector<HTMLDetailsElement>('details[open]')
      if (open && event.target instanceof Node && !open.contains(event.target))
        open.open = false
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
    }
  }, [])
  function keyboard(event: KeyboardEvent<HTMLDetailsElement>) {
    const group = event.currentTarget
    if (event.key === 'Escape' && group.open) {
      group.open = false
      group.querySelector('summary')?.focus()
      return
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    group.open = true
    const links = Array.from(group.querySelectorAll('a'))
    const index = links.findIndex((link) => link === event.target)
    const next = event.key === 'ArrowDown' ? index + 1 : Math.max(index, 0) - 1
    links[(next + links.length) % links.length].focus()
  }
  // El menú y sus enlaces ya funcionan en el HTML previo a la hidratación.
  return (
    <nav ref={nav} aria-label="Secciones" className="sections">
      <ul>
        {groups.map(({ title, short, items }) => (
          <li key={title}>
            <details name="secciones" onKeyDown={keyboard}>
              <summary
                role="button"
                aria-label={title}
                data-current={items.some(([key]) => page === key)}
              >
                <span className="long">{title}</span>
                <span className="short">{short}</span>
                <ChevronDown />
              </summary>
              <div className="sectionMenu">
                {items.map(([key, label, detail, Icon]) => (
                  <a
                    key={key}
                    href={key === 'rio' ? '/' : '/' + key}
                    aria-label={label}
                    aria-current={page === key ? 'page' : undefined}
                    onClick={(e) => {
                      e.currentTarget.closest('details')!.open = false
                    }}
                  >
                    <Icon />
                    <span>
                      {label}
                      <small>{detail}</small>
                    </span>
                    {page === key && <Check />}
                  </a>
                ))}
              </div>
            </details>
          </li>
        ))}
        {directLinks.map(([key, label]) => (
          <li key={key}>
            <a
              href={'/' + key}
              aria-current={page === key ? 'page' : undefined}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export function Header({
  page,
  report,
}: {
  page: string
  report?: RiverReport
}) {
  const [dark, setDark] = useState(false)
  const potable = page === 'potable'
  const downloadLabel = potable
    ? 'Descargar resumen de agua potable de las tres comunas (JSON)'
    : 'Descargar mediciones CSV del río y sus afluentes'
  useEffect(
    () => setDark(document.documentElement.classList.contains('dark')),
    [],
  )
  function theme(on: boolean) {
    document.documentElement.classList.toggle('dark', on)
    setDark(on)
    try {
      localStorage.setItem('tema', on ? 'dark' : 'light')
    } catch {
      /* Private browsing */
    }
  }
  return (
    <header className={page === 'rio' ? 'riverHeader' : undefined}>
      <div className="wrap bar">
        <a className="brand" href="/">
          <img src="/gota.svg?v=2" width="32" height="32" alt="" />
          <span>
            Alerta Sanitaria<small>Monitoreo ciudadano</small>
          </span>
        </a>
        <Sections page={page} />
        <div className="barActions">
          <button
            className="theme"
            role="switch"
            aria-label="Modo oscuro"
            aria-checked={dark}
            title={dark ? 'Modo claro' : 'Modo oscuro'}
            onClick={() => theme(!dark)}
          >
            <Sun />
            <Moon />
          </button>
          <Button variant="outline" asChild className="download">
            <a
              href={
                potable ? '/data/resumen-potable.json' : '/data/mediciones.csv'
              }
              download
              aria-label={downloadLabel}
              title={downloadLabel}
            >
              <Download />
              <span>{potable ? 'Resumen JSON' : 'CSV del río'}</span>
            </a>
          </Button>
          {report && <RiverShare key={report.station} report={report} />}
        </div>
      </div>
    </header>
  )
}
