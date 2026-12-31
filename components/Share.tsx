import { useEffect, useRef, useState } from 'react'
import { range } from '@/lib/format'
import { report } from '@/lib/report'
import type { Surah, Topic } from '@/lib/types'

/** The picture of each story is made beforehand by scripts/cards.mjs, so a phone only downloads it. */
export const Share = ({ surah, topic }: { surah: Surah; topic: Topic }) => {
  const dialog = useRef<HTMLDialogElement>(null)
  const [copied, setCopied] = useState(false), [open, setOpen] = useState(false), [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [file, setFile] = useState<File | null>(null)
  const name = `tibyan-${surah.n}-${topic.from}.jpg`, src = `/cards/${surah.n}-${topic.from}.jpg`

  // Fetch the file as soon as the story is shown: a phone only allows sharing right inside the tap.
  useEffect(() => {
    const stop = new AbortController()
    setCopied(false); setState('loading'); setFile(null)
    fetch(src, { signal: stop.signal }).then((r) => { if (!r.ok) throw Error(String(r.status)); return r.blob() })
      .then((b) => setFile(new File([b], name, { type: 'image/jpeg' }))).catch(() => {}) // the picture itself still loads below
    return () => stop.abort()
  }, [src, name])

  const link = () => `${location.origin}/${surah.n}/${topic.from}/`
  const canSend = file !== null && Boolean(navigator.canShare?.({ files: [file] }))
  const send = async () => {
    try { await navigator.share({ files: [file!], text: link() }) } catch (e) { if ((e as Error).name !== 'AbortError') report('sending the picture failed', { why: String(e) }) }
  }
  const copy = async () => {
    try { await navigator.clipboard.writeText(link()); setCopied(true) } catch { prompt('انسخ الرابط:', link()) }
  }
  const start = () => { setOpen(true); dialog.current!.showModal() }

  return (
    <div className="share">
      <button onClick={start}>شارك صورة</button>
      <button onClick={copy} aria-live="polite">{copied ? 'تم نسخ الرابط' : 'انسخ الرابط'}</button>
      <dialog ref={dialog} aria-label="صورة للمشاركة" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
        <div className="picture">
          {open && <img key={src} src={src} width={1080} height={1350} alt={`بطاقة ${surah.name}، ${range(topic.from, topic.from)}`} onLoad={() => setState('ready')} onError={() => { setState('failed'); report('share picture did not load', { src }) }} />}
          {state === 'loading' && <p role="status">لحظة، الصورة في الطريق...</p>}
          {state === 'failed' && <p role="alert">لم تصل الصورة. تأكد من اتصالك بالإنترنت، ثم أغلق وافتح مرة أخرى.</p>}
        </div>
        <div className="share">
          {canSend && <button onClick={send}>إرسال</button>}
          {/* A real link, not a script: browsers inside other apps that ignore "download" still open the picture. */}
          <a href={src} download={name}>حفظ الصورة</a>
          <button onClick={() => { dialog.current!.close(); setOpen(false); setState('loading') }}>إغلاق</button>
        </div>
        <p className="tip">لو لم تُحفظ، اضغط مطولًا على الصورة واختر الحفظ.</p>
      </dialog>
    </div>
  )
}
