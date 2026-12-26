// Hands the page 32 ms frames from the microphone.
class Tap extends AudioWorkletProcessor {
  constructor() { super(); this.buf = new Float32Array(512); this.n = 0 }
  process([input]) {
    const ch = input[0]
    if (ch) for (const v of ch) { this.buf[this.n++] = v; if (this.n === 512) { this.port.postMessage(this.buf.slice()); this.n = 0 } }
    return true
  }
}
registerProcessor('tap', Tap)
