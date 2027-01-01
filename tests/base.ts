import { readFileSync } from 'node:fs'
import { expect, test as plain, type Page } from '@playwright/test'
import { topicsOf } from '../lib/format'
import { HARMLESS } from '../lib/report'
import type { Story, Surah } from '../lib/types'

const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'))
export const surahs: Surah[] = read('data/quran.json').surahs
const told: Story[] = read('data/stories.json')
export const topics = surahs.flatMap((s) => topicsOf(told.filter((t) => t.s === s.n)).map((t) => ({ ...t, s: s.n, name: s.name })))

/** Every test also fails if the page throws, even when what it looked at seemed fine. */
export const test = plain.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    const thrown: string[] = []
    page.on('pageerror', (e) => { if (!HARMLESS.test(e.message)) thrown.push(e.message) })
    await page.route(/sentry\.io/, (r) => r.abort()) // we break things on purpose: no false alarms
    await use(page)
    expect(thrown, 'the page threw an error').toEqual([])
  },
})
export { expect }

/** Most tests are not about the cover: arrive as someone who has already opened it. */
export const visited = (page: Page) => page.addInitScript(() => sessionStorage.setItem('tibyan:opened', '1'))
export const ready = (page: Page) => expect(page.locator('.reader:not(.measuring)')).toBeVisible()
export const slip = (page: Page) => page.locator('.slip:not(.away)')
export const isPhone = (page: Page) => page.viewportSize()!.width < 900
