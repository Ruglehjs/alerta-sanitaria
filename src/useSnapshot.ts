import { useEffect, useState } from 'react'
import type { Snapshot } from './data'
import type { Initial, Section } from './navigation'

export async function fetchSnapshot(signal: AbortSignal): Promise<Snapshot> {
  const [raw, revision] = await Promise.all(
    ['snapshot', 'revision'].map(async (file) => {
      const response = await fetch('/data/' + file + '.json', { signal })
      if (!response.ok) throw Error('Datos no disponibles')
      return response.text()
    }),
  )
  const snap = JSON.parse(raw),
    rev = JSON.parse(revision)
  if (snap.batches?.length && crypto.subtle) {
    const hash = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(raw),
    )
    const actual = Array.from(new Uint8Array(hash), (v) =>
      v.toString(16).padStart(2, '0'),
    ).join('')
    if (actual !== rev.version) throw Error('Revisión inconsistente')
  }
  if (
    snap.version !== 1 ||
    !Array.isArray(snap.batches) ||
    !Date.parse(rev.checkedAt)
  )
    throw Error()

  return { ...snap, checkedAt: rev.checkedAt }
}

// El HTML puede tener varias horas cuando se hidrata en el navegador.
export function useSnapshot(initial: Initial, page: Section) {
  const [fallback, setFallback] = useState<Snapshot>()
  const [failed, setFailed] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [clock, setClock] = useState(initial.clock)
  const data = initial.data ?? fallback
  useEffect(() => {
    setMounted(true)
    setClock(Date.now())
    const timer = setInterval(() => setClock(Date.now()), 60000)
    return () => clearInterval(timer)
  }, [])
  useEffect(() => {
    if (data || !['rio', 'mediciones', 'zona', 'fuentes'].includes(page)) return
    const controller = new AbortController()
    setFailed(false)
    fetchSnapshot(controller.signal)
      .then((snapshot) => {
        if (!controller.signal.aborted) setFallback(snapshot)
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true)
      })
    return () => controller.abort()
  }, [data, page])
  return { data, error: failed && !data, mounted, clock }
}
