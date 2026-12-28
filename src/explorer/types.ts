export type Area = 'rio' | 'captacion' | 'riego' | 'potable'

export interface Reading {
  study: string
  site: string
  day: string
  time: string
  slot?: string
  preliminary?: boolean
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
  // Related results from the very same sample, needed by its detail sheet.
  siblings?: [string, string, number?][]
  certificate?: import('../data').Point
  position?: number
}

export interface StudyIndex {
  days: string[]
  // Calendars are shared between parameters with the same sampling dates.
  // One day index per result, including multiple results on the same date.
  calendars: number[][]
  lookup?: string
  series: {
    site: string
    parameter: string
    calendar: number
    pages: string[]
    splits?: [number, string, string, number][]
  }[]
}

export interface Study {
  id: string
  area: Area
  title: string
  short: string
  info: string
  mode: 'daily' | 'spot' | 'max' | 'labs'
  points: Reading[]
  index?: StudyIndex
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
  monitoring?: boolean
  primary: Series
  secondary?: Series
  selected: Reading
  parameter: string
  unit: string
  reference?: Reference
}
