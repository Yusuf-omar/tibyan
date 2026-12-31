import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import { Monitor } from '@/components/Monitor'
import './globals.css'

// Cut down to the letters the site uses by scripts/fonts.py. Two are fetched first, the rest when needed.
const quran = localFont({ src: './fonts/quran.woff2', variable: '--quran', display: 'block' })
const amiri = localFont({ src: './fonts/amiri.woff2', variable: '--amiri', display: 'swap', preload: false })
const ruqaa = localFont({ src: [{ path: './fonts/ruqaa.woff2', weight: '400' }, { path: './fonts/ruqaa-bold.woff2', weight: '700' }], variable: '--ruqaa', display: 'swap', preload: false })
const nastaliq = localFont({ src: './fonts/name.woff2', variable: '--nastaliq', display: 'swap' })

// The address people share. Change it here if the site moves to its own domain.
const SITE = 'https://tibyan-mushaf.vercel.app'

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: 'تبيان', template: '%s - تبيان' },
  description: 'اقرأ القرآن الكريم، واعرف القصة التي نزلت فيها الآية من مصادرها.',
}
export const viewport: Viewport = { themeColor: '#e2c99f' }

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={`${quran.variable} ${amiri.variable} ${ruqaa.variable} ${nastaliq.variable}`}>
      <body><Monitor />{children}</body>
    </html>
  )
}
