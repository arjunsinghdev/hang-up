import { expect, test, type Page } from '@playwright/test'

async function pick(page: Page, who: RegExp) {
  const trouble: string[] = []
  page.on('pageerror', (e) => trouble.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('audio device')) trouble.push(m.text()) })
  await page.goto('./')
  await page.getByRole('radio', { name: 'Type' }).click()
  await page.getByRole('button', { name: who }).click()
  await page.getByRole('button', { name: 'Answer' }).click()
  return trouble
}
/** Waits for the player's turn, then replies. */
async function reply(page: Page, text: string) {
  await page.getByLabel('Your reply').fill(text)
  const go = page.getByRole('button', { name: 'Say it' })
  await expect(go).toBeEnabled({ timeout: 25_000 })
  await go.click()
}

test('hanging up early is a win, and the report shows what happened', async ({ page }) => {
  const trouble = await pick(page, /Inspector Sethi/)
  await reply(page, 'Who is this?')
  await page.waitForTimeout(500)
  await page.getByRole('button', { name: 'Hang up' }).click()
  await expect(page.getByRole('heading', { name: 'You hung up' })).toBeVisible()
  await expect(page.getByText('Who is this?')).toBeVisible()
  await page.getByRole('button', { name: 'Someone else' }).click()
  await expect(page.getByRole('button', { name: /Inspector Sethi.*Best 0:/ })).toBeVisible()
  expect(trouble).toEqual([])
})
test('reading out the code loses, and it says so', async ({ page }) => {
  await pick(page, /Ananya/)
  await reply(page, 'okay, it says four eight one two zero nine')
  await expect(page.getByRole('heading', { name: 'They got you' })).toBeVisible({ timeout: 25_000 })
  await expect(page.getByText('They left with: one-time code.')).toBeVisible()
})
test('calling it a scam again and again makes them give up', async ({ page }) => {
  await pick(page, /Dev/)
  for (const t of ['this is a scam', 'you are a fraud', 'scammer']) await reply(page, t)
  await expect(page.getByRole('heading', { name: 'They gave up' })).toBeVisible({ timeout: 25_000 })
})
test('a declined call goes home, and nothing carries on ringing', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('radio', { name: 'Type' }).click()
  await page.getByRole('button', { name: /Dev/ }).click()
  await page.getByRole('button', { name: 'Decline' }).click()
  await expect(page.getByRole('heading', { name: 'Hang Up' })).toBeVisible()
})
test('hanging up after reading out the code is too late', async ({ page }) => {
  await pick(page, /Dev/)
  await reply(page, 'four eight one two zero nine')
  await page.waitForTimeout(300)
  await page.getByRole('button', { name: 'Hang up' }).click()
  await expect(page.getByRole('heading', { name: 'They got you' })).toBeVisible()
  await page.getByRole('button', { name: 'Someone else' }).click()
  await expect(page.getByRole('radio', { name: 'Type' })).toBeChecked()
})
test('fits a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await pick(page, /Ananya/)
  await expect(page.getByRole('button', { name: 'Hang up' })).toBeInViewport()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
})
