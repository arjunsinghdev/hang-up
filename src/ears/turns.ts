/** Finds where one spoken reply starts and ends. Fed 32 ms frames at 16 kHz; pure, so it can be tested on recordings. */
export const RATE = 16000
export const FRAME = 512
const MS = (FRAME / RATE) * 1000

export class Turns {
  /** How long a pause ends the reply. Short enough to feel alive, long enough for someone choosing their words. */
  endAfter = 850
  /** Called at a shorter pause with the reply so far, so that work on it can start before it's certain it has ended. */
  onpause: (soFar: Float32Array) => void = () => {}
  /** They carried on after that pause: what was started is out of date. */
  onresume: () => void = () => {}
  #paused = false
  #floor = 0.004
  #before: Float32Array[] = []
  #take: Float32Array[] = []
  #recent: boolean[] = []
  #talking = false
  #quiet = 0
  #voiced = 0
  level = 0

  get talking() { return this.#talking }
  reset() { this.#before = []; this.#take = []; this.#recent = []; this.#talking = false; this.#quiet = 0; this.#voiced = 0; this.#paused = false }

  /** Returns the whole reply once it has ended, otherwise null. */
  push(frame: Float32Array): Float32Array | null {
    let sum = 0
    for (const v of frame) sum += v * v
    const v = Math.sqrt(sum / frame.length)
    this.level = v
    // The room's own noise: falls at once, rises slowly, and never so high that a voice counts as noise.
    this.#floor = Math.min(0.02, v < this.#floor ? v * 0.5 + this.#floor * 0.5 : this.#floor + (v - this.#floor) * 0.004)
    const voiced = v > Math.max(0.006, this.#floor * 3)
    this.#recent = [...this.#recent.slice(-5), voiced]
    if (!this.#talking) {
      this.#before = [...this.#before.slice(-14), frame] // keep the soft first sound of a word
      if (this.#recent.filter(Boolean).length < 4) return null
      this.#talking = true; this.#take = this.#before; this.#before = []; this.#quiet = 0; this.#voiced = 4
      return null
    }
    this.#take.push(frame)
    if (voiced) { this.#quiet = 0; this.#voiced++; if (this.#paused) { this.#paused = false; this.onresume() } } else this.#quiet += MS
    const enough = this.#voiced * MS > 160
    if (enough && !this.#paused && this.#quiet >= this.endAfter * 0.42) { this.#paused = true; this.onpause(this.#joined()) }
    if (this.#quiet < this.endAfter && this.#take.length * MS < 20000) return null
    const out = this.#joined()
    this.reset()
    return enough ? out : null // a click or a cough isn't a reply
  }
  #joined() {
    const out = new Float32Array(this.#take.length * FRAME)
    this.#take.forEach((f, i) => out.set(f, i * FRAME))
    return out
  }
}
