// Renders promo/film.html to a video.   node promo/render.mjs            the whole film
//                                       node promo/render.mjs 3 12.5 20  only these moments, as pictures
import { spawn } from 'node:child_process'
import { createReadStream } from 'node:fs'
import { stat, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { open } from './chrome.mjs'

const root = new URL('../', import.meta.url), FPS = 30, TYPES = { html: 'text/html; charset=utf-8', jpg: 'image/jpeg', webp: 'image/webp' }
const server = createServer(async (q, a) => {
  const file = new URL('.' + new URL(q.url, 'http://x').pathname, root)
  if (!file.href.startsWith(root.href) || !(await stat(file).catch(() => null))?.isFile()) return a.writeHead(404).end()
  a.setHeader('content-type', TYPES[file.pathname.split('.').pop()] ?? 'application/octet-stream'); createReadStream(file).pipe(a)
}).listen(4191, '127.0.0.1')

const c = await open(9334)
await c.size(1080, 1920, 1); await c.go('http://127.0.0.1:4191/promo/film.html')
const length = await c.run('return await window.ready')
const at = async (t) => { await c.run(`frame(${t}); await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))`); return c.shot({ quality: 95 }) }
const moments = process.argv.slice(2).map(Number)
if (moments.length) for (const t of moments) await writeFile(new URL(`promo/shots/_t${t}.jpg`, root), await at(t))
else {
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(FPS), '-i', '-', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-shortest', '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-c:a', 'aac', '-movflags', '+faststart', 'promo/tibyan-story.mp4'], { cwd: new URL('.', root), stdio: ['pipe', 'inherit', 'inherit'] })
  const total = Math.round(length * FPS)
  for (let i = 0; i < total; i++) { if (!ff.stdin.write(await at(i / FPS))) await new Promise((r) => ff.stdin.once('drain', r)); if (i % 90 === 0) console.log(`${i}/${total}`) }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r))
}
c.close(); server.close(); process.exit(0)
