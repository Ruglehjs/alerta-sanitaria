import { pages, ficha } from './laminas.mjs'
import { readFile, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const local = (path) => new URL(path, import.meta.url)
const study = JSON.parse(
  await readFile(local('../../../src/explorer/data/maipo-2026-12-20.json')),
)
assert.deepEqual(
  [study.day, study.irrigation, study.unit],
  ['2026-12-20', '0,20', 'mg/L'],
)
const html = `<!doctype html><html lang="es-CL" class="dark"><meta charset="utf-8">
<title>Río Maipo · PUCV y UPLA</title>
<link rel="stylesheet" href="../../../src/themes.css">
<link rel="stylesheet" href="estilo.css">
<body>${pages(study)}</body></html>`
await writeFile(local('carrusel.html'), html)
const browser = await chromium.launch({ channel: 'chrome' })
const names = [
  '01-manganeso',
  '02-cobre',
  '03-fuente',
  '04-medicion',
  '05-proceso',
]
const files = names.map((n) => n + '.png')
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
  assert.equal(await p.locator('article').count(), 5)
  assert.equal(await p.locator('.source').getAttribute('href'), study.figure)
  assert.equal(await p.locator('.shot').getAttribute('href'), ficha)
  assert.equal(await p.locator('.links p a').getAttribute('href'), study.figure)
  assert.deepEqual(
    await p
      .locator('.detail img')
      .evaluateAll((imgs) => imgs.map((img) => img.getAttribute('src'))),
    ['captura-m3.png'],
  )
  assert.equal(
    await p.locator('.shot img').evaluate((img) => img.naturalWidth),
    810,
  )
  assert.equal(await p.locator('ol li').count(), 4)
  assert.equal(
    study.points.flatMap((p) =>
      Object.values(p.results).flatMap((l) => Object.values(l)),
    ).length,
    16,
  )
  assert.equal(study.points.filter((p) => p.matrix === 'captacion').length, 1)
  assert.equal(
    study.points.find((p) => p.site === 'M3').results['LSA-PUCV'].cux,
    '0,764',
  )
  assert.equal(
    study.points.find((p) => p.site === 'M3').results['CEAM-UPLA'].cux,
    '0,098',
  )
  // Figura 2, página 3. M1, M3 y M4 por laboratorio, sin el pozo M2.
  const readings = [
    ['0,509', '0,741', '0,662', '0,970', '1,080', '0,628'],
    ['0,205', '0,764', '0,378', '0,541', '0,098', '0,282'],
  ]
  for (const [i, name] of names.entries()) {
    const slide = p.locator('article').nth(i)
    assert.equal(
      await slide.locator('header span').textContent(),
      i + 1 + ' / 5',
    )
    if (i < 2) {
      assert.deepEqual(await slide.locator('h2').allTextContents(), [
        'PUCV',
        'UPLA',
      ])
      assert.deepEqual(
        await slide.locator('.bar b').allTextContents(),
        readings[i],
      )
      assert.equal(
        await slide.locator('.summary strong').textContent(),
        ['6 de 6', '5 de 6'][i],
      )
      assert.equal(await slide.locator('.key b').textContent(), '0,20 mg/L')
      const plot = await slide.locator('.chart').evaluate((el) => {
        const box = el.getBoundingClientRect()
        const line = el.querySelector('.line')
        const mark = line.getBoundingClientRect()
        const bars = Array.from(el.querySelectorAll('.bar'), (b) => {
          const r = b.querySelector('span').getBoundingClientRect()
          const t = b.querySelector('b').getBoundingClientRect()
          return {
            id: b.dataset.point,
            over: b.classList.contains('over'),
            height: r.height,
            base: r.bottom,
            clear:
              t.bottom < Math.min(r.top, mark.top) &&
              t.top > el.previousElementSibling.getBoundingClientRect().bottom,
          }
        })
        return {
          bars,
          height: box.height,
          base: box.bottom,
          limit: box.bottom - (mark.top + mark.bottom) / 2,
          dashed: getComputedStyle(line).borderTopStyle,
        }
      })
      assert.equal(plot.dashed, 'dashed')
      assert(Math.abs(plot.limit - plot.height / 6) < 0.1)
      for (const [j, b] of plot.bars.entries()) {
        const v = Number(readings[i][j].replace(',', '.'))
        assert.equal(b.id, ['M1', 'M3', 'M4'][j % 3])
        assert.equal(b.over, v > 0.2)
        assert(b.clear)
        assert(Math.abs(b.base - plot.base) < 0.1)
        assert(Math.abs(b.height - (plot.height * v) / 1.2) < 0.1)
      }
    }
    const bounds = await slide.evaluate((el) => {
      const rect = (s) => el.querySelector(s).getBoundingClientRect()
      return {
        gap: rect('footer').top - rect('main').bottom,
        overflow: [
          ...el.querySelectorAll(
            'header,footer,.summary,.key,.bar,h1,h2,li,p,.location',
          ),
        ]
          .filter((t) => t.scrollWidth > t.clientWidth + 1)
          .map((t) => t.className || t.nodeName),
      }
    })
    console.log(name, bounds)
    assert(bounds.gap > 15)
    assert.deepEqual(bounds.overflow, [])
    const png = await slide.screenshot({
      path: fileURLToPath(local(files[i])),
    })
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1080, 1350])
  }
  await p.setViewportSize({ width: 1096, height: 908 })
  await p.setContent(
    '<body style="margin:0;display:flex;justify-content:center;flex-wrap:wrap;gap:8px;background:#414141">' +
      files
        .map(
          (f) => '<img width="360" height="450" src="' + local(f).href + '">',
        )
        .join(''),
  )
  await p.evaluate(() =>
    Promise.all([...document.images].map((i) => i.decode())),
  )
  await p.screenshot({ path: fileURLToPath(local('vista-previa.png')) })
  await p.screenshot({
    path: fileURLToPath(local('vista-4-y-5.png')),
    clip: { x: 184, y: 458, width: 728, height: 450 },
  })
} finally {
  await browser.close()
}
const extras = [
  'descripcion.txt',
  'texto-alternativo.txt',
  'fuentes-y-creditos.txt',
]
const [caption, alt, refs] = await Promise.all(
  extras.map((f) => readFile(local(f), 'utf8')),
)
assert(!/\bgotas?\b/i.test(caption + alt + refs))
assert.doesNotMatch(html + caption + alt + refs, /\bqr\b|escanea/i)
assert(caption.includes(ficha) && refs.includes(ficha))
assert(caption.includes(study.post) && refs.includes(study.figure))
assert.equal(alt.match(/^0[1-5] ·/gm)?.length, 5)
const cwd = fileURLToPath(local('.'))
const archive = 'maipo-5-laminas.zip'
execFileSync('zip', ['-q', '-FS', archive, ...files, ...extras], { cwd })
assert.deepEqual(
  execFileSync('unzip', ['-Z1', archive], { cwd, encoding: 'utf8' })
    .trim()
    .split('\n'),
  [...files, ...extras],
)
