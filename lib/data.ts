// Read while building only; the browser never downloads these whole files.
import quran from '@/data/quran.json'
import told from '@/data/stories.json'
import { topicsOf } from './format'
import type { Story, Surah, SurahLink } from './types'

export const basmala = quran.basmala
export const surahs = quran.surahs as Surah[]
export const stories = told as Story[]
export const storiesOf = (n: number) => stories.filter((s) => s.s === n)
export const links: SurahLink[] = surahs.map((s) => ({ n: s.n, name: s.name, count: s.ayat.length, stories: topicsOf(storiesOf(s.n)).length }))
