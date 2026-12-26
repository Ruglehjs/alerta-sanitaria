import { contour } from '../plantilla-mediciones/marco.mjs'
import evidence from './cotejo.json' with { type: 'json' }
import { icon } from './arte.mjs'

export const names = [
  '01-mapocho-archivos',
  '02-la-rotura-omitida',
  '03-las-barreras',
  '04-deshielos-y-roturas',
  '05-el-aviso',
  '06-el-manganeso',
  '07-fuentes-y-metodo',
]
const where = (t) => `<p class="where">${t}</p>`
function card(i, body, foot) {
  const tag =
    i === 1
      ? 'Mapocho · Los Bronces'
      : i === 7
        ? 'Fuentes'
        : 'Hallazgo ' + (i - 1) + ' de 5'
  return `<article class="s${i}" id="${names[i - 1]}">
 ${contour()}
 <header><img src="../../../public/gota.svg" alt=""><b>alertasanitaria.cl</b><span>${tag}</span></header>
 <main>${body}</main>
 <footer><span>${foot}</span></footer>
 </article>`
}
function cover() {
  return card(
    1,
    `
  <img class="mina" src="los-bronces-rajo-nieve.jpg" alt="Vista aérea de la mina Los Bronces, con sus terrazas y caminos entre laderas nevadas">
  <h1>Anglo reportó la descarga.<em>¿Y la rotura?</em></h1>
  <p class="intro">Tras el <b>presunto hackeo</b> a Anglo American,<br>cruzamos archivos filtrados e informes de la SMA.</p>`,
    '5 hallazgos →',
  )
}
export function alternative() {
  return card(
    1,
    `
  <div class="film"><img src="sma-foto-15.jpg" alt="Descarga en el sector del clarificador, registrada por la SMA"></div>
  <h1>La planilla filtrada decía <em>«Cumple»</em></h1>
  <p class="intro">Según la SMA, faltaban barreras contra derrames en la planta de Anglo American.</p>`,
    'Foto 15 · SMA · 1 dic 2026',
  )
    .replace('class="s1"', 'class="s1 evidence"')
    .replace('01-mapocho-archivos', 'portada-foto')
}
function failure() {
  return card(
    2,
    `
 ${where('Cuenca del Mapocho  ·  Los Bronces')}
 <h1>La rotura que faltó<br><em>en el informe</em></h1>
 <p class="lead">El plan filtrado pedía ubicar la falla.</p>
 <figure class="sequence">
 <div><strong>30 nov</strong><p>Una gerenta de Anglo dijo que ese día supo de la rotura del clarificador.</p></div>
 <div><strong>1 dic</strong><p>Según la SMA, Anglo amplió su informe <b>sin mencionar la rotura.</b></p></div>
 <div><strong>3 dic</strong><p>La gerenta explicó a la SMA que la rotura mantenía la fuga.</p></div>
 </figure>
 <p class="clarify">El clarificador separa los sólidos del agua.</p>`,
    'SMA · Superintendencia del Medio Ambiente',
  )
}
function photos() {
  return card(
    3,
    `
 ${where('Los Bronces  ·  Planilla del 15 oct 2026')}
 <h1>La planilla decía <em>«${evidence.contenciones.estado}»</em></h1>
 <p class="lead">El compromiso era instalar una segunda barrera donde pudiera haber rebalses.</p>
 <figure class="photos">
 <div><img src="sma-foto-5.jpg" alt="Vista desde la quebrada hacia el muro"><p>Muro · 26 nov</p></div>
 <div><img src="sma-foto-15.jpg" alt="Descarga junto al clarificador"><p>Sector del clarificador · 1 dic</p></div>
 </figure>
 <p class="alert">La SMA informó que <b>faltaba esa protección</b> bajo el muro y en las tuberías de la planta.</p>`,
    'Fotos 5 y 15 · Fiscalización de la SMA',
  )
}
function melt() {
  return card(
    4,
    `
 ${where('Estero San Francisco  ·  Descarga del 27 nov')}
 <h1>¿Qué papel tuvo<br><em>el deshielo?</em></h1>
 <div class="statements">
 <section><strong>Anglo American</strong><p>Atribuyó la descarga a ajustes de bombeo durante el deshielo.</p></section>
 <section><strong>Planilla de octubre</strong><p>El sistema podía devolver <b>${evidence.caudal} litros por segundo</b> al embalse. Solo se descargaría el excedente.</p></section>
 <section><strong>Fiscalización de la SMA</strong><p>La empresa no demostró ese exceso. La SMA identificó <b>tres roturas</b>.</p></section>
 </div>`,
    'El estero desemboca en el Mapocho',
  )
}
const start = Date.parse('2026-11-27T22:00:00-03:00')
const filed = Date.parse('2026-11-29T18:46:00-03:00')
const total = (filed - start) / 60000
const deadline = 24 * 60
const duration = (n) => Math.floor(n / 60) + ' h ' + (n % 60) + ' min'
function notice() {
  const bars = [
    ['Plazo según la SMA', deadline, '24 h'],
    ['Tiempo hasta el reporte', total, duration(total)],
  ]
  return card(
    5,
    `
 ${where('Cuenca del Mapocho  ·  27 al 29 nov')}
 <h1>El reporte llegó <em>${duration(total - deadline)}</em><br>tarde según la SMA</h1>
 <p class="lead">La planilla daba 24 horas para avisar de fallas súbitas.</p>
 <figure class="rates">${bars
   .map(
     ([
       name,
       n,
       txt,
     ]) => `<div class="row"><div><span>${name}</span><b>${txt}</b></div>
 <div class="track"><i style="width:${(100 * n) / total}%"></i></div></div>`,
   )
   .join('')}</figure>
 <p class="alert">Anglo dice que actualizó a tiempo el aviso del 25. Para la SMA, la descarga del 27 fue otro incidente.</p>`,
    'Reporte a la SMA · N.º 1105842',
  )
}
function manganese() {
  const labels = evidence.minimos.map((k) => `<span>${k}</span>`).join('')
  return card(
    6,
    `
 ${where('Mapocho  ·  Plan de emergencia de 2024')}
 <h1>El <em>manganeso</em> faltaba<br>en la lista mínima</h1>
 <figure class="list">${labels}</figure>
 <p class="lead">Según la SMA, el manganeso dificultó la captación de agua del Mapocho.</p>
 <p class="alert">En diciembre <b>sí se midió</b> en las ${evidence.anexos.length} muestras que revisamos.</p>`,
    'Los Almendros · 9 al 23 dic 2026',
  )
}
function sources() {
  const refs = [
    [
      'archive',
      'Archivos atribuidos a Los Bronces',
      'Planilla 544889 · Filas 57, 67–70<br>Plan 191092 · Págs. 13–15 y 26',
    ],
    [
      'open',
      'Permiso ambiental e informes de la SMA',
      'RCA 3159/2007 · Pág. 128<br>D-310-2026 · Págs. 29, 31, 39–43<br>DFZ-2026-3207-XIII-RCA · Fotos 5 y 15<br>Res. 3291 · Págs. 9 y 11 · CEA, 9–23 dic',
    ],
    [
      'page',
      'Empresa, prensa y querella',
      'Anglo · Respuesta al acta y comunicado del 17<br>CIPER y CDE · 22 dic',
    ],
    ['research', 'Presunto hackeo', 'Meganoticias y NIVEL4 · 23–24 dic'],
  ]
  return card(
    7,
    `
 <h1>Así <em>cruzamos los datos</em></h1>
 <p class="method">Con IA cruzamos fechas y avisos con informes oficiales y la versión de Anglo.</p>
 <figure class="refs">${refs.map(([k, name, desc]) => `<div>${icon(k)}<div><strong>${name}</strong><p>${desc}</p></div></div>`).join('')}</figure>
 <p class="verdict">El CDE acusa una omisión intencional. La investigación sigue abierta.</p>`,
    'Corte al 26 de diciembre de 2026',
  )
}
export const pages = () =>
  [cover, failure, photos, melt, notice, manganese, sources]
    .map((fn) => fn())
    .join('')
