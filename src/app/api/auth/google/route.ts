import { NextRequest, NextResponse } from 'next/server'
import { authOrigin, flowCookie, startGoogle } from '@/lib/google-auth'
import { cookieOptions, privateJson } from '@/lib/fan-session'
import { moments } from '@/lib/race-moments'

export function GET(request: NextRequest) {
  const origin = authOrigin(request)
  if (!origin) return privateJson({ error: 'Sign-in unavailable' }, 503)
  const slug = request.nextUrl.searchParams.get('moment')
  const path = moments.some(item => item.slug === slug) ? '/moments/' + slug : '/moments'
  const { target, flow } = startGoogle(origin, path)
  const response = NextResponse.redirect(target)
  response.headers.set('Cache-Control', 'private, no-store')
  response.cookies.set(flowCookie, flow, cookieOptions(request, 600))
  return response
}
