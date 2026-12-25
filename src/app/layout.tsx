import type { Metadata } from 'next'
import './globals.css'
import { Geist, Geist_Mono } from 'next/font/google'
import { cn } from "@/lib/utils";
import DataProvider from '@/components/DataProvider'
import { themeBootstrap } from '@/lib/theme'
import { ThemeSync } from '@/components/ui/ThemeToggle'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

export const metadata: Metadata = {
  metadataBase: new URL('https://pit-wall-three.vercel.app'),
  title: 'The Pit Wall · Formula 1',
  description: 'Your personal Formula 1 dashboard.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn('h-full font-sans', geist.variable, geistMono.variable)}
    >
      <head><script dangerouslySetInnerHTML={{ __html: themeBootstrap }} /></head>
      <body className="min-h-full antialiased" suppressHydrationWarning>
        <ThemeSync />
        <DataProvider>{children}</DataProvider>
      </body>
    </html>
  )
}
