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
          Muestras del <time dateTime="2026-12-11">11 dic</time> · Resultado del{' '}
          <time dateTime="2026-12-24">24 dic</time>
        </p>
        <figure>
          <div className="foodMarks" aria-hidden="true">
            {Array.from({ length: 12 }, (_, index) => (
              <span
                key={index}
                style={{ '--delay': index * 24 + 'ms' } as CSSProperties}
              />
            ))}
          </div>
          <figcaption>
            <b>12 muestras de suelo y hortalizas</b>
            <ul>
              <li>1 con más cobre</li>
              <li>11 dentro de rango</li>
            </ul>
          </figcaption>
        </figure>
        <p>
          El 26 de diciembre, el Minsal informó que la restricción se mantiene
          solo en el predio donde una lechuga tenía más cobre de lo esperado.
          Para los demás predios, la medida quedó suspendida.
        </p>
      </div>

      <details className="ex-fold">
        <summary>Qué cultivos abarca la medida</summary>
        <div className="foodScope">
          <div>
            <p>
              El 24 de diciembre, el Minsal pidió suspender la venta de lechugas
              regadas por surcos con agua del Mapocho. El 26 acotó la medida a
              un predio. La restricción no abarca a toda la comuna ni a otros
              cultivos.
            </p>
            <p>
              El 24 de diciembre, el Gobierno anunció que INDAP registraría y
              certificaría la eliminación de esas lechugas en terreno. El 25
              informó que trabajaba con 36 productores que suman 18 hectáreas.
              El balance no confirma que el proceso haya terminado.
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
          El Gobierno ubicó el predio en María Pinto. Los comunicados no
          precisan la concentración de cobre, el lote ni cuántas muestras eran
          de lechuga.
        </p>
        <p>
          El Minsal precisó el 24 de diciembre que las muestras se tomaron el
          11. En el comunicado, la ministra pidió a los agricultores que no
          vendieran las lechugas incluidas en la medida.
        </p>
        <div className="studyLinks">
          <Source href={healthUpdate26}>Minsal · Restricción del 26 dic</Source>
          <Source href={governmentUpdate26}>
            Gobierno · María Pinto, 26 dic
          </Source>
          <Source href={healthUpdate}>
            Minsal · Muestreo y medida preventiva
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
