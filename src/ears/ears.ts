import type { Intent } from '../brain/types.ts'
import { RATE, Turns } from './turns.ts'
import workletUrl from './worklet.js?url&no-inline'
import type { FromWorker, ToWorker } from './worker.ts'

export interface Heard { text: string | null; closest?: { intent: Intent; score: number }; ms: number }

/** The models, in a worker so the picture never stutters while they think. */
export class Understanding {
  #worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
  #waiting = new Map<number, (h: Heard) => void>()
  #id = 0
  #settle: ((ok: boolean) => void) | null = null
  ready = false
  why = ''
  onprogress: (part: number) => void = () => {}

  constructor() {
    this.#worker.onmessage = (e: MessageEvent<FromWorker>) => {
      const m = e.data
      if (m.type === 'progress') this.onprogress(m.part)
      else if (m.type === 'heard') { this.#waiting.get(m.id)?.(m); this.#waiting.delete(m.id) }
      else { this.ready = m.type === 'ready'; if (m.type === 'failed') this.why = m.why; this.#settle?.(this.ready) }
    }
    this.#worker.onerror = (e) => { this.why = e.message; this.ready = false; this.#settle?.(false); for (const f of this.#waiting.values()) f({ text: null, ms: 0 }); this.#waiting.clear() }
  }
  load(speech: boolean): Promise<boolean> {
    return new Promise((res) => { this.#settle = res; this.#post({ type: 'load', speech }) })
  }
  hear(what: { audio?: Float32Array; text?: string }): Promise<Heard> {
    if (!this.ready) return Promise.resolve({ text: what.text ?? null, ms: 0 })
    const id = ++this.#id
    return new Promise((res) => { this.#waiting.set(id, res); this.#post({ type: 'hear', id, ...what }) })
  }
  #post(m: ToWorker) { this.#worker.postMessage(m) }
}

/** The microphone. It listens only between `listen()` and `rest()`, so the caller never hears themselves. */
export class Mic {
  #ctx: AudioContext | null = null
  #stream: MediaStream | null = null
  #on = false
  turns = new Turns()
  onreply: (audio: Float32Array) => void = () => {}

  async open(): Promise<void> {
    this.#stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } })
    this.#ctx = new AudioContext({ sampleRate: RATE })
    await this.#ctx.audioWorklet.addModule(workletUrl)
    const tap = new AudioWorkletNode(this.#ctx, 'tap', { numberOfOutputs: 0 })
    tap.port.onmessage = (e: MessageEvent<Float32Array>) => {
      if (!this.#on) return
      const reply = this.turns.push(e.data)
      if (reply) { this.#on = false; this.onreply(reply) }
    }
    this.#ctx.createMediaStreamSource(this.#stream).connect(tap)
  }
  get isOpen() { return !!this.#ctx }
  get level() { return this.#on ? this.turns.level : 0 }
  listen() { this.turns.reset(); this.#on = true }
  rest() { this.#on = false }
  close() { this.#on = false; this.#stream?.getTracks().forEach((t) => t.stop()); void this.#ctx?.close(); this.#ctx = this.#stream = null }
}
