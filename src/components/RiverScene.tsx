import { coverPhotos } from '@/hero'

// El teléfono usa la foto liviana. Se conserva el original para la imagen
// de Compartir y para navegadores que no admiten WebP.
export function Backdrop({
  file,
  cover = false,
}: {
  file: string
  cover?: boolean
}) {
  return (
    <picture className={cover ? 'riverScene' : 'sectionPhoto'} aria-hidden>
      {file === 'mapocho.jpg' && (
        <>
          <source
            type="image/webp"
            media="(max-width: 680px)"
            srcSet="/photos/mapocho-680.webp"
          />
          <source type="image/webp" srcSet="/photos/mapocho.webp" />
        </>
      )}
      {file === 'yerba-loca.jpg' && (
        <source type="image/webp" srcSet="/photos/yerba-loca.webp" />
      )}
      <img
        className={cover ? 'heroBackdrop' : undefined}
        decoding="async"
        fetchPriority={cover ? 'low' : 'auto'}
        src={'/photos/' + file}
        alt=""
        onError={(event) => {
          event.currentTarget.hidden = true
        }}
      />
    </picture>
  )
}

export function RiverScene({ river }: { river: string }) {
  return Object.hasOwn(coverPhotos, river) ? (
    <Backdrop file={river + '.jpg'} cover />
  ) : null
}
