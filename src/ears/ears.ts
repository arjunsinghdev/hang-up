import type { Intent } from '../brain/types.ts'
import { Turns } from './turns.ts'
import workletUrl from './worklet.js?url&no-inline'
import type { FromWorker, ToWorker } from './worker.ts'
import workerUrl from './worker.ts?worker&url'

export interface Heard { text: string | null; closest?: { intent: Intent; score: number }; ms: number }

/** The models, in a worker so the picture never stutters while they think. */
export class Understanding {
  // Started from a blob so that it inherits this page's security policy. A worker started from its own address would have none.
  #worker = new Worker(URL.createObjectURL(new Blob([`import ${JSON.stringify(new URL(workerUrl, import.meta.url).href)}`], { type: 'text/javascript' })), { type: 'module' })
  #waiting = new Map<number, (h: Heard) => void>()
  #id = 0
  #settle: ((ok: boolean) => void) | null = null
  ready = false
  dead = false
  why = ''
  onprogress: (part: number) => void = () => {}

  constructor() {
    this.#worker.onmessage = (e: MessageEvent<FromWorker>) => {
      const m = e.data
      if (m.type === 'progress') this.onprogress(m.part)
      else if (m.type === 'heard') { this.#waiting.get(m.id)?.(m); this.#waiting.delete(m.id) }
      else { this.ready = m.type === 'ready'; if (m.type === 'failed') this.why = m.why; this.#settle?.(this.ready) }
    }
    this.#worker.onerror = (e) => { this.why = e.message; this.ready = false; this.dead = true; this.#settle?.(false); for (const f of this.#waiting.values()) f({ text: null, ms: 0 }); this.#waiting.clear() }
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
  #opening: Promise<void> | null = null
  #on = false
  turns = new Turns()
  onreply: (audio: Float32Array) => void = () => {}

  /** Asking twice while the browser is still asking the player must not open two microphones. */
  open(): Promise<void> {
    this.#opening ??= this.#open().catch((e) => { this.close(); throw e })
    return this.#opening
  }
  async #open(): Promise<void> {
    this.#stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } })
    this.#ctx = new AudioContext() // the worklet brings it down to 16 kHz; Firefox won't join a microphone to a context at another rate
    await this.#ctx.audioWorklet.addModule(workletUrl)
    const tap = new AudioWorkletNode(this.#ctx, 'tap', { numberOfOutputs: 0 })
    tap.port.onmessage = (e: MessageEvent<Float32Array>) => {
      if (!this.#on) return
      const reply = this.turns.push(e.data)
      if (reply) { this.#on = false; this.onreply(reply) }
    }
    this.#ctx.createMediaStreamSource(this.#stream).connect(tap)
  }
  get level() { return this.#on ? this.turns.level : 0 }
  listen() { this.turns.reset(); this.#on = true }
  rest() { this.#on = false }
  close() { this.#on = false; this.#stream?.getTracks().forEach((t) => t.stop()); void this.#ctx?.close(); this.#ctx = this.#stream = this.#opening = null }
}
