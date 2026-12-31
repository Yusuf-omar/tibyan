import { expect, surahs, test, topics, visited } from './base'

test('the cover opens by itself, and only once in a visit', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.stage.opening')).toBeVisible()
  await expect(page.locator('.stage.opening')).toHaveCount(0, { timeout: 12_000 })
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('تبيان')
  await page.reload()
  await expect(page.locator('.stage')).toBeVisible()
  await expect(page.locator('.stage.opening')).toHaveCount(0, { timeout: 1500 })
})

test('one tap skips the cover', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.stage.opening')).toBeVisible()
  await page.waitForTimeout(600)
  await page.mouse.click(100, 200)
  await expect(page.locator('.stage.opening')).toHaveCount(0, { timeout: 1500 })
})

test('the list holds all 114 surahs in order', async ({ page }) => {
  await visited(page); await page.goto('/')
  const links = page.locator('.surahs a')
  await expect(links).toHaveCount(114)
  expect(await links.evaluateAll((l) => l.map((a) => a.getAttribute('href')))).toEqual(surahs.map((s) => `/${s.n}/`))
  await links.filter({ hasText: 'الكهف' }).click()
  await expect(page).toHaveURL(/\/18\/$/)
})

const SEARCHES: [typed: string, goes: string][] = [
  ['النور', '/24/'], ['سورة يس', '/36/'], ['112', '/112/'],
  ['النور ٣٥', '/24/#35'], ['النور 35', '/24/#35'], ['سورة البقرة آية 255', '/2/#255'], ['2:255', '/2/#255'],
  ['الصلاة الوسطى', '/2/#238'], ['حافظوا على الصلوات', '/2/#238'], ['يا صباحاه', '/111/1/'],
]
test('search understands names, numbers, words and stories', async ({ page }) => {
  await visited(page); await page.goto('/')
  const box = page.getByLabel('ابحث باسم السورة أو بالآية')
  for (const [typed, goes] of SEARCHES) {
    await box.fill(typed)
    await expect(page.locator('#list li a').first(), typed).toHaveAttribute('href', goes)
  }
  await box.fill('النور 99')
  await expect(page.locator('#list .count')).toContainText('لم نجد شيئًا')
  await box.fill('')
  await expect(page.locator('.surahs a')).toHaveCount(114)
})

test('search says so when its text cannot arrive, and tries again', async ({ page }) => {
  await visited(page)
  let blocked = true
  await page.route('**/data/search.json', (r) => (blocked ? r.abort() : r.continue()))
  await page.goto('/')
  await page.getByLabel('ابحث باسم السورة أو بالآية').fill('الوسطى')
  await expect(page.locator('#list .count')).toContainText('لم يصل نص المصحف')
  blocked = false
  await page.getByLabel('ابحث باسم السورة أو بالآية').fill('الصلاة الوسطى')
  await expect(page.locator('#list li a').first()).toHaveAttribute('href', '/2/#238')
})

test('the first page stays light', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'the same files; measured once')
  await visited(page)
  const kb = { font: 0, image: 0 }, sizes: Promise<void>[] = []
  page.on('response', (r) => {
    const kind = r.request().resourceType()
    if (kind === 'font' || kind === 'image') sizes.push(r.body().then((b) => { kb[kind] += b.length / 1024 }))
  })
  await page.goto('/', { waitUntil: 'networkidle' })
  await Promise.all(sizes)
  // It once took 5 seconds to show on a phone: 590 KB of fonts, 430 KB of pictures.
  expect(kb.font).toBeGreaterThan(50); expect(kb.font).toBeLessThan(260); expect(kb.image).toBeLessThan(260)
})

test('a wrong address explains itself', async ({ page }) => {
  const r = await page.goto('/999/')
  expect(r!.status()).toBe(404)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('هذه الصفحة غير موجودة')
  await page.getByRole('link', { name: 'ارجع إلى الفهرس' }).click()
  await expect(page).toHaveURL(/\/$/)
})

test('every story has a page, a title and a picture', async ({ request }, info) => {
  test.skip(info.project.name !== 'computer', 'files are the same everywhere')
  test.setTimeout(120_000)
  expect(topics.length).toBeGreaterThan(80)
  for (const t of topics) {
    const at = `${t.s}/${t.from}`, html = await (await request.get(`/${at}/`)).text()
    expect(html, at).toContain('قصة نزول الآية'); expect(html, at).toContain('opengraph-image')
    const card = await request.get(`/cards/${t.s}-${t.from}.jpg`)
    expect(card.status(), at).toBe(200); expect((await card.body()).length, at).toBeGreaterThan(50_000)
  }
})
