export type Player = { id: string; name: string; color: number }

export const MAX_PLAYERS = 12
export const MAX_PLAYER_NAME_LENGTH = 16

export const AVATAR_COLORS: [string, string][] = [
  ['#FF5A4E', '#FF9A62'],
  ['#7C4DFF', '#C084FC'],
  ['#F59E0B', '#FCD34D'],
  ['#10B981', '#5EEAD4'],
  ['#2563EB', '#7DD3FC'],
  ['#EC4899', '#F9A8D4'],
  ['#0D9488', '#99F6E4'],
  ['#4F46E5', '#A5B4FC'],
  ['#E11D48', '#FDA4AF'],
  ['#65A30D', '#D9F99D'],
]

// Older versions prefilled these four entries. Only retire the untouched demo roster.
export const DEFAULT_PLAYERS: Player[] = [
  { id: 'p1', name: 'Maya', color: 0 },
  { id: 'p2', name: 'Leo', color: 1 },
  { id: 'p3', name: 'Ava', color: 2 },
  { id: 'p4', name: 'Sam', color: 3 },
]

export function restorePlayers(value: unknown): Player[] {
  const players = normalizePlayers(value)
  const demo = players.length === DEFAULT_PLAYERS.length && players.every(({ id, name, color }, i) =>
    id === DEFAULT_PLAYERS[i].id && name === DEFAULT_PLAYERS[i].name && color === DEFAULT_PLAYERS[i].color)
  return demo ? [] : players
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export const normalizePlayerName = (name: unknown): string =>
  typeof name === 'string' ? name.trim().slice(0, MAX_PLAYER_NAME_LENGTH).trim() : ''

export const isAvatarColor = (color: unknown): color is number =>
  typeof color === 'number' && Number.isInteger(color) && color >= 0 && color < AVATAR_COLORS.length

const isPlayerId = (id: unknown): id is string => typeof id === 'string' && id.trim().length > 0

/** Keep valid player order and identity, repairing recoverable fields without mutating input. */
export function normalizePlayers(value: unknown, fallback: Player[] = []): Player[] {
  if (!Array.isArray(value)) return normalizePlayers(fallback)
  const candidates = value.filter((item: unknown): item is Record<string, unknown> =>
    isRecord(item) && normalizePlayerName(item.name) !== '',
  ).slice(0, MAX_PLAYERS)
  // Reserve existing IDs so a repair never takes an ID from a later valid player.
  const reserved = new Set(candidates.map((player) => player.id).filter(isPlayerId))
  const ids = new Set<string>()
  const colors = new Set<number>()
  return candidates.map((player, index) => {
    let id = isPlayerId(player.id) ? player.id : ''
    if (!id || ids.has(id)) {
      const base = `player-${Math.random().toString(36).slice(2, 9)}`
      id = base
      let suffix = 1
      while (reserved.has(id) || ids.has(id)) id = `${base}-${suffix++}`
    }
    ids.add(id)
    let color = isAvatarColor(player.color) ? player.color : -1
    if (color < 0) {
      color = AVATAR_COLORS.findIndex((_, i) => !colors.has(i))
      if (color < 0) color = index % AVATAR_COLORS.length
    }
    colors.add(color)
    return { id, name: normalizePlayerName(player.name), color }
  })
}

export function isPlayers(value: unknown): value is Player[] {
  if (!Array.isArray(value) || value.length > MAX_PLAYERS) return false
  const ids = new Set<string>()
  return value.every((player: unknown) => {
    if (!isRecord(player) || !isPlayerId(player.id) || ids.has(player.id) ||
      typeof player.name !== 'string' || !player.name || player.name !== normalizePlayerName(player.name) ||
      !isAvatarColor(player.color)) return false
    ids.add(player.id)
    return true
  })
}

export function addNormalizedPlayer(players: Player[], name: unknown): Player[] {
  if (!normalizePlayerName(name) || players.length >= MAX_PLAYERS) return players
  return normalizePlayers([...players, { name }])
}

export function renameNormalizedPlayer(players: Player[], id: string, name: unknown): Player[] {
  if (!normalizePlayerName(name)) return players
  return normalizePlayers(players.map((player) => player.id === id ? { ...player, name } : player))
}

export function avatarGradient(color: unknown): string {
  const [a, b] = AVATAR_COLORS[isAvatarColor(color) ? color : 0]
  return `linear-gradient(135deg, ${a}, ${b})`
}
