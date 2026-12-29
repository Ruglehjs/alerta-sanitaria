import type { MouseEvent, ReactNode } from 'react'

export const reading = '#resultado-rio'

// Mantener la escena actual encima de los datos mientras se funde. Así el
// salto cuesta un solo desplazamiento, aunque queden once paradas por pasar.
export function toReading(
  event: MouseEvent<HTMLAnchorElement | HTMLButtonElement>,
) {
  if (
    event.button ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    event.shiftKey
  )
    return
  const scene = event.currentTarget.closest<HTMLElement>('.journeyStage')
  const target = document.getElementById(reading.slice(1))
  if (!scene || !target) return
  event.preventDefault()
  if (scene.hasAttribute('data-leaving')) return
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const duration = reduced ? 160 : 680
  const easing = 'cubic-bezier(.22,.65,.24,1)'
  scene.style.setProperty(
    '--departure',
    scene.getBoundingClientRect().top + 'px',
  )
  // Si el motor termina durante el atajo, conservar la pantalla que el
  // lector eligió dejar hasta completar el fundido.
  scene.setAttribute(
    'data-leaving',
    scene.hasAttribute('data-opening') ? 'opening' : '',
  )
  if (location.hash !== reading) history.pushState(history.state, '', reading)
  target.style.setProperty('--arrival', '1')
  target.focus({ preventScroll: true })
  target.scrollIntoView({ behavior: 'instant', block: 'start' })
  // Primero se retira el relato. El gráfico se descubre sobre la foto
  // sin superponer dos bloques de texto ni mover el documento por 12 vistas.
  const copy = scene
    .querySelector<HTMLElement>('.wrap')
    ?.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: duration * 0.35,
      easing: 'ease-out',
      fill: 'forwards',
    })
  const fade = scene.animate(
    [
      { opacity: 1 },
      {
        opacity: 0,
        transform: reduced ? 'none' : 'translateY(-6%) scale(1.035)',
      },
    ],
    { duration, easing: 'cubic-bezier(.36,.02,.22,1)' },
  )
  const enter = target.animate(
    [
      { opacity: 0, transform: reduced ? 'none' : 'translateY(7svh)' },
      { opacity: 1, transform: 'none' },
    ],
    {
      duration: duration * 0.82,
      delay: duration * 0.18,
      fill: 'backwards',
      easing,
    },
  )
  const finish = () => {
    copy?.cancel()
    scene.removeAttribute('data-leaving')
    scene.style.removeProperty('--departure')
    window.removeEventListener('popstate', cancel)
    if (scene.isConnected) window.dispatchEvent(new Event('scroll'))
  }
  function cancel() {
    fade.cancel()
    enter.cancel()
  }
  window.addEventListener('popstate', cancel)
  void fade.finished.then(finish, finish)
}

export function Skip({
  children,
  className = 'journeyJump',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <a href={reading} onClick={toReading} className={className}>
      {children}
    </a>
  )
}
