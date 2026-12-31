'use client'
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { arabic, range } from '@/lib/format'
import { recall, type Place } from '@/lib/place'
import { report } from '@/lib/report'
import { search, type Index } from '@/lib/search'
import type { SurahLink } from '@/lib/types'
import { Curl, Name } from './Brand'
import { Cover } from './Cover'
import './home.css'

export const Home = ({ links }: { links: SurahLink[] }) => {
  const [query, setQuery] = useState(''), [index, setIndex] = useState<Index | null>(null), [failed, setFailed] = useState(false)
  const [last, setLast] = useState<Place | null>(null)
  const asked = useRef(false)
  useEffect(() => { setLast(recall()) }, [])

  // The text of the mushaf is fetched when someone first reaches for the search box.
  const load = () => {
    if (asked.current) return
    asked.current = true; setFailed(false)
    fetch('/data/search.json').then((r) => { if (!r.ok) throw Error(String(r.status)); return r.json() }).then(setIndex)
      .catch((e) => { asked.current = false; setFailed(true); report('search text did not load', { why: String(e) }) })
  }
  const q = useDeferredValue(query.trim())
  const found = useMemo(() => search(q, links, index), [q, links, index])
  const name = (s: number) => links[s - 1].name
  const nothing = !found.surahs.length && !found.ayat.length && !found.stories.length

  return (
    <Cover>
      <section className="leaf right"><div className="frame"><div className="inner">
        <h1><Name /></h1><Curl />
        <p className="lead">اقرأ القرآن الكريم، واعرف القصة التي نزلت فيها الآية من مصادرها.</p>
        <form role="search" onSubmit={(e) => { e.preventDefault(); document.getElementById('list')?.scrollIntoView({ block: 'nearest' }) }}>
          <label htmlFor="q">ابحث باسم السورة أو بالآية</label>
          <input id="q" type="search" value={query} autoComplete="off" enterKeyHint="search" placeholder="النور ٣٥، أو كلمات من الآية"
            onFocus={load} onChange={(e) => { setQuery(e.target.value); load() }} />
        </form>
        {last && <a className="last" href={`/${last.n}/#${last.ayah}`}>أكمل من {last.name}، الآية {arabic(last.ayah)}</a>}
      </div></div></section>

      <section className="leaf left" id="list"><div className="frame"><div className="inner tall">
        <h2 className="plate">{q ? 'نتائج البحث' : 'سور القرآن'}</h2>
        <div className="scroll" tabIndex={0} role="region" aria-label={q ? 'نتائج البحث' : 'فهرس السور'}>
          {!q && <ol className="surahs">{links.map((s) => <SurahRow key={s.n} s={s} />)}</ol>}
          {q && <>
            {found.surahs.length > 0 && <ol className="surahs">{found.surahs.map((s) => <SurahRow key={s.n} s={s} />)}</ol>}
            {found.ayat.length > 0 && <>
              {found.total > 1 && <p className="count">{found.total > found.ayat.length ? `أول ${arabic(found.ayat.length)} من ${arabic(found.total)} آية` : `عدد الآيات: ${arabic(found.total)}`}</p>}
              <ol className="ayat">{found.ayat.map(({ s, a }) => (
                <li key={`${s}:${a}`}><a href={`/${s}/#${a}`}>{index && <span className="quran">{index.text[s - 1][a - 1]}</span>}<small>{name(s)}، الآية {arabic(a)}</small></a></li>
              ))}</ol>
            </>}
            {found.stories.length > 0 && <>
              <p className="count">في القصص</p>
              <ol className="surahs">{found.stories.map((x, i) => <li key={i}><a href={`/${x.s}/${x.from}/`}><b>{name(x.s)}</b><small>{range(x.from, x.to)}</small></a></li>)}</ol>
            </>}
            {nothing && <p className="count" role="status">{failed ? 'لم يصل نص المصحف. تأكد من اتصالك بالإنترنت، ثم اكتب مرة أخرى.' : index ? 'لم نجد شيئًا. جرّب كلمة أقصر، أو اسم السورة ورقم الآية.' : 'لحظة، نبحث...'}</p>}
          </>}
        </div>
        <a className="about" href="/about/">عن تبيان ومصادره</a>
      </div></div></section>
    </Cover>
  )
}

const SurahRow = ({ s }: { s: SurahLink }) => (
  <li><a href={`/${s.n}/`}><i>{arabic(s.n)}</i><b>{s.name.replace(/^سورة /, '')}</b>{s.stories > 0 && <small>{s.stories === 1 ? 'قصة' : s.stories === 2 ? 'قصتان' : s.stories <= 10 ? `${arabic(s.stories)} قصص` : `${arabic(s.stories)} قصة`}</small>}</a></li>
)
