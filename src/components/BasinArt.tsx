import { RiDropLine, RiPlantLine, RiRestaurantLine } from '@remixicon/react'
import type { Area } from '@/explorer/types'

export type BasinArea = Area | 'alimentos'

const icons = {
  riego: RiPlantLine,
  potable: RiDropLine,
  alimentos: RiRestaurantLine,
} satisfies Record<Exclude<BasinArea, 'rio' | 'captacion'>, typeof RiDropLine>

export function BasinArt({ area }: { area: BasinArea }) {
  // El cauce y la toma comparten el trazo del agua.
  if (area === 'rio' || area === 'captacion') {
    const water = 'M2 0 Q4.5-2.5 7 0 T12 0 T17 0 T22 0'
    return (
      <svg
        className="basinArt"
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {area === 'rio' ? (
          <>
            <path d={water} transform="translate(0 6)" />
            <path d={water} transform="translate(0 12)" />
          </>
        ) : (
          <path d="M6 14v-3a7 7 0 0 1 7-7h7m0 5h-7a2 2 0 0 0-2 2v3M5 14h7M20 2.5v8" />
        )}
        <path d={water} transform="translate(0 18)" />
      </svg>
    )
  }
  const Icon = icons[area]
  return <Icon className="basinArt" aria-hidden="true" focusable="false" />
}
