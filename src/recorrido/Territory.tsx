import { lazy, Suspense } from 'react'
import type { RiverRecord } from '@/rios/model'
import type { Metal, Station, Snapshot } from '@/data'
import { JumpToData, Opening } from './Apertura'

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
  const result = await import('./Journey').catch(() => ({ default: Still }))
  // Una descarga lenta puede terminar mientras ya se está usando el atajo.
  // Mantener el render inicial hasta que el fundido llegue al gráfico.
  const intro = document.querySelector('.journeyCover[data-leaving]')
  if (intro)
    await Promise.allSettled(intro.getAnimations().map((a) => a.finished))
  return result
})

function Still({ river, title }: TerritoryProps) {
  const main = river === 'mapocho'
  return (
    <div className="journeyTrack">
      <section className="journeyStage journeyStill">
        <img
          className="geoposter"
          alt=""
          src={'/territorio/vistas/' + (main ? 'bronces' : river) + '.webp'}
        />
        <div className="wrap">
          <p className="journeyTitle">
            {main ? 'De Los Bronces al Mapocho' : title}
          </p>
          <JumpToData />
        </div>
      </section>
    </div>
  )
}

// Reservar desde el HTML la altura del viaje y el espacio de Compartir.
// Incluso si el módulo tarda en llegar, el atajo queda en su lugar definitivo.
function Cover(props: TerritoryProps) {
  return (
    <>
      <div className="journeyTrack" data-guided={props.river === 'mapocho'}>
        <section className="journeyStage journeyCover" data-opening>
          <Opening />
          <div className="wrap tourLayout">
            <div className="tourTop">
              <div className="tourShortcuts">
                <span className="mapRound" aria-hidden />
                <JumpToData />
              </div>
            </div>
          </div>
        </section>
      </div>
      <noscript>
        <Still {...props} />
      </noscript>
    </>
  )
}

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
