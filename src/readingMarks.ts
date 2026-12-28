// La forma refuerza el color. Las cotas conservan su dirección aunque
// permitan saber de qué lado del límite está el resultado.
export type ReadingTone = 'high' | 'ok' | 'unknown'
export type Mark = {
  tone: ReadingTone
  qualifier?: '<' | '>'
}
// En la portada el signo acompaña a la cifra y todos los puntos son círculos.
export function coverShape({ tone, qualifier }: Mark) {
  return tone === 'unknown' || qualifier ? 'open' : 'circle'
}

export function markShape({ tone, qualifier }: Mark) {
  if (qualifier) return qualifier === '<' ? 'down' : 'up'
  return tone === 'high' ? 'diamond' : tone === 'ok' ? 'circle' : 'open'
}

export function markLabels(range: boolean, atLimit: boolean) {
  return {
    high: range ? 'Fuera del rango' : 'Sobre el límite',
    ok: range
      ? 'Dentro del rango'
      : atLimit
        ? 'En o bajo el límite'
        : 'Bajo el límite',
    unknown: 'Sin conclusión',
  }
}

export function markKey(marks: Mark[], range: boolean, atLimit: boolean) {
  const labels = markLabels(range, atLimit)
  const shapes = new Set(marks.map(markShape))
  return (['high', 'ok', 'unknown'] as const)
    .filter((tone) => shapes.has(markShape({ tone })))
    .map((tone) => ({ tone, text: labels[tone] }))
}
