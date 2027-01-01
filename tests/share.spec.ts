import { statSync } from 'node:fs'
import { HARMLESS } from '../lib/report'
import { expect, ready, slip, test } from './base'

test('the share picture appears and saves whole', async ({ page }) => {
  await page.goto('/111/1/'); await ready(page)
  await slip(page).getByRole('button', { name: 'شارك صورة' }).click()
  const picture = page.getByRole('dialog').getByRole('img')
  await expect(picture).toBeVisible()
  await expect.poll(() => picture.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(1080)
  const saving = page.waitForEvent('download')
  await page.getByRole('link', { name: 'حفظ الصورة' }).click()
  const file = await saving
  expect(file.suggestedFilename()).toMatch(/\.jpg$/)
  expect(statSync(await file.path()).size).toBeGreaterThan(50_000)
  await page.getByRole('dialog').getByRole('button', { name: 'إغلاق' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('a picture that cannot arrive is explained, never an empty frame', async ({ page }) => {
  await page.route('**/cards/*.jpg', (r) => r.abort())
  await page.goto('/111/1/'); await ready(page)
  await slip(page).getByRole('button', { name: 'شارك صورة' }).click()
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('لم تصل الصورة')
  expect(await page.evaluate(() => (window as { problems?: { what?: string }[] }).problems?.[0]?.what)).toBe('share picture did not load')
})

test('the link is copied', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'Safari does not let a test read the clipboard')
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/24/11/'); await ready(page)
  await slip(page).getByRole('button', { name: 'انسخ الرابط' }).click()
  await expect(slip(page).getByRole('button', { name: 'تم نسخ الرابط' })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/\/24\/11\/$/)
})

test('nothing on the page comes from another company', async ({ page, baseURL }) => {
  const outside = new Set<string>()
  page.on('request', (r) => { const u = new URL(r.url()); if (u.protocol.startsWith('http') && u.origin !== new URL(baseURL!).origin) outside.add(u.origin) })
  await page.goto('/24/11/'); await ready(page); await page.waitForLoadState('networkidle')
  expect([...outside].filter((o) => !o.includes('sentry.io'))).toEqual([]) // Sentry reports, on the published site only
})

test('page-fade messages are not reported as errors, real ones are', () => {
  for (const noise of ['Transition was aborted because of invalid state. ViewTransition opt-in disabled', 'AbortError: Skipping view transition because skipTransition() was called.', 'Transition was skipped']) expect(noise).toMatch(HARMLESS)
  for (const real of ["undefined is not an object (evaluating 'a.ayat')", 'Failed to fetch', 'share picture did not load']) expect(real).not.toMatch(HARMLESS)
})
