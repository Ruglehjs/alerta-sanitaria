import assert from 'node:assert/strict'

// Comprobar el mismo recuento en el HTML compilado y en la edición publicada.
export function checkFoodBalance(html) {
  const balance = html.match(/<div class="foodBalance">([\s\S]*?)<\/figure>/)
  assert(balance, 'Falta el balance de alimentos en el HTML inicial')
  const text = balance[1]
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  assert.match(
    text,
    /Minsal · 26 dic 2026 Muestras del 11 dic · Resultado del 24 dic/,
  )
  assert.match(
    text,
    /restricción de venta de lechugas sigue en un predio de María Pinto/,
  )
  const full = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
  assert.match(
    full,
    /El 26 de diciembre, el Minsal informó.*demás predios, la medida quedó suspendida/,
  )
  assert(
    html.includes(
      'ministerio-de-salud-restringe-venta-de-lechugas-solo-del-predio',
    ),
  )
  assert(html.includes('reabren-las-19-bocatomas-de-riego'))
  assert.match(
    text,
    /\b12 muestras de suelo y hortalizas 1 con más cobre 11 dentro de rango$/,
  )
}
