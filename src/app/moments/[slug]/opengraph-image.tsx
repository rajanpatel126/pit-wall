import { ImageResponse } from 'next/og'
import { notFound } from 'next/navigation'
import { moments } from '@/lib/race-moments'

export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const alt = 'The Pit Wall, a race strategy decision'

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const moment = moments.find(item => item.slug === slug)
  if (!moment) notFound()
  return new ImageResponse(
    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: '100%', height: '100%', background: '#101215', color: '#fff', padding: 70 }}>
      <div style={{ display: 'flex', fontSize: 32, color: '#ff6860', fontWeight: 700 }}>THE PIT WALL</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', fontSize: 34, color: '#c8cbd2' }}>{moment.circuit} / {moment.season} / Lap {moment.lap}</div>
        <div style={{ display: 'flex', fontSize: 84, fontWeight: 700, lineHeight: 1.1 }}>{moment.question}</div>
      </div>
      <div style={{ display: 'flex', gap: 18 }}>
        {moment.choices.map((choice, index) => (
          <div key={choice} style={{ display: 'flex', fontSize: 38, padding: '18px 32px', borderRadius: 14, background: index === 0 ? '#ff8300' : '#27f4d2', color: '#101215', fontWeight: 700 }}>
            {choice}
          </div>
        ))}
      </div>
    </div>,
    size,
  )
}
