export const trackWindowSeconds = 120

export type TrackPoint = [x: number, y: number]
export type TrackSample = [time: number, x: number, y: number]

export interface ReplayOutline { points: TrackPoint[] }
export interface ReplayLocations { from: number; cars: Record<string, TrackSample[]> }

/** Find a sample for the replay cursor without holding a car through gaps in the feed. */
export function carLocationAt(samples: TrackSample[], time: number): TrackPoint | null {
  let low = 0
  let high = samples.length
  while (low < high) {
    const mid = Math.floor((low + high) / 2)
    if (samples[mid][0] <= time) low = mid + 1
    else high = mid
  }
  const previous = samples[low - 1]
  if (!previous || time - previous[0] > 2500) return null
  const next = samples[low]
  if (!next || next[0] - previous[0] > 2500) return [previous[1], previous[2]]
  const progress = (time - previous[0]) / (next[0] - previous[0])
  return [previous[1] + (next[1] - previous[1]) * progress, previous[2] + (next[2] - previous[2]) * progress]
}

export function projectTrack(points: TrackPoint[], width: number, height: number) {
  const meanX = points.reduce((sum, point) => sum + point[0], 0) / points.length
  const meanY = points.reduce((sum, point) => sum + point[1], 0) / points.length
  let xx = 0, yy = 0, xy = 0
  for (const [x, y] of points) {
    xx += (x - meanX) ** 2
    yy += (y - meanY) ** 2
    xy += (x - meanX) * (y - meanY)
  }
  // Telemetry has no geographic orientation. Align the long axis with the wider screen dimension.
  const angle = 0.5 * Math.atan2(2 * xy, xx - yy)
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const rotate = ([x, y]: TrackPoint): TrackPoint => [x * cos + y * sin, y * cos - x * sin]
  const rotated = points.map(rotate)
  const minX = Math.min(...rotated.map(point => point[0]))
  const maxX = Math.max(...rotated.map(point => point[0]))
  const minY = Math.min(...rotated.map(point => point[1]))
  const maxY = Math.max(...rotated.map(point => point[1]))
  const scale = Math.min((width - 80) / Math.max(1, maxX - minX), (height - 70) / Math.max(1, maxY - minY))
  const centreX = (minX + maxX) / 2
  const centreY = (minY + maxY) / 2
  return (point: TrackPoint): TrackPoint => {
    const [x, y] = rotate(point)
    return [width / 2 + (x - centreX) * scale, height / 2 - (y - centreY) * scale]
  }
}
