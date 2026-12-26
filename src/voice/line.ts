/** The phone line: plays the caller's recorded words through a telephone's narrow sound. */
type Index = Record<string, { file: string; seconds: number }>
const at = (file: string) => new URL(`voice/${file}`, document.baseURI).href

export class PhoneLine {
  #ctx = new AudioContext()
  #in = this.#ctx.createGain()
  #meter = this.#ctx.createAnalyser()
  #samples = new Float32Array(512)
  #index: Index | null = null
  #clips = new Map<string, AudioBuffer>()
  #now: { stop: () => void } | null = null

  constructor() {
    const low = new BiquadFilterNode(this.#ctx, { type: 'highpass', frequency: 260 })
    const high = new BiquadFilterNode(this.#ctx, { type: 'lowpass', frequency: 4200, Q: 0.6 })
    const body = new BiquadFilterNode(this.#ctx, { type: 'peaking', frequency: 1500, gain: 4, Q: 0.8 })
    this.#meter.fftSize = 512
    this.#in.connect(low).connect(body).connect(high).connect(this.#meter).connect(this.#ctx.destination)
  }
  /** Browsers allow sound only after a tap, so call this from one. */
  wake() { return this.#ctx.resume() }

  async prepare(ids: string[]): Promise<void> {
    this.#index ??= (await (await fetch(at('index.json'))).json()) as Index
    const index = this.#index, todo = ids.filter((id) => index[id] && !this.#clips.has(id))
    await Promise.all(Array.from({ length: 8 }, async () => {
      for (let id = todo.pop(); id; id = todo.pop()) {
        const r = await fetch(at(index[id]!.file))
        if (r.ok) this.#clips.set(id, await this.#ctx.decodeAudioData(await r.arrayBuffer()))
      }
    }))
  }
  /** Resolves true when the line has been said in full, false if it was cut off. */
  say(id: string, text: string): Promise<boolean> {
    this.hush()
    const clip = this.#clips.get(id)
    return new Promise((res) => {
      let done = false
      const end = (whole: boolean) => { if (!done) { done = true; this.#now = null; res(whole) } }
      // Without its recording a line still takes the time it would take to read.
      if (!clip) { const t = setTimeout(() => end(true), 500 + text.length * 48); this.#now = { stop: () => { clearTimeout(t); end(false) } }; return }
      const src = new AudioBufferSourceNode(this.#ctx, { buffer: clip })
      src.connect(this.#in); src.onended = () => end(true); src.start()
      // If the sound device dies the clip never ends, and the call must not wait for it.
      setTimeout(() => end(true), clip.duration * 1000 + 1500)
      this.#now = { stop: () => { end(false); src.stop() } }
    })
  }
  hush() { this.#now?.stop() }
  get level() {
    this.#meter.getFloatTimeDomainData(this.#samples)
    let s = 0
    for (const v of this.#samples) s += v * v
    return Math.min(1, Math.sqrt(s / this.#samples.length) * 6)
  }
  /** A ring made from two tones, so there is nothing to download before the first call. */
  ring(): () => void {
    const g = this.#ctx.createGain(); g.gain.value = 0; g.connect(this.#ctx.destination)
    const tones = [420, 480].map((frequency) => { const o = new OscillatorNode(this.#ctx, { frequency }); o.connect(g); o.start(); return o })
    const beat = () => { const t = this.#ctx.currentTime; for (const d of [0, 0.6]) { g.gain.setTargetAtTime(0.09, t + d, 0.01); g.gain.setTargetAtTime(0, t + d + 0.4, 0.02) } }
    beat(); const timer = setInterval(beat, 2600)
    return () => { clearInterval(timer); tones.forEach((o) => o.stop()); g.disconnect() }
  }
  /** The receiver going down. */
  click() {
    const t = this.#ctx.currentTime, g = this.#ctx.createGain(), o = new OscillatorNode(this.#ctx, { type: 'triangle', frequency: 190 })
    g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16)
    o.frequency.exponentialRampToValueAtTime(60, t + 0.14); o.connect(g).connect(this.#ctx.destination); o.start(t); o.stop(t + 0.18)
  }
}
