// Finds narrations that say when an ayah came down. The rule is mechanical, not a judgement:
//   1. the hadith is in Sahih al-Bukhari or Sahih Muslim;
//   2. its own words announce the revelation right before quoting the ayah, or say "it came down about";
//   3. al-Wahidi also lists that ayah in his book on the occasions of revelation, or at least
//      two hadiths in the two Sahihs announce it.
// What passes 1 and 2 but not 3 goes to data/review.md and is not shown.
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { exclude, extra } from './stories-by-hand.mjs'
import { letters } from './text.mjs'

const bare = (s) => s.normalize('NFC').replace(/[\p{M}\u0640\u200E\u200F]/gu, '').replace(/[أإآٱ]/g, 'ا')
// Hadith books quote the Quran in everyday spelling; long vowels differ from the mushaf, consonants do not.
// "أن لا" is one word in the mushaf, and "الليل" is written there with one lam.
const bones = (s) => letters(s.replace(/أَ?نْ? لا?َ?ا/g, 'ألا')).replace(/ة/g, 'ت').replace(/[اٱءويىۥۦ]/g, '').replace(/ل{2,}/g, 'ل')

const REASON = 'reason', ABOUT = 'about'
// "...so God sent down", "...then it came down", "until it came down"
const BEFORE = /(?:فانزل|فنزل|فانزلت|فنزلت|وانزل|ثم انزل|ثم نزلت|ونزلت|حتى انزل|حتى نزلت|حتى انزلت)(?: \S+){0,7}$/
// "I think this ayah came down about that: {...}"
const BEFORE_ABOUT = /(?:نزلت|انزلت)(?: هذه الاية)? في (?!قوله)\S+(?: \S+){0,3}$/
const NOT = /(?:لما|حين|قبل ان|بعد ما|بعدما|كما|قد|يوم|اذا|ولما|فلما)(?: \S+){0,3}$/
const AFTER = /^\W*(?:\S+ ){0,4}?(?:نزلت|انزلت|نزل|انزل)(?: هذه الاية| ذلك)? في /

export const stories = async (surahs, source) => {
  const ayat = surahs.flatMap((s) => s.ayat.map((a, i) => ({ s: s.n, a: i + 1, b: bones(a.text) })))
  let all = ''; const starts = ayat.map((x) => { const at = all.length; all += x.b; return at })
  const at = (i) => { let lo = 0, hi = starts.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; starts[m] <= i ? (lo = m) : (hi = m - 1) } return ayat[lo] }
  const find = (quote) => {
    const q = bones(quote), out = []
    if (q.length < 5) return out
    for (let i = all.indexOf(q); i >= 0; i = all.indexOf(q, i + 1)) {
      const from = at(i), to = at(i + q.length - 1)
      if (from.s === to.s) out.push({ s: from.s, from: from.a, to: to.a })
    }
    return out
  }
  const wahidi = new Set()
  for (const s of surahs) for (const w of await source(`wahidi-${s.n}`)) wahidi.add(`${s.n}:${w.ayah}`)
  const listed = (m) => { for (let a = m.from; a <= m.to; a++) if (wahidi.has(`${m.s}:${a}`)) return true; return false }

  const books = {}
  for (const [book, first, last] of [['bukhari', 1, 97], ['muslim', 0, 56]]) {
    books[book] = []
    for (let n = first; n <= last; n++) books[book].push(...(await source(`${book}-${n}`)).hadiths)
    assert(books[book].length > 7000, `${book} is incomplete`)
  }

  const found = [], review = [], alone = []
  for (const book of ['bukhari', 'muslim']) {
    for (const h of books[book]) {
      const text = h.text.normalize('NFC')
      // "With this same chain, except that he said...": a note on the hadith before it, not a story.
      if (/بهذا الاسناد|بمثله|بنحوه|بمثل حديث/.test(bare(text))) continue
      const quotes = [...text.matchAll(/\{([^{}]+)\}/g)]
      quotes.forEach((q, k) => {
        const before = bare(text.slice(0, q.index)).replace(/[^\p{L}\s]/gu, ' ').replace(/\s+/g, ' ').trim().split(' ').slice(-12).join(' ')
        const after = bare(text.slice(q.index + q[0].length)).replace(/[^\p{L}\s]/gu, ' ').replace(/\s+/g, ' ').trim().split(' ').slice(0, 12).join(' ') + ' '
        const hit = before.match(BEFORE)
        const kind = hit && !NOT.test(before.slice(0, hit.index).trim()) ? REASON : AFTER.test(after) || BEFORE_ABOUT.test(before) ? ABOUT : null
        if (!kind) return
        let places = find(q[1])
        if (places.length > 1) { const w = places.filter(listed); if (w.length) places = w }
        const n = book === 'bukhari' ? h.hadithnumber : Math.floor(+h.arabicnumber)
        const entry = { book, n, id: h.hadithnumber, kind, text, cue: kind === REASON ? before.slice(hit.index) : AFTER.test(after) ? after.trim() : before, quote: q[1].trim() }
        if (places.length !== 1) return review.push({ ...entry, why: places.length ? `الآية تكررت في ${places.length} مواضع` : 'لم نجد الآية' })
        const m = places[0]
        // "... up to where He says {...}": the story covers the ayat in between.
        const next = quotes[k + 1]
        if (next && /(?:الى قوله|حتى بلغ|الى)\s*$/.test(bare(text.slice(q.index + q[0].length, next.index)).replace(/[^\p{L}\s]/gu, ' ').trim())) {
          const end = find(next[1]).filter((e) => e.s === m.s && e.to >= m.to && e.to - m.from < 25).sort((x, y) => x.to - y.to)[0]
          if (end) m.to = end.to
        }
        const row = { ...entry, ...m }
        ;(listed(m) ? found : alone).push(row)
      })
    }
  }
  // Not in al-Wahidi: a second hadith that announces the same ayah stands in for him.
  for (const r of alone) {
    const others = [...alone, ...found].filter((o) => o.kind === REASON && o.s === r.s && o.from <= r.to && r.from <= o.to && !(o.book === r.book && o.n === r.n))
    r.kind === REASON && others.length ? found.push(r) : review.push({ ...r, why: 'لم يذكرها الواحدي، ولم تأتِ إلا في حديث واحد' })
  }
  for (const e of extra) {
    const h = books[e.book].find((x) => x.hadithnumber === e.id)
    assert(h, `extra ${e.book} ${e.id}`)
    found.push({ ...e, n: e.book === 'bukhari' ? e.id : Math.floor(+h.arabicnumber), text: h.text.normalize('NFC'), cue: 'يدوي', quote: '' })
  }

  // One narration per ayat and Companion: al-Bukhari's chapter on tafsir first, then the rest of his
  // book, then Muslim; of equals, the shorter.
  // The others are listed as further places to find it.
  const companion = (t) => bare(t).match(/(?:عن|ان|سمعت) ((?:(?!عن |ان |قال)\S+ ){1,4}?)\W*رضي? الله عن/)?.[1].replace(/[^\p{L} ]/gu, '').trim() ?? ''
  const rank = (r) => (r.cue === 'يدوي' ? -1e6 : 0) + (r.kind === ABOUT ? 1e5 : 0) + (r.book === 'muslim' ? 6e4 : r.n >= 4474 && r.n <= 4977 ? 0 : 3e4) + r.text.length
  const kept = new Map()
  for (const r of found.sort((x, y) => rank(x) - rank(y))) {
    if (exclude.has(`${r.s}:${r.from}`) || exclude.has(`${r.book}:${r.id}:${r.s}:${r.from}`)) continue
    const same = [...kept.values()].filter((k) => k.s === r.s && k.from <= r.to && r.from <= k.to)
    const twin = same.find((k) => k.who === companion(r.text) || (k.from === r.from && same.length >= 2) || (k.book === r.book && k.id === r.id) || !companion(r.text))
    if (twin) { if (r.from === twin.from && twin.cue !== 'يدوي') twin.to = Math.max(twin.to, r.to); if (!(twin.book === r.book && twin.n === r.n) && !twin.also.some((x) => x.book === r.book && x.n === r.n)) twin.also.push({ book: r.book, n: r.n }); continue }
    kept.set(`${r.book}:${r.id}:${r.s}:${r.from}`, { ...r, who: companion(r.text), also: [] })
  }
  const list = [...kept.values()].sort((x, y) => x.s - y.s || x.from - y.from || rank(x) - rank(y))

  const line = (r) => `- **${r.s ?? '؟'}:${r.from ?? ''}${r.to > r.from ? '-' + r.to : ''}** ${r.book} ${r.n} (${r.id}) ${r.kind}${r.why ? ' — ' + r.why : ''}\n  - ${r.cue} | ${r.quote.slice(0, 90)}`
  await writeFile(new URL('../data/review.md', import.meta.url), `# مراجعة القصص\n\n## تظهر في الموقع (${list.length})\n\n${list.map(line).join('\n')}\n\n## لا تظهر (${review.length})\n\n${review.map(line).join('\n')}\n`)
  return list.map((r) => ({ s: r.s, from: r.from, to: r.to, kind: r.kind, book: r.book, n: r.n, ...cut(r.text), also: r.also }))
}

// ---------- where the chain ends ----------
// The chain is folded up to its last name, the Companion. Folding only hides: no letter is lost.
const FROM = /^(?:عن|سمعت) /, LINK = /^(?:ح )?و?(?:قالا? |قالوا )?(?:حدث|اخبر|انبا|سمع|عن )/
const chainEnd = (text) => {
  // Easiest when the text itself blesses the Companion.
  const mark = text.search(/ر\p{M}*ض\p{M}*[ىي]\p{M}*\s+ا\p{M}*ل\p{M}*ل\p{M}*ه\p{M}*\s+ع\p{M}*ن/u)
  const chain = mark > 0 ? text.slice(0, mark) : ''
  if (chain && chain.length < 320 && !/["{]/.test(chain)) {
    let at = 0
    for (const m of chain.matchAll(/(?<=^|[\s،])(?:ع\p{M}*ن|أ\p{M}*ن(?=\p{M}*\u0651)|س\p{M}*م\p{M}*ع\p{M}*ت)\p{M}*\s/gu)) at = m.index
    if (at) return at
  }
  // Otherwise walk its links, "he told us, ... from ..., from ...", to the first that says something else.
  let at = 0, pos = 0
  for (const piece of text.split('،')) {
    const start = pos + piece.search(/\S/), said = bare(piece).replace(/[^\p{L}\s]/gu, ' ').replace(/\s+/g, ' ').trim(), n = said.split(' ').length
    pos += piece.length + 1
    if (/["{]/.test(piece)) { if (FROM.test(said)) at = start; break }
    const speaks = / (?:قال|قالت|يقول|انه|ان|كان)(?: |$)(?!حدث|اخبر|سمع|ابن شهاب|ابو )/.test(said) && !/(?:حدثنا|حدثني|اخبرنا|اخبرني|حدثه|اخبره|سمع|سمعت)$/.test(said)
    const link = LINK.test(said) && n <= 14, aside = n <= 7 && /^(?:و|يعني|كلاهما|جميعا|واللفظ|كاتب|مولى|قال )/.test(said)
    if (FROM.test(said)) at = start
    if (speaks || !(link || aside)) break
  }
  return at
}

// ---------- typesetting: quotation marks and paragraphs only, every letter stays ----------
export const cut = (text) => {
  let open = false
  const set = (s) => s.replace(/[\u200E\u200F]/g, '')
    .replace(/\s*"\s*/g, () => ((open = !open) ? ' «' : '» '))
    .replace(/\{\s*/g, '﴿').replace(/\s*\}/g, '﴾').replace(/\s+([.،])/g, '$1').replace(/\s+/g, ' ').trim()
  const at = chainEnd(text)
  const isnad = set(text.slice(0, at)); open = false
  const matn = set(text.slice(at))
  assert.equal(letters(isnad + matn), letters(text), 'typesetting changed a narration')
  return { isnad, matn: matn.split(/(?<=\.)\s+/).filter((p) => /\p{L}/u.test(p)) }
}
