import { Footprints, Gamepad2, Globe, Hamburger, MicVocal, Music, Shuffle, Sparkles, Trophy, VenetianMask, Wine, type LucideIcon } from 'lucide-react'
import { ADULT_CATEGORIES, IMPOSTOR_CATEGORIES, impostorWords, type ImpostorEntry } from '@/data/impostorWords'
import { shuffle, type ContentMode } from './store'

export const RANDOM = 'Random'
export const SURPRISE = 'Surprise me'

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  'Fastfood Chain': Hamburger,
  'Larong Pinoy': Footprints,
  'Liquor Brands': Wine,
  Characters: VenetianMask,
  Artist: MicVocal,
  Games: Gamepad2,
  Music: Music,
  Sports: Trophy,
  Country: Globe,
  [RANDOM]: Shuffle,
  [SURPRISE]: Sparkles,
}

/** Liquor Brands only appears in Friends and After Dark modes. */
export function allowedCategories(mode: ContentMode) {
  return IMPOSTOR_CATEGORIES.filter((c) => mode !== 'family' || !ADULT_CATEGORIES.includes(c))
}

/** 3 players = 1 impostor; 4 to 6 = up to 3; 7 to 12 = up to 4. */
export function maxImpostors(players: number) {
  if (!Number.isFinite(players) || players < 3) return 0
  const count = Math.floor(players)
  if (count <= 3) return 1
  if (count <= 6) return 3
  return 4
}

export type RoundDeal = { entry: ImpostorEntry; clues: string[]; showCategory: boolean }

/**
 * Picks the word and the impostors' shared clues for a round.
 * Random: picks one category for the round. Surprise me: any word, category hidden on the cards.
 * Clue count equals the impostor count, shuffled at round start.
 */
export function dealRound(choice: string, mode: ContentMode, impostorCount: number, avoidWord?: string): RoundDeal {
  const cats = allowedCategories(mode)
  let pool: ImpostorEntry[]
  if (choice === SURPRISE) pool = impostorWords.filter((e) => (cats as readonly string[]).includes(e.category))
  else {
    const cat = choice === RANDOM || !(cats as readonly string[]).includes(choice) ? cats[Math.floor(Math.random() * cats.length)] : choice
    pool = impostorWords.filter((e) => e.category === cat)
  }
  const fresh = pool.filter((e) => e.word !== avoidWord)
  const src = fresh.length ? fresh : pool
  const entry = src[Math.floor(Math.random() * src.length)]
  return { entry, clues: shuffle(entry.clues).slice(0, impostorCount), showCategory: choice !== SURPRISE }
}

function uniquePlayerIds(ids: string[]): string[] {
  return [...new Set(ids.filter((id) => typeof id === 'string' && id.trim().length > 0))]
}

/** Clamp requests to the documented limit, counting each player only once. */
export function pickImpostors(playerIds: string[], count: number) {
  if (!Number.isFinite(count) || count <= 0) return []
  const unique = uniquePlayerIds(playerIds)
  const limit = Math.min(Math.floor(count), maxImpostors(unique.length))
  return limit > 0 ? shuffle(unique).slice(0, limit) : []
}

export type Winner = 'civilians' | 'impostors' | null

/** Civilians win once every impostor is out. Impostors win at two players left with an impostor still in. */
export function checkWinner(aliveIds: string[], impostorIds: string[]): Winner {
  const alive = uniquePlayerIds(aliveIds)
  const impostorsLeft = alive.filter((id) => impostorIds.includes(id)).length
  if (impostorsLeft === 0) return 'civilians'
  if (alive.length <= 2) return 'impostors'
  return null
}

/**
 * Private Room tally. Returns only the outcome (never who voted for whom).
 * Ties for the top vote are broken randomly among the tied players.
 */
export function tallyVotes(votes: Record<string, string>): { outId: string | null; tied: string[] } {
  const counts = new Map<string, number>()
  for (const [voter, target] of Object.entries(votes)) {
    if (!voter.trim() || typeof target !== 'string' || !target.trim()) continue
    counts.set(target, (counts.get(target) ?? 0) + 1)
  }
  if (counts.size === 0) return { outId: null, tied: [] }
  const top = Math.max(...counts.values())
  const tied = [...counts.entries()].filter(([, n]) => n === top).map(([id]) => id)
  return { outId: tied[Math.floor(Math.random() * tied.length)], tied: tied.length > 1 ? tied : [] }
}
