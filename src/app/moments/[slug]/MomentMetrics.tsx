'use client'

import { Analytics } from '@vercel/analytics/next'
import { track } from '@vercel/analytics'
import { SpeedInsights } from '@vercel/speed-insights/next'
import { useEffect, useRef } from 'react'

const mode = process.env.NEXT_PUBLIC_MOMENT_METRICS
const channels = ['youtube', 'instagram', 'tiktok', 'x', 'threads', 'linkedin', 'share', 'newsletter']
const hosts = ['strategist', 'reality', 'joint']

type EventName = 'moment_view' | 'decision_made' | 'outcome_view' | 'evidence_opened' | 'share_completed' | 'challenge_answered'

export function recordMoment(slug: string, event: EventName, detail?: string) {
  if (mode !== 'events') return
  const params = new URLSearchParams(window.location.search)
  const channel = params.get('via') ?? ''
  const host = params.get('host') ?? ''
  track(event, {
    moment: slug,
    channel: channels.includes(channel) ? channel : 'direct',
    host: hosts.includes(host) ? host : 'none',
    detail,
  })
}

export default function MomentMetrics({ slug }: { slug: string }) {
  const viewed = useRef(false)
  useEffect(() => {
    if (viewed.current) return
    viewed.current = true
    recordMoment(slug, 'moment_view')
  }, [slug])

  if (mode !== 'basic' && mode !== 'events') return null
  const path = '/moments/' + slug
  function filter<T extends { url: string }>(event: T) {
    const url = new URL(event.url, window.location.origin)
    if (url.origin !== window.location.origin || url.pathname !== path) return null
    return { ...event, url: url.origin + path }
  }
  return (
    <>
      <Analytics beforeSend={filter} />
      <SpeedInsights beforeSend={filter} />
    </>
  )
}
