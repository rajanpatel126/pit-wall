export interface JolpicaDriver {
  driverId: string
  permanentNumber: string
  code: string
  givenName: string
  familyName: string
  nationality: string
  profileCode?: string | null
  careerWins?: number
  careerPoles?: number
}

export interface JolpicaConstructor {
  constructorId: string
  name: string
  nationality: string
}

export interface JolpicaDriverStanding {
  position: string
  positionText: string
  points: string
  wins: string
  Driver: JolpicaDriver
  Constructors: JolpicaConstructor[]
}

export interface JolpicaConstructorStanding {
  position: string
  positionText: string
  points: string
  wins: string
  Constructor: JolpicaConstructor
}

export interface JolpicaCircuit {
  circuitId: string
  circuitName: string
  Location: {
    lat: string
    long: string
    locality: string
    country: string
  }
}

export interface JolpicaRace {
  season: string
  round: string
  raceName: string
  Circuit: JolpicaCircuit
  date: string
  localDate?: string
  layout?: { id: string; lengthKm: number; turns: number; laps: number; distanceKm: number }
  weekendStart?: string
  weekendFormat?: 'standard' | 'sprint'
  time?: string
  FirstPractice?: { date: string; time: string }
  SecondPractice?: { date: string; time: string }
  ThirdPractice?: { date: string; time: string }
  Qualifying?: { date: string; time: string }
  Sprint?: { date: string; time: string }
  SprintQualifying?: { date: string; time: string }
  SprintShootout?: { date: string; time: string }
}

export interface JolpicaResult {
  number: string
  position: string
  positionText: string
  points: string | null
  Driver: JolpicaDriver
  Constructor: JolpicaConstructor
  grid: string
  laps: string
  status: string
  Time?: { millis: string; time: string }
  FastestLap?: {
    rank: string
    lap: string
    Time: { time: string }
    AverageSpeed?: { units: string; speed: string }
  }
}

export interface JolpicaRaceResult extends JolpicaRace {
  Results: JolpicaResult[]
}

export interface JolpicaQualifyingResult {
  position: string
  positionText?: string
  number?: string
  time?: string
  Q1?: string
  Q2?: string
  Q3?: string
  Driver: JolpicaDriver
  Constructor: JolpicaConstructor
}

export interface JolpicaQualifyingRace extends JolpicaRace {
  QualifyingResults: JolpicaQualifyingResult[]
}

export type RaceDataSource = 'jolpica' | 'f1db-archive'
export interface DataAttribution { publisher: string; release: string; publishedAt: string; sourceUrl: string; license: string; licenseUrl: string }
export interface ScheduleResponse { season: number; races: JolpicaRace[]; source: RaceDataSource | 'published-calendar' | 'jolpica-with-published-times'; attribution?: DataAttribution }
export interface StandingsResponse { season: number; drivers: JolpicaDriverStanding[]; constructors: JolpicaConstructorStanding[]; source?: RaceDataSource; attribution?: DataAttribution; driversUnavailable?: boolean; constructorsUnavailable?: boolean }

export interface JolpicaResponse {
  MRData: {
    total: string
    offset?: string
    RaceTable?: { Races: (JolpicaRaceResult & JolpicaQualifyingRace)[] }
    StandingsTable?: { StandingsLists: { DriverStandings?: JolpicaDriverStanding[]; ConstructorStandings?: JolpicaConstructorStanding[] }[] }
  }
}
