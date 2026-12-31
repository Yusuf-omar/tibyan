import { memo } from 'react'
import { arabic } from '@/lib/format'
import type { Surah, Topic } from '@/lib/types'

/** The gold flower that closes an ayah. */
const Marker = ({ n }: { n: number }) => (
  <span className="aya" role="img" aria-label={`آية ${n}`}>
    <svg viewBox="-50 -50 100 100" aria-hidden="true"><path d="M0-46C15-50 26-40 23-31 34-36 47-26 44-11 54-2 50 16 38 20 40 34 26 45 13 39 6 50-10 49-16 39-30 43-42 31-38 18-50 11-51-6-41-13-43-28-29-38-20-32-19-43-10-48 0-46Z" /></svg>
    <b aria-hidden="true">{arabic(n)}</b>
  </span>
)

const Ayah = ({ n, text, topic }: { n: number; text: string; topic?: Topic }) => {
  const words = text.split(' '), last = words.pop()
  // The opening words of a story are in red ink.
  const red = topic?.from === n ? words.splice(0, words[0] === '۞' ? 3 : 2) : []
  return (
    <span className={topic ? 'ayah told' : 'ayah'} data-n={n}>
      {red.length > 0 && <><span className="opening">{red.join(' ')}</span>{' '}</>}
      {words.length > 0 && words.join(' ') + ' '}
      {/* The last word and the flower never part. */}
      <span className="end">{last}&nbsp;<Marker n={n} /></span>
    </span>
  )
}

/** A short surah is set one ayah to a line. */
const short = (s: Surah) => s.ayat.length <= 8 && s.ayat.join(' ').length < 520

type Props = { surah: Surah; topics: Topic[]; basmala: string }

/** The whole surah as one running text. Leaves are windows onto it. */
export const Text = memo(function Text({ surah, topics, basmala }: Props) {
  return (
    <>
      <header className="unwan"><h1>{surah.title}</h1><p>{surah.makki ? 'مكية' : 'مدنية'}، وآياتها {arabic(surah.ayat.length)}</p></header>
      {topics.length > 1 && <button className="toc" data-list>قصص هذه السورة ({arabic(topics.length)})</button>}
      {/* In al-Fatiha the basmala is ayah 1; at-Tawba has none. */}
      {surah.n !== 1 && surah.n !== 9 && <p className="basmala">{basmala}</p>}
      <p className={short(surah) ? 'lines' : undefined}>{surah.ayat.map((text, i) => {
        const n = i + 1
        return [<Ayah key={n} n={n} text={text} topic={topics.find((t) => t.from === n) ?? topics.find((t) => n >= t.from && n <= t.to)} />, ' ']
      })}</p>
    </>
  )
})
