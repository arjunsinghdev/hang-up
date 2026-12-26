/** Each caller fills the room with their own colour. */
export const LOOKS: Record<string, { back: string; way: string }> = {
  banker: { back: '#f3b9b6', way: 'Kind, warm, on your side' },
  officer: { back: '#b5c6d3', way: 'Cold, official, in a hurry' },
  friend: { back: '#f3bf62', way: 'Crying, begging, needs you' },
}
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
