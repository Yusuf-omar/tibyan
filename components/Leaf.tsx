import type { RefObject } from 'react'
import { arabic, range } from '@/lib/format'
import type { Surah, SurahLink, Topic } from '@/lib/types'
import { Curl, HomeLink } from './Brand'
import { Text } from './Text'

/** What measuring the text tells us: how wide a page step is, which ayat each page holds, where notes go. */
export type Layout = { step: number; pages: [first: number, last: number][]; notes: { topic: number; page: number; y: number }[] }

type Props = {
  side: 'right' | 'left'; page: number; layout: Layout | null; surah: Surah; topics: Topic[]; basmala: string
  next?: SurahLink; flow?: RefObject<HTMLDivElement | null>
}

export const Leaf = ({ side, page, layout, surah, topics, basmala, next, flow }: Props) => {
  const seen = layout?.pages[page], over = layout !== null && !seen
  return (
    <article className={`leaf ${side}`} data-side={side}>
      <div className="head">{side === 'right' ? <><a className="index" href="/#list">الفهرس</a><span>{surah.name}</span></> : <HomeLink />}</div>
      <div className="view">
        <div className="flow" ref={flow} style={{ transform: layout?.step ? `translateX(${page * layout.step}px)` : undefined, visibility: over ? 'hidden' : undefined }}>
          <Text surah={surah} topics={topics} basmala={basmala} />
        </div>
      </div>
      {layout?.notes.filter((m) => m.page === page).map((m) => (
        <button key={m.topic} className="note" data-ayah={topics[m.topic].from} style={{ top: m.y }}>قصتها<Curl /></button>
      ))}
      {over && (
        <div className="over">
          <p>انتهت {surah.name}</p><Curl />
          <p className="hint">اضغط على أي آية لتقرأ تفسيرها</p>
          {next && <a className="plate" href={`/${next.n}/`}>{next.name}</a>}
        </div>
      )}
      {seen && (
        <div className="foot">
          <span>{range(seen[0], seen[1])}</span>
          <span>مصحف المدينة، صفحة {arabic(surah.pages[seen[0] - 1])}</span>
        </div>
      )}
    </article>
  )
}
