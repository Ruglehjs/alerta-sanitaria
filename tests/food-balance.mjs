import assert from 'node:assert/strict'

// Comprobar el mismo recuento en el HTML compilado y en la edición publicada.
export function checkFoodBalance(html) {
  const balance = html.match(
    /<div class="foodBalance">([\s\S]*?)<\/div>\s*<details/,
  )
  assert(balance, 'Falta el balance de alimentos en el HTML inicial')
  const text = balance[1]
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  assert.match(
    text,
    /Minsal · 26 dic 2026 Muestras del 11 dic · Anuncio del 24 dic/,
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
    /\b12 muestras de suelo y hortalizas 1 de lechuga con más cobre de lo esperado 11 dentro de rango/,
  )
  // La advertencia debe poder leerse junto al gráfico, sin abrir los detalles.
  assert.match(
    text,
    /No se sabe qué parte de la cosecha se analizó ni cuánta resultó afectada/,
  )
  assert.match(text, /no precisó cuántas muestras eran de lechuga/)
  assert.match(
    text,
    /5\.063 hectáreas de hortalizas.*No indica dónde se regó ni dónde hubo daños/,
  )
  assert.doesNotMatch(text, /[0-9]\s*%|12 lechugas/)
  assert.match(
    full,
    /ACHIPIA.*12 muestras de hortalizas de 8 predios.*Tres eran de lechuga.*no se puede confirmar si son las mismas/,
  )
  assert.match(full, /142 hectáreas de hortalizas.*pequeña agricultura/)
  assert.match(
    full,
    /36 productores de lechugas con 18 hectáreas.*medida preventiva/,
  )
  assert(
    html.includes('prmID=38112&amp;prmTipo=DOCUMENTO_COMISIONDOCUMENTO#page=2'),
  )
  assert.match(html, /Minuta-Tecnica-N%C2%B013_[^"]+\.pdf#page=18/)
}
