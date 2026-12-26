// Records every line that is new or changed: node --experimental-strip-types tools/voice/record.mjs
// fp32 is twice as fast as q8 on a processor, and cleaner. Safe to stop: finished lines are kept.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { KokoroTTS } from 'kokoro-js'
import { createMp3Encoder } from 'wasm-media-encoders'
import { everyLine } from '../../src/brain/mind.ts'
import { CALLERS } from '../../src/callers/index.ts'

const OUT = new URL('../../public/voice/', import.meta.url)
const INDEX = new URL('index.json', OUT)
mkdirSync(OUT, { recursive: true })
/** line id -> { file, seconds }. Files are named by content, so an edited line never plays a stale recording. */
const index = existsSync(INDEX) ? JSON.parse(readFileSync(INDEX, 'utf8')) : {}
const wanted = CALLERS.flatMap((c) => everyLine(c).map((l) => ({ ...l, c, file: createHash('sha1').update(`${c.voice}|${c.speed}|${l.text}`).digest('hex').slice(0, 12) + '.mp3' })))
const todo = wanted.filter((l) => index[l.id]?.file !== l.file || !existsSync(new URL(l.file, OUT)))
console.log(`${wanted.length} lines, ${todo.length} to record`)
if (todo.length) {
  const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' })
  const mp3 = await createMp3Encoder()
  for (const [n, l] of todo.entries()) {
    const { audio, sampling_rate } = await tts.generate(l.text, { voice: l.c.voice, speed: l.c.speed })
    // Trim the model's silent edges so replies start at once, and bring every line to the same loudness.
    let a = audio.findIndex((v) => Math.abs(v) > 0.01), b = audio.findLastIndex((v) => Math.abs(v) > 0.006)
    a = Math.max(0, a - 480); b = Math.min(audio.length, b + 2400)
    const cut = audio.slice(a, b), rms = Math.sqrt(cut.reduce((s, v) => s + v * v, 0) / cut.length), gain = 0.11 / rms
    for (let i = 0; i < cut.length; i++) cut[i] = Math.tanh(cut[i] * gain)
    mp3.configure({ sampleRate: sampling_rate, channels: 1, bitrate: 48 })
    const parts = [Buffer.from(mp3.encode([cut])), Buffer.from(mp3.finalize())]
    writeFileSync(new URL(l.file, OUT), Buffer.concat(parts))
    index[l.id] = { file: l.file, seconds: +(cut.length / sampling_rate).toFixed(2) }
    writeFileSync(INDEX, JSON.stringify(index))
    console.log(`${n + 1}/${todo.length} ${l.id} ${index[l.id].seconds}s`)
  }
}
const keep = new Set(wanted.map((l) => l.file)), ids = new Set(wanted.map((l) => l.id))
for (const id of Object.keys(index)) if (!ids.has(id)) delete index[id]
for (const f of readdirSync(OUT)) if (f.endsWith('.mp3') && !keep.has(f)) rmSync(new URL(f, OUT))
writeFileSync(INDEX, JSON.stringify(index))
