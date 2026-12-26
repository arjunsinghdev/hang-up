import { KokoroTTS } from 'kokoro-js'
const t0 = Date.now()
const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'q8', device: 'cpu' })
console.log('loaded', Date.now() - t0, 'ms;', Object.entries(tts.voices).map(([k, v]) => `${k}:${v.overallGrade}`).join(' '))
const lines = [
  ['bm_george', 0.95, 'Good afternoon. Am I speaking with Meera Rao? Please do not disconnect. This call is being recorded.'],
  ['am_michael', 1.02, "Ma'am, listen to me carefully. There is a parcel in your name, and what we found inside it is very serious."],
  ['af_heart', 1.05, "Oh thank goodness you picked up. I'm calling from your bank's safety desk, and someone is in your account right now."],
]
for (const [voice, speed, text] of lines) {
  const t = Date.now(), a = await tts.generate(text, { voice, speed })
  const sec = a.audio.length / a.sampling_rate
  await a.save(`.voice-test/${voice}.wav`)
  let peak = 0, sum = 0; for (const v of a.audio) { peak = Math.max(peak, Math.abs(v)); sum += v * v }
  console.log(voice, sec.toFixed(1) + 's audio in', Date.now() - t, 'ms, peak', peak.toFixed(2), 'rms', Math.sqrt(sum / a.audio.length).toFixed(3))
}
