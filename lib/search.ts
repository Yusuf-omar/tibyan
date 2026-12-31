import type { SurahLink } from './types'

/** text: the ayah as in the mushaf. plain: the same ayah in everyday spelling, only for matching. */
export type Index = { text: string[][]; plain: string[][]; stories: { s: number; from: number; to: number; plain: string }[] }
export type Results = { surahs: SurahLink[]; ayat: { s: number; a: number }[]; total: number; stories: Index['stories'] }

export const normal = (s: string) =>
  s.normalize('NFC').replace(/[\p{M}\u0640]/gu, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

const bareName = (s: string) => normal(s).replace(/^سوره /, '')
const LIMIT = 40

export const search = (query: string, links: SurahLink[], index: Index | null): Results => {
  const q = normal(query), none = { surahs: [], ayat: [], total: 0, stories: [] }
  if (!q) return none
  const named = (name: string) => {
    const n = bareName(name)
    const all = links.filter((l) => bareName(l.name).includes(n) || bareName(l.name).replace(/^ال/, '') === n)
    // An exact name first: "النور" before a longer name that contains it.
    return all.sort((a, b) => +(bareName(b.name).replace(/^ال/, '') === n.replace(/^ال/, '')) - +(bareName(a.name).replace(/^ال/, '') === n.replace(/^ال/, '')) || a.n - b.n)
  }
  // "النور 35", "سورة النور آية 35" or "24:35"
  const at = q.match(/^(.+?) (?:(?:ال)?ايه )?(\d+)$/)
  if (at) {
    const s = /^\d+$/.test(at[1]) ? links[+at[1] - 1] : named(at[1])[0], a = +at[2]
    return s && a >= 1 && a <= s.count ? { ...none, ayat: [{ s: s.n, a }], total: 1 } : none
  }
  if (/^\d+$/.test(q)) return { ...none, surahs: links.filter((l) => l.n === +q) }
  if (q.length < 2) return none
  const ayat: Results['ayat'] = []; let total = 0
  index?.plain.forEach((rows, s) => rows.forEach((p, a) => { if (p.includes(q) && ++total <= LIMIT) ayat.push({ s: s + 1, a: a + 1 }) }))
  return { surahs: named(q), ayat, total, stories: index?.stories.filter((x) => x.plain.includes(q)).slice(0, 12) ?? [] }
}
