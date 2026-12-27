// Datos comunes del PNG, la miniatura del enlace y su descripción accesible.
export const shareDomain = 'alertasanitaria.cl'
export const socialPath = '/social/v4'
export const monitoringSource = 'CEA · SMA · MP-016-2026'

export function photoCredit(photo: {
  name: string
  by: string
  url: string
  license: string | null
}) {
  return ['Foto adaptada', photo.name, photo.by, photo.url, photo.license]
    .filter(Boolean)
    .join(' · ')
}
