import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Check, Copy, Crown, Link, Loader, Lock, LogIn, Minus, Play, Plus, QrCode, Shuffle, Trophy, Vote, Wifi, WifiOff, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import Avatar from '@/components/Avatar'
import Chip from '@/components/Chip'
import { Eyebrow, Title } from '@/components/ScreenParts'
import RoleCard from '@/components/impostor/RoleCard'
import Verdict from '@/components/impostor/Verdict'
import { useStore, type Player } from '@/lib/store'
import { GAMES, gradient } from '@/lib/games'
import { CATEGORY_ICONS, RANDOM, allowedCategories, maxImpostors, tallyVotes } from '@/lib/impostor'
import Button from '@/components/Button'

const G = GAMES.impostor
const ACCENT = gradient(G)
const CODE = 'KB7Y2Q'

type View = 'create' | 'lobby' | 'role' | 'vote' | 'tie' | 'verdict' | 'scores'
type Conn = 'connected' | 'joining' | 'reconnecting'

const VIEWS: { value: View; label: string; icon: typeof Play }[] = [
  { value: 'create', label: 'Create or join', icon: LogIn },
  { value: 'lobby', label: 'Lobby', icon: Wifi },
  { value: 'role', label: 'Role card', icon: Lock },
  { value: 'vote', label: 'Vote', icon: Vote },
  { value: 'tie', label: 'Tie-break', icon: Shuffle },
  { value: 'verdict', label: 'Verdict', icon: Play },
  { value: 'scores', label: 'Scoreboard', icon: Trophy },
]

function Panel({ children }: { children: ReactNode }) {
  return <section className="rounded-[28px] bg-surface p-5 shadow-soft">{children}</section>
}

/** Placeholder QR pattern: deterministic squares, to be replaced by a real QR for the invite link. */
function FakeQr() {
  const n = 21
  const cells: ReactNode[] = []
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const finder = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13)
      const on = finder ? x % 6 === 0 || y % 6 === 0 || (x % 7 > 1 && x % 7 < 5 && y % 7 > 1 && y % 7 < 5) || (x > 13 && (x === 14 || x === 20)) : (x * 7 + y * 13 + x * y) % 5 < 2
      if (on) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />)
    }
  return (
    <svg viewBox={`-1 -1 ${n + 2} ${n + 2}`} className="h-[120px] w-[120px] rounded-[16px] bg-white p-1 text-[#1D1D1F]" fill="currentColor" role="img" aria-label="Invite QR code (placeholder)">
      {cells}
    </svg>
  )
}

function ConnBadge({ c }: { c: Conn }) {
  const map = {
    connected: { icon: Wifi, label: 'Connected', cls: 'text-[#34C759]' },
    joining: { icon: Loader, label: 'Joining', cls: 'text-fg-2' },
    reconnecting: { icon: WifiOff, label: 'Reconnecting', cls: 'text-[#FF9500]' },
  }[c]
  const Icon = map.icon
  return (
    <span className={`inline-flex items-center gap-1 text-[12px] font-semibold ${map.cls}`}>
      <Icon size={13} className={c === 'joining' ? 'animate-spin' : ''} /> {map.label}
    </span>
  )
}

/**
 * Private Room: design-only screens to be wired to a realtime backend later.
 * Votes are only ever shown as an outcome (see `tallyVotes`), never by player.
 */
export default function ImpostorRoom() {
  const { players, contentMode, feedback } = useStore()
  const [view, setView] = useState<View>('create')
  const [code, setCode] = useState('')
  const [created, setCreated] = useState(false)
  const [copied, setCopied] = useState(false)
  const [guests, setGuests] = useState<Player[]>(players)
  const [category, setCategory] = useState(RANDOM)
  const [impostors, setImpostors] = useState(1)
  const [votingOpen, setVotingOpen] = useState(false)
  const [vote, setVote] = useState<string | null>(null)
  const [locked, setLocked] = useState(false)
  const [verdictKey, setVerdictKey] = useState(0)
  const [verdictDone, setVerdictDone] = useState(false)
  const [spin, setSpin] = useState(0)

  const conn = (i: number): Conn => (i === guests.length - 1 && guests.length > 3 ? 'joining' : i === 2 && guests.length > 4 ? 'reconnecting' : 'connected')
  const connected = guests.filter((_, i) => conn(i) === 'connected').length
  const me = guests[0]
  const others = guests.slice(1)
  const maxImp = maxImpostors(Math.max(guests.length, 3))

  // Demo tie: two players with the same top count.
  const [tie] = useState(() => {
    const ids = players.map((p) => p.id)
    const votes: Record<string, string> = {}
    ids.forEach((voter, i) => (votes[voter] = ids[i % 2] ?? ids[0]))
    return tallyVotes(votes)
  })
  const tied = tie.tied.map((id) => players.find((p) => p.id === id)).filter(Boolean) as Player[]
  const tieOut = players.find((p) => p.id === tie.outId)

  useEffect(() => {
    if (view !== 'tie' || tied.length < 2) return
    setSpin(0)
    const id = setInterval(() => setSpin((n) => n + 1), 220)
    const stop = setTimeout(() => clearInterval(id), 2200)
    return () => {
      clearInterval(id)
      clearTimeout(stop)
    }
  }, [view, tied.length])

  const switchView = (v: View) => {
    setView(v)
    setVote(null)
    setLocked(false)
    setVerdictDone(false)
    setVerdictKey((k) => k + 1)
  }

  const spinning = spin < 10
  const highlight = tied.length ? (spinning ? tied[spin % tied.length] : tieOut) : undefined

  return (
    <div className="flex flex-col gap-4">
      <div className="relative overflow-hidden rounded-[30px] bg-[#111218] p-6 text-white shadow-lift">
        <div className="pointer-events-none absolute -bottom-24 -right-16 h-64 w-64 rounded-full opacity-50 dark:opacity-[0.14] blur-3xl" style={{ background: G.from }} />
        <span className="relative inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold uppercase tracking-[0.08em] text-[#1D1D1F]" style={{ background: ACCENT }}>
          Coming soon
        </span>
        <h1 className="relative mt-3 text-[clamp(28px,6vw,36px)] font-bold leading-[1.05] tracking-[-0.04em]">Private Room</h1>
        <p className="relative mt-1 text-[15px] text-white/60">Everyone plays on their own phone. Preview each screen below.</p>
      </div>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {VIEWS.map((v) => (
          <span key={v.value} className="shrink-0">
            <Chip on={view === v.value} icon={v.icon} label={v.label} onClick={() => switchView(v.value)} />
          </span>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={view} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ type: 'spring', bounce: 0, duration: 0.35 }} className="flex flex-col gap-4">
          {view === 'create' && (
            <>
              <Panel>
                <h2 className="text-[17px] font-bold tracking-[-0.02em]">Create a room</h2>
                <p className="mb-3 text-[13px] text-fg-2">You'll host. Friends join with a code, link, or QR.</p>
                {!created ? (
                  <Button variant="primary" size="lg" className="w-full" onClick={() => setCreated(true)}>
                    <Plus size={18} /> Create room
                  </Button>
                ) : (
                  <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <FakeQr />
                    <div className="min-w-0 flex-1">
                      <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-fg-2">Room code</p>
                      <p className="text-[34px] font-bold tracking-[0.18em]">{CODE}</p>
                      <div className="mt-2 flex items-center gap-2">
                        <span className="inline-flex min-w-0 flex-1 items-center gap-1.5 truncate rounded-full bg-btn-2 px-3 py-2 text-[13px] font-medium">
                          <Link size={14} className="shrink-0" /> huddle.app/r/{CODE}
                        </span>
                        <Button size="icon" variant="surface" icon={copied ? Check : Copy} label="Copy invite link" onClick={() => { setCopied(true); feedback('tap'); setTimeout(() => setCopied(false), 1500) }} />
                      </div>
                    </div>
                  </motion.div>
                )}
              </Panel>
              <Panel>
                <label htmlFor="room-code" className="text-[17px] font-bold tracking-[-0.02em]">
                  Join a room
                </label>
                <div className="mt-3 flex gap-3">
                  <input
                    id="room-code"
                    value={code}
                    maxLength={6}
                    autoCapitalize="characters"
                    onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                    placeholder="ABC123"
                    className="h-12 min-w-0 flex-1 rounded-full bg-btn-2 px-5 text-center text-[20px] font-bold uppercase tracking-[0.3em] outline-none ring-2 ring-transparent placeholder:text-fg-2 focus:ring-[#F59E0B]"
                  />
                  <Button variant="secondary" size="md" disabled={code.length !== 6} onClick={() => switchView('lobby')}>
                    <LogIn size={17} /> Join
                  </Button>
                </div>
                <p className="mt-2 inline-flex items-center gap-1.5 text-[12px] text-fg-2">
                  <QrCode size={13} /> Or scan the host's QR with your camera.
                </p>
              </Panel>
            </>
          )}

          {view === 'lobby' && (
            <>
              <Panel>
                <div className="flex items-baseline justify-between">
                  <h2 className="text-[17px] font-bold tracking-[-0.02em]">Room {CODE}</h2>
                  <span className="text-[13px] font-medium text-fg-2">
                    {connected} of {guests.length} connected
                  </span>
                </div>
                <ul className="mt-3 flex flex-col gap-2">
                  <AnimatePresence initial={false}>
                    {guests.map((p, i) => (
                      <motion.li key={p.id} layout exit={{ opacity: 0, x: -20 }} className="flex items-center gap-3 rounded-[18px] bg-surface-2 p-2 pr-2">
                        <Avatar player={p} size={36} />
                        <span className="flex-1 text-[15px] font-semibold">{p.name}</span>
                        {i === 0 ? (
                          <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#B45309] dark:text-[#FCD34D]">
                            <Crown size={13} /> Host
                          </span>
                        ) : (
                          <>
                            <ConnBadge c={conn(i)} />
                            <Button size="icon" variant="ghost" icon={X} label={`Remove ${p.name}`} onClick={() => setGuests((g) => g.filter((x) => x.id !== p.id))} />
                          </>
                        )}
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              </Panel>
              <Panel>
                <div className="flex items-center gap-2">
                  <Crown size={16} style={{ color: G.from }} />
                  <h2 className="text-[17px] font-bold tracking-[-0.02em]">Host controls</h2>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {[...allowedCategories(contentMode), RANDOM].map((c) => (
                    <Chip key={c} on={category === c} icon={CATEGORY_ICONS[c]} label={c} onClick={() => setCategory(c)} />
                  ))}
                </div>
                <div className="mt-4 flex items-center gap-3">
                  <span className="flex-1 text-[15px] font-semibold">Impostors</span>
                  <Button size="icon" variant="surface" icon={Minus} label="Fewer impostors" disabled={impostors <= 1} onClick={() => setImpostors((n) => Math.max(1, n - 1))} />
                  <span className="w-6 text-center text-[22px] font-bold tabular-nums">{Math.min(impostors, maxImp)}</span>
                  <Button size="icon" variant="surface" icon={Plus} label="More impostors" disabled={impostors >= maxImp} onClick={() => setImpostors((n) => Math.min(maxImp, n + 1))} />
                </div>
              </Panel>
              <Button variant="accent" accent={ACCENT} size="lg" className="w-full !text-[#1D1D1F]" disabled>
                {connected >= 3 ? 'Start game · connects to backend later' : `Needs 3 connected players (${connected} now)`}
              </Button>
            </>
          )}

          {view === 'role' && me && (
            <>
              <div className="text-center">
                <Eyebrow>On {me.name}'s phone</Eyebrow>
                <Title>Check your card.</Title>
              </div>
              <RoleCard face={{ role: 'civilian', word: 'Jollibee', category: 'Fastfood Chain', categoryIcon: CATEGORY_ICONS['Fastfood Chain'], showCategory: true, clues: [], impostorCount: 1 }} onViewed={() => feedback('reveal')} />
            </>
          )}

          {view === 'vote' && (
            <>
              <div className="flex items-center gap-3 rounded-[22px] bg-[#111218] p-4 text-white">
                <Crown size={18} style={{ color: G.from }} />
                <p className="flex-1 text-[14px] font-medium text-white/70">{votingOpen ? 'The host opened voting on every phone.' : 'Host view: open voting when the room is ready.'}</p>
                {!votingOpen && (
                  <Button variant="white" size="sm" onClick={() => setVotingOpen(true)}>
                    Vote now
                  </Button>
                )}
              </div>
              {votingOpen &&
                (locked ? (
                  <div className="flex flex-col items-center rounded-[28px] bg-surface p-8 text-center shadow-soft">
                    <motion.span initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: 'spring', bounce: 0.5, duration: 0.5 }} className="grid h-16 w-16 place-items-center rounded-[20px] text-[#1D1D1F]" style={{ background: ACCENT }}>
                      <Lock size={28} />
                    </motion.span>
                    <p className="mt-4 text-[22px] font-bold tracking-[-0.03em]">Your vote is locked</p>
                    <p className="mt-1 text-[15px] text-fg-2">Nobody sees who you picked. Waiting for {Math.max(others.length - 1, 1)} more.</p>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {others.map((p) => {
                        const on = vote === p.id
                        return (
                          <Button key={p.id} variant="tile" selected={on} onClick={() => setVote(p.id)} className="gap-3">
                            <Avatar player={p} size={64} />
                            <span className="text-[16px] font-bold tracking-[-0.02em]">{p.name}</span>
                          </Button>
                        )
                      })}
                    </div>
                    <Button variant="primary" size="lg" className="w-full" disabled={!vote} onClick={() => setLocked(true)}>
                      <Lock size={16} /> Confirm vote
                    </Button>
                  </>
                ))}
            </>
          )}

          {view === 'tie' && (
            <div className="flex flex-col items-center rounded-[28px] bg-[#111218] p-7 text-center text-white shadow-lift">
              <span className="grid h-14 w-14 place-items-center rounded-[18px] text-[#1D1D1F]" style={{ background: ACCENT }}>
                <Shuffle size={24} />
              </span>
              <p className="mt-4 text-[26px] font-bold tracking-[-0.035em]">{spinning ? 'Tie, picking at random' : `${tieOut?.name} is out`}</p>
              <div className="mt-5 flex gap-4">
                {tied.map((p) => (
                  <motion.div key={p.id} animate={{ scale: highlight?.id === p.id ? 1.15 : 0.92, opacity: highlight?.id === p.id ? 1 : 0.45 }} transition={{ type: 'spring', bounce: 0.4, duration: 0.25 }} className="flex flex-col items-center gap-2">
                    <Avatar player={p} size={64} />
                    <span className="text-[14px] font-semibold">{p.name}</span>
                  </motion.div>
                ))}
              </div>
              <p className="mt-4 text-[13px] text-white/50">Votes stay anonymous. Only the outcome is shown.</p>
            </div>
          )}

          {view === 'verdict' && tieOut && (
            <>
              <div className="relative h-[460px] overflow-hidden rounded-[28px]">
                {!verdictDone ? (
                  <Verdict key={verdictKey} contained player={tieOut} impostor={false} feedback={feedback} onDone={() => setVerdictDone(true)} />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-3 bg-[#111218] text-center text-white">
                    <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-white/50">Synced on every phone</p>
                    <p className="text-[24px] font-bold tracking-[-0.03em]">Waiting for the host</p>
                    <Button variant="secondary" size="md" onClick={() => { setVerdictDone(false); setVerdictKey((k) => k + 1) }}>
                      Replay verdict
                    </Button>
                  </div>
                )}
              </div>
              <Button variant="primary" size="lg" className="w-full" disabled={!verdictDone}>
                <Crown size={16} /> Host: Continue <ArrowRight size={18} />
              </Button>
            </>
          )}

          {view === 'scores' && (
            <Panel>
              <h2 className="text-[17px] font-bold tracking-[-0.02em]">Room scoreboard</h2>
              <div className="mt-3 flex flex-col gap-2">
                {guests.map((p, i) => (
                  <div key={p.id} className="flex items-center gap-3 rounded-[18px] bg-surface-2 p-2 pr-4">
                    <span className="w-5 text-center text-[14px] font-bold text-fg-2">{i + 1}</span>
                    <Avatar player={p} size={34} />
                    <span className="flex-1 text-[15px] font-semibold">{p.name}</span>
                    <span className="text-[18px] font-bold tabular-nums">{Math.max(0, guests.length - i - 1)}</span>
                  </div>
                ))}
              </div>
            </Panel>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
