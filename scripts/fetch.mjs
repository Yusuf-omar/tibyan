// Downloads every source once into data/sources. Files already there are left alone,
// so it can be run again until nothing is missing.  Run: node scripts/fetch.mjs
import { access, mkdir, writeFile } from 'node:fs/promises'

const dir = new URL('../data/sources/', import.meta.url)
await mkdir(dir, { recursive: true })
const CDN = 'https://cdn.jsdelivr.net/gh'
const HADITH = `${CDN}/fawazahmed0/hadith-api@1/editions`
const jobs = []
for (let n = 1; n <= 114; n++) {
  jobs.push([`tanzil-${n}`, `https://api.alquran.cloud/v1/surah/${n}/quran-uthmani`])
  jobs.push([`simple-${n}`, `https://api.alquran.cloud/v1/surah/${n}/quran-simple-clean`]) // everyday spelling, for search only
  jobs.push([`qpc-${n}`, `https://api.quran.com/api/v4/verses/by_chapter/${n}?fields=text_qpc_hafs&words=false&per_page=300`])
  jobs.push([`mukhtasar-${n}`, `https://quranenc.com/api/v1/translation/sura/arabic_mokhtasar/${n}`])
  jobs.push([`wahidi-${n}`, `${CDN}/spa5k/tafsir_api@main/tafsir/ar-asbab-al-nuzul-al-wahidi/${n}.json`])
}
// The hadith books come one chapter at a time: small files survive a weak connection.
for (let n = 1; n <= 97; n++) jobs.push([`bukhari-${n}`, `${HADITH}/ara-bukhari/sections/${n}.min.json`])
for (let n = 0; n <= 56; n++) jobs.push([`muslim-${n}`, `${HADITH}/ara-muslim/sections/${n}.min.json`])
const missing = []
const run = async ([name, url]) => {
  const file = new URL(`${name}.json`, dir)
  if (await access(file).then(() => true, () => false)) return
  for (let i = 0; i < 8; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(900_000) })
      // al-Wahidi has nothing for some surahs
      if (r.status === 404 && name.startsWith('wahidi')) return writeFile(file, '[]')
      if (!r.ok) throw Error(r.status)
      const text = await r.text()
      JSON.parse(text)
      await writeFile(file, text)
      return console.log(name)
    } catch (e) { if (i === 7) missing.push(`${name}: ${e.message}`) }
  }
}
const queue = jobs.values()
await Promise.all(Array.from({ length: 3 }, async () => { for (const job of queue) await run(job) }))
console.log(missing.length ? `missing ${missing.length}\n${missing.join('\n')}` : 'all sources are here')
process.exitCode = missing.length ? 1 : 0
