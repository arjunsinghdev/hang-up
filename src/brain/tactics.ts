import type { Tactic } from './types.ts'

/** What each string is called, its silk colour, and the one thing to remember when a real caller pulls it. */
export const TRICKS: Record<Tactic, { name: string; silk: string; how: string; answer: string }> = {
  authority: { name: 'Authority', silk: '#1f4fd8', how: 'Sounding too important to question', answer: 'Real officials never mind you checking. Hang up and ring the number on their website.' },
  fear: { name: 'Fear', silk: '#c81e3a', how: 'Making something terrible feel certain', answer: 'Nobody can arrest you over the phone. Fear is there to stop you thinking.' },
  urgency: { name: 'Rush', silk: '#f26b1d', how: 'Taking away your time to think', answer: 'Anything real can wait ten minutes. If it can’t wait, it isn’t real.' },
  isolation: { name: 'Secrecy', silk: '#5b2a86', how: 'Cutting you off from people who would notice', answer: '“Don’t tell anyone” is the clearest sign there is. Tell someone at once.' },
  helper: { name: 'Kindness', silk: '#e2559a', how: 'Being the only one on your side', answer: 'Warmth isn’t proof. A stranger can be lovely and still be robbing you.' },
  proof: { name: 'Proof', silk: '#0f8a6d', how: 'Knowing things only the real one would know', answer: 'Names, addresses and balances leak all the time. Knowing them proves nothing.' },
  guilt: { name: 'Guilt', silk: '#c79a10', how: 'Making “no” feel cruel', answer: 'You don’t owe a caller anything. A real person in trouble can stand a call back.' },
}
