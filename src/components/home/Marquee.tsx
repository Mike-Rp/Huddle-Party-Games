import { MessageCircleHeart, Users, type LucideIcon } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import { whoLikelyQuestions } from '@/data/whoLikelyQuestions'
import { deepTalkQuestions } from '@/data/deepTalkQuestions'
import { GAMES, gradient, type GameId } from '@/lib/games'
import { useInViewRef } from './landing'

const WHO = whoLikelyQuestions.filter((q) => q.pack === 'all').filter((_, i) => i % 13 === 0).slice(0, 12).map((q) => q.text)
const DEEP = deepTalkQuestions.filter((_, i) => i % 17 === 3).slice(0, 12).map((q) => q.text)

function Row({ items, game, icon: Icon, reverse, running }: { items: string[]; game: GameId; icon: LucideIcon; reverse?: boolean; running: boolean }) {
  const reduce = useReducedMotion()
  const chips = (hidden: boolean) =>
    items.map((t, i) => (
      <span key={`${hidden}-${i}`} aria-hidden={hidden || undefined} className="inline-flex h-11 shrink-0 items-center gap-2.5 rounded-full bg-surface pl-1.5 pr-4 text-[15px] font-medium text-fg shadow-soft">
        <span className="grid h-8 w-8 place-items-center rounded-full text-white" style={{ background: gradient(GAMES[game]) }}>
          <Icon size={15} strokeWidth={2.3} />
        </span>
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
      <Row items={WHO} game="who-likely" icon={Users} running={inView} />
      <Row items={DEEP} game="deep-talk" icon={MessageCircleHeart} reverse running={inView} />
    </section>
  )
}
