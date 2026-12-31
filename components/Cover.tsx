'use client'
import { useEffect, useLayoutEffect, useState } from 'react'
import { Name } from './Brand'

const KEY = 'tibyan:opened'
const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect

/**
 * The leather cover that opens onto the first two pages. It plays once per visit.
 * Children are exactly two leaves: right, then left.
 */
export const Cover = ({ children }: { children: [React.ReactNode, React.ReactNode] }) => {
  const [opening, setOpening] = useState(true), [skipped, setSkipped] = useState(false)

  useBeforePaint(() => {
    let seen = false
    try { seen = sessionStorage.getItem(KEY) === '1'; sessionStorage.setItem(KEY, '1') } catch {}
    if (seen || matchMedia('(prefers-reduced-motion:reduce)').matches) { setOpening(false); setSkipped(true) }
  }, [])

  useEffect(() => {
    if (!opening) return
    const done = () => setOpening(false)
    const skip = () => { setSkipped(true); done() }
    const ended = (e: AnimationEvent) => { if (e.animationName === 'camera' || (e.animationName === 'swing' && (e.target as HTMLElement).matches('.fly2'))) setTimeout(done, 300) }
    document.addEventListener('animationend', ended)
    const acts = ['pointerdown', 'wheel', 'keydown'] as const
    for (const a of acts) addEventListener(a, skip, { passive: true })
    // If the browser drops the animation event, the book must still end up open.
    const late = setTimeout(done, 8000)
    return () => { document.removeEventListener('animationend', ended); for (const a of acts) removeEventListener(a, skip); clearTimeout(late) }
  }, [opening])

  // Once open the 3D is dropped, so the text is crisp.
  return (
    <div className={`stage ${opening ? 'opening' : ''} ${skipped ? 'skip' : ''}`} suppressHydrationWarning>
      {/* On a reload, hide the cover before React arrives if it has already been opened. */}
      <script dangerouslySetInnerHTML={{ __html: `try{if(sessionStorage.getItem('${KEY}')==='1')document.currentScript.parentElement.classList.remove('opening')}catch{}` }} />
      <main className="book home-book">
        <div className="flip board" aria-hidden="true"><div className="face" /><div className="verso cover"><Name /></div></div>
        <div className="flip fly1" aria-hidden="true"><div className="face" /><div className="verso" /></div>
        <div className="flip fly2" aria-hidden="true"><div className="face" /><div className="verso" /></div>
        <div className="flip text">{children[0]}<div className="verso" /></div>
        {children[1]}
        <div className="shade" />
      </main>
    </div>
  )
}
