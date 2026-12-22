export function visit(href: string) {
  window.dispatchEvent(new CustomEvent('alerta:visit', { detail: href }))
}
