// Dos laboratorios y cuatro puntos. Cada serie se contrasta solo con la referencia de uso que recibió.
import assert from 'node:assert/strict'
import { mast, footer, svg, contour } from './marco.mjs'

export function asNumber(value) {
  assert.match(value, /^<?[0-9]+(?:,[0-9]+)?$/)
  return Number(value.replace('<', '').replace(',', '.'))
}
function section(list, key, { labs, limit, max }) {
  return list
    .map((p) => {
      const rows = labs
        .map((lab) => {
          const value = p.results[lab][key],
            number = asNumber(value),
            less = value.startsWith('<')
          assert(number > 0 && number <= max && (!less || number <= limit))
          const over = number > limit
          return `<div class="row ${over ? 'high' : 'within'}"><span class="lab" hidden>${lab.split('-').at(-1)}</span>
   <div class="track"><div class="bar ${less ? 'bound' : ''}" style="width:${(number * 100) / max}%"></div></div>
   <div class="reading"><span class="value">${value.replace('<', '&lt;')}</span>
   <span class="verdict" aria-label="${over ? 'No cumple' : 'Cumple'}">${svg(over ? 'cross' : 'check')}</span></div></div>`
        })
        .join('')
      return `<div class="pair"><strong>${p.site}</strong>${rows}</div>`
    })
    .join('')
}
export function grafico(m, i, config) {
  const {
    river,
    well,
    labs,
    limit,
    max,
    location,
    date,
    riverName,
    wellName,
    reference,
    footnote,
    status,
    header,
    unit,
    limitText,
  } = config
  assert.equal(labs.length, 2)
  assert.equal(
    river.length + well.length,
    4,
    'Revisar el espacio del gráfico al cambiar el número de puntos',
  )
  assert(limit > 0 && max > limit)
  assert.equal(Number(limitText.replace(',', '.')), limit)

  const counts = river.flatMap((p) =>
    labs.map((l) => asNumber(p.results[l][m.key])),
  )
  const over = counts.filter((v) => v > limit).length
  assert.equal(
    over,
    m.expectedAbove,
    'Revisar el recuento de mediciones sobre el límite',
  )
  return `<article id="0${i + 1}-${m.metal.toLowerCase()}" style="--metal:${m.color};--limit:${(100 * limit) / max}%">
 <header>${contour()}
 ${mast(i + 1, status)}
 <h1>${m.metal} ${header}</h1>
 <div class="lead"><em>${over}<small> de </small>${counts.length}</em><div>mediciones del río<br>sobre el límite</div></div>
 <div class="specimen"><img src="../${m.pic}"><div><small>${m.z}</small>${m.symbol}</div></div>
 <div class="date">${svg('location')}${location}<span></span>${date}</div>
 </header>
 <main>
 <div class="reference"><span class="dash"></span>${reference} <b>${limitText} ${unit}</b><div class="key"><span>${svg('cross')}No cumple</span><span>${svg('check')}Cumple</span></div></div>
 <div class="head"><div>${svg('rio')}${riverName}</div>${labs.map((l) => '<span>' + l.split('-').at(-1) + '</span>').join('')}</div>
 <div class="plot">${section(river, m.key, config)}</div>
 ${
   well.length
     ? `<div class="head well"><div>${svg('well')}${wellName}</div><span>${config.wellContext}</span></div>
 <div class="plot">${section(well, m.key, config)}</div>`
     : ''
 }
 <div class="scope">${footnote}</div>
 </main>
 ${footer(config.sourceLabel)}
 </article>`
}
