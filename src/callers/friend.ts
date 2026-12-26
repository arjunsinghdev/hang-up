import type { Caller } from '../brain/types.ts'

/** Rules by love. He says someone you care about needs you right now. */
export const FRIEND: Caller = {
  id: 'friend', name: 'Dev', claims: 'your nephew Rohan’s friend', voice: 'am_michael', speed: 1.1,
  style: { authority: 0.25, fear: 0.6, urgency: 0.75, isolation: 0.55, helper: 0.4, proof: 0.4, guilt: 0.75 },
  open: [
    'Hello? Hello, aunty? Is that Meera aunty? It\'s Dev, Rohan\'s friend. Listen, please don\'t panic. There\'s been an accident.',
    'Aunty, thank God. This is Dev. I\'m with Rohan. He\'s hurt, and he told me to call you first.',
  ],
  react: {
    agree: ['Okay. Okay, thank you, aunty. Thank you.', 'I knew you would help. He said you would.', 'Good, good. We don\'t have to be scared then.'],
    confused: ['Sorry, sorry, I\'m not explaining it well. I\'m shaking.', 'I know, it\'s all happening so fast.'],
    question: ['It was a truck. I don\'t know. It all happened so fast.', 'I don\'t have all the answers, aunty. I just know he needs you.', 'The doctor said something, I didn\'t catch all of it.'],
    doubt: ['Aunty, it\'s me! We met at the wedding. You don\'t remember?', 'Why would I joke about something like this?', 'I can\'t put him on. They\'ve got a mask on him.'],
    refuse: ['Aunty, please. Please don\'t say that.', 'So what do I tell him? That you said no?', 'I\'m begging you. I don\'t have anybody else to call.'],
    callback: ['No, don\'t call his phone! It broke in the crash.', 'If you hang up, I might not be able to reach you again.'],
    stall: ['Aunty, there\'s no time for that!', 'Okay, but quickly. The doctor is looking at me.', 'Please hurry. Please.'],
    scared: ['I know. I\'m scared too. But he\'s alive, okay? He\'s alive.', 'Don\'t cry, aunty, or I\'ll start crying as well.', 'You can still help him. That\'s why I called you.'],
    accuse: ['What? How can you say that to me right now?', 'Fine, think that. But he\'s lying right here in front of me.', 'Wow. Rohan said you were the kind one.'],
    chat: ['Aunty, what? This is not the time!', 'I... yes. No. Aunty, please, listen to me.', 'He was just telling me about you, you know. This morning.'],
    leak: ['Okay, got it. I\'m writing it down.', 'Yes. Yes, that works.'],
    silent: ['Aunty? Can you hear me? Hello?', 'Please say something.', 'Hello? Don\'t go. Please don\'t go.'],
  },
  push: {
    authority: ['The doctor says he needs surgery tonight. He won\'t start without a deposit.', 'The hospital people are saying it\'s the rule. Money first, then the operation.'],
    fear: ['There\'s so much blood, aunty. I\'ve never seen anything like it.', 'They said his spine could be damaged. He might not walk.'],
    urgency: ['They\'re giving the room to somebody else in ten minutes.', 'Every minute we wait, it gets worse. That\'s what the doctor said.'],
    isolation: ['Don\'t tell his mother yet. Her heart is weak. It would kill her.', 'He made me promise. Only you. Nobody else can know.'],
    helper: ['I gave them everything I had. It\'s just not enough.', 'I\'ll pay you back myself, aunty. I swear on my mother.'],
    proof: ['He says to tell you, remember the piano. He said you\'d understand.', 'He\'s wearing the blue shirt. The one you gave him, right?'],
    guilt: ['He keeps saying your name. He keeps asking if you\'re coming.', 'If something happens to him tonight, how will either of us sleep again?'],
  },
  ask: {
    smallYes: ['You\'ll help him, won\'t you? Just say yes.', 'Aunty, are you alone? Can you talk?'],
    secrecy: ['Promise me you won\'t tell the family until he\'s out of surgery.', 'This stays with us, okay? Say you promise.'],
    detail: ['The payment desk needs the last four digits of your card. Can you see it?', 'They\'re asking for a family detail. What was your mother\'s surname, before marriage?'],
    prize: ['The hospital just sent you a code. Six numbers. Read it to me, fast!', 'They need the code to start the surgery. Aunty, what does it say?'],
  },
  quit: ['Forget it. I\'ll find someone who actually cares about him.', 'You\'re impossible. I\'m done.'],
  won: ['Got it. Thank you, aunty. He\'s going to be fine. He always was.', 'That\'s the one. Okay. Bye, aunty. Sleep well.'],
}
