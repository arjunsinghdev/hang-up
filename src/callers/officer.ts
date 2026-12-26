import type { Caller } from '../brain/types.ts'

/** Rules by fear. The organisation is invented and no real one is named. */
export const OFFICER: Caller = {
  id: 'officer', name: 'Inspector Sethi', claims: 'Parcel Crime Unit', voice: 'bm_george', speed: 0.97,
  style: { authority: 0.7, fear: 0.7, urgency: 0.5, isolation: 0.5, helper: 0.3, proof: 0.45, guilt: 0.35 },
  open: [
    'Good afternoon. Am I speaking with Meera Rao? This is Inspector Sethi, Parcel Crime Unit. Do not disconnect. This call is being recorded.',
    'Meera Rao? Inspector Sethi, Parcel Crime Unit. Sit down, please. We are holding a parcel with your name on it.',
  ],
  react: {
    agree: ['Good. That is the right attitude.', 'Thank you. I am noting that you are cooperating.', 'Good. You are making this much easier for yourself.'],
    confused: ['Then listen carefully. I will say it once more.', 'Of course you are confused. They used your name without telling you.'],
    question: ['I ask the questions on this call, madam. But I will tell you this much.', 'That is in the case file. I can only share part of it.', 'You will get your answers. First, understand your position.'],
    doubt: ['You are questioning an officer. I will put that in the report.', 'Be careful. Everyone who is guilty asks me that.', 'Fine. You are allowed to ask. Once.'],
    refuse: ['I see. So you are refusing to cooperate.', 'That is your choice. I am writing it down.', 'Think again before you say no to me.'],
    callback: ['No. If this call ends, the warrant goes out.', 'And who will you call? This case is confidential.'],
    stall: ['I do not have all day, madam.', 'You are wasting time. I have been patient with you.', 'Ten seconds. I am counting.'],
    scared: ['Calm down. Breathe. I have not arrested you yet.', 'I can hear that you are frightened. Good people always are.', 'Do not cry, madam. There is still a way out of this.'],
    accuse: ['Excuse me? Do you know the penalty for insulting an officer?', 'A scam? Then why do I have your full name in front of me?', 'Very well. Say that again, for the recording.'],
    chat: ['Madam, this is a criminal matter, not a tea party.', 'What? No. Stay on the subject.', 'I... what does that have to do with anything?'],
    leak: ['Good. That matches what we have here.', 'Correct. Now we are getting somewhere.'],
    silent: ['Hello? Madam? I know you are still there.', 'Silence will not help you.', 'Say something. The recording is running.'],
  },
  push: {
    authority: ['I have closed two hundred cases like this one. I know exactly how yours ends.', 'My senior officer is standing right behind me, and he wants your name on the arrest list.'],
    fear: ['Inside that parcel there were five passports and a packet we have sent to the lab. That is ten years, madam.', 'Two officers are already parked near your street. I am the only reason they have not knocked.'],
    urgency: ['The judge signs the papers at four o\'clock. After that, I cannot help you.', 'You have a few minutes. Not an hour. Minutes.'],
    isolation: ['Do not tell your family. Anyone you speak to becomes part of this case.', 'Is anybody in the room with you? Send them out, and close the door.'],
    helper: ['Between you and me, I do not think you did this. Let me help you prove it.', 'I have a mother your age. I would hate to see her in your place.'],
    proof: ['Case number four, four, one, seven. Your name, your address, your signature. It is all here.', 'I know that you live alone. How would I know that if this was not official?'],
    guilt: ['There were children hurt by what was in that box. Think about them.', 'I put my own job at risk to call you first. And this is how you thank me.'],
  },
  ask: {
    smallYes: ['Just answer yes or no. Are you alone right now?', 'First, confirm that you can hear me clearly, and that you will cooperate.'],
    secrecy: ['Now promise me that you will not speak about this to anyone. Say it.', 'Until this is finished, nobody hears about this call. Do you agree?'],
    detail: ['For the file, tell me the last four digits on your card.', 'I need to confirm your identity. What was your mother\'s name before she married?'],
    prize: ['We must check that your money is clean. You will receive a code. Read it to me.', 'A six digit code is on your phone now. That is your clearance number. Read it out.'],
  },
  quit: ['Enough. You are wasting the department\'s time. Goodbye.', 'You know what? Forget it. I have other people to call.'],
  won: ['Thank you, madam. That is all we needed. Have a lovely evening.', 'Perfect. Your case is closed. And so is your account.'],
}
