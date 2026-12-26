import { lamina } from '../plantilla/marco.mjs'

const labs = ['LSA-PUCV', 'CEAM-UPLA']
const decimal = (value) => Number(value.replace(',', '.'))
const max = 1.2 // Una sola escala para ambos metales, en mg/L.

function page(tag, content, source, className) {
  const label = typeof tag === 'number' ? 'Hallazgo ' + tag + ' de 5' : tag
  return lamina(label, content, source, className)
}

function cover(photo) {
  return page(
    'PUCV y UPLA · Muestreo del 20 dic 2026',
    `
    <h1>¿Qué encontraron en el<em>río Maipo?</em></h1>
    <img class="landscape" src="../../../public/photos/${photo.file}" alt="${photo.name}. Foto de referencia de 2019.">
    <p class="intro">Según el informe preliminar, el <b>manganeso</b> superó el límite para riego en <b>los tres puntos del río.</b></p>`,
    '5 hallazgos →',
    'cover',
  )
}

function chart(study, key, name, index) {
  const points = study.points.filter((p) => p.matrix === 'rio')
  const limit = decimal(study.irrigation)
  let count = 0
  const groups = points
    .map((p) => {
      const bars = labs
        .map((lab) => {
          const raw = p.results[lab][key]
          const value = decimal(raw)
          if (!Number.isFinite(value) || value < 0 || value > max)
            throw Error('Revisar la escala o una cota en ' + p.site)
          const over = value > limit
          if (over) count++
          const university = lab.split('-')[1]
          return `<div class="bar ${over ? 'over' : 'under'}" data-lab="${lab}" style="--height:${(value * 100) / max}%" aria-label="${university}, ${raw} mg/L, ${over ? 'sobre' : 'bajo'} el límite para riego">
          <b>${raw}</b>
          <div class="column" aria-hidden="true"></div>
          <span>${university}</span>
        </div>`
        })
        .join('')
      return `<section class="pair" data-site="${p.site}"><h2>${p.site}</h2>${bars}</section>`
    })
    .join('')
  return page(
    index,
    `
    <h1>${name} en el río Maipo</h1>
    <p class="place">Provincia de San Antonio · 20 dic 2026</p>
    <div class="result"><strong>${count}<small> de </small>${points.length * labs.length}</strong>
      <p>resultados superaron<br>el límite para riego.</p>
    </div>
    <div class="labels"><b>${name} total · mg/L</b><span>Datos preliminares</span></div>
    <div class="plot" style="--limit:${(limit * 100) / max}%">${groups}<div class="threshold"></div></div>
    <div class="key">Límite para riego <b>${study.irrigation} ${study.unit}</b></div>
    `,
    'PUCV · Fig. 2, pág. 3 · NCh 1333',
    'measure',
  )
}

// Esquema simbólico de un punto del río, sin pretensión cartográfica.
function river() {
  const path =
    'M-70 210C159 223 158 95 369 141 S606 251 796 138 S999 92 1160 62'
  return `<svg class="river" viewBox="0 0 1080 296" aria-hidden="true" fill="none">
    <defs><linearGradient id="flow" x1="0" y1="0" x2="0.05" y2="1"><stop stop-color="#9ee2ec"/><stop offset="1" stop-color="#49aad4"/></linearGradient></defs>
    <g stroke="#75cade" stroke-width="2" opacity=".22">
    ${[-1, 1].flatMap((sign) => Array.from({ length: 7 }, (_, i) => '<path d="' + path + '" transform="translate(0 ' + sign * (61 + i * 12) + ')"/>')).join('')}
    </g>
    <path d="${path}" stroke="#233f4c" stroke-width="99"/>
    <path d="${path}" stroke="url(#flow)" stroke-width="78"/>
    <path d="M-5 189Q75 187 141 151M128 192Q178 162 228 157M264 117Q331 109 429 154M338 156L406 175M650 203Q731 187 795 143M700 151L741 132M853 89Q902 66 957 63M917 100L1040 97" stroke="#d1f7fc" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="540" cy="194" rx="41" ry="11" fill="#1e495f" opacity=".65"/>
    <path d="M540 194C519 170 460 115 460 84a80 80 0 0 1 160 0c0 31-59 86-80 110Z" fill="var(--highlight)" stroke="var(--paper)" stroke-width="10"/>
    <text x="540" y="101" fill="var(--paper)" text-anchor="middle" font-family="Barlow" font-weight="700" font-size="70">M3</text>
  </svg>`
}

function compare(study) {
  const m3 = study.points.find((p) => p.site === 'M3' && p.matrix === 'rio')
  return page(
    3,
    `
    <h1>¿Qué pasó en <em>M3?</em></h1>
    <p class="place">Cobre total · Río Maipo · 20 dic 2026</p>
    ${river()}
    <div class="duo">${labs
      .map((lab) => {
        const value = m3.results[lab].cux
        const over = decimal(value) > decimal(study.irrigation)
        return `<section class="${over ? 'over' : 'under'}">
        <h2>${lab.split('-')[1]}</h2>
        <strong>${value} <small>mg/L</small></strong>
        <p>${over ? 'Sobre' : 'Bajo'} el límite</p>
      </section>`
      })
      .join('')}</div>
    <div class="key">Límite para riego <b>${study.irrigation} ${study.unit}</b></div>
    <p class="note">Según la PUCV, podrían influir los métodos de análisis o las diferencias entre las muestras. <b>Falta confirmarlo.</b></p>`,
    'PUCV · Págs. 2 y 3 · NCh 1333',
    'compare',
  )
}

const drawings = [
  '<path d="M8 79L47 26l19 26 17-22 36 49M30 50l16 6 11-10M73 45l11 7 10-6"/><path class="water" d="M10 84q13-9 27 0t27 0 27 0 27 0M10 103q13-9 27 0t27 0 27 0 27 0"/>',
  '<path d="M12 46h104M23 46v28m82-28v28M49 46V23q0-9 9-9h27q9 0 9 9v6M69 46v43H49V46M22 60h13m57 2h14"/><path class="water" d="M10 89q8-6 17-2M88 87q13-6 26 2M10 107q13-9 27 0t27 0 27 0 27 0"/>',
  '<path d="M14 30v53M14 44h24q15-15 30 0h7q33 0 33 31H86q0-9-14-9h-6q-12 13-26 0H14M53 35V15m-20 0h40M86 75h25"/><path class="water" d="M97 90q-10 12-10 17a10 10 0 0 0 20 0q0-5-10-17Z"/>',
]
function water() {
  const rows = [
    [
      'Río Maipo',
      'La PUCV y la UPLA analizaron agua de tres puntos del río. Por eso hay seis resultados por metal.',
    ],
    [
      'Pozo de Cuncumén',
      'En M2 se tomó agua sin tratar. El pozo quedó fuera del recuento del río.',
    ],
    [
      'Red de agua potable',
      'Desde noviembre, la SISS reportó más de mil análisis sin incumplimientos entre San Antonio y Algarrobo Norte.',
    ],
  ]
  return page(
    4,
    `
    <h1>¿Y el agua <em>de la llave?</em></h1>
    <p class="place">Provincia de San Antonio · 26 dic 2026</p>
    <div class="rows">${rows
      .map(
        ([title, body], i) => `<section>
      <svg viewBox="0 0 128 128" fill="none" aria-hidden="true">${drawings[i]}</svg>
      <div><h2>${title}</h2><p>${body}</p></div>
    </section>`,
      )
      .join('')}</div>`,
    'PUCV, 25 dic · SISS, 26 dic',
    'water-sources',
  )
}

function timeline() {
  const rows = [
    [
      26,
      'El gobernador de Valparaíso informó que el Gobierno Regional denunció un posible daño ambiental ante la Fiscalía.',
    ],
    [
      25,
      'La DGA explicó que las muestras de un solo día no permiten saber de dónde vienen los metales ni demostrar daños en los cultivos.',
    ],
    [
      24,
      'El informe preliminar de la PUCV recomendó tomar nuevas muestras y unificar los métodos de análisis.',
    ],
  ]
  return page(
    5,
    `
    <h1>Falta aclarar <em>el origen</em><br>de los metales</h1>
    <p class="place">Río Maipo · Provincia de San Antonio · Dic 2026</p>
    <ol>${rows.map(([day, body]) => `<li><time datetime="2026-12-${day}">${day}<small> dic</small></time><p>${body}</p></li>`).join('')}</ol>
    `,
    'La Tercera · DGA · PUCV',
    'timeline',
  )
}

function sources() {
  const references = [
    [
      '<path d="M16 6h32l16 16v52H16ZM48 6v17h16M27 36h24M27 48h24M27 60h13"/>',
      'Informe preliminar de la PUCV · 24 dic',
      'Resultados de la PUCV y la UPLA. Figura 2, pág. 3.',
    ],
    [
      '<path d="M7 68h66M14 58V30M31 58V30M49 58V30M66 58V30M6 24h68L40 7Z"/>',
      'Comunicados de la PUCV y la DGA · 25 dic',
      'Qué se puede concluir sobre el pozo y el riego.',
    ],
    [
      '<path d="M40 6C33 20 15 38 15 50a25 25 0 0 0 50 0C65 38 47 20 40 6ZM27 50q0 10 11 13"/>',
      'SISS · Agua potable · 26 dic',
      'Controles entre San Antonio y Algarrobo Norte.',
    ],
    [
      '<path d="M6 16h54v48q0 6 7 6H14q-8 0-8-8ZM60 29h14v34q0 7-7 7M18 29h29M18 42h29M18 55h14"/>',
      'La Tercera · 26 dic',
      'Denuncia del Gobierno Regional ante la Fiscalía.',
    ],
  ]
  return page(
    'Fuentes',
    `
    <h1>Cómo usamos <em>la IA</em></h1>
    <p class="method">Usamos IA para la minería de datos y el cruce de informes. Comparamos fechas, puntos de muestreo y resultados de cada laboratorio.</p>
    <div class="refs">${references
      .map(
        ([path, title, description]) => `<section>
      <svg viewBox="0 0 80 80" fill="none" aria-hidden="true">${path}</svg>
      <div><h2>${title}</h2><p>${description}</p></div>
    </section>`,
      )
      .join('')}</div>
    <p class="verdict">Dos lecturas coincidieron en <b>las 16 cifras</b>.<br>Los resultados siguen siendo preliminares.</p>`,
    'Corte al 26 de diciembre de 2026',
    'sources',
  )
}

export function pages(study, photo) {
  return [
    cover(photo),
    chart(study, 'mnx', 'Manganeso', 1),
    chart(study, 'cux', 'Cobre', 2),
    compare(study),
    water(),
    timeline(),
    sources(),
  ].join('\n')
}
