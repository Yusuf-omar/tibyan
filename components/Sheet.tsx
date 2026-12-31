import { useEffect, useRef, useState } from 'react'
import { arabic, KIND, place, places, range } from '@/lib/format'
import { report } from '@/lib/report'
import type { Story, Surah, Topic } from '@/lib/types'
import { Report } from './Brand'
import { Share } from './Share'

export type Open = { ayah: number; topic?: Topic; tab: 'story' | 'tafsir' | 'list' }

const Narration = ({ story }: { story: Story }) => (
  <section className="narration">
    <h2>{KIND[story.kind]}</h2>
    <p className="range">{range(story.from, story.to)}</p>
    <div className="matn">{story.matn.map((p, i) => <p key={i}>{p}</p>)}</div>
    <p className="source">{place(story)}{story.also.length > 0 && <><br />وجاءت أيضًا في: {places(story.also)}</>}</p>
    {story.isnad && <details><summary>أول السند</summary><p>{story.isnad}</p></details>}
  </section>
)

/** The tafsir of one surah is fetched the first time it is needed. */
const useTafsir = (n: number, wanted: boolean) => {
  const [rows, setRows] = useState<string[] | null>(null), [failed, setFailed] = useState(false), [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!wanted || rows) return
    const stop = new AbortController()
    setFailed(false)
    fetch(`/data/tafsir/${n}.json`, { signal: stop.signal })
      .then((r) => { if (!r.ok) throw Error(String(r.status)); return r.json() })
      .then(setRows)
      .catch((e) => { if (!stop.signal.aborted) { setFailed(true); report('tafsir did not load', { surah: String(n), why: String(e) }) } })
    return () => stop.abort()
  }, [n, wanted, rows, attempt])
  return { rows, failed, retry: () => setAttempt((a) => a + 1) }
}

type Props = {
  open: Open | null; cover: 'left' | 'right'; surah: Surah; topics: Topic[]
  onShow: (ayah: number, tab?: Open['tab']) => void; onTab: (tab: 'story' | 'tafsir') => void; onList: () => void; onClose: () => void
}

/** A loose slip laid on the page opposite the ayah (at the foot of the screen on a phone). */
export const Sheet = ({ open, cover, surah, topics, onShow, onTab, onList, onClose }: Props) => {
  const box = useRef<HTMLElement>(null), scroll = useRef<HTMLDivElement>(null)
  // Keep the last contents while the slip slides away.
  const [shown, setShown] = useState<Open | null>(open)
  if (open && open !== shown) setShown(open)
  const tafsir = useTafsir(surah.n, open?.tab === 'tafsir')
  const { ayah = 0, topic, tab = 'list' } = shown ?? {}

  useEffect(() => { if (scroll.current) scroll.current.scrollTop = 0 }, [ayah, tab])
  useEffect(() => { if (open) box.current?.focus({ preventScroll: true }) }, [open])

  const at = topic ? topics.indexOf(topic) : -1
  const steps = tab === 'story' ? { back: topics[at - 1]?.from, next: topics[at + 1]?.from, word: 'القصة' }
    : tab === 'tafsir' ? { back: ayah > 1 ? ayah - 1 : undefined, next: ayah < surah.ayat.length ? ayah + 1 : undefined, word: 'الآية' } : null

  return (
    <aside className={`slip at-${cover} ${open ? '' : 'away'}`} ref={box} tabIndex={-1} aria-label={tab === 'list' ? 'قصص السورة' : `${surah.name}، الآية ${arabic(ayah)}`} inert={!open}>
      <div className="bar">
        <div className="tabs">
          {tab !== 'list' && topic && <button aria-pressed={tab === 'story'} onClick={() => onTab('story')}>القصة</button>}
          {tab !== 'list' && <button aria-pressed={tab === 'tafsir'} onClick={() => onTab('tafsir')}>التفسير</button>}
          {tab === 'list' && <h2>قصص السورة</h2>}
        </div>
        <button onClick={onClose}>إغلاق</button>
      </div>

      <div className="scroll" ref={scroll}><div className="column">
        {tab === 'list' && <ol>{topics.map((t) => (
          <li key={t.from}><button onClick={() => onShow(t.from, 'story')}><b>{range(t.from, t.to)}</b><span>{KIND[t.items[0].kind]}</span></button></li>
        ))}</ol>}
        {tab === 'story' && topic && <>{topic.items.map((s) => <Narration key={s.book + s.n} story={s} />)}<Share surah={surah} topic={topic} /></>}
        {tab === 'tafsir' && (
          <section>
            <h2>التفسير</h2>
            <p className="range">{range(ayah, ayah)}</p>
            {tafsir.rows ? <p className="matn">{tafsir.rows[ayah - 1]}</p>
              : tafsir.failed ? <p className="matn">لم يصل التفسير. تأكد من اتصالك بالإنترنت. <button className="again" onClick={tafsir.retry}>حاول مرة أخرى</button></p>
              : <p className="matn" role="status">لحظة، نفتح التفسير...</p>}
            {tafsir.rows && <p className="source">المختصر في تفسير القرآن الكريم، من <a href="https://quranenc.com/ar/browse/arabic_mokhtasar" target="_blank" rel="noreferrer">QuranEnc.com</a>، الإصدار 1.0.0</p>}
          </section>
        )}
        {tab !== 'list' && <Report at={`${surah.name}، الآية ${ayah}`} />}
      </div></div>

      {steps && <div className="steps">
        {steps.back ? <button onClick={() => onShow(steps.back!, tab)}>{steps.word} السابقة</button> : <span />}
        {tab === 'story' && topics.length > 1 && <button className="quiet" onClick={onList}>كل القصص</button>}
        {steps.next ? <button onClick={() => onShow(steps.next!, tab)}>{steps.word} التالية</button> : <span />}
      </div>}
    </aside>
  )
}
