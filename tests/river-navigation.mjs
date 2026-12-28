// En teléfono se cambia de río desde la lista del mapa.
export async function chooseOnMap(page, id) {
  await page.getByRole('link', { name: 'Mapa de ríos de Chile' }).press('Enter')
  await page
    .locator('.atlasDirectory a[data-entry="' + id + '"]')
    .press('Enter')
  await page.waitForURL(
    (url) => url.pathname === (id === 'mapocho' ? '/' : '/rios/' + id),
  )
}
