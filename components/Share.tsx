import { useEffect, useRef, useState } from 'react'
import { place, range } from '@/lib/format'
import type { Surah, Topic } from '@/lib/types'

const W = 1080, H = 1350, INK = '#33241a', RED = '#92301d', SOFT = '#654a2a'

const image = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src })

/** Draws the card. The ayah is always whole: if room runs out, the narration is what gets shorter. */
const draw = async (canvas: HTMLCanvasElement, surah: Surah, topic: Topic) => {
  const g = canvas.getContext('2d')!, css = getComputedStyle(document.documentElement)
  const family = (v: string) => css.getPropertyValue(v).trim()
  const quran = family('--quran'), amiri = family('--amiri'), ruqaa = family('--ruqaa'), nastaliq = family('--nastaliq')
  const [paper, plate] = await Promise.all([image('/art/paper-3.webp'), image('/art/plate-wide.webp'), ...[`40px ${quran}`, `40px ${amiri}`, `700 40px ${ruqaa}`, `700 40px ${nastaliq}`].map((f) => document.fonts.load(f, 'بسم'))]) as [HTMLImageElement, HTMLImageElement]
  g.drawImage(paper, 0, 0, W, H); g.drawImage(plate, 110, 80, 860, 170)
  g.direction = 'rtl'; g.textAlign = 'center'

  const wrap = (text: string, font: string) => {
    g.font = font
    const rows = ['']
    for (const w of text.split(/\s+/)) {
      const row = rows[rows.length - 1], longer = row ? `${row} ${w}` : w
      if (row && g.measureText(longer).width > 880) rows.push(w); else rows[rows.length - 1] = longer
    }
    return rows
  }
  const write = (rows: string[], y: number, line: number, font: string, colour: string) => {
    g.font = font; g.fillStyle = colour
    rows.forEach((r, i) => g.fillText(r, W / 2, y + i * line))
    return y + rows.length * line
  }

  write([surah.title], 190, 0, `700 70px ${ruqaa}`, '#33210f')
  let size = 74, rows = wrap(surah.ayat[topic.from - 1], `${size}px ${quran}`)
  while (rows.length * size * 1.95 > 800 && size > 24) { size -= 2; rows = wrap(surah.ayat[topic.from - 1], `${size}px ${quran}`) }
  let y = write(rows, 250 + size * 1.7, size * 1.95, `${size}px ${quran}`, INK)
  y = write([range(topic.from, topic.from)], y - size * .5, 50, `32px ${amiri}`, SOFT)

  const story = topic.items[0], room = Math.floor((1090 - y - 60) / 66)
  if (room >= 2) {
    y = write(['قصة نزولها'], y + 45, 70, `700 46px ${ruqaa}`, RED)
    const all = wrap(story.matn.join(' '), `38px ${amiri}`)
    write(all.length > room ? [...all.slice(0, room - 1), `${all[room - 1]}...`] : all, y, 66, `38px ${amiri}`, INK)
  }
  write([place(story)], 1165, 0, `32px ${amiri}`, SOFT)
  write(['تبيان'], 1262, 0, `700 56px ${nastaliq}`, INK)
}

export const Share = ({ surah, topic }: { surah: Surah; topic: Topic }) => {
  const dialog = useRef<HTMLDialogElement>(null), canvas = useRef<HTMLCanvasElement>(null)
  const [copied, setCopied] = useState(false), [canSend, setCanSend] = useState(false), [ready, setReady] = useState(false)
  useEffect(() => { setCopied(false) }, [topic])

  const link = () => `${location.origin}/${surah.n}/${topic.from}/`
  const file = async () => {
    const blob = await new Promise<Blob | null>((ok) => canvas.current!.toBlob(ok, 'image/png'))
    if (!blob) throw Error('no image')
    return new File([blob], `tibyan-${surah.n}-${topic.from}.png`, { type: 'image/png' })
  }
  const start = async () => {
    setReady(false); dialog.current!.showModal()
    await draw(canvas.current!, surah, topic)
    setCanSend(Boolean(navigator.canShare?.({ files: [await file()] }))); setReady(true)
  }
  const send = async () => {
    try { await navigator.share({ files: [await file()], text: link() }) } catch (e) { if ((e as Error).name !== 'AbortError') throw e }
  }
  const save = async () => {
    const url = URL.createObjectURL(await file())
    Object.assign(document.createElement('a'), { href: url, download: `tibyan-${surah.n}-${topic.from}.png` }).click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const copy = async () => {
    try { await navigator.clipboard.writeText(link()); setCopied(true) } catch { prompt('انسخ الرابط:', link()) }
  }

  return (
    <div className="share">
      <button onClick={start}>شارك صورة</button>
      <button onClick={copy} aria-live="polite">{copied ? 'تم نسخ الرابط' : 'انسخ الرابط'}</button>
      <dialog ref={dialog} aria-label="صورة للمشاركة" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
        <canvas ref={canvas} width={W} height={H} role="img" aria-label={`بطاقة ${surah.name}، ${range(topic.from, topic.from)}`} />
        <div className="share">
          {canSend && <button disabled={!ready} onClick={send}>إرسال</button>}
          <button disabled={!ready} onClick={save}>حفظ الصورة</button>
          <button onClick={() => dialog.current!.close()}>إغلاق</button>
        </div>
      </dialog>
    </div>
  )
}
