import {
  RiArrowRightLine as ArrowRight,
  RiBookOpenFill as BookOpen,
} from '@remixicon/react'
import { scopedPath } from '@/navigation'
import type { RiverOption } from '@/rios/model'
import { Source } from '@/components/Source'
import { Button } from '@/components/ui/button'
import { LawGuide, LawPreview } from '@/aportes/LeyAmbiental'
import { isLaw } from '@/aportes/ley'
import { Investigation, InvestigationPreview } from '@/aportes/Investigacion'
import type { Comparisons } from '@/aportes/cotejo'
import { isInvestigation } from '@/aportes/informe'
import { Bibliography, BibliographyPreview } from '@/aportes/Bibliografia'

const article =
  'https://revistas.academia.cl/index.php/esp/article/view/1116/1234'
const agreement =
  'https://www.codelco.com/prontus_codelco/site/docs/20111110/20111110104055/01comunicado_aac_230812.pdf'

export default function Contributions({
  river = { id: 'mapocho', nombre: 'Río Mapocho' },
  path = '/aportes-ciudadanos',
  search,
  findings,
}: {
  findings?: Comparisons
  river?: RiverOption
  path?: string
  search?: string
}) {
  if (isLaw(path, search)) return <LawGuide river={river} search={search} />
  if (isInvestigation(path))
    return <Investigation search={search} facts={findings} />
  const { id } = river
  if (
    (id === 'mapocho' || id === 'maipo') &&
    search &&
    new URLSearchParams(search).get('aporte') === 'bibliografia'
  )
    return <Bibliography river={id} search={search} />
  if (id !== 'mapocho')
    return (
      <>
        <div className="station sectionIntro">
          <div>
            <h2>Aportes ciudadanos · {river.nombre}</h2>
            <p>
              {id === 'maipo'
                ? 'Consulta la bibliografía de la cuenca del Maipo y la guía sobre la ley ambiental.'
                : 'Esta guía se aplica en todo Chile. Puedes enviar un aporte sobre este río con su autor, lugar, fecha y fuente.'}
            </p>
          </div>
          <Button asChild variant="outline">
            <a href={scopedPath(river.id, 'contacto')}>
              Compartir una fuente <ArrowRight />
            </a>
          </Button>
        </div>
        {id === 'maipo' && <BibliographyPreview river={id} />}
        <LawPreview river={river} />
      </>
    )
  return (
    <>
      <div className="station sectionIntro">
        <div>
          <h2>Aportes ciudadanos</h2>
          <p>
            Lecturas de la comunidad sobre Los Bronces, el Mapocho, el Maipo y
            la ley ambiental en Chile.
          </p>
        </div>
        <Button asChild variant="outline">
          <a href="/contacto">
            Compartir una fuente <ArrowRight />
          </a>
        </Button>
      </div>
      <InvestigationPreview />
      <BibliographyPreview river={id} />
      <LawPreview river={river} />
      <article className="contribution" aria-labelledby="conflicto">
        <div>
          <div className="eyebrow">
            <BookOpen size={16} /> Historia de la minería · 2011–2012
          </div>
          <h3 id="conflicto">La disputa por la empresa dueña de Los Bronces</h3>
          <p className="contributor">
            <strong>Javier Zúñiga Tapia</strong> · Historiador y autor del
            artículo
          </p>
          <p>
            En 2011, Codelco anunció que ejercería su opción de compra por el
            49&nbsp;% de Anglo American Sur, propietaria de Los Bronces. Poco
            después, Anglo American vendió un 24,5&nbsp;% a Mitsubishi. La
            disputa sobre cuántas acciones podía comprar la estatal llegó a
            tribunales.
          </p>
          <p>
            Zúñiga examina cómo ambas empresas usaron la prensa para influir en
            el debate público durante el juicio. Sostiene que el acuerdo de 2012
            consolidó el control de Anglo American sobre el yacimiento y limitó
            la participación del Estado chileno en la renta del cobre.
          </p>
          <Button asChild>
            <a href={article} target="_blank" rel="noreferrer">
              Leer el artículo completo
            </a>
          </Button>
          <div className="authorNote">
            <h4>Nota del autor</h4>
            <p>
              Al compartir su artículo, Zúñiga invita a mirar a Anglo American
              como un actor político transnacional y a estudiar las estrategias
              que emplea en Chile para obtener una parte de la renta minera.
            </p>
          </div>
          <div className="publication">
            <cite>
              Una historia del conflicto entre Anglo American y CODELCO:
              recursos y representaciones (2011-2012)
            </cite>
            <p>
              Revista de Geografía Espacios · Vol. 8, n.º 16 · pp. 179–211
              <br />
              Publicado en línea el{' '}
              <time dateTime="2019-02-08">8 de febrero de 2019</time>
            </p>
            <Source href="https://revistas.academia.cl/index.php/esp/article/view/1116">
              Ficha de la revista
            </Source>
          </div>
        </div>
        <aside aria-labelledby="acuerdo">
          <h4 id="acuerdo">El acuerdo de 2012</h4>
          <p>
            El <time dateTime="2012-08-23">23 de agosto de 2012</time>, las
            empresas anunciaron el fin de los juicios y este reparto de la
            propiedad de Anglo American Sur.
          </p>
          <dl>
            <div>
              <dt>Anglo American</dt>
              <dd>50,1&nbsp;%</dd>
            </div>
            <div>
              <dt>Codelco y Mitsui</dt>
              <dd>29,5&nbsp;%</dd>
            </div>
            <div>
              <dt>Mitsubishi</dt>
              <dd>20,4&nbsp;%</dd>
            </div>
          </dl>
          <Source href={agreement}>Comunicado conjunto (PDF)</Source>
        </aside>
      </article>
    </>
  )
}
