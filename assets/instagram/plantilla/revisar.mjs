import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

// Recibe el localizador de una lámina con sus fuentes e imágenes ya cargadas.
export async function revisarMarco(card, name) {
  const info = await card.evaluate((el) => {
    const find = (selector) => el.querySelector(selector)
    const logo = find('header img[src$="/gota.svg"]')
    const domain = find('header img + b')
    const tag = find('header span')
    const footer = find('footer')
    const body = find('main .intro') ?? find('main')
    if (!logo || !domain || !tag || !footer || !body) return null
    const bounds = el.getBoundingClientRect()
    const icon = logo.getBoundingClientRect()
    const brand = domain.getBoundingClientRect()
    const label = tag.getBoundingClientRect()
    const foot = footer.getBoundingClientRect()
    const font = globalThis.getComputedStyle(domain)
    return {
      size: [bounds.width, bounds.height],
      logo: [icon.width, icon.height, icon.left - bounds.left],
      headerTop: find('header').getBoundingClientRect().top - bounds.top,
      aligned: icon.top + icon.height / 2 === brand.top + brand.height / 2,
      domain: domain.innerText,
      occurrences: el.innerText.match(/alertasanitaria\.cl/gi)?.length,
      type: [font.fontSize, font.fontWeight],
      brandGap: brand.left - icon.right,
      tagGap: label.left - brand.right,
      tag: tag.innerText.trim(),
      right: bounds.right - label.right,
      foot: footer.innerText.trim(),
      sourceLeft:
        footer.firstElementChild?.getBoundingClientRect().left - bounds.left,
      bottom: bounds.bottom - foot.bottom,
      gap: foot.top - body.getBoundingClientRect().bottom,
      overflow: [
        ...el.querySelectorAll(
          'header,footer,h1,h2,p,li,.labels,.key,.bar b,.bar span,strong',
        ),
      ]
        .filter((t) => t.clientWidth > 0 && t.scrollWidth > t.clientWidth + 1)
        .map((t) => t.innerText),
    }
  })
  assert(info, name + ' · Falta el logo, dominio, etiqueta, contenido o pie')
  assert.deepEqual(info.size, [1080, 1350], name)
  // El SVG incluye 4 px de margen óptico a la izquierda.
  assert.deepEqual(info.logo, [70, 70, 58], name)
  assert.equal(info.headerTop, 52, name)
  assert(info.aligned, name + ' · Centra el dominio junto al logo')
  assert.equal(info.domain, 'alertasanitaria.cl', name)
  assert.equal(info.occurrences, 1, name + ' · Dominio único')
  assert.deepEqual(info.type, ['38px', '630'], name)
  assert.equal(info.brandGap, 14, name)
  assert(info.tag && info.tagGap >= 32, name + ' · Revisa la etiqueta')
  assert.equal(info.right, 62, name)
  assert(
    info.foot && !/alertasanitaria\.cl/i.test(info.foot),
    name + ' · Revisa el pie',
  )
  assert.equal(info.bottom, 49, name)
  assert.equal(info.sourceLeft, 62, name)
  assert(info.gap >= 25, name + ' · El contenido invade el pie')
  assert.deepEqual(info.overflow, [], name + ' · Texto fuera del margen')
}

if (import.meta.main) {
  const files = process.argv.slice(2)
  assert(files.length, 'Indica la ruta al carrusel.html de una o más ediciones')
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage({
      offline: true,
      viewport: { width: 1080, height: 1350 },
    })
    for (const path of files) {
      await page.goto(pathToFileURL(path).href)
      await page.evaluate(async () => {
        const doc = globalThis.document
        await doc.fonts.ready
        await Promise.all([...doc.images].map((image) => image.decode()))
      })
      const cards = await page.locator('article').all()
      assert(cards.length, path + ' · Faltan láminas')
      for (const [i, card] of cards.entries())
        await revisarMarco(card, path + ' · ' + (i + 1))
      console.log(path, '·', cards.length, 'láminas verificadas')
    }
  } finally {
    await browser.close()
  }
}
