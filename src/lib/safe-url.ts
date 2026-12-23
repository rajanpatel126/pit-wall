export function safeNewsUrl(value: string, image = false): string | null {
  if (!value || value.length > 2048) return null
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return null
    const domains = image ? ['motorsport.com', 'motorsportimages.com'] : ['motorsport.com']
    if (!domains.some(domain => url.hostname === domain || url.hostname.endsWith(`.${domain}`))) return null
    return url.href
  } catch {
    return null
  }
}
