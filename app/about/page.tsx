import type { Metadata } from 'next'
import { Curl, HomeLink, Report } from '@/components/Brand'
import './about.css'

export const metadata: Metadata = { title: 'عن تبيان ومصادره', description: 'من أين جاءت نصوص تبيان، وكيف اختيرت القصص.' }

export default function About() {
  return (
    <main className="about-page">
      <HomeLink /><Curl />
      <h1>عن تبيان ومصادره</h1>
      <p>تبيان مصحف تقرأ فيه، وبجانب الآية القصة التي نزلت فيها وتفسيرها. كل نص ديني هنا منقول من مصدره كما هو، ولم يكتب أحد في الموقع تفسيرًا أو ملخصًا من عنده.</p>

      <h2>نص القرآن</h2>
      <p>برواية حفص عن عاصم. الحروف والتشكيل من نص <a href="https://tanzil.net">مشروع تنزيل</a>، وعلامات الوقف وأرقام الصفحات على مصحف المدينة، من <a href="https://quran.com">Quran.com</a>. يُقارن النصان حرفًا حرفًا وحركة حركة قبل كل تحديث، وأي اختلاف يوقف النشر. الخط الذي فوق كلمات السجدة في المصحف المطبوع لا يظهر هنا.</p>

      <h2>القصص</h2>
      <p>تظهر القصة إذا اجتمعت فيها ثلاثة شروط:</p>
      <ul>
        <li>أن يكون الحديث في صحيح البخاري أو صحيح مسلم.</li>
        <li>أن يصرّح لفظ الحديث نفسه بنزول الآية.</li>
        <li>أن يذكر الإمام الواحدي الآية في كتابه «أسباب نزول القرآن»، أو يأتي ذكر نزولها في حديثين على الأقل من الصحيحين.</li>
      </ul>
      <p>لذلك غياب القصة عن آية لا يعني أنها بلا سبب نزول، بل يعني أننا لم نجد لها رواية بهذه الشروط. اختيار المواضع آلي، ولم يراجعه متخصص بعد.</p>
      <p>نصوص الأحاديث من <a href="https://github.com/fawazahmed0/hadith-api">Hadith API</a>، وكتاب الواحدي من <a href="https://github.com/spa5k/tafsir_api">Tafsir API</a>.</p>

      <h2>التفسير</h2>
      <p>«المختصر في تفسير القرآن الكريم»، من <a href="https://quranenc.com/ar/browse/arabic_mokhtasar">موسوعة القرآن الكريم QuranEnc.com</a>، الإصدار 1.0.0، بلا أي تعديل.</p>

      <h2>الخطوط والشكل</h2>
      <p>الآيات بخط Amiri Quran، والعناوين بخط Aref Ruqaa، والاسم بخط Noto Nastaliq Urdu، وكلها برخصة SIL Open Font License المفتوحة. وألوان الصفحات من مصاحف مخطوطة قديمة، أقربها <a href="https://www.metmuseum.org/art/collection/search/447781">مصحف من القرن السابع الهجري</a> في متحف المتروبوليتان.</p>
      <Report at="الموقع" />
    </main>
  )
}
