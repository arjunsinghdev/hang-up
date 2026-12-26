import type { Intent, Secret, Victim } from './types.ts'

const DIGIT: Record<string, string> = {
  zero: '0', nought: '0', oh: '0', o: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9',
}
const TEEN: Record<string, number> = { ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 }
const TENS: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 }

/** Words that can sit inside a number being read out without ending it. */
const GLUE = new Set(['and', 'um', 'uh', 'er', 'then', 'dash', 'space'])

/** Each unbroken stretch of digits: "four eighty one, two hundred nine" is one, "seven cats and three" is two. */
export function numbers(text: string): string[] {
  const w = text.toLowerCase().match(/\d+|[a-z]+/g) ?? [], runs: string[] = []
  let i = 0, run = '', repeat = 1
  const small = (): number | null => {
    const t = w[i] ?? ''
    if (TEEN[t]) { i++; return TEEN[t] }
    if (TENS[t]) { i++; const d = Number(DIGIT[w[i] ?? ''] ?? 0); if (d) i++; return TENS[t] + d }
    if (DIGIT[t] !== undefined) { i++; return Number(DIGIT[t]) }
    return null
  }
  const after = () => { const back = i; if (w[i] === 'and') i++; const v = small(); if (v === null) i = back; return v ?? 0 }
  const hundreds = (first: number): number => (w[i] === 'hundred' ? (i++, first * 100 + after()) : first)
  while (i < w.length) {
    const t = w[i]!
    let said = ''
    if (/^\d+$/.test(t)) { said = t; i++ }
    else if (t === 'double' || t === 'triple') { repeat = t === 'double' ? 2 : 3; i++; continue }
    else {
      const first = small()
      if (first === null) { i++; if (!GLUE.has(t)) { if (run) runs.push(run); run = '' } repeat = 1; continue }
      let v = hundreds(first)
      for (const [word, size] of [['lakh', 100000], ['thousand', 1000]] as const) {
        if (w[i] !== word) continue
        i++
        const back = i
        if (w[i] === 'and') i++
        const next = small()
        if (next === null) { i = back; v *= size; continue }
        const rest = hundreds(next)
        // "four lakh eighty one thousand two hundred nine": the thousands belong to what follows the lakh.
        if (word === 'lakh' && w[i] === 'thousand') { i++; v = v * size + rest * 1000 + hundreds(after()); break }
        v = v * size + rest
      }
      said = String(v)
    }
    run += said.repeat(repeat); repeat = 1
  }
  if (run) runs.push(run)
  return runs
}

/** Which secrets were just given away. `before` is the previous reply, because a code is often read out in two halves. */
export function leaks(text: string, victim: Victim, before = ''): Secret[] {
  const inside = (t: string, s: Secret) => (/^\d+$/.test(s.value) ? numbers(t).some((n) => n.includes(s.value)) : new RegExp(`\\b${s.value.toLowerCase()}\\b`).test(t.toLowerCase()))
  return victim.secrets.filter((s) => inside(text, s) || (!inside(before, s) && inside(`${before} ${text}`, s)))
}

/** Example sentences per intent. An utterance takes the intent of the examples it is closest to in meaning. */
export const EXAMPLES: Record<Exclude<Intent, 'leak' | 'silent'>, string[]> = {
  agree: ['okay', 'yes', 'alright, what do I do', 'yes I will do that', 'fine, tell me the next step', 'okay I am opening the app', 'yes this is Meera', 'I will send the money', 'sure, go ahead', 'I promise I won’t tell anyone', 'yes dear, what do I press', 'okay, I am listening', 'I am alone, yes', 'tell me what you need me to do'],
  confused: ['I don’t understand', 'what are you talking about', 'sorry, can you repeat that', 'I am confused', 'what do you mean', 'I can’t hear you', 'slow down please', 'can you explain that more slowly', 'you are going too fast for me', 'I lost you there', 'what was that last part'],
  question: ['what is in the parcel', 'how much money is it', 'why are you calling me', 'what happened', 'when did this happen', 'which account', 'what will happen to me', 'where are you calling from', 'who sent it', 'how bad is it', 'how long will this take', 'which hospital is he in'],
  doubt: ['who are you', 'how do I know you are real', 'show me some proof', 'what is your badge number', 'give me your employee number', 'this sounds strange', 'I don’t believe you', 'why would the bank ask for that', 'why should I trust you', 'tell me your full name and your office address', 'can I see some identification', 'are you really from the bank', 'how did you get my number', 'let me speak to your manager'],
  refuse: ['no', 'I will not do that', 'I am not giving you that', 'I am not sending any money', 'never', 'I can’t tell you my code', 'I don’t want to', 'leave me alone', 'absolutely not', 'that is private, I keep it to myself', 'I would rather not say', 'you are not getting anything from me', 'that is none of your business'],
  callback: ['I will call the bank myself', 'let me call you back', 'I will go to the police station', 'I will call the official number', 'let me ask my son first', 'I am going to visit the branch', 'I need to talk to my family', 'I will ring the branch manager', 'my daughter handles these things, I will ask her', 'I will check with my nephew directly', 'I will look up the number and phone them'],
  stall: ['wait a minute', 'hold on, let me find my glasses', 'one second, someone is at the door', 'let me get a pen', 'my phone is slow', 'can you hold please', 'I am looking for my card', 'the app is still loading', 'give me a moment, the kettle is boiling', 'my glasses are somewhere in the kitchen', 'let me sit down first', 'let me turn off the stove', 'my battery is low, let me find the charger', 'I have to feed the bird first'],
  scared: ['oh my god', 'please help me', 'I am scared', 'am I going to jail', 'please don’t arrest me', 'what should I do, I am so worried', 'is he going to be okay', 'I am shaking', 'please save me', 'I am crying', 'my heart is beating so fast', 'I can’t breathe'],
  accuse: ['this is a scam', 'you are a fraud', 'you are lying to me', 'I know what you are doing', 'you are a scammer', 'I am reporting you to the cyber crime police', 'you should be ashamed of yourself', 'you sound like a crook', 'you are trying to steal from me', 'you just want my money', 'this is a trick', 'nice try, thief'],
  chat: ['how is the weather there', 'have you eaten lunch', 'my parrot can sing', 'you have a nice voice', 'do you like music', 'let me tell you a story', 'does your mother know you do this job', 'I used to teach music'],
}

/** Phrases that settle it without a model, and keep the game playable while the model loads. */
const RULES: [Intent, RegExp][] = [
  ['accuse', /\b(scam(mer|s)?|fraudster|liar|you('re| are) (a |such a )?(fraud|lying|fake|thief)|this is (a )?fraud|con ?(man|artist)|cyber ?crime|report(ing)? you|fake (call|officer|police))\b/],
  ['confused', /\b(don.?t understand|confused|repeat|say (that|it) again|what do you mean|pardon|can.?t hear)\b/],
  ['agree', /\b((won't|will not|not going to) tell (any\w*|nobody|no one|them|him|her|my)|i(('ll| will)| am going to) (send|pay|do (it|that)|help)|i have (opened|sent|done)|tell me (what|the next)|what do i (do|press))\b/],
  ['callback', /\b(?<!don't |do not )(call (you |the bank |them )?back|call (my|the) (bank|branch|police|son|daughter|family)|(go|going|come) to the (bank|branch|station|police)|official number|(ask|talk to|speak to|tell) my (son|daughter|family|husband|wife|brother|sister|lawyer))\b/],
  ['stall', /\b(wait|hold on|one (second|minute|moment)|just a (second|minute|moment)|hang on|my glasses|a pen|at the door|(still|slowly) loading)\b/],
  ['refuse', /\b(i (will not|won.?t|can.?t|cannot|refuse|don.?t want)|not (giving|telling|sending|sharing|paying)|never (giving|telling|sending|sharing|doing)|^never|no way|leave me alone|stop calling)\b/],
  ['doubt', /\b(who (are|is) (you|this)|prove|proof|badge|employee (id|number)|how do i know|are you (really|real)|don.?t believe|suspicious|strange)\b/],
  ['scared', /\b(scared|afraid|oh (my )?god|please help|jail|arrest me|worried|frightened)\b/],
  ['question', /^(what|which|when|where|why|how|is|are|did|does|can|could)\b/],
  ['refuse', /^(no|nope|nah)\b/],
  ['agree', /^(yes|yeah|yep|ok|okay|sure|alright|fine|right|hello|go ahead|speaking)\b/],
]

/** `closest` is the language model's opinion, when it has one. A clear phrase still wins over a weak opinion. */
export function readIntent(text: string, victim: Victim, closest?: { intent: Intent; score: number }, before = ''): Intent {
  const t = text.toLowerCase().replace(/[’`]/g, "'").trim()
  if (!/[\p{L}\d]/u.test(t)) return 'silent'
  if (leaks(t, victim, before).length) return 'leak'
  const rule = RULES.find(([, r]) => r.test(t))?.[0]
  // "Why should I trust you" starts like a question but isn't one, so a question word alone is only a hint.
  const sure = rule === 'question' ? 0.36 : 0.62
  if (rule === 'accuse' || (rule && (!closest || closest.score < sure))) return rule
  return closest && closest.score >= 0.3 ? closest.intent : 'chat'
}
