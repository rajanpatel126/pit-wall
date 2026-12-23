'use client'

import { motion } from 'framer-motion'
import { useEffect } from 'react'

interface LogoScreenProps {
  onComplete: () => void
}

export default function LogoScreen({ onComplete }: LogoScreenProps) {
  useEffect(() => {
    const timer = setTimeout(onComplete, 1800)
    return () => clearTimeout(timer)
  }, [onComplete])

  return (
    <motion.div
      className="fixed inset-0 flex flex-col items-center justify-center bg-base"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* Red dot above */}
      <motion.div
        className="w-2 h-2 rounded-full mb-6 bg-[#E30118]"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.2, type: 'spring', stiffness: 300 }}
      />

      {/* Logo */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35, duration: 0.6, ease: 'easeOut' }}
        className="text-center"
      >
        <h1 className="text-6xl md:text-8xl text-white leading-none tracking-tight font-kind">
          The Pit Wall
        </h1>
        <p className="mt-3 text-sm tracking-[0.3em] uppercase text-white/35 font-cb">
          Formula 1 · The Season Ahead
        </p>
      </motion.div>

      {/* Bottom pulse */}
      <motion.div
        className="absolute bottom-10 flex items-center gap-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
      >
        <motion.div
          className="w-1.5 h-1.5 rounded-full bg-[#E30118]"
          animate={{ opacity: [1, 0.2, 1] }}
          transition={{ duration: 1.2, repeat: Infinity }}
        />
        <span className="text-xs tracking-widest uppercase text-white/25">
          Loading
        </span>
      </motion.div>
    </motion.div>
  )
}
