import { GlassWater, MessageCircleHeart, UserSearch, Users, type LucideIcon } from 'lucide-react'

export type GameId = 'who-likely' | 'deep-talk' | 'impostor' | 'last-sip'

export type GameMeta = {
  id: GameId
  name: string
  navLabel: string
  description: string
  play: string
  icon: LucideIcon
  from: string
  to: string
  tag: string
}

export const GAMES: Record<GameId, GameMeta> = {
  'who-likely': {
    id: 'who-likely',
    name: "who's likely.",
    navLabel: "Who's likely",
    description: 'Read it in secret. Point at the culprit. Flip for the truth.',
    play: "play who's likely",
    icon: Users,
    from: '#FF5A4E',
    to: '#FF9A62',
    tag: '3+ players',
  },
  'deep-talk': {
    id: 'deep-talk',
    name: 'deep talk.',
    navLabel: 'Deep talk',
    description: 'Pass the phone. One question each. No small talk.',
    play: 'play deep talk',
    icon: MessageCircleHeart,
    from: '#7C4DFF',
    to: '#C084FC',
    tag: '2+ players',
  },
  impostor: {
    id: 'impostor',
    name: 'impostor.',
    navLabel: 'Impostor',
    description: "Someone doesn't know the word. Find them.",
    play: 'play impostor',
    icon: UserSearch,
    from: '#F59E0B',
    to: '#FCD34D',
    tag: '3+ players',
  },
  'last-sip': {
    id: 'last-sip',
    name: 'last sip.',
    navLabel: 'Last sip',
    description: 'Card by card. Twist by twist.',
    play: 'play last sip',
    icon: GlassWater,
    from: '#10B981',
    to: '#5EEAD4',
    tag: '18+',
  },
}

export const GAME_ORDER: GameId[] = ['who-likely', 'deep-talk', 'impostor', 'last-sip']

export const gradient = (g: { from: string; to: string }, angle = 135) =>
  `linear-gradient(${angle}deg, ${g.from}, ${g.to})`
