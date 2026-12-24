'use client'

import { AnimatePresence } from 'framer-motion'
import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { usePitWallStore } from '@/lib/store'
import { useHydrated } from '@/lib/use-hydrated'
import LogoScreen from './LogoScreen'
import NameEntry from './NameEntry'
import DriverPick from './DriverPick'
import { inviteFromFragment } from '@/lib/league-invite'

type Step = 'logo' | 'name' | 'driver'

export default function OnboardingFlow() {
  const router = useRouter()
  const { onboardingComplete, setUserName, setDriver, completeOnboarding } = usePitWallStore()
  const [step, setStep] = useState<Step>('logo')
  const mounted = useHydrated()
  const [isCompleting, setIsCompleting] = useState(false)
  const openDashboard = useCallback(() => {
    const invite = inviteFromFragment(window.location.hash)
    if (invite) router.replace(`/dashboard#invite=${invite}`)
    else router.push('/dashboard')
  }, [router])

  if (!mounted) return null

  // Return visitor: show logo splash then redirect
  if (onboardingComplete && !isCompleting) {
    return <LogoScreen onComplete={openDashboard} />
  }

  const handleLogoComplete = () => setStep('name')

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
    <AnimatePresence mode="wait">
      {step === 'logo' && (
        <LogoScreen key="logo" onComplete={handleLogoComplete} />
      )}
      {step === 'name' && (
        <NameEntry key="name" onComplete={handleNameComplete} />
      )}
      {step === 'driver' && (
        <DriverPick key="driver" onComplete={handleDriverComplete} />
      )}
    </AnimatePresence>
  )
}
