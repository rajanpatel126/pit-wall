import metadata from '../../data/history/source.json'

export const historySource = metadata

export const archiveAttribution = {
  publisher: 'F1DB contributors',
  release: metadata.release,
  publishedAt: metadata.publishedAt,
  sourceUrl: metadata.releaseUrl,
  license: metadata.license,
  licenseUrl: metadata.licenseUrl,
}

export function hasHistorySeason(season: number, now = Date.now()): boolean {
  return Number.isInteger(season) && season >= metadata.firstYear && season <= metadata.lastYear && now >= Date.parse(metadata.publishedAt)
}

export function raceDataProvenance(season: number) {
  return hasHistorySeason(season) ? { source: 'f1db-archive' as const, attribution: archiveAttribution } : { source: 'jolpica' as const }
}
