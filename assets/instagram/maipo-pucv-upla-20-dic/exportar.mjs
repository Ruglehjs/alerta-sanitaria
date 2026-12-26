import { grafico, asNumber } from '../plantilla-mediciones/grafico.mjs'
import { siguientes } from './siguientes.mjs'
import { readFile, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const local = (path) => new URL(path, import.meta.url)
const source = JSON.parse(
  await readFile(local('../../../src/explorer/data/maipo-2026-12-20.json')),
)

const limit = asNumber(source.irrigation)
const max = 1.2
const river = source.points.filter((p) => p.matrix === 'rio')
const well = source.points.filter((p) => p.matrix === 'captacion')
const labs = ['LSA-PUCV', 'CEAM-UPLA']
const metals = [
  {
    key: 'mnx',
    expectedAbove: 6,
    metal: 'Manganeso',
    symbol: 'Mn',
    z: 25,
    pic: 'elementos/manganese-4.jpg',
    color: '#ffda60',
  },
  {
    key: 'cux',
    expectedAbove: 5,
    metal: 'Cobre',
    symbol: 'Cu',
    z: 29,
    pic: 'cobre-cristales.jpg',
    color: '#ff9268',
  },
]
assert.deepEqual(
  [source.day, source.published, limit, source.unit],
  ['2026-12-20', '2026-12-24', 0.2, 'mg/L'],
)
assert.equal(river.length, 3)
assert.equal(well.length, 1)
assert.equal(
  asNumber(river.find((p) => p.site === 'M3').results['CEAM-UPLA'].mnx) / limit,
  5.4,
)
const layout = {
  river,
  well,
  labs,
  limit,
  max,
  location: 'Provincia de San Antonio',
  date: '20 dic 2026',
  status: 'RESULTADOS PRELIMINARES',
  header: 'en el Maipo',
  riverName: 'Río',
  wellName: 'Pozo de Cuncumén',
  wellContext: 'Antes del tratamiento',
  reference: 'Límite de riego',
  unit: source.unit,
  limitText: source.irrigation,
  sourceLabel: 'PUCV · Fig. 2 · NCh 1333',
  footnote: 'El estudio no evalúa el agua potable.',
}
const html =
  '<!doctype html><html lang="es-CL" class="dark"><meta charset="utf-8"><title>Río Maipo · PUCV y UPLA</title><link rel="stylesheet" href="../../../src/themes.css"><link rel="stylesheet" href="../plantilla-mediciones/mediciones.css"><link rel="stylesheet" href="siguientes.css"><link rel="stylesheet" href="../plantilla-mediciones/fuente.css"><body>' +
  metals.map((m, i) => grafico(m, i, layout)).join('') +
  siguientes(source, layout.date, labs) +
  '</body></html>'
await writeFile(local('carrusel.html'), html)
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage({
    viewport: { width: 1080, height: 1350 },
    deviceScaleFactor: 1,
    offline: true,
  })
  await p.goto(local('carrusel.html').href)
  await p.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map((im) => im.decode()))
  })
  const slides = await p.locator('article').all()
  assert.equal(slides.length, 4)
  assert.equal(await p.locator('.cta,.phone,.qr').count(), 0)
  const files = []
  for (const slide of slides) {
    const id = await slide.getAttribute('id')
    assert(id.startsWith('0' + (files.length + 1) + '-'))
    files.push(id + '.png')
    if (await slide.evaluate((el) => el.classList.contains('story'))) {
      await saveStory(slide, id)
      continue
    }
    const rows = await slide.locator('.row').evaluateAll((nodes) =>
      nodes.map((row) => {
        const { width } = row.querySelector('.track').getBoundingClientRect()
        return {
          site: row.closest('.pair').querySelector('strong').innerText,
          lab: row.querySelector('.lab').textContent,
          value: row.querySelector('.value').innerText,
          verdict: row.querySelector('.verdict').getAttribute('aria-label'),
          tone: getComputedStyle(row.querySelector('.verdict')).color,
          bar: getComputedStyle(row.querySelector('.bar')).backgroundColor,
          hatched: !!row.querySelector('.bound'),
          length:
            row.querySelector('.bar').getBoundingClientRect().width / width,
        }
      }),
    )
    const metal = metals.find((m) => id.endsWith(m.metal.toLowerCase()))
    assert.equal(rows.length, 8)
    for (const row of rows) {
      const point = source.points.find((p) => p.site === row.site)
      const lab = labs.find((name) => name.endsWith('-' + row.lab))
      assert.equal(row.value, point.results[lab][metal.key])
      assert.equal(row.hatched, row.value.startsWith('<'))
      assert.equal(
        row.verdict,
        asNumber(row.value) > limit ? 'No cumple' : 'Cumple',
      )
      assert.equal(
        row.tone,
        asNumber(row.value) > limit ? 'rgb(255, 82, 82)' : 'rgb(70, 225, 144)',
      )
      if (!row.hatched) assert.equal(row.bar, row.tone)
      assert(Math.abs(row.length - asNumber(row.value) / max) < 0.0001)
    }
    assert(
      await slide.evaluate((s) => {
        const box = (selector) =>
          s.querySelector(selector).getBoundingClientRect()
        return (
          box('.scope').bottom + 12 < box('footer').top &&
          box('footer').bottom < s.getBoundingClientRect().bottom - 20 &&
          box('footer span').y === box('footer b').y &&
          box('footer span').left === box('footer').left &&
          box('footer b').right === box('footer').right &&
          !s.innerText.includes('images-of-elements') &&
          [...s.querySelectorAll('.head:not(.well) span')]
            .map((el) => el.innerText)
            .join('/') === 'PUCV/UPLA' &&
          [
            ...s.querySelectorAll(
              '.row,.head,.lead,.mast,footer,.date,.scope,.reference',
            ),
          ].every((el) => el.scrollWidth <= el.clientWidth)
        )
      }),
    )
    console.log(id, '8 resultados y longitudes correctos')
    await save(slide, id)
  }
  const extras = [
    'descripcion.txt',
    'texto-alternativo.txt',
    'fuentes-y-creditos.txt',
  ]
  const [caption, alt, refs] = await Promise.all(
    extras.map((file) => readFile(local(file), 'utf8')),
  )
  assert.equal(alt.match(/^0[1-9] ·/gm)?.length, files.length)
  assert(caption.includes(source.post) && refs.includes(source.figure))
  assert(
    !/escanea|link en la bio|visita nuestra|explora el maipo|código qr/i.test(
      caption + alt + refs,
    ),
  )
  const archive = 'maipo-pucv-upla-4-laminas.zip'
  const cwd = fileURLToPath(local('.'))
  execFileSync('zip', ['-q', '-FS', archive, ...files, ...extras], { cwd })
  const entries = execFileSync('unzip', ['-Z1', archive], {
    cwd,
    encoding: 'utf8',
  })
    .trim()
    .split('\n')
  assert.deepEqual(entries, [...files, ...extras])
  console.log(archive, 'verificado')
} finally {
  await browser.close()
}

async function saveStory(slide, id) {
  const result = await slide.evaluate((el) => {
    const rect = (q) => el.querySelector(q).getBoundingClientRect()
    return {
      footer: rect('footer span').y === rect('footer b').y,
      bottom: rect('.method, .mapConclusion').bottom + 15 < rect('footer').top,
      over: [
        ...el.querySelectorAll(
          'h1,.mast,footer,.date,.mapConclusion,.transcript,.source-name,.method,.example-line',
        ),
      ]
        .filter((t) => t.scrollWidth > t.clientWidth)
        .map((t) => t.className || t.nodeName),
      title: rect('h1').height,
    }
  })
  console.log(id, result)
  assert(result.footer && result.bottom)
  assert.deepEqual(result.over, [])
  if (id.startsWith('04-')) {
    assert.equal(
      await slide.locator('.document').getAttribute('href'),
      source.figure,
    )
    const point = source.points.find((p) => p.site === 'M3')
    assert.deepEqual(
      await slide.locator('.transcript div').allTextContents(),
      labs.map((lab) => point.results[lab].cux + ' ' + source.unit),
    )
    assert.equal(
      await slide.locator('.original-limit b').textContent(),
      source.irrigation + ' ' + source.unit,
    )
    assert.equal(
      await slide.locator('.method b').last().textContent(),
      source.points.length * metals.length * labs.length + ' cifras',
    )
  }
  await save(slide, id)
}

// El cierre puede iterarse sin sobrescribir imágenes ya aprobadas.
async function save(slide, id) {
  const target = local(id + '.png')
  const approved = JSON.parse(await readFile(local('aprobadas.json'), 'utf-8'))
  const fixed = approved[id] && !process.argv.includes('--regenerar-todas')
  const png = fixed ? await readFile(target) : await slide.screenshot()
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1080, 1350])
  if (fixed)
    assert.equal(createHash('sha256').update(png).digest('hex'), approved[id])
  else await writeFile(target, png)
}
