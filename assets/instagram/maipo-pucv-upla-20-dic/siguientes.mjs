import { mast, footer, svg, contour } from '../plantilla-mediciones/marco.mjs'
import { fuente } from '../plantilla-mediciones/fuente.mjs'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const geo = JSON.parse(await readFile(new URL('mapa.json', import.meta.url)))
const fromDecimal = (s) => Number(s.replace(',', '.').replace('<', ''))

const inks = {
  gold: '#ffda60',
  water: '#76dcff',
}

function map(study, date) {
  const { cauce, puntos } = geo
  assert.deepEqual(
    Object.keys(puntos).sort(),
    study.points.map((p) => p.site).sort(),
  )
  const all = study.points.filter((p) =>
    Object.values(p.results).every(
      (l) => fromDecimal(l.mnx) > fromDecimal(study.irrigation),
    ),
  ).length
  assert.equal(all, 4)
  const labels = {
    M3: [410, 366, 431, 385],
    M4: [252, 606, 168, 626],
    M1: [827, 702, 746, 720],
    M2: [801, 947, 822, 965],
  }
  const markers = Object.entries(puntos)
    .map(([id, [x, y]]) => {
      const [ax, ay, tx, ty] = labels[id]
      const isWell = id === 'M2',
        shade = isWell ? inks.gold : inks.water
      return `<g class="mark">
      <path d="M${x} ${y}L${(ax + x) / 2} ${ay}H${ax}" stroke="${shade}" stroke-width="3.2" fill="none"/>
      <circle cx="${x}" cy="${y}" r="35" fill="${shade}" opacity=".19"/>
      <circle cx="${x}" cy="${y}" r="20" fill="${shade}" stroke="#0e1518" stroke-width="4"/>
      <circle cx="${x}" cy="${y}" r="6.5" fill="#101619"/>
      <text x="${tx}" y="${ty}" fill="${shade}">${id}</text></g>`
    })
    .join('')
  const route = cauce.map(([x, y]) => x + ',' + y).join(' ')
  return `<article class="story map" id="03-puntos-de-muestreo" style="--metal:var(--highlight)">
 ${mast(3, 'CUENCA BAJA DEL MAIPO')}
 <h1><b>3</b> puntos del río y <b>1</b> pozo</h1>
 <div class="date">${svg('location')}Provincia de San Antonio<span></span>${date}</div>
 <svg class="geography" viewBox="0 0 1080 1350" aria-label="Ubicación aproximada de los cuatro puntos">
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">
  <polyline points="${route}" stroke="#102732" stroke-width="17"/>
  <polyline points="${route}" stroke="#3da6dd" stroke-width="10"/>
  <polyline points="${route}" stroke="#84dcff" stroke-width="5"/>
  </g>
  <g class="sea"><text x="116" y="448">OCÉANO</text><text x="116" y="485">PACÍFICO</text></g>
  <g transform="translate(990 350)" text-anchor="middle" fill="#eee"><text class="north" y="-13">N</text><path d="M0 0 22 62 0 47 -22 62Z"/><path fill="#232a30" d="M0 11 15 52 0 42Z"/></g>
  <path d="M432 687 492 637H536" fill="none" stroke="#84dcff" stroke-width="3"/>
  <text class="place" fill="${inks.water}" x="550" y="652">Río Maipo</text>
  ${markers}
  <text class="place wellLabel" fill="${inks.gold}" x="435" y="961">Pozo de Cuncumén</text>
  <text class="sample" x="438" y="1006">Antes del tratamiento</text>
 </svg>
 <div class="mapConclusion"><em>${all} de 4</em><div>puntos sobre el límite de<br>manganeso para riego</div></div>
 ${footer('PUCV · Fig. 1 y 2 · Ubicación aproximada')}
 </article>`
}

export function siguientes(study, date, labs) {
  const point = study.points.find((p) => p.site === 'M3')
  const readings = labs.map((l) => ({
    lab: l.split('-')[1],
    value: point.results[l].cux,
  }))
  return (
    map(study, date) +
    fuente({
      mast: mast(4, 'FUENTES Y MÉTODO'),
      contour: contour(),
      footer: footer('PUCV · Detalle de la fig. 2 · pág. 3'),
      title: '¿De dónde salen <b>las cifras</b>?',
      threshold: { y: 357, label: 'Límite de riego', value: study.irrigation },
      byline: 'Informe preliminar del Centro de Acción Climática de la PUCV',
      example: 'Río Maipo · Cobre en M3',
      date: 'Muestreo · ' + date,
      proof: {
        src: 'figura-2-pucv.jpg',
        alt: 'Detalle del gráfico de cobre en M3, figura 2 del informe preliminar de la PUCV',
        source: study.figure,
        box: [740, 184, 92, 247],
        anchor: [
          [772, 212],
          [800, 375],
        ],
      },
      readings,
      unit: study.unit,
      method:
        'Con ayuda de <b>IA</b> transcribimos las cifras del gráfico<br>por punto, metal y laboratorio.',
      check:
        'Otro programa leyó la misma imagen.<br>Las <b>16 cifras</b> coincidieron.',
    })
  )
}
