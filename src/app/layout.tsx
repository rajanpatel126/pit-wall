import type { Metadata } from 'next'
import localFont from 'next/font/local'
import './globals.css'
import { Geist } from "next/font/google";
import { cn } from "@/lib/utils";
import DataProvider from '@/components/DataProvider'
import { themeBootstrap } from '@/lib/theme'

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

const blendSerif = localFont({
  src: '../../public/fonts/BlendSerif.otf',
  variable: '--font-blend-serif',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'The Pit Wall · Formula 1',
  description: 'Your personal Formula 1 dashboard.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("h-full", blendSerif.variable, "font-sans", geist.variable)}
    >
      <head><script dangerouslySetInnerHTML={{ __html: themeBootstrap }} /></head>
      <body className="min-h-full antialiased" suppressHydrationWarning><DataProvider>{children}</DataProvider></body>
    </html>
  )
}
