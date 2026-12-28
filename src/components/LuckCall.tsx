import { useLayoutEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowRight, Coins, Dices, Ghost, Shuffle, Sparkles, Spade } from 'lucide-react'
import { drawLuck, gameIds, games, surprise, type Guess, type LuckGame, type Outcome } from '@/lib/luck'
import { useStore } from '@/lib/store'
import { GAMES, gradient } from '@/lib/games'
import Button from './Button'
import CoinFlip, { type CoinFlipHandle } from './CoinFlip'
import LuckArt from './LuckArt'
import { Eyebrow, Title } from './ScreenParts'

const icons = { coin: Coins, card: Spade, die: Dices }
const accent = gradient(GAMES['who-likely'])

type Props = { name: string; onResult: (won: boolean) => void }

export default function LuckCall({ name, onResult }: Props) {
  const { feedback } = useStore()
  const reduce = useReducedMotion()
  const [game, setGame] = useState<LuckGame | null>(null)
  const [guess, setGuess] = useState<Guess | null>(null)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [finished, setFinished] = useState(false)
  const coin = useRef<CoinFlipHandle>(null)
  const locked = useRef(false)
  const duration = reduce ? 0.25 : game === 'card' ? 1.1 : 1.35
  const complete = useRef(onResult)
  useLayoutEffect(() => { complete.current = onResult }, [onResult])

  useLayoutEffect(() => {
    if (!outcome || !guess) return
    let active = true
    const finish = () => {
      if (!active) return
      active = false
      setFinished(true)
      complete.current(outcome.side === guess)
    }
    let timer: number | undefined
    if (outcome.game === 'coin' && coin.current) {
      // A failed animation must still settle the same pre-drawn outcome.
      void coin.current.flip(outcome.side).then(finish, finish)
    } else {
      timer = window.setTimeout(finish, duration * 1000)
    }
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [outcome, guess, duration])

  const choose = (id: LuckGame) => {
    feedback('tap')
    setGame(id)
  }
  const heading = <Eyebrow>{name}, it's your call</Eyebrow>
  if (!game) return (
    <>
      {heading}
      <Title>Test your luck.</Title>
      <p className="mt-2 text-[16px] text-fg-2">Pick a game. Each gives you a 50/50 chance to see the question.</p>
      <div className="my-auto grid gap-3 py-6">
        {gameIds.map((id) => {
          const Icon = icons[id]
          return (
            <Button key={id} variant="surface" size="lg" className="!h-20 !justify-start !gap-4 !rounded-[24px] !px-4" onClick={() => choose(id)}>
              <span className="grid size-12 place-items-center rounded-2xl text-white" style={{ background: accent }}><Icon size={25} /></span>
              {games[id].name}
              <ArrowRight className="ml-auto text-fg-2" size={20} />
            </Button>
          )
        })}
        <Button variant="accent" accent={accent} size="lg" icon={Shuffle} onClick={() => choose(surprise())}>Surprise Me</Button>
      </div>
    </>
  )

  const spec = games[game]
  const won = outcome?.side === guess
  const call = (side: Guess) => {
    if (locked.current) return
    locked.current = true
    setGuess(side)
    setOutcome(drawLuck(game))
    feedback(spec.cue)
  }
  return (
    <>
      {heading}
      <Title>{finished ? (won ? 'You called it.' : 'Not this time.') : spec.prompt}</Title>
      <p className="mt-2 text-[16px] text-fg-2">{finished ? (won ? 'You get to see the question. Privately.' : 'The question stays a mystery. Spooky.') : 'Call it right to see what they said about you.'}</p>
      <div className="flex flex-1 flex-col items-center justify-center gap-6 py-6">
        {game === 'coin' ? <CoinFlip ref={coin} size={168} from="#FFE29A" to="#F59E0B" /> :
          <LuckArt game={game} outcome={outcome} duration={duration} />}
        {finished && outcome ? (
          <motion.div role="status" initial={{ opacity: 0, scale: reduce ? 1 : 0.8 }} animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', bounce: 0.5, duration: 0.5 }}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[16px] font-bold capitalize ${won ? 'bg-[#34C759] text-white' : 'bg-btn text-btn-fg'}`}>
            {won ? <Sparkles size={18} /> : <Ghost size={18} />}
            {outcome.game === 'die' && `${outcome.value} · `}
            {outcome.game === 'card' && `${outcome.rank}${outcome.suit} · `}
            {outcome.side}
          </motion.div>
        ) : (
          <div className="grid w-full grid-cols-2 gap-3">
            {spec.options.map((side) => (
              <Button key={side} variant={guess === side ? 'accent' : 'surface'} accent={accent} size="lg"
                disabled={!!guess} onClick={() => call(side)}
                className="!h-20 !rounded-[24px] text-[20px] font-bold capitalize">
                {side}
              </Button>
            ))}
          </div>
        )}
      </div>
      {!finished && <p className="flex h-14 items-center justify-center text-[15px] font-medium text-fg-2">{guess ? spec.action : `${name} calls it out loud`}</p>}
    </>
  )
}
