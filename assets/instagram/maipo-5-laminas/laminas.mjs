import { asNumber } from '../plantilla-mediciones/grafico.mjs'
import { contour } from '../plantilla-mediciones/marco.mjs'

const labs = ['LSA-PUCV', 'CEAM-UPLA']
const scale = 1.2

function frame(index, body, source) {
  return `<article>
    ${contour()}
    <header><img src="../../../public/gota.svg" alt="">Alerta Sanitaria<span>${index} / 5</span></header>
    <main>${body}</main>
    <footer><span>${source}</span><b>alertasanitaria.cl</b></footer>
  </article>`
}

function result(study, key, name, index) {
  const river = study.points.filter((p) => p.matrix === 'rio')
  const limit = asNumber(study.irrigation)
  let above = 0
  const series = labs
    .map((lab) => {
      const bars = river
        .map((p) => {
          const reading = p.results[lab][key]
          const n = asNumber(reading)
          if (n > limit) above++
          return `<div class="bar ${n > limit ? 'over' : 'under'}" data-point="${p.site}" style="--size:${(n * 100) / scale}%" aria-label="${p.site}, ${reading} mg/L">
        <span></span><b>${reading}</b>
      </div>`
        })
        .join('')
      return `<section>${bars}<h2>${lab.split('-')[1]}</h2></section>`
    })
    .join('')
  return frame(
    index,
    `
   <h1>${name} en el río Maipo</h1>
   <div class="location">Provincia de San Antonio · 20 dic 2026</div>
   <div class="summary"><strong>${above}<small> de </small>${river.length * labs.length}</strong><p>mediciones superaron<br>el límite para riego.</p></div>
   <div class="chart" style="--limit:${(limit * 100) / scale}%">${series}<div class="line"></div></div>
   <div class="key">Límite para riego <b>${study.irrigation} ${study.unit}</b></div>
  `,
    'Resultados preliminares',
  )
}

function riverArt() {
  const pins = [
    [189, 251],
    [533, 318],
    [854, 190],
  ]
  const path =
    'M-60 308 C160 316 109 148 373 267 S660 300 769 230 S981 200 1140 105'
  return `<svg class="river" viewBox="0 0 1080 465" fill="none" role="img" aria-label="Esquema de tres puntos de muestreo en el río">
    <defs><linearGradient id="stream" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#91deee"/><stop offset="1" stop-color="#4eadd5"/></linearGradient></defs>
    <g stroke="#74cbd9" opacity=".19" stroke-width="1.8">
      ${[-1, 1].flatMap((dir) => Array.from({ length: 10 }, (_, i) => `<path transform="translate(0 ${dir * (79 + i * 12)})" d="${path}"/>`)).join('')}
    </g>
    <path d="${path}" stroke="#1d3944" stroke-width="119"/>
    <path d="${path}" stroke="url(#stream)" stroke-width="95"/>
    <g stroke="#d1f7fc" stroke-width="4" stroke-linecap="round">
      <path d="M5 284Q73 283 108 257 M60 314Q87 311 115 299M261 260Q305 259 360 287M321 221Q349 229 403 255 M620 316Q661 302 710 257M637 277Q663 260 683 248M942 144L1004 128 M965 197L1061 166"/>
    </g>
    ${pins
      .map(
        ([x, y]) => `<g transform="translate(${x} ${y})">
      <ellipse cy="1" rx="32" ry="11" fill="#152835" opacity=".5"/>
      <path d="M0 0C-12-15-55-62-55-95a55 55 0 1 1 110 0C55-62 12-15 0 0Z" fill="var(--highlight)" stroke="var(--paper)" stroke-width="9"/>
      <circle cy="-95" r="20" fill="var(--paper)"/>
    </g>`,
      )
      .join('')}
  </svg>`
}

export const ficha =
  'https://alertasanitaria.cl/mediciones?estudio=maipo&punto=M3&parametro=cux&fecha=2026-12-20&muestra=LSA-PUCV'

export function pages(study) {
  return [
    result(study, 'mnx', 'Manganeso', 1),
    result(study, 'cux', 'Cobre', 2),
    frame(
      3,
      `
      <h1>¿Por qué <em>6 mediciones?</em></h1>
      <p class="explain">La <b>PUCV</b> y la <b>UPLA</b> analizaron agua de los mismos <b>3 puntos</b> del río Maipo.</p>
      ${riverArt()}
      <a class="source" href="${study.figure}">Informe preliminar del Centro de Acción Climática de la PUCV</a>
    `,
      'Fuente · Figura 2, pág. 3',
    ),
    frame(
      4,
      `
      <h1 class="where">Revisa la medición en<br><a href="${ficha}">alertasanitaria.cl</a></h1>
      <p class="sample">Cobre · Río Maipo · M3 · 20 dic 2026</p>
      <div class="detail">
        <a class="shot" href="${ficha}"><img src="captura-m3.png" alt="Cobre en M3. La PUCV midió 0,764 mg/L y la UPLA midió 0,098 mg/L."></a>
        <div class="links">
          <p>En <b>Mediciones</b>, elige el estudio «Maipo · PUCV y UPLA».</p>
          <p>Selecciona <b>M3</b> y <b>Cobre</b>.</p>
          <p>Para ver la fuente, toca <a href="${study.figure}">«PUCV y UPLA»</a> bajo el gráfico.</p>
        </div>
      </div>
    `,
      'Informe PUCV · Fig. 2, pág. 3',
    ),
    frame(
      5,
      `
      <h1 class="how">¿Cómo procesamos<br><em>los datos?</em></h1>
      <ol>
        <li><p>Un <b>agente de IA</b> nos ayuda a detectar cifras nuevas en informes y publicaciones.</p></li>
        <li><p>Pasamos las cifras del gráfico a una tabla por <b>punto, metal y laboratorio</b>.</p></li>
        <li><p>Otro programa leyó el gráfico original. <b>Coincidieron las 16 cifras.</b></p></li>
        <li><p>Dejamos aparte las 4 mediciones del pozo. Comparamos <b>las 12 del río</b> con el límite de riego.</p></li>
      </ol>
      <p class="note">Estas mediciones no evalúan el agua de la llave.</p>
    `,
      'Río Maipo · 20 dic 2026',
    ),
  ].join('')
}
