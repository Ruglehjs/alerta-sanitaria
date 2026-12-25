import assert from 'node:assert/strict'

// Comprobar el mismo recuento en el HTML compilado y en la edición publicada.
export function checkFoodBalance(html) {
  const balance = html.match(/<div class="foodBalance">([\s\S]*?)<\/figure>/)
  assert(balance, 'Falta el balance de alimentos en el HTML inicial')
  const text = balance[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  assert.match(text, /Muestras del 11 dic 2026 · Resultado informado el 24 dic/)
  assert.match(
    text,
    /\b12 muestras de suelo y hortalizas 1 con más cobre 11 dentro de rango$/,
  )
}
