import landscapes from './paisajes.json'

export function PhotoCredits({ river }: { river?: string }) {
  return (
    <>
      <p>
        Las fotos muestran el río o su entorno. No identifican el punto ni la
        fecha de la muestra. El encuadre y las imágenes para compartir conservan
        la licencia de la foto.
      </p>
      {Object.entries(landscapes)
        .filter(([id]) => !river || id === river)
        .map(([id, p]) => (
          <p key={id}>
            <a className="link" href={p.url}>
              {p.name}
            </a>
            {' · '}
            <a className="link" href={p.license}>
              {p.by}
            </a>
          </p>
        ))}
    </>
  )
}
