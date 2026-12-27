import mark from '/gota.svg?raw'

// Un SVG cargado como imagen no hereda las variables del documento.
// La cabecera, el icono de la pestaña y el PNG usan el mismo original.
export function logoUrl() {
  const theme = getComputedStyle(document.documentElement)
  const fill = theme.getPropertyValue('--logo-fill').trim()
  const color = theme.getPropertyValue('--logo-ink').trim()
  const svg = mark.replace('<svg ', `<svg style="fill:${fill};color:${color}" `)
  return 'data:image/svg+xml,' + encodeURIComponent(svg)
}
