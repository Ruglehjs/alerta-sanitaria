import { chromium } from 'playwright'
import { fileURLToPath } from 'node:url'
import { writeFile, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { names, pages, alternative } from './laminas.mjs'
import evidence from './cotejo.json' with { type: 'json' }
const local = (path) => new URL(path, import.meta.url)
const file = (path) => fileURLToPath(local(path))
// Los porcentajes corresponden al estado de los compromisos, no a muestras.
assert.equal(evidence.registro, '544889')
assert.equal(evidence.fecha, '15-10-2026')
assert.equal(evidence.plan, '191092')
assert.equal(evidence.version, '3.1')
assert.deepEqual(
  evidence.compromisos.map((r) => [r.fila, r.estado, r.porcentaje, r.vencidas]),
  [
    [69, 'Cumple', '90%', 1],
    [70, 'Cumple', '93%', 1],
  ],
)
assert.deepEqual(evidence.minimos, [
  'pH',
  'conductividad eléctrica',
  'sulfatos',
  'hierro',
  'cobre',
])
assert.equal(evidence.anexos.length, 15)
assert.equal(new Set(evidence.anexos.map((r) => r.anexo)).size, 15)
const documents = evidence.anexos.map((r, i) => {
  assert.equal(r.dia, '2026-12-' + String(9 + i).padStart(2, '0'))
  assert.match(
    r.anexo,
    /^https:\/\/snifa\.sma\.gob\.cl\/General\/Descargar\/\d+$/,
  )
  assert.equal(r.filaTotal - r.filaDisuelto, 1)
  return (
    r.dia +
    ' · RM-LA · Manganeso total F' +
    r.filaTotal +
    ' · Manganeso disuelto F' +
    r.filaDisuelto +
    '\n' +
    r.anexo
  )
})
assert.deepEqual(
  [
    evidence.contenciones.fila,
    evidence.contenciones.estado,
    evidence.contenciones.porcentaje,
    evidence.caudal,
    evidence.filasCumpleConVencidas,
  ],
  [57, 'Cumple', '88%', 880, 606],
)
assert.equal(evidence.prevencion.vencidas, 3)
assert.equal(names.length, 7)
const sources =
  (await readFile(local('notas.txt'), 'utf8')).trimEnd() +
  '\n\n' +
  documents.join('\n\n') +
  '\n'
for (const body of [
  sources,
  pages(),
  ...(await Promise.all(
    ['descripcion.txt', 'texto-alternativo.txt'].map((name) =>
      readFile(local(name), 'utf8'),
    ),
  )),
]) {
  assert.doesNotMatch(
    body,
    /\b(?:Colina|Quilapil[uú]n|Yerba Loca|Marchant|undefined|NaN|SF-PMS|SF-AYL)\b/i,
  )
  assert.match(body, /Mapocho/)
  assert.match(body, /rotura/i)
}
await writeFile(local('fuentes.txt'), sources)
await writeFile(
  local('carrusel.html'),
  `<!doctype html><html lang="es-CL" class="dark"><meta charset="utf-8"><title>Los Bronces · Caso Mapocho · Anglo reportó la descarga. ¿Y la rotura?</title>
<link rel="stylesheet" href="../../../src/themes.css"><link rel="stylesheet" href="estilo.css"><body>${pages()}</body></html>`,
)
for (const ref of [
  '#page=41',
  '#page=42',
  '#page=43',
  '#page=45',
  '#page=47',
  '1105842',
  '7.2 a',
  'LB-0014-0309',
  'D-310-2026',
  'Respuesta_SMA_',
  'cde.cl/',
  'chile.angloamerican.com/',
  'nivel4.com/',
  'meganoticias.cl/',
])
  assert(sources.includes(ref), ref)
const caption = await readFile(local('descripcion.txt'), 'utf8')
assert([...caption].length <= 2200)
for (const term of [
  'Anglo sostiene',
  'presunta',
  'no prueban',
  'SMA',
  'CIPER',
  'Mapocho',
  'Consejo de Defensa del Estado',
])
  assert(caption.includes(term), term)
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage({
    viewport: { width: 1080, height: 1350 },
    offline: true,
  })
  await p.goto(local('carrusel.html').href)
  await p.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map((i) => i.decode()))
  })
  const slides = await p.locator('article').all()
  assert.equal(slides.length, names.length)
  async function checkBrand(slide) {
    const text = await slide.innerText()
    assert.doesNotMatch(text, /alerta\s+sanitaria/i)
    assert.equal(text.match(/alertasanitaria\.cl/gi)?.length, 1)
    assert.doesNotMatch(
      await slide.locator('footer').innerText(),
      /alertasanitaria\.cl/i,
    )
    assert.equal(await slide.locator('header img[src$="/gota.svg"]').count(), 1)
    assert.equal(
      await slide.locator('header img + b').innerText(),
      'alertasanitaria.cl',
    )
    const layout = await slide.evaluate((el) => {
      const rect = (selector) =>
        el.querySelector(selector).getBoundingClientRect()
      const bounds = el.getBoundingClientRect()
      const brand = rect('header b')
      const style = getComputedStyle(el.querySelector('header b'))
      return {
        logo: rect('header img').width,
        gap: brand.left - rect('header img').right,
        type: [style.fontFamily, style.fontSize, style.fontWeight],
        matchesInk: style.color === getComputedStyle(el).color,
        room: rect('header span').left - brand.right,
        right: bounds.right - rect('header span').right,
        base: bounds.bottom - rect('footer').bottom,
      }
    })
    assert.equal(layout.logo, 70)
    assert.equal(layout.gap, 14)
    assert.deepEqual(layout.type, ['Plex', '38px', '630'])
    assert(layout.matchesInk && layout.room >= 32)
    assert.equal(layout.right, 62)
    assert.equal(layout.base, 49)
  }
  for (const [i, slide] of slides.entries()) {
    await checkBrand(slide)
    const info = await slide.evaluate((el) => ({
      gap:
        el.querySelector('footer').getBoundingClientRect().top -
        el
          .querySelector('.intro,main:not(:has(.intro))')
          .getBoundingClientRect().bottom,
      overflow: [
        ...el.querySelectorAll(
          'p,h1,footer,header,figure,figure>div,section,.row span,.refs strong,figcaption',
        ),
      ]
        .filter((t) => t.scrollWidth > t.clientWidth + 1)
        .map((t) => t.className || t.nodeName),
      words: el.querySelector('main').innerText.split(/\s+/).length,
    }))
    console.log(names[i], info)
    assert(info.gap >= 32, names[i] + ' invade el pie')
    assert.deepEqual(info.overflow, [])
    assert(
      info.words <= [38, 77, 58, 77, 74, 57, 112][i],
      names[i] + ' demasiado texto',
    )
    const expected = [
      [
        'Mapocho',
        'presunto hackeo',
        'archivos filtrados',
        'Anglo reportó la descarga.',
        '¿Y la rotura?',
      ],
      ['30 nov', '1 dic', '3 dic', 'sin mencionar la rotura', 'Según la SMA'],
      ['15 oct 2026', '«Cumple»', 'bajo el muro', 'Fotos 5 y 15'],
      ['deshielo', '880 litros por segundo', 'tres roturas', 'Mapocho'],
      ['20 h 46 min', '24 h', '44 h 46 min', '1105842', 'Anglo dice'],
      ['manganeso', '15 muestras', ...evidence.minimos],
      [
        '544889',
        '191092',
        'Meganoticias',
        'NIVEL4',
        'CIPER',
        'CDE',
        'D-310-2026',
        'RCA 3159/2007',
        '3291',
        'CEA',
        'IA',
      ],
    ][i]
    const content = (await slide.innerText()).replace(/\s+/g, ' ')
    for (const word of expected)
      assert(content.toLowerCase().includes(word.toLowerCase()), word)
    if (i === 4) {
      const ratios = await slide
        .locator('.track i')
        .evaluateAll((els) =>
          els.map(
            (el) =>
              el.getBoundingClientRect().width /
              el.parentElement.getBoundingClientRect().width,
          ),
        )
      assert.equal(ratios.length, 2)
      assert(ratios.every((v, k) => Math.abs(v - [1440 / 2686, 1][k]) < 0.0001))
    }
    const png = await slide.screenshot({ path: file(names[i] + '.png') })
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1080, 1350])
  }

  async function checkCover(article) {
    const m = await article.evaluate((el) => {
      const rect = (selector) =>
        el.querySelector(selector).getBoundingClientRect()
      const headline = rect('h1')
      const deck = rect('.intro')
      const titleStyle = getComputedStyle(el.querySelector('h1 em'))
      return {
        lines: rect('h1 em').height / parseFloat(titleStyle.lineHeight),
        titleBottom: headline.bottom - el.getBoundingClientRect().top,
        titleTop: headline.top - el.getBoundingClientRect().top,
        deckTop: deck.top - el.getBoundingClientRect().top,
        gap: rect('footer').top - deck.bottom,
        margin: Math.min(
          headline.left,
          1080 - headline.right,
          deck.left,
          1080 - deck.right,
        ),
        deckLines:
          deck.height /
          parseFloat(getComputedStyle(el.querySelector('.intro')).lineHeight),
      }
    })
    assert(
      m.margin >= 50 && m.titleTop >= 135 && m.titleBottom <= 470,
      JSON.stringify(m),
    )
    assert(
      m.gap >= 28 && m.deckTop > 1000 && m.deckLines < 2.1,
      JSON.stringify(m),
    )
    assert(m.lines < 1.1)
  }
  const coverEl = slides[0]
  await checkCover(coverEl)
  const mine = await coverEl.locator('img.mina').evaluate((img) => ({
    name: img.getAttribute('src'),
    native: [img.naturalWidth, img.naturalHeight],
    width: img.getBoundingClientRect().width,
    height: img.getBoundingClientRect().height,
    footerAfter: getComputedStyle(
      img.closest('article').querySelector('footer'),
      '::after',
    ).content,
  }))
  assert.equal(mine.name, 'los-bronces-rajo-nieve.jpg')
  assert.deepEqual(mine.native, [1200, 802])
  assert.equal(mine.width, 1080)
  assert(Math.abs(mine.height - (mine.width * 802) / 1200) < 1)
  assert.equal(mine.footerAfter, 'none')
  assert.doesNotMatch(
    await coverEl.innerText(),
    /ilustración|crédito|fotografía|Chile País Minero/i,
  )
  assert(sources.includes('los-bronces-rajo-nieve.jpeg'))
  await coverEl.evaluate((el, html) => {
    el.outerHTML = html
  }, alternative())
  const photo = p.locator('#portada-foto')
  await photo.locator('.film img').evaluate((img) => img.decode())
  assert.match(await photo.innerText(), /Foto 15 · SMA · 1 dic 2026/)
  await checkBrand(photo)
  await checkCover(photo)
  const pathAlt = file('portada-foto.png')
  const pngAlt = await photo.screenshot({ path: pathAlt })
  assert.deepEqual(
    [pngAlt.readUInt32BE(16), pngAlt.readUInt32BE(20)],
    [1080, 1350],
  )
  const w = 336
  const h = (w * 5) / 4
  await p.setViewportSize({ width: 4 * w + 24, height: 2 * h + 8 })
  await p.setContent(
    '<body style="margin:0;display:grid;grid-template-columns:repeat(4,' +
      w +
      'px);gap:8px;background:#343636">' +
      names
        .map(
          (n, i) =>
            '<img style="' +
            (i === 0 ? 'grid-row:1/3;align-self:center' : '') +
            '" width="' +
            w +
            '" height="' +
            h +
            '" src="' +
            local(n + '.png').href +
            '">',
        )
        .join(''),
  )
  await p.evaluate(() =>
    Promise.all([...document.images].map((i) => i.decode())),
  )
  await p.screenshot({ path: file('vista-previa.png') })
} finally {
  await browser.close()
}
