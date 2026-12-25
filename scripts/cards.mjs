// Solo para regenerar las piezas. El sitio sirve los JPEG sin iniciar Chrome.
import { chromium } from 'playwright'
import { mkdirSync, readFileSync } from 'node:fs'
import photos from '../src/riverPhotos.json' with { type: 'json' }
import regions from '../src/rios/regiones.json' with { type: 'json' }
import rivers from '../src/rios/casos.json' with { type: 'json' }
import cards from '../src/cards.json' with { type: 'json' }

const base64 = (path) => readFileSync(path).toString('base64')
const font = (name) =>
  base64(
    `node_modules/@fontsource-variable/${name}/files/${name}-latin-wght-normal.woff2`,
  )
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || 'chrome',
})
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
  await page.setContent(`<!doctype html><html lang="es-CL"><meta charset="utf-8">
  <style>
  @font-face { font-family: Sans; font-weight: 100 900; src: url(data:font/woff2;base64,${font('public-sans')}) }
  @font-face { font-family: Serif; font-weight: 200 900; src: url(data:font/woff2;base64,${font('source-serif-4')}) }
  body { margin:0; height:100vh; background:no-repeat center bottom / cover url(data:image/jpeg;base64,${base64('assets/cuenca.jpg')});
    color:#092f36; font-family:Sans; text-align:center; white-space:nowrap; }
  main { padding-top:10vh; display:grid; justify-items:center; }
  header { display:flex; align-items:center; gap:12px; font-weight:760; font-size:34px; letter-spacing:-1.3px; }
  header img { width:39px; }
  h1 { margin:17px 0 16px; font:740 103px/1.13 Serif; letter-spacing:-.055em; }
  span { font-size:32px; font-weight:550; letter-spacing:-.03em; }
  .photo, small, .cover span { display:none; }
  .cover .photo { display:block; position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position:center 59%; }
  .cover main { position:relative; padding-top:8.6vh; box-sizing:border-box; height:100vh; align-content:start; color:#081f2b;
    background:linear-gradient(#fffaf4fc, #fffaf4f0 16%, #fffaf4d6 27%, #fffaf494 34%, #fffaf417 48%, transparent 58%); }
  .cover header { gap:.22em; font:780 43px/1.14 Serif; letter-spacing:-.045em; }
  .cover header img { width:1.04em; }
  .cover h1 { margin:12px 0 0; font:745 103px/1.06 Serif; letter-spacing:-.044em; }
  .cover small { display:block; position:absolute; bottom:15px; right:21px; font:500 14px/1.3 Sans; color:#ffffffdf; text-shadow:0 1px 3px #000, 0 0 9px #000; }
  @font-face {font-family:Display; font-weight:700; src:url(data:font/woff2;base64,${base64('node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff2')})}
  @font-face {font-family:Plex; font-weight:100 700; src:url(data:font/woff2;base64,${font('ibm-plex-sans')})}
  .station .photo {object-position:center 44%}
  .station main {color:white;background:linear-gradient(180deg,#0c1014c9,#0c10147d 49%,#0c101427 76%,#0c1014a8);align-content:center;padding:0}
  .station h1{font:700 96px/1 Display;letter-spacing:-.016em;text-transform:uppercase}
  .station span{display:block;margin-top:15px;font:600 30px/1.3 Plex;color:#ffdc5c}
  .station header{font:700 33px Display;letter-spacing:.01em;text-transform:uppercase}
  .national {background:#141515;color:#f7f6f0}
  .national header {font-family:Plex;font-weight:500;font-size:29px}
  .national main {box-sizing:border-box;height:100%;padding:0;align-content:center}
  .national h1{font:700 100px/1.05 Display;letter-spacing:-.015em;margin-block:22px}
  .national span {color:#ffdc5c;font:500 34px Plex}
  .national svg {display:block}
  .map {display:none;position:absolute;right:72px;top:30px;height:90%}
  .national .mark {position:absolute;top:0;left:125px;width:7px;height:100%;background:#ffdc5c}
  </style><i class="mark"></i><svg class="map" viewBox="0 0 150 630"></svg><img class="photo" src="data:image/jpeg;base64,${base64('public/photos/mapocho.jpg')}">
  <main><header><img src="data:image/svg+xml;base64,${base64('public/gota.svg')}"><div>Alerta Sanitaria</div></header>
  <small>Deensel · CC BY 2.0</small>
  <h1>Mapocho</h1><span></span></main></html>`)
  await page.evaluate(() => document.querySelector('.photo').decode())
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
      credit: photos[river].credit,
    }
    const folder = cover ? 'public/social/v3' : 'public/social/v2'
    mkdirSync(folder, { recursive: true })
    // Mantener todas las palabras dentro del recorte cuadrado central.
    await page.evaluate(
      async ({ map, cover, photo, station, labels: [title, subtitle] }) => {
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
            shape.setAttribute('stroke', '#141515')
            shape.setAttribute('fill', active ? '#ffdc5c' : '#636965')
            svg.append(shape)
          }
        document.body.classList.toggle('cover', cover)
        document.body.classList.toggle('station', station)
        if (photo) {
          const img = document.querySelector('.photo')
          img.src = photo.src
          await img.decode()
          document.querySelector('small').textContent =
            (station ? 'Foto adaptada · ' : '') + photo.credit
        }
        document.querySelector('header div').textContent =
          cover && !station ? subtitle : 'Alerta Sanitaria'
        await document.fonts.ready
        if (
          document.querySelector('header').getBoundingClientRect().width > 552
        )
          throw Error('La marca excede el recorte cuadrado')
        for (const [selector, text] of [
          ['h1', title],
          ['span', cover && !station ? '' : subtitle],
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
        cover,
        labels,
        photo,
        station: cover && id !== 'RM-LA',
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
      await page.screenshot({
        path: `${folder}/${id.toLowerCase()}-${height}.jpg`,
        quality: cover ? 88 : 87,
      })
    }
  }
} finally {
  await browser.close()
}
