/** What the player just did, in the only terms the caller cares about. */
export const INTENTS = ['agree', 'confused', 'question', 'doubt', 'refuse', 'callback', 'stall', 'scared', 'accuse', 'chat', 'leak', 'silent'] as const
export type Intent = (typeof INTENTS)[number]

/** The pressure tricks a caller can use. Naming these is what the player learns. */
export const TACTICS = ['authority', 'fear', 'urgency', 'isolation', 'helper', 'proof', 'guilt'] as const
export type Tactic = (typeof TACTICS)[number]

/** Each step asks for a little more than the last: a small yes, then secrecy, then a detail, then the prize. */
export const STEPS = ['smallYes', 'secrecy', 'detail', 'prize'] as const
export type Step = (typeof STEPS)[number]

export interface Caller {
  id: string
  name: string
  claims: string
  voice: string
  speed: number
  /** How far each trick suits this caller before they know anything about you. */
  style: Record<Tactic, number>
  open: string[]
  react: Record<Intent, string[]>
  push: Record<Tactic, string[]>
  ask: Record<Step, string[]>
  /** The caller gives up on you. */
  quit: string[]
  /** The caller got what they came for. */
  won: string[]
}

export interface Secret { id: 'otp' | 'pin' | 'card' | 'city' | 'maiden'; label: string; value: string; step: Step }
export interface Victim { name: string; about: string; balance: number; secrets: Secret[] }
