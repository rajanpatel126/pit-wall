import Image from 'next/image'
import { Flag } from 'lucide-react'
import type { FlagCode } from '@/lib/country-flags'

export default function CountryFlag({ code, label, className = 'w-6' }: { code?: FlagCode; label?: string; className?: string }) {
  if (!code) return <Flag aria-hidden="true" className={`inline-block h-auto shrink-0 align-middle text-ink-muted ${className}`} />
  return <Image src={`/flags/${code}.webp`} alt={label ?? ''} width={96} height={72} unoptimized className={`inline-block h-auto shrink-0 rounded-[.15rem] align-middle ring-1 ring-border ${className}`} />
}
