// Checks the saved sources against each other and writes the site's data.
// Any disagreement stops the build: nothing here is corrected by hand.
import assert from 'node:assert/strict'
import { access, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { normal } from '../lib/search.ts'
import { stories } from './stories.mjs'
import { fromComplex, letters, marks, words } from './text.mjs'

const root = new URL('../', import.meta.url)
const source = async (name) => JSON.parse(await readFile(new URL(`data/sources/${name}.json`, root), 'utf8'))

// ---------- Quran ----------
// The Tanzil edition writes "open" tanween as tanween + small meem, which the font draws as a real
// meem (a wrong recitation mark). Use Unicode's own open tanween signs instead.
const OPEN = { '\u064B\u06ED': '\u08F0', '\u064C\u06ED': '\u08F1', '\u064D\u06E2': '\u08F2' }
// Before a baa the tanween becomes a meem: the mushaf shows one vowel and a small meem, not two.
const TO_MEEM = { '\u064B\u06E2': '\u064E\u06E2', '\u064C\u06E2': '\u064F\u06E2', '\u064D\u06ED': '\u0650\u06ED' }

// Pause signs vary between printed editions. Follow the King Fahd Complex, word by word.
const PAUSE = /[\u06D6-\u06DB]/g, QUARTER = '\u06DE', SAJDA = '\u06E9'
const TAIL = /[\u06D6-\u06DC]+$/ // pause signs and the short silence, which close a word
const merge = (text, theirs, at) => {
  const ours = words(text), other = words(theirs)
  assert.equal(ours.length, other.length, `${at}: word count`)
  const out = ours.map((w, i) => {
    assert.equal(letters(w), letters(other[i]), `${at}: word ${i + 1}`)
    // A hamza under its letter, as in "تلقآئ", is written above it in the Tanzil copy.
    if (other[i].includes('\u0655')) w = w.normalize('NFC').replace(/ئ([\u0650\u08F2])/, 'ى$1\u0655').replace(/ؤ(\u0650)/, 'و$1\u0655')
    const word = w.replace(PAUSE, '').replace(SAJDA, '').replace(TAIL, '') + (other[i].match(TAIL)?.[0] ?? '')
    assert.equal(marks(word), marks(fromComplex(other[i])), `${at}: vowel signs of word ${i + 1}, ${word} / ${other[i]}`)
    return word
  }).join(' ')
  assert.deepEqual(out.match(PAUSE), theirs.match(PAUSE), `${at}: pause signs`)
  return (theirs.includes(QUARTER) ? QUARTER + ' ' : '') + out + (theirs.includes(SAJDA) ? ' ' + SAJDA : '')
}

const all = (name) => Promise.all(Array.from({ length: 114 }, async (_, i) => (await source(`${name}-${i + 1}`)).data))
// Twelve places where the Tanzil copy spells, marks or spaces a word differently from the Madinah mushaf.
// The Complex's text and QuranEnc's agree in all of them, so they are followed.
const together = ['مَا لِىَ', 'مَالِىَ'], apart = ['بَعْدَمَا', 'بَعْدَ مَا'], companions = ['صَىٰحِ', 'صَٰحِ']
const MADINAH = {
  '2:72': ['\u0631\u064E\u0670\u0654\u0652', '\u0631\u064E\u0670\u0621\u0652'], '2:181': apart, '8:6': apart, '13:37': apart, '12:39': companions, '12:41': companions,
  '15:7': ['\u0648\u0652 \u0645\u064E\u0627', '\u0648\u0652\u0645\u064E\u0627'], '17:7': ['\u0633\u064F\u06E5\u0653', '\u0633\u064F'], '27:20': together, '36:22': together,
  '12:11': ['\u06EB', '\u06EC'], '52:37': ['\u06E3', '\u06DC'],
}
const followMadinah = (text, at) => {
  if (!MADINAH[at]) return text
  const [from, to] = MADINAH[at]
  if (!text.includes(from)) throw Error(`${at}: the word to respell was not found, ${[...text].map((c) => c.codePointAt(0).toString(16)).join(' ')}`)
  return text.replace(from, to)
}

const tanzil = await all('tanzil')
const basmala = tanzil[0].ayahs[0].text.replace(/^\uFEFF/, '').trim()
const problems = [], surahs = []
for (const s of tanzil) {
  const qpc = (await source(`qpc-${s.number}`)).verses
  assert.equal(qpc.length, s.ayahs.length, `${s.number}: ayah count`)
  const ayat = s.ayahs.map((a, i) => {
    let text = a.text.replace(/^\uFEFF/, '').trim()
    // Tanzil opens every surah but al-Fatiha and at-Tawba with the basmala, before ayah 1.
    if (i === 0 && s.number !== 1 && s.number !== 9) {
      const four = text.split(' ').slice(0, 4).join(' ')
      assert.equal(letters(four), letters(basmala), `${s.number}: basmala`)
      text = text.split(' ').slice(4).join(' ')
    }
    const theirs = qpc[i].text_qpc_hafs, at = `${s.number}:${i + 1}`
    text = followMadinah(text, at).replace(/\u064B\u06ED|\u064C\u06ED|\u064D\u06E2/g, (m) => OPEN[m]).replace(/([\u064B-\u064D])(\u0651?)([\u06E2\u06ED])/g, (m, v, shadda, meem) => { const to = TO_MEEM[v + meem]; return to ? to[0] + shadda + to[1] : m })
    try {
      return { text: merge(text, theirs, at), page: qpc[i].page_number }
    } catch (e) { problems.push(e.message.split('\n')[0] + '\n   ' + text + '\n   ' + theirs) }
  })
  const title = s.name.replace(/^\uFEFF/, '').trim().replace(/\u06E1/g, '\u0652')
  surahs.push({ n: s.number, title, name: title.normalize('NFC').replace(/[\p{M}\u0640]/gu, '').replace(/ٱ/g, 'ا'), makki: s.revelationType === 'Meccan', ayat })
}
assert.equal(problems.length, 0, `Quran text differs in ${problems.length} ayat:\n${problems.slice(0, 40).join('\n')}`)
assert.equal(surahs.reduce((t, s) => t + s.ayat.length, 0), 6236)

// ---------- Tafsir ----------
const tafsir = await Promise.all(surahs.map(async (s) => {
  const rows = (await source(`mukhtasar-${s.n}`)).result
  assert.equal(rows.length, s.ayat.length, `${s.n}: tafsir rows`)
  return rows.map((r, i) => {
    assert.equal(+r.aya, i + 1)
    // The tafsir travels with its own copy of the ayah: it must be the same ayah.
    assert.equal(letters(r.arabic_text), letters(s.ayat[i].text), `${s.n}:${i + 1}: tafsir is for another ayah`)
    assert(r.translation.trim(), `${s.n}:${i + 1}: empty tafsir`)
    return r.translation.trim()
  })
}))

// ---------- Narrations ----------
const told = await stories(surahs, source)

// ---------- Search ----------
const simple = (await all('simple')).map((s, i) => {
  assert.equal(s.ayahs.length, surahs[i].ayat.length, `${s.number}: simple text`)
  return s.ayahs.map((a, k) => {
    const plain = normal(a.text.replace(/^\uFEFF/, ''))
    return k === 0 && s.number !== 1 && s.number !== 9 ? plain.replace(/^بسم الله الرحمن الرحيم /, '') : plain
  })
})
const index = {
  text: surahs.map((s) => s.ayat.map((a) => a.text)), plain: simple,
  stories: told.map((t) => ({ s: t.s, from: t.from, to: t.to, plain: normal(t.matn.join(' ')) })),
}

// ---------- Write ----------
const write = async (path, data) => writeFile(new URL(path, root), JSON.stringify(data))
await rm(new URL('public/data/', root), { recursive: true, force: true })
await mkdir(new URL('public/data/tafsir/', root), { recursive: true })
await write('data/quran.json', { basmala, surahs: surahs.map((s) => ({ ...s, ayat: s.ayat.map((a) => a.text), pages: s.ayat.map((a) => a.page) })) })
await write('data/stories.json', told)
await write('public/data/search.json', index)
await Promise.all(tafsir.map((rows, i) => write(`public/data/tafsir/${i + 1}.json`, rows)))
const missing = process.argv.includes('--no-cards') ? [] : (await Promise.all([...new Set(told.map((t) => `${t.s}-${t.from}`))].map((k) => access(new URL(`public/cards/${k}.jpg`, root)).then(() => null, () => k)))).filter(Boolean)
assert.equal(missing.length, 0, `these stories have no share picture, run node scripts/cards.mjs: ${missing.join(', ')}`)
console.log(`ok: 114 surahs, 6236 ayat, ${told.length} narrations`)
