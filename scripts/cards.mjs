// Makes the picture people share for each story, once, here. A phone then only has to download it.
// Run after the stories change:  npm run data -- --no-cards && node scripts/cards.mjs
import { createReadStream } from 'node:fs'
import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { place, range, topicsOf } from '../lib/format.ts'
import { open } from '../promo/chrome.mjs'

const root = new URL('../', import.meta.url), out = new URL('public/cards/', root)
const { surahs } = JSON.parse(await readFile(new URL('data/quran.json', root))), told = JSON.parse(await readFile(new URL('data/stories.json', root)))
const cards = surahs.flatMap((s) => topicsOf(told.filter((t) => t.s === s.n)).map((t) => ({
  name: `${s.n}-${t.from}.jpg`, title: s.title, ayah: s.ayat[t.from - 1], at: range(t.from, t.from), story: t.items[0].matn.join(' '), source: place(t.items[0]),
})))

const page = `<!doctype html><meta charset=utf-8><style>
${['quran', 'amiri', 'ruqaa-bold', 'name'].map((f) => `@font-face{font-family:${f};src:url(/app/fonts/${f}.woff2)}`).join('')}</style><script>
const W = 1080, H = 1350, INK = '#33241a', RED = '#92301d', SOFT = '#654a2a', c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d')
const image = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i }
let paper, plate
const ready = (async () => { [paper, plate] = await Promise.all([image('/public/art/paper-3.webp'), image('/public/art/plate-wide.webp')]); await Promise.all(['quran', 'amiri', 'ruqaa-bold', 'name'].map((f) => document.fonts.load('40px ' + f, 'تبيان'))) })()
const wrap = (text, font) => {
  g.font = font; const rows = ['']
  for (const w of text.split(/\\s+/)) { const row = rows.at(-1), longer = row ? row + ' ' + w : w; if (row && g.measureText(longer).width > 880) rows.push(w); else rows[rows.length - 1] = longer }
  return rows
}
const write = (rows, y, line, font, colour) => { g.font = font; g.fillStyle = colour; rows.forEach((r, i) => g.fillText(r, W / 2, y + i * line)); return y + rows.length * line }
// The ayah is always whole: if room runs out, the narration is what gets shorter.
const draw = (k) => {
  g.drawImage(paper, 0, 0, W, H); g.drawImage(plate, 110, 80, 860, 170); g.direction = 'rtl'; g.textAlign = 'center'
  write([k.title], 190, 0, '70px ruqaa-bold', '#33210f')
  let size = 74, rows = wrap(k.ayah, size + 'px quran')
  while (rows.length * size * 1.95 > 800 && size > 24) { size -= 2; rows = wrap(k.ayah, size + 'px quran') }
  if (rows.length * size * 1.95 > 860) throw Error(k.name + ': the ayah does not fit')
  let y = write(rows, 250 + size * 1.7, size * 1.95, size + 'px quran', INK)
  y = write([k.at], y - size * .5, 50, '32px amiri', SOFT)
  const room = Math.floor((1090 - y - 60) / 66)
  if (room >= 2) {
    y = write(['قصة نزولها'], y + 45, 70, '46px ruqaa-bold', RED); const all = wrap(k.story, '38px amiri')
    write(all.length > room ? [...all.slice(0, room - 1), all[room - 1] + '...'] : all, y, 66, '38px amiri', INK)
  }
  write([k.source], 1165, 0, '32px amiri', SOFT); write(['تبيان'], 1262, 0, '56px name', INK)
  return c.toDataURL('image/jpeg', .84)
}</script>`
const server = createServer(async (q, a) => {
  if (q.url === '/') return a.setHeader('content-type', 'text/html'), a.end(page)
  const file = new URL('.' + q.url, root)
  if (!/^\/(app\/fonts|public\/art)\/[\w-]+\.\w+$/.test(q.url) || !(await stat(file).catch(() => null))) return a.writeHead(404).end()
  createReadStream(file).pipe(a)
}).listen(4192, '127.0.0.1')

await mkdir(out, { recursive: true })
for (const old of await readdir(out)) await rm(new URL(old, out))
const c = await open(9337); await c.go('http://127.0.0.1:4192/'); await c.run('await ready')
let bytes = 0
for (const k of cards) { const jpg = Buffer.from((await c.run(`return draw(${JSON.stringify(k)})`)).split(',')[1], 'base64'); bytes += jpg.length; await writeFile(new URL(k.name, out), jpg) }
console.log(`ok: ${cards.length} cards, ${Math.round(bytes / cards.length / 1024)} KB each`)
c.close(); server.close(); process.exit(0)
