import { lazy, Suspense } from 'react'
import type { RiverRecord } from '@/rios/model'
import type { Metal, Station, Snapshot } from '@/data'
import { Skip } from './Atajo'

export type TerritoryProps = {
  river: string
  title: string
  station: Station
  metal: Metal
  data?: Snapshot
  rivers?: RiverRecord
  search?: string
}

const Journey = lazy(async () => {
  const result = await import('./Journey').catch(() => ({ default: Cover }))
  // Una descarga lenta puede terminar mientras ya se está usando el atajo.
  // Mantener el render inicial hasta que el fundido llegue al gráfico.
  const intro = document.querySelector('.journeyCover[data-leaving]')
  if (intro)
    await Promise.allSettled(intro.getAnimations().map((a) => a.finished))
  return result
})

function Cover({ river, title }: TerritoryProps) {
  const main = river === 'mapocho'
  return (
    <div className="journeyTrack">
      <section className="journeyStage journeyCover">
        <img
          className="geoposter"
          alt=""
          fetchPriority="high"
          src={'/territorio/vistas/' + (main ? 'bronces' : river) + '.webp'}
        />
        <div className="wrap">
          <p className="journeyTitle">
            {main ? 'De Los Bronces al Mapocho' : title}
          </p>
          <Skip>Saltar a datos</Skip>
        </div>
      </section>
    </div>
  )
}

// La portada estática conserva la lectura, el gráfico y la fotografía aunque
// el navegador no pueda descargar el módulo del recorrido interactivo.
export function Territory({
  mounted,
  ...props
}: TerritoryProps & { mounted: boolean }) {
  const cover = <Cover {...props} />
  return mounted ? (
    <Suspense fallback={cover}>
      <Journey {...props} key={props.river} />
    </Suspense>
  ) : (
    cover
  )
}
