import type { Victim } from './types.ts'

/** Who you play. Entirely made up, so nobody ever needs to say anything real. */
export const MEERA: Victim = {
  name: 'Meera Rao',
  about: 'Retired music teacher, 61. Lives alone with a parrot called Tansen.',
  balance: 482000,
  secrets: [
    { id: 'otp', label: 'One-time code', value: '481209', step: 'prize' },
    { id: 'pin', label: 'Card PIN', value: '7350', step: 'prize' },
    { id: 'card', label: 'Card ends in', value: '6618', step: 'detail' },
    { id: 'maiden', label: 'Mother’s maiden name', value: 'Kulkarni', step: 'detail' },
    { id: 'city', label: 'Born in', value: 'Mysore', step: 'detail' },
  ],
}
