const lastActivity = 'alerta:ultima-actividad'
const idleTime = 30 * 60 * 1000

async function register() {
  const now = Date.now()
  const last = Number(localStorage.getItem(lastActivity))
  localStorage.setItem(lastActivity, String(now))
  if (last > 0 && now >= last && now - last < idleTime) return

  // No URL, identifier or timestamp leaves the browser in the payload.
  await fetch('/api/visitas', {
    method: 'POST',
    headers: { 'X-Alerta-Visita': '1' },
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    redirect: 'error',
    keepalive: true,
    signal: AbortSignal.timeout(8000),
  })
}

export async function countVisit() {
  if (
    !['https://alertasanitaria.cl', 'https://www.alertasanitaria.cl'].includes(
      location.origin,
    ) ||
    document.visibilityState !== 'visible' ||
    window.top !== window ||
    navigator.webdriver ||
    navigator.doNotTrack === '1' ||
    ('globalPrivacyControl' in navigator && navigator.globalPrivacyControl)
  )
    return
  try {
    // Coordinate two tabs opening together. Keep only the most recent activity.
    if (navigator.locks) await navigator.locks.request(lastActivity, register)
    else await register()
  } catch {
    // Disabled storage or an unavailable counter must never interrupt the site.
  }
}
