export const games = {
  coin: { name: 'Coin Flip', prompt: 'Heads or tails?', options: ['heads', 'tails'], cue: 'flip', action: 'Flipping…' },
  card: { name: 'Red or Black', prompt: 'Red or black?', options: ['red', 'black'], cue: 'deal', action: 'Drawing…' },
  die: { name: 'Odd or Even', prompt: 'Odd or even?', options: ['odd', 'even'], cue: 'roll', action: 'Rolling…' },
} as const

export type LuckGame = keyof typeof games
export type Guess = typeof games[LuckGame]['options'][number]
export const gameIds = Object.keys(games) as LuckGame[]

export function surprise(random = Math.random) {
  return gameIds[Math.floor(random() * gameIds.length)]
}

// Sample with replacement. Neither the guess nor the previous outcome influences a draw.
export function drawLuck(game: LuckGame, random = Math.random) {
  const sample = random()
  if (game === 'die') {
    const value = 1 + Math.floor(sample * 6)
    return { game, value, side: value % 2 ? 'odd' : 'even' } as const
  }
  if (game === 'card') {
    const index = Math.floor(sample * 52)
    const suit = ['♥', '♦', '♣', '♠'][Math.floor(index / 13)]
    const rank = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'][index % 13]
    return { game, rank, suit, side: index < 26 ? 'red' : 'black' } as const
  }
  return { game, side: sample < 0.5 ? 'heads' : 'tails' } as const
}

export type Outcome = ReturnType<typeof drawLuck>
