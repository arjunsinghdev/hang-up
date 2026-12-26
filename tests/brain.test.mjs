import { test } from 'node:test'
import assert from 'node:assert/strict'
import { numbers, leaks, readIntent } from '../src/brain/listen.ts'
import { Mind, everyLine } from '../src/brain/mind.ts'
import { MEERA } from '../src/brain/victim.ts'
import { OFFICER } from '../src/callers/officer.ts'
import { CALLERS } from '../src/callers/index.ts'
import { INTENTS, STEPS, TACTICS } from '../src/brain/types.ts'

const seeded = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32 }

test('hears digits the way people say them', () => {
  for (const [said, want] of [['four eight one two zero nine', '481209'], ['four eighty one, two oh nine', '481209'], ['48 12 09', '481209'], ['double six one eight', '6618'], ['seventy three fifty', '7350'], ['twenty', '20'], ['four eight one two hundred nine', '481209'], ['four hundred eighty one thousand two hundred and nine', '481209'], ['four lakh eighty one thousand two hundred and nine', '481209'], ['four eight one two nought nine', '481209'], ['seven cats and three fifty rupee notes', '7 350'], ['no numbers', '']]) assert.equal(numbers(said).join(' '), want, said)
})
test('only real secrets count as leaks', () => {
  assert.deepEqual(leaks('it is 481 209', MEERA).map((s) => s.id), ['otp'])
  assert.deepEqual(leaks('it is 111 222', MEERA), [])
  assert.deepEqual(leaks('Kulkarni, from Mysore', MEERA).map((s) => s.id), ['maiden', 'city'])
})
test('understands common replies without any model', () => {
  for (const [said, want] of [['This is a scam!', 'accuse'], ['I’ll call the bank back myself', 'callback'], ['hold on, my glasses', 'stall'], ['I won’t tell you that', 'refuse'], ['who are you really', 'doubt'], ['am I going to jail', 'scared'], ['okay what now', 'agree'], ['what was in it', 'question'], ['my parrot sings', 'chat'], ['...', 'silent'], ['7350', 'leak']]) assert.equal(readIntent(said, MEERA), want, said)
})
test('learns which trick works on you', () => {
  let chosen = 0, turns = 0
  for (let s = 1; s <= 60; s++) {
    const m = new Mind(OFFICER, seeded(s))
    m.open()
    let last = null
    for (let i = 0; i < 24 && m.patience > 0; i++) {
      m.patience = 100 // hold the call open to look only at learning
      const t = m.hear('x', last === 'guilt' ? 'confused' : 'refuse')
      if (t.tactic) { last = t.tactic; if (i > 12) { turns++; chosen += +(t.tactic === 'guilt') } }
    }
  }
  assert.ok(chosen / turns > 1.5 / TACTICS.length, `picked the working trick ${(100 * chosen / turns).toFixed(0)}% of the time`)
})
test('calls end the way they should', () => {
  const play = (seed, reply) => { const m = new Mind(OFFICER, seeded(seed)); let t = m.open(), n = 0; while (!t.over && n++ < 200) t = m.hear('x', reply(n), []); return { m, t, n } }
  assert.equal(play(1, () => 'accuse').t.over, 'quit')
  const staller = play(2, () => 'stall'); assert.equal(staller.t.over, 'quit'); assert.ok(staller.n >= 12, 'stalling lasts')
  const yes = play(3, () => 'agree'); assert.equal(yes.t.over, null); assert.equal(yes.t.step, 'prize'); assert.ok(yes.t.grip > 90)
  const m = new Mind(OFFICER, seeded(4)); m.open()
  assert.equal(m.hear('481209', 'leak', leaks('481209', MEERA)).over, 'won')
})
test('every caller can answer everything, briefly and without repeating a line id', () => {
  for (const c of CALLERS) {
    const lines = everyLine(c)
    assert.equal(new Set(lines.map((l) => l.id)).size, lines.length)
    for (const i of INTENTS) assert.ok(c.react[i].length >= 2, `${c.id} ${i}`)
    for (const t of TACTICS) assert.ok(c.push[t].length >= 2, `${c.id} ${t}`)
    for (const s of STEPS) assert.ok(c.ask[s].length >= 2, `${c.id} ${s}`)
    for (const l of lines) assert.ok(l.text.length < 170, l.text)
  }
})
test('finds where a spoken reply ends, and ignores a click', async () => {
  const { Turns, FRAME, RATE } = await import('../src/ears/turns.ts')
  const r = seeded(9), noise = (n, v) => Array.from({ length: Math.round((n * RATE) / FRAME) }, () => Float32Array.from({ length: FRAME }, () => (r() * 2 - 1) * v))
  const run = (...parts) => { const t = new Turns(), out = [], early = []; t.onpause = (a) => early.push(a); t.onresume = () => early.push('more'); for (const f of parts.flat()) { const x = t.push(f); if (x) out.push(+(x.length / RATE).toFixed(1)) } return { out, early } }
  const one = run(noise(1, 0.002), noise(1.5, 0.15), noise(1.5, 0.002))
  assert.equal(one.out.length, 1); assert.ok(one.out[0] > 2.2 && one.out[0] < 3, String(one.out)); assert.equal(one.early.length, 1)
  const thinking = run(noise(1, 0.002), noise(1, 0.15), noise(0.55, 0.002), noise(1, 0.15), noise(1.2, 0.002))
  assert.equal(thinking.out.length, 1, 'a short pause does not end the reply'); assert.equal(thinking.early[1], 'more')
  assert.deepEqual(run(noise(1, 0.002), noise(0.06, 0.3), noise(2, 0.002)).out, [])
  assert.equal(run(noise(1, 0.012), noise(1.2, 0.15), noise(1.5, 0.012)).out.length, 1, 'works in a noisy room')
})
test('a code read out in two halves is still a leak, once', () => {
  assert.deepEqual(leaks('two zero nine', MEERA, 'it says four eight one').map((s) => s.id), ['otp'])
  assert.deepEqual(leaks('okay', MEERA, 'four eight one two zero nine'), [])
  assert.deepEqual(leaks('I have seven cats and three fifty rupee notes', MEERA), [])
})
test('everyday phrases are not taken for their opposite', () => {
  for (const [said, want] of [['Is he lying in a hospital bed?', 'question'], ['Did you stop the fraud on my account?', 'question'], ['I promise I won’t tell anyone', 'agree'], ['I can’t hear you', 'confused'], ['Please don’t call the police', 'chat'], ['I will send the money now', 'agree'], ['I have opened the app', 'agree'], ['Tell me what to do', 'agree'], ['You are lying', 'accuse'], ['you are a fraud', 'accuse']]) assert.equal(readIntent(said, MEERA), want, said)
  assert.notEqual(readIntent('I never made that payment', MEERA), 'refuse')
})
test('someone who does as they are told still sees how it was done, and someone who resists is asked for more', () => {
  for (let s = 1; s <= 200; s++) {
    const m = new Mind(OFFICER, seeded(s)); m.open()
    assert.ok(m.hear('yes', 'agree').tactic, 'the first reply is always worked on')
    const q = new Mind(OFFICER, seeded(s)); q.open(); let t
    for (let i = 0; i < 24; i++) t = q.hear('why', 'question')
    assert.equal(t.step, 'prize')
  }
})
