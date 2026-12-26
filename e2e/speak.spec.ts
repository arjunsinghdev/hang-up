import { chromium, expect, test } from '@playwright/test'
import { fileURLToPath } from 'node:url'

// The whole chain for real: microphone, speech model, meaning, reply. The microphone is a recording that
// repeats "Hold on, let me find my glasses." Downloads the models the first time, then keeps them.
test('hears a spoken reply and answers it', async ({ baseURL }) => {
  test.setTimeout(180_000)
  const wav = fileURLToPath(new URL('./fixtures/glasses.wav', import.meta.url))
  const browser = await chromium.launchPersistentContext(fileURLToPath(new URL('../.cache/speak', import.meta.url)), {
    channel: 'chrome', permissions: ['microphone'],
    args: ['--enable-unsafe-webgpu', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${wav}`],
  })
  const page = await browser.newPage(), trouble: string[] = []
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('audio device')) trouble.push(m.text()) })
  await page.goto(baseURL!)
  await page.getByRole('button', { name: /Ananya/ }).click()
  const answer = page.getByRole('button', { name: 'Answer' })
  await expect(answer).toBeEnabled({ timeout: 120_000 })
  await expect(page.getByRole('alert')).toHaveCount(0)
  await answer.click()
  await expect(page.getByText('Your turn. Say anything.')).toBeVisible({ timeout: 25_000 })
  await expect(page.getByText('They’re talking')).toBeVisible({ timeout: 30_000 })
  await page.getByRole('button', { name: 'Hang up' }).click()
  // The recording loops, so the turn can begin partway through the sentence.
  await expect(page.locator('q').first()).toHaveText(/glasses/i)
  expect(trouble).toEqual([])
  await browser.close()
})
