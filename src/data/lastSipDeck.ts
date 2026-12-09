// Last Sip deck. Each card has a drinking prompt and a non-alcohol prompt (forfeits and dares).
// `twist` is a reserved slot for future twist mechanics: leave it null until designed.

export type LastSipCardType = 'trivia' | 'dare' | 'rule' | 'wildcard' | 'coin-flip'

/** Placeholder shape for twists. Extend freely once the twist mechanic is designed. */
export type Twist = {
  id: string
  title: string
  body: string
}

export type LastSipCard = {
  id: string
  type: LastSipCardType
  /** Shown when Non-alcohol mode is off. */
  prompt: string
  /** Shown when Non-alcohol mode is on: forfeits and dares instead of sips. */
  soberPrompt: string
  /** Trivia only: tap to reveal. */
  answer?: string
  /** Coin-flip only: what each side means. */
  heads?: string
  tails?: string
  /** Reserved twist slot. */
  twist: Twist | null
}

export const lastSipDeck: LastSipCard[] = [
  { id: 't1', type: 'trivia', prompt: 'How many hearts does an octopus have? Wrong answers take a sip.', soberPrompt: 'How many hearts does an octopus have? Wrong answers do 5 squats.', answer: 'Three', twist: null },
  { id: 't2', type: 'trivia', prompt: 'What is the only planet that spins clockwise? Miss it, sip it.', soberPrompt: 'What is the only planet that spins clockwise? Miss it, talk in an accent for a round.', answer: 'Venus', twist: null },
  { id: 't3', type: 'trivia', prompt: 'Which fruit floats because it is 25% air? Wrong answers sip.', soberPrompt: 'Which fruit floats because it is 25% air? Wrong answers sing a chorus.', answer: 'Apples', twist: null },
  { id: 't4', type: 'trivia', prompt: 'How many bones does an adult human have? Closest wins, everyone else sips.', soberPrompt: 'How many bones does an adult human have? Closest wins, everyone else does a plank for 10 seconds.', answer: '206', twist: null },
  { id: 't5', type: 'trivia', prompt: 'What color is a polar bear\u2019s skin? Wrong answers take a sip.', soberPrompt: 'What color is a polar bear\u2019s skin? Wrong answers swap seats.', answer: 'Black', twist: null },
  { id: 't6', type: 'trivia', prompt: 'What is the smallest country in the world? Miss it, sip it.', soberPrompt: 'What is the smallest country in the world? Miss it, share an embarrassing story.', answer: 'Vatican City', twist: null },
  { id: 'd1', type: 'dare', prompt: 'Do your best impression of someone here. Get it wrong, take a sip.', soberPrompt: 'Do your best impression of someone here. The group guesses who.', twist: null },
  { id: 'd2', type: 'dare', prompt: 'Read your last sent text out loud or take two sips.', soberPrompt: 'Read your last sent text out loud or let the group pick your next profile photo pose.', twist: null },
  { id: 'd3', type: 'dare', prompt: 'Speak only in questions until your next turn. Slip up, sip.', soberPrompt: 'Speak only in questions until your next turn. Slip up, do 10 jumping jacks.', twist: null },
  { id: 'd4', type: 'dare', prompt: 'Give the person on your left a 10 second compliment. Pause, and you sip.', soberPrompt: 'Give the person on your left a 10 second compliment without pausing.', twist: null },
  { id: 'd5', type: 'dare', prompt: 'Show the group the last photo in your camera roll or take a sip.', soberPrompt: 'Show the group the last photo in your camera roll or balance on one leg for a round.', twist: null },
  { id: 'd6', type: 'dare', prompt: 'Let the group write your next social post caption. Refuse, sip twice.', soberPrompt: 'Let the group write a caption for a photo of you. Read it with feeling.', twist: null },
  { id: 'r1', type: 'rule', prompt: 'No first names. Anyone who says one takes a sip.', soberPrompt: 'No first names. Anyone who says one does 5 push-ups.', twist: null },
  { id: 'r2', type: 'rule', prompt: 'Thumb master: you can put your thumb on the table anytime. Last to copy sips.', soberPrompt: 'Thumb master: you can put your thumb on the table anytime. Last to copy owes a dare.', twist: null },
  { id: 'r3', type: 'rule', prompt: 'No pointing. Every point costs a sip.', soberPrompt: 'No pointing. Every point costs a silly face, held for 5 seconds.', twist: null },
  { id: 'r4', type: 'rule', prompt: 'Drink with your other hand. Wrong hand, take a sip.', soberPrompt: 'Hold your drink with your other hand. Wrong hand, swap seats.', twist: null },
  { id: 'r5', type: 'rule', prompt: 'Every sentence must end with "captain". Forget, sip.', soberPrompt: 'Every sentence must end with "captain". Forget, do a salute and a spin.', twist: null },
  { id: 'g1', type: 'wildcard', prompt: 'Waterfall: everyone sips until the person on your right stops.', soberPrompt: 'Hum-off: everyone hums until the person on your right stops. Last one standing wins.', twist: null },
  { id: 'g2', type: 'wildcard', prompt: 'Everyone who has been to another continent takes a sip.', soberPrompt: 'Everyone who has been to another continent shares a travel fail.', twist: null },
  { id: 'g3', type: 'wildcard', prompt: 'Categories: car brands. First to blank takes a sip.', soberPrompt: 'Categories: car brands. First to blank does a dramatic slow-motion fall.', twist: null },
  { id: 'g4', type: 'wildcard', prompt: 'Twist slot. Free pass for now: everyone drinks water.', soberPrompt: 'Twist slot. Free pass for now: everyone drinks water.', twist: null },
  { id: 'g5', type: 'wildcard', prompt: 'Youngest player hands out three sips.', soberPrompt: 'Youngest player hands out three dares.', twist: null },
  { id: 'c1', type: 'coin-flip', prompt: 'Flip for it. Heads: left side of the room sips. Tails: right side sips.', soberPrompt: 'Flip for it. Heads: left side of the room does a dance. Tails: right side does.', heads: 'Left side', tails: 'Right side', twist: null },
  { id: 'c2', type: 'coin-flip', prompt: 'You flip. Heads: you hand out two sips. Tails: you take two.', soberPrompt: 'You flip. Heads: you pick someone for a dare. Tails: you take the dare.', heads: 'You give', tails: 'You take', twist: null },
  { id: 'c3', type: 'coin-flip', prompt: 'Call it before the flip. Wrong call, finish the round with a sip.', soberPrompt: 'Call it before the flip. Wrong call, tell a joke. It must be bad.', heads: 'Heads', tails: 'Tails', twist: null },
]
