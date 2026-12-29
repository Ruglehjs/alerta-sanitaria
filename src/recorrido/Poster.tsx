import { useEffect, useId, useState } from 'react'
import type { Coord } from '@/geo'
import type { Course } from './geografia'

type Tracing = {
  pins: Coord[]
  paths: { role: Course['role']; wavesOnly?: boolean; d: string }[]
}

// La fotografía del render y la geometría comparten una cámara de 1600 × 1000.
// object-fit:cover y xMidYMid slice producen el mismo recorte en ambas capas.
export function Poster({
  name,
  failed,
  onError,
  onReady,
  second,
  otherHigh,
}: {
  name: string
  failed: boolean
  onError: () => void
  onReady: (status: 'static') => void
  second: boolean
  otherHigh: boolean
}) {
  const [lines, setLines] = useState<Tracing | null>()
  const [painted, setPainted] = useState(false)
  useEffect(() => {
    if (failed || (painted && lines !== undefined)) {
      onReady('static')
      return
    }
    // Incluso con la conexión interrumpida se puede avanzar y reintentar.
    const timeout = window.setTimeout(() => onReady('static'), 5000)
    return () => clearTimeout(timeout)
  }, [failed, painted, lines, onReady])
  const id = useId()
  useEffect(() => {
    const controller = new AbortController()
    fetch('/territorio/vistas/agua/' + name + '.json', {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : undefined))
      .then((value?: Tracing) => {
        if (!controller.signal.aborted)
          setLines(
            Array.isArray(value?.paths) && Array.isArray(value.pins)
              ? value
              : null,
          )
      })
      .catch(() => {
        if (!controller.signal.aborted) setLines(null)
      })
    return () => controller.abort()
  }, [name])
  if (failed) return null
  return (
    <div className="posterScene" aria-hidden="true">
      <img
        alt=""
        className="geoposter"
        fetchPriority="high"
        src={'/territorio/vistas/' + name + '.webp'}
        onError={onError}
        onLoad={() => setPainted(true)}
      />
      {lines && (
        <svg
          className="posterCurrent"
          viewBox="0 0 1600 1000"
          preserveAspectRatio="xMidYMid slice"
        >
          {name === 'muro' && (
            <defs>
              <radialGradient
                id={id}
                gradientUnits="userSpaceOnUse"
                cx={lines.pins[0][0]}
                cy={lines.pins[0][1]}
                r="92"
              >
                <stop offset=".5" stopColor="var(--current-alert-deep)" />
                <stop offset="1" stopColor="var(--current-deep)" />
              </radialGradient>
            </defs>
          )}
          {lines.paths.map(({ d, role }, i) => (
            <path key={i} d={d} data-course={role} className="posterBank" />
          ))}
          {lines.paths.map(({ d, role, wavesOnly }, i) => (
            <g
              key={i}
              className={wavesOnly ? 'stillCourse' : 'flowingCourse'}
              data-course={role}
            >
              <path
                d={d}
                className="posterRiver"
                stroke={
                  role === 'conduccion'
                    ? 'var(--current-alert-deep)'
                    : role === 'disputada' && name === 'muro'
                      ? 'url(#' + id + ')'
                      : 'var(--current-deep)'
                }
              />
              <path d={d} className="posterWake" />
            </g>
          ))}
          {lines.pins.map(([x, y], i) => (
            <circle
              className="posterDot"
              cx={x}
              cy={y}
              key={i}
              r={name === 'yerba-loca' && i === Number(second) ? 14 : 9}
              data-high={i !== Number(second) && otherHigh}
            />
          ))}
        </svg>
      )}
    </div>
  )
}
