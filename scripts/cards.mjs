// Solo para regenerar las piezas. El sitio sirve los JPEG sin iniciar Chrome.
import { chromium } from 'playwright'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import photos from '../src/riverPhotos.json' with { type: 'json' }
import regions from '../src/rios/regiones.json' with { type: 'json' }
import rivers from '../src/rios/casos.json' with { type: 'json' }
import cards from '../src/cards.json' with { type: 'json' }
import {
  monitoringSource,
  photoCredit,
  shareDomain,
  socialPath,
} from '../src/share/identity.ts'
import { drawSymbol } from '../src/datos/simbolos.ts'

const base64 = (path) => readFileSync(path).toString('base64')
const folder = 'public' + socialPath
const root = readFileSync('index.html', 'utf8').match(/<html\b[^>]*>/)[0]
const logo = readFileSync('public/gota.svg', 'utf8')
const font = (name) =>
  base64(
    `node_modules/@fontsource-variable/${name}/files/${name}-latin-wght-normal.woff2`,
  )
// COM conserva la referencia en el JPEG sin imprimirla sobre la fotografía.
function creditPhoto(jpeg, photo) {
  const text = Buffer.from(photoCredit(photo))
  const marker = Buffer.from([0xff, 0xfe, 0, 0])
  marker.writeUInt16BE(text.length + 2, 2)
  const start = jpeg[3] === 0xe0 ? 4 + jpeg.readUInt16BE(4) : 2
  return Buffer.concat([
    jpeg.subarray(0, start),
    marker,
    text,
    jpeg.subarray(start),
  ])
}

const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || 'chrome',
})
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
  })
  await page.setContent(`<!doctype html>${root}<meta charset="utf-8">
  <style>
  ${readFileSync('src/themes.css', 'utf8')}
  @font-face {font-family:Display; font-weight:700; src:url(data:font/woff2;base64,${base64('node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff2')})}
  @font-face {font-family:Plex; font-weight:100 700; src:url(data:font/woff2;base64,${font('ibm-plex-sans')})}
  body {margin:0; height:100vh; background:no-repeat center bottom / cover url(data:image/jpeg;base64,${base64('assets/cuenca.jpg')});
    color:var(--ink); font-family:Plex; text-align:center; white-space:nowrap}
  main {height:100%; position:relative; display:grid; justify-items:center; align-content:center;
    background:linear-gradient(transparent 59%, #071511e0 95%)}
  header, footer {position:absolute; width:548px; left:calc(50% - 274px); display:flex; align-items:center}
  header {top:6vh; gap:12px; font:630 37px Plex; letter-spacing:-.028em}
  header svg {width:55px; height:55px; fill:var(--logo-fill); color:var(--logo-ink)}
  header b {margin-left:auto; color:var(--highlight); font:600 28px Plex; letter-spacing:.02em}
  h1 {font:700 104px/1 Display; letter-spacing:-.015em; margin:0}
  footer {bottom:6vh; height:53px; padding-top:11px; border-top:2px solid #ffffff60;
    color:#f7f6f0; font:550 34px/1.2 Plex; letter-spacing:-.023em}
  footer span {flex:none}
  body:not(.cover,.national,.insights) h1 {margin-bottom:21vh}
  .photo, .map, .symbols, .place {display:none}
  .cover .photo {display:block; position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position:center 48%}
  .cover main {background:linear-gradient(#080e12d9, #080e127a 50%, #080e12da); text-shadow:0 2px 18px #0009}
  .cover h1 {text-transform:uppercase}
  .cover .place {display:block; font:550 34px Plex; margin-top:10px}
  .national, .insights {background:var(--paper)}
  .national main, .insights main {background:none}
  .national .map {display:block; position:absolute; right:72px; top:30px; height:90%}
  .national .mark {position:absolute; top:0; left:125px; width:7px; height:100%; background:var(--highlight)}
  .insights .symbols {display:block; margin-bottom:12px}
  .insights h1 {font-size:90px}
  </style><i class="mark"></i><svg class="map" viewBox="0 0 150 630"></svg><img class="photo">
  <main><header>${logo}${shareDomain}<b></b></header>
  <canvas class="symbols" width="1200" height="266"></canvas>
  <h1>Mapocho</h1><div class="place"></div><footer><span></span></footer></main></html>`)
  mkdirSync(folder, { recursive: true })
  // La pestaña y el HTML sin JavaScript también necesitan la marca de la
  // edición. El SVG externo no hereda las variables del documento.
  const icon = await page.evaluate(() => {
    const svg = document.querySelector('header svg')
    const style = getComputedStyle(svg)
    document.documentElement.classList.add('dark')
    const copy = svg.cloneNode(true)
    copy.setAttribute('fill', style.fill)
    copy.setAttribute('color', style.color)
    document.documentElement.classList.remove('dark')
    const light = document.createElementNS(svg.namespaceURI, 'style')
    light.textContent = `@media (prefers-color-scheme: light) { :root { fill: ${style.fill}; color: ${style.color} } }`
    copy.append(light)
    return copy.outerHTML
  })
  writeFileSync(folder + '/gota.svg', icon + '\n')
  await page.addScriptTag({ content: drawSymbol.toString() })
  const sections = {
    mediciones: 'Mediciones',
    cronologia: 'Cronología',
    noticias: 'Noticias',
    fuentes: 'Fuentes',
  }
  for (const river of rivers) {
    const key = 'rios-' + river.id
    for (const [slug, title] of Object.entries(sections))
      cards[key + '-' + slug] = [cards[key][0], title + ' · ' + river.region]
  }
  for (const [id, labels] of Object.entries(cards)) {
    if (process.argv.length > 2 && !process.argv.slice(2).includes(id)) continue
    const river = Object.keys(photos).find((k) =>
      photos[k].stations.includes(id),
    )
    const cover = !!river
    const photo = river && {
      src:
        'data:image/jpeg;base64,' + base64('public/photos/' + river + '.jpg'),
    }
    const insights = id === 'datos-importantes'
    // Mantener todas las palabras dentro del recorte cuadrado central.
    await page.evaluate(
      async ({
        map,
        cover,
        photo,
        station,
        footer,
        insights,
        labels: [title, subtitle],
      }) => {
        document.documentElement.classList.toggle(
          'dark',
          insights || cover || Boolean(map),
        )
        document.body.classList.toggle('insights', insights)
        // La miniatura de un enlace representa la sección completa. No se
        // atribuyen cifras de un hallazgo a las demás cuencas.
        if (insights) {
          const ctx = document.querySelector('.symbols').getContext('2d')
          const styles = getComputedStyle(document.documentElement)
          const token = (name) => styles.getPropertyValue('--' + name).trim()
          const colors = {
            bg: token('paper'),
            ink: token('ink'),
            accent: token('highlight'),
            onAccent: token('on-highlight'),
          }
          for (const [motif, x, size] of [
            ['timer', 275, 188],
            ['file', 600, 250],
            ['tubes', 925, 188],
          ]) {
            ctx.save()
            ctx.translate(x, 133)
            ctx.fillStyle = colors.accent
            ctx.globalAlpha = 0.35
            for (let j = -120; j < 125; j += 10)
              for (let k = -120; k < 125; k += 10)
                if (Math.hypot(j, k) < size / 2) ctx.fillRect(j, k, 3, 3)
            ctx.globalAlpha = 1
            ctx.scale(size / 240, size / 240)
            ctx.translate(-120, -120)
            globalThis.drawSymbol(ctx, motif, colors)
            ctx.restore()
          }
        }
        document.body.classList.toggle('national', Boolean(map))
        const svg = document.querySelector('.map')
        svg.replaceChildren()
        if (map)
          for (const { d, active } of map) {
            const shape = document.createElementNS(
              'http://www.w3.org/2000/svg',
              'path',
            )
            shape.setAttribute('d', d)
            shape.setAttribute('stroke', 'var(--paper)')
            shape.setAttribute(
              'fill',
              active ? 'var(--highlight)' : 'var(--line2)',
            )
            svg.append(shape)
          }
        document.body.classList.toggle('cover', cover)
        if (photo) {
          const img = document.querySelector('.photo')
          img.src = photo.src
          await img.decode()
        }
        document.querySelector('header b').textContent = station || 'CHILE'
        document.querySelector('.place').textContent = station ? subtitle : ''
        await document.fonts.ready
        const header = document.querySelector('header')
        if (header.scrollWidth > header.clientWidth)
          throw Error('La marca excede el recorte cuadrado')
        for (const [selector, text] of [
          ['h1', title],
          ['footer span', footer],
        ]) {
          const el = document.querySelector(selector)
          el.textContent = text
          el.style.fontSize = ''
          const width = el.getBoundingClientRect().width
          if (width > 548)
            el.style.fontSize =
              (parseFloat(getComputedStyle(el).fontSize) * 548) / width + 'px'
          if (el.getBoundingClientRect().width > 552) throw Error(text)
        }
      },
      {
        insights,
        cover,
        labels,
        photo,
        station: cover && id,
        footer: cover ? monitoringSource : labels[1],
        map: id.startsWith('rios')
          ? Object.entries(regions).map(([name, d]) => ({
              d,
              active:
                id === 'rios'
                  ? name === 'Metropolitana' ||
                    rivers.some((r) => r.region === name)
                  : rivers.some(
                      (r) =>
                        (id === 'rios-' + r.id ||
                          id.startsWith('rios-' + r.id + '-')) &&
                        (r.region === name ||
                          (r.id === 'maipo' && name === 'Metropolitana') ||
                          (r.id === 'cruces' && name === 'La Araucanía')),
                    ),
            }))
          : undefined,
      },
    )
    for (const height of [630, 600]) {
      await page.setViewportSize({ width: 1200, height })
      const jpeg = await page.screenshot({
        type: 'jpeg',
        quality: cover ? 88 : 87,
      })
      writeFileSync(
        `${folder}/${id.toLowerCase()}-${height}.jpg`,
        river ? creditPhoto(jpeg, photos[river]) : jpeg,
      )
    }
  }
} finally {
  await browser.close()
}
