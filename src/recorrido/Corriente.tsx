import { useEffect, useState } from 'react'

// El punto comparte el color del cauce o del hecho que se está leyendo.
// Conserva 44 px de área táctil aunque la señal solo mida 10 px.
export function Corriente({
  running,
  toggle,
}: {
  running: boolean
  toggle: () => void
}) {
  const label = running ? 'Pausar la corriente' : 'Animar la corriente'
  return (
    <button
      className="currentControl"
      type="button"
      aria-label={label}
      title={label}
      onClick={toggle}
    >
      <span aria-hidden="true" />
    </button>
  )
}

const motion = '(prefers-reduced-motion: reduce)'
const key = 'corriente-pausada'

function initial() {
  if (matchMedia(motion).matches) return false
  try {
    return sessionStorage.getItem(key) !== '1'
  } catch {
    return true
  }
}

export function useFlow() {
  const [running, setRunning] = useState(initial)
  useEffect(() => {
    const preference = matchMedia(motion)
    const change = () => setRunning(initial())
    preference.addEventListener('change', change)
    return () => preference.removeEventListener('change', change)
  }, [])
  function toggle() {
    setRunning(!running)
    try {
      if (running) sessionStorage.setItem(key, '1')
      else sessionStorage.removeItem(key)
    } catch {
      /* Sin almacenamiento la preferencia se conserva en esta vista. */
    }
  }
  return { running, toggle }
}
