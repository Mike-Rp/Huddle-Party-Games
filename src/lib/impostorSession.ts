import { IMPOSTOR_CATEGORIES, impostorWords, type ImpostorEntry } from '@/data/impostorWords'
import { checkWinner, maxImpostors, RANDOM, SURPRISE, type Winner } from './impostor'
import { isPlayers, normalizePlayerName, type Player } from './players'

export const DISCUSSION_SECONDS = 180
export const STORAGE_KEY = 'huddle:impostor'
export type Phase = 'setup' | 'pass' | 'reveal' | 'countdown' | 'discuss' | 'vote' | 'forgotPick' | 'forgotPass' | 'forgotReveal' | 'verdict' | 'result' | 'winner' | 'scores' | 'room'
export type Mode = 'local' | 'room'
export type State = {
  phase: Phase
  category: string
  impostorCount: number
  timerOn: boolean
  mode: Mode
  lineup: Player[]
  entry: ImpostorEntry | null
  clues: string[]
  showCategory: boolean
  impostorIds: string[]
  alive: string[]
  dealIdx: number
  viewed: boolean
  starterId: string | null
  voteRound: number
  pick: string | null
  eliminatedId: string | null
  winner: Winner
  timerLeft: number
  scores: Record<string, { name: string; wins: number }>
  forgotFrom: 'discuss' | 'vote' | null
  forgotId: string | null
}

export function createInitialState(): State {
  return {
    phase: 'setup', category: RANDOM, impostorCount: 1, timerOn: false, mode: 'local',
    lineup: [], entry: null, clues: [], showCategory: true, impostorIds: [], alive: [],
    dealIdx: 0, viewed: false, starterId: null, voteRound: 1, pick: null, eliminatedId: null,
    winner: null, timerLeft: DISCUSSION_SECONDS, scores: {}, forgotFrom: null, forgotId: null,
  }
}

const phases: readonly Phase[] = ['setup', 'pass', 'reveal', 'countdown', 'discuss', 'vote', 'forgotPick', 'forgotPass', 'forgotReveal', 'verdict', 'result', 'winner', 'scores', 'room']
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const integer = (value: unknown, min: number, max = Number.MAX_SAFE_INTEGER): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max
const nullableId = (value: unknown): value is string | null => value === null || (typeof value === 'string' && value.trim().length > 0)
const strings = (value: unknown): value is string[] => Array.isArray(value) && value.every((item: unknown) => typeof item === 'string' && item.trim().length > 0)
const uniqueIds = (value: unknown): value is string[] => strings(value) && new Set(value).size === value.length

function isEntry(value: unknown): value is ImpostorEntry | null {
  if (value === null) return true
  if (!isRecord(value) || !strings(value.clues)) return false
  const clues = value.clues
  const canonical = impostorWords.find((entry) => entry.word === value.word && entry.category === value.category)
  return !!canonical && canonical.clues.length === clues.length && canonical.clues.every((clue, index) => clue === clues[index])
}

function isScores(value: unknown): value is State['scores'] {
  return isRecord(value) && Object.entries(value).every(([id, score]) => id.trim().length > 0 &&
    isRecord(score) && typeof score.name === 'string' && score.name.length > 0 &&
    normalizePlayerName(score.name) === score.name && integer(score.wins, 0))
}

function hasStateShape(value: unknown): value is State {
  if (!isRecord(value)) return false
  const keys = Object.keys(createInitialState())
  return Object.keys(value).length === keys.length && keys.every((key) => Object.prototype.hasOwnProperty.call(value, key)) &&
    phases.some((phase) => phase === value.phase) &&
    (value.category === RANDOM || value.category === SURPRISE || IMPOSTOR_CATEGORIES.some((category) => category === value.category)) &&
    integer(value.impostorCount, 1, 4) && typeof value.timerOn === 'boolean' &&
    (value.mode === 'local' || value.mode === 'room') && isPlayers(value.lineup) && isEntry(value.entry) &&
    strings(value.clues) && typeof value.showCategory === 'boolean' && uniqueIds(value.impostorIds) && uniqueIds(value.alive) &&
    integer(value.dealIdx, 0) && typeof value.viewed === 'boolean' && nullableId(value.starterId) &&
    integer(value.voteRound, 1) && nullableId(value.pick) && nullableId(value.eliminatedId) &&
    (value.winner === null || value.winner === 'civilians' || value.winner === 'impostors') &&
    integer(value.timerLeft, 0, DISCUSSION_SECONDS) && isScores(value.scores) &&
    (value.forgotFrom === null || value.forgotFrom === 'discuss' || value.forgotFrom === 'vote') && nullableId(value.forgotId)
}

/** Validate snapshots as a whole; repairing IDs here could silently change secret roles. */
export function isImpostorState(value: unknown): value is State {
  if (!hasStateShape(value)) return false
  const s = value
  const roster = new Set(s.lineup.map((player) => player.id))
  const alive = new Set(s.alive)
  if (![...s.impostorIds, ...s.alive].every((id) => roster.has(id)) ||
    ![s.starterId, s.pick, s.eliminatedId, s.forgotId].every((id) => id === null || roster.has(id))) return false
  if (s.eliminatedId !== null && alive.has(s.eliminatedId)) return false
  if (s.lineup.length === 0 ? s.dealIdx !== 0 : s.dealIdx >= s.lineup.length) return false

  // Setup and the room preview can retain a previous round, but do not use its role assignments.
  if (s.phase === 'setup' || s.phase === 'room') return s.phase !== 'room' || s.mode === 'room'
  if (s.mode !== 'local' || s.lineup.length < 3 || !s.entry || s.alive.length < 2 ||
    s.impostorIds.length !== Math.min(s.impostorCount, maxImpostors(s.lineup.length)) ||
    s.clues.length !== s.impostorIds.length || new Set(s.clues).size !== s.clues.length ||
    !s.clues.every((clue) => s.entry?.clues.includes(clue)) || s.showCategory !== (s.category !== SURPRISE)) return false

  const postVote = ['verdict', 'result', 'winner', 'scores'].includes(s.phase)
  const eliminated = s.lineup.length - s.alive.length
  if (s.voteRound !== eliminated + (postVote ? 0 : 1)) return false
  if (eliminated > 0 && s.eliminatedId === null) return false
  if (postVote) {
    if (s.eliminatedId === null || s.pick !== s.eliminatedId || s.winner !== checkWinner(s.alive, s.impostorIds)) return false
    if ((s.phase === 'winner' || s.phase === 'scores') && s.winner === null) return false
  } else if (s.winner !== null || checkWinner(s.alive, s.impostorIds) !== null || (s.pick !== null && !alive.has(s.pick))) return false

  const dealing = s.phase === 'pass' || s.phase === 'reveal'
  if (dealing) {
    if (eliminated !== 0 || s.eliminatedId !== null || s.pick !== null) return false
  } else if (s.starterId === null) return false
  if ((s.phase === 'countdown' || s.phase === 'discuss') && (s.starterId === null || !alive.has(s.starterId))) return false
  const forgot = ['forgotPick', 'forgotPass', 'forgotReveal'].includes(s.phase)
  if (forgot) {
    if (s.forgotFrom === null || (s.forgotId !== null && !alive.has(s.forgotId))) return false
    if (s.phase !== 'forgotPick' && s.forgotId === null) return false
  } else if (s.forgotFrom !== null || s.forgotId !== null) return false
  return true
}

/** Transient screens restore to the same stable destinations as before. Never log saved roles. */
export function loadImpostorState(): State {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (raw === null) return createInitialState()
    const parsed: unknown = JSON.parse(raw)
    if (!isImpostorState(parsed)) return createInitialState()
    return { ...parsed, phase: parsed.phase === 'verdict' ? 'result' : parsed.phase === 'countdown' ? 'discuss' : parsed.phase }
  } catch {
    return createInitialState()
  }
}
