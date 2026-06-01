import type { Metadata } from 'next'
import localFont from 'next/font/local'
import './globals.css'
import { Geist } from "next/font/google";
import { cn } from "@/lib/utils";

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

const kindAvenue = localFont({
  src: '../../public/fonts/KindAvenue.ttf',
  variable: '--font-kind-avenue',
  display: 'swap',
})

const costaBrisaScript = localFont({
  src: '../../public/fonts/CostaBrisaScript.ttf',
  variable: '--font-costa-brisa-script',
  display: 'swap',
})

const costaBrisaSans = localFont({
  src: '../../public/fonts/CostaBrisaSans.ttf',
  variable: '--font-costa-brisa-sans',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'The Pit Wall · F1 2026',
  description: 'Your personal F1 2026 live dashboard.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={cn("h-full", kindAvenue.variable, costaBrisaScript.variable, costaBrisaSans.variable, "font-sans", geist.variable)}
    >
      <body className="min-h-full antialiased" suppressHydrationWarning>{children}</body>
    </html>
  )
}
