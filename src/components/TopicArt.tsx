import {
  RiBookOpenLine,
  RiChatQuoteLine,
  RiHistoryLine,
  RiLineChartLine,
  RiMailLine,
  RiMap2Line,
  RiNewspaperLine,
} from '@remixicon/react'
import { Portrait, presidents, governments } from '@/portraits'
import './topic-art.css'

const sectionIcons = {
  mediciones: RiLineChartLine,
  cronologia: RiHistoryLine,
  aportes: RiChatQuoteLine,
  noticias: RiNewspaperLine,
  comuna: RiMap2Line,
  fuentes: RiBookOpenLine,
  contacto: RiMailLine,
}

export function SectionArt({ name }: { name: keyof typeof sectionIcons }) {
  const Icon = sectionIcons[name]
  return (
    <span className="sectionArt" aria-hidden="true">
      <Icon focusable="false" />
    </span>
  )
}

// Los tres dibujos son decorativos. La gráfica no representa una serie del río.
export function MeasurementArt() {
  return (
    <div className="topicArt measurementsArt" aria-hidden="true">
      <svg viewBox="0 0 360 170">
        <defs>
          <pattern
            id="graphDots"
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="3" cy="3" r="1.25" fill="var(--atlas-water)" />
          </pattern>
          <clipPath id="lens">
            <circle cx="205" cy="68" r="45" />
          </clipPath>
        </defs>
        <g className="artGrid" strokeDasharray="4 5">
          <path d="M0 44H360 M0 88H360 M0 132H360 M48 0V170 M108 0V170 M168 0V170 M228 0V170 M288 0V170" />
        </g>
        <g className="artTrace">
          <path
            d="M-4 132 48 87 108 111 205 52 286 102 364 46 V180 H-4Z"
            fill="url(#graphDots)"
            opacity=".55"
          />
          <path d="M-4 132 48 87 108 111 205 52 286 102 364 46" />
          <circle cx="48" cy="87" r="6.5" />
          <circle cx="108" cy="111" r="6.5" />
          <circle cx="286" cy="102" r="6.5" />
        </g>
        <g className="artLens">
          <path
            d="m236 102 37 38"
            stroke="var(--art-sheet)"
            strokeWidth="26"
            strokeLinecap="round"
          />
          <path d="m236 102 37 38" stroke="currentColor" strokeWidth="11" />
          <path
            d="m251 118 22 22"
            stroke="currentColor"
            strokeWidth="19"
            strokeLinecap="round"
          />
          <circle
            cx="205"
            cy="68"
            r="51"
            fill="var(--art-sheet)"
            stroke="var(--art-sheet)"
            strokeWidth="8"
          />
          <g className="artTrace" clipPath="url(#lens)">
            <path
              d="M144 94 205 52 266 94V120H144Z"
              fill="url(#graphDots)"
              opacity=".62"
            />
            <path d="M144 94 205 52 266 94" strokeWidth="7" />
            <circle
              cx="205"
              cy="52"
              r="20"
              fill="var(--atlas-water)"
              opacity=".16"
              stroke="none"
            />
            <circle cx="205" cy="52" r="9" strokeWidth="6" />
          </g>
          <circle
            cx="205"
            cy="68"
            r="49"
            stroke="currentColor"
            strokeWidth="8"
            fill="none"
          />
        </g>
      </svg>
    </div>
  )
}

export function TimelineArt({
  terms = presidents.map((_, i) => i),
}: {
  terms?: number[]
}) {
  return (
    <div className="topicArt timelineArt" aria-hidden="true">
      <div className="artPresidents">
        {terms.map((i) => (
          <Portrait index={i} key={governments[i].id} />
        ))}
      </div>
      <div className="artYears">
        {terms.map((i) => (
          <i key={governments[i].id} />
        ))}
      </div>
    </div>
  )
}

export function ContributionsArt() {
  return (
    <div className="topicArt contributionsArt" aria-hidden="true">
      <svg viewBox="0 0 360 170" strokeLinejoin="round">
        <defs>
          <pattern
            id="newsHatch"
            width="5"
            height="5"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(35)"
          >
            <path d="M0 0V5" stroke="currentColor" strokeWidth="2" />
          </pattern>
        </defs>
        <circle cx="191" cy="96" r="75" fill="url(#newsHatch)" opacity=".32" />
        <g transform="rotate(-8 179 93)" className="artPaper">
          <path
            d="M113 29H213L238 54V152H113Z"
            fill="var(--art-sheet)"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            d="M213 29V54H238"
            stroke="currentColor"
            strokeWidth="4"
            fill="var(--art-ground)"
          />
          <path d="M128 48H198" stroke="currentColor" strokeWidth="7" />
          <path
            d="M128 62H199 M128 118H222 M128 131H199 M168 78H222 M168 91H222 M168 104H220"
            stroke="currentColor"
            strokeWidth="3.5"
          />
          <path d="M128 75H159V106H128Z" fill="url(#newsHatch)" />
        </g>
        <g className="artQuote">
          <path
            d="M61 44H118Q133 44 133 59V91Q133 105 118 105H85L60 124 62 105Q46 105 46 90V59Q46 44 61 44Z"
            fill="currentColor"
            stroke="var(--art-sheet)"
            strokeWidth="4"
          />
          <path
            d="M69 87V75Q69 61 84 61V68Q77 68 77 75H85V87ZM93 87V75Q93 61 108 61V68Q101 68 101 75H109V87Z"
            fill="var(--art-sheet)"
          />
        </g>
        <g className="artReply">
          <path
            d="M227 69H288Q307 69 307 88V109Q307 128 288 128L291 148 266 128H227Q208 128 208 109V88Q208 69 227 69Z"
            fill="var(--highlight)"
            stroke="var(--art-sheet)"
            strokeWidth="4"
          />
          {[238, 258, 278].map((x) => (
            <circle key={x} cx={x} cy="99" r="5" fill="var(--on-highlight)" />
          ))}
        </g>
        <path
          d="M268 51 278 37M282 58 298 51M84 26 74 15"
          fill="none"
          stroke="var(--highlight)"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </svg>
    </div>
  )
}
