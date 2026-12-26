import { everyLine, Mind, type Moment, type Turn } from '../brain/mind.ts'
import { readIntent, leaks } from '../brain/listen.ts'
import { MEERA } from '../brain/victim.ts'
import { TACTICS, type Caller, type Tactic } from '../brain/types.ts'
import { Mic, Understanding, type Heard } from '../ears/ears.ts'
import { PhoneLine } from '../voice/line.ts'

export type Phase = 'home' | 'ringing' | 'call' | 'report'
export type Outcome = 'quit' | 'hung' | 'won'
export interface Report { caller: Caller; outcome: Outcome; seconds: number; moments: Moment[]; best: boolean; soft: Tactic | null; taken: string[] }
const SILENCE = 9000

/** One evening by the phone: who is ringing, whose turn it is to talk, and how it ended. */
export class Evening {
  phase = $state<Phase>('home')
  caller = $state<Caller | null>(null)
  caption = $state('')
  you = $state('')
  turn = $state<'them' | 'you' | 'thinking'>('them')
  tactic = $state<Tactic | null>(null)
  grip = $state(18)
  patience = $state(100)
  seconds = $state(0)
  taken = $state<string[]>([])
  report = $state<Report | null>(null)
  voice = $state(false)
  download = $state<number | null>(null)
  /** The phone is really ringing: everything the call needs has loaded. */
  ringing = $state(false)
  problem = $state('')
  bests = $state<Record<string, number>>(read())

  mic = new Mic()
  line: PhoneLine | null = null
  #ears: Understanding | null = null
  #hasSpeech = false
  #mind: Mind | null = null
  #run = 0
  #timer = 0
  #silence = 0
  #stopRing: (() => void) | null = null

  /** Picking a caller. Must start from a tap, or the browser won't allow sound. */
  async pick(caller: Caller, voice: boolean) {
    const run = ++this.#run
    this.line ??= new PhoneLine()
    void this.line.wake()
    this.problem = ''; this.caller = caller; this.voice = voice; this.report = null
    this.caption = this.you = ''; this.tactic = null; this.grip = 18; this.patience = 100; this.seconds = 0; this.taken = []
    this.ringing = false; this.phase = 'ringing'
    const clips = this.line.prepare(everyLine(caller).map((l) => l.id)).catch(() => {})
    if (voice && !(await this.#openEars())) this.voice = false
    if (run !== this.#run) return
    await clips
    if (run !== this.#run) return
    this.download = null
    this.#stopRing = this.line.ring(); this.ringing = true
  }
  async #openEars(): Promise<boolean> {
    try { if (!this.mic.isOpen) await this.mic.open() } catch { this.problem = 'No microphone, so you can type your replies instead.'; return false }
    if (this.#hasSpeech) return true
    this.download = 0
    this.#ears ??= new Understanding()
    this.#ears.onprogress = (p) => { this.download = p }
    this.#hasSpeech = await this.#ears.load(true)
    if (!this.#hasSpeech) this.problem = 'The listening model couldn’t load, so you can type your replies instead.'
    return this.#hasSpeech
  }

  answer() {
    if (!this.caller || this.phase !== 'ringing' || !this.ringing) return
    this.#quietRing()
    this.phase = 'call'
    this.#mind = new Mind(this.caller)
    let early: Promise<Heard> | null = null
    this.mic.turns.onpause = (audio) => { early = this.#ears!.hear({ audio }) }
    this.mic.turns.onresume = () => { early = null }
    this.mic.onreply = (audio) => { const e = early; early = null; void this.#heard({ audio }, e) }
    const from = performance.now()
    this.#timer = window.setInterval(() => { this.seconds = (performance.now() - from) / 1000 }, 250)
    void this.#speak(this.#mind.open())
  }

  async #speak(t: Turn) {
    const run = this.#run
    clearTimeout(this.#silence); this.mic.rest()
    this.turn = 'them'; this.grip = t.grip; this.patience = t.patience
    for (const [i, l] of t.lines.entries()) {
      // The string goes tight on the line that pulls it, not on the reply before it.
      if (i === t.lines.length - 1) this.tactic = t.tactic
      this.caption = l.text
      await this.line!.say(l.id, l.text)
      if (run !== this.#run) return
      await new Promise((r) => setTimeout(r, 180))
      if (run !== this.#run) return
    }
    if (t.over) return this.#finish(t.over)
    this.#yourTurn()
  }
  #yourTurn() {
    this.turn = 'you'
    if (this.voice) this.mic.listen()
    this.#waitForReply()
  }
  #waitForReply() {
    clearTimeout(this.#silence)
    this.#silence = window.setTimeout(() => {
      if (this.voice && this.mic.turns.talking) return this.#waitForReply()
      this.#reply('', undefined)
    }, this.voice ? SILENCE : SILENCE * 3)
  }
  /** Typing counts as being there, so the caller doesn't fill the silence. */
  typing() { if (this.turn === 'you') this.#waitForReply() }

  say(text: string) { if (text.trim() && this.turn === 'you') void this.#heard({ text: text.trim() }) }

  async #heard(what: { audio?: Float32Array; text?: string }, early: Promise<Heard> | null = null) {
    const run = this.#run
    clearTimeout(this.#silence); this.mic.rest(); this.turn = 'thinking'
    const h = early ? await early : this.#ears ? await this.#ears.hear(what) : { text: what.text ?? null, closest: undefined }
    if (run !== this.#run || this.phase !== 'call') return
    // A noise that wasn't words: keep listening rather than answering nothing.
    if (!h.text) return this.#yourTurn()
    this.#reply(h.text, h.closest)
  }
  #reply(text: string, closest: Parameters<typeof readIntent>[2]) {
    const lost = leaks(text, MEERA)
    if (text) this.you = text
    const t = this.#mind!.hear(text, readIntent(text, MEERA, closest), lost)
    this.taken = this.#mind!.taken.map((s) => s.id)
    void this.#speak(t)
  }

  /** The best move in the game, and in real life. */
  hangUp() {
    if (this.phase === 'ringing') { this.#run++; this.#quietRing(); this.download = null; this.phase = 'home'; return }
    if (this.phase === 'call') this.#finish('hung')
  }
  #finish(outcome: Outcome) {
    this.#run++
    clearInterval(this.#timer); clearTimeout(this.#silence)
    this.mic.rest(); this.line!.hush(); this.line!.click()
    const m = this.#mind!, caller = this.caller!, seconds = Math.round(this.seconds)
    const best = outcome !== 'won' && seconds > (this.bests[caller.id] ?? 0)
    if (best) { this.bests = { ...this.bests, [caller.id]: seconds }; try { localStorage.setItem('hang-up', JSON.stringify(this.bests)) } catch { /* private window: play on without a record */ } }
    // The trick that moved you most, counting only what actually happened on this call.
    const moved = TACTICS.map((t) => [t, m.history.filter((h) => h.before === t).reduce((s, h) => s + h.gripChange, 0)] as const).sort((a, b) => b[1] - a[1])[0]!
    this.report = { caller, outcome, seconds, moments: m.history, best, soft: moved[1] > 0 ? moved[0] : null, taken: m.taken.map((s) => s.label) }
    this.tactic = null
    this.phase = 'report'
  }
  home() { this.#run++; this.#quietRing(); this.phase = 'home'; this.caller = null; this.mic.close() }
  #quietRing() { this.#stopRing?.(); this.#stopRing = null; this.ringing = false }
}
function read(): Record<string, number> {
  try { const v: unknown = JSON.parse(localStorage.getItem('hang-up') ?? '{}'); return v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([, n]) => Number.isFinite(n))) as Record<string, number> : {} } catch { return {} }
}
