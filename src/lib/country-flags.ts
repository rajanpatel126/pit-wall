const countryCodes = {
  Argentina: 'ar', Australia: 'au', Austria: 'at', Azerbaijan: 'az', Bahrain: 'bh', Belgium: 'be', Brazil: 'br',
  Canada: 'ca', China: 'cn', France: 'fr', Germany: 'de', Hungary: 'hu', India: 'in', Italy: 'it', Japan: 'jp',
  Malaysia: 'my', Mexico: 'mx', Monaco: 'mc', Morocco: 'ma', Netherlands: 'nl', Portugal: 'pt', Qatar: 'qa',
  Russia: 'ru', 'Saudi Arabia': 'sa', Singapore: 'sg', 'South Africa': 'za', 'South Korea': 'kr', Spain: 'es',
  Sweden: 'se', Switzerland: 'ch', Turkey: 'tr', Türkiye: 'tr', UAE: 'ae', 'United Arab Emirates': 'ae',
  USA: 'us', 'United States': 'us', 'United Kingdom': 'gb', UK: 'gb', Finland: 'fi', 'New Zealand': 'nz', Thailand: 'th',
} as const

export type FlagCode = typeof countryCodes[keyof typeof countryCodes]

export function countryFlagCode(country: string): FlagCode | undefined {
  return Object.hasOwn(countryCodes, country) ? countryCodes[country as keyof typeof countryCodes] : undefined
}
