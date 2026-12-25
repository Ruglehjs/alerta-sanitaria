export type Area = 'rio' | 'captacion' | 'riego' | 'potable'

export interface Reading {
  study: string
  site: string
  day: string
  time: string
  parameter: string
  raw: string
  // For censored results keep the reporting threshold, never a substitute value.
  value: number | null
  limit: number | null
  source: string
  url: string
  published: string
  method: string
  dateLabel?: string
  sample?: string
  fullSite?: string
  note?: string
  row?: number
  ld?: number
  lq?: number
}

export interface Study {
  id: string
  area: Area
  title: string
  short: string
  info: string
  mode: 'daily' | 'spot' | 'max' | 'labs'
  points: Reading[]
}

export interface Series {
  study: Study
  site: string
  label: string
  points: Reading[]
}

export interface Reference {
  value: number
  use: string
  url: string
  source: string
  preliminary?: boolean
}

export interface Display {
  primary: Series
  secondary?: Series
  selected: Reading
  parameter: string
  unit: string
  reference?: Reference
}
