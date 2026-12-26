import assert from 'node:assert/strict'

// El recorte se hace en la maqueta. La imagen de respaldo queda intacta.
// Las coordenadas del fragmento y de cada etiqueta se expresan sobre un ancho de 1.100.
export function fuente({
  mast,
  contour,
  footer,
  title,
  byline,
  example,
  date,
  threshold,
  proof,
  readings,
  unit,
  method,
  check,
}) {
  const [x, y, w, h] = proof.box
  const scale = 488 / h,
    width = scale * w,
    left = (984 - width) / 2
  assert.equal(readings.length, 2)
  const labels = readings
    .map(({ lab, value }, i) => {
      const [cx, cy] = proof.anchor[i]
      assert(cx > x && cx < x + w && cy > y && cy < y + h)
      const yy = (cy - y) * scale
      const xx = left + (cx - x) * scale + (i ? 32 : -32)
      const end = i ? 673 : 311
      return `<svg class="pointer" viewBox="0 0 984 488" aria-hidden="true"><path d="M${xx} ${yy}H${end}" stroke="#242318" stroke-width="7"/><path d="M${xx} ${yy}H${end}" stroke="#ffda60" stroke-width="3"/><circle cx="${xx}" cy="${yy}" r="8" fill="#ffda60" stroke="#191915" stroke-width="3"/></svg>
    <div class="transcript side${i}" style="top:${yy}px"><h3>${lab}</h3><div>${value.replace('<', '&lt;')}<small> ${unit}</small></div></div>`
    })
    .join('')
  return `<article id="04-fuente-y-metodo" class="story provenance" style="--metal:var(--highlight)">
 ${contour}${mast}
 <h1>${title}</h1>
 <p class="source-name">${byline}</p>
 <div class="example-line"><h2>${example}</h2><time>${date}</time></div>
 <figure class="proof">
 <a class="document" href="${proof.source}" style="width:${width}px;left:${left}px"><img src="${proof.src}" alt="${proof.alt}" style="position:absolute;width:${1100 * scale}px;left:${-x * scale}px;top:${-y * scale}px"></a>
 ${labels}
 ${threshold ? `<div class="original-limit" style="top:${(threshold.y - y) * scale}px;width:${left}px"><div><span>${threshold.label}</span><b>${threshold.value} <small>${unit}</small></b></div><i></i></div>` : ''}</figure>
 <div class="method"><p>${method}</p><p>${check}</p></div>
 ${footer}</article>`
}
