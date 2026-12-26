import photos from './circuit-photos.json'

interface Credit {
  file: string
  width: number
  height: number
  author?: string
  publisher?: string
  source: string
  license?: string
  licenseUrl?: string
  alt: string
  position: string
}

export interface CircuitPhoto extends Credit { src: string }

export function circuitPhoto(circuitId?: string): CircuitPhoto | undefined {
  if (!circuitId || !Object.hasOwn(photos, circuitId)) return undefined
  const entry: Credit = photos[circuitId as keyof typeof photos]
  return { ...entry, src: `/images/circuits/${entry.file}` }
}
