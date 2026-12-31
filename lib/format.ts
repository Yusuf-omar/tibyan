import type { Place, Story, Topic } from './types'

export const arabic = (n: number) => n.toLocaleString('ar-EG', { useGrouping: false })
export const range = (from: number, to: number) => (from === to ? `الآية ${arabic(from)}` : `الآيات ${arabic(from)} إلى ${arabic(to)}`)
export const place = (p: Place) => `${p.book === 'bukhari' ? 'صحيح البخاري' : 'صحيح مسلم'}، حديث ${arabic(p.n)}`
/** Several places, with each book named once. */
export const places = (list: Place[]) =>
  (['bukhari', 'muslim'] as const).map((book) => ({ book, ns: list.filter((p) => p.book === book).map((p) => p.n).sort((a, b) => a - b) })).filter((g) => g.ns.length)
    .map((g) => `${g.book === 'bukhari' ? 'صحيح البخاري' : 'صحيح مسلم'} (${g.ns.map(arabic).join('، ')})`).join('، ')
export const KIND = { reason: 'سبب النزول', about: 'فيمن نزلت' }

export const topicsOf = (stories: Story[]): Topic[] => {
  const topics: Topic[] = []
  for (const s of stories) {
    const t = topics.find((x) => x.from === s.from)
    if (t) { t.items.push(s); t.to = Math.max(t.to, s.to) } else topics.push({ from: s.from, to: s.to, items: [s] })
  }
  return topics
}
