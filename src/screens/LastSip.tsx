import { AnimatePresence, motion, useReducedMotion, type PanInfo } from 'motion/react'
import { ArrowRight, Coins, Flame, Gavel, GlassWater, Hand, Lightbulb, ShieldAlert, ShieldCheck, X, Zap, type LucideIcon } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import GameShell, { goHome } from '@/components/GameShell'
import HowToPlay from '@/components/HowToPlay'
import Sheet from '@/components/Sheet'
import Toggle from '@/components/Toggle'
import CoinFlip, { type CoinFlipHandle, type CoinSide } from '@/components/CoinFlip'
import { shuffle, useStore } from '@/lib/store'
import { useHowTo } from '@/lib/useHowTo'
import { GAMES, gradient } from '@/lib/games'
import { lastSipDeck, type LastSipCard, type LastSipCardType } from '@/data/lastSipDeck'
import Button from '@/components/Button'

const G = GAMES['last-sip']
const ACCENT = gradient(G)

const TYPE: Record<LastSipCardType, { label: string; icon: LucideIcon; from: string; to: string }> = {
  trivia: { label: 'Trivia', icon: Lightbulb, from: '#38BDF8', to: '#818CF8' },
  dare: { label: 'Dare', icon: Flame, from: '#FB7185', to: '#F97316' },
  rule: { label: 'Rule', icon: Gavel, from: '#F59E0B', to: '#FCD34D' },
  wildcard: { label: 'Wildcard', icon: Zap, from: '#A78BFA', to: '#F0ABFC' },
  'coin-flip': { label: 'Coin flip', icon: Coins, from: '#10B981', to: '#5EEAD4' },
}

type Rule = { id: string; text: string }

function ruleLabel(card: LastSipCard, sober: boolean) {
  const text = sober ? card.soberPrompt : card.prompt
  return text.split('.')[0]
}

export default function LastSip() {
  const { ageVerified, setAgeVerified, nonAlcohol, setNonAlcohol, contentMode, feedback, bumpStats } = useStore()
  const howto = useHowTo('last-sip', ageVerified)
  const reduce = useReducedMotion()
  const familyLock = contentMode === 'family'
  const sober = nonAlcohol || familyLock

  const [deck, setDeck] = useState(() => shuffle(lastSipDeck))
  const [index, setIndex] = useState(0)
  const [dir, setDir] = useState(1)
  const [rules, setRules] = useState<Rule[]>([])
  const [answerShown, setAnswerShown] = useState(false)
  const [coinSide, setCoinSide] = useState<CoinSide | null>(null)
  const [flipping, setFlipping] = useState(false)
  const coin = useRef<CoinFlipHandle>(null)
  const advancing = useRef(false)
  const revealing = useRef(false)
  const flipPending = useRef(false)
  const currentPosition = useRef({ deck, index })

  useLayoutEffect(() => {
    currentPosition.current = { deck, index }
    advancing.current = false
    revealing.current = false
  }, [deck, index, answerShown])

  const card = deck[index % deck.length]
  const t = TYPE[card.type]
  const isCurrentCard = () => currentPosition.current.deck === deck && currentPosition.current.index === index

  const next = (d = 1) => {
    if (!isCurrentCard() || flipping || flipPending.current || advancing.current) return
    let nextDeck = deck
    let i = index + 1
    const wrapped = i >= deck.length
    if (wrapped) {
      nextDeck = shuffle(lastSipDeck)
      i = 0
    }
    const upcoming = nextDeck[i]
    if (!upcoming) return
    advancing.current = true
    if (wrapped) {
      setDeck(nextDeck)
      bumpStats({ rounds: 1 })
    }
    setDir(d)
    setIndex(i)
    setAnswerShown(false)
    setCoinSide(null)
    if (upcoming?.type === 'rule') setRules((r) => [{ id: upcoming.id, text: ruleLabel(upcoming, sober) }, ...r.filter((x) => x.id !== upcoming.id)].slice(0, 3))
    feedback('card')
  }

  const onTap = () => {
    if (!isCurrentCard() || advancing.current) return
    if (card.type === 'trivia' && !answerShown) {
      if (revealing.current) return
      revealing.current = true
      setAnswerShown(true)
      feedback('reveal')
      return
    }
    if (card.type === 'coin-flip' && !coinSide) return
    next(1)
  }

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (Math.abs(info.offset.x) > 110 || Math.abs(info.velocity.x) > 600) next(info.offset.x < 0 ? 1 : -1)
  }

  const doFlip = async () => {
    if (!isCurrentCard() || flipping || flipPending.current || advancing.current) return
    flipPending.current = true
    setFlipping(true)
    feedback('flip')
    try {
      const side = (await coin.current?.flip()) ?? 'heads'
      setCoinSide(side)
      feedback('success')
    } catch {
      // A failed optional animation must not leave navigation locked.
    } finally {
      flipPending.current = false
      setFlipping(false)
    }
  }

  const rulesBar = rules.length ? (
    <div className="mx-auto flex max-w-[600px] gap-2 overflow-x-auto px-4 pb-3 md:px-6">
      <AnimatePresence initial={false}>
        {rules.map((r) => (
          <motion.span
            key={r.id}
            layout
            initial={{ y: -30, opacity: 0, scale: 0.8 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ type: 'spring', bounce: 0.45, duration: 0.5 }}
            className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-[#F59E0B]/15 pl-3.5 text-[14px] font-semibold text-[#B45309] dark:text-[#FCD34D]"
          >
            <Gavel size={13} />
            <span className="max-w-[220px] truncate">{r.text}</span>
            <Button size="icon" variant="ghost" icon={X} label="Clear rule" onClick={() => setRules((x) => x.filter((y) => y.id !== r.id))} className="!text-current" />
          </motion.span>
        ))}
      </AnimatePresence>
    </div>
  ) : null

  const prompt = sober ? card.soberPrompt : card.prompt

  return (
    <>
      <GameShell
        active={ageVerified}
        game={G}
        onHelp={howto.show}
        status={`Card ${index + 1} of ${deck.length}`}
        subbar={rulesBar}
        actions={
          <>
            <Button variant="primary" size="lg" className="w-full" onClick={() => next(1)} disabled={flipping}>
              Next card <ArrowRight size={18} />
            </Button>
            <div className="flex h-[50px] items-center justify-between gap-3 rounded-full border border-sep bg-btn-2 pl-4 pr-1.5 text-btn-2-fg">
              <span className="inline-flex min-w-0 items-center gap-2 text-[16px] font-semibold">
                <GlassWater size={17} /> Non-alcohol mode
              </span>
              <Toggle label="Non-alcohol mode" showLabel={false} checked={sober} disabled={familyLock} onChange={setNonAlcohol} accent={G.from} />
            </div>
          </>
        }
      >
        <div className="grid flex-1">
          <AnimatePresence initial={false} custom={dir}>
            <motion.div
              key={`${card.id}-${index}`}
              custom={dir}
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.9, rotateY: 70 }}
              animate={{ opacity: 1, scale: 1, rotateY: 0, x: 0, rotate: 0 }}
              exit={reduce ? { opacity: 0 } : { x: `${-dir * 120}%`, rotate: -dir * 12, opacity: 0, transition: { type: 'spring', bounce: 0, duration: 0.45 } }}
              transition={{ type: 'spring', bounce: 0.25, duration: 0.55 }}
              drag={reduce ? false : 'x'}
              dragSnapToOrigin
              dragElastic={0.6}
              onDragEnd={onDragEnd}
              onTap={onTap}
              whileDrag={{ rotate: 0, scale: 1.02 }}
              className="relative flex min-h-[440px] cursor-grab touch-pan-y flex-col overflow-hidden rounded-[34px] bg-[#0E0F14] p-6 text-white shadow-lift [grid-area:1/1] active:cursor-grabbing sm:p-8"
              style={{ perspective: 1200 }}
            >
              <div className="pointer-events-none absolute -bottom-32 -right-24 h-96 w-96 rounded-full opacity-50 dark:opacity-[0.14] blur-3xl" style={{ background: t.from }} />
              <div className="pointer-events-none absolute -left-24 -top-28 h-64 w-64 rounded-full opacity-20 dark:opacity-[0.14] blur-3xl" style={{ background: t.to }} />
              <div className="relative flex items-center gap-2.5">
                <span className="grid h-11 w-11 place-items-center rounded-[13px] text-[#0E0F14]" style={{ background: `linear-gradient(135deg, ${t.from}, ${t.to})` }}>
                  <t.icon size={21} strokeWidth={2.3} />
                </span>
                <span className="text-[16px] font-bold tracking-[-0.02em]">{t.label}</span>
                {sober && (
                  <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[12px] font-semibold text-white/80">
                    <ShieldCheck size={13} /> Non-alcohol
                  </span>
                )}
              </div>

              <p className="relative my-auto py-6 text-[clamp(28px,6.6vw,40px)] font-bold leading-[1.1] tracking-[-0.035em]">{prompt}</p>

              {card.type === 'trivia' && (
                <motion.div layout className="relative rounded-[22px] bg-white/10 p-4 text-center">
                  {answerShown ? (
                    <motion.p initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-[22px] font-bold tracking-[-0.02em]">
                      {card.answer}
                    </motion.p>
                  ) : (
                    <p className="text-[15px] font-semibold text-white/70">Tap the card to reveal the answer</p>
                  )}
                </motion.div>
              )}

              {card.type === 'coin-flip' && (
                <div className="relative flex items-center gap-5 rounded-[24px] bg-white/[0.06] p-4" onPointerDown={(e) => e.stopPropagation()}>
                  <CoinFlip ref={coin} size={92} from="#A7F3D0" to="#059669" />
                  <div className="flex flex-1 flex-col gap-2">
                    {coinSide ? (
                      <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="text-[20px] font-bold capitalize tracking-[-0.02em]">
                        {coinSide}: {coinSide === 'heads' ? card.heads : card.tails}
                      </motion.p>
                    ) : (
                      <>
                        <p className="text-[13px] font-medium text-white/60">
                          Heads: {card.heads} · Tails: {card.tails}
                        </p>
                        <Button variant="white" size="sm" onClick={doFlip} disabled={flipping} className="self-start">
                          <Coins size={15} /> {flipping ? 'Flipping...' : 'Flip the coin'}
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              )}

              {card.twist === null && card.type === 'wildcard' && card.id === 'g4' && (
                <span className="relative inline-flex w-fit items-center gap-1.5 rounded-full border border-dashed border-white/30 px-3 py-1 text-[12px] font-semibold text-white/60">
                  <Zap size={12} /> Twist coming soon
                </span>
              )}

              <p className="relative mt-4 flex items-center justify-center gap-1.5 text-[12px] font-medium text-white/60">
                <Hand size={13} /> Tap or swipe for the next card
              </p>
            </motion.div>
          </AnimatePresence>
        </div>
      </GameShell>

      <Sheet open={!ageVerified} label="Age check" maxWidth={440}>
        <div className="flex flex-col items-center p-7 text-center" style={{ paddingBottom: 'max(28px, env(safe-area-inset-bottom))' }}>
          <span className="grid h-20 w-20 place-items-center rounded-[24px] text-white shadow-lift" style={{ background: ACCENT }}>
            <ShieldAlert size={38} strokeWidth={2} />
          </span>
          <h2 className="mt-5 text-[28px] font-bold leading-tight tracking-[-0.035em]">Adults only.</h2>
          <p className="mt-2 text-[16px] text-fg-2">Last sip includes drinking prompts. You must be of legal drinking age to play.</p>
          <div className="mt-5 flex w-full items-center justify-between rounded-[20px] bg-surface-2 p-4 text-left">
            <div>
              <p className="text-[15px] font-semibold">Non-alcohol mode</p>
              <p className="text-[13px] text-fg-2">{familyLock ? 'On in Family mode' : 'Forfeits and dares instead of sips'}</p>
            </div>
            <Toggle label="Non-alcohol mode" showLabel={false} checked={sober} disabled={familyLock} onChange={setNonAlcohol} accent={G.from} />
          </div>
          <Button variant="accent" accent={ACCENT} size="lg" className="mt-5 w-full !text-[#06281e]" onClick={() => { setAgeVerified(true); feedback('success') }}>
            I'm 18 or older
          </Button>
          <Button variant="ghost" size="md" full onClick={goHome} className="mt-2">
            Take me back
          </Button>
          <p className="mt-2 inline-flex items-center gap-1.5 text-[12px] font-medium text-fg-2">
            <GlassWater size={13} /> Drink responsibly. Water counts.
          </p>
        </div>
      </Sheet>
      <HowToPlay game="last-sip" open={howto.open && ageVerified} onClose={howto.close} />
    </>
  )
}
