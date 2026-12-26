// Runs the real speech and meaning models in Chrome: node e2e/ears-check.mjs (needs `npm run dev -- --port 4273`)
import { readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'
import { everyLine } from '../src/brain/mind.ts'
import { CALLERS } from '../src/callers/index.ts'
const index = JSON.parse(readFileSync(new URL('../public/voice/index.json', import.meta.url)))
const lines = CALLERS.flatMap(everyLine).filter((l) => index[l.id]).filter((_, i) => i % 5 === 0).slice(0, 8)
const replies = [['The milk is about to burn, stay there', 'stall'], ['And why exactly should I believe that', 'doubt'], ['My details stay with me, thank you', 'refuse'], ['I am going to phone the hospital reception instead', 'callback'], ['You must be one of those tricksters from the news', 'accuse'], ['Very well, what comes next', 'agree'], ['Oh no, oh no, this is terrible, I feel sick', 'scared'], ['You lost me, start from the beginning', 'confused'], ['Which road did it happen on', 'question'], ['I made mango pickle this morning', 'chat'], ['Will they come to my house today', 'question'], ['My bag is upstairs, I walk slowly', 'stall'], ['My son in law is a lawyer, I will consult him', 'callback'], ['I see through you, young man', 'accuse'], ['Did you study music in school', 'chat'], ['Which branch are you sitting in, and what is your ID', 'doubt'], ['No chance', 'refuse'], ['Yes yes, I have opened it', 'agree'], ['Speak up, the line is bad', 'confused'], ['I am so frightened, do something', 'scared']]
// A kept profile, so the models are downloaded once and not on every run.
const browser = await chromium.launchPersistentContext(new URL('../.cache/chrome', import.meta.url).pathname.slice(process.platform === 'win32' ? 1 : 0), { channel: 'chrome' })
const page = await browser.newPage()
const t0 = Date.now(), at = () => ((Date.now() - t0) / 1000).toFixed(1) + 's'
page.on('console', (m) => (m.type() === 'error' || m.text().startsWith('>')) && console.log(at(), m.text().slice(0, 300)))
page.on('requestfinished', async (r) => { if (/hf\.co|huggingface|wasm|worker/.test(r.url())) console.log(at(), 'got', r.url().split('?')[0].slice(-70)) })
page.on('requestfailed', (r) => console.log(at(), 'FAILED', r.url().slice(0, 120), r.failure()?.errorText))
page.on('worker', () => console.log(at(), 'worker started'))
await page.goto('http://localhost:4273/harness.html')
const out = await page.evaluate(async ({ clips, replies }) => {
  const { Understanding } = await import('/src/ears/ears.ts'), { readIntent } = await import('/src/brain/listen.ts'), { MEERA } = await import('/src/brain/victim.ts')
  const u = new Understanding(), t = performance.now()
  let last = 0; u.onprogress = (p) => { if (p - last > 0.2 || p === 1) { last = p; console.log('> download', p.toFixed(2)) } }
  const ok = await u.load(true)
  if (!ok) return { why: u.why }
  console.log('> loaded')
  const loadMs = Math.round(performance.now() - t), ctx = new OfflineAudioContext(1, 16000, 16000), heard = [], read = []
  for (const c of clips) {
    const a = await ctx.decodeAudioData(await (await fetch('/voice/' + c.file)).arrayBuffer())
    const h = await u.hear({ audio: a.getChannelData(0).slice() })
    heard.push([c.text, h.text, Math.round(h.ms), a.duration.toFixed(1)])
  }
  for (const [text, want] of replies) { const h = await u.hear({ text }); read.push([text, want, readIntent(text, MEERA, h.closest), readIntent(text, MEERA), h.closest.intent, h.closest.score.toFixed(2)]) }
  return { loadMs, heard, read }
}, { clips: lines.map((l) => ({ text: l.text, file: index[l.id].file })), replies })
await browser.close()
if (out.why) { console.log('FAILED', out.why); process.exit(1) }
console.log('load', out.loadMs, 'ms')
for (const [said, got, ms, s] of out.heard) console.log(`${ms}ms for ${s}s\n   said ${said}\n   got  ${got}`)
for (const r of out.read) console.log(r[1] === r[2] ? 'ok  ' : 'MISS', r.join(' | '))
console.log('meaning', out.read.filter((r) => r[1] === r[2]).length, '/', out.read.length, '; rules alone', out.read.filter((r) => r[1] === r[3]).length)
