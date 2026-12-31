// Films the real site, one frame at a time: every animation is paused and stepped by hand.
// Needs the finished site on http://localhost:4180   Run: node promo/capture.mjs
import { mkdir, writeFile } from 'node:fs/promises'
import { open } from './chrome.mjs'

const SITE = 'http://localhost:4180', dir = new URL('shots/', import.meta.url)
await mkdir(dir, { recursive: true })
const c = await open()
const save = async (name, options) => writeFile(new URL(name, dir), await c.shot(options))
const n3 = (n) => String(n).padStart(3, '0')
// The site has safety timers that finish an animation left hanging. Here hanging is the point.
await c.send('Page.addScriptToEvaluateOnNewDocument', { source: `
  const real = window.setTimeout; window.setTimeout = (f, ms, ...a) => ms === 8000 || ms === 1600 ? 0 : real(f, ms, ...a)
  const to = window.scrollTo.bind(window); window.scrollTo = (o, y) => typeof o === 'object' ? to(0, o.top) : to(o, y)
  window.stepTo = (t) => document.getAnimations().forEach((a) => { a.pause(); a.currentTime = t })` })
const quiet = `const s=document.createElement('style');s.textContent='*:focus,*:focus-visible{outline:0!important}';document.head.append(s);`

const only = process.argv[2]?.split(',') // e.g. node promo/capture.mjs list,flip
const want = (name) => !only || only.includes(name)

// 1. the cover opens, filling a phone held upright
if (want('cover')) {
await c.size(432, 768, 2.5, true); await c.go(SITE + '/')
for (let i = 0, t = 300; t < 5000; i++, t += 1000 / 30) { await c.run(`stepTo(${t})`); await save(`cover-${n3(i)}.jpg`) }
console.log('cover')
}
// 2. the whole list of surahs in one tall picture
if (want('list')) {
await c.size(432, 768, 2.5, true); await c.go(SITE + '/'); await c.run(`sessionStorage.setItem('tibyan:opened','1')`)
// In pieces: one very tall picture is more than the browser will draw.
await c.size(432, 1200, 2.5, true); await c.go(SITE + '/about/'); await c.go(SITE + '/')
await c.run(`document.querySelector('.leaf.right').style.display='none'; await new Promise(r=>setTimeout(r,500))`)
for (let i = 0; i < 4; i++) { await c.run(`scrollTo(0,${i * 1200}); await new Promise(r=>setTimeout(r,300))`); await save(`list-${i}.jpg`) }
console.log('list')
}
// 3. pages turning, on a wide screen
if (want('flip')) {
await c.size(1366, 854, 1.5); await c.go(SITE + '/18/'); await c.run(quiet)
for (let flip = 0, k = 0; flip < 4; flip++) {
  await c.run(`document.querySelector('.forward').click(); await new Promise(r=>setTimeout(r,60))`)
  for (let i = 0; i <= 26; i++, k++) { await c.run(`document.querySelector('.turner').getAnimations().forEach(a=>{a.pause();a.currentTime=${(1149 * i) / 26}}); await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))`); await save(`flip-${n3(k)}.jpg`) }
  await c.run(`document.querySelector('.turner').getAnimations().forEach(a=>a.finish()); await new Promise(r=>setTimeout(r,250))`)
}
console.log('flip')
}
// 4. a tap on the ayah, its story, then its tafsir
if (want('story')) {
await c.size(432, 768, 2.5, true); await c.go(SITE + '/111/'); await c.run(quiet + `document.body.style.paddingBottom='70vh'`)
await c.run(`window.scrollTo=()=>{}`) // stay at the top, so the surah's name is in the picture
await save('tap.jpg')
await c.run(`document.querySelector('.ayah').click(); await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))`)
for (let i = 0; i <= 17; i++) { await c.run(`document.getAnimations().forEach(a=>{a.pause();a.currentTime=${(549 * i) / 17}}); await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))`); await save(`slip-${n3(i)}.jpg`) }
await c.run(`document.getAnimations().forEach(a=>a.finish()); await new Promise(r=>setTimeout(r,300))`); await save('story.jpg')
await c.run(`[...document.querySelectorAll('.tabs button')].at(-1).click(); await new Promise(r=>setTimeout(r,1500))`); await save('tafsir.jpg')
console.log('story')
}
// 5. typing in the search box
if (want('search')) {
await c.size(1366, 854, 1.5); await c.go(SITE + '/about/'); await c.run(`sessionStorage.setItem('tibyan:opened','1'); localStorage.clear()`); await c.go(SITE + '/'); await c.run(quiet)
await c.run(`document.getElementById('q').focus(); await new Promise(r=>setTimeout(r,3500))`)
const word = 'النور ٣٥'
for (let i = 0; i <= word.length; i++) {
  await c.run(`const q=document.getElementById('q'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(q,${JSON.stringify(word.slice(0, i))}); q.dispatchEvent(new Event('input',{bubbles:true})); await new Promise(r=>setTimeout(r,450))`)
  await save(`search-${n3(i)}.jpg`)
}
console.log('search')
}
// 6. the cards people share, straight from the site's own canvas
if (want('cards')) for (const at of ['111/1', '93/3', '2/238']) {
  await c.go(`${SITE}/${at}/`)
  const png = await c.run(`await new Promise(r=>setTimeout(r,900)); document.querySelector('.share button').click(); await new Promise(r=>setTimeout(r,2500)); return document.querySelector('dialog canvas').toDataURL('image/jpeg',.93)`)
  await writeFile(new URL(`card-${at.replace('/', '-')}.jpg`, dir), Buffer.from(png.split(',')[1], 'base64'))
}
console.log('cards'); c.close(); process.exit(0)
