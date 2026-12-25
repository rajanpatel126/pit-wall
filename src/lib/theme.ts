export const themeKey = 'pit-wall-theme'

export type ThemePreference = 'system' | 'light' | 'dark'

export const themeBootstrap = `{
  let saved
  try { saved = localStorage.getItem(${JSON.stringify(themeKey)}) } catch {}
  const preference = saved === 'light' || saved === 'dark' ? saved : 'system'
  const root = document.documentElement
  root.dataset.themePreference = preference
  root.dataset.theme = preference === 'system'
    ? (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')
    : preference
}`

/** Adjust text and fine chart marks while preserving team colors on swatches. */
export function teamText(colour: string): string {
  return `color-mix(in srgb, ${colour} var(--team-text-weight), var(--text-primary))`
}

/** Keep light-mode chart colors saturated while making the same color legible in the legend. */
export function teamSeriesColour(colour: string): string {
  const rgb = [1, 3, 5].map(offset => parseInt(colour.slice(offset, offset + 2), 16))
  const luminanceAt = (scale: number) => rgb.reduce((total, channel, index) => {
    const value = channel * scale / 255
    const linear = value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
    return total + linear * [0.2126, 0.7152, 0.0722][index]
  }, 0)
  // A 0.17 luminance ceiling gives more than 4.5:1 against the light chart surface.
  let low = 0
  let high = 1
  if (luminanceAt(1) <= 0.17) low = 1
  else for (let i = 0; i < 10; i++) {
    const mid = (low + high) / 2
    if (luminanceAt(mid) <= 0.17) low = mid
    else high = mid
  }
  const light = rgb.map(channel => Math.floor(channel * low)).join(' ')
  return `light-dark(rgb(${light}), ${teamText(colour)})`
}
