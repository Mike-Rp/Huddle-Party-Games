import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Check, EyeOff, Ghost, House, Lock, PartyPopper, RefreshCw, RotateCcw, Sparkles, Undo2 } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import PassScreen from '@/components/PassScreen'
import { Eyebrow, Screen, Title } from '@/components/ScreenParts'
import GameShell, { goHome } from '@/components/GameShell'
import HowToPlay from '@/components/HowToPlay'
import Avatar from '@/components/Avatar'
import AvatarChip from '@/components/AvatarChip'
import AddPlayer from '@/components/AddPlayer'
import Sheet from '@/components/Sheet'
import WhoLikelyPlayers from '@/components/WhoLikelyPlayers'
import Segmented from '@/components/Segmented'
import Toggle from '@/components/Toggle'
import HoldReveal from '@/components/HoldReveal'
import CoinFlip, { type CoinFlipHandle, type CoinSide } from '@/components/CoinFlip'
import { useStore, type WhoPack } from '@/lib/store'
import { useHowTo } from '@/lib/useHowTo'
import { GAMES, gradient } from '@/lib/games'
import { whoLikelyQuestions, type WhoLikelyQuestion } from '@/data/whoLikelyQuestions'
import Button from '@/components/Button'

const G = GAMES['who-likely']
const ACCENT = gradient(G)

type Phase = 'setup' | 'pass' | 'read' | 'point' | 'show' | 'call' | 'result' | 'passPicked' | 'revealPicked' | 'haunted' | 'recap'

const STEP: Partial<Record<Phase, number>> = { pass: 0, read: 1, point: 2, show: 3, call: 4, result: 4, passPicked: 5, revealPicked: 5, haunted: 5 }

export default function WhoLikely() {
  const store = useStore()
  const { players, drawWhoLikely, addHaunt, haunted, bumpStats, feedback, contentMode } = store
  const howto = useHowTo('who-likely')

  const [phase, setPhase] = useState<Phase>('setup')
  const [deselected, setDeselected] = useState<string[]>([])
  const [pack, setPack] = useState<WhoPack>(contentMode === 'family' ? 'family' : 'friends')
  const [preferredRounds, setPreferredRounds] = useState(5)
  const [editing, setEditing] = useState(false)
  const [readers, setReaders] = useState<string[]>([])
  const round = readers.length - 1
  const [question, setQuestion] = useState<WhoLikelyQuestion | null>(null)
  const [pickedId, setPickedId] = useState<string | null>(null)
  const [readOnce, setReadOnce] = useState(false)
  const [prevQuestions, setPrevQuestions] = useState<WhoLikelyQuestion[]>([])
  const [swaps, setSwaps] = useState(0)
  const [swapDir, setSwapDir] = useState(1)
  const [call, setCall] = useState<CoinSide | null>(null)
  const [landed, setLanded] = useState<CoinSide | null>(null)
  const [flipping, setFlipping] = useState(false)
  const [revealWall, setRevealWall] = useState(false)
  const [sessionStart, setSessionStart] = useState(0)
  const coin = useRef<CoinFlipHandle>(null)

  const roster = players.filter((p) => !deselected.includes(p.id))
  // One reader per round. Even the shortest game should reach the last player.
  const minimumRounds = Math.max(5, roster.length)
  const unread = roster.filter((p) => !readers.includes(p.id))
  const totalRounds = phase === 'setup' ? Math.max(minimumRounds, preferredRounds)
    : Math.max(preferredRounds, readers.length + unread.length)
  const roundOptions = [minimumRounds, ...[10, 15, 20].filter((n) => n > minimumRounds)]
  const reader = roster.find((p) => p.id === readers[round])
  const picked = players.find((p) => p.id === pickedId)
  const packCount = whoLikelyQuestions.filter((q) => pack === 'friends' || q.pack === 'all').length
  const go = (p: Phase) => {
    feedback('tap')
    setPhase(p)
  }

  const startRound = (nextReaders: string[]) => {
    setReaders(nextReaders)
    setQuestion(drawWhoLikely(pack))
    setPrevQuestions([])
    setSwaps(0)
    setPickedId(null)
    setReadOnce(false)
    setCall(null)
    setLanded(null)
    go('pass')
  }

  const startGame = () => {
    setSessionStart(haunted.length)
    startRound([roster[0].id])
  }

  const doCall = async (side: CoinSide) => {
    if (flipping || landed) return
    setCall(side)
    setFlipping(true)
    feedback('flip')
    const result = (await coin.current?.flip()) ?? side
    setFlipping(false)
    setLanded(result)
    const won = result === side
    feedback(won ? 'success' : 'fail')
    bumpStats(won ? { flipsWon: 1 } : { flipsLost: 1 })
    if (!won && picked && question) addHaunt({ playerId: picked.id, questionId: question.id, text: question.text })
  }

  // Unlimited swaps: the store never repeats a question this session and reshuffles when the pack runs out.
  const newQuestion = () => {
    if (question) setPrevQuestions((h) => [...h, question])
    setQuestion(drawWhoLikely(pack))
    setSwapDir(1)
    setSwaps((n) => n + 1)
    setReadOnce(false)
    feedback('tap')
  }

  const previousQuestion = () => {
    const last = prevQuestions[prevQuestions.length - 1]
    if (!last) return
    setPrevQuestions((h) => h.slice(0, -1))
    setQuestion(last)
    setSwapDir(-1)
    setReadOnce(false)
    feedback('tap')
  }

  const nextRound = () => {
    bumpStats({ rounds: 1 })
    if (round + 1 >= totalRounds) go('recap')
    else {
      const current = roster.findIndex((p) => p.id === reader?.id)
      const next = unread[0] ?? roster[(current + 1) % roster.length]
      startRound([...readers, next.id])
    }
  }

  const won = landed != null && landed === call
  const hauntsFor = (id: string) => haunted.filter((h) => h.playerId === id)
  const isLast = round + 1 >= totalRounds

  let actions: ReactNode = null
  let body: ReactNode = null

  switch (phase) {
    case 'setup': {
      const enough = roster.length >= 3
      body = (
        <Screen k="setup">
          <Eyebrow>Pass and play</Eyebrow>
          <Title>{G.name}</Title>
          <p className="mt-2 text-[17px] text-fg-2">{G.description}</p>

          <section className="mt-5 rounded-[28px] bg-surface p-5 shadow-soft">
            <div className="flex flex-wrap items-baseline justify-between gap-x-2">
              <h2 className="text-[17px] font-bold tracking-[-0.02em]">Who's playing</h2>
              <span aria-live="polite" className="text-[13px] font-medium text-fg-2">{roster.length} of {players.length} selected · 3+ needed</span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {players.map((p) => (
                <AvatarChip key={p.id} player={p} accent={G.from} selected={!deselected.includes(p.id)} onToggle={() => setDeselected((s) => (s.includes(p.id) ? s.filter((x) => x !== p.id) : [...s, p.id]))} />
              ))}
              <div className="flex sm:col-span-2"><AddPlayer /></div>
            </div>
          </section>

          <section className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-[28px] bg-surface p-5 shadow-soft">
              <h2 className="text-[17px] font-bold tracking-[-0.02em]">Pack</h2>
              <p className="mb-3 text-[13px] text-fg-2">{packCount} questions, no repeats</p>
              <Segmented<WhoPack> label="Pack" full value={pack} onChange={setPack} options={[{ value: 'family', label: 'Family' }, { value: 'friends', label: 'Friends' }]} />
            </div>
            <div className="rounded-[28px] bg-surface p-5 shadow-soft">
              <h2 className="text-[17px] font-bold tracking-[-0.02em]">Rounds</h2>
              <p className="mb-3 text-[13px] text-fg-2">Everyone reads at least once</p>
              <Segmented<number> label="Rounds" full value={totalRounds} onChange={setPreferredRounds} options={roundOptions.map((n) => ({ value: n, label: String(n) }))} />
            </div>
          </section>
        </Screen>
      )
      actions = (
        <Button variant="accent" accent={ACCENT} size="lg" className="w-full" disabled={!enough} onClick={startGame}>
          {enough ? `Start ${totalRounds} rounds` : 'Pick at least 3 players'} {enough && <ArrowRight size={18} />}
        </Button>
      )
      break
    }
    case 'pass':
      if (!reader) break
      body = (
        <Screen k={`pass-${round}`}>
          <PassScreen player={reader} accent={ACCENT} note="Everyone else, look away" />
        </Screen>
      )
      actions = (
        <Button variant="primary" size="lg" onClick={() => go('read')}>
          I'm {reader.name}
        </Button>
      )
      break
    case 'read': {
      const gotIt = (
        <Button variant="primary" size="lg" className="w-full" disabled={!readOnce} onClick={() => go('point')}>
          {readOnce ? (
            <>
              Got it, pick who <ArrowRight size={18} />
            </>
          ) : (
            <>
              <Lock size={16} strokeWidth={2.4} /> Reveal to continue
            </>
          )}
        </Button>
      )
      body = (
        <Screen k={`read-${round}`}>
          <div className="mx-auto my-auto w-full max-w-[560px] pt-2 md:pt-0">
            <Eyebrow>Only {reader?.name} reads this</Eyebrow>
            <Title>Read it in secret.</Title>
            <div className="mt-5">
              <HoldReveal from={G.from} to={G.to} eyebrow="Question" contentKey={question?.id} swapDir={swapDir} spaceHold onReveal={() => { setReadOnce(true); feedback('reveal') }}>
                {question?.text}
              </HoldReveal>
            </div>
            <div className="mt-3 flex gap-3">
              <Button variant="secondary" size="md" full onClick={newQuestion}>
                <motion.span animate={{ rotate: swaps * 180 }} transition={{ type: 'spring', bounce: 0.3, duration: 0.5 }} className="inline-grid">
                  <RefreshCw size={17} strokeWidth={2.3} />
                </motion.span>
                New question
              </Button>
              <Button variant="secondary" size="md" full onClick={previousQuestion} disabled={prevQuestions.length === 0}>
                <Undo2 size={17} strokeWidth={2.3} />
                Previous
              </Button>
            </div>
            <p className="mt-2 text-center text-[12px] font-medium tabular-nums text-fg-2">Swaps: {swaps}</p>
            <div className="mt-4 hidden sm:block">{gotIt}</div>
          </div>
        </Screen>
      )
      actions = gotIt
      break
    }
    case 'point': {
      const options = roster.filter((p) => p.id !== reader?.id)
      body = (
        <Screen k={`point-${round}`}>
          <Eyebrow>Don't say it out loud</Eyebrow>
          <Title>Who fits best?</Title>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {options.map((p) => {
              const on = p.id === pickedId
              return (
                <Button key={p.id} variant="tile" selected={on} onClick={() => { setPickedId(p.id); feedback('tap') }} className="gap-3">
                  <Avatar player={p} size={72} />
                  <span className="max-w-full whitespace-normal text-[17px] font-bold tracking-[-0.02em] [overflow-wrap:anywhere]">{p.name}</span>
                  {on && (
                    <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute right-3 top-3 grid h-7 w-7 place-items-center rounded-full text-on-accent" style={{ background: ACCENT }}>
                      <Check size={16} strokeWidth={3} />
                    </motion.span>
                  )}
                </Button>
              )
            })}
          </div>
          <AnimatePresence>
            {picked && (
              <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-5 flex items-center gap-2 rounded-[20px] bg-btn-2 p-4 text-[15px] font-medium">
                <EyeOff size={18} className="shrink-0" style={{ color: G.from }} />
                <span>
                  Show the question to everyone except <b>{picked.name}</b>.
                </span>
              </motion.p>
            )}
          </AnimatePresence>
        </Screen>
      )
      actions = (
        <Button variant="primary" size="lg" disabled={!picked} onClick={() => go('show')}>
          Continue
        </Button>
      )
      break
    }
    case 'show':
      body = (
        <Screen k={`show-${round}`}>
          <motion.div initial={{ scale: 0.96 }} animate={{ scale: 1 }} className="flex items-center gap-3 rounded-[22px] p-4 text-on-accent" style={{ background: ACCENT }}>
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-black/10">
              <EyeOff size={22} />
            </span>
            <div>
              <p className="text-[19px] font-bold leading-tight tracking-[-0.02em]">Hide this from {picked?.name}</p>
              <p className="text-[15px] font-medium opacity-80">Turn the screen away from them.</p>
            </div>
          </motion.div>
          <div className="relative mt-4 flex flex-1 flex-col justify-center overflow-hidden rounded-[30px] bg-[#111218] p-7 text-white shadow-lift">
            <div className="pointer-events-none absolute -bottom-24 -right-16 h-64 w-64 rounded-full opacity-50 dark:opacity-[0.14] blur-3xl" style={{ background: G.from }} />
            <p className="relative text-[13px] font-semibold uppercase tracking-[0.12em] text-white/50">{reader?.name} picked {picked?.name}</p>
            <p className="relative mt-3 text-[clamp(28px,6.5vw,38px)] font-bold leading-[1.1] tracking-[-0.035em]">{question?.text}</p>
          </div>
          <p className="mt-3 text-center text-[14px] text-fg-2">Show everyone else, then tap Done.</p>
        </Screen>
      )
      actions = (
        <Button variant="primary" size="lg" onClick={() => go('call')}>
          Done
        </Button>
      )
      break
    case 'call':
    case 'result':
      body = (
        <Screen k={`call-${round}`}>
          <Eyebrow>{picked?.name}, it's your call</Eyebrow>
          <Title>{landed ? (won ? 'You called it.' : 'Not this time.') : 'Heads or tails?'}</Title>
          <p className="mt-2 text-[16px] text-fg-2">{landed ? (won ? 'You get to see the question. Privately.' : 'The question stays a mystery. Spooky.') : 'Call it right to see what they said about you.'}</p>
          <div className="flex flex-1 flex-col items-center justify-center gap-6 py-6">
            <CoinFlip ref={coin} size={168} from="#FFE29A" to="#F59E0B" />
            <AnimatePresence mode="wait">
              {landed ? (
                <motion.div key="landed" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', bounce: 0.5, duration: 0.5 }} className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[16px] font-bold capitalize ${won ? 'bg-[#34C759] text-white' : 'bg-btn text-btn-fg'}`}>
                  {won ? <Sparkles size={18} /> : <Ghost size={18} />} {landed}
                </motion.div>
              ) : (
                <motion.div key="choose" exit={{ opacity: 0 }} className="grid w-full grid-cols-2 gap-3">
                  {(['heads', 'tails'] as const).map((s) => (
                    <Button
                      key={s}
                      variant={call === s ? 'accent' : 'surface'}
                      accent={ACCENT}
                      size="lg"
                      disabled={flipping}
                      onClick={() => doCall(s)}
                      className={`!h-20 !rounded-[24px] text-[20px] font-bold capitalize ${flipping && call !== s ? 'opacity-50' : ''}`}
                    >
                      {s}
                    </Button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </Screen>
      )
      actions = landed ? (
        <Button variant="primary" size="lg" onClick={() => go(won ? 'passPicked' : 'haunted')}>
          {won ? `Pass to ${picked?.name}` : 'Continue'} <ArrowRight size={18} />
        </Button>
      ) : (
        <p className="flex h-14 flex-1 items-center justify-center text-[15px] font-medium text-fg-2">{flipping ? 'Flipping...' : `${picked?.name} calls it out loud`}</p>
      )
      break
    case 'passPicked':
      if (!picked) break
      body = (
        <Screen k={`pp-${round}`}>
          <PassScreen player={picked} accent={ACCENT} note={`Only ${picked.name} looks`} />
        </Screen>
      )
      actions = (
        <Button variant="primary" size="lg" onClick={() => go('revealPicked')}>
          I'm {picked.name}
        </Button>
      )
      break
    case 'revealPicked':
      body = (
        <Screen k={`rp-${round}`}>
          <div className="flex items-center gap-2" style={{ color: G.from }}>
            <PartyPopper size={18} />
            <Eyebrow>Lucky call, {picked?.name}</Eyebrow>
          </div>
          <Title>Here's what they asked.</Title>
          <div className="mt-5 flex flex-1 flex-col justify-center">
            <HoldReveal from={G.from} to={G.to} celebrate eyebrow={`${reader?.name} picked you for`} onReveal={() => feedback('success')}>
              {question?.text}
            </HoldReveal>
          </div>
        </Screen>
      )
      actions = (
        <Button variant="accent" accent={ACCENT} size="lg" className="w-full" onClick={nextRound}>
          {isLast ? 'See recap' : 'Next round'} <ArrowRight size={18} />
        </Button>
      )
      break
    case 'haunted': {
      const count = picked ? hauntsFor(picked.id).length : 0
      body = (
        <Screen k={`h-${round}`}>
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <motion.div animate={{ y: [0, -14, 0], rotate: [-4, 4, -4] }} transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }} className="grid h-32 w-32 place-items-center rounded-[36px] bg-[#111218] text-white shadow-lift">
              <Ghost size={64} strokeWidth={1.8} />
            </motion.div>
            <h1 className="mt-8 text-[clamp(34px,8vw,48px)] font-bold leading-[1.02] tracking-[-0.045em]">{picked?.name} is haunted.</h1>
            <p className="mt-3 max-w-[340px] text-[17px] text-fg-2">That question is gone for good. Or at least until the recap.</p>
            <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-btn-2 px-4 py-2 text-[15px] font-semibold">
              <Ghost size={16} /> Still wondering: {count}
            </span>
          </div>
        </Screen>
      )
      actions = (
        <Button variant="primary" size="lg" onClick={nextRound}>
          {isLast ? 'See recap' : 'Next round'} <ArrowRight size={18} />
        </Button>
      )
      break
    }
    case 'recap': {
      const sessionHaunts = haunted.slice(sessionStart)
      const byPlayer = players.map((p) => ({ p, list: sessionHaunts.filter((h) => h.playerId === p.id) })).filter((x) => x.list.length)
      body = (
        <Screen k="recap">
          <Eyebrow>Session recap</Eyebrow>
          <Title>The haunted wall.</Title>
          <p className="mt-2 text-[16px] text-fg-2">
            {totalRounds} rounds played · {sessionHaunts.length} {sessionHaunts.length === 1 ? 'question' : 'questions'} still haunting
          </p>
          <div className="mt-4 flex items-center justify-between rounded-[22px] bg-surface p-4 shadow-soft">
            <span className="text-[15px] font-semibold">Reveal haunted questions at the end</span>
            <Toggle label="Reveal haunted questions at the end" showLabel={false} checked={revealWall} onChange={setRevealWall} accent={G.from} />
          </div>
          {byPlayer.length === 0 ? (
            <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-[28px] bg-[#111218] p-8 text-center text-white">
              <Sparkles size={36} style={{ color: G.to }} />
              <p className="mt-3 text-[22px] font-bold tracking-[-0.03em]">Nobody's haunted.</p>
              <p className="text-white/60">Every call was right. Suspicious.</p>
            </div>
          ) : (
            <div className="mt-4 flex flex-col gap-4">
              {byPlayer.map(({ p, list }) => (
                <div key={p.id}>
                  <div className="mb-2 flex items-center gap-2">
                    <Avatar player={p} size={30} />
                    <span className="text-[16px] font-bold">{p.name}</span>
                    <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-fg-2">
                      <Ghost size={13} /> {list.length}
                    </span>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {list.map((h) => (
                      <div key={h.id} className="relative overflow-hidden rounded-[22px] bg-[#111218] p-4 text-white">
                        <div className="pointer-events-none absolute -bottom-12 -right-10 h-32 w-32 rounded-full opacity-40 dark:opacity-[0.14] blur-2xl" style={{ background: G.from }} />
                        <motion.p animate={{ filter: revealWall ? 'blur(0px)' : 'blur(7px)' }} className="no-callout relative text-[16px] font-semibold leading-snug tracking-[-0.01em]">
                          {h.text}
                        </motion.p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Screen>
      )
      actions = (
        <>
          <Button variant="accent" accent={ACCENT} size="lg" className="w-full" onClick={() => go('setup')}>
            <RotateCcw size={18} /> Play again
          </Button>
          <Button variant="secondary" size="md" full onClick={goHome}>
            <House size={18} /> Home
          </Button>
        </>
      )
      break
    }
  }

  const step = STEP[phase]
  return (
    <>
      <GameShell game={G} active={phase !== 'setup' && phase !== 'recap'}
        onEditPlayers={() => setEditing(true)} onEditorBack={editing ? () => setEditing(false) : undefined}
        onHelp={howto.show} mobileOnlyActions={phase === 'read'} progress={step != null ? { total: 6, current: step } : undefined} status={step != null ? `Round ${round + 1} of ${totalRounds}` : undefined} actions={actions}>
        <AnimatePresence mode="wait">{body}</AnimatePresence>
      </GameShell>
      <Sheet open={editing} onClose={() => setEditing(false)} label="Edit players">
        {editing && <WhoLikelyPlayers players={players} excluded={deselected} readerId={reader?.id} pickedId={pickedId}
          onCancel={() => setEditing(false)}
          onSave={(updated, excluded) => {
            store.replacePlayers(updated)
            setDeselected(excluded)
            setEditing(false)
          }} />}
      </Sheet>
      <HowToPlay game="who-likely" open={howto.open} onClose={howto.close} />
    </>
  )
}
