import { SectionArt } from '@/components/TopicArt'
import { useEffect, useRef } from 'react'
import { Source } from '@/components/Source'
import { mapocho } from '@/components/MapochoReport'
import { date, ficha, health, hour, sma, standard } from '@/data'
import {
  alertDecree,
  dgaDecember29,
  dgaLab,
  governmentUpdate25,
  governmentUpdate26,
  healthUpdate,
  healthUpdate26,
} from '@/sources'
import dgaReports from '@/explorer/data/dga-2026-12-22.json'
import government from '@/explorer/data/gob-2026-12-24.json'
import irrigation from '../../public/data/riego.json'
import revised from '../../public/data/riego-2026-12-26-c41.json'
import preliminaryDga from '../../public/data/dga-2026-12-28.json'
import morning25 from '../../public/data/riego-2026-12-25-c38.json'
import morning23 from '../../public/data/riego-2026-12-23-c26.json'
import morning22 from '../../public/data/riego-2026-12-22-c24.json'
import './food-study.css'

const minute = irrigation.source.pdf
const agriculture =
  'https://www.camara.cl/verDoc.aspx?prmID=38112&prmTipo=DOCUMENTO_COMISIONDOCUMENTO'
export const studyDocuments = {
  briefing: 'https://www.youtube.com/watch?v=zm6C4p6Rgs4',
  furrows:
    'https://www.indap.gob.cl/sites/default/files/2022-02/manual_pequenas_obras_de_riego.pdf#page=100',
  inta: 'https://inta.uchile.cl/noticias/248792/emergencia-ambiental-inta-y-seremi-de-salud-toman-muestras-de-verduras',
  video: 'https://www.youtube.com/watch?v=zf6Q7lrK7Y4',
  clip: 'https://x.com/hernan_sr/status/2136090511165341971',
  chamber: agriculture + '#page=5',
  crops: agriculture + '#page=2',
  vegetables: morning22.source.pdf + '#page=18',
  campaign: minute + '#page=8',
  channels: minute + '#page=9',
  model: minute + '#page=3',
  annex: sma + '2072100009384',
  spill: dgaReports.find((r) => r.report === '418/26')!.pdf,
  maipo: dgaReports.find((r) => r.report === '423/26')!.pdf,
}

function DecemberEleven() {
  const target = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    function show() {
      if (location.hash === '#once' && target.current) {
        target.current.open = true
        target.current.querySelector('summary')?.focus({ preventScroll: true })
        target.current.scrollIntoView({ block: 'start' })
      }
    }
    show()
    window.addEventListener('hashchange', show)
    return () => window.removeEventListener('hashchange', show)
  }, [])
  return (
    <details className="studyFold" id="once" ref={target}>
      <summary>¿Por qué hay tres cifras el 11 de diciembre?</summary>
      <div className="kicker">11 de diciembre de 2026 · Manganeso</div>
      <h2 id="three-sites">Tres cifras, tres lugares de muestreo</h2>
      <p>
        Los Almendros y San Enrique son dos puntos distintos del río Mapocho. La
        tercera cifra corresponde al agua de un canal de riego.
      </p>
      <div className="studyPanel">
        <div className="studyReading">
          <div>
            <b>Río Mapocho · Muestra puntual</b>
            <h3>Los Almendros · 11:04</h3>
            <p>
              Manganeso total. Certificado 69836-1/2026.0 entregado por la
              empresa a la SMA.
            </p>
            <div className="studyLinks">
              <Source href={studyDocuments.annex}>Anexo del 11 dic</Source>
              <a
                className="link"
                href="/mediciones?periodo=todo&fecha=2026-12-11"
              >
                Ver la toma en el gráfico
              </a>
            </div>
          </div>
          <strong>
            5,07 <small>mg/L</small>
          </strong>
        </div>
        <div className="studyReading">
          <div>
            <b>Captación · Máximo diario</b>
            <h3>San Enrique</h3>
            <p>
              Agua cruda. El gráfico no precisa la hora del máximo ni la
              fracción de manganeso.
            </p>
            <div className="studyLinks">
              <Source href={mapocho.chart}>Aguas Andinas</Source>
              <a
                className="link"
                href="/mediciones?estudio=peak&fecha=2026-12-11"
              >
                Ver máximos diarios
              </a>
            </div>
          </div>
          <strong>
            {government.peak.values['2026-12-11']} <small>mg/L</small>
          </strong>
        </div>
        <div className="studyReading">
          <div>
            <b>Riego · Pendiente de cotejo</b>
            <h3>Canal Mallarauco</h3>
            <p>
              ACHIPIA documenta la campaña de Salud RM. La cifra procede de una
              tabla que mostró el programa <i>Tu Día</i> el 24 de diciembre.
            </p>
            <div className="studyLinks">
              <Source href={studyDocuments.campaign}>ACHIPIA · p. 8</Source>
              <Source href={studyDocuments.video}>
                Tabla televisada · Canal 13
              </Source>
            </div>
          </div>
          <strong>
            1,06 <small>mg/L</small>
          </strong>
        </div>
      </div>

      <h3>¿De dónde sale el 530 %?</h3>
      <p>
        En Mallarauco, 1,06 mg/L dividido por el límite de riego de 0,20 mg/L da{' '}
        <strong>5,3 veces el límite</strong>. Es el 530 % del límite, o un
        <strong> 430 % por encima</strong>.
      </p>
      <table className="studyTable">
        <caption className="sr-only">
          Valores difundidos por Tu Día el 24 de diciembre para Mallarauco y
          exceso calculado sobre cada límite de riego
        </caption>
        <thead>
          <tr>
            <th scope="col">Metal</th>
            <th scope="col">
              En TV
              <br />
              mg/L
            </th>
            <th scope="col">
              Límite de riego
              <br />
              mg/L
            </th>
            <th scope="col">Exceso</th>
          </tr>
        </thead>
        <tbody>
          {[
            ['Manganeso', '1,06', '0,20', '430 %'],
            ['Cobre', '0,47', '0,20', '135 %'],
            ['Hierro', '28,05', '5,00', '461 %'],
          ].map(([metal, shown, limit, excess]) => (
            <tr key={metal}>
              <th scope="row">{metal}</th>
              <td>{shown}</td>
              <td>{limit}</td>
              <td>{excess}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="studyNote">
        Los cálculos se basan en la tabla del programa. Falta comprobar la hora,
        el identificador, la fracción y el método de la muestra del 11. Por eso
        estas cifras quedan fuera de la serie de riego.
      </p>
      <div className="studyLinks">
        <Source href={studyDocuments.clip}>Video en X</Source>
        <Source href={studyDocuments.video}>Canal 13 · Tu Día</Source>
        <Source href={standard}>Norma de riego · NCh 1333</Source>
      </div>

      <div className="studyPanel studyNotice">
        <div className="kicker">Pendiente de verificación documental</div>
        <h3>Mallarauco · 11 y 19 de diciembre</h3>
        <p>
          Agricultura citó ante la Cámara su Minuta 14/2026 del 22 de diciembre
          a las 06:15. Es la hora del documento. La minuta 14 de ACHIPIA lleva
          fecha del 23. El 24 se mostró en televisión una minuta con el número
          15. Falta identificar el original. La minuta 15 de ACHIPIA está
          fechada el 26 y se actualizó el 27.
        </p>
        <p>
          La lámina 5 identifica la Minuta 174 de Salud RM y los informes 2374 a
          2383. Para cotejar las cifras faltan los originales, sus anexos y las
          cadenas de custodia. Las fechas de toma y de emisión por sí solas no
          indican cuándo recibió los resultados cada autoridad.
        </p>
        <div className="studyLinks">
          <Source href={agriculture + '#page=3'}>
            Agricultura · Minuta citada en la lámina 3
          </Source>
          <Source href={studyDocuments.chamber}>Cámara · Lámina 5</Source>
          <Source href={morning23.source.pdf + '#page=1'}>
            ACHIPIA · Minuta 14 del 23
          </Source>
          <Source href={studyDocuments.campaign}>
            ACHIPIA · Campaña en canales
          </Source>
        </div>
      </div>
    </details>
  )
}

export function StudyNotes() {
  return (
    <div className="studyNotes">
      <section aria-labelledby="study-documents">
        <div className="illustratedIntro">
          <SectionArt name="fuentes" />
          <h2 id="study-documents">Fuentes y datos pendientes</h2>
        <p className="studyNote">
          Revisión del {date(mapocho.checkedAt)} a las {hour(mapocho.checkedAt)}{' '}
          h de Chile. El Reporte Mapocho y su gráfico cambian con cada
          actualización.
        </p>
        </div>
        <details className="studyFold">
          <summary>Estudios de agua y alimentos</summary>
          <div className="studyTiles">
            <article>
              <h3>Alimentos · Resultado comunicado</h3>
              <p>
                El 26 de diciembre el Minsal limitó la restricción de venta de
                lechugas a un predio de María Pinto. La muestra se tomó el 11 y
                el resultado se informó el 24. El Minsal no detalló cuántas de
                las 12 muestras eran de lechuga. Se desconoce qué parte de la
                cosecha se analizó y cuánta resultó afectada.
              </p>
              <div className="studyLinks">
                <Source href={healthUpdate26}>Minsal · 26 dic</Source>
                <Source href={governmentUpdate26}>Gobierno · 26 dic</Source>
                <Source href={healthUpdate}>Minsal · 24 dic</Source>
                <Source href={mapocho.balance}>Gobierno · 24 dic</Source>
                <Source href={governmentUpdate25}>
                  Seguimiento del 25 dic
                </Source>
                <Source href={studyDocuments.briefing}>Vocería</Source>
                <Source href={studyDocuments.crops}>
                  Agricultura · Superficie, lámina 2
                </Source>
                <Source href={studyDocuments.vegetables}>
                  ACHIPIA · Hortalizas, pp. 18 a 21
                </Source>
                <Source href={studyDocuments.model}>Modelo de cadmio</Source>
                <Source href={studyDocuments.inta}>Estudio del INTA</Source>
                <a className="link" href="/alimentos?tab=alimentos">
                  Alcance de la medida
                </a>
              </div>
            </article>
            <article>
              <h3>Río Mapocho · Dos puntos de control</h3>
              <p>
                Los Almendros usa certificados del expediente de la SMA. En San
                Enrique mostramos en escala lineal los máximos rotulados por
                Aguas Andinas. El del 24 solo incluye datos hasta las 12:00. El
                gráfico del 26 muestra 1,6 mg/L para el 22. Falta confirmar si
                corresponde al máximo de ese día. El gráfico del 27 distingue
                las lecturas puntuales desde el 23. La última es de{' '}
                {mapocho.reading} mg/L a las {mapocho.time} h del{' '}
                {date(mapocho.day, false)}, según {mapocho.provider}.
              </p>
              <div className="studyLinks">
                <Source href={ficha}>SMA · Ficha 536</Source>
                <Source href={studyDocuments.annex}>Anexo del 11 dic</Source>
                <Source href={mapocho.chart}>Gráfico del 24 dic</Source>
                <Source href={mapocho.figure}>Gráfico del 25 dic</Source>
                <Source href={mapocho.figure29}>Gráfico del 29 dic</Source>
                <Source href={mapocho.figure28}>Gráfico del 28 dic</Source>
                <Source href={mapocho.figure27}>Gráfico del 27 dic</Source>
                <Source href={mapocho.balance27}>Hora de la toma del 27</Source>
                <Source href={mapocho.figure26}>Gráfico del 26 dic</Source>
                <Source href={governmentUpdate26}>
                  Hora de la toma del 26
                </Source>
                <Source href={mapocho.url}>Reporte Mapocho</Source>
                <a className="link" href="/mediciones?estudio=peak">
                  Máximos diarios
                </a>
                <a className="link" href="/mediciones?estudio=siss">
                  Lecturas puntuales
                </a>
              </div>
            </article>
            <article>
              <h3>DGA · Seguimiento del derrame y control de la norma</h3>
              <p>
                En Los Almendros, la DGA midió 1,370 mg/L de manganeso total
                el 22 de diciembre a las 14:28 h. Supera los 0,20 mg/L de
                referencia para riego. Es una muestra del río. El informe
                439/26 es preliminar.
              </p>
              <p>
                Los seis informes nuevos del índice consultado el 29 reúnen 18
                muestras del 18, 21 y 22. Se conservan las cinco del 19 en la
                cuenca del Mapocho y las dos del 20 en el Maipo.
              </p>
              <p>
                El informe 418/26 contiene siete muestras del 15 de diciembre
                para el seguimiento del derrame. El 423/26 registra la toma del
                17 en Los Almendros para el seguimiento de la norma secundaria
                del Maipo. La DGA emitió ambos el 22. El gráfico usa la fecha de
                toma.
              </p>
              <div className="studyLinks">
                {[...dgaDecember29, ...preliminaryDga.reports].map((r) => (
                  <Source key={r.report} href={r.pdf}>
                    Informe {r.report}
                  </Source>
                ))}
                <a
                  className="link"
                  href="/mediciones?estudio=dga&punto=RM-LA&parametro=mn&fecha=2026-12-22&hora=14%3A28"
                >
                  Ver la toma del 22 en Los Almendros
                </a>
                <Source href={studyDocuments.spill}>Informe 418/26</Source>
                <Source href={studyDocuments.maipo}>Informe 423/26</Source>
                <Source href={dgaLab}>Laboratorio Ambiental DGA</Source>
                <a
                  className="link"
                  href="/mediciones?vista=comparar&con=nsca&otro=RM-LA&fecha=2026-12-17"
                >
                  Comparar las dos tomas del 17
                </a>
              </div>
            </article>
            <article>
              <h3>Agua de riego · Bocatomas y canales</h3>
              <p>
                La minuta 15 de ACHIPIA distingue la bocatoma de Las Mercedes de
                la toma dentro del canal. La revisión del 27 completa la tarde
                del 25 y añade las dos rondas del 26. Falta el detalle por
                muestra de ANAM. Gob.cl difundió cifras preliminares del 22 y
                23.
              </p>
              <div className="studyLinks">
                <Source href={revised.source.pdf + '#page=9'}>
                  ACHIPIA · Minuta 15 revisada
                </Source>
                <Source href={morning25.source.pdf + '#page=8'}>
                  ACHIPIA · Minuta 15
                </Source>
                <Source href={studyDocuments.channels}>ACHIPIA · Tablas</Source>
                <Source href={mapocho.url}>ANAM y DGA</Source>
                <Source href={standard}>NCh 1333</Source>
                <Source href={healthUpdate}>Autorización</Source>
                <Source href={governmentUpdate25}>Mallarauco</Source>
                <Source href={governmentUpdate26}>Las 19 bocatomas</Source>
                <a className="link" href="/mediciones?estudio=anam">
                  Mediciones de riego
                </a>
              </div>
            </article>
          </div>
        </details>
        <details className="studyFold">
          <summary>Alerta sanitaria en la Región Metropolitana</summary>
          <p>
            El Minsal anunció la alerta el 19 de diciembre. El Decreto 100,
            fechado ese día, se publicó el 22. Desde la publicación rige un
            plazo de 45 días para toda la región. Según las condiciones
            sanitarias, se puede poner término a la alerta antes o prorrogarla.
            El Gobierno confirmó que seguía vigente el 25 de diciembre.
          </p>
          <div className="studyLinks">
            <Source href={health}>Minsal · Anuncio del 19 dic</Source>
            <Source href={alertDecree}>Decreto 100 · Arts. 1 y 8</Source>
            <Source href={governmentUpdate25}>Gobierno · 25 dic</Source>
          </div>
        </details>
      </section>
      <DecemberEleven />
    </div>
  )
}
