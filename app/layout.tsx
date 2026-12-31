import type { Metadata, Viewport } from 'next'
import { Amiri, Amiri_Quran, Aref_Ruqaa, Noto_Nastaliq_Urdu } from 'next/font/google'
import './globals.css'

const quran = Amiri_Quran({ weight: '400', subsets: ['arabic'], variable: '--quran' })
const amiri = Amiri({ weight: ['400', '700'], subsets: ['arabic'], variable: '--amiri' })
const ruqaa = Aref_Ruqaa({ weight: ['400', '700'], subsets: ['arabic'], variable: '--ruqaa' })
const nastaliq = Noto_Nastaliq_Urdu({ weight: '700', subsets: ['arabic'], variable: '--nastaliq' })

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
      <body>{children}</body>
    </html>
  )
}
