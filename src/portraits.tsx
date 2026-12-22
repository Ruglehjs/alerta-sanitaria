const media = 'https://commons.wikimedia.org/wiki/File:'
export const presidents = [
  {
    id: 'lagos',
    name: 'Ricardo Lagos',
    period: '2000 a 2006',
    author: 'Julio Donoso',
    url:
      media +
      'Retrato_Oficial_Presidente_Ricardo_Lagos_Escobar%2C_2000_%28cropped%29.jpg',
    outline:
      'M5 434 L7 348 L14 302 Q18 289 55 269 L110 246 Q126 233 141 215 L141 187 Q133 184 128 141 L132 108 Q139 70 179 62 Q195 54 225 71 Q265 91 254 140 L248 190 Q244 213 227 232 L231 245 Q286 258 326 286 L347 435 Z',
    frame: '0 30 361 332',
  },
  {
    id: 'bachelet',
    name: 'Michelle Bachelet',
    period: '2006 a 2010',
    author: 'Gobierno de Chile',
    url: media + 'Portrait_Michelle_Bachelet.jpg',
    outline:
      'M12 416 Q15 312 40 228 L56 219 L76 211 L125 197 Q133 190 141 172 Q122 157 125 123 Q111 89 143 45 Q157 28 175 30 Q194 10 229 38 Q264 68 252 121 L239 143 Q232 170 221 172 L221 189 L233 196 L309 215 Q328 224 344 298 L368 392 L360 432 Z',
    frame: '5 0 369 340',
  },
  {
    id: 'pinera',
    name: 'Sebastián Piñera',
    period: '2018 a 2022',
    author: 'Marcelo Segura Millar',
    url: media + 'Retrato_Oficial_Presidente_Pi%C3%B1era_2018.jpg',
    outline:
      'M45 445 Q48 337 60 270 Q66 241 87 238 L135 215 L117 183 L112 146 L106 108 Q115 63 149 54 Q175 47 198 68 Q226 84 224 125 Q231 135 221 172 L215 173 L215 194 L225 201 L234 202 L255 232 Q284 246 319 273 Q341 288 338 436 Z',
    frame: '23 29 328 302',
  },
  {
    id: 'boric',
    name: 'Gabriel Boric',
    period: '2022 a 2026',
    author: 'Gobierno de Chile',
    url: media + 'Retrato_Oficial_Presidente_Boric_Font.jpg',
    outline:
      'M37 410 Q49 323 80 238 Q87 220 113 218 L124 208 L161 191 L168 174 L166 150 Q144 133 156 114 Q150 85 167 68 Q199 33 238 61 L242 71 Q255 79 249 107 L251 150 Q250 169 236 183 L252 203 L278 209 Q303 219 300 269 L291 409 Z',
    frame: '14 30 318 293',
  },
  {
    id: 'kast',
    name: 'José Antonio Kast',
    period: 'Desde marzo de 2026',
    author: 'Gobierno de Chile',
    url: 'https://www.gob.cl/instituciones/presidencia/',
    outline:
      'M9 392 L57 220 Q61 173 74 165 L147 139 L152 132 L151 121 Q136 92 137 66 Q134 23 173 14 Q209 12 219 40 L223 69 Q229 69 223 88 L217 94 L211 124 L231 144 L298 171 Q308 192 322 298 L328 386 L274 387 L267 307 L262 338 L273 410 L72 410 L88 331 L86 307 L62 388 Z',
    frame: '37 -4 282 260',
  },
]
export function Portrait({ index }: { index: number }) {
  const { outline, frame, id } = presidents[index]
  return (
    <svg className="portrait" viewBox={frame} aria-hidden="true">
      <defs>
        <clipPath id={'cut-' + id}>
          <path d={outline} />
        </clipPath>
      </defs>
      <path
        d={outline}
        stroke="white"
        strokeWidth="10"
        fill="white"
        strokeLinejoin="round"
      />
      <image
        href={'/photos/' + id + '.jpg'}
        width={
          id === 'kast'
            ? 362
            : id === 'pinera'
              ? 371
              : id === 'boric'
                ? 365
                : id === 'lagos'
                  ? 382
                  : 378
        }
        height="480"
        preserveAspectRatio="none"
        clipPath={'url(#cut-' + id + ')'}
      />
    </svg>
  )
}
