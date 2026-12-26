/// <reference lib="webworker" />
// Speech to words (Moonshine) and words to meaning (MiniLM), both on this device.
import { env, pipeline } from '@huggingface/transformers'
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'
import mjsUrl from 'onnxruntime-web/ort-wasm-simd-threaded.mjs?url'
import { EXAMPLES } from '../brain/listen.ts'
import type { Intent } from '../brain/types.ts'

export type ToWorker = { type: 'load'; speech: boolean } | { type: 'hear'; id: number; audio?: Float32Array; text?: string }
export type FromWorker =
  | { type: 'progress'; part: number }
  | { type: 'ready' }
  | { type: 'failed'; why: string }
  | { type: 'heard'; id: number; text: string | null; closest?: { intent: Intent; score: number }; ms: number }

env.allowLocalModels = false
env.backends.onnx.wasm!.wasmPaths = { wasm: new URL(wasmUrl, self.location.href).href, mjs: new URL(mjsUrl, self.location.href).href }

const send = (m: FromWorker) => self.postMessage(m)
type Pipe = (input: unknown, options?: unknown) => Promise<any>
let speech: Pipe | null = null, meaning: Pipe | null = null
let examples: { intent: Intent; v: Float32Array }[] = []

/** Roughly what both models weigh. Files announce themselves one by one, so without this the bar would fill several times. */
const EXPECTED = 51e6
const sizes = new Map<string, [number, number]>()
function progress_callback(p: { status: string; file?: string; loaded?: number; total?: number }) {
  if (p.status !== 'progress' || !p.total || !p.file) return
  sizes.set(p.file, [p.loaded ?? 0, p.total])
  let got = 0, all = 0
  for (const [a, b] of sizes.values()) { got += a; all += b }
  send({ type: 'progress', part: got / Math.max(all, EXPECTED) })
}

async function embed(texts: string[]): Promise<Float32Array[]> {
  const out = await meaning!(texts, { pooling: 'mean', normalize: true })
  const [n, d] = out.dims as [number, number]
  return Array.from({ length: n }, (_, i) => (out.data as Float32Array).slice(i * d, (i + 1) * d))
}

async function load(withSpeech: boolean) {
  const opts = { device: 'wasm', dtype: 'q8', progress_callback } as const
  if (!meaning) {
    meaning = (await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', opts)) as unknown as Pipe
    const flat = Object.entries(EXAMPLES).flatMap(([intent, list]) => list.map((t) => ({ intent: intent as Intent, t })))
    const vs = await embed(flat.map((e) => e.t))
    examples = flat.map((e, i) => ({ intent: e.intent, v: vs[i]! }))
  }
  if (withSpeech && !speech) {
    speech = (await pipeline('automatic-speech-recognition', 'onnx-community/moonshine-tiny-ONNX', opts)) as unknown as Pipe
    await speech(new Float32Array(16000), { max_new_tokens: 8 }) // so the first real reply isn't the slow one
  }
}

/** The nearest intent, judged by its two best-matching examples so that one odd match can't decide. */
async function closest(text: string) {
  const [q] = await embed([text]), by = new Map<Intent, number[]>()
  for (const { intent, v } of examples) {
    let dot = 0
    for (let i = 0; i < v.length; i++) dot += v[i]! * q![i]!
    by.set(intent, [...(by.get(intent) ?? []), dot])
  }
  let best: { intent: Intent; score: number } = { intent: 'chat', score: 0 }
  for (const [intent, s] of by) {
    s.sort((a, b) => b - a)
    const score = s[0]! * 0.7 + s[1]! * 0.3
    if (score > best.score) best = { intent, score }
  }
  return best
}

let queue: Promise<void> = Promise.resolve()
self.onmessage = (e: MessageEvent<ToWorker>) => {
  const m = e.data
  queue = queue.then(async () => {
    try {
      if (m.type === 'load') { await load(m.speech); send({ type: 'ready' }); return }
      const t = performance.now()
      let text = m.text ?? null
      if (m.audio && speech) text = tidy((await speech(m.audio, { max_new_tokens: Math.min(220, Math.ceil((m.audio.length / 16000) * 8) + 16) })).text ?? '')
      send({ type: 'heard', id: m.id, text, closest: text && meaning ? await closest(text) : undefined, ms: performance.now() - t })
    } catch (x) {
      const why = x instanceof Error ? x.message : String(x)
      send(m.type === 'load' ? { type: 'failed', why } : { type: 'heard', id: m.id, text: m.type === 'hear' ? m.text ?? null : null, ms: 0 })
    }
  })
}

/** What speech models write for noise, or when they get stuck on a word, isn't something the player said. */
function tidy(t: string): string {
  t = t.replace(/\[[^\]]*\]|\([^)]*\)|["“”]/g, ' ').replace(/(^|\s)'|'(?=\s|$)/g, '$1').replace(/\s+/g, ' ').trim()
  return /(?:^|\s)(\S+(?:\s\S+){0,2})(?:\s\1){4,}(?=\s|$)/i.test(t) ? '' : t
}
