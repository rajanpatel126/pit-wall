export const themeKey = 'pit-wall-theme'

export const themeBootstrap = `try{document.documentElement.dataset.theme=localStorage.getItem(${JSON.stringify(themeKey)})==='light'?'light':'dark'}catch{}`

/** Adjust text and fine chart marks while preserving team colors on swatches. */
export function teamText(colour: string): string {
  return `color-mix(in srgb, ${colour} var(--team-text-weight), var(--text-primary))`
}
