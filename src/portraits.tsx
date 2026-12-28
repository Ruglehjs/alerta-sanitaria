import { useId } from 'react'

const media = 'https://commons.wikimedia.org/wiki/File:'
export const presidentialHistory =
  'https://www.bcn.cl/historiapolitica/presidentes_de_la_republica/index.html'

function photo(id: string, width: number, height = 480, extension = 'jpg') {
  return { id, width, height, src: '/photos/' + id + '.' + extension }
}

// La BCN registra el traspaso de mando el 11 de marzo. El día pertenece
// al nuevo período. No se usa la fecha de publicación del documento.
function term(start: number, end?: number) {
  return {
    from: start + '-03-11',
    until: end ? end + '-03-11' : null,
    period: end ? start + ' a ' + end : 'Desde marzo de ' + start,
  }
}

// Los índices 0 a 4 son los de los hitos ya publicados del Mapocho.
export const presidents = [
  {
    ...photo('lagos', 382),
    name: 'Ricardo Lagos',
    surname: 'Lagos',
    ...term(2000, 2006),
    author: 'Julio Donoso',
    url:
      media +
      'Retrato_Oficial_Presidente_Ricardo_Lagos_Escobar%2C_2000_%28cropped%29.jpg',
    outline:
      'M5 434 L7 348 L14 302 Q18 289 55 269 L110 246 Q126 233 141 215 L141 187 Q133 184 128 141 L132 108 Q139 70 179 62 Q195 54 225 71 Q265 91 254 140 L248 190 Q244 213 227 232 L231 245 Q286 258 326 286 L347 435 Z',
    frame: '0 30 361 332',
  },
  {
    ...photo('bachelet-2006', 250, 330, 'webp'),
    name: 'Michelle Bachelet',
    surname: 'Bachelet',
    ...term(2006, 2010),
    author: 'Gobierno de Chile',
    url: media + 'MichelleBachelet2006Official.png',
    outline:
      'M31 326 Q23 264 31 186 Q34 154 44 154 L63 148 L79 138 L88 122 Q79 117 76 97 Q63 78 72 48 Q82 16 106 8 Q128 3 143 17 Q164 34 165 56 L164 87 Q163 97 155 108 L154 122 L162 129 L213 142 Q224 143 236 189 L249 237 L249 326 Z',
    frame: '-3 -10 266 245',
  },
  {
    ...photo('pinera', 371),
    name: 'Sebastián Piñera',
    surname: 'Piñera',
    ...term(2018, 2022),
    author: 'Marcelo Segura Millar',
    url: media + 'Retrato_Oficial_Presidente_Pi%C3%B1era_2018.jpg',
    outline:
      'M45 445 Q48 337 60 270 Q66 241 87 238 L135 215 L117 183 L112 146 L106 108 Q115 63 149 54 Q175 47 198 68 Q226 84 224 125 Q231 135 221 172 L215 173 L215 194 L225 201 L234 202 L255 232 Q284 246 319 273 Q341 288 338 436 Z',
    frame: '23 29 328 302',
  },
  {
    ...photo('boric', 365),
    name: 'Gabriel Boric',
    surname: 'Boric',
    ...term(2022, 2026),
    author: 'Gobierno de Chile',
    url: media + 'Retrato_Oficial_Presidente_Boric_Font.jpg',
    outline:
      'M37 410 Q49 323 80 238 Q87 220 113 218 L124 208 L161 191 L168 174 L166 150 Q144 133 156 114 Q150 85 167 68 Q199 33 238 61 L242 71 Q255 79 249 107 L251 150 Q250 169 236 183 L252 203 L278 209 Q303 219 300 269 L291 409 Z',
    frame: '14 30 318 293',
  },
  {
    ...photo('kast', 362),
    name: 'José Antonio Kast',
    surname: 'Kast',
    ...term(2026),
    author: 'Gobierno de Chile',
    url: 'https://www.gob.cl/instituciones/presidencia/',
    outline:
      'M9 392 L57 220 Q61 173 74 165 L147 139 L152 132 L151 121 Q136 92 137 66 Q134 23 173 14 Q209 12 219 40 L223 69 Q229 69 223 88 L217 94 L211 124 L231 144 L298 171 Q308 192 322 298 L328 386 L274 387 L267 307 L262 338 L273 410 L72 410 L88 331 L86 307 L62 388 Z',
    frame: '37 -4 282 260',
  },
]

export const governments = [
  ...presidents,
  {
    ...photo('frei', 500, 714),
    name: 'Eduardo Frei Ruiz-Tagle',
    surname: 'Frei',
    ...term(1994, 2000),
    author: 'Estado de Chile',
    url:
      media + 'Retrato_Oficial_Presidente_Eduardo_Frei_Ruiz-Tagle%2C_1994.jpg',
    outline:
      'M69 493 L69 384 L82 323 Q83 313 91 312 L136 295 L168 279 Q149 263 144 218 L137 209 Q132 184 135 165 Q143 134 182 131 Q220 129 232 151 Q241 167 243 201 Q251 220 241 235 L234 236 L237 252 L245 263 L260 273 L345 302 Q353 304 366 362 L399 442 L405 493 Z',
    frame: '58 104 323 297',
  },
  {
    ...photo('pinera-2010', 500, 644),
    name: 'Sebastián Piñera',
    surname: 'Piñera',
    ...term(2010, 2014),
    author: 'Gobierno de Chile',
    url:
      media +
      'Fotograf%C3%ADa_oficial_del_Presidente_Sebasti%C3%A1n_Pi%C3%B1era.jpg',
    outline:
      'M117 480 L138 325 Q139 308 149 306 L182 291 L217 277 L222 271 L211 242 Q199 238 199 213 Q191 195 195 160 Q198 133 237 125 Q263 121 272 133 Q286 130 297 159 Q304 184 302 201 Q305 229 294 231 L294 258 L305 263 L322 280 L386 316 Q402 322 403 423 L407 480 Z',
    frame: '102 97 323 297',
  },
  {
    ...photo('bachelet', 378),
    name: 'Michelle Bachelet',
    surname: 'Bachelet',
    ...term(2014, 2018),
    author: 'Gobierno de Chile',
    url: media + 'Portrait_Michelle_Bachelet.jpg',
    outline:
      'M12 416 Q15 312 40 228 L56 219 L76 211 L125 197 Q133 190 141 172 Q122 157 125 123 Q111 89 143 45 Q157 28 175 30 Q194 10 229 38 Q264 68 252 121 L239 143 Q232 170 221 172 L221 189 L233 196 L309 215 Q328 224 344 298 L368 392 L360 432 Z',
    frame: '5 0 369 340',
  },
]

export function presidentAt(day: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return -1
  const date = new Date(day)
  if (isNaN(date.getTime()) || !date.toISOString().startsWith(day)) return -1
  return governments.findIndex(
    ({ from, until }) => day >= from && (!until || day < until),
  )
}

// Cada mandato tiene su propio retrato oficial, incluso cuando se repite
// el nombre. El orden de los créditos es independiente del índice del hito.
export const portraitCredits = governments.toSorted((a, b) =>
  a.from.localeCompare(b.from),
)

export function Portrait({ index }: { index: number }) {
  const clip = 'cut-' + useId()
  const { outline, frame, src, width, height } = governments[index]
  return (
    <svg className="portrait" viewBox={frame} aria-hidden="true">
      <defs>
        <clipPath id={clip}>
          <path d={outline} />
        </clipPath>
      </defs>
      <path
        d={outline}
        stroke="white"
        strokeWidth="3%"
        fill="white"
        strokeLinejoin="round"
      />
      <image
        href={src}
        width={width}
        height={height}
        preserveAspectRatio="none"
        clipPath={'url(#' + clip + ')'}
      />
    </svg>
  )
}
