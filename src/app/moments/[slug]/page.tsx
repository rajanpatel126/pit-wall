import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Flag } from 'lucide-react'
import ThemeToggle from '@/components/ui/ThemeToggle'
import { getHistorySeason } from '@/lib/history'
import { moments, prepareMoment } from '@/lib/race-moments'
import Decision from './Decision'
import MomentMetrics from './MomentMetrics'

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false

export function generateStaticParams() {
  return moments.map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const moment = moments.find(item => item.slug === slug)
  if (!moment) notFound()
  const title = moment.question + ' | The Pit Wall'
  const description = moment.circuit + ' ' + moment.season + '. Make the call, then check the timing.'
  const url = '/moments/' + slug
  return {
    title, description, alternates: { canonical: url },
    openGraph: { title, description, url, type: 'article' },
    twitter: { card: 'summary_large_image', title, description },
  }
}

export default async function MomentPage({ params }: Props) {
  const { slug } = await params
  const moment = moments.find(item => item.slug === slug)
  if (!moment) notFound()
  const season = await getHistorySeason(moment.season)
  const event = season.races.find(item => item.race.round === moment.round)
  if (!event) throw new Error('Missing archive race for ' + slug)
  const story = prepareMoment(moment, event.race, event.Results)
  return (
    <main className="mx-auto max-w-4xl px-4 py-5 sm:px-8 sm:py-8">
      <header className="mb-6 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2 font-black uppercase tracking-tight">
          <Flag size={19} className="text-brand" aria-hidden="true" /> The Pit Wall
        </Link>
        <div className="flex items-center gap-3"><Link href="/moments" className="dashboard-link">My calls</Link><ThemeToggle /></div>
      </header>
      <Decision moment={story} />
      <MomentMetrics slug={slug} />
      <Link href="/" className="dashboard-link mt-6">Open your Pit Wall</Link>
    </main>
  )
}
