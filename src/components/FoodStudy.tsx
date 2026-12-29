import type { CSSProperties } from 'react'
import { Source } from '@/components/Source'
import { mapocho } from '@/components/MapochoReport'
import { studyDocuments } from '@/components/StudyNotes'
import {
  governmentUpdate25,
  governmentUpdate26,
  healthUpdate,
  healthUpdate26,
} from '@/sources'
import './food-study.css'

function Furrows() {
  return (
    <figure className="foodFurrows">
      <img
        src="/photos/lechugas.webp"
        alt="Agua en dos surcos a los lados de una hilera de lechugas en Yuma, Estados Unidos"
        width={960}
        height={685}
        loading="lazy"
      />
      <figcaption>
        <a href={studyDocuments.furrows} target="_blank" rel="noreferrer">
          En el riego por surcos, el agua corre entre las hileras de plantas.
        </a>
      </figcaption>
    </figure>
  )
}

export function FoodStudy() {
  return (
    <article className="foodStudy">
      <div className="foodBalance">
        <h2>
          La restricción de venta de lechugas sigue en{' '}
          <em>un predio de María Pinto</em>
        </h2>
        <p className="foodDate">
          Minsal · <time dateTime="2026-12-26">26 dic 2026</time>
          <br />
          Muestras del <time dateTime="2026-12-11">11 dic</time> · Anuncio del{' '}
          <time dateTime="2026-12-24">24 dic</time>
        </p>
        <figure>
          <div className="foodMarks" aria-hidden="true">
            {Array.from({ length: 12 }, (_, index) => (
              <span
                key={index}
                data-level={index === 0 ? 'high' : undefined}
                style={{ '--delay': index * 24 + 'ms' } as CSSProperties}
              />
            ))}
          </div>
          <figcaption>
            <b>12 muestras de suelo y hortalizas</b>
            <ul>
              <li data-level="high">
                1 de lechuga con más cobre de lo esperado
              </li>
              <li>11 dentro de rango</li>
            </ul>
          </figcaption>
        </figure>
        <p>
          <strong>
            No se sabe qué parte de la cosecha se analizó ni cuánta resultó
            afectada.
          </strong>{' '}
          El Minsal no precisó cuántas muestras eran de lechuga.
        </p>
        <p>
          El mapa de Agricultura muestra <b>5.063 hectáreas de hortalizas</b>.
          No indica dónde se regó ni dónde hubo daños.
        </p>
      </div>

      <details className="ex-fold">
        <summary>Alcance del muestreo</summary>
        <p>
          Cada marca del gráfico representa una de las 12 muestras que el Minsal
          informó el 24 de diciembre. El comunicado no indica cuántos kilos se
          analizaron ni cómo se eligieron los predios. El resultado de una
          lechuga no permite calcular el porcentaje de verduras con más cobre de
          lo esperado.
        </p>
        <p>
          En su informe del 23 de diciembre, ACHIPIA describió 12 muestras de
          hortalizas de 8 predios, tomadas los días 10 y 11.{' '}
          <b>Tres eran de lechuga.</b> Sin los códigos de las muestras del
          Minsal, no se puede confirmar si son las mismas.
        </p>
        <p>
          El 22 de diciembre, Agricultura identificó 5.063 hectáreas de
          hortalizas en la zona de riego de 19 bocatomas del Mapocho. El balance
          del Gobierno del 24 menciona <b>142 hectáreas de hortalizas</b> en el
          seguimiento a la pequeña agricultura. Ninguna de estas cifras indica
          cuántas hectáreas se muestrearon.
        </p>
        <div className="studyLinks">
          <Source href={healthUpdate}>Minsal · Muestreo del 11 dic</Source>
          <Source href={studyDocuments.vegetables}>
            ACHIPIA · Minuta 13, pp. 18 a 21
          </Source>
          <Source href={studyDocuments.crops}>
            Agricultura · Superficie, lámina 2
          </Source>
          <Source href={mapocho.balance}>Gobierno · Pequeña agricultura</Source>
        </div>
      </details>

      <details className="ex-fold">
        <summary>Qué cultivos abarca la medida</summary>
        <div className="foodScope">
          <div>
            <p>
              El{' '}
              <Source href={mapocho.balance27}>
                balance del 27 de diciembre
              </Source>{' '}
              aclaró que las cerca de 800 lechugas del predio de María Pinto se
              destinaban al consumo familiar. No se vendían. Esa cifra describe
              el cultivo. El balance no informó el resultado de la
              contramuestra.
            </p>
            <p>
              El 26 de diciembre, el Minsal informó que la restricción seguía
              solo en el predio de María Pinto donde se tomó la muestra de
              lechuga. Para los demás predios, la medida quedó suspendida.
              Seguía pendiente el resultado de la contramuestra.
            </p>
            <p>
              El 25, Agricultura identificó a 36 productores de lechugas con 18
              hectáreas en total. Estas cifras describen el alcance de la medida
              preventiva. No indican cuántos predios se analizaron.
            </p>
            <p>
              El 24, el Minsal pidió suspender la venta de lechugas regadas por
              surcos con agua del Mapocho. La medida no abarcaba otros cultivos.
              El Gobierno anunció que INDAP certificaría la eliminación de esas
              lechugas. El balance del 25 no confirma que el proceso terminara.
            </p>
          </div>
          <Furrows />
        </div>
      </details>

      <details className="ex-fold">
        <summary>Evaluación de riesgo y fuentes</summary>
        <p>
          En el balance del 24, el Gobierno informó que ACHIPIA calificó como
          «insignificante» el riesgo de consumir lechuga con la cantidad de
          cobre detectada. Es el nivel más bajo de su escala. Las otras 11
          muestras estaban dentro de los rangos del Reglamento Sanitario de los
          Alimentos.
        </p>
        <p>
          Se desconoce si el resultado se relaciona con el riego o con el suelo.
          Los comunicados no precisan la concentración de cobre ni el lote de la
          lechuga de María Pinto.
        </p>
        <div className="studyLinks">
          <Source href={healthUpdate26}>Minsal · Restricción del 26 dic</Source>
          <Source href={governmentUpdate26}>
            Gobierno · María Pinto, 26 dic
          </Source>
          <Source href={mapocho.balance}>Gobierno · 24 dic</Source>
          <Source href={governmentUpdate25}>Gobierno · 25 dic</Source>
          <Source href={studyDocuments.briefing}>Vocería oficial</Source>
        </div>
      </details>

      <details className="ex-fold">
        <summary>Otros estudios de alimentos</summary>
        <div className="foodStudies">
          <div>
            <h3>Cadmio en lechuga · 22 dic</h3>
            <p>
              ACHIPIA estimó la exposición al cadmio con un modelo que calcula
              la concentración en lechuga a partir de datos del agua de riego.
            </p>
            <Source href={studyDocuments.model}>
              ACHIPIA · Minuta 12, p. 3
            </Source>
          </div>
          <div>
            <h3>Hortalizas y suelos en Curacaví · 21 dic</h3>
            <p>
              El INTA y la Seremi de Salud RM empezaron a tomar muestras de
              hojas, raíces y suelos. El anuncio de esa campaña no incluye
              resultados.
            </p>
            <Source href={studyDocuments.inta}>
              Universidad de Chile · INTA
            </Source>
          </div>
        </div>
      </details>
    </article>
  )
}
