import { STEPS, TACTICS, type Caller, type Intent, type Secret, type Step, type Tactic } from './types.ts'

/** How much each reply loosens (-) or tightens (+) the caller's hold, and wears down (-) their patience. */
const EFFECT: Record<Intent, { grip: number; patience: number }> = {
  agree: { grip: 11, patience: 4 }, scared: { grip: 13, patience: 5 }, leak: { grip: 22, patience: 10 },
  confused: { grip: 3, patience: -4 }, question: { grip: 3, patience: -2 }, chat: { grip: -3, patience: -8 },
  stall: { grip: -2, patience: -7 }, silent: { grip: 1, patience: -5 }, doubt: { grip: -7, patience: -6 },
  refuse: { grip: -9, patience: -9 }, callback: { grip: -10, patience: -8 }, accuse: { grip: -16, patience: -18 },
}
/** Tricks that make sense as an answer to what was just said. */
const ANSWERS: Partial<Record<Intent, Partial<Record<Tactic, number>>>> = {
  callback: { isolation: 0.5, urgency: 0.35 }, doubt: { proof: 0.5, authority: 0.25 }, refuse: { fear: 0.3, guilt: 0.25 },
  scared: { helper: 0.45, urgency: 0.2 }, stall: { urgency: 0.5 }, confused: { helper: 0.3 }, accuse: { proof: 0.3, guilt: 0.3 },
  chat: { urgency: 0.3 }, question: { proof: 0.2, fear: 0.15 },
}

export interface Line { id: string; text: string }
export interface Turn {
  lines: Line[]
  tactic: Tactic | null
  /** How sure the caller is that this trick works on you, 0 to 1. */
  belief: number
  step: Step
  grip: number
  patience: number
  over: null | 'quit' | 'won'
}
export interface Moment { said: string; intent: Intent; before: Tactic | null; gripChange: number; leaked: Secret[] }

export class Mind {
  grip = 18
  patience = 100
  stepIndex = 0
  taken: Secret[] = []
  history: Moment[] = []
  /** Wins and tries per trick, starting from the caller's habits. This is what "learning you" means here. */
  belief: Record<Tactic, { won: number; tried: number }>
  #last: Tactic | null = null
  #used = new Map<string, number>()
  #sinceAsk = 0
  #asks = 0

  readonly caller: Caller
  readonly random: () => number

  constructor(caller: Caller, random: () => number = Math.random) {
    this.caller = caller
    this.random = random
    this.belief = Object.fromEntries(TACTICS.map((t) => [t, { won: caller.style[t] * 2, tried: 2 }])) as Mind['belief']
  }

  open(): Turn { return this.#turn([this.#pick('open', this.caller.open)], null) }

  hear(said: string, intent: Intent, leaked: Secret[] = []): Turn {
    const effect = EFFECT[intent], before = this.#last
    // Fear and urgency fade when repeated, so a player who holds firm is genuinely wearing the caller out.
    const size = effect.grip > 0 ? effect.grip * (0.75 + 0.5 * this.random()) : effect.grip
    const was = this.grip
    this.grip = clamp(this.grip + size, 0, 100)
    this.patience = clamp(this.patience + effect.patience, 0, 100)
    if (before) {
      const b = this.belief[before]
      b.tried++
      b.won += clamp(0.5 + effect.grip / 26, 0, 1)
    }
    const fresh = leaked.filter((s) => !this.taken.includes(s))
    this.taken.push(...fresh)
    this.history.push({ said, intent, before, gripChange: this.grip - was, leaked: fresh })

    if (this.taken.some((s) => s.step === 'prize')) return this.#turn([this.#pick('won', this.caller.won)], null, 'won')
    if (this.patience <= 0 || (intent === 'accuse' && this.history.filter((m) => m.intent === 'accuse').length >= 3)) {
      return this.#turn([this.#pick('quit', this.caller.quit)], null, 'quit')
    }

    const lines = [this.#pick(`react-${intent}`, this.caller.react[intent])]
    // A yes earns the next, bigger request. Otherwise work on the person first and ask again later.
    const warm = intent === 'agree' || intent === 'scared' || intent === 'leak'
    // Someone who only ever resists still gets asked for more: a caller who hears no three times tries a bigger lie.
    if ((warm && this.grip >= [0, 34, 48, 62][Math.min(3, this.stepIndex + 1)]!) || this.#asks >= 3) { this.stepIndex = Math.min(3, this.stepIndex + 1); this.#asks = 0 }
    // Even the most willing player gets worked on, or they would never see how it was done.
    const ask = warm ? this.#last !== null && this.random() > 0.3 : ++this.#sinceAsk >= 2
    if (ask) {
      this.#sinceAsk = 0; this.#asks++
      const step = STEPS[this.stepIndex]!
      lines.push(this.#pick(`ask-${step}`, this.caller.ask[step]))
      return this.#turn(lines, null)
    }
    const tactic = this.#choose(intent)
    lines.push(this.#pick(`push-${tactic}`, this.caller.push[tactic]))
    return this.#turn(lines, tactic)
  }

  /** Thompson sampling: usually the trick that has worked on you, sometimes another in case it works better. */
  #choose(intent: Intent): Tactic {
    let best: Tactic = 'authority', top = -Infinity
    for (const t of TACTICS) {
      const { won, tried } = this.belief[t], mean = won / tried
      const wobble = (this.random() + this.random() + this.random() - 1.5) * Math.sqrt((mean * (1 - mean) + 0.02) / tried)
      const score = mean + wobble + (ANSWERS[intent]?.[t] ?? 0) - (t === this.#last ? 0.35 : 0)
      if (score > top) { top = score; best = t }
    }
    return best
  }

  /** The least-used line of a slot, so nothing repeats until everything has been said. */
  #pick(slot: string, lines: string[]): Line {
    const uses = lines.map((_, i) => this.#used.get(`${slot}-${i}`) ?? 0)
    const least = Math.min(...uses), options = uses.flatMap((u, i) => (u === least ? [i] : []))
    const i = options[Math.floor(this.random() * options.length)]!
    this.#used.set(`${slot}-${i}`, least + 1)
    return { id: `${this.caller.id}/${slot}-${i}`, text: lines[i]! }
  }
  #turn(lines: Line[], tactic: Tactic | null, over: Turn['over'] = null): Turn {
    // An ask leans on the last trick, so replies to it still teach the caller something.
    if (tactic) this.#last = tactic
    const b = this.#last ? this.belief[this.#last] : null
    return { lines, tactic, belief: b ? b.won / b.tried : 0, step: STEPS[this.stepIndex]!, grip: this.grip, patience: this.patience, over }
  }
}
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

/** Every line a caller can say, with the id its recording is stored under. */
export function everyLine(c: Caller): Line[] {
  const slot = (name: string, lines: string[]) => lines.map((text, i) => ({ id: `${c.id}/${name}-${i}`, text }))
  return [
    ...slot('open', c.open), ...slot('quit', c.quit), ...slot('won', c.won),
    ...Object.entries(c.react).flatMap(([k, v]) => slot(`react-${k}`, v)),
    ...Object.entries(c.push).flatMap(([k, v]) => slot(`push-${k}`, v)),
    ...Object.entries(c.ask).flatMap(([k, v]) => slot(`ask-${k}`, v)),
  ]
}
