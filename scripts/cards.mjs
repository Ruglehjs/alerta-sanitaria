// Solo para regenerar las piezas. El sitio sirve los JPEG sin iniciar Chrome.
import { chromium } from 'playwright'
import { mkdirSync, readFileSync } from 'node:fs'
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
  </style><img class="photo" src="data:image/jpeg;base64,${base64('public/photos/mapocho.jpg')}">
  <main><header><img src="data:image/svg+xml;base64,${base64('public/gota.svg')}"><div>Alerta Sanitaria</div></header>
  <small>Deensel · CC BY 2.0</small>
  <h1>Mapocho</h1><span></span></main></html>`)
  await page.evaluate(() => document.querySelector('.photo').decode())
  for (const [id, labels] of Object.entries(cards)) {
    const cover = id === 'RM-LA'
    const folder = cover ? 'public/social/v3' : 'public/social/v2'
    mkdirSync(folder, { recursive: true })
    // Mantener todas las palabras dentro del recorte cuadrado central.
    await page.evaluate(
      async ({ cover, labels: [title, subtitle] }) => {
        document.body.classList.toggle('cover', cover)
        document.querySelector('header div').textContent = cover
          ? subtitle
          : 'Alerta Sanitaria'
        await document.fonts.ready
        if (
          document.querySelector('header').getBoundingClientRect().width > 552
        )
          throw Error('La marca excede el recorte cuadrado')
        for (const [selector, text] of [
          ['h1', title],
          ['span', cover ? '' : subtitle],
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
      { cover, labels },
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
