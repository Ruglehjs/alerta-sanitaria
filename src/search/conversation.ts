import { useSyncExternalStore } from 'react'

// Solo en memoria. El enlace compartido nunca contiene los turnos ni el borrador.
let last: { hash: string; state: object } | undefined
const listeners = new Set<() => void>()
export function remember(hash: string, state: object) {
  last = { hash, state }
  listeners.forEach((notify) => notify())
}

function subscribe(notify: () => void) {
  listeners.add(notify)
  return () => {
    listeners.delete(notify)
  }
}
export function useLastChat() {
  return useSyncExternalStore(
    subscribe,
    () => last,
    () => undefined,
  )
}

export function openChat(from: HTMLButtonElement, action: 'new' | 'resume') {
  from.dispatchEvent(
    new CustomEvent('alerta:ask', { bubbles: true, detail: action }),
  )
}
