'use client'

import { AnimatePresence } from 'framer-motion'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { usePitWallStore } from '@/lib/store'
import LogoScreen from './LogoScreen'
import NameEntry from './NameEntry'
import DriverPick from './DriverPick'

type Step = 'logo' | 'name' | 'driver'

export default function OnboardingFlow() {
  const router = useRouter()
  const { onboardingComplete, setUserName, setDriver, completeOnboarding } = usePitWallStore()
  const [step, setStep] = useState<Step>('logo')
  const [mounted, setMounted] = useState(false)
  const [isCompleting, setIsCompleting] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    // Only trigger logo splash for genuine return visits, not mid-flow completion
    if (mounted && onboardingComplete && !isCompleting) {
      const timer = setTimeout(() => router.push('/dashboard'), 1800)
      return () => clearTimeout(timer)
    }
  }, [mounted, onboardingComplete, isCompleting, router])

  if (!mounted) return null

  // Return visitor: show logo splash then redirect
  if (onboardingComplete && !isCompleting) {
    return <LogoScreen onComplete={() => router.push('/dashboard')} />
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
    router.push('/dashboard')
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
