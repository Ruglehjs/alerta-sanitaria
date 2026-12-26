export function icon(key) {
  const paths = {
    weather:
      '<path d="M23 59H18a13 13 0 0 1 1-26 22 22 0 0 1 43 3 12 12 0 0 1 0 23H53M30 57l-4 11m17-11-4 11"/>',
    power: '<path d="M46 7 14 45h22l-4 28 34-41H43l3-25Z"/>',
    calendar:
      '<rect x="10" y="15" width="60" height="56" rx="8"/><path d="M10 33h60M25 8v15M55 8v15M26 51l8 8 18-17"/>',
    time: '<circle cx="40" cy="40" r="32"/><path d="M40 19v21l16 9"/>',
    page: '<path d="M16 6h32l16 16v52H16ZM48 6v17h16M27 36h24M27 48h24M27 60h13"/>',
    archive:
      '<path d="M5 64V19q0-6 6-6h22l10 10h25q7 0 7 5v36q0 4-5 4H10q-5 0-5-4ZM5 32h70M31 44h18"/>',
    open: '<path d="M7 68h66M14 58V30M31 58V30M49 58V30M66 58V30M6 24h68L40 7Z"/>',
    research:
      '<circle cx="33" cy="33" r="23"/><path d="M50 50l21 21M22 29h21M22 39h13"/>',
    check: '<path d="M16 40l15 16 35-35"/>',
  }
  return (
    '<svg class="symbol" viewBox="0 0 80 80" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' +
    paths[key] +
    '</svg>'
  )
}
