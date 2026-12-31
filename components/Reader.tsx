'use client'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { arabic, topicsOf } from '@/lib/format'
import { remember } from '@/lib/place'
import type { Story, Surah, SurahLink } from '@/lib/types'
import { HomeLink } from './Brand'
import { Leaf, type Layout } from './Leaf'
import { Sheet, type Open } from './Sheet'
import './reader.css'

const PHONE = '(max-width:899px)'
const GAP = 80

type Props = { surah: Surah; stories: Story[]; basmala: string; next?: SurahLink; prev?: SurahLink; start?: number }

export const Reader = ({ surah, stories, basmala, next, prev, start }: Props) => {
  const topics = useMemo(() => topicsOf(stories), [stories])
  const book = useRef<HTMLElement>(null), flow = useRef<HTMLDivElement>(null), turner = useRef<HTMLDivElement>(null)
  const [layout, setLayout] = useState<Layout | null>(null)
  const [phone, setPhone] = useState(false)
  const [spread, setSpread] = useState(0)          // the right page is spread * 2, the left one follows it
  const [turn, setTurn] = useState<{ from: number; to: number } | null>(null)
  const [open, setOpen] = useState<Open | null>(null)
  const [cover, setCover] = useState<'left' | 'right'>('left') // which leaf the slip lies on
  const reading = useRef(start ?? 1)                // the ayah to keep in view when the window changes
  const begun = useRef(false)

  const pageOf = useCallback((ayah: number, l: Layout) => Math.max(0, l.pages.findIndex(([, last]) => last >= ayah)), [])

  // ---- lay the text out, then learn which page each ayah falls on
  const measure = useCallback(() => {
    const b = book.current, f = flow.current
    if (!b || !f) return
    const small = matchMedia(PHONE).matches, view = f.parentElement!
    const W = Math.floor(view.clientWidth), H = view.clientHeight
    const size = Math.max(23, small ? Math.min(innerWidth / 14.5, 34) : Math.min(W / 17.5, H / 17, 40))
    const css = { '--w': `${W}px`, '--gap': `${GAP}px`, '--size': `${size}px`, '--plate': `${Math.round(small ? 108 : Math.min(H * .2, 130))}px` }
    for (const [k, v] of Object.entries(css)) b.style.setProperty(k, v)

    // Rectangles are compared with the text's own edge, so the page now showing does not matter.
    const edge = f.getBoundingClientRect(), step = W + GAP
    const pageAt = (r: DOMRect) => (small ? 0 : Math.floor((edge.right - (r.left + r.right) / 2) / step))
    const pages: Layout['pages'] = []
    for (const a of f.querySelectorAll<HTMLElement>('.ayah')) {
      const n = Number(a.dataset.n)
      for (const r of a.getClientRects()) (pages[pageAt(r)] ??= [n, n])[1] = n
    }
    const notes = [...f.querySelectorAll('.opening')].map((o, topic) => {
      const r = o.getClientRects()[0]
      return { topic, page: pageAt(r), y: view.offsetTop + r.top - edge.top + 2 }
    })
    const l = { step: small ? 0 : step, pages, notes }
    setPhone(small); setLayout(l); setSpread(Math.floor(pageOf(reading.current, l) / 2))
    return l
  }, [pageOf])

  // ---- open the slip on the leaf opposite the ayah, turning to its page first if needed
  const show = useCallback((ayah: number, tab?: Open['tab'], side?: 'left' | 'right', l = layout) => {
    if (!l) return
    const page = pageOf(ayah, l), at = Math.floor(page / 2)
    const topic = topics.find((t) => t.from === ayah) ?? topics.find((t) => ayah >= t.from && ayah <= t.to)
    reading.current = ayah
    setCover((side ?? (page % 2 ? 'left' : 'right')) === 'right' ? 'left' : 'right')
    setOpen({ ayah, topic, tab: tab === 'story' && topic ? 'story' : tab ?? (topic ? 'story' : 'tafsir') })
    if (matchMedia(PHONE).matches) {
      const a = flow.current?.querySelector(`[data-n="${tab === 'tafsir' ? ayah : topic?.from ?? ayah}"]`)
      if (a) scrollTo({ top: a.getClientRects()[0].top + scrollY - 70, behavior: 'smooth' })
    } else if (at !== spread && !side) go(at)
  }, [layout, topics, spread, pageOf]) // eslint-disable-line react-hooks/exhaustive-deps

  const go = (to: number) => {
    if (!layout || turn || to < 0 || to * 2 >= layout.pages.length) return
    reading.current = layout.pages[to * 2][0]
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) setSpread(to)
    else setTurn({ from: spread, to })
  }

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>, width = innerWidth, height = innerHeight
    const resized = () => {
      // A phone's address bar changes the height while scrolling; only a new width matters there.
      if (innerWidth === width && (matchMedia(PHONE).matches || innerHeight === height)) return
      width = innerWidth; height = innerHeight
      clearTimeout(timer); timer = setTimeout(measure, 150)
    }
    addEventListener('resize', resized)
    document.fonts.ready.then(() => {
      const l = measure()
      if (!l || begun.current) return
      begun.current = true
      const wanted = start ?? Number(location.hash.slice(1))
      if (wanted >= 1 && wanted <= surah.ayat.length) {
        setSpread(Math.floor(pageOf(wanted, l) / 2)); show(wanted, undefined, pageOf(wanted, l) % 2 ? 'left' : 'right', l)
      } else if (l.pages.length === 1 && topics.length && !matchMedia(PHONE).matches) show(topics[0].from, 'story', 'right', l)
    })
    return () => { removeEventListener('resize', resized); clearTimeout(timer) }
  }, [measure]) // eslint-disable-line react-hooks/exhaustive-deps

  // ---- turn a leaf: its front is a left page, its back the right page that follows
  useLayoutEffect(() => {
    if (!turn || !turner.current) return
    const a = turner.current.animate([{ transform: 'rotateY(0)' }, { transform: 'rotateY(180deg)' }], { duration: 1150, easing: 'cubic-bezier(.45,.05,.3,1)', direction: turn.to > turn.from ? 'normal' : 'reverse', fill: 'both' })
    let done = false
    const end = () => { if (done) return; done = true; setSpread(turn.to); setTurn(null) }
    a.finished.then(end, () => {})
    // A hidden tab never finishes the animation; do not leave the book half turned.
    const late = setTimeout(end, 1600)
    return () => { done = true; clearTimeout(late); a.cancel() }
  }, [turn])

  // ---- remember where the reader is
  useEffect(() => {
    if (layout && !phone) remember(surah, layout.pages[spread * 2]?.[0] ?? 1)
  }, [layout, phone, spread, surah])
  useEffect(() => {
    if (!phone) return
    let timer: ReturnType<typeof setTimeout>
    const moved = () => { clearTimeout(timer); timer = setTimeout(() => {
      const a = document.elementFromPoint(innerWidth / 2, 110)?.closest<HTMLElement>('.ayah')
      if (a) { reading.current = Number(a.dataset.n); remember(surah, reading.current) }
    }, 300) }
    addEventListener('scroll', moved, { passive: true })
    return () => { removeEventListener('scroll', moved); clearTimeout(timer) }
  }, [phone, surah])

  const total = layout?.pages.length ?? 0, last = (spread + 1) * 2 >= total
  const close = () => setOpen(null)
  const forward = () => { close(); go(spread + 1) }, back = () => { close(); go(spread - 1) }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      if ((e.target as HTMLElement).closest?.('input,textarea') || phone) return
      if (e.key === 'ArrowLeft' && !last) forward()
      if (e.key === 'ArrowRight' && spread > 0) back()
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })

  const clicked = (e: React.MouseEvent) => {
    const t = e.target as HTMLElement, side = t.closest<HTMLElement>('.leaf')?.dataset.side as 'left' | 'right' | undefined
    if (!side) return
    if (t.closest('[data-list]')) { setCover('left'); return setOpen({ ayah: 0, tab: 'list' }) }
    const note = t.closest<HTMLElement>('[data-ayah]'), ayah = t.closest<HTMLElement>('.ayah')
    if (note) show(Number(note.dataset.ayah), 'story', side)
    else if (ayah) show(Number(ayah.dataset.n), undefined, side)
  }

  // While a leaf turns, the pages under it already show what it uncovers.
  const ahead = turn && turn.to > turn.from
  const right = (turn && !ahead ? turn.to : spread) * 2, left = (turn && ahead ? turn.to : spread) * 2 + 1
  const leaf = { layout, surah, topics, basmala, next }
  const [from, to] = !open || open.tab === 'list' ? [0, -1] : open.tab === 'story' && open.topic ? [open.topic.from, open.topic.to] : [open.ayah, open.ayah]
  const chosen = Array.from({ length: to - from + 1 }, (_, i) => `.ayah[data-n="${from + i}"]`).join(',')

  return (
    <main className={`book reader ${layout ? '' : 'measuring'} ${open ? `reading on-${cover}` : ''}`} ref={book} onClick={clicked}>
      {chosen && <style>{`${chosen}{background-color:#92301d1f}`}</style>}
      <Leaf {...leaf} side="right" page={right} flow={flow} />
      {!phone && <Leaf {...leaf} side="left" page={left} />}
      {turn && (
        <div className="turner" ref={turner} aria-hidden="true">
          <Leaf {...leaf} side="left" page={Math.min(turn.from, turn.to) * 2 + 1} />
          <Leaf {...leaf} side="right" page={Math.max(turn.from, turn.to) * 2} />
        </div>
      )}
      {spread > 0 ? <button className="turn back" onClick={back}>الصفحة السابقة</button> : prev && <a className="turn back" href={`/${prev.n}/`}>{prev.name}</a>}
      {!last ? <button className="turn forward" onClick={forward}>الصفحة التالية</button> : next && <a className="turn forward" href={`/${next.n}/`}>{next.name}</a>}
      <nav className="ends" aria-label="السور">
        {prev && <a href={`/${prev.n}/`}>{prev.name}</a>}<HomeLink />{next && <a href={`/${next.n}/`}>{next.name}</a>}
      </nav>
      <Sheet open={open} cover={cover} surah={surah} topics={topics} onShow={show} onClose={close} onTab={(tab) => setOpen((o) => o && { ...o, tab })} onList={() => setOpen({ ayah: 0, tab: 'list' })} />
      <p className="sr" aria-live="polite">{layout && !phone ? `صفحة ${arabic(spread * 2 + 1)} من ${arabic(total)}` : ''}</p>
    </main>
  )
}
