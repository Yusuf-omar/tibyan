/** title: the name with its vowel signs, for the heading. name: plain, for links and labels. */
export type Surah = { n: number; title: string; name: string; makki: boolean; ayat: string[]; pages: number[] }
export type SurahLink = { n: number; name: string; count: number; stories: number }
export type Place = { book: 'bukhari' | 'muslim'; n: number }
export type Story = Place & { s: number; from: number; to: number; kind: 'reason' | 'about'; isnad: string; matn: string[]; also: Place[] }
/** Narrations that share an opening ayah are read together. */
export type Topic = { from: number; to: number; items: Story[] }
