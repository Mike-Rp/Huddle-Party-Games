import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowRight, Bookmark, BookmarkCheck, ChevronsDown, Hash, House, Layers, Play, RotateCcw, SkipForward, Users, type LucideIcon } from 'lucide-react'
import { useMemo, useRef, useState, type ReactNode } from 'react'
import GameShell, { goHome } from '@/components/GameShell'
import HowToPlay from '@/components/HowToPlay'
import Avatar from '@/components/Avatar'
import AvatarChip from '@/components/AvatarChip'
import AddPlayer from '@/components/AddPlayer'
import Segmented from '@/components/Segmented'
import Chip from '@/components/Chip'
import { useStore } from '@/lib/store'
import { drawDeepTalkQuestion, pickDeepTalkQuestion } from '@/lib/deepTalkSelection'
import { useHowTo } from '@/lib/useHowTo'
import { GAMES, gradient } from '@/lib/games'
import { CATEGORY_ICONS, LEVELS, LEVEL_LABEL, LEVEL_STYLE, NEXT_LEVEL, categoryById, questionById, type Level } from '@/lib/deepTalk'
import { deepTalkCategories, deepTalkQuestions, type DeepTalkQuestion } from '@/data/deepTalkQuestions'
import Button from '@/components/Button'

const G = GAMES['deep-talk']
const ACCENT = gradient(G)

type Phase = 'setup' | 'play' | 'summary' | 'recap'
type LevelChoice = Level | 'mixed'
type Card = { q: DeepTalkQuestion; key: number; roundTable: boolean }

function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-[28px] bg-surface p-5 shadow-soft ${className}`}>{children}</section>
}

/** Circular 56px glass button with its label underneath. */
function ActionBtn({ icon: Icon, label, onClick, active, disabled, nudge }: { icon: LucideIcon; label: string; onClick: () => void; active?: boolean; disabled?: boolean; nudge?: number }) {
  const reduce = useReducedMotion()
  return (
    <div className="flex min-w-0 flex-col items-center gap-1.5">
      <Button size="icon-lg" variant={active ? 'accent' : 'secondary'} accent={ACCENT} label={label} onClick={onClick} disabled={disabled} aria-pressed={active} className={active ? '!text-white' : ''}>
        <motion.span key={nudge} className="inline-grid" initial={false} animate={nudge && !reduce ? { x: [0, 6, 0] } : undefined} transition={{ duration: 0.35, ease: 'easeOut' }}>
          <Icon size={22} strokeWidth={2.2} />
        </motion.span>
      </Button>
      <span className="text-[13px] font-medium text-fg-2" aria-hidden>
        {label}
      </span>
    </div>
  )
}

function QuestionCard({ card, playerName, skipped }: { card: Card; playerName: string; skipped: number }) {
  const cat = categoryById[card.q.categoryId]
  const Icon = CATEGORY_ICONS[cat.icon] ?? Layers
  const st = LEVEL_STYLE[cat.level]
  const reduce = useReducedMotion()
  return (
    <motion.div
      initial={reduce ? { opacity: 0 } : { rotateY: -90, opacity: 0, scale: 0.94 }}
      animate={{ rotateY: 0, opacity: 1, scale: 1, x: 0, rotate: 0 }}
      exit={reduce ? { opacity: 0 } : { x: '-120%', rotate: -14, opacity: 0, transition: { type: 'spring', bounce: 0, duration: 0.45 } }}
      transition={{ type: 'spring', bounce: 0.25, duration: 0.6, delay: reduce ? 0 : 0.12 }}
      className="relative flex min-h-[clamp(360px,54dvh,520px)] flex-col overflow-hidden rounded-[32px] p-6 text-white shadow-lift [grid-area:1/1] sm:p-8"
      style={{ background: st.bg }}
    >
      <div className="pointer-events-none absolute -bottom-28 -right-20 h-80 w-80 rounded-full opacity-60 dark:opacity-[0.14] blur-3xl" style={{ background: st.glowA }} />
      <div className="pointer-events-none absolute -left-24 -top-28 h-64 w-64 rounded-full opacity-25 dark:opacity-[0.14] blur-3xl" style={{ background: st.glowB }} />
      <div className="relative flex items-center gap-2.5">
        <span className="grid h-10 w-10 place-items-center rounded-[12px] bg-white/12 ring-1 ring-white/15" style={{ background: 'rgba(255,255,255,0.12)' }}>
          <Icon size={19} />
        </span>
        <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{cat.name}</span>
        <span className="rounded-full bg-white/12 px-2.5 py-1 text-[12px] font-semibold text-white/80" style={{ background: 'rgba(255,255,255,0.12)' }}>
          {LEVEL_LABEL[cat.level]}
        </span>
      </div>
      <p className="relative my-auto pb-4 pt-8 text-[clamp(28px,7.6vw,32px)] font-bold leading-[1.15] tracking-[-0.035em]">{card.q.text}</p>
      <p className="relative mb-3 h-4 text-center text-[12px] font-medium tabular-nums text-white/60" aria-live="polite">
        {skipped > 0 ? `Skipped ${skipped}` : ''}
      </p>
      <div className="relative flex items-center justify-between gap-3">
        <AnimatePresence mode="wait" initial={false}>
          {card.roundTable ? (
            <motion.span key="rt" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[13px] font-bold text-[#1D1D1F]">
              <Users size={14} /> Round table: everyone answers
            </motion.span>
          ) : (
            <motion.span key="solo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-[13px] font-medium text-white/50">
              {playerName} answers
            </motion.span>
          )}
        </AnimatePresence>
        <span className="text-[13px] font-semibold tabular-nums text-white/60">#{card.q.id}</span>
      </div>
    </motion.div>
  )
}

export default function DeepTalk() {
  const { players, feedback, bumpStats } = useStore()
  const howto = useHowTo('deep-talk')

  const [phase, setPhase] = useState<Phase>('setup')
  const [cats, setCats] = useState<string[]>([])
  const [level, setLevel] = useState<LevelChoice>('mixed')
  const [jump, setJump] = useState('')

  const [card, setCard] = useState<Card | null>(null)
  const [turn, setTurn] = useState(0)
  const [round, setRound] = useState(1)
  const [roundStats, setRoundStats] = useState({ cards: 0, skips: 0, keepers: 0 })
  const [keepers, setKeepers] = useState<number[]>([])
  const deck = useRef<number[]>([])
  const used = useRef(new Set<number>())
  const keyRef = useRef(0)

  const pool = useMemo(
    () => deepTalkQuestions.filter((q) => categoryById[q.categoryId] && LEVEL_STYLE[categoryById[q.categoryId].level] && (cats.length === 0 || cats.includes(q.categoryId)) && (level === 'mixed' || categoryById[q.categoryId].level === level)),
    [cats, level],
  )
  const jumpNum = Number(jump)
  const jumpQuestion = Number.isSafeInteger(jumpNum) ? questionById[jumpNum] : undefined
  const jumpValid = jump === '' || !!(jumpQuestion && categoryById[jumpQuestion.categoryId])
  const questionIds = deepTalkQuestions.filter((q) => categoryById[q.categoryId] && LEVEL_STYLE[categoryById[q.categoryId].level]).map((q) => q.id)
  const minQuestionId = questionIds.length ? Math.min(...questionIds) : undefined
  const maxQuestionId = questionIds.length ? Math.max(...questionIds) : undefined
  const jumpRange = questionIds.length ? `${minQuestionId} to ${maxQuestionId}` : ''
  const jumpError = questionIds.length ? `Pick a number from ${minQuestionId} to ${maxQuestionId}` : 'No cards match. Try Mixed.'
  const player = players[turn % Math.max(players.length, 1)]
  const enough = players.length >= 2

  // An explicit jump can start outside an empty filter; retain that playable card as a singleton deck.
  const drawNext = () => drawDeepTalkQuestion(pool.length ? pool : jumpQuestion ? [jumpQuestion] : [], deck.current, used.current, card?.q.id)

  const show = (q: DeepTalkQuestion | null | undefined, kind: 'card' | 'tap' = 'card') => {
    if (!q || !categoryById[q.categoryId]) return
    used.current.add(q.id)
    keyRef.current += 1
    setCard({ q, key: keyRef.current, roundTable: false })
    setRoundStats((s) => ({ ...s, cards: s.cards + 1 }))
    feedback(kind)
  }

  const start = () => {
    if (!enough || !jumpValid) return
    used.current = new Set()
    deck.current = []
    const first = jump !== '' ? jumpQuestion : drawDeepTalkQuestion(pool, deck.current, used.current)
    if (!first) return
    setKeepers([])
    setRound(1)
    setTurn(0)
    setRoundStats({ cards: 0, skips: 0, keepers: 0 })
    setPhase('play')
    show(first)
  }

  // Unlimited and free: same player keeps the turn. The skipped card stays in `used`, so it won't come back
  // until the filtered pool is exhausted and reshuffled.
  const skip = () => {
    if (!player) return
    const next = drawNext()
    if (!next) return
    setRoundStats((s) => ({ ...s, skips: s.skips + 1 }))
    show(next, 'tap')
  }

  const toggleKeeper = () => {
    if (!card) return
    const has = keepers.includes(card.q.id)
    setKeepers((k) => (has ? k.filter((x) => x !== card.q.id) : [...k, card.q.id]))
    setRoundStats((s) => ({ ...s, keepers: Math.max(0, s.keepers + (has ? -1 : 1)) }))
    feedback('tap')
  }

  const goDeeper = () => {
    if (!card) return
    const category = categoryById[card.q.categoryId]
    if (!category) return
    const target = NEXT_LEVEL[category.level]
    const inCats = deepTalkQuestions.filter((q) => categoryById[q.categoryId]?.level === target && (cats.length === 0 || cats.includes(q.categoryId)))
    const list = inCats.length ? inCats : deepTalkQuestions.filter((q) => categoryById[q.categoryId]?.level === target)
    show(pickDeepTalkQuestion(list, used.current, card.q.id))
  }

  const nextPlayer = () => {
    if (!card || !player) return
    if (turn + 1 >= players.length) {
      bumpStats({ rounds: 1 })
      feedback('success')
      setPhase('summary')
    } else {
      const next = drawNext()
      if (!next) return
      setTurn((t) => t + 1)
      show(next)
    }
  }

  const nextRound = () => {
    const next = drawNext()
    if (!next) return
    setRound((r) => r + 1)
    setTurn(0)
    setRoundStats({ cards: 0, skips: 0, keepers: 0 })
    setPhase('play')
    show(next)
  }

  let body: ReactNode = null
  let actions: ReactNode = null

  if (phase === 'setup') {
    const allOn = cats.length === 0
    body = (
      <motion.div key="setup" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-col gap-4">
        <div className="mb-1">
          <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-fg-2">Turn-based</p>
          <h1 className="mt-1 text-[clamp(30px,7vw,42px)] font-bold leading-[1.02] tracking-[-0.045em]">{G.name}</h1>
          <p className="mt-2 text-[17px] text-fg-2">{G.description}</p>
        </div>
        <Panel>
          <div className="flex items-baseline justify-between">
            <h2 className="text-[17px] font-bold tracking-[-0.02em]">Categories</h2>
            <span className="text-[13px] font-medium text-fg-2">{pool.length} cards</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Chip on={allOn} onClick={() => setCats([])} icon={Layers} label="All" />
            {deepTalkCategories.map((c) => (
              <Chip key={c.id} on={cats.includes(c.id)} icon={CATEGORY_ICONS[c.icon] ?? Layers} label={c.name} onClick={() => setCats((s) => (s.includes(c.id) ? s.filter((x) => x !== c.id) : [...s, c.id]))} />
            ))}
          </div>
        </Panel>
        <div className="grid gap-4 sm:grid-cols-[1.4fr_1fr]">
          <Panel>
            <h2 className="mb-3 text-[17px] font-bold tracking-[-0.02em]">Level</h2>
            <Segmented<LevelChoice> label="Level" full value={level} onChange={setLevel} options={[...LEVELS, { value: 'mixed', label: 'Mixed' }]} className="[&_button]:px-2" />
          </Panel>
          <Panel>
            <label htmlFor="jump" className="mb-3 block text-[17px] font-bold tracking-[-0.02em]">
              Pick a number
            </label>
            <div className={`flex h-12 items-center gap-2 rounded-full bg-btn-2 px-4 ring-2 ${jumpValid ? 'ring-transparent focus-within:ring-[#7C4DFF]' : 'ring-[#FF3B30]'}`}>
              <Hash size={16} className="opacity-50" />
              <input id="jump" inputMode="numeric" type="number" min={minQuestionId} max={maxQuestionId} value={jump} onChange={(e) => setJump(e.target.value)} placeholder={jumpRange} className="min-w-0 flex-1 bg-transparent text-[16px] font-semibold outline-none [appearance:textfield] placeholder:font-medium placeholder:text-fg-2 [&::-webkit-inner-spin-button]:appearance-none" />
            </div>
            <p className={`mt-2 text-[12px] ${jumpValid ? 'text-fg-2' : 'text-[#FF3B30]'}`}>{jumpValid ? (jump ? `Starts with card #${jumpNum}` : 'Optional. Jump to one card.') : jumpError}</p>
          </Panel>
        </div>
        <Panel>
          <div className="flex items-baseline justify-between">
            <h2 className="text-[17px] font-bold tracking-[-0.02em]">Turn order</h2>
            <span className="text-[13px] font-medium text-fg-2">2+ needed</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {players.map((p) => (
              <AvatarChip key={p.id} player={p} />
            ))}
            <AddPlayer />
          </div>
        </Panel>
      </motion.div>
    )
    const canStart = enough && jumpValid && (pool.length > 0 || (jump !== '' && jumpValid))
    actions = (
      <Button variant="primary" size="lg" className="w-full" disabled={!canStart} onClick={start}>
        {!enough ? 'Add at least 2 players' : pool.length === 0 && !jump ? 'No cards match. Try Mixed.' : (
          <>
            <Play size={17} fill="currentColor" /> Start talking
          </>
        )}
      </Button>
    )
  } else if (phase === 'play' && card && player) {
    const kept = keepers.includes(card.q.id)
    const bar = (
      <div className="flex w-full flex-col gap-3">
        <div className="grid grid-cols-4 gap-2">
          <ActionBtn icon={SkipForward} label="Skip" nudge={roundStats.skips} onClick={skip} />
          <ActionBtn icon={kept ? BookmarkCheck : Bookmark} label={kept ? 'Kept' : 'Keep'} active={kept} onClick={toggleKeeper} />
          <ActionBtn icon={Users} label="Table" active={card.roundTable} onClick={() => { setCard((c) => (c ? { ...c, roundTable: !c.roundTable } : c)); feedback('tap') }} />
          <ActionBtn icon={ChevronsDown} label="Deeper" onClick={goDeeper} />
        </div>
        <Button variant="primary" size="lg" className="w-full" onClick={nextPlayer}>
          {turn + 1 >= players.length ? 'Finish round' : 'Next player'} <ArrowRight size={18} />
        </Button>
      </div>
    )
    body = (
      <div key="play" className="mx-auto my-auto w-full max-w-[560px]">
        <div className="mb-4 flex items-center justify-between">
          <motion.span key={player.id} initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', bounce: 0.45, duration: 0.45 }} className="inline-flex items-center gap-2 rounded-full bg-surface py-1.5 pl-1.5 pr-4 text-[16px] font-bold tracking-[-0.02em] shadow-soft">
            <Avatar player={player} size={32} />
            {player.name}'s turn
          </motion.span>
          <div className="flex gap-1.5">
            {players.map((p, i) => (
              <span key={p.id} className="h-1.5 rounded-full transition-all" style={{ width: i === turn ? 18 : 6, background: i <= turn ? G.from : 'rgba(127,127,127,0.3)' }} />
            ))}
          </div>
        </div>
        <div className="grid" style={{ perspective: 1400 }}>
          <AnimatePresence initial={false}>
            <QuestionCard key={card.key} card={card} playerName={player.name} skipped={roundStats.skips} />
          </AnimatePresence>
        </div>
        <div className="mt-4 hidden sm:block">{bar}</div>
      </div>
    )
    actions = bar
  } else if (phase === 'summary') {
    body = (
      <motion.div key="summary" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', bounce: 0.3, duration: 0.5 }} className="flex flex-1 flex-col justify-center">
        <div className="relative overflow-hidden rounded-[32px] bg-[#111218] p-7 text-white shadow-lift">
          <div className="pointer-events-none absolute -bottom-24 -right-16 h-64 w-64 rounded-full opacity-50 blur-3xl dark:opacity-[0.14]" style={{ background: G.from }} />
          <p className="relative text-[13px] font-semibold uppercase tracking-[0.12em] text-white/70">Round {round} done</p>
          <h1 className="relative mt-1 text-[clamp(32px,8vw,44px)] font-bold leading-[1.02] tracking-[-0.045em]">Everyone spoke.</h1>
          <div className="relative mt-6 grid grid-cols-3 gap-2">
            {[
              { label: 'Cards played', v: roundStats.cards },
              { label: 'Skips used', v: roundStats.skips },
              { label: 'Keepers saved', v: roundStats.keepers },
            ].map((s) => (
              <div key={s.label} className="rounded-[20px] bg-white/10 p-4">
                <div className="text-[30px] font-bold leading-none tracking-[-0.03em] tabular-nums">{s.v}</div>
                <div className="mt-1.5 text-[13px] font-medium leading-tight text-white/75">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    )
    actions = (
      <>
        <Button variant="primary" size="lg" className="w-full" onClick={nextRound}>
          Next round <ArrowRight size={18} />
        </Button>
        <Button variant="secondary" size="md" full onClick={() => setPhase('recap')}>End session</Button>
      </>
    )
  } else if (phase === 'recap') {
    body = (
      <motion.div key="recap" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-1 flex-col">
        <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-fg-2">Session recap</p>
        <h1 className="mt-1 text-[clamp(30px,7vw,42px)] font-bold leading-[1.02] tracking-[-0.045em]">Keepers.</h1>
        <p className="mt-2 text-[16px] text-fg-2">
          {round} {round === 1 ? 'round' : 'rounds'} · {keepers.length} {keepers.length === 1 ? 'question' : 'questions'} worth keeping
        </p>
        {keepers.length === 0 ? (
          <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-[28px] bg-[#111218] p-8 text-center text-white">
            <Bookmark size={34} style={{ color: G.to }} />
            <p className="mt-3 text-[22px] font-bold tracking-[-0.03em]">No keepers yet.</p>
            <p className="text-white/60">Tap Keep on a card you want to remember.</p>
          </div>
        ) : (
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {keepers.map((id) => {
              const q = questionById[id]
              if (!q) return null
              const cat = categoryById[q.categoryId]
              if (!cat) return null
              const Icon = CATEGORY_ICONS[cat.icon] ?? Layers
              return (
                <div key={id} className="relative overflow-hidden rounded-[24px] p-5 text-white" style={{ background: LEVEL_STYLE[cat.level].bg }}>
                  <div className="pointer-events-none absolute -bottom-14 -right-10 h-36 w-36 rounded-full opacity-50 dark:opacity-[0.14] blur-2xl" style={{ background: LEVEL_STYLE[cat.level].glowA }} />
                  <div className="relative flex items-center gap-2 text-[12px] font-semibold text-white/60">
                    <Icon size={14} /> {cat.name} <span className="ml-auto tabular-nums">#{id}</span>
                  </div>
                  <p className="relative mt-2 text-[17px] font-semibold leading-snug tracking-[-0.01em]">{q.text}</p>
                </div>
              )
            })}
          </div>
        )}
      </motion.div>
    )
    actions = (
      <>
        <Button variant="primary" size="lg" className="w-full" onClick={() => setPhase('setup')}>
          <RotateCcw size={18} /> New session
        </Button>
        <Button variant="secondary" size="md" full onClick={goHome}>
          <House size={18} /> Home
        </Button>
      </>
    )
  }

  return (
    <>
      <GameShell game={G} active={phase === 'play' || phase === 'summary'} onHelp={howto.show} mobileOnlyActions={phase === 'play'} status={phase === 'play' ? `Round ${round}` : undefined} actions={actions}>
        {body}
      </GameShell>
      <HowToPlay game="deep-talk" open={howto.open} onClose={howto.close} />
    </>
  )
}
