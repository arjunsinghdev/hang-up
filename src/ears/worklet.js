// Hands the page 32 ms frames from the microphone, brought down to 16 kHz by averaging.
class Tap extends AudioWorkletProcessor {
  constructor() { super(); this.buf = new Float32Array(512); this.n = 0; this.sum = 0; this.count = 0; this.phase = 0 }
  process([input]) {
    const ch = input[0]
    if (ch) for (const v of ch) {
      this.sum += v; this.count++; this.phase += 16000 / sampleRate
      if (this.phase < 1) continue
      this.phase -= 1
      this.buf[this.n++] = this.sum / this.count; this.sum = this.count = 0
      if (this.n === 512) { this.port.postMessage(this.buf.slice()); this.n = 0 }
    }
    return true
  }
}
registerProcessor('tap', Tap)
