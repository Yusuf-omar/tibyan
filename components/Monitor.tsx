'use client'
import { useEffect } from 'react'

// Keeps errors that happen before Sentry is here. Sentry takes over on the "monitoring" event.
const EARLY = `(()=>{const w=window,q=w.problems=[],e=x=>q.push({error:x.error||x.message}),r=x=>q.push({error:x.reason});addEventListener('error',e);addEventListener('unhandledrejection',r);addEventListener('monitoring',()=>{removeEventListener('error',e);removeEventListener('unhandledrejection',r)},{once:true})})()`

/** Watches the published site only: on your own machine there is no release, so nothing is sent. */
export const Monitor = () => {
  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_RELEASE) return
    const begin = () => setTimeout(() => import('@/lib/monitor').then((m) => m.start(), () => {}), 1500)
    if (document.readyState === 'complete') { begin(); return }
    addEventListener('load', begin, { once: true })
    return () => removeEventListener('load', begin)
  }, [])
  return process.env.NEXT_PUBLIC_RELEASE ? <script dangerouslySetInnerHTML={{ __html: EARLY }} /> : null
}
