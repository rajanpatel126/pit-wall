export interface OpenF1Session {
  session_key: number
  meeting_key: number
  session_name: string
  session_type: string
  status: string
  circuit_key: number
  circuit_short_name: string
  country_name: string
  date_start: string
  date_end: string
  year: number
}

export interface LastRaceResponse {
  season: number
  source?: import('./jolpica').RaceDataSource
  attribution?: import('./jolpica').DataAttribution
  race: import('./jolpica').JolpicaRaceResult | null
  weather: OpenF1Weather | null
  stints: OpenF1Stint[]
}

export interface OpenF1Weather {
  session_key: number
  date: string
  air_temperature: number
  track_temperature: number
  humidity: number
  rainfall: number
  wind_speed: number
  wind_direction: number
}

export interface OpenF1Stint {
  session_key: number
  driver_number: number
  stint_number: number
  lap_start: number
  lap_end: number
  compound: 'SOFT' | 'MEDIUM' | 'HARD' | 'INTERMEDIATE' | 'WET'
  tyre_age_at_start: number
}

export interface OpenF1Position {
  session_key: number
  driver_number: number
  date: string
  position: number
}
