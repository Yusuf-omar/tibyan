# تبيان · Tibyan

مصحف تقرأ فيه، وبجانب الآية القصة التي نزلت فيها وتفسيرها.

**Live:** https://tibyan-mushaf.vercel.app

A Quran reader shaped like an old manuscript. Tap an ayah to read the occasion of its revelation, quoted from Sahih al-Bukhari and Sahih Muslim, and its tafsir.

- All 114 surahs, as a book with turning pages
- 85 narrations beside their ayat, each with its book and hadith number
- Al-Mukhtasar tafsir for every ayah
- Search by surah, ayah number, or words
- A link and a picture to share for every story

## Run it

Node 24.

```sh
npm install
npm run data   # checks the texts and builds the site's data
npm run dev    # http://localhost:3000
```

After the stories change, make their share pictures again: `npm run data -- --no-cards && node scripts/cards.mjs`.

`npm run build` writes the finished site to `out/`. It is plain files: no server, no database.

## Testing and monitoring

- **Playwright** acts as a visitor before a change is trusted: `npm run build`, then `npm test`. Use `npm run test:see` to watch it work. It covers a computer, an Android phone and an iPhone, and also runs on GitHub after every push.
- **Sentry** reports what fails on real people's devices after publishing. It loads after the page, sends no names or IP addresses (Sentry does guess the city), and is off on your own machine. The setup is in `lib/monitor.ts`.

## How the text is protected

`npm run data` compares two independent editions of the Quran, letter by letter and vowel sign by vowel sign, across 77,430 words. Any difference stops the build. The narrations are chosen by a fixed rule, written in `scripts/stories.mjs`; the full list, with what was left out and why, is in `data/review.md`. No specialist has reviewed the selection yet.

## Where things are

| Folder | What it holds |
|---|---|
| `app/`, `components/`, `lib/` | the site (Next.js, React, TypeScript) |
| `scripts/` | fetching, checking and building the data |
| `data/sources/` | the original texts, kept as downloaded |
| `design/` | the prototypes the look was settled on |

## Sources

Quran: [Tanzil](https://tanzil.net) and [Quran.com](https://quran.com). Tafsir: [QuranEnc](https://quranenc.com), version 1.0.0. Hadith: [hadith-api](https://github.com/fawazahmed0/hadith-api). Al-Wahidi: [tafsir_api](https://github.com/spa5k/tafsir_api). Fonts: Amiri Quran, Amiri, Aref Ruqaa and Noto Nastaliq Urdu, under the SIL Open Font License.

Designed and directed by Yusuf Omar, built with the help of AI.
