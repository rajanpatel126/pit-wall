'use client'

import { AnimatePresence } from 'framer-motion'
import { useState, useCallback, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { usePitWallStore } from '@/lib/store'
import { useHydrated } from '@/lib/use-hydrated'
import ThemeToggle from '@/components/ui/ThemeToggle'
import NameEntry from './NameEntry'
import DriverPick from './DriverPick'
import { inviteFromFragment } from '@/lib/league-invite'

type Step = 'name' | 'driver'

export default function OnboardingFlow() {
  const router = useRouter()
  const { onboardingComplete, setUserName, setDriver, completeOnboarding } = usePitWallStore()
  const [step, setStep] = useState<Step>('name')
  const mounted = useHydrated()
  const [isCompleting, setIsCompleting] = useState(false)
  const openDashboard = useCallback(() => {
    const invite = inviteFromFragment(window.location.hash)
    if (invite) router.replace(`/dashboard#invite=${invite}`)
    else router.push('/dashboard')
  }, [router])

  useEffect(() => {
    if (mounted && onboardingComplete && !isCompleting) openDashboard()
  }, [mounted, onboardingComplete, isCompleting, openDashboard])

  if (!mounted || (onboardingComplete && !isCompleting)) return null

  const handleNameComplete = (name: string) => {
    setUserName(name)
    setStep('driver')
  }

  const handleDriverComplete = (code: string, teamId: string) => {
    setIsCompleting(true)
    setDriver(code, teamId)
    completeOnboarding()
    openDashboard()
  }

  return (
    <>
      <div className="fixed right-4 top-4 z-50"><ThemeToggle /></div>
      <AnimatePresence mode="wait">
        {step === 'name' && <NameEntry key="name" onComplete={handleNameComplete} />}
        {step === 'driver' && <DriverPick key="driver" onComplete={handleDriverComplete} />}
      </AnimatePresence>
    </>
  )
}
