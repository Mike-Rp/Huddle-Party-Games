import GameTile from '../GameTile'
import { useReducedMotion } from 'motion/react'
import { whoLikelyQuestions } from '@/data/whoLikelyQuestions'
import { deepTalkQuestions } from '@/data/deepTalkQuestions'
import { GAMES, type GameId } from '@/lib/games'
import { useInViewRef } from './landing'

const WHO = whoLikelyQuestions.filter((q) => q.pack === 'all').filter((_, i) => i % 13 === 0).slice(0, 12).map((q) => q.text)
const DEEP = deepTalkQuestions.filter((_, i) => i % 17 === 3).slice(0, 12).map((q) => q.text)

function Row({ items, game, reverse, running }: { items: string[]; game: GameId; reverse?: boolean; running: boolean }) {
  const reduce = useReducedMotion()
  const chips = (hidden: boolean) =>
    items.map((t, i) => (
      <span key={`${hidden}-${i}`} aria-hidden={hidden || undefined} className="inline-flex h-11 shrink-0 items-center gap-2.5 rounded-full bg-surface pl-1.5 pr-4 text-[15px] font-medium text-fg shadow-soft">
        <GameTile game={GAMES[game]} size={32} />
        {t}
      </span>
    ))
  if (reduce) {
    return <div className="flex gap-3 overflow-x-auto px-5 md:px-6">{chips(false)}</div>
  }
  return (
    <div className="flex w-max gap-3 animate-marquee group-hover:[animation-play-state:paused]" style={{ animationDirection: reverse ? 'reverse' : 'normal', animationPlayState: running ? undefined : 'paused' }}>
      {chips(false)}
      {chips(true)}
    </div>
  )
}

export default function Marquee() {
  const [ref, inView] = useInViewRef<HTMLDivElement>(0)
  return (
    <section ref={ref} aria-label="Sample questions" className="group relative mx-[calc(50%-50vw)] flex h-[120px] flex-col justify-center gap-3 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
      <Row items={WHO} game="who-likely" running={inView} />
      <Row items={DEEP} game="deep-talk" reverse running={inView} />
    </section>
  )
}
