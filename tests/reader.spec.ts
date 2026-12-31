import { expect, isPhone, ready, slip, surahs, test } from './base'

const foot = (page: import('@playwright/test').Page) => page.locator('.reader > .leaf .foot').allInnerTexts()

test('all 114 surahs show every ayah whole', async ({ page }, info) => {
  test.skip(info.project.name === 'iphone', 'long; Safari gets the sample below')
  test.setTimeout(400_000)
  for (const s of surahs) {
    await page.goto(`/${s.n}/`); await ready(page)
    const r = await page.locator('.leaf.right .flow').evaluate((flow) => {
      const e = flow.getBoundingClientRect(), phone = innerWidth < 900, step = phone ? 1e9 : e.width + 80, ayat = [...flow.querySelectorAll<HTMLElement>('.ayah')]
      let cut = 0
      for (const a of ayat) for (const b of a.getClientRects()) { const right = e.right - b.right, x = right - Math.floor((right + b.width / 2) / step) * step; cut = Math.max(cut, -x, x + b.width - e.width) }
      return { cut, text: ayat.map((a) => [...a.querySelectorAll('b')].reduce((t, b) => t.replace(b.textContent!, ''), a.textContent!).replace(/\s+/g, ' ').trim()) }
    })
    expect(r.cut, `${s.name}: letters cut off`).toBeLessThan(1.5)
    expect(r.text, s.name).toEqual(s.ayat)
  }
})

test('a long, a short and a special surah read well', async ({ page }) => {
  for (const [n, basmala] of [[2, 1], [111, 1], [1, 0], [9, 0]]) {
    await page.goto(`/${n}/`); await ready(page)
    await expect(page.locator('.leaf.right .ayah')).toHaveCount(surahs[n - 1].ayat.length)
    await expect(page.locator('.leaf.right .basmala'), `basmala of ${n}`).toHaveCount(basmala)
  }
})

test('pages turn forward and back, by button and by key', async ({ page }) => {
  await page.goto('/18/'); await ready(page)
  test.skip(isPhone(page), 'a phone scrolls')
  const first = await foot(page)
  await page.getByRole('button', { name: 'الصفحة التالية' }).click()
  await expect(page.locator('.turner')).toBeVisible()
  await expect(page.locator('.turner')).toHaveCount(0)
  const second = await foot(page)
  expect(second).not.toEqual(first)
  await page.keyboard.press('ArrowLeft'); await expect(page.locator('.turner')).toBeVisible(); await expect(page.locator('.turner')).toHaveCount(0)
  await page.keyboard.press('ArrowRight'); await expect(page.locator('.turner')).toBeVisible(); await expect(page.locator('.turner')).toHaveCount(0)
  expect(await foot(page)).toEqual(second)
})

test('tapping an ayah opens its story, then its tafsir', async ({ page }) => {
  await page.goto('/24/'); await ready(page)
  await page.locator('.reader > .leaf .note').first().click()
  await expect(slip(page).getByRole('heading', { name: 'سبب النزول' })).toBeVisible()
  await expect(slip(page)).toContainText('هِلاَلَ'); await expect(slip(page)).toContainText('صحيح البخاري، حديث ٤٧٤٧')
  await slip(page).getByRole('button', { name: 'التفسير' }).click()
  await expect(slip(page).locator('.matn')).toContainText('زوجاتهم')
  await slip(page).getByRole('button', { name: 'إغلاق' }).click()
  await expect(slip(page)).toHaveCount(0)
})

test('an ayah without a story opens on its tafsir, and you can walk on', async ({ page }) => {
  await page.goto('/24/#35'); await ready(page)
  await expect(slip(page).locator('.range')).toHaveText('الآية ٣٥')
  await expect(slip(page).getByRole('button', { name: 'القصة', exact: true })).toHaveCount(0)
  await expect(slip(page).locator('.source')).toContainText('المختصر')
  await slip(page).getByRole('button', { name: 'الآية التالية' }).click()
  await expect(slip(page).locator('.range')).toHaveText('الآية ٣٦')
  await page.keyboard.press('Escape'); await expect(slip(page)).toHaveCount(0)
})

test('the next story and the list of stories lead to the right ayah', async ({ page }) => {
  await page.goto('/24/6/'); await ready(page)
  await expect(slip(page).locator('.range').first()).toHaveText('الآيات ٦ إلى ٩')
  await slip(page).getByRole('button', { name: 'القصة التالية' }).click()
  await expect(slip(page).locator('.range').first()).toHaveText('الآيات ١١ إلى ٢٠')
  await slip(page).getByRole('button', { name: 'كل القصص' }).click()
  await slip(page).getByRole('button', { name: /الآية ٣٣/ }).click()
  await expect(slip(page)).toContainText('صحيح مسلم، حديث ٣٠٢٩')
})

test('tafsir that cannot arrive says so, and can be tried again', async ({ page }) => {
  let blocked = true
  await page.route('**/data/tafsir/*.json', (r) => (blocked ? r.abort() : r.continue()))
  await page.goto('/36/#1'); await ready(page)
  await expect(slip(page)).toContainText('لم يصل التفسير')
  expect(await page.evaluate(() => (window as { problems?: { what?: string }[] }).problems?.[0]?.what)).toBe('tafsir did not load') // Sentry would be told
  blocked = false
  await slip(page).getByRole('button', { name: 'حاول مرة أخرى' }).click()
  await expect(slip(page).locator('.source')).toContainText('المختصر')
})

test('the way back to the list, and "continue from" remembers the place', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('tibyan:opened', '1'))
  await page.goto('/18/'); await ready(page)
  if (isPhone(page)) { await page.locator('.leaf.right .ayah[data-n="30"]').scrollIntoViewIfNeeded(); await page.mouse.wheel?.(0, 1).catch(() => {}); await page.waitForTimeout(700) }
  else { await page.getByRole('button', { name: 'الصفحة التالية' }).click(); await expect(page.locator('.turner')).toBeVisible(); await expect(page.locator('.turner')).toHaveCount(0) }
  const place = await page.evaluate(() => JSON.parse(localStorage.getItem('tibyan:place')!))
  expect(place.n).toBe(18); expect(place.ayah).toBeGreaterThan(1)
  await page.locator('.leaf.right .index').click()
  await expect(page).toHaveURL(/#list$/); await expect(page.locator('.surahs a')).toHaveCount(114)
  await expect(page.locator('.last')).toContainText('أكمل من سورة الكهف')
  await page.locator('.last').click()
  await expect(page).toHaveURL(new RegExp(`/18/#${place.ayah}$`))
})
