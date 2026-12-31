// Fills the pages in src/ with sourced text and the shared look. No sacred text is typed by hand.
// Run: node design/build.mjs   (delete a file in sources/ to fetch it again)
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

const here = (path) => new URL(path, import.meta.url)
await mkdir(here('sources/'), { recursive: true })
// Every source is kept in the project, so the site never depends on someone else's server.
const get = async (name, url) => {
  const file = here(`sources/${name}.json`)
  try { return JSON.parse(await readFile(file, 'utf8')) } catch (e) { if (e.code !== 'ENOENT') throw e }
  const r = await fetch(url)
  assert(r.ok, `${r.status} ${url}`)
  const data = await r.json()
  await writeFile(file, JSON.stringify(data, null, 1))
  return data
}
const nfc = (s) => s.normalize('NFC') // sources order the marks differently
const digits = (n) => n.toLocaleString('ar-EG', { useGrouping: false })

// ---------- Quran ----------
// Letters only: the two editions encode the same marks differently.
// shortcut: this proves letters and tanween match, not every vowel; compare all marks before launch.
const letters = (s) => s.normalize('NFD').replace(/[^\p{L}]|\u0640/gu, '').replace(/ى/g, 'ي')
  .replace(/ءا/g, 'ا') // "الآ" is written with a separate hamza in one edition and a joined one in the other
// The Tanzil edition writes "open" tanween as tanween + small meem, which the font draws as a real
// meem (a wrong recitation mark). Use Unicode's own open tanween signs instead, then require
// the same tanween kinds, in the same order, as the King Fahd Complex encoding.
const OPEN = { '\u064B\u06ED': '\u08F0', '\u064C\u06ED': '\u08F1', '\u064D\u06E2': '\u08F2' }
const tanween = (s, open) =>
  [...s.matchAll(/[\u08F0-\u08F2\u0656\u0657\u065E\u06ED\u06E2]/g)].map(([c]) => open[c] ?? 'meem')

// Pause signs vary between printed editions (6 ayat of an-Nur). Follow the King Fahd Complex:
// drop the ones in the Tanzil copy and carry over the Complex's, word by word.
const PAUSE = /[\u06D6-\u06DB]/g, QUARTER = '\u06DE'
const words = (s) => s.split(/\s+/).filter((w) => /\p{L}/u.test(w))
const withPauses = (text, theirs, at) => {
  const ours = words(text), other = words(theirs)
  assert.equal(ours.length, other.length, `word count differs in ${at}`)
  assert.equal(text.startsWith(QUARTER), theirs.startsWith(QUARTER), `quarter sign differs in ${at}`)
  const out = ours.map((w, i) => {
    assert.equal(letters(w), letters(other[i]), `word ${i + 1} differs in ${at}`)
    return w.replace(PAUSE, '') + (other[i].match(PAUSE) ?? []).join('')
  }).join(' ')
  assert.deepEqual(out.match(PAUSE), theirs.match(PAUSE), `pause signs differ in ${at}`)
  return text.startsWith(QUARTER) ? `${QUARTER} ${out}` : out
}

const quran = async (surah) => {
  const [tanzil, qpc] = await Promise.all([
    get(`quran-${surah}-tanzil`, `https://api.alquran.cloud/v1/surah/${surah}/quran-uthmani`),
    get(`quran-${surah}-qpc`, `https://api.quran.com/api/v4/verses/by_chapter/${surah}?fields=text_qpc_hafs&words=false&per_page=300`),
  ])
  const ayat = tanzil.data.ayahs.map((a) => a.text.replace(/^\uFEFF/, '').trim())
  assert(ayat[0].startsWith(basmala), 'expected basmala before ayah 1')
  ayat[0] = ayat[0].slice(basmala.length).trim()
  assert.equal(ayat.length, tanzil.data.numberOfAyahs)
  assert.equal(qpc.verses.length, ayat.length)
  return ayat.map((raw, i) => {
    const theirs = qpc.verses[i].text_qpc_hafs, at = `${surah}:${i + 1}`
    const text = raw.replace(/\u064B\u06ED|\u064C\u06ED|\u064D\u06E2/g, (m) => OPEN[m])
    assert.equal(letters(text), letters(theirs), `letters differ in ${at}`)
    assert.deepEqual(
      tanween(text, { '\u08F0': 'a', '\u08F1': 'u', '\u08F2': 'i' }),
      tanween(theirs, { '\u0657': 'a', '\u065E': 'u', '\u0656': 'i' }), `tanween differs in ${at}`)
    return withPauses(text, theirs, at)
  })
}
const basmala = (await get('quran-1-1-tanzil', 'https://api.alquran.cloud/v1/ayah/1:1/quran-uthmani')).data.text.replace(/^\uFEFF/, '').trim()

const marker = (n) => `<span class="aya" role="img" aria-label="آية ${n}"><svg viewBox="-50 -50 100 100" aria-hidden="true"><use href="#disc"/></svg><b aria-hidden="true">${digits(n)}</b></span>`
const withMarker = (text, n) => text.replace(/\S+$/, (last) => `<span class="end">${last}&nbsp;${marker(n)}</span>`)

// ---------- Narrations ----------
// from/to cut the quoted part out of the hadith; what comes before `from` is offered as the chain.
const hadith = async ({ book, id, from, to }) => {
  const url = `https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-${book}/${id}.json`
  const text = nfc((await get(`${book}-${id}`, url)).hadiths[0].text)
  const start = text.indexOf(nfc(from))
  assert(start >= 0, `start not found in ${book} ${id}`)
  const stop = to ? text.indexOf(nfc(to), start) + nfc(to).length : text.length
  assert(stop > start, `end not found in ${book} ${id}`)
  let open = false
  const typeset = (s) =>
    s.replace(/[\u200E\u200F]/g, '')
      .replace(/\s*"\s*/g, () => ((open = !open) ? ' «' : '» '))
      .replace(/\{\s*/g, '﴿').replace(/\s*\}/g, '﴾')
      .replace(/\s+([.،])/g, '$1').trim()
  const isnad = typeset(text.slice(0, start)), matn = typeset(text.slice(start, stop))
  assert.equal(letters(isnad + matn), letters(text.slice(0, stop)), 'typesetting changed the hadith')
  return { isnad, matn, html: matn.split(/(?<=\.)\s+/).map((p) => `<p>${p}</p>`).join('\n') }
}

const masad = await quran(111)
const safa = await hadith({ book: 'bukhari', id: 4801, from: 'عَنِ ابْنِ عَبَّاسٍ' })
const excerptFrom = safa.matn.indexOf(nfc('صَعِدَ')), excerptEnd = nfc('قُرَيْشٌ')
const excerpt = safa.matn.slice(excerptFrom, safa.matn.indexOf(excerptEnd) + excerptEnd.length)
assert(excerptFrom > 0 && excerpt.endsWith(excerptEnd), 'excerpt not found')

const nur = await quran(24)
const REASON = 'سبب النزول', AFTER = 'موقف بعد النزول'
const stories = [
  { ayat: [6, 9], kind: REASON, book: 'bukhari', id: 4747, from: 'عَنِ ابْنِ عَبَّاسٍ', source: 'صحيح البخاري، كتاب تفسير القرآن، حديث ٤٧٤٧' },
  { ayat: [11, 20], kind: REASON, book: 'bukhari', id: 4750, from: 'أَنَّ عَائِشَةَ ـ رضى الله عنها ـ زَوْجَ', source: 'صحيح البخاري، كتاب تفسير القرآن، حديث ٤٧٥٠' },
  { ayat: [22, 22], kind: REASON, book: 'bukhari', id: 4750, from: 'قَالَ أَبُو بَكْرٍ الصِّدِّيقُ', to: 'لاَ أَنْزِعُهَا مِنْهُ أَبَدًا', part: true, source: 'صحيح البخاري، كتاب تفسير القرآن، جزء من حديث ٤٧٥٠' },
  { ayat: [31, 31], kind: AFTER, book: 'bukhari', id: 4758, from: 'عَنْ عَائِشَةَ', source: 'صحيح البخاري، كتاب تفسير القرآن، حديث ٤٧٥٨' },
  { ayat: [33, 33], kind: REASON, book: 'muslim', id: 7553, from: 'عَنْ جَابِرٍ', source: 'صحيح مسلم، كتاب التفسير، حديث ٣٠٢٩' },
]
const range = ([a, b]) => (a === b ? `الآية ${digits(a)}` : `الآيات ${digits(a)} إلى ${digits(b)}`)
const told = await Promise.all(stories.map(hadith))

const nurAyat = nur.map((text, i) => {
  const n = i + 1, s = stories.findIndex(({ ayat: [a, b] }) => n >= a && n <= b)
  if (s < 0) return `<span class="ayah" data-n="${n}">${withMarker(text, n)}</span>`
  // Opening words in red ink mark where a story begins.
  const marked = n === stories[s].ayat[0] ? text.replace(/^\S+\s\S+/, '<span class="over">$&</span>') : text
  return `<span class="ayah told" data-n="${n}" data-story="${s}">${withMarker(marked, n)}</span>`
})
const nurStories = stories.map((s, i) => `<article data-story="${i}" data-kind="${s.kind === AFTER ? 'موقف' : 'قصتها'}" hidden>
<h2>${s.kind}</h2><p class="range">${range(s.ayat)}</p>
<div class="matn">${told[i].html}</div>
<p class="source">${s.source}</p>${s.part ? '' : `
<details><summary>أول السند</summary><p>${told[i].isnad}</p></details>`}
</article>`).join('\n')
const nurList = stories.map((s, i) => `<li><button data-open="${i}"><b>${range(s.ayat)}</b><span>${s.kind}</span></button></li>`).join('')

// ---------- Pages ----------
const src = (name) => readFile(here(`src/${name}`), 'utf8')
const NAME = '<span class="name">تبيان</span>' // the name lives here only
const fill = {
  FONTS: `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Amiri+Quran&family=Amiri:wght@400;700&family=Aref+Ruqaa:wght@400;700&family=Noto+Nastaliq+Urdu:wght@700&display=swap">`,
  THEME: await src('theme.css'),
  DEFS: await src('defs.svg'),
  MANUSCRIPT: await src('manuscript.js'),
  NAME,
  HOME: `<a class="home" href="index.html" aria-label="تبيان، الصفحة الرئيسية">${NAME}</a>`,
  CURL: 'M116 7C92 1 60 13 34 8 18 5 6 10 10 16c4 6 16 1 12-5',
  BASMALA: basmala,
  AYAH: masad[0],
  AYAT: masad.map((a, i) => `<span class="ayah">${withMarker(a, i + 1)}</span>`).join(' '),
  EXCERPT: excerpt,
  ISNAD: safa.isnad,
  MATN: safa.html,
  NURAYAT: nurAyat.join(' '),
  NURSTORIES: nurStories,
  NURLIST: nurList,
  NURCOUNT: digits(stories.length),
}
for (const page of ['index', 'masad', 'nur', 'logo', 'assets']) {
  let html = await src(`${page}.template.txt`)
  for (const [k, v] of Object.entries(fill)) html = html.replaceAll(`{{${k}}}`, () => v)
  assert(!/\{\{[A-Z]+\}\}/.test(html), `unfilled placeholder in ${page}`)
  await writeFile(here(`${page}.html`), html)
  console.log(`ok: ${page}.html`)
}
