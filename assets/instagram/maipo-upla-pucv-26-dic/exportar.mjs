import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { execFileSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { crc32 } from 'node:zlib'
import { chromium } from 'playwright'
import { revisarMarco } from '../plantilla/revisar.mjs'
import { pages } from './laminas.mjs'

const file = (name) => new URL(name, import.meta.url)
const study = JSON.parse(
  await readFile(
    file('../../../src/explorer/data/maipo-2026-12-20.json'),
    'utf8',
  ),
)
const { maipo: photo } = JSON.parse(
  await readFile(file('../../../src/rios/paisajes.json'), 'utf8'),
)
assert.equal(photo.by, 'WeHaKa · CC BY-SA 4.0 · 2019')

// Mantener la atribución en los metadatos del PNG sin tapar la foto.
function withPhotoCredit(png) {
  assert.equal(png.subarray(-8, -4).toString('ascii'), 'IEND')
  const data = Buffer.from(
    `tEXtCopyright\0Foto de referencia: ${photo.name}. ${photo.by}. ${photo.url} · ${photo.license} · Adaptación con fundido y texto.`,
    'latin1',
  )
  const chunk = Buffer.alloc(data.length + 8)
  chunk.writeUInt32BE(data.length - 4)
  data.copy(chunk, 4)
  chunk.writeUInt32BE(crc32(data), data.length + 4)
  return Buffer.concat([png.subarray(0, -12), chunk, png.subarray(-12)])
}

function checkMethod(text) {
  assert.match(text, /IA para la minería de datos y el cruce de informes/)
  assert.doesNotMatch(text, /\bIA\b[^.\n]*gráfic[oa]/i)
}

assert.deepEqual(
  [study.day, study.irrigation, study.unit],
  ['2026-12-20', '0,20', 'mg/L'],
)
const files = [
  '01-portada',
  '02-manganeso',
  '03-cobre',
  '04-cobre-en-m3',
  '05-agua-potable',
  '06-origen',
  '07-fuentes-y-ia',
].map((n) => n + '.png')
const html = `<!doctype html><html lang="es-CL" class="dark"><head><meta charset="utf-8">
<title>Río Maipo · PUCV y UPLA · 20 de diciembre de 2026</title>
<link rel="stylesheet" href="../../../src/themes.css">
<link rel="stylesheet" href="estilo.css"></head>
<body>${pages(study, photo)}</body></html>`
await writeFile(file('carrusel.html'), html)

// Transcripción independiente del informe PUCV, página 3, figura 2.
// Cada par corresponde a LSA-PUCV y CEAM-UPLA, en ese orden.
const labels = [
  ['0,509', '0,970', '0,741', '1,080', '0,662', '0,628'],
  ['0,205', '0,541', '0,764', '0,098', '0,378', '0,282'],
]
const browser = await chromium.launch({ channel: 'chrome' })
const problems = []
try {
  const page = await browser.newPage({
    viewport: { width: 1080, height: 1350 },
    offline: true,
  })
  await page.goto(file('carrusel.html').href)
  const fonts = await page.evaluate(async () => {
    const doc = globalThis.document
    await doc.fonts.ready
    await Promise.all([...doc.images].map((i) => i.decode()))
    return [...doc.fonts]
      .filter((f) => f.status === 'loaded')
      .map((f) => f.family)
  })
  assert.deepEqual(fonts.sort(), ['Barlow', 'Barlow', 'Plex'])
  const cards = page.locator('article')
  assert.equal(await cards.count(), files.length)
  const tags = [
    'PUCV y UPLA · Muestreo del 20 dic 2026',
    ...[1, 2, 3, 4, 5].map((n) => 'Hallazgo ' + n + ' de 5'),
    'Fuentes',
  ]
  assert.deepEqual(await cards.locator('header span').allTextContents(), tags)
  for (const [i, name] of files.entries()) {
    const card = cards.nth(i)
    await revisarMarco(card, name)
    const height = await card
      .locator('h1')
      .evaluate((h) => h.getBoundingClientRect().height)
    if (height > (i === 0 ? 282 : i === 5 ? 225 : 123)) problems.push(name)
    if (i === 0) {
      const view = card.locator('.landscape')
      assert.equal(
        await view.getAttribute('src'),
        '../../../public/photos/maipo.jpg',
      )
      assert.equal(
        await view.getAttribute('alt'),
        photo.name + '. Foto de referencia de 2019.',
      )
      assert((await view.evaluate((img) => img.naturalWidth)) >= 1080)
      assert.equal(await card.locator('figcaption').count(), 0)
      assert.doesNotMatch(
        await card.innerText(),
        /WeHaKa|CC BY-SA|Foto de referencia/i,
      )
    } else if (i === 1 || i === 2) {
      const series = i - 1
      assert.equal(await card.locator('.plot .column:empty').count(), 6)
      assert.equal(await card.locator('.plot svg').count(), 0)
      assert.equal(
        await card.locator('footer span').textContent(),
        'PUCV · Fig. 2, pág. 3 · NCh 1333',
      )
      const plot = await card.locator('.plot').evaluate((el) => {
        const rect = el.getBoundingClientRect()
        const line = el.querySelector('.threshold')
        const mark = line.getBoundingClientRect()
        const bars = [...el.querySelectorAll('.bar')].map((b) => {
          const col = b.querySelector('.column').getBoundingClientRect()
          const label = b.querySelector('b')
          const r = label.getBoundingClientRect()
          return {
            site: b.parentNode.dataset.site,
            lab: b.dataset.lab,
            raw: label.textContent,
            over: b.classList.contains('over'),
            height: col.height,
            base: col.bottom,
            clear:
              r.bottom < Math.min(col.top, mark.top) &&
              r.top > el.previousElementSibling.getBoundingClientRect().bottom,
          }
        })
        return {
          height: rect.height,
          base: rect.bottom,
          threshold: rect.bottom - (mark.top + mark.bottom) / 2,
          dashed: globalThis.getComputedStyle(line).borderTopStyle,
          bars,
        }
      })
      assert.equal(plot.dashed, 'dashed')
      assert(Math.abs(plot.threshold - plot.height / 6) < 0.1)
      assert.deepEqual(
        plot.bars.map((b) => b.raw),
        labels[series],
      )
      for (const [j, b] of plot.bars.entries()) {
        const n = Number(b.raw.replace(',', '.'))
        assert.equal(b.site, ['M1', 'M3', 'M4'][Math.floor(j / 2)])
        assert.equal(b.lab, ['LSA-PUCV', 'CEAM-UPLA'][j % 2])
        assert.equal(b.over, n > 0.2)
        assert(Math.abs(b.height - (plot.height * n) / 1.2) < 0.1)
        assert(Math.abs(b.base - plot.base) < 0.1)
        if (!b.clear) problems.push(name + ' ' + b.raw)
      }
      assert.equal(
        await card.locator('.result strong').textContent(),
        (series === 0 ? 6 : 5) + ' de 6',
      )
      assert.equal(await card.locator('.key b').textContent(), '0,20 mg/L')
    } else if (i === 3) {
      assert.deepEqual(await card.locator('.duo strong').allTextContents(), [
        '0,764 mg/L',
        '0,098 mg/L',
      ])
    } else if (i === 6) {
      const content = await card.locator('main').textContent()
      checkMethod(content)
      for (const word of [
        'IA',
        'PUCV',
        'UPLA',
        'DGA',
        'SISS',
        'La Tercera',
        'Figura 2',
        '16 cifras',
        'preliminares',
      ])
        assert(content.includes(word), word)
    }
    const png = await card.screenshot()
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1080, 1350])
    await writeFile(file(name), i === 0 ? withPhotoCredit(png) : png)
  }
  await page.setViewportSize({ width: 1464, height: 908 })
  await page.setContent(
    '<style>body{margin:0;display:grid;grid-template:450px 450px/repeat(4,360px);gap:8px;align-items:center;background:#343635}img:first-child{grid-row:1/3}</style><body>' +
      files
        .map(
          (name) =>
            '<img width="360" height="450" src="' + file(name).href + '">',
        )
        .join(''),
  )
  await page.evaluate(() =>
    Promise.all([...globalThis.document.images].map((i) => i.decode())),
  )
  await writeFile(
    file('vista-previa.png'),
    withPhotoCredit(await page.screenshot()),
  )
} finally {
  await browser.close()
}
assert.deepEqual(problems, [])

// El paquete de publicación no incluye los borradores, el código ni la vista previa.
const extras = [
  'descripcion.txt',
  'texto-alternativo.txt',
  'fuentes-y-creditos.txt',
]
const [caption, alt, refs] = await Promise.all(
  extras.map((name) => readFile(file(name), 'utf8')),
)
assert(Array.from(caption).length <= 2200)
const descriptions = alt.trim().split('\n\n')
assert.deepEqual(
  descriptions.map((d) => d.slice(0, 5)),
  files.map((name) => name.slice(0, 2) + ' · '),
)
assert(descriptions[0].includes('2019') && descriptions[6].includes('IA'))
for (const text of [caption, descriptions[6], refs]) checkMethod(text)
assert.doesNotMatch(refs, /las cruces|el visto/i)
for (const [i, line] of descriptions.slice(1, 3).entries()) {
  for (const raw of labels[i]) assert(line.includes(raw), raw)
}
for (const url of [
  study.report,
  study.post,
  study.figure,
  study.clarification,
  study.dga,
  photo.url,
  photo.license,
]) {
  assert(refs.includes(url))
}
assert(caption.includes(study.report + '#page=3'))
for (const credit of [photo.credit, photo.url, photo.license, 'IA']) {
  assert(caption.includes(credit), credit)
}
assert(
  refs.includes(
    study.points.find((p) => p.site === 'M2').results['LSA-PUCV'].cux,
  ),
)
const cwd = fileURLToPath(file('.'))
const archive = 'maipo-upla-pucv-26-dic.zip'
const zip = execFileSync('zip', ['-q', '-', ...files, ...extras], {
  cwd,
  maxBuffer: 16 * 1024 * 1024,
})
await writeFile(file(archive), zip)
assert.deepEqual(
  execFileSync('unzip', ['-Z1', archive], { cwd, encoding: 'utf8' })
    .trim()
    .split('\n'),
  [...files, ...extras],
)
execFileSync('unzip', ['-tq', archive], { cwd })
console.log(
  archive,
  '· 7 PNG de 1080 × 1350, descripción, textos alternativos y fuentes',
)
