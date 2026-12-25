'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import DriverPick from '@/components/onboarding/DriverPick'
import ThemeToggle from '@/components/ui/ThemeToggle'
import { useHydrated } from '@/lib/use-hydrated'
import { usePitWallStore } from '@/lib/store'

export default function ProfilePage() {
  const router = useRouter()
  const mounted = useHydrated()
  const { onboardingComplete, userName, driverCode, setDriver } = usePitWallStore()

  useEffect(() => {
    if (mounted && !onboardingComplete) router.replace('/')
  }, [mounted, onboardingComplete, router])

  if (!mounted || !onboardingComplete) return null

  return (
    <>
      <div className="fixed right-4 top-4 z-50"><ThemeToggle /></div>
      <DriverPick
        profile={{ userName, driverCode }}
        onComplete={(code, teamId, name) => {
          setDriver(code, teamId, name)
          router.replace('/dashboard')
        }}
      />
    </>
  )
}
