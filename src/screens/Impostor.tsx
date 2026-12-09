import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowRight, Check, Lock, Medal, Minus, Pause, Play, Plus, RotateCcw, Trophy, Users, VenetianMask, X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import GameShell from '@/components/GameShell'
import HowToPlay from '@/components/HowToPlay'
import Avatar from '@/components/Avatar'
import AvatarChip from '@/components/AvatarChip'
import Segmented from '@/components/Segmented'
import Toggle from '@/components/Toggle'
import Chip from '@/components/Chip'
import PassScreen from '@/components/PassScreen'
import { Eyebrow, Screen, Title } from '@/components/ScreenParts'
import RoleCard, { CARD_WIDTH, type RoleFace } from '@/components/impostor/RoleCard'
import RosterEditor from '@/components/impostor/RosterEditor'
import Verdict from '@/components/impostor/Verdict'
import ImpostorRoom from './ImpostorRoom'
import { useStore, type Player } from '@/lib/store'
import { useHowTo } from '@/lib/useHowTo'
import { GAMES, gradient } from '@/lib/games'
import { CATEGORY_ICONS, RANDOM, SURPRISE, allowedCategories, checkWinner, dealRound, maxImpostors, pickImpostors, type Winner } from '@/lib/impostor'
import type { ImpostorEntry } from '@/data/impostorWords'
import Button from '@/components/Button'

const G = GAMES.impostor
const ACCENT = gradient(G)
const DISCUSSION_SECONDS = 180
const STORAGE_KEY = 'huddle:impostor'

type Phase = 'setup' | 'pass' | 'reveal' | 'countdown' | 'discuss' | 'vote' | 'forgotPick' | 'forgotPass' | 'forgotReveal' | 'verdict' | 'result' | 'winner' | 'scores' | 'room'
type Mode = 'local' | 'room'

type State = {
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

const INITIAL: State = {
  phase: 'setup',
  category: RANDOM,
  impostorCount: 1,
  timerOn: false,
  mode: 'local',
  lineup: [],
  entry: null,
  clues: [],
  showCategory: true,
  impostorIds: [],
  alive: [],
  dealIdx: 0,
  viewed: false,
  starterId: null,
  voteRound: 1,
  pick: null,
  eliminatedId: null,
  winner: null,
  timerLeft: DISCUSSION_SECONDS,
  scores: {},
  forgotFrom: null,
  forgotId: null,
}

/** Restores progress after a refresh. Transient screens resolve to their next stable screen. */
function loadState(): State {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return INITIAL
    const s = { ...INITIAL, ...(JSON.parse(raw) as Partial<State>) }
    if (s.phase === 'verdict') s.phase = 'result'
    if (s.phase === 'countdown') s.phase = 'discuss'
    return s
  } catch {
    return INITIAL
  }
}

const STEP: Partial<Record<Phase, number>> = { pass: 0, reveal: 0, countdown: 1, discuss: 1, forgotPick: 1, forgotPass: 1, forgotReveal: 1, vote: 2, verdict: 3, result: 3, winner: 3, scores: 3 }

function Panel({ children }: { children: ReactNode }) {
  return <section className="rounded-[28px] bg-surface p-5 shadow-soft">{children}</section>
}

function PanelHead({ title, meta }: { title: string; meta?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <h2 className="text-[17px] font-bold tracking-[-0.02em]">{title}</h2>
      {meta && <span className="text-[13px] font-medium text-fg-2">{meta}</span>}
    </div>
  )
}

function Group({ children }: { children: ReactNode }) {
  return <div className="mx-auto w-full max-w-[560px]">{children}</div>
}

function PlayerGrid({ players, pick, onPick }: { players: Player[]; pick: string | null; onPick: (id: string) => void }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {players.map((p) => {
        const on = p.id === pick
        return (
          <Button key={p.id} variant="tile" selected={on} onClick={() => onPick(p.id)} className="gap-3">
            <Avatar player={p} size={72} />
            <span className="text-[17px] font-bold tracking-[-0.02em]">{p.name}</span>
            {on && (
              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute right-3 top-3 grid h-7 w-7 place-items-center rounded-full text-[#1D1D1F]" style={{ background: ACCENT }}>
                <Check size={16} strokeWidth={3} />
              </motion.span>
            )}
          </Button>
        )
      })}
    </div>
  )
}

function Countdown({ starter, onDone }: { starter?: Player; onDone: () => void }) {
  const [n, setN] = useState(3)
  const reduce = useReducedMotion()
  const doneRef = useRef(onDone)
  doneRef.current = onDone
  useEffect(() => {
    const id = setTimeout(() => (n > 1 ? setN(n - 1) : doneRef.current()), 900)
    return () => clearTimeout(id)
  }, [n])
  return (
    <div className="flex flex-1 flex-col items-center justify-center text-center">
      <div className="relative grid h-[180px] w-[180px] place-items-center">
        <span className="absolute inset-0 rounded-full opacity-25 dark:opacity-[0.14] blur-2xl" style={{ background: ACCENT }} />
        <AnimatePresence mode="popLayout">
          <motion.span key={n} initial={reduce ? { opacity: 0 } : { scale: 1.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={reduce ? { opacity: 0 } : { scale: 0.6, opacity: 0 }} transition={{ type: 'spring', bounce: 0.4, duration: 0.5 }} className="relative text-[120px] font-bold leading-none tracking-[-0.06em] tabular-nums">
            {n}
          </motion.span>
        </AnimatePresence>
      </div>
      {starter && (
        <div className="mt-6 flex items-center gap-3">
          <Avatar player={starter} size={40} />
          <p className="text-[20px] font-bold tracking-[-0.03em]">{starter.name} gives the first clue</p>
        </div>
      )}
    </div>
  )
}

function DiscussionTimer({ left, running, onToggle, onReset }: { left: number; running: boolean; onToggle: () => void; onReset: () => void }) {
  const reduce = useReducedMotion()
  const done = left === 0
  const r = 70
  const c = 2 * Math.PI * r
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-4">
      <motion.div className="relative grid h-[120px] w-[120px] shrink-0 place-items-center" animate={done && !reduce ? { scale: [1, 1.05, 1] } : { scale: 1 }} transition={done ? { duration: 1.6, repeat: Infinity, ease: 'easeInOut' } : undefined}>
        <svg viewBox="0 0 160 160" className="absolute inset-0 -rotate-90">
          <circle cx="80" cy="80" r={r} fill="none" strokeWidth="10" className="stroke-btn-2" />
          <motion.circle cx="80" cy="80" r={r} fill="none" strokeWidth="10" strokeLinecap="round" stroke={G.from} strokeDasharray={c} animate={{ strokeDashoffset: c * (1 - left / DISCUSSION_SECONDS) }} transition={{ type: 'spring', bounce: 0, duration: 0.8 }} />
        </svg>
        <span className="text-[28px] font-bold tabular-nums tracking-[-0.03em]">
          {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
        </span>
      </motion.div>
        <p className="min-w-0 flex-1 text-[16px] font-semibold text-fg-2">{done ? "Time's up, vote when ready" : running ? 'Discussion running' : '3-minute timer'}</p>
      </div>
      <div className="flex gap-3">
          <Button variant="secondary" size="md" full onClick={onToggle} disabled={done}>
            {running ? <Pause size={16} /> : <Play size={16} />} {running ? 'Pause' : left < DISCUSSION_SECONDS ? 'Resume' : 'Start'}
          </Button>
          <Button variant="secondary" size="md" full onClick={onReset}>
            <RotateCcw size={16} /> Reset
          </Button>
      </div>
    </div>
  )
}

export default function Impostor() {
  const { players, feedback, bumpStats, contentMode } = useStore()
  const howto = useHowTo('impostor')
  const [s, setS] = useState<State>(loadState)
  const [running, setRunning] = useState(false)
  const patch = (p: Partial<State>) => setS((prev) => ({ ...prev, ...p }))

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(s))
    } catch {
      // ignore
    }
  }, [s])

  // Discussion timer: only ticks on the discussion screen; resumes paused after refresh.
  useEffect(() => {
    if (!running || s.phase !== 'discuss') return
    const id = setInterval(() => setS((prev) => ({ ...prev, timerLeft: Math.max(0, prev.timerLeft - 1) })), 1000)
    return () => clearInterval(id)
  }, [running, s.phase])

  // Expiry never forces a vote: stop the clock and give a soft cue.
  useEffect(() => {
    if (running && s.timerLeft === 0) {
      setRunning(false)
      feedback('reveal')
    }
  }, [running, s.timerLeft, feedback])

  const rosterOk = players.length >= 3 && players.length <= 12
  const maxImp = maxImpostors(Math.max(players.length, 3))
  const impCount = Math.min(s.impostorCount, maxImp)
  const cats = allowedCategories(contentMode)
  const category = s.category === RANDOM || s.category === SURPRISE || (cats as readonly string[]).includes(s.category) ? s.category : RANDOM
  const byId = (id: string | null) => s.lineup.find((p) => p.id === id)
  const alivePlayers = s.lineup.filter((p) => s.alive.includes(p.id))
  const impostorsLeft = s.alive.filter((id) => s.impostorIds.includes(id)).length

  const go = (phase: Phase, extra: Partial<State> = {}) => {
    feedback('tap')
    patch({ phase, ...extra })
  }

  const deal = (avoidWord?: string) => {
    const lineup = players
    const round = dealRound(category, contentMode, impCount, avoidWord)
    setRunning(false)
    go('pass', {
      lineup,
      entry: round.entry,
      clues: round.clues,
      showCategory: round.showCategory,
      impostorIds: pickImpostors(lineup.map((p) => p.id), impCount),
      alive: lineup.map((p) => p.id),
      dealIdx: 0,
      viewed: false,
      voteRound: 1,
      pick: null,
      eliminatedId: null,
      winner: null,
      timerLeft: DISCUSSION_SECONDS,
      forgotFrom: null,
      forgotId: null,
    })
  }

  const toCountdown = (aliveIds: string[], extra: Partial<State> = {}) => {
    setRunning(false)
    go('countdown', { starterId: aliveIds[Math.floor(Math.random() * aliveIds.length)], pick: null, timerLeft: DISCUSSION_SECONDS, ...extra })
  }

  const passOn = () => {
    if (s.dealIdx + 1 >= s.lineup.length) toCountdown(s.alive)
    else go('pass', { dealIdx: s.dealIdx + 1, viewed: false })
  }

  const confirmVote = () => {
    if (!s.pick) return
    const remaining = s.alive.filter((id) => id !== s.pick)
    const winner = checkWinner(remaining, s.impostorIds)
    let scores = s.scores
    if (winner) {
      scores = { ...s.scores }
      const team = s.lineup.filter((p) => (winner === 'impostors') === s.impostorIds.includes(p.id))
      for (const p of team) scores[p.id] = { name: p.name, wins: (scores[p.id]?.wins ?? 0) + 1 }
      bumpStats({ rounds: 1 })
    }
    setRunning(false)
    patch({ phase: 'verdict', alive: remaining, eliminatedId: s.pick, winner, scores })
  }

  const faceFor = (p: Player): RoleFace | null =>
    s.entry
      ? {
          role: s.impostorIds.includes(p.id) ? 'impostor' : 'civilian',
          word: s.entry.word,
          category: s.entry.category,
          categoryIcon: CATEGORY_ICONS[s.entry.category] ?? VenetianMask,
          showCategory: s.showCategory,
          clues: s.clues,
          impostorCount: s.impostorIds.length,
        }
      : null

  const inline = (action: ReactNode) => <div className="mt-4 hidden sm:block">{action}</div>

  let body: ReactNode = null
  let actions: ReactNode = null
  let inlineActions = false

  switch (s.phase) {
    case 'setup': {
      const options = [...cats, RANDOM, SURPRISE]
      body = (
        <Screen k="setup">
          <Group>
            <Eyebrow>Find the faker</Eyebrow>
            <Title>{G.name}</Title>
            <p className="mt-2 text-[17px] text-fg-2">{G.description}</p>
            <div className="mt-5 flex flex-col gap-4">
              <Panel>
                <PanelHead title="Who's playing" meta={`${players.length} of 12 · 3+ needed`} />
                <div className="mt-3">
                  <RosterEditor />
                </div>
              </Panel>
              <Panel>
                <PanelHead title="Category" meta={category === SURPRISE ? 'Any word, category hidden' : category === RANDOM ? 'One category, picked per round' : '20 words'} />
                <div className="mt-3 flex flex-wrap gap-2">
                  {options.map((c) => (
                    <Chip key={c} on={category === c} icon={CATEGORY_ICONS[c]} label={c} onClick={() => patch({ category: c })} />
                  ))}
                </div>
              </Panel>
              <div className="grid gap-4 sm:grid-cols-2">
                <Panel>
                  <PanelHead title="Impostors" />
                  <div className="mt-3 flex items-center gap-3">
                    <Button size="icon" variant="surface" icon={Minus} label="Fewer impostors" disabled={impCount <= 1} onClick={() => patch({ impostorCount: Math.max(1, impCount - 1) })} />
                    <motion.span key={impCount} initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', bounce: 0.5, duration: 0.4 }} className="min-w-8 text-center text-[28px] font-bold tabular-nums tracking-[-0.03em]">
                      {impCount}
                    </motion.span>
                    <Button size="icon" variant="surface" icon={Plus} label="More impostors" disabled={impCount >= maxImp} onClick={() => patch({ impostorCount: Math.min(maxImp, impCount + 1) })} />
                  </div>
                  <p className="mt-2 text-[12px] text-fg-2">
                    Up to {maxImp} for {Math.max(players.length, 3)} players · {impCount} {impCount === 1 ? 'clue' : 'clues'} for impostors
                  </p>
                </Panel>
                <Panel>
                  <PanelHead title="Timer" />
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <span className="text-[14px] font-medium">3-minute discussion timer</span>
                    <Toggle label="3-minute discussion timer" showLabel={false} checked={s.timerOn} onChange={(v) => patch({ timerOn: v })} accent={G.from} />
                  </div>
                  <p className="mt-2 text-[12px] text-fg-2">Never forces a vote</p>
                </Panel>
              </div>
              <Panel>
                <PanelHead title="Mode" meta={s.mode === 'local' ? 'One phone, pass it around' : 'Everyone on their own phone'} />
                <div className="mt-3">
                  <Segmented<Mode> label="Mode" full value={s.mode} onChange={(m) => patch({ mode: m })} options={[{ value: 'local', label: 'Local Multiplayer' }, { value: 'room', label: 'Private Room' }]} />
                </div>
              </Panel>
            </div>
          </Group>
        </Screen>
      )
      actions =
        s.mode === 'room' ? (
          <Button variant="accent" accent={ACCENT} size="lg" className="w-full" onClick={() => go('room')}>
            Open Private Room <ArrowRight size={18} />
          </Button>
        ) : (
          <Button variant="accent" accent={ACCENT} size="lg" className="w-full" disabled={!rosterOk} onClick={() => deal()}>
            {rosterOk ? (
              <>
                <Play size={17} fill="currentColor" /> Start game
              </>
            ) : (
              'Add 3 to 12 players'
            )}
          </Button>
        )
      break
    }
    case 'pass':
    case 'forgotPass': {
      const forgot = s.phase === 'forgotPass'
      const p = forgot ? byId(s.forgotId) : s.lineup[s.dealIdx]
      if (!p) break
      body = (
        <Screen k={`${s.phase}-${p.id}`}>
          <PassScreen player={p} accent={ACCENT} note="Everyone else, look away" />
        </Screen>
      )
      actions = (
        <Button variant="primary" size="lg" className="w-full" onClick={() => go(forgot ? 'forgotReveal' : 'reveal', { viewed: false })}>
          I'm {p.name}
        </Button>
      )
      break
    }
    case 'reveal':
    case 'forgotReveal': {
      const forgot = s.phase === 'forgotReveal'
      const p = forgot ? byId(s.forgotId) : s.lineup[s.dealIdx]
      const face = p && faceFor(p)
      if (!p || !face) break
      const last = s.dealIdx + 1 >= s.lineup.length
      const label = forgot ? (s.forgotFrom === 'vote' ? 'Back to the vote' : 'Back to discussion') : last ? 'Start discussion' : 'Got it, pass on'
      body = (
        <Screen k={`${s.phase}-${p.id}`}>
          <Group>
            <div className="text-center">
              <Eyebrow>Only {p.name} sees this</Eyebrow>
              <Title>Check your card.</Title>
            </div>
            <div className="mt-4">
              <RoleCard key={p.id} face={face} onViewed={() => { if (!s.viewed) patch({ viewed: true }); feedback('reveal') }} />
            </div>
            <div className="mx-auto mt-3" style={{ width: CARD_WIDTH }}>
              <Button variant="primary" size="lg" className="w-full" disabled={!s.viewed} onClick={() => (forgot ? go(s.forgotFrom ?? 'discuss', { forgotId: null, forgotFrom: null }) : passOn())}>
                {s.viewed ? (
                  <>
                    {label} <ArrowRight size={18} />
                  </>
                ) : (
                  <>
                    <Lock size={16} strokeWidth={2.4} /> Hold to reveal first
                  </>
                )}
              </Button>
            </div>
          </Group>
        </Screen>
      )
      break
    }
    case 'countdown':
      body = (
        <Screen k={`countdown-${s.voteRound}`}>
          <Countdown starter={byId(s.starterId)} onDone={() => patch({ phase: 'discuss' })} />
        </Screen>
      )
      break
    case 'discuss': {
      const starter = byId(s.starterId)
      inlineActions = true
      const action = (
        <div className="flex w-full flex-col gap-3">
          <Button variant="primary" size="lg" className="w-full" onClick={() => { setRunning(false); go('vote', { pick: null }) }}>
            Vote now <ArrowRight size={18} />
          </Button>
          <Button variant="secondary" size="md" full onClick={() => go('forgotPick', { forgotFrom: 'discuss', forgotId: null })}>
            I forgot my card
          </Button>
        </div>
      )
      body = (
        <Screen k={`discuss-${s.voteRound}`}>
          <Group>
            <Eyebrow>Round {s.voteRound} · Discussion</Eyebrow>
            <Title>{starter?.name} starts.</Title>
            <p className="mt-2 text-[16px] text-fg-2">Go around giving one clue each. Sound sure, stay vague.</p>
            {s.timerOn && (
              <div className="mt-5">
                <Panel>
                  <DiscussionTimer left={s.timerLeft} running={running} onToggle={() => setRunning((r) => !r)} onReset={() => { setRunning(false); patch({ timerLeft: DISCUSSION_SECONDS }) }} />
                </Panel>
              </div>
            )}
            <div className="mt-4">
              <Panel>
                <PanelHead title="Still in" meta={`${alivePlayers.length} players`} />
                <div className="mt-3 flex flex-wrap gap-2">
                  {alivePlayers.map((p) => (
                    <AvatarChip key={p.id} player={p} />
                  ))}
                </div>
              </Panel>
            </div>
            {inline(action)}
          </Group>
        </Screen>
      )
      actions = action
      break
    }
    case 'vote': {
      const picked = byId(s.pick)
      inlineActions = true
      const action = (
        <div className="flex w-full flex-col gap-3">
          <Button variant="primary" size="lg" className="w-full" disabled={!picked} onClick={confirmVote}>
            {picked ? `Confirm vote` : 'Pick one player'}
          </Button>
          <Button variant="secondary" size="md" full onClick={() => go('forgotPick', { forgotFrom: 'vote', forgotId: null })}>
            I forgot my card
          </Button>
        </div>
      )
      body = (
        <Screen k={`vote-${s.voteRound}`}>
          <Group>
            <Eyebrow>Decide together</Eyebrow>
            <Title>{picked ? `Vote out ${picked.name}?` : "Who's faking it?"}</Title>
            <div className="mt-5">
              <PlayerGrid players={alivePlayers} pick={s.pick} onPick={(id) => { patch({ pick: id }); feedback('tap') }} />
            </div>
            {inline(action)}
          </Group>
        </Screen>
      )
      actions = action
      break
    }
    case 'forgotPick': {
      const picked = byId(s.forgotId)
      inlineActions = true
      const action = (
        <div className="flex w-full flex-col gap-3">
          <Button variant="primary" size="lg" className="w-full" disabled={!picked} onClick={() => go('forgotPass')}>
            {picked ? `That's me, ${picked.name}` : 'Pick your profile'}
          </Button>
          <Button variant="secondary" size="md" full onClick={() => go(s.forgotFrom ?? 'discuss', { forgotId: null, forgotFrom: null })}>
            Cancel
          </Button>
        </div>
      )
      body = (
        <Screen k="forgotPick">
          <Group>
            <Eyebrow>Peek again, privately</Eyebrow>
            <Title>Who forgot?</Title>
            <div className="mt-5">
              <PlayerGrid players={alivePlayers} pick={s.forgotId} onPick={(id) => patch({ forgotId: id })} />
            </div>
            {inline(action)}
          </Group>
        </Screen>
      )
      actions = action
      break
    }
    case 'verdict':
    case 'result': {
      const out = byId(s.eliminatedId)
      if (!out) break
      const correct = s.impostorIds.includes(out.id)
      inlineActions = true
      const action = s.winner ? (
        <Button variant="primary" size="lg" className="w-full" onClick={() => go('winner')}>
          See who won <ArrowRight size={18} />
        </Button>
      ) : (
        <div className="flex w-full flex-col gap-3">
          <Button variant="primary" size="lg" className="w-full" onClick={() => go('vote', { pick: null, voteRound: s.voteRound + 1 })}>
            Continue voting <ArrowRight size={18} />
          </Button>
          <Button variant="secondary" size="md" full onClick={() => toCountdown(s.alive, { voteRound: s.voteRound + 1 })}>
            Back to discussion
          </Button>
        </div>
      )
      body = (
        <Screen k={`result-${s.voteRound}`}>
          <Group>
            <div className="flex flex-col items-center text-center">
              <div className="relative">
                <motion.div initial={false} animate={{ scale: 0.88, opacity: 0.55, rotate: -8, filter: 'grayscale(1)' }} transition={{ type: 'spring', bounce: 0.35, duration: 0.8 }}>
                  <Avatar player={out} size={128} />
                </motion.div>
                <span className={`absolute -bottom-1 -right-1 grid h-12 w-12 place-items-center rounded-full ring-4 ring-bg-game ${correct ? 'bg-[#34C759] text-white' : 'bg-btn text-btn-fg'}`}>
                  {correct ? <Check size={22} strokeWidth={3} /> : <X size={22} strokeWidth={3} />}
                </span>
              </div>
              <Eyebrow>
                <span className="mt-6 block">{out.name} is out</span>
              </Eyebrow>
              <Title>{correct ? `Correct, ${out.name} was an impostor` : `Wrong, ${out.name} was a civilian`}</Title>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-btn-2 px-4 py-2 text-[15px] font-semibold">
                  <Users size={15} /> Players left: {s.alive.length}
                </span>
                {impostorsLeft > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-btn-2 px-4 py-2 text-[15px] font-semibold">
                    <VenetianMask size={15} /> Impostors left: {impostorsLeft}
                  </span>
                )}
              </div>
            </div>
            {inline(action)}
          </Group>
        </Screen>
      )
      actions = action
      break
    }
    case 'winner': {
      if (!s.entry) break
      const civ = s.winner === 'civilians'
      const imps = s.lineup.filter((p) => s.impostorIds.includes(p.id))
      inlineActions = true
      const action = (
        <div className="flex w-full flex-col gap-3">
          <Button variant="primary" size="lg" className="w-full" onClick={() => deal(s.entry?.word)}>
            <RotateCcw size={17} /> Play again
          </Button>
          <div className="flex">
            <Button variant="secondary" size="md" icon={Trophy} onClick={() => go('scores')} className="flex-1 rounded-r-none">
              Scoreboard
            </Button>
            <Button variant="secondary" size="md" onClick={() => go('setup')} className="flex-1 rounded-l-none border-l-0 before:absolute before:inset-y-2.5 before:left-0 before:w-px before:bg-sep">
              New round
            </Button>
          </div>
        </div>
      )
      body = (
        <Screen k="winner">
          <Group>
            <div className="relative overflow-hidden rounded-[30px] bg-[#111218] p-7 text-white shadow-lift">
              <div className="pointer-events-none absolute -bottom-24 -right-16 h-64 w-64 rounded-full opacity-60 dark:opacity-[0.14] blur-3xl" style={{ background: G.from }} />
              <div className="pointer-events-none absolute -left-20 -top-24 h-52 w-52 rounded-full opacity-25 dark:opacity-[0.14] blur-3xl" style={{ background: G.to }} />
              <Confetti />
              <motion.span initial={{ scale: 0.5, rotate: -12 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', bounce: 0.55, duration: 0.6 }} className="relative grid h-16 w-16 place-items-center rounded-[20px] text-[#1D1D1F]" style={{ background: ACCENT }}>
                {civ ? <Users size={30} strokeWidth={2.2} /> : <VenetianMask size={30} strokeWidth={2.2} />}
              </motion.span>
              <p className="relative mt-5 text-[13px] font-semibold uppercase tracking-[0.12em] text-white/50">Game over</p>
              <h1 className="relative mt-1 text-[clamp(34px,8vw,48px)] font-bold leading-[1.02] tracking-[-0.045em]">{civ ? 'Civilians win.' : 'Impostors win.'}</h1>
              <div className="relative mt-6 grid gap-3 sm:grid-cols-2">
                <div className="rounded-[22px] bg-white/[0.06] p-4 ring-1 ring-white/10">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-white/50">The word was</p>
                  <p className="mt-1 text-[26px] font-bold leading-tight tracking-[-0.03em]">{s.entry.word}</p>
                  <p className="mt-1 text-[13px] text-white/50">{s.entry.category}</p>
                </div>
                <div className="rounded-[22px] bg-white/[0.06] p-4 ring-1 ring-white/10">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-white/50">{imps.length === 1 ? 'The impostor' : 'The impostors'}</p>
                  <div className="mt-2 flex flex-col gap-2">
                    {imps.map((p) => (
                      <span key={p.id} className="inline-flex items-center gap-2 text-[16px] font-semibold">
                        <Avatar player={p} size={28} /> {p.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            {inline(action)}
          </Group>
        </Screen>
      )
      actions = action
      break
    }
    case 'scores': {
      const rows = Object.entries(s.scores).sort((a, b) => b[1].wins - a[1].wins)
      inlineActions = true
      const action = (
        <div className="flex w-full flex-col gap-3">
          <Button variant="primary" size="lg" className="w-full" onClick={() => deal(s.entry?.word)}>
            <RotateCcw size={17} /> Play again
          </Button>
          <Button variant="secondary" size="md" full onClick={() => go('winner')}>
            Back
          </Button>
        </div>
      )
      body = (
        <Screen k="scores">
          <Group>
            <Eyebrow>This session</Eyebrow>
            <Title>Scoreboard.</Title>
            <div className="mt-5 flex flex-col gap-2">
              {rows.map(([id, r], i) => {
                const p = byId(id) ?? players.find((x) => x.id === id)
                return (
                  <motion.div key={id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', bounce: 0.25, duration: 0.5, delay: i * 0.05 }} className="flex items-center gap-3 rounded-[22px] bg-surface p-3 pr-5 shadow-soft">
                    <span className="w-6 text-center text-[15px] font-bold tabular-nums text-fg-2">{i + 1}</span>
                    {p ? <Avatar player={p} size={40} /> : null}
                    <span className="flex-1 text-[17px] font-bold tracking-[-0.02em]">{r.name}</span>
                    {i === 0 && <Medal size={18} style={{ color: G.from }} />}
                    <span className="text-[22px] font-bold tabular-nums tracking-[-0.03em]">{r.wins}</span>
                    <span className="text-[13px] text-fg-2">{r.wins === 1 ? 'win' : 'wins'}</span>
                  </motion.div>
                )
              })}
            </div>
            {inline(action)}
          </Group>
        </Screen>
      )
      actions = action
      break
    }
    case 'room':
      body = (
        <Screen k="room">
          <Group>
            <ImpostorRoom />
          </Group>
        </Screen>
      )
      actions = (
        <Button variant="primary" size="lg" className="w-full" onClick={() => go('setup')}>
          Back to setup
        </Button>
      )
      break
  }

  const step = STEP[s.phase]
  const dealing = s.phase === 'pass' || s.phase === 'reveal'
  const status = dealing ? `Player ${s.dealIdx + 1} of ${s.lineup.length}` : step != null ? `Round ${s.voteRound}` : undefined
  const verdictPlayer = s.phase === 'verdict' ? byId(s.eliminatedId) : undefined

  return (
    <>
      <GameShell game={G} onHelp={howto.show} progress={step != null ? { total: 4, current: step } : undefined} status={status} actions={actions ?? undefined} mobileOnlyActions={inlineActions}>
        <AnimatePresence mode="wait">{body}</AnimatePresence>
      </GameShell>
      <AnimatePresence>{verdictPlayer && <Verdict key={s.voteRound} player={verdictPlayer} impostor={s.impostorIds.includes(verdictPlayer.id)} feedback={feedback} onDone={() => patch({ phase: 'result' })} />}</AnimatePresence>
      <HowToPlay game="impostor" open={howto.open} onClose={howto.close} />
    </>
  )
}

function Confetti() {
  const reduce = useReducedMotion()
  if (reduce) return null
  const colors = [G.from, G.to, '#FFFFFF', '#FF5A4E', '#7C4DFF', '#10B981']
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: 28 }, (_, i) => {
        const angle = (i / 28) * Math.PI * 2 + (i % 3) * 0.2
        const dist = 140 + (i % 5) * 34
        return (
          <motion.span
            key={i}
            className="absolute left-1/2 top-[38%] h-2.5 w-1.5 rounded-[2px]"
            style={{ background: colors[i % colors.length] }}
            initial={{ x: 0, y: 0, opacity: 0, rotate: 0, scale: 0.6 }}
            animate={{ x: Math.cos(angle) * dist, y: [0, Math.sin(angle) * dist * 0.7, Math.sin(angle) * dist * 0.7 + 120], opacity: [0, 1, 0], rotate: (i % 2 ? 1 : -1) * 360, scale: 1 }}
            transition={{ duration: 1.8, ease: 'easeOut', delay: (i % 4) * 0.04 }}
          />
        )
      })}
    </div>
  )
}
