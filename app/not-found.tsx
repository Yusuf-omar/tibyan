import { Curl, HomeLink } from '@/components/Brand'
import './about/about.css'

export default function NotFound() {
  return (
    <main className="about-page">
      <HomeLink /><Curl />
      <h1>هذه الصفحة غير موجودة</h1>
      <p>ربما كُتب الرابط ناقصًا. <a href="/">ارجع إلى الفهرس</a> وابحث باسم السورة أو بالآية.</p>
    </main>
  )
}
