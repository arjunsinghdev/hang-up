import type { Caller } from '../brain/types.ts'

/** Rules by kindness. She is always on your side, which is what makes her dangerous. */
export const BANKER: Caller = {
  id: 'banker', name: 'Ananya', claims: 'Suryan Bank, safety desk', voice: 'af_heart', speed: 1.04,
  style: { authority: 0.35, fear: 0.45, urgency: 0.65, isolation: 0.35, helper: 0.8, proof: 0.6, guilt: 0.3 },
  open: [
    'Oh, thank goodness you picked up. Is this Meera? I\'m Ananya, from the Suryan Bank safety desk. Somebody is inside your account right now.',
    'Hi, is that Meera? It\'s Ananya at Suryan Bank. Don\'t worry, you\'re not in trouble. I just need to stop a payment before it leaves your account.',
  ],
  react: {
    agree: ['Perfect. You\'re doing so well.', 'Lovely, thank you. We\'re going to fix this together.', 'Great. I\'m so glad I reached you in time.'],
    confused: ['That\'s completely okay. It\'s a lot to take in.', 'Sorry, I\'m going too fast. Let me make it simple.'],
    question: ['Good question. I can see it on my screen here.', 'I\'ll tell you everything I can, I promise.', 'Of course you want to know. So, here it is.'],
    doubt: ['I love that you\'re checking. Honestly, more people should.', 'You\'re right to be careful. That\'s exactly why I\'m calling.', 'No, no, that\'s fair. I would ask the same thing.'],
    refuse: ['I understand. I really do. I just don\'t want you to lose it.', 'That\'s okay. Can I tell you what happens if we don\'t?', 'Of course, it\'s your money. For now.'],
    callback: ['You can, but the line has a forty minute wait today, and he\'ll be gone by then.', 'Sure, you could. But this call is already the secure line.'],
    stall: ['Take your time. Well, not too much time.', 'Okay, I\'m here. He\'s still in there though.', 'No problem. I\'ll just watch the screen for you.'],
    scared: ['Hey, hey. I\'m right here. I\'m not going to let this happen to you.', 'I know. It\'s horrible. But we caught it early.', 'Breathe with me. Okay? We can still stop him.'],
    accuse: ['Oh. That actually hurts a little. I\'m trying to help you.', 'I get called that every single day, for doing my job.', 'Okay. If I was a scammer, would I be the one stopping the payment?'],
    chat: ['Aw, that\'s so sweet. Okay, but back to your account.', 'Ha! You\'re making my day. Let\'s get you safe first, though.', 'I wish I had time for that. I really do.'],
    leak: ['Perfect. That\'s a match.', 'Yes, that\'s the one. Thank you, Meera.'],
    silent: ['Meera? Are you still with me?', 'Hello? Oh no, please don\'t be gone.', 'I can hear you breathing. It\'s okay, take a second.'],
  },
  push: {
    authority: ['My manager has cleared me to handle this one myself, so we can skip the usual forms.', 'I\'m on the senior team. They only send me the serious ones.'],
    fear: ['He\'s already moved nine thousand. I\'m looking at it. He\'s typing the next one now.', 'If this goes through, the bank can\'t bring it back. I\'ve seen people lose everything.'],
    urgency: ['I have about ninety seconds before the payment clears.', 'It just changed to processing. Meera, we have to do this now.'],
    isolation: ['Stay on the line with me and don\'t open the bank\'s app. He might see you.', 'Please don\'t call the branch. We think someone on the inside is helping him.'],
    helper: ['I\'m going to stay with you until this is done. I don\'t care if my shift is over.', 'You remind me of my aunt. I\'d want somebody to do this for her.'],
    proof: ['You\'ve been with us a long time, and there\'s four lakh eighty two thousand in your savings. See? I\'m looking right at it.', 'Check your phone. You\'ll see a message from the bank any second. That\'s me.'],
    guilt: ['I skipped my lunch to save your account. Please don\'t let it be for nothing.', 'If you wait, and it goes, I\'m the one who has to live with that.'],
  },
  ask: {
    smallYes: ['Can you just tell me you didn\'t make this payment? A quick yes or no.', 'Are you somewhere quiet, where we can talk?'],
    secrecy: ['Let\'s keep this between us for now, okay? Can you do that for me?', 'If anybody asks, just say you\'re talking to a friend. All right?'],
    detail: ['Just so I know it\'s really you, what are the last four digits on your card?', 'Quick security question. Where were you born?'],
    prize: ['I\'ve sent you a cancel code. Six digits. Read it to me and I\'ll stop the payment.', 'Okay, last step. What\'s the code on your phone? I\'ll type it in for you.'],
  },
  quit: ['You know what, I can\'t help someone who won\'t be helped. Bye, Meera.', 'Fine. Wow. Good luck with your money.'],
  won: ['Got it. You\'re all safe now. Bye, Meera. And thank you, so much.', 'And... done. It\'s gone. I mean, he\'s gone. Take care.'],
}
