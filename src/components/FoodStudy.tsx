import { RiArrowRightLine } from '@remixicon/react'
import { Source } from '@/components/Source'
import { mapocho } from '@/components/MapochoReport'
import { studyDocuments } from '@/components/StudyNotes'
import './food-study.css'

function Furrows() {
  return (
    <figure className="foodFurrows">
      <svg
        viewBox="0 0 274 151"
        role="img"
        aria-label="Tres hileras de lechugas con dos surcos de agua entre ellas"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="surcos-suelo" x2="0.1" y2="1">
            <stop stopColor="#9a7249" />
            <stop offset="1" stopColor="#795033" />
          </linearGradient>
          <linearGradient id="surcos-surco" x2="0.45" y2="1">
            <stop stopColor="#307ea6" />
            <stop offset="1" stopColor="#72ceec" />
          </linearGradient>
          <linearGradient id="surcos-hoja" x1=".5" y1="0" x2=".1" y2="1">
            <stop stopColor="#caf18e" />
            <stop offset="1" stopColor="#56a953" />
          </linearGradient>
          <pattern
            id="surcos-tierra"
            width="22"
            height="18"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M2 3l3 1m9 7 2-1M7 15h1"
              stroke="#f1ce8c"
              strokeWidth="1.6"
              opacity=".5"
            />
            <path
              d="m11 5 3-1m3 12 3-1M2 8l2 1"
              stroke="#402e25"
              strokeWidth="1.5"
              opacity=".5"
            />
          </pattern>
          <g
            id="surcos-lechuga"
            stroke="#336537"
            strokeWidth=".85"
            strokeLinejoin="round"
          >
            <ellipse
              cx="-1"
              cy="1"
              rx="14"
              ry="4.2"
              fill="#2e211b"
              opacity=".39"
              stroke="none"
            />
            <path
              fill="#63a84c"
              d="M0 0C-5 0-10-1-14-5Q-19-9-14-10C-15-15-11-16-9-14Q-8-20-4-17Q-2-22 3-18C7-21 10-18 10-15Q16-16 14-12Q20-10 15-6Q13 1 0 0Z"
            />
            <path
              fill="url(#surcos-hoja)"
              d="M-1 0Q-12-7-9-13C-14-19-7-20-6-19Q-6-24 0-21Q6-24 7-18Q11-17 9-13Q10-6-1 0Z"
            />
            <path
              d="M-1-15Q2-8-1-1M-4-13L0-10L4-15"
              fill="none"
              stroke="#e6f5ac"
            />
            <path
              fill="#83cb62"
              d="M1 1Q-10 1-13-4Q-18-5-15-9Q-17-13-12-12Q-10-16-7-12Q-4-12-4-9Q1-6 1 1Z"
            />
            <path
              fill="url(#surcos-hoja)"
              d="M-1 0Q1-10 6-11Q5-16 10-14Q13-17 15-12Q19-9 15-7Q15-2 11-3Q7 1-1 0Z"
            />
            <path
              fill="none"
              stroke="#e0f2a4"
              d="M0 0Q-4-6-12-9M-7-6L-8-10M-6-5H-11M0 0L11-10M6-6L8-11M6-5L11-6"
            />
            <path
              fill="#acd86b"
              d="M-3 0Q-9-3-5-6Q-5-9-2-8Q1-13 4-8C9-8 8-3 5-2Q2 2-3 0Z"
            />
            <path fill="none" stroke="#f4f2a1" d="M0 0L-1-6M0-2L3-5" />
          </g>
          <g id="surcos-canal">
            <path fill="#64452c" d="M0 0L117-59L148-48L32 12Z" />
            <path fill="url(#surcos-surco)" d="M4 2L121-57L140-50L22 9Z" />
            <path
              fill="none"
              stroke="#cdf0ff"
              strokeWidth="1.15"
              strokeLinecap="round"
              d="M15 1L36-9M25 4L41-4M49-16L65-24M72-23L76-25M89-30L104-38M90-40L113-51M117-45L126-49"
            />
            <path
              d="M87-35L56-19M59-24L54-18L65-19"
              fill="none"
              stroke="#e7faff"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </g>
          <g id="surcos-fila">
            <path fill="#be915f" d="M0 0L117-59L145-50L28 9Z" />
            <path fill="url(#surcos-tierra)" d="M0 0L117-59L145-50L28 9Z" />
            <path fill="#8e623e" d="M28 9L145-50L148-44L31 15Z" />
            <use
              href="#surcos-lechuga"
              transform="translate(112 -45) scale(1.02)"
            />
            <use
              href="#surcos-lechuga"
              transform="translate(71 -24) scale(-1.1 1.1)"
            />
            <use
              href="#surcos-lechuga"
              transform="translate(28 -2) scale(1.18 1.18)"
            />
          </g>
        </defs>
        <path
          fill="url(#surcos-suelo)"
          d="M9 77L126 18L263 63L147 123L147 149L9 103Z"
        />
        <path fill="#593f30" d="M147 123L263 63V89L147 149Z" />
        <path
          fill="url(#surcos-tierra)"
          opacity=".6"
          d="M9 77L126 18L263 63V89L147 149L9 103Z"
        />
        <use href="#surcos-canal" x="34" y="91" />
        <use href="#surcos-canal" x="89" y="109" />
        <use href="#surcos-fila" x="9" y="77" />
        <use href="#surcos-fila" x="64" y="95" />
        <use href="#surcos-fila" x="119" y="113" />
        <path
          d="M9 77L37 86L40 92L57 98L64 95L92 104L95 110L112 116L119 113L147 122"
          stroke="#e0b376"
          fill="none"
          strokeWidth="1.4"
        />
        <path
          d="M38 92L57 98L51 102L42 99Z M93 110L112 116L106 120L97 117Z"
          fill="#77cce7"
        />
      </svg>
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
      <header>
        <div className="kicker">Balance del 24 dic 2026</div>
        <h3>¿A qué lechugas se aplica la medida?</h3>
      </header>
      <div className="studyPanel studyNotice foodScope">
        <div>
          <div className="kicker">Venta · Medida preventiva</div>
          <h4>Lechugas regadas por surcos con agua de la cuenca del Mapocho</h4>
          <p>
            El Ministerio de Salud anunció que pedirá a los agricultores que
            suspendan la venta de estas lechugas.
          </p>
          <p>
            La medida excluye a los demás cultivos y al resto de las lechugas.
          </p>
        </div>
        <Furrows />
      </div>
      <div className="studyLinks">
        <Source href={mapocho.balance}>Balance de Gobierno</Source>
        <Source href={studyDocuments.briefing}>Vocería oficial</Source>
      </div>

      <section className="studyRule" aria-labelledby="food-results">
        <div className="kicker">Resultados comunicados el 24 dic</div>
        <h3 id="food-results">12 muestras analizadas</h3>
        <div
          className="foodMarks"
          role="img"
          aria-label="1 de 12 muestras presentó más cobre de lo esperado. Las otras 11 estuvieron dentro de rango."
        >
          {Array.from({ length: 12 }, (_, index) => (
            <span key={index} />
          ))}
        </div>
        <div className="foodResult">
          <strong aria-hidden="true">1</strong>
          <p>
            <b>Una lechuga presentó más cobre de lo esperado.</b> Se investiga
            si el resultado se relaciona con el riego o con las características
            del suelo.
          </p>
        </div>
        <div className="foodResult">
          <strong aria-hidden="true">11</strong>
          <p>
            Según el Gobierno, las otras once muestras estuvieron dentro de los
            rangos del Reglamento Sanitario de los Alimentos.
          </p>
        </div>
        <p className="studyNote">
          El balance no precisa cuántas muestras eran lechugas, la concentración
          de cobre, el lote, el predio ni la fecha de toma. El 24 de diciembre
          corresponde al anuncio.
        </p>
      </section>

      <div className="studyPanel">
        <div className="kicker">Evaluación de riesgo · Cobre</div>
        <h3>ACHIPIA calificó el riesgo como «insignificante»</h3>
        <p>
          Es el nivel más bajo de su escala y se refiere al consumo de lechuga
          con el nivel de cobre detectado, según el{' '}
          <a href={mapocho.balance} target="_blank" rel="noreferrer">
            balance oficial
          </a>
          . La medida preventiva se dirige a la venta.
        </p>
      </div>
      <details>
        <summary>Qué se anunció para los agricultores</summary>
        <p>
          El Gobierno anunció la eliminación en terreno de las lechugas
          incluidas en la medida. INDAP registrará y certificará su eliminación.
          Según el balance, las hortalizas regadas con agua de pozos profundos
          pueden seguir produciéndose y vendiéndose.
        </p>
        <Source href={mapocho.balance}>Ver medidas anunciadas</Source>
      </details>

      <section className="studyRule">
        <h3>Otros estudios</h3>
        <div className="foodStudies">
          <div>
            <div className="kicker">22 dic · Estimación</div>
            <h4>Cadmio en lechuga</h4>
            <p>
              ACHIPIA estimó la exposición al cadmio a partir de datos de agua
              de riego. Calculó la concentración en lechuga con un modelo.
            </p>
            <Source href={studyDocuments.model}>
              ACHIPIA · Minuta 12, p. 3
            </Source>
          </div>
          <div>
            <div className="kicker">21 dic · Toma de muestras</div>
            <h4>Hortalizas y suelos en Curacaví</h4>
            <p>
              El INTA y la Seremi de Salud RM iniciaron una campaña sobre hojas,
              raíces y suelos. El anuncio describe el muestreo y aún faltan los
              resultados de esa campaña.
            </p>
            <Source href={studyDocuments.inta}>
              Universidad de Chile · INTA
            </Source>
          </div>
        </div>
      </section>
      <a className="link studyAction" href="/mediciones?estudio=anam">
        Ver las mediciones del agua de riego <RiArrowRightLine />
      </a>
    </article>
  )
}
