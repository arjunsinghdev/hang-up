// Screenshots of each screen: node e2e/look.mjs <out folder> [width height]
import { chromium } from '@playwright/test'
const [out, w = 1440, h = 900] = process.argv.slice(2)
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-webgpu', '--autoplay-policy=no-user-gesture-required'] })
const p = await b.newPage({ viewport: { width: +w, height: +h } })
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 260)))
p.on('pageerror', (e) => console.log('PAGEERROR', e.message.slice(0, 300)))
const shot = async (n) => { await p.screenshot({ path: `${out}/${w}-${n}.png` }); console.log(n) }
await p.goto('http://localhost:4273/'); await p.waitForTimeout(3500); await shot('1-home')
await p.getByRole('radio', { name: 'Type' }).click(); await p.getByRole('button', { name: /Inspector Sethi/ }).click()
await p.getByRole('button', { name: 'Answer' }).waitFor(); await p.waitForTimeout(1500); await shot('2-ring')
await p.getByRole('button', { name: 'Answer' }).click()
for (const [i, t] of ['Who is this?', 'I will call the police station myself', 'I am scared, please help me', 'okay'].entries()) {
  await p.waitForFunction(() => window.evening.turn === 'you', null, { timeout: 30000 })
  await p.getByLabel('Your reply').fill(t); await p.keyboard.press('Enter')
  await p.waitForFunction(() => window.evening.turn === 'them'); await p.waitForTimeout(4200)
  if (i < 2) await shot('3-call-' + i)
  if (await p.evaluate(() => window.evening.tactic)) await shot('3-pull')
}
await p.getByRole('button', { name: 'Hang up' }).click(); await p.waitForTimeout(350); await shot('4-cut'); await p.waitForTimeout(2200); await shot('5-report')
console.log('fps', await p.evaluate(() => new Promise((r) => { let n = 0; const t = performance.now(); const f = () => { n++; performance.now() - t > 2000 ? r((n / 2).toFixed(0)) : requestAnimationFrame(f) }; f() })))
await b.close()
