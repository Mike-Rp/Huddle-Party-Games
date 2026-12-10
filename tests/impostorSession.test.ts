import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { impostorWords } from '../src/data/impostorWords'
import { DEFAULT_PLAYERS } from '../src/lib/players'
import { createInitialState, DISCUSSION_SECONDS, STORAGE_KEY, isImpostorState, loadImpostorState, type Phase, type State } from '../src/lib/impostorSession'

beforeEach(() => sessionStorage.clear())
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); sessionStorage.clear() })

function discussion(): State {
  return {
    ...createInitialState(), phase: 'discuss', lineup: structuredClone(DEFAULT_PLAYERS),
    entry: structuredClone(impostorWords[0]), clues: [impostorWords[0].clues[0]], impostorIds: ['p4'],
    alive: ['p1', 'p2', 'p3', 'p4'], dealIdx: 3, viewed: true, starterId: 'p1', timerOn: true, timerLeft: 117,
  }
}
function outcome(winner: State['winner'] = null): State {
  const state = discussion()
  const out = winner === 'civilians' ? 'p4' : 'p2'
  if (winner === 'impostors') {
    state.lineup = state.lineup.filter((p) => p.id !== 'p3')
    state.alive = state.alive.filter((id) => id !== 'p3')
    state.dealIdx = 2
  }
  return { ...state, phase: 'result', pick: out, eliminatedId: out, alive: state.alive.filter((id) => id !== out), winner }
}
function save(value: unknown) { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(value)) }
function expectFallback(value: unknown) {
  save(value)
  expect(loadImpostorState()).toEqual(createInitialState())
}

describe('valid session restoration', () => {
  it('preserves setup selections, timer settings, and historical scores', () => {
    const state: State = { ...createInitialState(), category: 'Sports', impostorCount: 4, mode: 'room', timerOn: true,
      scores: { 'former-player': { name: 'Alex', wins: 3 } } }
    save(state)
    expect(loadImpostorState()).toEqual(state)
  })

  const phases: Phase[] = ['pass', 'reveal', 'countdown', 'discuss', 'vote', 'forgotPick', 'forgotPass', 'forgotReveal', 'verdict', 'result', 'winner', 'scores', 'room']
  it.each(phases)('restores a valid %s phase with the existing transient-screen mapping', (phase) => {
    let state = discussion()
    state.phase = phase
    if (phase === 'pass' || phase === 'reveal') { state.dealIdx = 0; state.starterId = null; state.viewed = false }
    if (phase.startsWith('forgot')) { state.forgotFrom = 'discuss'; state.forgotId = phase === 'forgotPick' ? null : 'p2' }
    if (phase === 'verdict' || phase === 'result') state = { ...outcome(), phase }
    if (phase === 'winner' || phase === 'scores') state = { ...outcome('civilians'), phase }
    if (phase === 'room') state = { ...createInitialState(), phase, mode: 'room' }
    const before = structuredClone(state)
    expect(isImpostorState(state)).toBe(true)
    save(state)
    const expectedPhase = phase === 'verdict' ? 'result' : phase === 'countdown' ? 'discuss' : phase
    expect(loadImpostorState()).toEqual({ ...state, phase: expectedPhase })
    expect(state).toEqual(before)
  })

  it('preserves a valid selected vote and a forgotten-card selection originating from voting', () => {
    const state: State = { ...discussion(), phase: 'forgotReveal', pick: 'p3', forgotFrom: 'vote', forgotId: 'p2' }
    save(state)
    expect(loadImpostorState()).toEqual(state)
  })

  it('restores continued voting when the previous starter was eliminated', () => {
    const state: State = { ...outcome(), phase: 'vote', pick: null, voteRound: 2, starterId: 'p2' }
    save(state)
    expect(loadImpostorState()).toEqual(state)
  })

  it('accepts the two-player impostor win and a multi-impostor assignment', () => {
    const winner = { ...outcome('impostors'), phase: 'winner' as const }
    save(winner)
    expect(loadImpostorState()).toEqual(winner)
    const state = discussion()
    state.impostorCount = 4 // Existing setup selection is clamped to three for a four-player deal.
    state.impostorIds = ['p2', 'p3', 'p4']
    state.clues = state.entry!.clues.slice(0, 3)
    save(state)
    expect(loadImpostorState()).toEqual(state)
  })

  it('keeps Surprise mode category hiding and valid zero/full timer values', () => {
    for (const timerLeft of [0, DISCUSSION_SECONDS]) {
      const state = { ...discussion(), category: 'Surprise me', showCategory: false, timerLeft }
      save(state)
      expect(loadImpostorState()).toEqual(state)
    }
  })

  it('uses the saved lineup snapshot rather than a subsequently edited global roster', () => {
    const state = discussion()
    state.scores = { 'previous-round-player': { name: 'Robin', wins: 2 } }
    localStorage.setItem('huddle:players', JSON.stringify([{ id: 'new-player', name: 'New', color: 0 }]))
    save(state)
    expect(loadImpostorState()).toEqual(state)
    localStorage.removeItem('huddle:players')
  })

  it('accepts all shipped word definitions at every supported impostor count', () => {
    const lineup = [...structuredClone(DEFAULT_PLAYERS),
      { id: 'p5', name: 'Alex', color: 4 }, { id: 'p6', name: 'Robin', color: 5 }, { id: 'p7', name: 'Kai', color: 6 }]
    for (const entry of impostorWords) {
      for (const count of [1, 2, 3, 4]) {
        const state: State = { ...discussion(), lineup, alive: lineup.map((p) => p.id),
          entry, impostorCount: count, impostorIds: lineup.slice(-count).map((p) => p.id), clues: entry.clues.slice(0, count) }
        expect(isImpostorState(state)).toBe(true)
      }
    }
  })
})

describe('invalid session restoration', () => {
  it.each(['{', '', 'undefined', 'null', '[]', 'true', '42', '"saved"'])('falls back safely for malformed or invalid JSON: %s', (raw) => {
    sessionStorage.setItem(STORAGE_KEY, raw)
    expect(loadImpostorState()).toEqual(createInitialState())
  })

  it('does not merge incomplete snapshots with defaults or accept incompatible fields', () => {
    expectFallback({ phase: 'discuss' })
    expectFallback({ ...discussion(), phase: 'unknown-phase' })
    expectFallback({ ...discussion(), version: 999 })
    expectFallback({ ...discussion(), votes: { staleVoter: 'staleTarget' } })
  })

  const mutations: [string, (state: State) => void][] = [
    ['duplicate roster IDs', (s) => { s.lineup[1].id = s.lineup[0].id }],
    ['blank player name', (s) => { s.lineup[0].name = ' ' }],
    ['invalid avatar color', (s) => { s.lineup[0].color = -1 }],
    ['too few players', (s) => { s.lineup = s.lineup.slice(0, 2) }],
    ['stale alive ID', (s) => { s.alive[0] = 'stale' }],
    ['duplicate alive ID', (s) => { s.alive.push(s.alive[0]) }],
    ['stale role ID', (s) => { s.impostorIds = ['stale'] }],
    ['duplicate role IDs', (s) => { s.impostorIds.push(s.impostorIds[0]) }],
    ['no impostors', (s) => { s.impostorIds = [] }],
    ['inconsistent role count', (s) => { s.impostorCount = 2 }],
    ['negative role count', (s) => { s.impostorCount = -1 }],
    ['fractional role count', (s) => { s.impostorCount = 1.5 }],
    ['excessive role count', (s) => { s.impostorCount = 5 }],
    ['stale starter ID', (s) => { s.starterId = 'stale' }],
    ['missing discussion starter', (s) => { s.starterId = null }],
    ['out-of-range deal index', (s) => { s.dealIdx = s.lineup.length }],
    ['negative deal index', (s) => { s.dealIdx = -1 }],
    ['unknown word', (s) => { s.entry!.word = 'incompatible word' }],
    ['unknown entry category', (s) => { s.entry!.category = 'incompatible category' }],
    ['incompatible clue definitions', (s) => { s.entry!.clues[0] = 'incompatible clue' }],
    ['invalid assigned clue', (s) => { s.clues = ['incompatible clue'] }],
    ['missing assigned clues', (s) => { s.clues = [] }],
    ['invalid category', (s) => { s.category = 'incompatible category' }],
    ['incorrect category visibility', (s) => { s.category = 'Surprise me' }],
    ['stale vote target', (s) => { s.phase = 'vote'; s.pick = 'stale' }],
    ['invalid round number', (s) => { s.voteRound = 0 }],
    ['inconsistent round progress', (s) => { s.voteRound = 2 }],
    ['negative timer', (s) => { s.timerLeft = -1 }],
    ['excessive timer', (s) => { s.timerLeft = 181 }],
    ['fractional timer', (s) => { s.timerLeft = 0.5 }],
    ['room mode during local play', (s) => { s.mode = 'room' }],
    ['inconsistent winner', (s) => { s.winner = 'impostors' }],
    ['stale forgot-card ID', (s) => { s.phase = 'forgotPass'; s.forgotFrom = 'vote'; s.forgotId = 'stale' }],
    ['missing forgot-card ID', (s) => { s.phase = 'forgotReveal'; s.forgotFrom = 'discuss' }],
    ['missing forgot return phase', (s) => { s.phase = 'forgotPick' }],
    ['negative score', (s) => { s.scores = { p1: { name: 'Maya', wins: -1 } } }],
    ['fractional score', (s) => { s.scores = { p1: { name: 'Maya', wins: 0.5 } } }],
    ['blank historical score name', (s) => { s.scores = { former: { name: '', wins: 1 } } }],
  ]
  it.each(mutations)('returns to setup for %s', (_label, mutate) => {
    const state = discussion()
    mutate(state)
    expectFallback(state)
  })

  it('rejects eliminated vote targets and inconsistent elimination outcomes', () => {
    expectFallback({ ...outcome(), phase: 'vote', pick: 'p2', voteRound: 2 })
    expectFallback({ ...outcome(), eliminatedId: 'stale' })
    expectFallback({ ...outcome(), eliminatedId: 'p1', pick: 'p1' })
    expectFallback({ ...outcome(), pick: null })
    expectFallback({ ...outcome(), winner: 'impostors' })
    expectFallback({ ...outcome(), phase: 'winner' })
    expectFallback({ ...outcome(), phase: 'scores' })
  })

  it('rejects wrong field types and non-finite values before using them', () => {
    for (const patch of [
      { timerLeft: '117' }, { timerOn: 'true' }, { viewed: null }, { alive: {} }, { lineup: null },
      { clues: [4] }, { scores: [] }, { entry: [] }, { showCategory: 1 }, { forgotFrom: 'setup' },
      { winner: 'draw' }, { dealIdx: NaN }, { timerLeft: Infinity },
    ]) expectFallback({ ...discussion(), ...patch })
  })

  it('rejects an eliminated starter for discussion but allows one in subsequent voting', () => {
    expectFallback({ ...outcome(), phase: 'discuss', pick: null, voteRound: 2, starterId: 'p2' })
  })

  it('handles blocked or unavailable session storage without logging secret values', () => {
    const logs = [vi.spyOn(console, 'log'), vi.spyOn(console, 'warn'), vi.spyOn(console, 'error')]
    sessionStorage.setItem(STORAGE_KEY, '{secret-role-data')
    expect(loadImpostorState()).toEqual(createInitialState())
    vi.stubGlobal('sessionStorage', { getItem() { throw new Error('Storage unavailable') } })
    expect(loadImpostorState()).toEqual(createInitialState())
    vi.stubGlobal('sessionStorage', undefined)
    expect(loadImpostorState()).toEqual(createInitialState())
    for (const log of logs) expect(log).not.toHaveBeenCalled()
  })

  it('returns a fresh setup state for each failed restoration', () => {
    const first = loadImpostorState()
    first.alive.push('changed')
    first.scores.changed = { name: 'Changed', wins: 5 }
    expect(loadImpostorState()).toEqual(createInitialState())
  })
})
